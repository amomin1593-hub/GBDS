begin;

create table gbds_private.access_requests (
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'revoked')),
  access_level public.access_level not null default 'Coordinator' check (access_level in ('Coordinator', 'Viewer')),
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users(id) on delete set null,
  primary key (auth_user_id, email)
);
alter table gbds_private.access_requests enable row level security;
revoke all on gbds_private.access_requests from public, anon, authenticated, service_role;

-- Admin authority is independent of the editable executive directory.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    where u.id = auth.uid() and u.email_confirmed_at is not null
      and lower(u.email) in ('252370048@gift.edu.pk', 'singularitytabraizkhan@gmail.com')
  );
$$;

-- Carry over existing active Viewer and Coordinator approvals.
insert into gbds_private.access_requests
  (auth_user_id, email, status, access_level, requested_at, decided_at)
select u.id, lower(u.email), 'approved', a.access_level, a.approved_at, a.approved_at
from gbds_private.portal_approvals a
join public.executive_directory d using (member_id, auth_user_id, access_level)
join auth.users u on u.id = a.auth_user_id and lower(u.email) = lower(d.email)
where a.access_level in ('Viewer', 'Coordinator')
  and d.member_status = 'Active' and u.email_confirmed_at is not null;

create or replace function public.approved_portal_profile()
returns table (member_id bigint, full_name text, designation text, access_level public.access_level, member_status public.member_status)
language sql stable security definer set search_path = '' as $$
  select d.member_id, coalesce(d.full_name, u.email),
    case when owner.is_admin then 'Portal owner' else coalesce(d.designation, 'Team member') end,
    case when owner.is_admin then 'Admin'::public.access_level else r.access_level end,
    case when owner.is_admin then 'Active'::public.member_status
         else coalesce(d.member_status, 'Active') end
  from auth.users u
  cross join (select public.is_admin() as is_admin) owner
  left join public.executive_directory d on d.auth_user_id = u.id and lower(d.email) = lower(u.email)
  left join gbds_private.access_requests r
    on r.auth_user_id = u.id and r.email = lower(u.email) and r.status = 'approved'
  where u.id = auth.uid() and u.email_confirmed_at is not null
    and (owner.is_admin or r.auth_user_id is not null);
$$;

create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.approved_portal_profile() where member_status = 'Active');
$$;

create function public.request_portal_access()
returns text language plpgsql security definer set search_path = '' as $$
declare
  account_id uuid := auth.uid();
  verified_email text;
  request_status text;
begin
  if public.is_admin() then return 'approved'; end if;
  select lower(u.email) into verified_email from auth.users u
    where u.id = account_id and u.email_confirmed_at is not null;
  if verified_email is null then return 'unverified'; end if;

  insert into gbds_private.access_requests (auth_user_id, email)
    values (account_id, verified_email) on conflict do nothing;
  select r.status into request_status from gbds_private.access_requests r
    where r.auth_user_id = account_id and r.email = verified_email;
  return request_status;
end;
$$;

create function public.portal_access_requests()
returns table (auth_user_id uuid, email text, status text, access_level public.access_level, requested_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.auth_user_id, r.email, r.status, r.access_level, r.requested_at
  from gbds_private.access_requests r
  join auth.users u on u.id = r.auth_user_id and lower(u.email) = r.email and u.email_confirmed_at is not null
  where public.is_admin()
  order by (r.status = 'pending') desc, r.requested_at desc;
$$;

create function public.decide_portal_access(p_account_id uuid, p_email text, p_decision text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only a portal owner can review access requests.' using errcode = '42501';
  end if;
  update gbds_private.access_requests r
  set status = p_decision,
      access_level = case when p_decision = 'approved' then 'Coordinator'::public.access_level else r.access_level end,
      decided_by = auth.uid(), decided_at = now()
  from auth.users u
  where r.auth_user_id = p_account_id and r.email = p_email
    and u.id = r.auth_user_id and lower(u.email) = r.email and u.email_confirmed_at is not null
    and r.email not in ('252370048@gift.edu.pk', 'singularitytabraizkhan@gmail.com')
    and ((p_decision = 'approved' and r.status in ('pending', 'declined', 'revoked'))
      or (p_decision = 'declined' and r.status = 'pending')
      or (p_decision = 'revoked' and r.status = 'approved'));
  return found;
end;
$$;

revoke all on function public.request_portal_access(), public.portal_access_requests(),
  public.decide_portal_access(uuid, text, text) from public, anon;
grant execute on function public.request_portal_access(), public.portal_access_requests(),
  public.decide_portal_access(uuid, text, text) to authenticated;

commit;
