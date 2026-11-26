-- Legacy setup for deployments that have not applied migration 0003.
-- With migration 0003, approved owners sign in directly and review team requests in the dashboard.

-- Run as the project owner in the Supabase SQL Editor after migration 0002.
-- Copy the verified account UUID from Authentication → Users. The directory
-- entry must be Active, linked to that UUID, and match the intended role.
-- This statement fails if no matching active member or verified account exists.
do $$
declare
  approved_user uuid := '00000000-0000-0000-0000-000000000000'; -- replace with account UUID
  approved_role public.access_level := 'Admin'; -- Admin, Coordinator, or Viewer
begin
  insert into gbds_private.portal_approvals (auth_user_id, member_id, access_level)
  select u.id, d.member_id, approved_role
  from auth.users u
  join public.executive_directory d on d.auth_user_id = u.id and lower(d.email) = lower(u.email)
  where u.id = approved_user and u.email_confirmed_at is not null
    and d.member_status = 'Active' and d.access_level = approved_role
  on conflict (auth_user_id) do update set member_id = excluded.member_id,
    access_level = excluded.access_level, approved_at = now();

  if not found then
    raise exception 'No active directory entry matches this confirmed account and role.';
  end if;
end $$;

-- To revoke access, run this separately with the approved account UUID:
-- delete from gbds_private.portal_approvals where auth_user_id = '<account UUID>';
