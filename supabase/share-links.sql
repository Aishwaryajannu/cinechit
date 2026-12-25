-- Run this once, AFTER schema.sql, in Supabase: SQL Editor > New query > Run.
-- It adds lists that can be opened by link without an account.

create table public.share_lists (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  guest_name text not null check (length(trim(guest_name)) between 1 and 40),
  created_by uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  claimed_by uuid references public.profiles on delete set null,
  claimed_at timestamptz
);

alter table public.suggestions alter column suggested_to drop not null;
alter table public.suggestions add column list_id uuid references public.share_lists on delete cascade;
alter table public.suggestions add constraint one_receiver check (num_nonnulls(suggested_to, list_id) = 1);
alter table public.suggestions add constraint once_per_shared_list unique (list_id, tmdb_id);

alter table public.share_lists enable row level security;
revoke all on public.share_lists from anon, authenticated;
grant select, delete on public.share_lists to authenticated;
grant insert (guest_name, created_by) on public.share_lists to authenticated;
grant select, update on public.share_lists, public.suggestions to service_role;
grant insert (list_id) on public.suggestions to authenticated;

create policy "members see shared lists" on public.share_lists
  for select to authenticated using (true);
create policy "members create their own lists" on public.share_lists
  for insert to authenticated with check (created_by = auth.uid());
create policy "creators delete their lists" on public.share_lists
  for delete to authenticated using (created_by = auth.uid());

drop policy "members suggest as themselves" on public.suggestions;
create policy "members suggest as themselves" on public.suggestions
  for insert to authenticated with check (
    suggested_by = auth.uid()
    and (suggestions.list_id is null or exists (
      select 1 from public.share_lists s
      where s.id = suggestions.list_id and s.created_by = auth.uid() and s.claimed_at is null))
  );

-- Moves a shared list into a new account. Only the server may call it, and only once per link.
create function public.claim_share_list(list_token text, new_user uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare found_id uuid;
begin
  update public.share_lists set claimed_by = new_user, claimed_at = now()
    where token = list_token and claimed_at is null returning id into found_id;
  if found_id is null then return false; end if;
  update public.suggestions set suggested_to = new_user, list_id = null where list_id = found_id;
  return true;
end $$;

revoke all on function public.claim_share_list(text, uuid) from public, anon, authenticated;
grant execute on function public.claim_share_list(text, uuid) to service_role;
