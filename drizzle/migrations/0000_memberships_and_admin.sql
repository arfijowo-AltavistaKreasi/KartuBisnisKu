create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read own roles" on public.user_roles
  for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.admin_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role public.app_role not null default 'admin',
  used_at timestamptz,
  created_at timestamptz not null default now()
);
grant all on public.admin_invitations to service_role;
alter table public.admin_invitations enable row level security;

create table public.memberships (
  user_id uuid primary key,
  name text not null default '',
  email text not null default '',
  tier text not null default 'free' check (tier in ('free', 'pro', 'superpro')),
  status text not null default 'none' check (status in ('none', 'pending', 'active')),
  requested_tier text check (requested_tier in ('pro', 'superpro')),
  requested_founder boolean not null default false,
  requested_at timestamptz,
  is_founder boolean not null default false,
  activated_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.memberships to authenticated;
grant all on public.memberships to service_role;
alter table public.memberships enable row level security;
create policy "Users can read own membership" on public.memberships
  for select to authenticated using (auth.uid() = user_id);
create policy "Admins can read all memberships" on public.memberships
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Founder slots are taken only by accounts an admin activated at the Founder price.
create or replace function public.founder_slots_used()
returns integer language sql stable security definer set search_path = public
as $$
  select count(*)::int from public.memberships where is_founder and tier <> 'free'
$$;
revoke execute on function public.founder_slots_used() from public;
grant execute on function public.founder_slots_used() to anon, authenticated, service_role;

-- The signed-in user says "I have transferred": only marks the request, never the plan.
create or replace function public.request_upgrade(_tier text, _name text, _email text)
returns void language plpgsql security definer set search_path = public
as $$
declare
  _uid uuid := auth.uid();
  _founder boolean := public.founder_slots_used() < 58;
begin
  if _uid is null then raise exception 'not signed in'; end if;
  if _tier not in ('pro', 'superpro') then raise exception 'invalid tier'; end if;
  insert into public.memberships (user_id, name, email, status, requested_tier, requested_founder, requested_at)
  values (_uid, left(coalesce(_name, ''), 200), left(coalesce(_email, ''), 320), 'pending', _tier, _founder, now())
  on conflict (user_id) do update set
    name = case when excluded.name <> '' then excluded.name else public.memberships.name end,
    email = case when excluded.email <> '' then excluded.email else public.memberships.email end,
    status = 'pending',
    requested_tier = excluded.requested_tier,
    requested_founder = excluded.requested_founder,
    requested_at = now(),
    updated_at = now();
end $$;
revoke execute on function public.request_upgrade(text, text, text) from public, anon;
grant execute on function public.request_upgrade(text, text, text) to authenticated;

-- Admin only: set a user's plan. A paid plan runs for one year from now.
create or replace function public.admin_set_membership(_user_id uuid, _tier text)
returns void language plpgsql security definer set search_path = public
as $$
declare
  _was_founder boolean;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'admin only'; end if;
  if _tier not in ('free', 'pro', 'superpro') then raise exception 'invalid tier'; end if;
  perform pg_advisory_xact_lock(580058);
  select is_founder and tier <> 'free' into _was_founder from public.memberships where user_id = _user_id;
  if not found then raise exception 'user not found'; end if;
  if _tier = 'free' then
    update public.memberships set tier = 'free', status = 'none', is_founder = false,
      requested_tier = null, requested_founder = false, requested_at = null,
      activated_at = null, expires_at = null, updated_at = now()
    where user_id = _user_id;
  else
    update public.memberships set tier = _tier, status = 'active',
      is_founder = _was_founder or public.founder_slots_used() < 58,
      requested_tier = null, requested_founder = false, requested_at = null,
      activated_at = now(), expires_at = now() + interval '1 year', updated_at = now()
    where user_id = _user_id;
  end if;
end $$;
revoke execute on function public.admin_set_membership(uuid, text) from public, anon;
grant execute on function public.admin_set_membership(uuid, text) to authenticated;