-- Disposable PostgreSQL only. Exercise the transition with real v1 moves.
do $$
declare
  t date := (now() at time zone 'Europe/Madrid')::date;
  player uuid;
  k text;
  v jsonb;
begin
  update route_private.route_challenges set origin='ARC',destination='LIM',blocked='DEC',
    classic_distances=route_private.distances('LIM',null),
    detour_distances=route_private.distances('LIM','DEC') where game_date=t;
  for i in 1..3 loop
    player := ('10000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid;
    perform set_config('request.jwt.claim.sub',player::text,true);
    v := public.play_route(player,t,'classic','read',null,0,null);
    foreach k in array array['ULH','TME','CHA','OUR','ARN'] loop
      v := public.play_route(player,t,'classic','pick',k,(v->>'version')::int,gen_random_uuid());
    end loop;
    assert v->>'status'='playing' and v->>'errors'='5';
    if i=2 then
      foreach k in array array['DEC','CHA','OUR','ARN','LIM'] loop
        v := public.play_route(player,t,'classic','pick',k,(v->>'version')::int,gen_random_uuid());
      end loop;
      assert v->>'status'='finished' and v->>'points'='0';
    elsif i=3 then
      perform public.play_route(player,t,'classic','easy',null,(v->>'version')::int,gen_random_uuid());
    end if;
  end loop;
end $$;
create temporary table protected_boards as select * from route_private.route_runs where status<>'playing';
create temporary table old_moves as select * from route_private.route_moves;
