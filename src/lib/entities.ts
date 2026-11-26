// One definition per table: drives the add/edit forms and tells the server
// which columns a form is allowed to write. Keep in step with the schema.
import {
  ACADEMIC_DEPARTMENTS, ACTION_STATUS, ATTENDANCE, AVAILABILITY, BLOOD_GROUPS, DONATION_STATUS,
  EVENT_STATUS, EXEC_DEPARTMENTS, MEETING_TYPE, MEMBER_STATUS, MEMBER_TYPE, PRIORITY, REQUEST_SOURCE,
  REQUEST_STATUS, TASK_STATUS, URGENCY, VERIFICATION,
} from "./constants";

export type FieldType =
  | "text" | "textarea" | "select" | "date" | "time" | "number" | "phone" | "email" | "url" | "money"
  | "boolean" | "member" | "event" | "donor" | "request" | "hidden";

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  options?: readonly string[];
  required?: boolean;
  hint?: string;
  placeholder?: string;
  wide?: boolean;
  min?: number;
  max?: number;
  suggestions?: readonly string[];
  adminOnly?: boolean;
  uppercase?: boolean;
};

export type EntityDef = {
  table: string;
  pk: string;
  singular: string;
  path?: string; // pages to refresh after a change
  fields: FieldDef[];
};

const remarks: FieldDef = { name: "remarks", label: "Remarks", type: "textarea", wide: true };

