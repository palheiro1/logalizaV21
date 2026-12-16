create role anon;
create role authenticated;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
create function auth.jwt() returns jsonb language sql stable as $$
 select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb
$$;
create table public.user_profiles (id uuid primary key, username varchar(50) unique, avatar_emoji varchar(16), avatar_color varchar(20));
insert into public.user_profiles select ('10000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid, 'Test '||i,'😀','blue' from generate_series(1,105) i;
