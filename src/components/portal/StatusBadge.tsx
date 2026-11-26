const tone: Record<string, string> = {
  // requests
  Pending: "badge-amber", "In Progress": "badge-blue", Completed: "badge-green", Unfulfilled: "badge-red", Cancelled: "",
  // verification
  Unverified: "badge-amber", Verified: "badge-green", Rejected: "badge-red",
  // urgency
  Critical: "badge-dark", Urgent: "badge-red", Normal: "",
  // donations
  Scheduled: "badge-blue", "No Show": "badge-red",
  // tasks
  "Not Started": "", Delayed: "badge-red",
  // priority
  High: "badge-red", Medium: "badge-amber", Low: "",
  // members / availability
  Active: "badge-green", Inactive: "", Available: "badge-green", "Temporarily Unavailable": "badge-amber", "Not Available": "",
  // events
  Proposed: "", "Pending Approval": "badge-amber", Approved: "badge-blue", Planned: "badge-blue",
  // attendance
  Present: "badge-green", Absent: "badge-red", Excused: "badge-amber",
  // access
  Admin: "badge-dark", Coordinator: "badge-blue", Viewer: "",
};

export function StatusBadge({ value }: { value?: string | null }) {
  if (!value) return <span className="text-muted">—</span>;
  return <span className={`badge ${tone[value] ?? ""}`}>{value}</span>;
}

export function GroupChip({ group }: { group?: string | null }) {
  if (!group) return null;
  return <span className="group-chip">{group.replace("-", "−")}</span>;
}
