export type Donor = {
  donor_id: number;
  full_name: string;
  blood_group: string;
  contact_number: string;
  roll_number: string | null;
  department: string | null;
  semester: number | null;
  registration_date: string;
  availability_status: string;
  consent_to_contact: boolean;
  last_external_donation: string | null;
  registered_via: string;
  remarks: string | null;
  total_donations: number;
  last_gbds_donation: string | null;
  last_donation_date: string | null;
  next_eligible_date: string | null;
  is_eligible: boolean;
};

export type BloodRequest = {
  request_id: number;
  public_ref: string;
  request_date: string;
  patient_name: string;
  attendant_name: string;
  contact_number: string;
  blood_group: string;
  hospital_name: string;
  hospital_address: string | null;
  units_required: number;
  required_date: string;
  urgency_level: string;
  request_received_by: number | null;
  assigned_coordinator: number | null;
  verification_status: string;
  request_status: string;
  source: string;
  remarks: string | null;
  closed_at: string | null;
  created_at: string;
  units_completed: number;
  donors_scheduled: number;
  coordinator_name: string | null;
  received_by_name: string | null;
};

export type Donation = {
  donation_id: number;
  donor_id: number;
  request_id: number | null;
  event_id: number | null;
  donation_date: string;
  units_donated: number;
  donation_status: string;
  recorded_by: number | null;
  remarks: string | null;
  donor: { full_name: string; blood_group: string; contact_number: string } | null;
  request: { public_ref: string; patient_name: string; hospital_name: string } | null;
  event: { event_name: string } | null;
  recorder: { full_name: string } | null;
};

export type Member = {
  member_id: number;
  full_name: string;
  roll_number: string | null;
  designation: string;
  department: string;
  contact_number: string;
  email: string | null;
  member_type: string;
  joining_date: string;
  member_status: string;
  academic_session: string;
  access_level: string;
  auth_user_id: string | null;
};

export type Task = {
  task_id: number;
  task_title: string;
  task_description: string | null;
  department: string | null;
  assigned_to: number | null;
  assigned_by: number | null;
  assigned_date: string;
  deadline: string | null;
  priority: string;
  task_status: string;
  completion_date: string | null;
  event_id: number | null;
  remarks: string | null;
  assignee: { full_name: string } | null;
  assigner: { full_name: string } | null;
  event: { event_name: string } | null;
};

export type EventRecord = {
  event_id: number;
  event_name: string;
  event_objective: string | null;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  venue: string | null;
  event_lead: number | null;
  estimated_budget: number | null;
  actual_expenses: number | null;
  attendance_count: number | null;
  event_status: string;
  event_report: string | null;
  media_coverage_link: string | null;
  is_public: boolean;
  remarks: string | null;
  lead: { full_name: string } | null;
};

export type Meeting = {
  meeting_id: number;
  meeting_date: string;
  meeting_type: string;
  meeting_location: string | null;
  chaired_by: number | null;
  discussion_summary: string | null;
  decisions: string | null;
  next_meeting_date: string | null;
  recorded_by: number | null;
  chair: { full_name: string } | null;
  recorder: { full_name: string } | null;
};
