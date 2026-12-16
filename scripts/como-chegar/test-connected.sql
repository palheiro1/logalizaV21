do $$
declare
  t date := (now() at time zone 'Europe/Madrid')::date;
  player uuid := '10000000-0000-0000-0000-000000000004';
  v jsonb;
  trip route_private.route_challenges;
  game route_private.route_runs;
  permutation text[];
  k text;
  n int := 0;
  expected text[] := array['ARC','TME','ULH','CHA','OUR','ARN','LIM'];
begin
  assert not exists (select * from protected_boards except select * from route_private.route_runs);
  assert not exists (select * from old_moves except select * from route_private.route_moves);
  assert exists (select from route_private.route_runs where status='finished' and path=expected
    and points=75 and errors=0 and finished_at is not null);
  assert not has_function_privilege('authenticated',
    'route_private.connect_picks(route_private.route_runs,route_private.route_challenges,text)','EXECUTE');
  select * into trip from route_private.route_challenges where game_date=t;
  for permutation in
    with recursive orders(p) as (
      select '{}'::text[] union all
      select array_append(p,x) from orders, unnest(expected[2:6]) x where x<>all(p)
    ) select p from orders where cardinality(p)=5
  loop
    game := null;
    game.status := 'playing'; game.path := array['ARC']; game.picks := '{}';
    game.variant := 'classic'; game.clues := 0;
    foreach k in array permutation loop
      assert game.status='playing';
      game.picks := game.picks || jsonb_build_object(k,false);
      game := route_private.connect_picks(game,trip,k);
    end loop;
    assert game.status='finished' and game.path=expected and game.errors=0 and game.points=75;
    n := n+1;
  end loop;
  assert n=120;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',player::text,true);
  v := public.play_route(player,t,'classic','pick','TME',0,gen_random_uuid());
  assert v->'path'->>-1='TME' and v->>'errors'='0';
  assert public.play_route(player,t,'classic','pick','TME',1,gen_random_uuid())=v;
  v := public.play_route(player,t,'classic','hint',null,1,gen_random_uuid());
  assert v->>'hint' in ('DEC','ULH');
  foreach k in array array['ARN','OUR','CHA','ULH'] loop
    v := public.play_route(player,t,'classic','pick',k,(v->>'version')::int,gen_random_uuid());
  end loop;
  assert v->'path'=to_jsonb(expected) and v->>'points'='50' and v->>'errors'='0';
  assert public.play_route(player,t,'classic','read',null,0,null)=v;
  v := public.play_route(player,t,'detour','pick','DEC',0,gen_random_uuid());
  assert v->'picks'->>'DEC'='false' and v->>'status'='playing';
  foreach k in array array['CHA','OUR','ARN','ULH','TME'] loop
    assert v->>'status'='playing';
    v := public.play_route(player,t,'detour','pick',k,(v->>'version')::int,gen_random_uuid());
  end loop;
  assert v->'path'=to_jsonb(expected) and v->>'points'='20';
  assert (select (x->>'total_score')::int from jsonb_array_elements(
    public.get_route_monthly_leaderboard()->'rows') x where (x->>'mine')::bool)=70;
  reset role;
  raise notice 'All 120 orders, blocked comarca, points and unchanged closed boards verified';
end $$;
