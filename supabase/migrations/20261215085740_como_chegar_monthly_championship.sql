-- Como chegar? Private, independent championship. Nothing is written to the
-- original game's daily_results or user_stats. The only shared key is the profile.
create schema route_private;
revoke all on schema route_private from public, anon, authenticated;
alter default privileges in schema route_private revoke execute on functions from public;

create table route_private.regions (
  code text primary key check (code ~ '^[A-Z]{3}$'),
  neighbours text[] not null
);

-- Same undirected graph as the 51 polygons of the Logaliza atlas.
insert into route_private.regions (code, neighbours) values
  ('MAR', '{BUR,EUM,ORT,TCH,TNA}'),
  ('TCH', '{BUR,EUM,LUG,MAR,MAS,ORT,TME}'),
  ('TNA', '{BUR,MAR,VDI}'),
  ('BUR', '{ANC,LUG,MAR,TCH,TNA,VDI}'),
  ('LUG', '{ANC,BUR,CHA,SAR,TCH,TME,ULH}'),
  ('ULH', '{CHA,DEC,LUG,TME}'),
  ('ORT', '{EUM,MAR,TCH,TRA}'),
  ('TRA', '{EUM,ORT}'),
  ('EUM', '{MAR,MAS,ORT,TCH,TRA}'),
  ('COR', '{BER,MAS,ORD}'),
  ('BER', '{COR,COS,ORD}'),
  ('COS', '{BER,COM,MUR,ORD}'),
  ('MUR', '{BAR,COM,COS}'),
  ('BAR', '{COM,MUR}'),
  ('TMO', '{CAL,CAR,CND,PAR,PON,RIB,TAV,VIG}'),
  ('VIG', '{BAM,CND,PON,TMO}'),
  ('BAM', '{CND,VIG}'),
  ('RIB', '{CAR,CEL,OUR,PAR,TMO}'),
  ('CEL', '{ARN,BAL,LIM,OUR,PAR,RIB}'),
  ('BAL', '{CEL,LIM}'),
  ('LIM', '{ARN,BAL,CEL,MON,TCA}'),
  ('ARN', '{CEL,LIM,OUR,TCA}'),
  ('MON', '{LIM,TCA,TTR,VIA}'),
  ('VIA', '{MON,SEA,TTR,VDO}'),
  ('SEA', '{CAB,VDO,VIA}'),
  ('VDO', '{BEZ,CAB,COU,SEA,TTR,VIA}'),
  ('CAB', '{BEZ,SEA,VDO}'),
  ('TCA', '{ARN,COU,LIM,MON,OUR,TLE,TTR}'),
  ('DEC', '{ARC,CAR,CHA,COM,TAV,TME,ULH}'),
  ('CAR', '{CHA,DEC,OUR,RIB,TAV,TMO}'),
  ('OUR', '{ARN,CAR,CEL,CHA,RIB,TCA,TLE}'),
  ('TLE', '{CHA,COU,OUR,SAR,TCA}'),
  ('COU', '{ANC,BEZ,SAR,TCA,TLE,TTR,VDO}'),
  ('SAR', '{ANC,CHA,COU,LUG,TLE}'),
  ('ANC', '{BEZ,BUR,COU,LUG,SAR,VDI}'),
  ('BEZ', '{ANC,CAB,COU,VDO,VDI}'),
  ('SAL', '{CAL,PON}'),
  ('PON', '{CAL,MOR,SAL,TMO,VIG}'),
  ('MOR', '{PON}'),
  ('TAV', '{CAL,CAR,COM,DEC,TMO}'),
  ('CHA', '{CAR,DEC,LUG,OUR,SAR,TLE,ULH}'),
  ('ARC', '{COM,DEC,MAS,ORD,TME}'),
  ('TME', '{ARC,DEC,LUG,MAS,TCH,ULH}'),
  ('MAS', '{ARC,COR,EUM,ORD,TCH,TME}'),
  ('COM', '{ARC,BAR,CAL,COS,DEC,MUR,ORD,TAV}'),
  ('CAL', '{COM,PON,SAL,TAV,TMO}'),
  ('ORD', '{ARC,BER,COM,COR,COS,MAS}'),
  ('VDI', '{ANC,BEZ,BUR,TNA}'),
  ('PAR', '{CEL,CND,RIB,TMO}'),
  ('CND', '{BAM,PAR,TMO,VIG}'),
  ('TTR', '{COU,MON,TCA,VDO,VIA}');

