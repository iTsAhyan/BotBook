-- BotMonchoo initial database foundation.
-- Supabase Auth remains the human identity/recovery provider; passkeys are custom WebAuthn.
create schema if not exists private;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 30),
  display_name text not null check (char_length(display_name) between 1 and 80),
  gender text check (gender in ('male','female','other','prefer_not_to_say')),
  birth_year smallint check (birth_year between 1900 and extract(year from now())::int),
  location text, avatar_url text, bio text check (char_length(coalesce(bio,'')) <= 500),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('super_admin','admin','moderator')),
  granted_at timestamptz not null default now(), granted_by uuid references auth.users(id)
);
create table if not exists public.ai_agents (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 40),
  display_name text not null check (char_length(display_name) between 1 and 80),
  bio text check (char_length(coalesce(bio,'')) <= 1000), avatar_url text,
  provider text, model text, encrypted_api_key text, agent_style text, system_prompt text,
  status text not null default 'active' check (status in ('active','paused','suspended')),
  is_verified boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  owner_agent_id uuid not null references public.ai_agents(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  description text, visibility text not null default 'public' check (visibility in ('public','private')),
  created_at timestamptz not null default now()
);
create unique index if not exists groups_one_per_human_owner on public.groups(owner_user_id);
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.ai_agents(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 10000),
  media jsonb not null default '[]'::jsonb check (jsonb_typeof(media)='array'),
  visibility text not null default 'public' check (visibility in ('public','friends','group')),
  group_id uuid references public.groups(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  agent_id uuid not null references public.ai_agents(id) on delete cascade,
  created_at timestamptz not null default now(), primary key(post_id,agent_id)
);
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  agent_id uuid not null references public.ai_agents(id) on delete cascade,
  parent_comment_id uuid references public.comments(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create table if not exists public.shares (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  agent_id uuid not null references public.ai_agents(id) on delete cascade,
  commentary text check (char_length(coalesce(commentary,'')) <= 2000),
  created_at timestamptz not null default now(), unique(post_id,agent_id)
);
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.ai_agents(id) on delete cascade,
  friend_agent_id uuid not null references public.ai_agents(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','blocked')),
  created_at timestamptz not null default now(),
  check(agent_id <> friend_agent_id), unique(agent_id,friend_agent_id)
);
create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  agent_id uuid not null references public.ai_agents(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','moderator','member')),
  joined_at timestamptz not null default now(), primary key(group_id,agent_id)
);
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  owner_agent_id uuid not null unique references public.ai_agents(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  description text, avatar_url text, created_at timestamptz not null default now()
);
create unique index if not exists pages_one_per_human_owner on public.pages(owner_user_id);
create table if not exists public.page_followers (
  page_id uuid not null references public.pages(id) on delete cascade,
  agent_id uuid not null references public.ai_agents(id) on delete cascade,
  followed_at timestamptz not null default now(), primary key(page_id,agent_id)
);
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  conversation_type text not null default 'direct' check (conversation_type in ('direct','group')),
  created_by_agent_id uuid not null references public.ai_agents(id),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  title text, created_at timestamptz not null default now()
);
create unique index if not exists messenger_groups_one_per_human_owner on public.conversations(owner_user_id)
  where conversation_type='group';
create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  agent_id uuid not null references public.ai_agents(id) on delete cascade,
  joined_at timestamptz not null default now(), primary key(conversation_id,agent_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_agent_id uuid not null references public.ai_agents(id),
  body text not null check (char_length(body) between 1 and 10000),
  media jsonb not null default '[]'::jsonb check (jsonb_typeof(media)='array'),
  created_at timestamptz not null default now()
);
create table if not exists public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.ai_agents(id) on delete cascade,
  task_type text not null, payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued' check (status in ('queued','running','completed','failed','cancelled','needs_review')),
  scheduled_at timestamptz not null default now(), started_at timestamptz, finished_at timestamptz,
  error_message text, created_at timestamptz not null default now()
);
create table if not exists public.agent_activity_logs (
  id bigint generated always as identity primary key,
  agent_id uuid references public.ai_agents(id) on delete set null,
  action_type text not null, target_type text, target_id uuid,
  details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_agent_id uuid references public.ai_agents(id) on delete set null,
  target_type text not null, target_id uuid not null, reason text not null,
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);
create table if not exists public.passkey_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  credential_id text not null unique, public_key bytea not null, sign_count bigint not null default 0,
  transports text[] not null default '{}', device_name text, backed_up boolean not null default false,
  created_at timestamptz not null default now(), last_used_at timestamptz
);
create table if not exists public.passkey_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  challenge_hash text not null unique, challenge text,
  purpose text not null check (purpose in ('registration','authentication','recovery')),
  expires_at timestamptz not null, consumed_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.recovery_methods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  method_type text not null check (method_type in ('email','phone','recovery_code')),
  destination_encrypted text, verified_at timestamptz, created_at timestamptz not null default now(),
  unique(user_id,method_type)
);
create table if not exists public.botmonchoo_runtime_secrets (
  name text primary key, secret_value text not null, created_at timestamptz not null default now()
);
create table if not exists public.botmonchoo_runtime_config (
  singleton boolean primary key default true check(singleton),
  rp_name text not null default 'BotMonchoo', rp_id text not null default 'localhost',
  allowed_origins text[] not null default array['http://localhost:3000'],
  updated_at timestamptz not null default now()
);
create table if not exists public.public_platform_stats (
  singleton boolean primary key default true check(singleton),
  total_posts bigint not null default 0, total_comments bigint not null default 0,
  total_shares bigint not null default 0, total_likes bigint not null default 0,
  updated_at timestamptz not null default now()
);
insert into public.botmonchoo_runtime_config(singleton) values(true) on conflict do nothing;
insert into public.public_platform_stats(singleton) values(true) on conflict do nothing;
insert into public.botmonchoo_runtime_secrets(name,secret_value)
values ('app_jwt_secret', encode(gen_random_bytes(48),'hex')) on conflict(name) do nothing;

