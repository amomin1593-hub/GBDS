begin;

-- Only the database owner grants access. The app and API roles cannot edit approvals.
create schema if not exists gbds_private;
revoke all on schema gbds_private from public, anon, authenticated, service_role;

create table gbds_private.portal_approvals (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  member_id bigint not null unique references public.executive_directory(member_id) on delete cascade,
  access_level public.access_level not null,
  approved_at timestamptz not null default now()
);
alter table gbds_private.portal_approvals enable row level security;
revoke all on gbds_private.portal_approvals from public, anon, authenticated, service_role;

-- Existing directory records and roles stay intact. Approval additionally binds
-- the verified account, directory record and exact role.
create function public.approved_portal_profile()
returns table (member_id bigint, full_name text, designation text, access_level public.access_level, member_status public.member_status)
language sql stable security definer set search_path = '' as $$
  select d.member_id, d.full_name, d.designation, d.access_level, d.member_status
  from public.executive_directory d
  join gbds_private.portal_approvals a using (member_id, auth_user_id, access_level)
  join auth.users u on u.id = a.auth_user_id
  where a.auth_user_id = auth.uid() and u.email_confirmed_at is not null
    and lower(u.email) = lower(d.email);
$$;

revoke all on function public.approved_portal_profile() from public, anon;
grant execute on function public.approved_portal_profile() to authenticated;

create or replace function public.my_profile()
returns table (member_id bigint, full_name text, designation text, access_level public.access_level, member_status public.member_status)
language sql stable security definer set search_path = '' as $$
  select * from public.approved_portal_profile();
$$;

create or replace function public.current_member_id()
returns bigint language sql stable security definer set search_path = '' as $$
  select p.member_id from public.my_profile() p where p.member_status = 'Active';
$$;

create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.current_member_id() is not null;
$$;

create or replace function public.can_edit()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.my_profile()
                 where member_status = 'Active' and access_level in ('Admin', 'Coordinator'));
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.my_profile()
                 where member_status = 'Active' and access_level = 'Admin');
$$;

-- A single row lets image, alt text and revision change atomically.
create table public.homepage_hero (
  singleton boolean primary key default true check (singleton),
  image_base64 text not null check (char_length(image_base64) between 24 and 2000000),
  alt_text text not null check (char_length(btrim(alt_text)) between 1 and 160),
  revision uuid not null default gen_random_uuid()
);
alter table public.homepage_hero enable row level security;
revoke all on public.homepage_hero from public, anon, authenticated;
grant select on public.homepage_hero to anon, authenticated;
grant insert, update, delete on public.homepage_hero to authenticated;
create policy "Public homepage image" on public.homepage_hero for select to anon, authenticated using (true);
create policy "Approved admins manage homepage image" on public.homepage_hero for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

commit;
