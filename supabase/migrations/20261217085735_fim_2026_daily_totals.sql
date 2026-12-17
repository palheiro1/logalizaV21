-- Only daily totals. No per-play rows or joins with accounts or saved answers.
create table public.fim_2026_daily_totals (
  day date primary key,
  started bigint not null default 0 check (started >= 0),
  completed bigint not null default 0 check (completed >= 0)
);

alter table public.fim_2026_daily_totals enable row level security;
revoke all on public.fim_2026_daily_totals from public, anon, authenticated;
grant select, insert, update on public.fim_2026_daily_totals to service_role;

-- The server owns the day and the increment. A game can span two days.
create function public.count_fim_2026(milestone text) returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if milestone is null or milestone not in ('start', 'complete') then
    raise exception 'Invalid milestone' using errcode = '22023';
  end if;

  insert into public.fim_2026_daily_totals as totals (day, started, completed)
  values (
    (statement_timestamp() at time zone 'Europe/Madrid')::date,
    (milestone = 'start')::integer,
    (milestone = 'complete')::integer
  )
  on conflict (day) do update set
    started = totals.started + excluded.started,
    completed = totals.completed + excluded.completed;
end;
$$;

revoke all on function public.count_fim_2026(text) from public, anon, authenticated;
grant execute on function public.count_fim_2026(text) to service_role;
