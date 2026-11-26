export const TASK_SELECT =
  "*, assignee:executive_directory!task_tracker_assigned_to_fkey(full_name), assigner:executive_directory!task_tracker_assigned_by_fkey(full_name), event:event_records(event_name)";

export const DONATION_SELECT =
  "*, donor:donor_register(full_name, blood_group, contact_number), request:blood_requests(public_ref, patient_name, hospital_name), event:event_records(event_name), recorder:executive_directory!donation_history_recorded_by_fkey(full_name)";

export const EVENT_SELECT = "*, lead:executive_directory!event_records_event_lead_fkey(full_name)";

export const MEETING_SELECT =
  "*, chair:executive_directory!meeting_minutes_chaired_by_fkey(full_name), recorder:executive_directory!meeting_minutes_recorded_by_fkey(full_name)";
