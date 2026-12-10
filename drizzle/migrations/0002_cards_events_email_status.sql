create table public.cards (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,60}$'),
  owner_id uuid,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index cards_owner_id_key on public.cards (owner_id) where owner_id is not null;
grant select on public.cards to authenticated;
grant all on public.cards to service_role;
alter table public.cards enable row level security;
create policy "Owners can read own card" on public.cards
  for select to authenticated using (owner_id = (select auth.uid()));

-- Public read of one card. "tier" is what the owner's plan allows today: FREE for cards
-- without an account or with an expired plan.
create or replace function public.public_card(_slug text)
returns jsonb language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'data', c.data,
    'tier', coalesce((
      select m.tier from public.memberships m
      where m.user_id = c.owner_id and m.tier <> 'free' and m.expires_at > now()
    ), 'free')
  )
  from public.cards c where c.slug = _slug
$$;
revoke execute on function public.public_card(text) from public;
grant execute on function public.public_card(text) to anon, authenticated, service_role;

create table public.card_events (
  id bigint generated always as identity primary key,
  slug text not null references public.cards(slug) on delete cascade,
  kind text not null check (kind in ('view', 'click')),
  button text,
  created_at timestamptz not null default now()
);
create index card_events_slug_created_idx on public.card_events (slug, created_at desc);
grant all on public.card_events to service_role;
alter table public.card_events enable row level security;

create or replace function public.track_card_event(_slug text, _kind text, _button text default null)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if _kind not in ('view', 'click') then return; end if;
  if _kind = 'click' and (_button is null or _button !~ '^[a-z]{1,20}$') then return; end if;
  insert into public.card_events (slug, kind, button)
  select c.slug, _kind, case when _kind = 'click' then _button end
  from public.cards c where c.slug = _slug;
end $$;
revoke execute on function public.track_card_event(text, text, text) from public;
grant execute on function public.track_card_event(text, text, text) to anon, authenticated;

-- Statistics of the caller's own card; SUPER PRO only.
create or replace function public.my_card_stats()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  _uid uuid := auth.uid();
  _slug text;
  _today timestamptz := date_trunc('day', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta';
  _week timestamptz;
begin
  if _uid is null then raise exception 'not signed in'; end if;
  if not exists (
    select 1 from public.memberships
    where user_id = _uid and tier = 'superpro' and expires_at > now()
  ) then raise exception 'superpro only'; end if;
  select slug into _slug from public.cards where owner_id = _uid;
  if _slug is null then return null; end if;
  _week := _today - interval '6 days';
  return jsonb_build_object(
    'views_today', (select count(*) from public.card_events
      where slug = _slug and kind = 'view' and created_at >= _today),
    'views_week', (select count(*) from public.card_events
      where slug = _slug and kind = 'view' and created_at >= _week),
    'clicks', coalesce((
      select jsonb_object_agg(button, n) from (
        select button, count(*) as n from public.card_events
        where slug = _slug and kind = 'click' and created_at >= _week
        group by button
      ) t
    ), '{}'::jsonb)
  );
end $$;
revoke execute on function public.my_card_stats() from public, anon;
grant execute on function public.my_card_stats() to authenticated;

alter table public.memberships
  add column approval_email_status text check (approval_email_status in ('sent', 'failed')),
  add column approval_email_at timestamptz,
  add column reminder_email_status text check (reminder_email_status in ('sent', 'failed')),
  add column reminder_email_at timestamptz,
  add column reminder_for timestamptz;