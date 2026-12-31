create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_name text check (char_length(preferred_name) <= 120)
);

create table public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  appearance jsonb not null default '{}'::jsonb
    check (jsonb_typeof(appearance) = 'object')
);

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;

revoke all on public.profiles, public.user_preferences from anon, authenticated;
grant select, insert, update, delete on public.profiles, public.user_preferences to authenticated;

create policy "Users manage their profile"
  on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their preferences"
  on public.user_preferences for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
