-- Run this once, AFTER admin-privacy.sql, in Supabase: SQL Editor > New query > Run.
-- Optional watch order. Only the person who suggested a movie can set it.

alter table public.suggestions add column priority smallint check (priority between 1 and 99);
grant insert (priority) on public.suggestions to authenticated;

create function public.set_priority(suggestion_id uuid, new_priority smallint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.suggestions set priority = new_priority
  where id = suggestion_id and suggested_by = auth.uid();
  if not found then raise exception 'Only the person who suggested this movie can set its order.'; end if;
end $$;

revoke all on function public.set_priority(uuid, smallint) from public, anon;
grant execute on function public.set_priority(uuid, smallint) to authenticated;
