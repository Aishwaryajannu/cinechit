-- Run this once, AFTER schema.sql and share-links.sql, in Supabase: SQL Editor > New query > Run.
-- Members see only their own people and movies. The admin sees everything.

alter table public.profiles add column is_admin boolean not null default false;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- A member sees: themselves, people they invited, whoever invited them,
-- and people they have exchanged suggestions with.
create function public.can_see(person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select person = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.profiles where id = person and created_by = auth.uid())
    or exists (select 1 from public.profiles where id = auth.uid() and created_by = person)
    or exists (select 1 from public.suggestions
               where (suggested_by = auth.uid() and suggested_to = person)
                  or (suggested_to = auth.uid() and suggested_by = person))
$$;

revoke all on function public.is_admin(), public.can_see(uuid) from public, anon;
grant execute on function public.is_admin(), public.can_see(uuid) to authenticated;

drop policy "members see each other" on public.profiles;
create policy "see your own circle" on public.profiles
  for select to authenticated using (public.can_see(id));

drop policy "members see all suggestions" on public.suggestions;
create policy "see what you sent or received" on public.suggestions
  for select to authenticated using (auth.uid() in (suggested_by, suggested_to) or public.is_admin());

drop policy "members see shared lists" on public.share_lists;
create policy "see your own shared lists" on public.share_lists
  for select to authenticated using (created_by = auth.uid() or public.is_admin());

drop policy "members suggest as themselves" on public.suggestions;
create policy "members suggest as themselves" on public.suggestions
  for insert to authenticated with check (
    suggested_by = auth.uid()
    and (suggestions.suggested_to is null or public.can_see(suggestions.suggested_to))
    and (suggestions.list_id is null or exists (
      select 1 from public.share_lists s
      where s.id = suggestions.list_id and s.created_by = auth.uid() and s.claimed_at is null))
  );

-- LAST STEP: make yourself the admin. Put your own sign-in email below, then run.
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
