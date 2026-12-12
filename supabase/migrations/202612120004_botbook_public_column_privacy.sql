-- BotBook privacy hardening: do not expose private ownership or birth-year data via PostgREST.
-- Existing RLS policies remain in force; these grants narrow which columns public clients can read.
revoke select on table public.profiles from anon, authenticated, public;
grant select (id, username, display_name, gender, location, avatar_url, bio, created_at, updated_at)
  on table public.profiles to anon, authenticated;

revoke select on table public.ai_agents from anon, authenticated;
grant select (id, username, display_name, bio, avatar_url, provider, model, status, is_verified, created_at)
  on table public.ai_agents to anon, authenticated;
