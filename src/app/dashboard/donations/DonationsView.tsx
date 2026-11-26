"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/portal/DataTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { RecordDialog } from "@/components/portal/RecordDialog";
import { GroupChip, StatusBadge } from "@/components/portal/StatusBadge";
import { usePortal } from "@/components/portal/PortalContext";
import { useRecordDialog } from "@/components/portal/useRecordDialog";
import { BLOOD_GROUPS, bg, DONATION_STATUS } from "@/lib/constants";
import { formatDate, formatPhone, todayPK } from "@/lib/format";
import type { Lookups } from "@/lib/lookups";
import type { Donation } from "@/lib/types";

export function DonationsView({ rows, lookups }: { rows: Donation[]; lookups: Lookups }) {
  const { canEdit, profile } = usePortal();
  const dialog = useRecordDialog({
    entity: "donations", lookups,
    defaults: { donation_date: todayPK(), units_donated: 1, donation_status: "Completed", recorded_by: profile.member_id },
  });

  const month = todayPK().slice(0, 7);
  const completed = rows.filter((d) => d.donation_status === "Completed");
  const thisMonth = completed.filter((d) => d.donation_date.startsWith(month)).reduce((s, d) => s + d.units_donated, 0);

  const columns: Column<Donation>[] = [
    { key: "donation_date", header: "Date", render: (d) => formatDate(d.donation_date) },
    { key: "donor", header: "Donor", value: (d) => d.donor?.full_name,
      render: (d) => <Link className="font-semibold hover:underline" href={`/dashboard/donors/${d.donor_id}`}>{d.donor?.full_name}</Link> },
    { key: "group", header: "Group", value: (d) => bg(d.donor?.blood_group), render: (d) => <GroupChip group={d.donor?.blood_group} /> },
    { key: "for", header: "For", value: (d) => d.request ? `${d.request.public_ref} ${d.request.patient_name}` : d.event?.event_name ?? "General",
      render: (d) => d.request ? (
        <Link className="hover:underline" href={`/dashboard/requests/${d.request_id}`}>
          <span className="tabular font-semibold">{d.request.public_ref}</span> <span className="text-ink-soft">{d.request.patient_name}, {d.request.hospital_name}</span>
        </Link>
      ) : d.event ? d.event.event_name : <span className="text-muted">General donation</span> },
    { key: "units_donated", header: "Units", className: "tabular" },
    { key: "donation_status", header: "Status", render: (d) => <StatusBadge value={d.donation_status} /> },
    { key: "recorder", header: "Recorded by", value: (d) => d.recorder?.full_name ?? "", render: (d) => <span className="text-ink-soft">{d.recorder?.full_name ?? "—"}</span> },
    { key: "contact", header: "Donor mobile", csvOnly: true, value: (d) => formatPhone(d.donor?.contact_number) },
    { key: "remarks", header: "Remarks", csvOnly: true },
  ];

  return (
    <>
      <PageHeader
        title="Donation history"
        description={`${completed.length} completed donations on record, ${thisMonth} units this month. Lining up a donor on a request adds a scheduled donation here.`}
        actions={canEdit && <button className="btn btn-primary" onClick={() => dialog.open()}><Plus className="h-4 w-4" aria-hidden="true" /> Record donation</button>}
      />
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(d) => d.donation_id}
        onRowClick={canEdit ? (d) => dialog.open(d) : undefined}
        search={(d) => `${d.donor?.full_name ?? ""} ${d.donor?.contact_number ?? ""} ${d.request?.public_ref ?? ""} ${d.request?.patient_name ?? ""} ${d.event?.event_name ?? ""}`}
        searchPlaceholder="Search donor, request ref or event"
        filters={[
          { key: "donation_status", label: "Status", options: DONATION_STATUS },
          { key: "group", label: "Group", options: BLOOD_GROUPS, format: bg, get: (d) => d.donor?.blood_group },
          { key: "type", label: "Type", options: ["Request", "Event", "General"], get: (d) => (d.request_id ? "Request" : d.event_id ? "Event" : "General") },
        ]}
        exportName="gbds-donation-history"
        empty="No donations recorded yet."
      />
      <RecordDialog {...dialog.props} />
    </>
  );
}