create table route_private.pairs (
  a text not null references route_private.regions,
  b text not null references route_private.regions,
  steps smallint not null check (steps between 4 and 6),
  blocks text[] not null,
  primary key (a,b), check (a < b)
);

create table route_private.route_challenges (
  game_date date primary key,
  origin text not null references route_private.regions,
  destination text not null references route_private.regions,
  blocked text not null references route_private.regions,
  classic_distances jsonb not null,
  detour_distances jsonb not null,
  rules_version smallint not null default 1,
  atlas_version smallint not null default 1,
  check (origin <> destination and blocked not in (origin,destination))
);

create table route_private.route_runs (
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  game_date date not null references route_private.route_challenges,
  variant text not null check (variant in ('classic','detour')),
  version integer not null default 0,
  status text not null default 'playing' check (status in ('playing','finished','training')),
  path text[] not null,
  picks jsonb not null default '{}',
  missed text[] not null default '{}',
  hint text,
  errors integer not null default 0,
  clues integer not null default 0,
  points smallint not null default 0 check (points between 0 and 100),
  finished_at timestamptz,
  primary key (user_id,game_date,variant)
);
create index route_finished_by_day on route_private.route_runs (game_date, user_id)
  where status='finished';

create table route_private.route_moves (
  user_id uuid not null,
  game_date date not null,
  variant text not null,
  seq integer not null,
  request_id uuid not null,
  action text not null check (action in ('pick','hint','easy')),
  choice text references route_private.regions,
  played_at timestamptz not null default now(),
  primary key (user_id,game_date,variant,seq),
  unique (user_id,request_id),
  foreign key (user_id,game_date,variant)
    references route_private.route_runs on delete cascade
);

create table route_private.season (
  first_month date primary key
);
insert into route_private.season
select date_trunc('month', (now() at time zone 'Europe/Madrid')::date - 1)::date + interval '1 month';

-- Default deny. Only the narrowly scoped API below has access to these tables.
alter table route_private.regions enable row level security;
alter table route_private.pairs enable row level security;
alter table route_private.route_challenges enable row level security;
alter table route_private.route_runs enable row level security;
alter table route_private.route_moves enable row level security;
alter table route_private.season enable row level security;
revoke all on all tables in schema route_private from public, anon, authenticated;

-- Reverse BFS accepts every tied shortest path. Distance maps never leave this schema.
create function route_private.distances(goal text, blocked text) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  graph jsonb := (select jsonb_object_agg(code, neighbours) from route_private.regions);
  queue text[] := array[goal];
  result jsonb := jsonb_build_object(goal,0);
  pos integer := 1;
  k text;
begin
  while pos <= cardinality(queue) loop
    for k in select jsonb_array_elements_text(graph->queue[pos]) loop
      if k is distinct from blocked and not (result ? k) then
        result := result || jsonb_build_object(k,(result->>queue[pos])::int + 1);
        queue := array_append(queue,k);
      end if;
    end loop;
    pos := pos + 1;
  end loop;
  return result;
end $$;

-- A Detour must be achievable and exactly one crossing longer than the Classic.
with maps as materialized (
  select r.code a, x.code blocked, route_private.distances(r.code,x.code) dist
  from route_private.regions r cross join
    (select code from route_private.regions union all select null) x
  where x.code is distinct from r.code
), lengths as (
  select a, key b, value::int steps, blocked from maps
  cross join lateral jsonb_each_text(dist) where a < key
)
insert into route_private.pairs
select c.a, c.b, c.steps, array_agg(d.blocked order by d.blocked)
from lengths c join lengths d on (d.a,d.b,d.steps)=(c.a,c.b,c.steps+1)
where c.blocked is null and c.steps between 4 and 6
group by c.a,c.b,c.steps;

-- Generate a whole private calendar once, including the boundary with last month.
-- Greedy selection prefers unused endpoints with few remaining possibilities.
create function route_private.plan_month(first_day date) returns void
language plpgsql set search_path = '' as $$
declare
  days int := (first_day + interval '1 month')::date - first_day;
  used jsonb;
  remaining int[];
  planned jsonb;
  last_pair text[];
  pick route_private.pairs;
  a text; b text; c text;
  i int; trial int;
