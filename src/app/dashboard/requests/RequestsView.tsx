"use client";

import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/portal/DataTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { RecordDialog } from "@/components/portal/RecordDialog";
import { GroupChip, StatusBadge } from "@/components/portal/StatusBadge";
import { usePortal } from "@/components/portal/PortalContext";
import { useRecordDialog } from "@/components/portal/useRecordDialog";
import { BLOOD_GROUPS, bg, REQUEST_STATUS, URGENCY, VERIFICATION } from "@/lib/constants";
import { formatDate, formatPhone, relativeDay, daysFromToday, todayPK } from "@/lib/format";
import type { Lookups } from "@/lib/lookups";
import type { BloodRequest } from "@/lib/types";

const OPEN = ["Pending", "In Progress"];
const urgencyRank: Record<string, number> = { Critical: 0, Urgent: 1, Normal: 2 };

export function NeededBy({ r }: { r: BloodRequest }) {
  const open = OPEN.includes(r.request_status);
  const late = open && daysFromToday(r.required_date) < 0;
  return (
    <span className="whitespace-nowrap">
      {formatDate(r.required_date)}
      {open && (
        <span className={`block text-xs ${late ? "font-semibold text-blood" : "text-muted"}`}>
          {late ? `overdue, ${relativeDay(r.required_date)}` : relativeDay(r.required_date)}
        </span>
      )}
    </span>
  );
}

export function UnitsProgress({ done, total }: { done: number; total: number }) {
  const pct = Math.min(100, Math.round((done / Math.max(total, 1)) * 100));
  return (
    <span className="inline-flex min-w-[4.5rem] flex-col gap-1">
      <span className="tabular text-sm"><strong>{done}</strong> / {total}</span>
      <span className="h-1 w-full rounded-full bg-wash"><span className="block h-1 rounded-full bg-blood" style={{ width: `${pct}%` }} /></span>
    </span>
  );
}

export function RequestsView({ rows, lookups, me }: { rows: BloodRequest[]; lookups: Lookups; me: number | null }) {
  const { canEdit } = usePortal();
  const dialog = useRecordDialog({
    entity: "requests", lookups,
    defaults: {
      request_date: todayPK(), required_date: todayPK(), units_required: 1, urgency_level: "Urgent",
      verification_status: "Unverified", request_status: "Pending", source: "Phone", request_received_by: me,
    },
  });

  const columns: Column<BloodRequest>[] = [
    { key: "public_ref", header: "Ref", render: (r) => <span className="tabular font-semibold">{r.public_ref}</span> },
    { key: "blood_group", header: "Group", render: (r) => <GroupChip group={r.blood_group} />, value: (r) => bg(r.blood_group) },
    { key: "units", header: "Units", value: (r) => r.units_required - r.units_completed,
      render: (r) => <UnitsProgress done={r.units_completed} total={r.units_required} /> },
    { key: "patient_name", header: "Patient and hospital",
      render: (r) => (<span><span className="font-semibold">{r.patient_name}</span><span className="block text-xs text-muted">{r.hospital_name}</span></span>) },
    { key: "required_date", header: "Needed by", render: (r) => <NeededBy r={r} /> },
    { key: "urgency_level", header: "Urgency", value: (r) => urgencyRank[r.urgency_level], render: (r) => <StatusBadge value={r.urgency_level} /> },
    { key: "verification_status", header: "Verified", render: (r) => <StatusBadge value={r.verification_status} /> },
    { key: "request_status", header: "Status", render: (r) => <StatusBadge value={r.request_status} /> },
    { key: "coordinator_name", header: "Coordinator", render: (r) => r.coordinator_name ?? <span className="text-muted">Unassigned</span> },
    // CSV-only columns
    { key: "hospital_name", header: "Hospital", csvOnly: true },
    { key: "attendant_name", header: "Attendant", csvOnly: true },
    { key: "contact_number", header: "Attendant contact", csvOnly: true, value: (r) => formatPhone(r.contact_number) },
    { key: "units_required", header: "Units required", csvOnly: true },
    { key: "units_completed", header: "Units donated", csvOnly: true },
    { key: "request_date", header: "Request date", csvOnly: true },
    { key: "source", header: "Received via", csvOnly: true },
  ];

  const open = rows.filter((r) => OPEN.includes(r.request_status));
  const critical = open.filter((r) => r.urgency_level === "Critical").length;
  const unverified = open.filter((r) => r.verification_status === "Unverified").length;

  return (
    <>
      <PageHeader
        title="Blood requests"
        description={
          open.length
            ? `${open.length} open: ${critical} critical, ${unverified} still to verify. Website requests arrive here automatically.`
            : "No open requests. Website requests arrive here automatically."
        }
        actions={canEdit && (
          <button className="btn btn-primary" onClick={() => dialog.open()}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Log a request
          </button>
        )}
      />
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(r) => r.request_id}
        rowHref={(r) => `/dashboard/requests/${r.request_id}`}
        search={(r) => `${r.public_ref} ${r.patient_name} ${r.attendant_name} ${r.hospital_name} ${r.contact_number} ${r.coordinator_name ?? ""}`}
        searchPlaceholder="Search ref, patient, hospital or phone"
        filters={[
          { key: "request_status", label: "Status", options: REQUEST_STATUS },
          { key: "urgency_level", label: "Urgency", options: URGENCY },
          { key: "verification_status", label: "Verified", options: VERIFICATION },
          { key: "blood_group", label: "Group", options: BLOOD_GROUPS, format: bg },
        ]}
        initialSort={{ key: "required_date", dir: "asc" }}
        exportName="gbds-blood-requests"
        empty="No requests yet. Requests sent from the website, or logged here from phone calls, will appear in this list."
      />
      <RecordDialog {...dialog.props} />
    </>
  );
}
