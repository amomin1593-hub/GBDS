-- Legacy setup for deployments that have not applied migration 0003.
-- With migration 0003, approved owners sign in directly and review team requests in the dashboard.

-- Create the first admin directory record after 0001_gbds_schema.sql.
-- After the user confirms their account, run approve_portal_access.sql as the
-- project owner to grant actual portal access.
insert into executive_directory
  (full_name, roll_number, designation, department, member_type, contact_number, email, access_level)
values
  ('Your Name', 'YOUR-ROLL-NO', 'Associate General Secretary', 'General Secretary', 'Student', '03XXXXXXXXX', 'you@example.com', 'Admin');