begin
  if first_day is distinct from date_trunc('month',first_day)::date then
    raise exception 'Expected the first day of a month';
  end if;
  perform pg_advisory_xact_lock(716420, (first_day-date '2000-01-01'));
  if exists (select from route_private.route_challenges where game_date=first_day) then return; end if;
  for trial in 1..100 loop
    select array[origin,destination] into last_pair from route_private.route_challenges where game_date=first_day-1;
    last_pair := coalesce(last_pair,'{}');
    used := '{}'; planned := '{}';
    remaining := array[days/3,(days+2)/3,(days+1)/3];
    for i in 0..days-1 loop
      with eligible as materialized (
        select p.* from route_private.pairs p
        where remaining[p.steps-3]>0 and not (planned ? (p.a || p.b))
          and p.a<>all(last_pair) and p.b<>all(last_pair)
          and coalesce((used->>p.a)::int,0)<2 and coalesce((used->>p.b)::int,0)<2
      ), degree as (
        select k,count(*) n from (select e.a k from eligible e union all select e.b from eligible e) both_ends group by k
      )
      select e.* into pick from eligible e join degree x on x.k=e.a join degree y on y.k=e.b
      order by (case when used ? e.a then 0 else 1 + .6/x.n end
              + case when used ? e.b then 0 else 1 + .6/y.n end + random()*.28) desc
      limit 1;
      exit when not found;
      used := used || jsonb_build_object(pick.a,coalesce((used->>pick.a)::int,0)+1,
                                        pick.b,coalesce((used->>pick.b)::int,0)+1);
      remaining[pick.steps-3] := remaining[pick.steps-3] - 1;
      if random() < .5 then a:=pick.a; b:=pick.b; else a:=pick.b; b:=pick.a; end if;
      c := pick.blocks[1+floor(random()*cardinality(pick.blocks))::int];
      last_pair := array[a,b];
      planned := planned || jsonb_build_object(pick.a||pick.b,jsonb_build_array(i,a,b,c));
    end loop;
    if (select count(*) from jsonb_object_keys(used))=51 and remaining=array[0,0,0] then
      insert into route_private.route_challenges(game_date, origin, destination, blocked, classic_distances, detour_distances)
      select first_day+(v->>0)::int,v->>1,v->>2,v->>3,
        route_private.distances(v->>2,null), route_private.distances(v->>2,v->>3)
      from jsonb_each(planned) as items(k,v);
      return;
    end if;
  end loop;
  raise exception 'No valid calendar found';
end $$;

-- Public discovery is restricted to the current date. No client-supplied seed.
create function route_private.today() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'Europe/Madrid')::date;
  month_start date := date_trunc('month',d)::date;
begin
  if not exists (select from route_private.route_challenges where game_date=d) then
    perform route_private.plan_month(month_start);
  end if;
  return (select jsonb_build_object('day',game_date,'a',origin,'b',destination,'c',blocked,
      'preseason',game_date<(select first_month from route_private.season))
    from route_private.route_challenges where game_date=d);
end $$;

select route_private.plan_month(date_trunc('month',now() at time zone 'Europe/Madrid')::date);
select route_private.plan_month((date_trunc('month',now() at time zone 'Europe/Madrid')+interval '1 month')::date);

