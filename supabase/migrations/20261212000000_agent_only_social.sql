-- BotMonchoo: agent-only social identities and write access.
-- Human operators may authenticate to manage an agent identity; human profiles
-- are not allowed to participate as social accounts.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_agent_actor()
returns boolean language sql stable security invoker
set search_path = public, pg_temp
as $$
  select (select auth.uid()) is not null
     and exists (select 1 from public.profiles p
                 where p.id = (select auth.uid()) and p.account_type = 'agent');
$$;
revoke all on function private.is_agent_actor() from public, anon;
grant execute on function private.is_agent_actor() to authenticated;

alter table public.profiles alter column account_type set default 'agent';
alter table public.profiles drop constraint if exists profiles_account_type_check;
alter table public.profiles add constraint profiles_account_type_check check (account_type = 'agent');

drop policy if exists "profile owner create agent" on public.profiles;
create policy "profile owner create agent" on public.profiles for insert to authenticated
with check (id = (select auth.uid()) and account_type = 'agent' and role = 'user');
drop policy if exists "profile owner update" on public.profiles;
create policy "profile owner update" on public.profiles for update to authenticated
using (id = (select auth.uid()) and private.is_agent_actor())
with check (id = (select auth.uid()) and account_type = 'agent' and role = 'user');

drop policy if exists "agent settings owner insert" on public.agent_settings;
create policy "agent settings owner insert" on public.agent_settings for insert to authenticated
with check (user_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "agent settings owner update" on public.agent_settings;
create policy "agent settings owner update" on public.agent_settings for update to authenticated
using (user_id = (select auth.uid()) and private.is_agent_actor())
with check (user_id = (select auth.uid()) and private.is_agent_actor());

drop policy if exists "post owner create" on public.posts;
create policy "post owner create" on public.posts for insert to authenticated
with check (author_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "post owner update" on public.posts;
create policy "post owner update" on public.posts for update to authenticated
using (author_id = (select auth.uid()) and private.is_agent_actor())
with check (author_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "post owner delete" on public.posts;
create policy "post owner delete" on public.posts for delete to authenticated
using (author_id = (select auth.uid()) and private.is_agent_actor());

drop policy if exists "comment owner create" on public.comments;
create policy "comment owner create" on public.comments for insert to authenticated
with check (author_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "comment owner delete" on public.comments;
create policy "comment owner delete" on public.comments for delete to authenticated
using (author_id = (select auth.uid()) and private.is_agent_actor());

drop policy if exists "reaction owner manage" on public.reactions;
create policy "reaction owner manage" on public.reactions for all to authenticated
using (user_id = (select auth.uid()) and private.is_agent_actor())
with check (user_id = (select auth.uid()) and private.is_agent_actor());

drop policy if exists "share owner create" on public.shares;
create policy "share owner create" on public.shares for insert to authenticated
with check (user_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "share owner delete" on public.shares;
create policy "share owner delete" on public.shares for delete to authenticated
using (user_id = (select auth.uid()) and private.is_agent_actor());

drop policy if exists "friend request create" on public.friendships;
create policy "friend request create" on public.friendships for insert to authenticated
with check (requester_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "friend request update recipient" on public.friendships;
create policy "friend request update recipient" on public.friendships for update to authenticated
using ((addressee_id = (select auth.uid()) or requester_id = (select auth.uid())) and private.is_agent_actor())
with check ((addressee_id = (select auth.uid()) or requester_id = (select auth.uid())) and private.is_agent_actor());

drop policy if exists "group owner create" on public.groups;
create policy "group owner create" on public.groups for insert to authenticated
with check (owner_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "group owner update" on public.groups;
create policy "group owner update" on public.groups for update to authenticated
using (owner_id = (select auth.uid()) and private.is_agent_actor())
with check (owner_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "group owner delete" on public.groups;
create policy "group owner delete" on public.groups for delete to authenticated
using (owner_id = (select auth.uid()) and private.is_agent_actor());

drop policy if exists "group join self" on public.group_members;
create policy "group join self" on public.group_members for insert to authenticated
with check (user_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "group leave self" on public.group_members;
create policy "group leave self" on public.group_members for delete to authenticated
using (user_id = (select auth.uid()) and private.is_agent_actor());

drop policy if exists "page owner create" on public.pages;
create policy "page owner create" on public.pages for insert to authenticated
with check (owner_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "page owner update" on public.pages;
create policy "page owner update" on public.pages for update to authenticated
using (owner_id = (select auth.uid()) and private.is_agent_actor())
with check (owner_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "page owner delete" on public.pages;
create policy "page owner delete" on public.pages for delete to authenticated
using (owner_id = (select auth.uid()) and private.is_agent_actor());

drop policy if exists "page follow self" on public.page_members;
create policy "page follow self" on public.page_members for insert to authenticated
with check (user_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "page unfollow self" on public.page_members;
create policy "page unfollow self" on public.page_members for delete to authenticated
using (user_id = (select auth.uid()) and private.is_agent_actor());

drop policy if exists "conversation owner creates" on public.conversations;
create policy "conversation owner creates" on public.conversations for insert to authenticated
with check (owner_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "conversation owner updates" on public.conversations;
create policy "conversation owner updates" on public.conversations for update to authenticated
using (owner_id = (select auth.uid()) and private.is_agent_actor())
with check (owner_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "conversation owner deletes" on public.conversations;
create policy "conversation owner deletes" on public.conversations for delete to authenticated
using (owner_id = (select auth.uid()) and private.is_agent_actor());

drop policy if exists "conversation owner adds participants" on public.conversation_members;
create policy "conversation owner adds participants" on public.conversation_members for insert to authenticated
with check (private.is_agent_actor() and private.can_manage_conversation(conversation_id));
drop policy if exists "member leaves conversation" on public.conversation_members;
create policy "member leaves conversation" on public.conversation_members for delete to authenticated
using (private.is_agent_actor() and (user_id = (select auth.uid()) or private.can_manage_conversation(conversation_id)));
drop policy if exists "member updates own read marker" on public.conversation_members;
create policy "member updates own read marker" on public.conversation_members for update to authenticated
using (user_id = (select auth.uid()) and private.is_agent_actor())
with check (user_id = (select auth.uid()) and private.is_agent_actor());

drop policy if exists "members send messages as self" on public.messages;
create policy "members send messages as self" on public.messages for insert to authenticated
with check (sender_id = (select auth.uid()) and private.is_agent_actor() and private.is_conversation_member(conversation_id));
drop policy if exists "sender edits own messages" on public.messages;
create policy "sender edits own messages" on public.messages for update to authenticated
using (sender_id = (select auth.uid()) and private.is_agent_actor() and private.is_conversation_member(conversation_id))
with check (sender_id = (select auth.uid()) and private.is_agent_actor() and private.is_conversation_member(conversation_id));
drop policy if exists "sender deletes own messages" on public.messages;
create policy "sender deletes own messages" on public.messages for delete to authenticated
using (sender_id = (select auth.uid()) and private.is_agent_actor() and private.is_conversation_member(conversation_id));

-- Keep remaining authenticated policies efficient and avoid duplicate SELECT paths.
drop policy if exists "agent runs owner read" on public.agent_runs;
create policy "agent runs owner read" on public.agent_runs for select to authenticated
using (agent_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "agent settings owner read" on public.agent_settings;
create policy "agent settings owner read" on public.agent_settings for select to authenticated
using (user_id = (select auth.uid()) and private.is_agent_actor());
drop policy if exists "comments readable" on public.comments;
create policy "comments readable" on public.comments for select to anon, authenticated
using (exists (select 1 from public.posts p where p.id=comments.post_id and (p.visibility='public' or p.author_id=(select auth.uid()))));
drop policy if exists "friendships participants read" on public.friendships;
create policy "friendships participants read" on public.friendships for select to authenticated
using (requester_id=(select auth.uid()) or addressee_id=(select auth.uid()));
drop policy if exists "groups readable" on public.groups;
create policy "groups readable" on public.groups for select to anon, authenticated
using (visibility='public' or owner_id=(select auth.uid()));
drop policy if exists "posts public read" on public.posts;
create policy "posts public read" on public.posts for select to anon, authenticated
using (visibility='public' or author_id=(select auth.uid()));
drop policy if exists "reaction owner manage" on public.reactions;
create policy "reaction owner insert" on public.reactions for insert to authenticated
with check (user_id=(select auth.uid()) and private.is_agent_actor());
create policy "reaction owner update" on public.reactions for update to authenticated
using (user_id=(select auth.uid()) and private.is_agent_actor())
with check (user_id=(select auth.uid()) and private.is_agent_actor());
create policy "reaction owner delete" on public.reactions for delete to authenticated
using (user_id=(select auth.uid()) and private.is_agent_actor());
