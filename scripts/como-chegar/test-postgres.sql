-- Only for the disposable test cluster created by test-postgres.sh.
do $$
declare
  m date;
  t date := (now() at time zone 'Europe/Madrid')::date;
  trip route_private.route_challenges;
  usr uuid := '10000000-0000-0000-0000-000000000001';
  other uuid := '10000000-0000-0000-0000-000000000002';
  v jsonb;
  next_region text;
  dists jsonb;
  here text;
  step int;
  variant_name text;
  request uuid := gen_random_uuid();
begin
  assert (select count(*)=329 from route_private.pairs);
  assert not exists (select from route_private.regions a, lateral unnest(a.neighbours) n
    where not exists (select from route_private.regions b where b.code=n and a.code=any(b.neighbours)));
  for m in select generate_series('2028-01-01'::date,'2029-03-01'::date,interval '1 month') loop
    perform route_private.plan_month(m);
    assert (select count(*)=extract(day from m+interval '1 month - 1 day') and
      count(*)=count(distinct (least(origin,destination),greatest(origin,destination))) and
      bool_and((detour_distances->>origin)::int=(classic_distances->>origin)::int+1)
      from route_private.route_challenges where game_date>=m and game_date<m+interval '1 month');
    assert (select count(*)=51 and max(n)=2 from (
      select k, count(*) n from route_private.route_challenges,
        lateral unnest(array[origin,destination]) k
      where game_date>=m and game_date<m+interval '1 month' group by k
    ) freq);
  end loop;
  assert not exists (select from route_private.route_challenges c join route_private.route_challenges p
    on p.game_date=c.game_date-1 where array[c.origin,c.destination] && array[p.origin,p.destination]);
  select * into trip from route_private.route_challenges where game_date=t;
  assert not has_table_privilege('authenticated','route_private.route_runs','UPDATE');
  assert not has_table_privilege('anon','route_private.route_challenges','SELECT');
  assert not has_function_privilege('anon','public.play_route(uuid,date,text,text,text,integer,uuid)','EXECUTE');
  assert not has_function_privilege('authenticated','route_private.plan_month(date)','EXECUTE');
  set local role anon;
  assert not (public.get_route_day() ?| array['steps','classic_distances','detour_distances']);
  assert (public.get_route_monthly_leaderboard()->'rows')='[]';
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',usr::text,true);
  begin
    perform public.play_route(other,t,'classic','pick',trip.destination,0,request);
    raise exception 'Another account was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.play_route(usr,t-1,'classic','pick',trip.destination,0,request);
    raise exception 'Previous day was accepted';
  exception when raise_exception then
    assert sqlerrm='ROUTE_DAY_CHANGED';
  end;
  assert (public.play_route(usr,t,'detour','read',null,0,null)->>'status')='locked';
  v:=public.play_route(usr,t,'classic','pick',trip.destination,0,request);
  assert (v->>'errors')::int=1 and (v->>'version')::int=1;
  assert public.play_route(usr,t,'classic','pick',trip.destination,0,request)=v;
  assert public.play_route(usr,t,'classic','pick',trip.destination,1,gen_random_uuid())=v;
  assert (public.play_route(usr,t,'classic','hint',null,0,gen_random_uuid())->>'conflict')::bool;
  v:=public.play_route(usr,t,'classic','hint',null,1,gen_random_uuid());
  assert (v->>'clues')::int=1 and (v->>'version')::int=2;
  assert public.play_route(usr,t,'classic','hint',null,2,gen_random_uuid())=v;
  assert public.play_route(usr,t,'classic','read',null,0,null)=v;
  reset role;
  foreach variant_name in array array['classic','detour'] loop
    dists:=case when variant_name='classic' then trip.classic_distances else trip.detour_distances end;
    step:=case when variant_name='classic' then 2 else 0 end;
    here:=trip.origin;
    while (dists->>here)::int>1 loop
      select k into strict next_region from route_private.regions, lateral unnest(neighbours) k
        where code=here and (dists->>k)::int=(dists->>here)::int-1 order by k limit 1;
      set local role authenticated;
      v:=public.play_route(usr,t,variant_name,'pick',next_region,step,gen_random_uuid());
      reset role;
      step:=step+1;
      assert (v->>'version')::int=step;
      assert v->'path'->>(case when v->>'status'='finished' then -2 else -1 end)=next_region;
      here:=next_region;
    end loop;
    assert (v->>'status')='finished' and v->'path'->>-1=trip.destination;
    assert (v->>'points')::int=(case when variant_name='classic' then 50 else 20 end);
    assert public.play_route(usr,t,variant_name,'easy',null,step,gen_random_uuid())=v;
  end loop;
  set local role authenticated;
  v:=public.get_route_monthly_leaderboard()->'rows'->0;
  assert (v->>'total_score')::int=70 and (v->>'days_played')::int=1;
  assert (v->>'mine')::bool and not (v ?| array['user_id','path','picks','email']);
  perform set_config('request.jwt.claim.sub',other::text,true);
  assert (public.play_route(other,t,'classic','read',null,0,null)->>'version')::int=0;
  v:=public.play_route(other,t,'classic','easy',null,0,gen_random_uuid());
  assert v->>'status'='training';
  assert public.play_route(other,t,'classic','hint',null,1,gen_random_uuid())=v;
  assert jsonb_array_length(public.get_route_monthly_leaderboard()->'rows')=1;
  reset role;
  -- 103 tied accounts ahead of the first test player; the latter still sees their own rank.
  insert into route_private.route_runs(user_id,game_date,variant,path,status,points)
    select id,t,'classic',array[trip.origin,trip.destination],'finished',100
    from public.user_profiles where id not in (usr,other);
  perform set_config('request.jwt.claim.sub',usr::text,true);
  set local role authenticated;
  v:=public.get_route_monthly_leaderboard()->'rows';
  assert jsonb_array_length(v)=101;
  assert v->0->>'rank'='1' and v->1->>'rank'='1' and v->-1->>'rank'='104' and (v->-1->>'mine')::bool;
  set local role anon;
  perform set_config('request.jwt.claim.sub','',true);
  v:=public.get_route_monthly_leaderboard()->'rows';
  assert jsonb_array_length(v)=100 and not (v->0->>'mine')::bool;
  reset role;
  -- The last day of the previous month, including the year boundary.
  m:=date_trunc('month',t)::date - 1;
  insert into route_private.route_challenges(game_date,origin,destination,blocked,classic_distances,detour_distances)
    values(m,trip.origin,trip.destination,trip.blocked,trip.classic_distances,trip.detour_distances)
    on conflict do nothing;
  insert into route_private.route_runs(user_id,game_date,variant,path,status,points)
    values(usr,m,'classic',array[trip.origin,trip.destination],'finished',100);
  perform set_config('request.jwt.claim.sub',usr::text,true);
  set local role authenticated;
  v:=public.get_route_monthly_leaderboard(true);
  assert (v->>'month')::date=date_trunc('month',m)::date;
  assert jsonb_array_length(v->'rows')=1 and (v->'rows'->0->>'total_score')::int=100;
  assert (public.get_route_monthly_leaderboard()->'rows'->-1->>'total_score')::int=70;
  reset role;
  raise notice 'Calendar, grants, identity, replay, stale moves, score, detour and leaderboard verified';
end $$;
