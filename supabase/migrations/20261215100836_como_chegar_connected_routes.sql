-- A trip succeeds when the revealed comarcas connect the two endpoints.
-- Flood only the player's board. Full-map distances affect hints and scoring,
-- never whether an adjacent crossing is allowed.
create function route_private.connect_picks(
  game route_private.route_runs, trip route_private.route_challenges, choice text
) returns route_private.route_runs language plpgsql stable security invoker set search_path = '' as $$
declare
  graph jsonb := (select jsonb_object_agg(code, neighbours) from route_private.regions);
  blocked text := case when game.variant='detour' then trip.blocked end;
  paths jsonb := jsonb_build_object(trip.origin, array[trip.origin]);
  queue text[] := array[trip.origin];
  pos integer := 1;
  k text;
  focus text;
  arrived boolean;
  linked boolean;
  minimum integer;
  penalties integer;
begin
  if game.status <> 'playing' then return game; end if;
  while pos <= cardinality(queue) loop
    for k in select jsonb_array_elements_text(graph->queue[pos]) loop
      if k is distinct from blocked and not (paths ? k)
          and (game.picks ? k or k=trip.destination) then
        paths := paths || jsonb_build_object(k, (paths->queue[pos]) || to_jsonb(k));
        if k<>trip.destination then queue := array_append(queue,k); end if;
      end if;
    end loop;
    pos := pos + 1;
  end loop;

  arrived := paths ? trip.destination;
  focus := case when arrived then trip.destination
                when paths ? choice then choice
                else game.path[cardinality(game.path)] end;
  game.path := array(select jsonb_array_elements_text(paths->focus));
  game.missed := '{}';
  for k in select jsonb_object_keys(game.picks) order by 1 loop
    linked := case when arrived then k=any(game.path) else paths ? k end;
    game.picks := game.picks || jsonb_build_object(k,linked);
    -- Count an early guess at the flag once. Previously isolated picks that
    -- are now on the itinerary are valid, independent of selection order.
    if k is distinct from blocked and (not linked or (k=trip.destination and choice is distinct from k)) then
      game.missed := array_append(game.missed,k);
    end if;
  end loop;
  game.errors := cardinality(game.missed);
  if arrived or paths ? choice or paths ? game.hint then game.hint := null; end if;
  if arrived then
    game.picks := game.picks || jsonb_build_object(trip.destination,true);
    game.status := 'finished';
    game.finished_at := now();
    minimum := ((case when game.variant='classic' then trip.classic_distances
                     else trip.detour_distances end)->>trip.origin)::int;
    penalties := game.errors + game.clues + (cardinality(game.path)-1-minimum);
    game.points := case when game.variant='classic' then greatest(0,100-25*penalties)
                        when penalties=0 then 20 else 0 end;
  end if;
  return game;
end $$;

revoke all on function route_private.connect_picks(
  route_private.route_runs,route_private.route_challenges,text
) from public, anon, authenticated;

