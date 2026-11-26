-- =====================================================================
--  GBDS_Record_Management
--  GIFT Blood Donor Society — database schema, session 2026–2027
--
--  Run this whole file once in Supabase → SQL Editor → New query → Run.
--  It creates every table from the GBDS database structure document,
--  the relationships between them, data-quality rules, and row-level
--  security so donor and patient contact details are visible only to
--  authorised (active, linked) executive members.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Predefined values (dropdowns)
-- ---------------------------------------------------------------------
create type blood_group         as enum ('A+','A-','B+','B-','AB+','AB-','O+','O-');
create type availability_status as enum ('Available','Temporarily Unavailable','Not Available');
create type urgency_level       as enum ('Critical','Urgent','Normal');
create type verification_status as enum ('Unverified','Verified','Rejected');
create type request_status      as enum ('Pending','In Progress','Completed','Unfulfilled','Cancelled');
-- 'Scheduled' is an addition to the document's list: a donor who has agreed
-- to donate but hasn't yet. It never counts towards eligibility.
create type donation_status     as enum ('Scheduled','Completed','Cancelled','No Show');
create type member_type         as enum ('Student','Faculty');
create type member_status       as enum ('Active','Inactive');
create type exec_department     as enum ('President','Vice Presidents','General Secretary','Graphic Team',
                                         'Marketing & Media','Data Recorder','Event Head','Executive Head',
                                         'Executive Members','Faculty');
create type access_level        as enum ('Admin','Coordinator','Viewer');
create type task_status         as enum ('Not Started','In Progress','Completed','Delayed');
create type priority_level      as enum ('High','Medium','Low');
create type event_status        as enum ('Proposed','Pending Approval','Approved','Planned','In Progress','Completed','Cancelled');
create type meeting_type        as enum ('General Body','Executive Council','Emergency','Planning','Faculty Review');
create type attendance_status   as enum ('Present','Absent','Excused');
create type action_status       as enum ('Pending','In Progress','Completed');
create type request_source      as enum ('Website','Phone','Walk-in','Referral');

-- ---------------------------------------------------------------------
-- 2. Helpers
-- ---------------------------------------------------------------------

-- Normalises Pakistani numbers: "+92 300-1234567", "923001234567",
-- "3001234567" and "0300 1234567" all become "03001234567".
create or replace function normalize_pk_phone(p text)
returns text language sql immutable as $$
  select case
    when d is null or d = ''        then null
    when d ~ '^92[0-9]{9,10}$'      then '0' || substr(d, 3)
    when d ~ '^3[0-9]{9}$'          then '0' || d
    else d
  end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as d) s;
$$;

-- Minimum gap between whole-blood donations, in days.
create or replace function donation_gap_days()
returns int language sql immutable as $$ select 90 $$;

-- Which donor groups can give red cells to a recipient group.
create or replace function compatible_donor_groups(recipient blood_group)
returns blood_group[] language sql immutable as $$
  select case recipient
    when 'O-'  then array['O-']::blood_group[]
    when 'O+'  then array['O+','O-']::blood_group[]
    when 'A-'  then array['A-','O-']::blood_group[]
    when 'A+'  then array['A+','A-','O+','O-']::blood_group[]
    when 'B-'  then array['B-','O-']::blood_group[]
    when 'B+'  then array['B+','B-','O+','O-']::blood_group[]
    when 'AB-' then array['AB-','A-','B-','O-']::blood_group[]
    when 'AB+' then array['AB+','AB-','A+','A-','B+','B-','O+','O-']::blood_group[]
  end;
$$;

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create or replace function normalize_contact()
returns trigger language plpgsql as $$
begin new.contact_number := normalize_pk_phone(new.contact_number); return new; end $$;

-- ---------------------------------------------------------------------
-- 3. Executive_Directory (table 4 in the document; created first because
--    other tables reference member_id)
-- ---------------------------------------------------------------------
create table executive_directory (
  member_id        bigint generated always as identity primary key,
  full_name        text not null check (length(trim(full_name)) between 2 and 120),
  roll_number      text unique,
  designation      text not null check (length(trim(designation)) > 0),
  department       exec_department not null,
  contact_number   text not null check (contact_number ~ '^03[0-9]{9}$'),
  email            text unique check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  member_type      member_type not null default 'Student',
  joining_date     date not null default current_date,
  member_status    member_status not null default 'Active',
  academic_session text not null default '2026-2027' check (academic_session ~ '^[0-9]{4}-[0-9]{4}$'),
  access_level     access_level not null default 'Viewer',
  auth_user_id     uuid unique references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- Roll numbers are required for students and optional for faculty.
  constraint roll_number_required_for_students check (member_type = 'Faculty' or roll_number is not null)
);
comment on table executive_directory is 'GBDS management, heads and executive members. Rows are never deleted; set member_status to Inactive at handover.';