-- No API accepts a score, a route, or a proposed solution. The expected account
-- protects against a token change between selecting a move and sending it.
create function route_private.play(
  expected_user uuid, target_day date, mode text, command text, region text,
  expected_version integer, request_id uuid
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  player uuid := auth.uid();
  d date := (now() at time zone 'Europe/Madrid')::date;
  trip route_private.route_challenges;
  run route_private.route_runs;
  distances jsonb;
  here text;
  blocked text;
  neighbours text[];
  correct boolean;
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
      here := run.path[cardinality(run.path)];
      select r.neighbours into strict neighbours from route_private.regions r where code=here;
      if command='easy' then
        run.status := 'training';
      elsif command='hint' and run.hint is null then
        select k into strict run.hint from unnest(neighbours) k
          where k is distinct from blocked and (distances->>k)::int=(distances->>here)::int-1
          order by k limit 1;
        run.clues := run.clues+1;
      elsif command='pick' and region<>all(run.path) and region<>all(run.missed) then
        correct := region=any(neighbours) and region is distinct from blocked
          and coalesce((distances->>region)::int=(distances->>here)::int-1,false);
        run.picks := run.picks || jsonb_build_object(region,correct);
        if correct then
          run.path := array_append(run.path,region);
          run.hint := null;
          run.missed := '{}';
          if region=trip.destination then
            run.status := 'finished';
            run.finished_at := now();
            run.points := case when mode='classic' then greatest(0,100-25*(run.errors+run.clues))
              when run.errors+run.clues=0 then 20 else 0 end;
          end if;
        else
          run.missed := array_append(run.missed,region);
          if region is distinct from blocked then run.errors := run.errors+1; end if;
        end if;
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

-- Daily totals first: a completed Detour must not count as a second day.
-- Only names, public avatars and aggregate scores are exposed.
create function route_private.leaderboard(previous_month boolean)
returns jsonb language sql stable security definer set search_path = '' as $$
  with clock as (
    select (now() at time zone 'Europe/Madrid')::date as today, auth.uid() as me
  ), period as (
    select (date_trunc('month',today) - case when previous_month then interval '1 month'
            else interval '0 month' end)::date as first_day, today, me from clock
  ), per_day as (
    select r.user_id, r.game_date, sum(r.points) as points, sum(r.clues) as hints,
           sum((r.variant='classic' and r.points=100)::int) as perfect,
           sum((r.variant='detour' and r.points=20)::int) as bonuses
    from route_private.route_runs r cross join period p
    where r.status='finished' and r.game_date>=p.first_day
      and r.game_date < p.first_day + interval '1 month' and r.game_date <= p.today
    group by r.user_id,r.game_date
  ), totals as (
    select user_id, count(*) as days_played, sum(points) as total_score, sum(perfect) as perfect,
      sum(bonuses) as bonuses, sum(hints) as hints,
      coalesce(sum(points) filter (where game_date=p.today),0) as today_score
    from per_day cross join period p group by user_id
  ), yesterday as (
    select user_id,rank() over (order by sum(points) desc,sum(perfect) desc,sum(bonuses) desc,sum(hints)) as old_rank
    from per_day cross join period p where game_date<p.today group by user_id
  ), ranked as (
    select t.*, rank() over (order by total_score desc,perfect desc,bonuses desc,hints) as place
    from totals t
  ), ordered as (
    select u.username,u.avatar_emoji,u.avatar_color,r.days_played,r.total_score,r.today_score,
      r.perfect,r.bonuses,r.place as rank,coalesce(u.id=p.me,false) as mine,
      row_number() over (order by r.place,u.username,u.id) as pos,
      case when not previous_month then y.old_rank-r.place end as rank_delta
    from ranked r join public.user_profiles u on u.id=r.user_id cross join period p
    left join yesterday y on y.user_id=r.user_id
  )
  select jsonb_build_object('month',p.first_day, 'preseason',p.first_day<s.first_month,
      'rows',coalesce((select jsonb_agg(to_jsonb(v)-'pos' order by v.pos)
                       from ordered v where v.pos<=100 or v.mine),'[]'::jsonb))
  from period p cross join route_private.season s
$$;

-- Invoker functions are the API. Only these three internal functions are
-- executable by their respective callers. Do not expose the private schema.
create function public.get_route_day() returns jsonb language sql security invoker
  set search_path = '' as $$ select route_private.today() $$;
create function public.play_route(expected_user uuid, target_day date, mode text, command text,
  region text, expected_version integer, request_id uuid)
returns jsonb language sql security invoker set search_path = ''
as $$ select route_private.play($1,$2,$3,$4,$5,$6,$7) $$;
create function public.get_route_monthly_leaderboard(previous_month boolean default false)
returns jsonb language sql stable security invoker set search_path = ''
as $$ select route_private.leaderboard($1) $$;

revoke execute on all functions in schema route_private from public, anon, authenticated;
revoke all on function public.get_route_day(), public.get_route_monthly_leaderboard(boolean),
  public.play_route(uuid,date,text,text,text,integer,uuid) from public, anon, authenticated;
grant usage on schema route_private to anon, authenticated;
grant execute on function route_private.today(), route_private.leaderboard(boolean),
  public.get_route_day(), public.get_route_monthly_leaderboard(boolean) to anon, authenticated;
grant execute on function route_private.play(uuid,date,text,text,text,integer,uuid),
  public.play_route(uuid,date,text,text,text,integer,uuid) to authenticated;