-- Preserve the session, date, locked variant, version and replay checks.
create or replace function route_private.play(
  expected_user uuid, target_day date, mode text, command text, region text,
  expected_version integer, request_id uuid
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  player uuid := auth.uid();
  d date := (now() at time zone 'Europe/Madrid')::date;
  trip route_private.route_challenges;
  run route_private.route_runs;
  distances jsonb;
  blocked text;
  stale boolean := false;
  locked boolean;
  already_sent boolean;
begin
  if player is null or player is distinct from expected_user or
     coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then
    raise exception 'Sign in with the expected account' using errcode='42501';
  end if;
  if target_day is distinct from d then raise exception 'ROUTE_DAY_CHANGED'; end if;
  if mode is null or mode not in ('classic','detour') or command is null
      or command not in ('read','pick','hint','easy') then raise exception 'Invalid action'; end if;
  if command<>'read' and (request_id is null or expected_version is null or expected_version<0)
    then raise exception 'Missing version or request ID'; end if;
  if command='pick' and not exists(select from route_private.regions where code=region)
    then raise exception 'Unknown region'; end if;

  select * into strict trip from route_private.route_challenges where game_date=d;
  locked := mode='detour' and not exists (
    select from route_private.route_runs where user_id=player and game_date=d
      and variant='classic' and status='finished'
  );
  if locked then return jsonb_build_object('status','locked','version',0); end if;

  if command<>'read' then
    insert into route_private.route_runs(user_id,game_date,variant,path)
      values(player,d,mode,array[trip.origin]) on conflict do nothing;
  end if;
  select * into run from route_private.route_runs
    where user_id=player and game_date=d and variant=mode for update;
  if not found then
    return jsonb_build_object('version',0,'status','playing','path',array[trip.origin],'points',0);
  end if;
  if command<>'read' then
    select exists(select from route_private.route_moves m where m.user_id=player and m.request_id=play.request_id)
      into already_sent;
    stale := not already_sent and expected_version<>run.version;
    if not stale and not already_sent and run.status='playing' then
      distances := case when mode='classic' then trip.classic_distances else trip.detour_distances end;
      blocked := case when mode='detour' then trip.blocked end;
      if command='easy' then
        run.status := 'training';
      elsif command='hint' and run.hint is null then
        -- Any connected branch can supply the next crossing, even if the
        -- latest guess was in a cul-de-sac or on a disconnected island.
        select k into strict run.hint
        from route_private.regions r cross join lateral unnest(r.neighbours) k
        where (r.code=trip.origin or run.picks->>r.code='true')
          and k<>trip.origin and k is distinct from blocked
          and not (run.picks ? k) and distances ? k
        order by (distances->>k)::int,k limit 1;
        run.clues := run.clues+1;
      elsif command='pick' and region<>trip.origin and not (run.picks ? region) then
        run.picks := run.picks || jsonb_build_object(region,false);
        run := route_private.connect_picks(run,trip,region);
      end if;
      -- Repeated guesses and duplicate hints are no-ops, including on the ledger.
      if run is distinct from (select r from route_private.route_runs r
          where r.user_id=player and r.game_date=d and r.variant=mode) then
        run.version := run.version+1;
        update route_private.route_runs set
          path=run.path,picks=run.picks,missed=run.missed,hint=run.hint,errors=run.errors,
          clues=run.clues,points=run.points,status=run.status,version=run.version,finished_at=run.finished_at
        where user_id=player and game_date=d and variant=mode;
        insert into route_private.route_moves(user_id,game_date,variant,seq,request_id,action,choice)
          values(player,d,mode,run.version,request_id,command,case when command='pick' then region end);
      end if;
    end if;
  end if;
  return jsonb_build_object('version',run.version,'status',run.status,'path',run.path,'picks',run.picks,
    'missed',run.missed,'hint',run.hint,'clues',run.clues,'errors',run.errors,'points',run.points,'conflict',stale);
end $$;

-- Reconnect only open boards for the current day. A closed result, a practice
-- run, the move ledger and previous days must all remain unchanged.
do $$
declare
  today date := (now() at time zone 'Europe/Madrid')::date;
  trip route_private.route_challenges;
  game route_private.route_runs;
begin
  select * into trip from route_private.route_challenges where game_date=today;
  for game in select * from route_private.route_runs
    where game_date=today and status='playing' and picks <> '{}'::jsonb for update
  loop
    game := route_private.connect_picks(game,trip,null);
    update route_private.route_runs set path=game.path,picks=game.picks,missed=game.missed,
      errors=game.errors,points=game.points,hint=game.hint,status=game.status,
      finished_at=game.finished_at,version=game.version+1
    where user_id=game.user_id and game_date=today and variant=game.variant and status='playing';
  end loop;
end $$;

alter table route_private.route_challenges alter column rules_version set default 2;
update route_private.route_challenges set rules_version=2
  where game_date>=(now() at time zone 'Europe/Madrid')::date;
