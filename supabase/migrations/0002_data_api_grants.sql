-- Explicit Data API privileges for the VAYRONA client.
-- RLS policies in 0001_vayrona_core.sql remain the row-level security boundary.
-- Anonymous Supabase Auth users receive the authenticated Postgres role.

grant usage on schema public to authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select on table public.servers to authenticated;
grant select, insert, update on table public.characters to authenticated;
