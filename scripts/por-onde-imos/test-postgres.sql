update rotas_private.season set first_month=date '2027-01-01';
-- Test fixture only. The production clock cannot be overridden by a caller.
create or replace function rotas_private.game_day() returns date language sql stable set search_path = ''
as $$ select current_setting('fixture.day')::date $$;

do $$
declare
  alternative text[] := array['BAM','VIG','PON','CAL','COM','ORD'];
  item jsonb; cmd jsonb; res jsonb; seq int; d date; who uuid;
  request uuid; again jsonb; board jsonb;
begin
  assert not has_function_privilege('anon','public.play_imos(uuid,date,text,text,text,int,uuid,text[])','execute');
  assert not has_table_privilege('authenticated','rotas_private.runs','select');
  assert not has_table_privilege('authenticated','rotas_private.runs','insert');
  assert not has_table_privilege('anon','rotas_private.rules','select');
  perform set_config('fixture.day','2026-12-17',true);
  assert public.get_imos_day()->>'id'='rande';
  perform set_config('fixture.day','2026-12-24',true);
  assert public.get_imos_day()->>'id'='castelao';
  perform set_config('fixture.day','2027-07-08',true);
  assert public.get_imos_day()->>'id'='pelerinaxes';
  for item in select jsonb_array_elements(samples.data) from samples loop
    d := (item->>'day')::date;
    perform set_config('fixture.day',d::text,true);
    who := case when (item->>'errors')::boolean then '10000000-0000-0000-0000-000000000002' else '10000000-0000-0000-0000-000000000001' end;
    perform set_config('request.jwt.claim.sub',who::text,true);
    assert public.get_imos_day()->>'id'=item->>'id';
    res := public.play_imos(who,d,item->>'id','read',null,0,gen_random_uuid());
    assert res->>'version'='0' and res->>'status'='playing';
    assert not exists (select 1 from rotas_private.runs where user_id=who and game_date=d);
    for cmd in select jsonb_array_elements(item->'moves') loop
      seq := (res->>'version')::int;
      request := gen_random_uuid();
      res := public.play_imos(who,d,item->>'id','pick',cmd->>'code',seq,request,
          array(select jsonb_array_elements_text(cmd->'suffix')));
      assert res->'state'=cmd->'state', concat('Divergence ',item->>'id',' ',cmd,' got ',res);
      again := public.play_imos(who,d,item->>'id','pick',cmd->>'code',seq,request,
          array(select jsonb_array_elements_text(cmd->'suffix')));
      assert (again-'outcome')=(res-'outcome');
      again := public.play_imos(who,d,item->>'id','easy',null,0,gen_random_uuid());
      assert (again->>'conflict')::boolean and (again->'state')=(res->'state');
    end loop;
    assert res->>'status'='finished' and res->>'points'=item->>'points', concat(item->>'id',' ',res);
    again := public.play_imos(who,d,item->>'id','easy',null,(res->>'version')::int,gen_random_uuid());
    assert again->>'status'='finished' and again->>'points'=res->>'points';
  end loop;
  perform set_config('fixture.day','2026-12-15',true);
  board := public.get_imos_monthly_leaderboard();
  assert jsonb_array_length(board->'rows')=2 and (board#>>'{rows,0,total_score}')::int=240;
  assert board#>>'{rows,1,mine}'='true' and board#>>'{rows,1,rank}'='2';
  assert not (board#>'{rows,1}' ? 'user_id');
  perform set_config('fixture.day','2027-01-01',true);
  assert public.get_imos_monthly_leaderboard()->>'preseason'='false';
  assert public.get_imos_monthly_leaderboard(true)->>'month'='2026-12-01';
  assert public.get_imos_monthly_leaderboard(true)#>>'{rows,0,total_score}'='2160';
  perform set_config('fixture.day','2026-12-15',true);
  d := rotas_private.game_day();
  who := '10000000-0000-0000-0000-000000000003';
  begin
    perform public.play_imos(who,d,'folha','read',null,0,gen_random_uuid());
    assert false;
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',who::text,true);
  perform set_config('request.jwt.claims','{"is_anonymous":true}',true);
  begin
    perform public.play_imos(who,d,'folha','easy',null,0,gen_random_uuid());
    assert false;
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims','{}',true);
  begin
    perform public.play_imos(who,d-1,'folha','pick','COR',0,gen_random_uuid());
    assert false;
  exception when raise_exception then null; end;
  res := public.play_imos(who,d,'folha','easy',null,0,gen_random_uuid());
  assert res->>'status'='training';
  res := public.play_imos(who,d,'folha','pick','COM',1,gen_random_uuid());
  assert res->>'status'='training' and res->>'points' is null;
  assert jsonb_array_length(public.get_imos_monthly_leaderboard()->'rows')=2;
  -- The second leg of Rande inherits the first leg's two errors.
  d := date '2026-12-17';
  perform set_config('fixture.day',d::text,true);
  res := public.play_imos(who,d,'rande','pick','VIG',0,gen_random_uuid());
  res := public.play_imos(who,d,'rande','pick','VIG',1,gen_random_uuid());
  assert res->>'version'='1' and res#>>'{state,errors}'='1';
  res := public.play_imos(who,d,'rande','pick','COR',1,gen_random_uuid());
  res := public.play_imos(who,d,'rande','pick','PON',2,gen_random_uuid());
  res := public.play_imos(who,d,'rande','pick','VIG',3,gen_random_uuid());
  res := public.play_imos(who,d,'rande','pick','PON',4,gen_random_uuid());
  assert res->>'status'='playing' and res#>>'{state,previous,errors}'='2';
  request := gen_random_uuid();
  res := public.play_imos(who,d,'rande','pick','COR',5,request);
  assert res->>'status'='finished' and res->>'points'='0' and res#>>'{state,errors}'='2';
  assert res#>'{state,path}'='["MOR"]'::jsonb;
  again := public.play_imos(who,d,'rande','pick','COR',5,request);
  assert (again-'outcome')=(res-'outcome');
  again := public.play_imos(who,d,'rande','pick','VIG',6,gen_random_uuid());
  assert (again->>'conflict')::boolean and again->'state'=res->'state' and again->>'points'='0';
  assert exists (select 1 from rotas_private.runs where user_id=who and game_date=d
    and errors=4 and points=0 and finished_at is not null and version=6);
  -- Older over-limit attempts keep their real path and score on resume.
  d := date '2026-12-18';
  perform set_config('fixture.day',d::text,true);
  insert into rotas_private.runs(user_id,game_date,slug,errors,state)
    select who,d,slug,5,rotas_private.fresh(rule)||'{"errors":5}'::jsonb from rotas_private.rules where slug='queijos';
  res := public.play_imos(who,d,'queijos','read',null,0,gen_random_uuid());
  assert res->>'status'='finished' and res->>'points'='0' and res#>>'{state,errors}'='5';
  again := public.play_imos(who,d,'queijos','read',null,0,gen_random_uuid());
  assert again=res;
  -- An alternative route is worth 100 without the perfect bonus. Invalid
  -- shortcuts, reused comarcas and truncated continuations cannot advance.
  select date '2026-12-14'+weekday+slot*7 into d from rotas_private.rules where slug='cando';
  perform set_config('fixture.day',d::text,true);
  for seq in 1..5 loop
    res := public.play_imos(who,d,'cando','pick',alternative[seq],seq-1,gen_random_uuid(),alternative[seq+1:6]);
  end loop;
  assert res->>'status'='finished' and res->>'points'='100';
  select rule into item from rotas_private.rules where slug='cando';
  assert rotas_private.verify_step(item,'["CND"]','BAM',array['ORD'])='miss';
  assert rotas_private.verify_step(item,'["CND"]','BAM',array['VIG','CND','VIG','PON','CAL','COM','ORD'])='miss';
  assert rotas_private.verify_step(item,'["CND"]','BAM',array['VIG','PON'])='miss';
  -- Top 100 plus your own result. Equal results share their rank.
  d := date '2031-02-01';
  perform set_config('fixture.day',d::text,true);
  insert into rotas_private.runs(user_id,game_date,slug,status,state,points,errors,finished_at)
  select id,d,'folha','finished','{}',case when id=who then 0 else 75 end,
    case when id=who then 5 else 1 end,now() from public.user_profiles;
  board := public.get_imos_monthly_leaderboard();
  assert jsonb_array_length(board->'rows')=101 and board#>>'{rows,99,rank}'='1'
    and board#>>'{rows,100,rank}'='105' and board#>>'{rows,100,mine}'='true';
  perform set_config('fixture.day','2026-12-15',true);
end $$;
set local role anon;
select public.get_imos_day(),jsonb_array_length(public.get_imos_monthly_leaderboard()->'rows');
