"use client";

import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/portal/DataTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { RecordDialog } from "@/components/portal/RecordDialog";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { usePortal } from "@/components/portal/PortalContext";
import { useRecordDialog } from "@/components/portal/useRecordDialog";
import { EVENT_STATUS } from "@/lib/constants";
import { daysFromToday, formatDate, formatMoney, formatTime, relativeDay } from "@/lib/format";
import type { Lookups } from "@/lib/lookups";
import type { EventRecord } from "@/lib/types";

export function EventsView({ rows, lookups }: { rows: EventRecord[]; lookups: Lookups }) {
  const { canEdit } = usePortal();
  const dialog = useRecordDialog({ entity: "events", lookups, defaults: { event_status: "Proposed", is_public: true } });
  const upcoming = rows.filter((e) => daysFromToday(e.event_date) >= 0 && e.event_status !== "Cancelled").length;
  const spent = rows.reduce((s, e) => s + Number(e.actual_expenses ?? 0), 0);

  const columns: Column<EventRecord>[] = [
    { key: "event_date", header: "Date",
      render: (e) => <span className="whitespace-nowrap">{formatDate(e.event_date)}<span className="block text-xs text-muted">{daysFromToday(e.event_date) >= 0 ? relativeDay(e.event_date) : formatTime(e.start_time)}</span></span> },
    { key: "event_name", header: "Event", render: (e) => <span><span className="font-semibold">{e.event_name}</span>{e.venue && <span className="block text-xs text-muted">{e.venue}</span>}</span> },
    { key: "lead", header: "Lead", value: (e) => e.lead?.full_name ?? "" },
    { key: "event_status", header: "Status", render: (e) => <StatusBadge value={e.event_status} /> },
    { key: "estimated_budget", header: "Budget", className: "tabular text-right", value: (e) => e.estimated_budget, render: (e) => formatMoney(e.estimated_budget) },
    { key: "actual_expenses", header: "Spent", className: "tabular text-right", value: (e) => e.actual_expenses,
      render: (e) => <span className={e.actual_expenses && e.estimated_budget && e.actual_expenses > e.estimated_budget ? "font-semibold text-blood" : ""}>{formatMoney(e.actual_expenses)}</span> },
    { key: "attendance_count", header: "Attendance", className: "tabular text-right", render: (e) => e.attendance_count ?? "—" },
    { key: "venue", header: "Venue", csvOnly: true },
    { key: "start_time", header: "Start", csvOnly: true },
    { key: "end_time", header: "End", csvOnly: true },
    { key: "event_objective", header: "Objective", csvOnly: true },
    { key: "media_coverage_link", header: "Media coverage", csvOnly: true },
  ];

  return (
    <>
      <PageHeader
        title="Event records"
        description={`${upcoming} upcoming, ${formatMoney(spent)} spent across all recorded events. Approved and planned public events appear on the homepage.`}
        actions={canEdit && <button className="btn btn-primary" onClick={() => dialog.open()}><Plus className="h-4 w-4" aria-hidden="true" /> Propose event</button>}
      />
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(e) => e.event_id}
        rowHref={(e) => `/dashboard/events/${e.event_id}`}
        search={(e) => `${e.event_name} ${e.venue ?? ""} ${e.lead?.full_name ?? ""}`}
        searchPlaceholder="Search events"
        filters={[
          { key: "event_status", label: "Status", options: EVENT_STATUS },
          { key: "when", label: "When", options: ["Upcoming", "Past"], get: (e) => (daysFromToday(e.event_date) >= 0 ? "Upcoming" : "Past") },
        ]}
        exportName="gbds-events"
        empty="No events yet. Propose the first blood drive or awareness session."
      />
      <RecordDialog {...dialog.props} />
    </>
  );
}
