"use client";

import { Pencil, Plus, Printer, Trash2, UsersRound } from "lucide-react";
import { addAttendees, deleteRecord, quickUpdate } from "@/app/actions/records";
import { PageHeader } from "@/components/portal/PageHeader";
import { RecordDialog } from "@/components/portal/RecordDialog";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { usePortal } from "@/components/portal/PortalContext";
import { useQuick } from "@/components/portal/useQuick";
import { useRecordDialog } from "@/components/portal/useRecordDialog";
import { ErrorToast } from "@/components/portal/Toast";
import { ACTION_STATUS, ATTENDANCE } from "@/lib/constants";
import { daysFromToday, formatDate } from "@/lib/format";
import type { Lookups } from "@/lib/lookups";
import type { Meeting } from "@/lib/types";

export type Attendee = { meeting_attendee_id: number; member_id: number; attendance_status: string; member: { full_name: string; designation: string } | null };
export type ActionPoint = {
  action_id: number; meeting_id: number; action_description: string; assigned_to: number | null; deadline: string | null;
  action_status: string; completion_date: string | null; remarks: string | null; assignee: { full_name: string } | null;
};

export function MeetingDetail({ meeting: m, attendees, actions, lookups }: { meeting: Meeting; attendees: Attendee[]; actions: ActionPoint[]; lookups: Lookups }) {
  const { canEdit, isAdmin } = usePortal();
  const quick = useQuick();
  const edit = useRecordDialog({ entity: "meetings", lookups });
  const attendee = useRecordDialog({ entity: "attendees", lookups, fixed: { meeting_id: m.meeting_id }, defaults: { attendance_status: "Present" } });
  const action = useRecordDialog({ entity: "actions", lookups, fixed: { meeting_id: m.meeting_id }, defaults: { action_status: "Pending" } });

  const listed = new Set(attendees.map((a) => a.member_id));
  const missing = (lookups.members ?? []).filter((o) => !o.inactive && !listed.has(o.id));

  // Adds every active member not yet listed as Present, so the secretary only marks absentees.
  function addAllActive() {
    quick.run(() => addAttendees(m.meeting_id, missing.map((o) => o.id)));
  }

  return (
    <>
      <PageHeader
        back={{ href: "/dashboard/meetings", label: "All meetings" }}
        title={`${m.meeting_type} meeting`}
        description={`${formatDate(m.meeting_date)}${m.meeting_location ? `, ${m.meeting_location}` : ""}`}
        actions={
          <span className="flex gap-2 print:hidden">
            <button className="btn btn-outline" onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden="true" /> Print minutes</button>
            {canEdit && <button className="btn btn-outline" onClick={() => edit.open(m)}><Pencil className="h-4 w-4" aria-hidden="true" /> Edit</button>}
          </span>
        }
      />

      <section className="panel p-5 sm:p-6">
        <dl className="grid gap-5 text-sm sm:grid-cols-3">
          <div><dt className="text-muted">Chaired by</dt><dd className="mt-0.5 font-semibold">{m.chair?.full_name ?? "—"}</dd></div>
          <div><dt className="text-muted">Minutes recorded by</dt><dd className="mt-0.5 font-semibold">{m.recorder?.full_name ?? "—"}</dd></div>
          <div><dt className="text-muted">Next meeting</dt><dd className="mt-0.5 font-semibold">{formatDate(m.next_meeting_date)}</dd></div>
        </dl>
        <div className="mt-6 grid gap-6 border-t border-line pt-6 md:grid-cols-2">
          <div>
            <h2 className="font-semibold">Discussion</h2>
            <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-ink-soft">{m.discussion_summary || "Not recorded."}</p>
          </div>
          <div>
            <h2 className="font-semibold">Decisions</h2>
            <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-ink-soft">{m.decisions || "Not recorded."}</p>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-lg font-semibold">Action points</h2>
          {canEdit && <button className="btn btn-outline btn-sm print:hidden" onClick={() => action.open()}><Plus className="h-4 w-4" aria-hidden="true" /> Add action point</button>}
        </div>
        <div className="panel overflow-x-auto">
          {actions.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted">No action points from this meeting.</p> : (
            <table className="table">
              <thead><tr><th>Action</th><th>Responsible</th><th>Deadline</th><th>Status</th>{isAdmin && <th className="print:hidden" />}</tr></thead>
              <tbody>
                {actions.map((a) => {
                  const late = a.action_status !== "Completed" && a.deadline && daysFromToday(a.deadline) < 0;
                  return (
                    <tr key={a.action_id}>
                      <td className="max-w-md"><button className="text-left hover:underline" onClick={() => canEdit && action.open(a)}>{a.action_description}</button></td>
                      <td>{a.assignee?.full_name ?? "—"}</td>
                      <td className={late ? "font-semibold text-blood" : ""}>{formatDate(a.deadline)}</td>
                      <td>
                        {canEdit ? (
                          <select className="input h-8 w-auto text-[13px] print:hidden" value={a.action_status} disabled={quick.pending} aria-label="Status"
                            onChange={(e) => quick.run(() => quickUpdate("actions", a.action_id, "action_status", e.target.value))}>
                            {ACTION_STATUS.map((s) => <option key={s}>{s}</option>)}
                          </select>
                        ) : null}
                        <span className={canEdit ? "hidden print:inline" : ""}><StatusBadge value={a.action_status} /></span>
                      </td>
                      {isAdmin && (
                        <td className="text-right print:hidden">
                          <button className="btn btn-ghost btn-sm" aria-label="Delete action point" disabled={quick.pending}
                            onClick={() => quick.run(() => deleteRecord("actions", a.action_id))}><Trash2 className="h-4 w-4" /></button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-lg font-semibold">
            Attendance <span className="tabular font-normal text-muted">({attendees.filter((a) => a.attendance_status === "Present").length} present)</span>
          </h2>
          {canEdit && (
            <span className="flex gap-2 print:hidden">
              {missing.length > 0 && (
                <button className="btn btn-outline btn-sm" disabled={quick.pending} onClick={addAllActive}>
                  <UsersRound className="h-4 w-4" aria-hidden="true" /> {quick.pending ? "Adding…" : `Mark all ${missing.length} active members present`}
                </button>
              )}
              <button className="btn btn-outline btn-sm" onClick={() => attendee.open()}><Plus className="h-4 w-4" aria-hidden="true" /> Add one</button>
            </span>
          )}
        </div>
        <div className="panel overflow-x-auto">
          {attendees.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted">Attendance not taken yet.</p> : (
            <table className="table">
              <thead><tr><th>Member</th><th>Designation</th><th>Attendance</th></tr></thead>
              <tbody>
                {attendees.map((a) => (
                  <tr key={a.meeting_attendee_id}>
                    <td className="font-semibold">{a.member?.full_name}</td>
                    <td className="text-ink-soft">{a.member?.designation}</td>
                    <td>
                      {canEdit ? (
                        <select className="input h-8 w-auto text-[13px] print:hidden" value={a.attendance_status} disabled={quick.pending} aria-label="Attendance"
                          onChange={(e) => quick.run(() => quickUpdate("attendees", a.meeting_attendee_id, "attendance_status", e.target.value))}>
                          {ATTENDANCE.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      ) : null}
                      <span className={canEdit ? "hidden print:inline" : ""}><StatusBadge value={a.attendance_status} /></span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <RecordDialog {...edit.props} />
      <RecordDialog {...attendee.props} />
      <RecordDialog {...action.props} />
      <ErrorToast message={quick.error} onClose={quick.clear} />
    </>
  );
}
