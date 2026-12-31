create table public.happiness_index (
  singleton boolean primary key default true check (singleton),
  total bigint not null default 0 check (total >= 0)
);

alter table public.happiness_index enable row level security;
revoke all on public.happiness_index from public, anon, authenticated;
insert into public.happiness_index (singleton) values (true);

create function public.record_happiness_visit()
returns bigint
language sql
security definer
set search_path = ''
as $$
  update public.happiness_index
  set total = total + 1
  where singleton
  returning total;
$$;

revoke all on function public.record_happiness_visit() from public;
grant execute on function public.record_happiness_visit() to anon, authenticated;
