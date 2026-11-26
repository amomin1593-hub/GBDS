// Predefined values — these mirror the enum types in the database schema.

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const AVAILABILITY = ["Available", "Temporarily Unavailable", "Not Available"] as const;
export const URGENCY = ["Critical", "Urgent", "Normal"] as const;
export const VERIFICATION = ["Unverified", "Verified", "Rejected"] as const;
export const REQUEST_STATUS = ["Pending", "In Progress", "Completed", "Unfulfilled", "Cancelled"] as const;
export const DONATION_STATUS = ["Scheduled", "Completed", "Cancelled", "No Show"] as const;
export const MEMBER_TYPE = ["Student", "Faculty"] as const;
export const MEMBER_STATUS = ["Active", "Inactive"] as const;
export const EXEC_DEPARTMENTS = [
  "President",
  "Vice Presidents",
  "General Secretary",
  "Graphic Team",
  "Marketing & Media",
  "Data Recorder",
  "Event Head",
  "Executive Head",
  "Executive Members",
  "Faculty",
] as const;
export const ACCESS_LEVEL = ["Admin", "Coordinator", "Viewer"] as const;
export type AccessLevel = (typeof ACCESS_LEVEL)[number];
export const TASK_STATUS = ["Not Started", "In Progress", "Completed", "Delayed"] as const;
export const PRIORITY = ["High", "Medium", "Low"] as const;
export const EVENT_STATUS = [
  "Proposed",
  "Pending Approval",
  "Approved",
  "Planned",
  "In Progress",
  "Completed",
  "Cancelled",
] as const;
export const MEETING_TYPE = ["General Body", "Executive Council", "Emergency", "Planning", "Faculty Review"] as const;
export const ATTENDANCE = ["Present", "Absent", "Excused"] as const;
export const ACTION_STATUS = ["Pending", "In Progress", "Completed"] as const;
export const REQUEST_SOURCE = ["Website", "Phone", "Walk-in", "Referral"] as const;

// Academic departments at GIFT University, offered as suggestions for donors.
export const ACADEMIC_DEPARTMENTS = [
  "Computer Science",
  "Software Engineering",
  "Information Technology",
  "Electrical Engineering",
  "Civil Engineering",
  "Mechanical Engineering",
  "Business Administration",
  "Accounting & Finance",
  "Economics",
  "English",
  "Psychology",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Nursing",
  "Allied Health Sciences",
  "Pharmacy",
  "Law",
  "Media Studies",
  "Fashion & Textile Design",
  "Architecture",
  "Faculty / Staff",
];

export const DONATION_GAP_DAYS = 90;

/** Which donor groups can give red cells to a recipient. Mirrors compatible_donor_groups() in SQL. */
export const COMPATIBLE_DONORS: Record<BloodGroup, BloodGroup[]> = {
  "O-": ["O-"],
  "O+": ["O+", "O-"],
  "A-": ["A-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "AB-": ["AB-", "A-", "B-", "O-"],
  "AB+": ["AB+", "AB-", "A+", "A-", "B+", "B-", "O+", "O-"],
};

/** Display a blood group with a true minus sign. */
export function bg(group: string | null | undefined) {
  return group ? group.replace("-", "−") : "";
}
