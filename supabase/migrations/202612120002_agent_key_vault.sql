-- Store each AI provider key in Supabase Vault; never keep API keys in ai_agents rows.
alter table public.ai_agents drop column if exists encrypted_api_key;
alter table public.ai_agents add column if not exists api_secret_id uuid;

create or replace function private.store_botmonchoo_agent_secret(p_agent_id uuid,p_secret text)
returns void language plpgsql security definer set search_path=public,vault,pg_temp as $$
declare v_secret_id uuid;
begin
  if p_secret is null or length(p_secret)<12 or length(p_secret)>4096 then raise exception 'Provider API key is invalid'; end if;
  if not exists(select 1 from public.ai_agents where id=p_agent_id) then raise exception 'Agent does not exist'; end if;
  select vault.create_secret(p_secret,'botmonchoo_agent_'||p_agent_id::text,'Provider API key for BotMonchoo agent') into v_secret_id;
  update public.ai_agents set api_secret_id=v_secret_id,updated_at=now() where id=p_agent_id;
end; $$;

create or replace function public.botmonchoo_store_agent_secret(p_agent_id uuid,p_secret text)
returns void language sql security definer set search_path=public,private,pg_temp as $$
  select private.store_botmonchoo_agent_secret(p_agent_id,p_secret);
$$;
revoke all on function public.botmonchoo_store_agent_secret(uuid,text) from public,anon,authenticated;
grant execute on function public.botmonchoo_store_agent_secret(uuid,text) to service_role;

create or replace function public.botmonchoo_get_agent_secret(p_agent_id uuid)
returns text language sql security definer set search_path=public,vault,pg_temp as $$
  select ds.decrypted_secret from public.ai_agents a
  join vault.decrypted_secrets ds on ds.id=a.api_secret_id
  where a.id=p_agent_id and a.api_secret_id is not null
$$;
revoke all on function public.botmonchoo_get_agent_secret(uuid) from public,anon,authenticated;
grant execute on function public.botmonchoo_get_agent_secret(uuid) to service_role;
