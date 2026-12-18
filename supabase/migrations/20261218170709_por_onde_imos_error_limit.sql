create or replace function rotas_private.play(expected_user uuid, target_day date, challenge text, command text,
  region text, expected_version int, request_id uuid, suffix text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  error_limit constant int := 4;
  player uuid := auth.uid();
  d date := rotas_private.game_day();
  slug_today text := rotas_private.today()->>'id';
  run rotas_private.runs%rowtype;
  part jsonb;
  s jsonb;
  outcome text;
  stale boolean := false;
  path jsonb;
  missed jsonb;
  target text;
begin
  if player is null or player is distinct from expected_user or
     coalesce(auth.jwt()->>'is_anonymous','false') <> 'false' then
    raise exception 'Sign in with the expected account' using errcode='42501';
  end if;
  if d is distinct from target_day or slug_today is null or slug_today is distinct from challenge then
    raise exception 'Refresh the daily challenge';
  end if;
  if command is null or command not in ('read','pick','easy') or request_id is null
     or expected_version is null or expected_version < 0 or
     (command='pick' and (region is null or region not in (
       'ANC','ARC','ARN','BAL','BAM','BAR','BER','BEZ','BUR','CAB','CAL','CAR','CEL','CHA','CND','COM',
       'COR','COS','COU','DEC','EUM','LIM','LUG','MAR','MAS','MON','MOR','MUR','ORD','ORT','OUR','PAR',
       'PON','RIB','SAL','SAR','SEA','TAV','TCA','TCH','TLE','TME','TMO','TNA','TRA','TTR','ULH','VDI','VDO','VIA','VIG')))
     or coalesce(cardinality(suffix),0)>50 then raise exception 'Invalid move'; end if;
  select r.rule into strict part from rotas_private.rules r where r.slug=challenge;
  if command='read' then
    select * into run from rotas_private.runs r where r.user_id=player and r.game_date=d;
    if not found then
      run.state := rotas_private.fresh(part);
      run.version := 0;
      run.status := 'playing';
    end if;
  else
    insert into rotas_private.runs(user_id,game_date,slug,state)
    values(player,d,challenge,rotas_private.fresh(part)) on conflict (user_id,game_date) do nothing;
    select * into strict run from rotas_private.runs r where r.user_id=player and r.game_date=d for update;
  end if;
  -- Só ao retomar umha partida aberta antes desta mudança. Conserva o
  -- percurso e os erros originais, sem tocar nos resultados já fechados.
  if run.status='playing' and run.errors>=error_limit then
    update rotas_private.runs set status='finished',points=0,finished_at=now()
      where user_id=player and game_date=d and status='playing';
    run.status := 'finished';
    run.points := 0;
    stale := command<>'read';
  elsif command<>'read' then
    if exists (select 1 from rotas_private.moves m where m.user_id=player and m.request_id=$7) then
      stale := run.version <> expected_version+1;
    elsif run.version <> expected_version or run.status <> 'playing' or run.slug<>challenge then
      stale := true;
    else
      s := run.state;
      if s ? 'previous' then part := part->'after'; end if;
      path := s->'path';
      missed := s->'misses';
      if command='easy' then
        run.status := 'training';
        s := s || '{"usedMap":true}'::jsonb;
      elsif region<>path->>-1 and not (s->'tried' ? region) then
        outcome := rotas_private.verify_step(part,path,region,coalesce(suffix,'{}'));
        if outcome='miss' then
          run.errors := run.errors+1;
          -- run.errors inclui as duas etapas de Rande. O caminho guardado
          -- só contém acertos e a soluçom é reconstruída ao apresentar o mapa.
          if run.errors>=error_limit then
            run.status := 'finished';
            run.finished_at := now();
            run.points := 0;
          end if;
          if not (missed ? region) then missed := missed || to_jsonb(region); end if;
          s := s || jsonb_build_object('errors',(s->>'errors')::int+1,'tried',s->'tried'||to_jsonb(region),'misses',missed);
        else
          path := path || to_jsonb(region);
          target := part->>'goal';
          if outcome='finish' then path := path || to_jsonb(target); end if;
          select coalesce(jsonb_agg(k),'[]'::jsonb) into missed
            from jsonb_array_elements_text(missed) k where not (path ? k);
          s := s || jsonb_build_object('path',path,'tried','[]'::jsonb,'misses',missed);
          if outcome='finish' then
            run.extra := run.extra+jsonb_array_length(path)-2-(part->>'min')::int;
            if part ? 'after' then
              s := rotas_private.fresh(part->'after') || jsonb_build_object('previous',s);
            else
              run.status := 'finished';
              run.finished_at := now();
              run.points := greatest(0,100-25*run.errors)+case when run.errors+run.extra=0 then 20 else 0 end;
            end if;
          end if;
        end if;
      end if;
      if run.state is distinct from s then
        run.state := s;
        run.version := run.version+1;
        update rotas_private.runs set version=run.version,status=run.status,state=s,
          errors=run.errors,extra=run.extra,points=run.points,finished_at=run.finished_at
        where user_id=player and game_date=d;
        insert into rotas_private.moves(user_id,game_date,seq,request_id,action,choice)
          values(player,d,run.version,$7,command,case when command='pick' then region end);
      end if;
    end if;
  end if;
  return jsonb_build_object('state',run.state,'status',run.status,'points',run.points,
    'version',run.version,'conflict',stale,'outcome',outcome);
end $$;
