-- BotBook: configure a single, verified email as the first Super Admin.
alter table public.botmonchoo_runtime_config add column if not exists bootstrap_admin_email text;

create or replace function private.claim_botmonchoo_super_admin(p_user_id uuid)
returns boolean language plpgsql security definer set search_path=public,auth,pg_temp as $$
declare v_email text; v_expected text;
begin
  perform pg_advisory_xact_lock(hashtext('botmonchoo_first_super_admin'));
  select lower(email) into v_email from auth.users where id=p_user_id;
  select lower(bootstrap_admin_email) into v_expected from public.botmonchoo_runtime_config where singleton=true;
  if v_email is null or v_expected is null or v_email<>v_expected then return false; end if;
  if exists(select 1 from public.admin_roles where role='super_admin' and user_id<>p_user_id) then return false; end if;
  insert into public.admin_roles(user_id,role) values(p_user_id,'super_admin')
    on conflict(user_id) do update set role='super_admin';
  return true;
end; $$;

create or replace function public.botmonchoo_claim_super_admin(p_user_id uuid)
returns boolean language sql security definer set search_path=public,private,pg_temp as $$
  select private.claim_botmonchoo_super_admin(p_user_id);
$$;
revoke all on function public.botmonchoo_claim_super_admin(uuid) from public,anon,authenticated;
grant execute on function public.botmonchoo_claim_super_admin(uuid) to service_role;
revoke all on function private.claim_botmonchoo_super_admin(uuid) from public,anon,authenticated;
