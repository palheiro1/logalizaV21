-- Thursday of the centenary falls on 8 July 2027, slot 2 in a nine-week
-- cycle. Keep the two opening Thursdays and the order of the later stories.
-- Shift backwards to satisfy the unique (weekday,slot) constraint throughout.
do $$
begin
  if (select array_agg(slug order by slot) from rotas_private.rules where weekday=3)
    is distinct from array['rande','castelao','pambre','rosalia','sobrado','muralhas','castros','irmandinha']
    then raise exception 'Unexpected Thursday calendar'; end if;
  for i in reverse 7..2 loop
    update rotas_private.rules set slot=i+1 where weekday=3 and slot=i;
  end loop;
  insert into rotas_private.rules(weekday,slot,slug,rule) values
    (3,2,'pelerinaxes','{"start":"OUR","goal":"ORT","min":5,"route":["OUR","CHA","ULH","LUG","TCH","EUM","ORT"]}'::jsonb);
end $$;
