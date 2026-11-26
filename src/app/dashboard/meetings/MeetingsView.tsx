"use client";

import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/portal/DataTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { RecordDialog } from "@/components/portal/RecordDialog";
import { usePortal } from "@/components/portal/PortalContext";
import { useRecordDialog } from "@/components/portal/useRecordDialog";
import { MEETING_TYPE } from "@/lib/constants";
import { formatDate, todayPK } from "@/lib/format";
import type { Lookups } from "@/lib/lookups";
import type { Meeting } from "@/lib/types";

export type MeetingRow = { attendees: { attendance_status: string }[]; actions: { action_status: string }[] };

export function MeetingsView({ rows, lookups }: { rows: (Meeting & MeetingRow)[]; lookups: Lookups }) {
  const { canEdit, profile } = usePortal();
  const dialog = useRecordDialog({
    entity: "meetings", lookups,
    defaults: { meeting_date: todayPK(), meeting_type: "Executive Council", recorded_by: profile.member_id },
  });
  const pendingActions = rows.reduce((s, m) => s + m.actions.filter((a) => a.action_status !== "Completed").length, 0);

  const columns: Column<Meeting & MeetingRow>[] = [
    { key: "meeting_date", header: "Date", render: (m) => <span className="whitespace-nowrap font-semibold">{formatDate(m.meeting_date)}</span> },
    { key: "meeting_type", header: "Type" },
    { key: "meeting_location", header: "Location", value: (m) => m.meeting_location ?? "" },
    { key: "chair", header: "Chaired by", value: (m) => m.chair?.full_name ?? "" },
    { key: "present", header: "Present", className: "tabular", value: (m) => m.attendees.filter((a) => a.attendance_status === "Present").length },
    { key: "open_actions", header: "Open actions", className: "tabular",
      value: (m) => m.actions.filter((a) => a.action_status !== "Completed").length,
      render: (m) => {
        const open = m.actions.filter((a) => a.action_status !== "Completed").length;
        return open ? <span className="badge badge-amber">{open} open</span> : m.actions.length ? <span className="badge badge-green">All done</span> : <span className="text-muted">—</span>;
      } },
    { key: "next_meeting_date", header: "Next meeting", render: (m) => formatDate(m.next_meeting_date) },
    { key: "decisions", header: "Decisions", csvOnly: true },
    { key: "discussion_summary", header: "Discussion", csvOnly: true },
  ];

  return (
    <>
      <PageHeader
        title="Meeting minutes"
        description={`${rows.length} meetings recorded, ${pendingActions} action points still open.`}
        actions={canEdit && <button className="btn btn-primary" onClick={() => dialog.open()}><Plus className="h-4 w-4" aria-hidden="true" /> Record meeting</button>}
      />
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(m) => m.meeting_id}
        rowHref={(m) => `/dashboard/meetings/${m.meeting_id}`}
        search={(m) => `${m.meeting_type} ${m.meeting_location ?? ""} ${m.decisions ?? ""} ${m.discussion_summary ?? ""}`}
        searchPlaceholder="Search minutes and decisions"
        filters={[{ key: "meeting_type", label: "Type", options: MEETING_TYPE }]}
        exportName="gbds-meeting-minutes"
        empty="No meetings recorded yet."
      />
      <RecordDialog {...dialog.props} onSaved={(id) => { if (id) window.location.assign(`/dashboard/meetings/${id}`); }} />
    </>
  );
}
