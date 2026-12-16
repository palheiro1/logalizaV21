-- A single private game per player and environment. Review answers must never
-- use up the player's one attempt when the special opens to everyone.
create table public.fim_2026_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  edition text not null check (edition in ('review', '2026')),
  answers smallint[] not null check (
    cardinality(answers) between 1 and 40 and array_ndims(answers) = 1
    and array_lower(answers, 1) = 1 and array_position(answers, null) is null
    and answers <@ array[0,1,2,3]::smallint[]
  ),
  revealed boolean not null,
  rival text check (rival ~ '^[A-Za-z0-9_-]{18,104}$'),
  challenge_name text check (char_length(challenge_name) <= 22),
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, edition)
);

alter table public.fim_2026_progress enable row level security;
revoke all on public.fim_2026_progress from public, anon, authenticated;
grant select, insert (user_id, edition, answers, revealed, rival, challenge_name),
  update (answers, revealed, rival, challenge_name)
  on public.fim_2026_progress to authenticated;

create policy "read own annual game" on public.fim_2026_progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "start own annual game" on public.fim_2026_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "advance own annual game" on public.fim_2026_progress
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function public.fim_2026_advance() returns trigger
  language plpgsql security invoker set search_path = ''
as $$
begin
  if new.answers[1:cardinality(old.answers)] is distinct from old.answers then
    raise exception 'An answer already recorded cannot change' using errcode = '23514';
  end if;
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.fim_2026_advance() from public, anon, authenticated;
create trigger fim_2026_advance before update on public.fim_2026_progress
  for each row execute function public.fim_2026_advance();