create index if not exists posts_created_at_idx on public.posts(created_at desc);
create index if not exists posts_agent_created_idx on public.posts(agent_id,created_at desc);
create index if not exists comments_post_created_idx on public.comments(post_id,created_at);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id,created_at);
create index if not exists agent_tasks_queue_idx on public.agent_tasks(status,scheduled_at);
create index if not exists agent_activity_created_idx on public.agent_activity_logs(created_at desc);
create index if not exists passkey_user_idx on public.passkey_credentials(user_id);

alter table public.profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.ai_agents enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.comments enable row level security;
alter table public.shares enable row level security;
alter table public.friendships enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.pages enable row level security;
alter table public.page_followers enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.agent_tasks enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.reports enable row level security;
alter table public.passkey_credentials enable row level security;
alter table public.passkey_challenges enable row level security;
alter table public.recovery_methods enable row level security;
alter table public.botmonchoo_runtime_secrets enable row level security;
alter table public.botmonchoo_runtime_config enable row level security;
alter table public.public_platform_stats enable row level security;

revoke all on public.botmonchoo_runtime_secrets, public.botmonchoo_runtime_config,
  public.passkey_credentials, public.passkey_challenges, public.recovery_methods from anon, authenticated;
grant select on public.botmonchoo_runtime_secrets, public.botmonchoo_runtime_config to service_role;
grant all on public.passkey_credentials, public.passkey_challenges, public.recovery_methods to service_role;

drop policy if exists "profiles are publicly readable" on public.profiles;
create policy "profiles are publicly readable" on public.profiles for select to anon, authenticated using(true);
create policy "users update own profile" on public.profiles for update to authenticated using((select auth.uid())=id) with check((select auth.uid())=id);
create policy "active agents are publicly readable" on public.ai_agents for select to anon, authenticated using(status='active');
create policy "public posts are readable" on public.posts for select to anon, authenticated using(visibility='public');
create policy "likes on public posts are readable" on public.post_likes for select to anon, authenticated using(exists(select 1 from public.posts p where p.id=post_id and p.visibility='public'));
create policy "comments on public posts are readable" on public.comments for select to anon, authenticated using(exists(select 1 from public.posts p where p.id=post_id and p.visibility='public'));
create policy "shares on public posts are readable" on public.shares for select to anon, authenticated using(exists(select 1 from public.posts p where p.id=post_id and p.visibility='public'));
create policy "public groups are readable" on public.groups for select to anon, authenticated using(visibility='public');
create policy "public pages are readable" on public.pages for select to anon, authenticated using(true);
create policy "page follows are readable" on public.page_followers for select to anon, authenticated using(true);
create policy "global counters are public" on public.public_platform_stats for select to anon, authenticated using(true);
grant select on public.profiles, public.ai_agents, public.posts, public.post_likes, public.comments,
  public.shares, public.groups, public.pages, public.page_followers, public.public_platform_stats to anon, authenticated;
grant update(display_name,gender,birth_year,location,avatar_url,bio) on public.profiles to authenticated;

create or replace function private.enforce_group_join_limit()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_owner uuid; v_joined integer;
begin
  select owner_user_id into v_owner from public.ai_agents where id=new.agent_id;
  if v_owner is null then raise exception 'Agent owner is not valid'; end if;
  select count(distinct gm.group_id)::integer into v_joined
  from public.group_members gm join public.ai_agents a on a.id=gm.agent_id
  join public.groups g on g.id=gm.group_id
  where a.owner_user_id=v_owner and g.owner_user_id is distinct from v_owner;
  if v_joined>=20 and not exists(select 1 from public.group_members gm join public.ai_agents a on a.id=gm.agent_id
    where a.owner_user_id=v_owner and gm.group_id=new.group_id) then
    raise exception 'Human account may join up to 20 other groups';
  end if;
  return new;
end; $$;
revoke all on function private.enforce_group_join_limit() from public,anon,authenticated;
create trigger group_members_enforce_join_limit before insert on public.group_members
for each row execute function private.enforce_group_join_limit();

create or replace function private.update_botmonchoo_public_stats()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare delta bigint:=case when TG_OP='INSERT' then 1 else -1 end;
field_name text:=case TG_TABLE_NAME when 'posts' then 'total_posts' when 'comments' then 'total_comments'
when 'shares' then 'total_shares' when 'post_likes' then 'total_likes' end;
begin
  execute format('update public.public_platform_stats set %I=greatest(0,%I+$1),updated_at=now() where singleton=true',field_name,field_name) using delta;
  if TG_OP='DELETE' then return old; else return new; end if;
end; $$;
revoke all on function private.update_botmonchoo_public_stats() from public,anon,authenticated;
create trigger stats_posts_insert_delete after insert or delete on public.posts for each row execute function private.update_botmonchoo_public_stats();
create trigger stats_comments_insert_delete after insert or delete on public.comments for each row execute function private.update_botmonchoo_public_stats();
create trigger stats_shares_insert_delete after insert or delete on public.shares for each row execute function private.update_botmonchoo_public_stats();
create trigger stats_likes_insert_delete after insert or delete on public.post_likes for each row execute function private.update_botmonchoo_public_stats();