-- ---------------------------------------------------------------------
-- 4. Donor_Register
-- ---------------------------------------------------------------------
create table donor_register (
  donor_id               bigint generated always as identity primary key,
  full_name              text not null check (length(trim(full_name)) between 2 and 120),
  blood_group            blood_group not null,
  contact_number         text not null unique check (contact_number ~ '^03[0-9]{9}$'),
  roll_number            text unique,
  department             text,
  semester               smallint check (semester between 1 and 12),
  registration_date      date not null default current_date,
  availability_status    availability_status not null default 'Available',
  consent_to_contact     boolean not null default false,
  last_external_donation date check (last_external_donation <= current_date),
  registered_via         text not null default 'Manual' check (registered_via in ('Website','Manual','Import')),
  remarks                text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
comment on column donor_register.last_external_donation is 'Most recent donation made outside GBDS, as reported by the donor. Used for eligibility.';

-- ---------------------------------------------------------------------
-- 5. Event_Records
-- ---------------------------------------------------------------------
create table event_records (
  event_id            bigint generated always as identity primary key,
  event_name          text not null check (length(trim(event_name)) > 0),
  event_objective     text,
  event_date          date not null,
  start_time          time,
  end_time            time,
  venue               text,
  event_lead          bigint references executive_directory(member_id) on delete restrict,
  estimated_budget    numeric(12,2) check (estimated_budget >= 0),
  actual_expenses     numeric(12,2) check (actual_expenses >= 0),
  attendance_count    int check (attendance_count >= 0),
  event_status        event_status not null default 'Proposed',
  event_report        text,
  media_coverage_link text check (media_coverage_link is null or media_coverage_link ~* '^https?://'),
  is_public           boolean not null default true,
  remarks             text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint event_times_in_order check (start_time is null or end_time is null or end_time > start_time)
);

-- ---------------------------------------------------------------------
-- 6. Blood_Requests
-- ---------------------------------------------------------------------
create table blood_requests (
  request_id           bigint generated always as identity primary key,
  public_ref           text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  request_date         date not null default current_date,
  patient_name         text not null check (length(trim(patient_name)) between 2 and 120),
  attendant_name       text not null check (length(trim(attendant_name)) between 2 and 120),
  contact_number       text not null check (contact_number ~ '^0[0-9]{9,10}$'),
  blood_group          blood_group not null,
  hospital_name        text not null check (length(trim(hospital_name)) > 0),
  hospital_address     text,
  units_required       int not null default 1 check (units_required between 1 and 20),
  required_date        date not null,
  urgency_level        urgency_level not null default 'Normal',
  request_received_by  bigint references executive_directory(member_id) on delete restrict,
  assigned_coordinator bigint references executive_directory(member_id) on delete restrict,
  verification_status  verification_status not null default 'Unverified',
  request_status       request_status not null default 'Pending',
  source               request_source not null default 'Phone',
  remarks              text,
  closed_at            timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 7. Donation_History
-- ---------------------------------------------------------------------
create table donation_history (
  donation_id     bigint generated always as identity primary key,
  donor_id        bigint not null references donor_register(donor_id) on delete restrict,
  request_id      bigint references blood_requests(request_id) on delete restrict,
  event_id        bigint references event_records(event_id) on delete restrict,
  donation_date   date not null default current_date,
  units_donated   int not null default 1 check (units_donated between 1 and 2),
  donation_status donation_status not null default 'Completed',
  recorded_by     bigint references executive_directory(member_id) on delete restrict,
  remarks         text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
-- The same donor can't be lined up twice for the same request.
create unique index donation_one_active_per_request
  on donation_history (donor_id, request_id)
  where request_id is not null and donation_status in ('Scheduled','Completed');

-- ---------------------------------------------------------------------
-- 8. Task_Tracker
-- ---------------------------------------------------------------------
create table task_tracker (
  task_id          bigint generated always as identity primary key,
  task_title       text not null check (length(trim(task_title)) > 0),
  task_description text,
  department       exec_department,
  assigned_to      bigint references executive_directory(member_id) on delete restrict,
  assigned_by      bigint references executive_directory(member_id) on delete restrict,
  assigned_date    date not null default current_date,
  deadline         date,
  priority         priority_level not null default 'Medium',
  task_status      task_status not null default 'Not Started',
  completion_date  date,
  event_id         bigint references event_records(event_id) on delete set null,
  remarks          text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint task_deadline_after_assignment check (deadline is null or deadline >= assigned_date)
);

-- ---------------------------------------------------------------------
-- 9. Meeting_Minutes
-- ---------------------------------------------------------------------
create table meeting_minutes (
  meeting_id         bigint generated always as identity primary key,
  meeting_date       date not null,
  meeting_type       meeting_type not null default 'Executive Council',
  meeting_location   text,
  chaired_by         bigint references executive_directory(member_id) on delete restrict,
  discussion_summary text,
  decisions          text,
  next_meeting_date  date,
  recorded_by        bigint references executive_directory(member_id) on delete restrict,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint next_meeting_after_this check (next_meeting_date is null or next_meeting_date >= meeting_date)
);

-- ---------------------------------------------------------------------
-- 10–12. Supporting tables
-- ---------------------------------------------------------------------
create table event_participants (
  event_participant_id bigint generated always as identity primary key,
  event_id             bigint not null references event_records(event_id) on delete cascade,
  member_id            bigint not null references executive_directory(member_id) on delete restrict,
  assigned_duty        text,
  attendance_status    attendance_status,
  created_at           timestamptz not null default now(),
  unique (event_id, member_id)
);

create table meeting_attendees (
  meeting_attendee_id bigint generated always as identity primary key,
  meeting_id          bigint not null references meeting_minutes(meeting_id) on delete cascade,
  member_id           bigint not null references executive_directory(member_id) on delete restrict,
  attendance_status   attendance_status not null default 'Present',
  created_at          timestamptz not null default now(),
  unique (meeting_id, member_id)
);

create table meeting_action_points (
  action_id          bigint generated always as identity primary key,
  meeting_id         bigint not null references meeting_minutes(meeting_id) on delete cascade,
  action_description text not null check (length(trim(action_description)) > 0),
  assigned_to        bigint references executive_directory(member_id) on delete restrict,
  deadline           date,
  action_status      action_status not null default 'Pending',
  completion_date    date,
  remarks            text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- Indexes for the lookups the portal makes most often
create index on donor_register (blood_group, availability_status);
create index on blood_requests (request_status, required_date);
create index on donation_history (donor_id, donation_date desc);
create index on donation_history (request_id);
create index on task_tracker (assigned_to, task_status);
create index on task_tracker (event_id);
create index on event_records (event_date);
create index on meeting_action_points (meeting_id);
create index on meeting_action_points (assigned_to, action_status);

-- ---------------------------------------------------------------------
-- 13. Triggers
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['executive_directory','donor_register','event_records','blood_requests',
                           'donation_history','task_tracker','meeting_minutes','meeting_action_points']
  loop
    execute format('create trigger %I_updated_at before update on %I for each row execute function set_updated_at()', t, t);
  end loop;
  foreach t in array array['executive_directory','donor_register','blood_requests']
  loop
    execute format('create trigger %I_contact before insert or update of contact_number on %I for each row execute function normalize_contact()', t, t);
  end loop;
end $$;

-- Requirement 5: executive records are never permanently deleted.
create or replace function prevent_executive_delete()
returns trigger language plpgsql as $$
begin
  raise exception 'Executive records are kept permanently. Set member_status to Inactive instead.'
    using errcode = 'P0001';
end $$;
create trigger executive_directory_no_delete before delete on executive_directory
  for each row execute function prevent_executive_delete();

-- Fill completion dates automatically.
create or replace function stamp_task_completion()
returns trigger language plpgsql as $$
begin
  if new.task_status = 'Completed' and new.completion_date is null then new.completion_date := current_date; end if;
  if new.task_status <> 'Completed' then new.completion_date := null; end if;
  return new;
end $$;
create trigger task_completion before insert or update of task_status on task_tracker
  for each row execute function stamp_task_completion();

create or replace function stamp_action_completion()
returns trigger language plpgsql as $$
begin
  if new.action_status = 'Completed' and new.completion_date is null then new.completion_date := current_date; end if;
  if new.action_status <> 'Completed' then new.completion_date := null; end if;
  return new;
end $$;
create trigger action_completion before insert or update of action_status on meeting_action_points
  for each row execute function stamp_action_completion();

-- Record when a request is closed.
create or replace function stamp_request_closed()
returns trigger language plpgsql as $$
begin
  if new.request_status in ('Completed','Unfulfilled','Cancelled') then
    if new.closed_at is null then new.closed_at := now(); end if;
  else
    new.closed_at := null;
  end if;
  return new;
end $$;
create trigger request_closed before insert or update of request_status on blood_requests
  for each row execute function stamp_request_closed();

-- Keep a request's status in step with its donations: lining up a donor
-- moves it to In Progress; enough completed units marks it Completed.
create or replace function sync_request_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  rid bigint := coalesce(new.request_id, old.request_id);
  needed int; done int; active int;
begin
  if rid is null then return null; end if;
  select units_required into needed from blood_requests where request_id = rid;
  select coalesce(sum(units_donated) filter (where donation_status = 'Completed'), 0),
         count(*) filter (where donation_status in ('Scheduled','Completed'))
    into done, active
    from donation_history where request_id = rid;

  update blood_requests set request_status = case
      when done >= needed then 'Completed'::request_status
      when active > 0     then 'In Progress'::request_status
      else request_status end
   where request_id = rid and request_status in ('Pending','In Progress');
  return null;
end $$;
create trigger donation_syncs_request after insert or update or delete on donation_history
  for each row execute function sync_request_status();

-- ---------------------------------------------------------------------
-- 14. Who is signed in — authorisation helpers
-- ---------------------------------------------------------------------
create or replace function current_member_id()
returns bigint language sql stable security definer set search_path = public as $$
  select member_id from executive_directory
   where auth_user_id = auth.uid() and member_status = 'Active';
$$;

create or replace function is_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from executive_directory
                  where auth_user_id = auth.uid() and member_status = 'Active');
$$;

create or replace function can_edit()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from executive_directory
                  where auth_user_id = auth.uid() and member_status = 'Active'
                    and access_level in ('Admin','Coordinator'));
$$;

create or replace function is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from executive_directory
                  where auth_user_id = auth.uid() and member_status = 'Active'
                    and access_level = 'Admin');
$$;

-- Link a login to its directory entry by confirmed email address.
create or replace function link_auth_user_on_confirm()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null then
    update public.executive_directory
       set auth_user_id = new.id
     where auth_user_id is null and lower(email) = lower(new.email);
  end if;
  return new;
end $$;
create trigger on_auth_user_confirmed
  after insert or update of email_confirmed_at on auth.users
  for each row execute function link_auth_user_on_confirm();

create or replace function link_member_to_existing_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email is distinct from old.email then
    new.email := lower(trim(new.email));
    new.auth_user_id := (select id from auth.users
                          where lower(email) = new.email and email_confirmed_at is not null
                          limit 1);
  end if;
  return new;
end $$;
create trigger executive_directory_link before insert or update of email on executive_directory
  for each row execute function link_member_to_existing_user();

-- Returns the signed-in user's own directory entry (or nothing).
create or replace function my_profile()
returns table (member_id bigint, full_name text, designation text, access_level access_level, member_status member_status)
language sql stable security definer set search_path = public as $$
  select member_id, full_name, designation, access_level, member_status
    from executive_directory where auth_user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- 15. Views (security_invoker: the reader's row-level security applies)
-- ---------------------------------------------------------------------
create view donor_overview with (security_invoker = true) as
select d.*,
       h.total_donations,
       h.last_gbds_donation,
       greatest(h.last_gbds_donation, d.last_external_donation) as last_donation_date,
       (greatest(h.last_gbds_donation, d.last_external_donation) + donation_gap_days()) as next_eligible_date,
       coalesce(greatest(h.last_gbds_donation, d.last_external_donation) + donation_gap_days() <= current_date, true) as is_eligible
  from donor_register d
  left join lateral (
    select count(*)::int as total_donations, max(donation_date) as last_gbds_donation
      from donation_history x
     where x.donor_id = d.donor_id and x.donation_status = 'Completed'
  ) h on true;

create view request_overview with (security_invoker = true) as
select r.*,
       coalesce(s.units_completed, 0) as units_completed,
       coalesce(s.donors_scheduled, 0) as donors_scheduled,
       c.full_name as coordinator_name,
       rb.full_name as received_by_name
  from blood_requests r
  left join lateral (
    select sum(units_donated) filter (where donation_status = 'Completed')::int as units_completed,
           count(*) filter (where donation_status = 'Scheduled')::int as donors_scheduled
      from donation_history x where x.request_id = r.request_id
  ) s on true
  left join executive_directory c  on c.member_id  = r.assigned_coordinator
  left join executive_directory rb on rb.member_id = r.request_received_by;

-- Donors who can be called for a request right now: compatible group,
-- available, consented, past the donation gap, not already lined up.
create or replace function find_matching_donors(p_request_id bigint)
returns setof donor_overview
language sql stable security invoker set search_path = public as $$
  select d.*
    from donor_overview d, blood_requests r
   where r.request_id = p_request_id
     and d.blood_group = any (compatible_donor_groups(r.blood_group))
     and d.availability_status = 'Available'
     and d.consent_to_contact
     and d.is_eligible
     and not exists (select 1 from donation_history x
                      where x.request_id = r.request_id and x.donor_id = d.donor_id
                        and x.donation_status in ('Scheduled','Completed'))
   order by (d.blood_group = r.blood_group) desc,
            d.last_donation_date asc nulls first,
            d.full_name;
$$;

-- ---------------------------------------------------------------------
-- 16. Public website functions (the only things anonymous visitors can call)
-- ---------------------------------------------------------------------
create or replace function register_donor(
  p_full_name text, p_blood_group blood_group, p_contact_number text,
  p_department text default null, p_semester int default null, p_roll_number text default null,
  p_last_external_donation date default null, p_consent boolean default false)
returns text language plpgsql security definer set search_path = public as $$
declare phone text := normalize_pk_phone(p_contact_number);
begin
  if not coalesce(p_consent, false) then
    raise exception 'Consent to be contacted is required to join the donor list.' using errcode = 'P0001';
  end if;
  if phone !~ '^03[0-9]{9}$' then
    raise exception 'Enter a mobile number in the format 03XX XXXXXXX.' using errcode = 'P0001';
  end if;
  if exists (select 1 from donor_register where contact_number = phone)
     or (nullif(trim(p_roll_number), '') is not null
         and exists (select 1 from donor_register where upper(roll_number) = upper(trim(p_roll_number)))) then
    return 'already_registered';
  end if;

  insert into donor_register (full_name, blood_group, contact_number, department, semester, roll_number,
                              last_external_donation, consent_to_contact, registered_via)
  values (trim(p_full_name), p_blood_group, phone, nullif(trim(p_department), ''), p_semester,
          nullif(upper(trim(p_roll_number)), ''), p_last_external_donation, true, 'Website');
  return 'registered';
end $$;

create or replace function submit_blood_request(
  p_patient_name text, p_attendant_name text, p_contact_number text, p_blood_group blood_group,
  p_hospital_name text, p_hospital_address text, p_units_required int, p_required_date date,
  p_urgency_level urgency_level, p_remarks text default null)
returns text language plpgsql security definer set search_path = public as $$
declare ref text; phone text := normalize_pk_phone(p_contact_number);
begin
  if p_required_date < current_date then
    raise exception 'The required date can''t be in the past.' using errcode = 'P0001';
  end if;
  if phone !~ '^0[0-9]{9,10}$' then
    raise exception 'Enter a contact number such as 03XX XXXXXXX.' using errcode = 'P0001';
  end if;
  -- Throttle repeat submissions from the same number.
  if (select count(*) from blood_requests
       where contact_number = phone and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'We already have recent requests from this number. Call the GBDS helpline for an update.' using errcode = 'P0001';
  end if;

  insert into blood_requests (patient_name, attendant_name, contact_number, blood_group, hospital_name,
                              hospital_address, units_required, required_date, urgency_level, remarks, source)
  values (trim(p_patient_name), trim(p_attendant_name), phone, p_blood_group, trim(p_hospital_name),
          nullif(trim(p_hospital_address), ''), p_units_required, p_required_date, p_urgency_level,
          nullif(trim(p_remarks), ''), 'Website')
  returning public_ref into ref;
  return ref;
end $$;

-- Status only — no names or numbers — for whoever holds the reference.
create or replace function track_request(p_ref text)
returns table (public_ref text, blood_group blood_group, units_required int, units_completed int,
               required_date date, verification_status verification_status, request_status request_status,
               updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.public_ref, r.blood_group, r.units_required,
         coalesce((select sum(units_donated)::int from donation_history x
                    where x.request_id = r.request_id and x.donation_status = 'Completed'), 0),
         r.required_date, r.verification_status, r.request_status, r.updated_at
    from blood_requests r
   where r.public_ref = upper(trim(p_ref));
$$;

-- Aggregate numbers for the homepage. No personal data.
create or replace function public_stats()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'groups', (
      select json_agg(json_build_object('group', g.bg, 'registered', coalesce(c.registered, 0), 'ready', coalesce(c.ready, 0))
                      order by g.ord)
        from unnest(enum_range(null::blood_group)) with ordinality as g(bg, ord)
        left join (
          select blood_group,
                 count(*) as registered,
                 count(*) filter (where availability_status = 'Available' and consent_to_contact and is_eligible) as ready
            from donor_overview group by blood_group
        ) c on c.blood_group = g.bg),
    'donors',             (select count(*) from donor_register),
    'units_donated',      (select coalesce(sum(units_donated), 0) from donation_history where donation_status = 'Completed'),
    'requests_completed', (select count(*) from blood_requests where request_status = 'Completed'),
    'events', (
      select coalesce(json_agg(e order by e.event_date), '[]'::json) from (
        select event_name, event_objective, event_date, start_time, end_time, venue
          from event_records
         where is_public and event_date >= current_date
           and event_status in ('Approved','Planned','In Progress')
         order by event_date limit 4) e)
  );
$$;

-- ---------------------------------------------------------------------
-- 17. Row-level security
--     Viewer      → read everything
--     Coordinator → read + add + edit
--     Admin       → everything, including the executive directory and deletes
--     Anonymous   → nothing directly; only the public functions above
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['donor_register','blood_requests','donation_history','task_tracker','event_records',
                           'meeting_minutes','event_participants','meeting_attendees','meeting_action_points']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "members read"      on %I for select to authenticated using (is_member())', t);
    execute format('create policy "editors add"       on %I for insert to authenticated with check (can_edit())', t);
    execute format('create policy "editors change"    on %I for update to authenticated using (can_edit()) with check (can_edit())', t);
    execute format('create policy "admins delete"     on %I for delete to authenticated using (is_admin())', t);
  end loop;
end $$;

alter table executive_directory enable row level security;
create policy "members read"   on executive_directory for select to authenticated using (is_member());
create policy "admins add"     on executive_directory for insert to authenticated with check (is_admin());
create policy "admins change"  on executive_directory for update to authenticated using (is_admin()) with check (is_admin());

-- Anonymous visitors get no direct table access at all.
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from anon, public;
grant execute on function register_donor(text, blood_group, text, text, int, text, date, boolean) to anon, authenticated;
grant execute on function submit_blood_request(text, text, text, blood_group, text, text, int, date, urgency_level, text) to anon, authenticated;
grant execute on function track_request(text) to anon, authenticated;
grant execute on function public_stats() to anon, authenticated;
grant execute on function
  normalize_pk_phone(text), donation_gap_days(), compatible_donor_groups(blood_group),
  current_member_id(), is_member(), can_edit(), is_admin(), my_profile(), find_matching_donors(bigint)
  to authenticated;
grant select on donor_overview, request_overview to authenticated;

-- ---------------------------------------------------------------------
-- 18. Bulk import from the team's Excel sheets (runs with the caller's
--     permissions; duplicates are reported row by row, not fatal)
-- ---------------------------------------------------------------------
create or replace function import_donors(p_rows jsonb)
returns table (line int, outcome text, message text)
language plpgsql security invoker set search_path = public as $$
declare r jsonb;
begin
  if not can_edit() then
    raise exception 'Your access level doesn''t allow importing donors.' using errcode = '42501';
  end if;
  for r in select value from jsonb_array_elements(p_rows) loop
    line := (r->>'line')::int;
    begin
      insert into donor_register (full_name, blood_group, contact_number, roll_number, department, semester,
                                  registration_date, last_external_donation, consent_to_contact, remarks, registered_via)
      values (trim(r->>'full_name'), (r->>'blood_group')::blood_group, r->>'contact_number',
              nullif(upper(trim(r->>'roll_number')), ''), nullif(trim(r->>'department'), ''), (r->>'semester')::smallint,
              coalesce((r->>'registration_date')::date, current_date), (r->>'last_external_donation')::date,
              coalesce((r->>'consent_to_contact')::boolean, true), nullif(trim(r->>'remarks'), ''), 'Import');
      outcome := 'added'; message := null;
    exception
      when unique_violation then outcome := 'duplicate'; message := 'Already in the register';
      when others then outcome := 'error'; message := sqlerrm;
    end;
    return next;
  end loop;
end $$;
revoke execute on function import_donors(jsonb) from public, anon;
grant execute on function import_donors(jsonb) to authenticated;