export const ENTITIES = {
  donors: {
    table: "donor_register", pk: "donor_id", singular: "donor", path: "/dashboard/donors",
    fields: [
      { name: "full_name", label: "Full name", type: "text", required: true, wide: true },
      { name: "blood_group", label: "Blood group", type: "select", options: BLOOD_GROUPS, required: true },
      { name: "contact_number", label: "Mobile number", type: "phone", required: true, placeholder: "03XX XXXXXXX" },
      { name: "roll_number", label: "Roll number", type: "text", uppercase: true },
      { name: "department", label: "Department", type: "text", suggestions: ACADEMIC_DEPARTMENTS },
      { name: "semester", label: "Semester", type: "number", min: 1, max: 12 },
      { name: "registration_date", label: "Registration date", type: "date" },
      { name: "availability_status", label: "Availability", type: "select", options: AVAILABILITY, required: true },
      { name: "last_external_donation", label: "Last donation outside GBDS", type: "date",
        hint: "Donations recorded in GBDS are counted automatically." },
      { name: "consent_to_contact", label: "Donor agreed to be contacted for requests", type: "boolean", wide: true },
      remarks,
    ],
  },
  requests: {
    table: "blood_requests", pk: "request_id", singular: "blood request", path: "/dashboard/requests",
    fields: [
      { name: "blood_group", label: "Blood group", type: "select", options: BLOOD_GROUPS, required: true },
      { name: "units_required", label: "Units required", type: "number", min: 1, max: 20, required: true },
      { name: "urgency_level", label: "Urgency", type: "select", options: URGENCY, required: true },
      { name: "required_date", label: "Required by", type: "date", required: true },
      { name: "patient_name", label: "Patient name", type: "text", required: true },
      { name: "attendant_name", label: "Attendant name", type: "text", required: true },
      { name: "contact_number", label: "Attendant contact", type: "phone", required: true },
      { name: "source", label: "Received via", type: "select", options: REQUEST_SOURCE, required: true },
      { name: "hospital_name", label: "Hospital", type: "text", required: true },
      { name: "hospital_address", label: "Ward or address", type: "text" },
      { name: "request_date", label: "Request date", type: "date" },
      { name: "request_received_by", label: "Received by", type: "member" },
      { name: "assigned_coordinator", label: "Coordinator", type: "member" },
      { name: "verification_status", label: "Verification", type: "select", options: VERIFICATION, required: true },
      { name: "request_status", label: "Status", type: "select", options: REQUEST_STATUS, required: true },
      remarks,
    ],
  },
  donations: {
    table: "donation_history", pk: "donation_id", singular: "donation", path: "/dashboard/donations",
    fields: [
      { name: "donor_id", label: "Donor", type: "donor", required: true, wide: true },
      { name: "request_id", label: "For blood request", type: "request", wide: true,
        hint: "Leave empty for donations at a camp or drive." },
      { name: "event_id", label: "At event", type: "event" },
      { name: "donation_date", label: "Donation date", type: "date", required: true },
      { name: "units_donated", label: "Units", type: "number", min: 1, max: 2, required: true },
      { name: "donation_status", label: "Status", type: "select", options: DONATION_STATUS, required: true },
      { name: "recorded_by", label: "Recorded by", type: "member" },
      remarks,
    ],
  },
  members: {
    table: "executive_directory", pk: "member_id", singular: "member", path: "/dashboard/team",
    fields: [
      { name: "full_name", label: "Full name", type: "text", required: true },
      { name: "designation", label: "Designation", type: "text", required: true, placeholder: "e.g. Associate General Secretary" },
      { name: "department", label: "Department", type: "select", options: EXEC_DEPARTMENTS, required: true },
      { name: "member_type", label: "Member type", type: "select", options: MEMBER_TYPE, required: true },
      { name: "roll_number", label: "Roll number", type: "text", uppercase: true, hint: "Required for students." },
      { name: "contact_number", label: "Mobile number", type: "phone", required: true },
      { name: "email", label: "Email for portal sign-in", type: "email", hint: "Use the same email as their GBDS account to link this directory record." },
      { name: "joining_date", label: "Joining date", type: "date", required: true },
      { name: "academic_session", label: "Session", type: "text", required: true, placeholder: "2026-2027" },
      { name: "member_status", label: "Status", type: "select", options: MEMBER_STATUS, required: true },
    ],
  },
  tasks: {
    table: "task_tracker", pk: "task_id", singular: "task", path: "/dashboard/tasks",
    fields: [
      { name: "task_title", label: "Task", type: "text", required: true, wide: true },
      { name: "task_description", label: "Details", type: "textarea", wide: true },
      { name: "assigned_to", label: "Assigned to", type: "member" },
      { name: "assigned_by", label: "Assigned by", type: "member" },
      { name: "department", label: "Department", type: "select", options: EXEC_DEPARTMENTS },
      { name: "event_id", label: "Related event", type: "event" },
      { name: "assigned_date", label: "Assigned on", type: "date", required: true },
      { name: "deadline", label: "Deadline", type: "date" },
      { name: "priority", label: "Priority", type: "select", options: PRIORITY, required: true },
      { name: "task_status", label: "Status", type: "select", options: TASK_STATUS, required: true },
      remarks,
    ],
  },
  events: {
    table: "event_records", pk: "event_id", singular: "event", path: "/dashboard/events",
    fields: [
      { name: "event_name", label: "Event name", type: "text", required: true, wide: true },
      { name: "event_objective", label: "Objective", type: "textarea", wide: true },
      { name: "event_date", label: "Date", type: "date", required: true },
      { name: "venue", label: "Venue", type: "text" },
      { name: "start_time", label: "Starts", type: "time" },
      { name: "end_time", label: "Ends", type: "time" },
      { name: "event_lead", label: "Event lead", type: "member" },
      { name: "event_status", label: "Status", type: "select", options: EVENT_STATUS, required: true },
      { name: "estimated_budget", label: "Estimated budget (Rs)", type: "money" },
      { name: "actual_expenses", label: "Actual expenses (Rs)", type: "money" },
      { name: "attendance_count", label: "Attendance", type: "number", min: 0 },
      { name: "media_coverage_link", label: "Media coverage link", type: "url", placeholder: "https://" },
      { name: "is_public", label: "Show on the public website when approved or planned", type: "boolean", wide: true },
      { name: "event_report", label: "Event report", type: "textarea", wide: true },
      remarks,
    ],
  },
  meetings: {
    table: "meeting_minutes", pk: "meeting_id", singular: "meeting", path: "/dashboard/meetings",
    fields: [
      { name: "meeting_date", label: "Date", type: "date", required: true },
      { name: "meeting_type", label: "Type", type: "select", options: MEETING_TYPE, required: true },
      { name: "meeting_location", label: "Location", type: "text" },
      { name: "next_meeting_date", label: "Next meeting", type: "date" },
      { name: "chaired_by", label: "Chaired by", type: "member" },
      { name: "recorded_by", label: "Minutes recorded by", type: "member" },
      { name: "discussion_summary", label: "Discussion summary", type: "textarea", wide: true },
      { name: "decisions", label: "Decisions", type: "textarea", wide: true },
    ],
  },
  participants: {
    table: "event_participants", pk: "event_participant_id", singular: "participant", path: "/dashboard/events",
    fields: [
      { name: "event_id", label: "Event", type: "hidden", required: true },
      { name: "member_id", label: "Member", type: "member", required: true, wide: true },
      { name: "assigned_duty", label: "Duty", type: "text", placeholder: "e.g. Registration desk" },
      { name: "attendance_status", label: "Attendance", type: "select", options: ATTENDANCE },
    ],
  },
  attendees: {
    table: "meeting_attendees", pk: "meeting_attendee_id", singular: "attendee", path: "/dashboard/meetings",
    fields: [
      { name: "meeting_id", label: "Meeting", type: "hidden", required: true },
      { name: "member_id", label: "Member", type: "member", required: true, wide: true },
      { name: "attendance_status", label: "Attendance", type: "select", options: ATTENDANCE, required: true },
    ],
  },
  actions: {
    table: "meeting_action_points", pk: "action_id", singular: "action point", path: "/dashboard/meetings",
    fields: [
      { name: "meeting_id", label: "Meeting", type: "hidden", required: true },
      { name: "action_description", label: "Action", type: "textarea", required: true, wide: true },
      { name: "assigned_to", label: "Responsible", type: "member" },
      { name: "deadline", label: "Deadline", type: "date" },
      { name: "action_status", label: "Status", type: "select", options: ACTION_STATUS, required: true },
      remarks,
    ],
  },
} satisfies Record<string, EntityDef>;

export type EntityKey = keyof typeof ENTITIES;

/** Columns that may be changed with one click (status buttons, inline selects). */
export const QUICK_FIELDS: Partial<Record<EntityKey, string[]>> = {
  requests: ["verification_status", "request_status", "assigned_coordinator"],
  donations: ["donation_status"],
  tasks: ["task_status"],
  actions: ["action_status"],
  donors: ["availability_status"],
  members: ["member_status"],
  participants: ["attendance_status"],
  attendees: ["attendance_status"],
  events: ["event_status"],
};
