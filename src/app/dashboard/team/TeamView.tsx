"use client";

import Link from "next/link";

import { Plus } from "lucide-react";
import { quickUpdate } from "@/app/actions/records";
import { DataTable, type Column } from "@/components/portal/DataTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { RecordDialog } from "@/components/portal/RecordDialog";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { usePortal } from "@/components/portal/PortalContext";
import { useQuick } from "@/components/portal/useQuick";
import { useRecordDialog } from "@/components/portal/useRecordDialog";
import { ErrorToast } from "@/components/portal/Toast";
import { EXEC_DEPARTMENTS, MEMBER_STATUS, MEMBER_TYPE } from "@/lib/constants";
import { formatDate, formatPhone, todayPK } from "@/lib/format";
import type { Member } from "@/lib/types";

export function TeamView({ rows }: { rows: Member[] }) {
  const { isAdmin, profile } = usePortal();
  const quick = useQuick();
  const dialog = useRecordDialog({
    entity: "members",
    defaults: { joining_date: todayPK(), academic_session: "2026-2027", member_status: "Active", member_type: "Student" },
  });
  const sessions = [...new Set(rows.map((m) => m.academic_session))].sort().reverse();
  const active = rows.filter((m) => m.member_status === "Active").length;

  const portal = (m: Member) =>
    m.auth_user_id ? "Signed up" : m.email ? "Awaiting sign-up" : "No email";

  const columns: Column<Member>[] = [
    { key: "full_name", header: "Name",
      render: (m) => <span><span className="font-semibold">{m.full_name}</span>{m.member_id === profile.member_id && <span className="ml-2 text-xs text-muted">(you)</span>}<span className="block text-xs text-muted">{m.roll_number ?? m.member_type}</span></span> },
    { key: "designation", header: "Designation", render: (m) => <span>{m.designation}<span className="block text-xs text-muted">{m.department}</span></span> },
    { key: "contact_number", header: "Mobile", value: (m) => formatPhone(m.contact_number),
      render: (m) => <a href={`tel:${m.contact_number}`} className="tabular inline-block py-1 hover:underline">{formatPhone(m.contact_number)}</a> },
    { key: "academic_session", header: "Session", className: "tabular" },
    { key: "joining_date", header: "Joined", render: (m) => formatDate(m.joining_date) },
    { key: "member_status", header: "Status", render: (m) => <StatusBadge value={m.member_status} /> },
    { key: "auth_user_id", header: "Account link", value: portal },
    { key: "actions", header: "", sortable: false, className: "text-right",
      render: (m) => isAdmin && m.member_id !== profile.member_id ? (
        <button className="btn btn-ghost btn-sm" disabled={quick.pending}
          onClick={() => quick.run(() => quickUpdate("members", m.member_id, "member_status", m.member_status === "Active" ? "Inactive" : "Active"))}>
          {m.member_status === "Active" ? "Mark inactive" : "Reactivate"}
        </button>
      ) : null },
    { key: "email", header: "Email", csvOnly: true },
    { key: "department", header: "Department", csvOnly: true },
    { key: "member_type", header: "Type", csvOnly: true },
    { key: "roll_number", header: "Roll number", csvOnly: true },
  ];

  return (
    <>
      <PageHeader
        title="Executive directory"
        description={`${active} active members. Records are never deleted: at handover, mark the outgoing team inactive and add the new one.`}
        actions={isAdmin && <button className="btn btn-primary" onClick={() => dialog.open()}><Plus className="h-4 w-4" aria-hidden="true" /> Add member</button>}
      />
      {isAdmin && (
        <p className="mb-4 rounded-md border border-line bg-white px-4 py-3 text-sm text-ink-soft">
          Approve sign-ins in <Link className="font-semibold underline" href="/dashboard/access-requests">Access requests</Link>.
          Add a matching directory record here when you need to assign tasks or track participation for that member.
        </p>
      )}
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(m) => m.member_id}
        onRowClick={isAdmin ? (m) => dialog.open(m) : undefined}
        search={(m) => `${m.full_name} ${m.designation} ${m.roll_number ?? ""} ${m.contact_number} ${m.email ?? ""}`}
        searchPlaceholder="Search name, designation, roll number"
        filters={[
          { key: "member_status", label: "Status", options: MEMBER_STATUS },
          { key: "department", label: "Department", options: EXEC_DEPARTMENTS },
          { key: "member_type", label: "Type", options: MEMBER_TYPE },
          { key: "academic_session", label: "Session", options: sessions },
        ]}
        initialFilters={{ member_status: "Active" }}
        exportName="gbds-executive-directory"
      />
      <RecordDialog {...dialog.props} />
      <ErrorToast message={quick.error} onClose={quick.clear} />
    </>
  );
}
