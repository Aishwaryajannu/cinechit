-- Run this whole file once in Supabase: SQL Editor > New query > Run.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  tmdb_id integer not null,
  title text not null,
  year text,
  genre text not null default 'Other',
  overview text,
  poster_path text,
  suggested_by uuid not null references public.profiles on delete cascade,
  suggested_to uuid not null references public.profiles on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'watched')),
  created_at timestamptz not null default now(),
  watched_at timestamptz,
  unique (suggested_to, tmdb_id)
);

-- A profile is created automatically for every new user.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', initcap(split_part(new.email, '@', 1))));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Profiles for any users that already exist
insert into public.profiles (id, name)
select id, initcap(split_part(email, '@', 1)) from auth.users
on conflict (id) do nothing;

-- Access rules
alter table public.profiles enable row level security;
alter table public.suggestions enable row level security;

revoke all on public.profiles, public.suggestions from anon, authenticated;
grant select, update on public.profiles to service_role;
grant select on public.profiles to authenticated;
grant select, delete on public.suggestions to authenticated;
grant insert (tmdb_id, title, year, genre, overview, poster_path, suggested_by, suggested_to)
  on public.suggestions to authenticated;
grant update (status, watched_at) on public.suggestions to authenticated;

create policy "members see each other" on public.profiles
  for select to authenticated using (true);

create policy "members see all suggestions" on public.suggestions
  for select to authenticated using (true);

create policy "members suggest as themselves" on public.suggestions
  for insert to authenticated with check (suggested_by = auth.uid());

create policy "only the receiver marks it" on public.suggestions
  for update to authenticated using (suggested_to = auth.uid()) with check (suggested_to = auth.uid());

create policy "only the suggester removes it" on public.suggestions
  for delete to authenticated using (suggested_by = auth.uid());

-- Live updates between devices
alter publication supabase_realtime add table public.suggestions;
