"use client";

import Link from "next/link";
import { FileSpreadsheet, Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/portal/DataTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { RecordDialog } from "@/components/portal/RecordDialog";
import { GroupChip, StatusBadge } from "@/components/portal/StatusBadge";
import { usePortal } from "@/components/portal/PortalContext";
import { useRecordDialog } from "@/components/portal/useRecordDialog";
import { AVAILABILITY, BLOOD_GROUPS, bg } from "@/lib/constants";
import { formatDate, formatPhone, todayPK } from "@/lib/format";
import type { Donor } from "@/lib/types";

export function Eligibility({ d }: { d: Donor }) {
  if (d.is_eligible) return <span className="badge badge-green">Eligible</span>;
  return (
    <span className="whitespace-nowrap">
      <span className="badge badge-amber">Resting</span>
      <span className="block text-xs text-muted">from {formatDate(d.next_eligible_date)}</span>
    </span>
  );
}

export function DonorsView({ rows }: { rows: Donor[] }) {
  const { canEdit } = usePortal();
  const dialog = useRecordDialog({
    entity: "donors",
    defaults: { registration_date: todayPK(), availability_status: "Available", consent_to_contact: true },
  });

  const ready = rows.filter((d) => d.is_eligible && d.availability_status === "Available" && d.consent_to_contact).length;

  const columns: Column<Donor>[] = [
    { key: "full_name", header: "Name",
      render: (d) => <span><span className="font-semibold">{d.full_name}</span>{d.roll_number && <span className="block text-xs text-muted">{d.roll_number}</span>}</span> },
    { key: "blood_group", header: "Group", render: (d) => <GroupChip group={d.blood_group} />, value: (d) => bg(d.blood_group) },
    { key: "contact_number", header: "Mobile", value: (d) => formatPhone(d.contact_number),
      render: (d) => <a className="tabular inline-block py-1 hover:underline" href={`tel:${d.contact_number}`}>{formatPhone(d.contact_number)}</a> },
    { key: "department", header: "Department",
      render: (d) => <span className="text-ink-soft">{d.department ?? "—"}{d.semester ? <span className="block text-xs text-muted">Semester {d.semester}</span> : null}</span> },
    { key: "availability_status", header: "Availability", render: (d) => <StatusBadge value={d.availability_status} /> },
    { key: "eligibility", header: "Eligibility", value: (d) => (d.is_eligible ? "Eligible" : `Resting until ${d.next_eligible_date}`), render: (d) => <Eligibility d={d} /> },
    { key: "last_donation_date", header: "Last donated", render: (d) => d.last_donation_date ? formatDate(d.last_donation_date) : <span className="text-muted">Never</span> },
    { key: "total_donations", header: "Donations", className: "text-right tabular" },
    { key: "consent_to_contact", header: "Consent", csvOnly: true, value: (d) => (d.consent_to_contact ? "Yes" : "No") },
    { key: "semester", header: "Semester", csvOnly: true },
    { key: "roll_number", header: "Roll number", csvOnly: true },
    { key: "registration_date", header: "Registered on", csvOnly: true },
    { key: "registered_via", header: "Registered via", csvOnly: true },
    { key: "remarks", header: "Remarks", csvOnly: true },
  ];

  return (
    <>
      <PageHeader
        title="Donor register"
        description={`${rows.length} registered donors, ${ready} ready to be called today. Duplicate numbers and roll numbers are blocked automatically.`}
        actions={canEdit && (
          <>
            <Link href="/dashboard/import" className="btn btn-outline"><FileSpreadsheet className="h-4 w-4" aria-hidden="true" /> Import from Excel</Link>
            <button className="btn btn-primary" onClick={() => dialog.open()}><Plus className="h-4 w-4" aria-hidden="true" /> Add donor</button>
          </>
        )}
      />
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(d) => d.donor_id}
        rowHref={(d) => `/dashboard/donors/${d.donor_id}`}
        search={(d) => `${d.full_name} ${d.contact_number} ${d.roll_number ?? ""} ${d.department ?? ""}`}
        searchPlaceholder="Search name, mobile, roll number or department"
        filters={[
          { key: "blood_group", label: "Group", options: BLOOD_GROUPS, format: bg },
          { key: "availability_status", label: "Availability", options: AVAILABILITY },
          { key: "eligible", label: "Eligibility", options: ["Eligible", "Resting"], get: (d) => (d.is_eligible ? "Eligible" : "Resting") },
          { key: "consent", label: "Consent", options: ["Yes", "No"], get: (d) => (d.consent_to_contact ? "Yes" : "No") },
        ]}
        exportName="gbds-donor-register"
        empty={<>No donors yet. Share the <Link className="underline" href="/donate">registration page</Link>, add donors here, or import your Excel sheet.</>}
      />
      <RecordDialog {...dialog.props} />
    </>
  );
}
