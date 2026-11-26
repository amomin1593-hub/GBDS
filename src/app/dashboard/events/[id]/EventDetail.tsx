"use client";

import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteRecord, quickUpdate } from "@/app/actions/records";
import { PageHeader } from "@/components/portal/PageHeader";
import { RecordDialog } from "@/components/portal/RecordDialog";
import { GroupChip, StatusBadge } from "@/components/portal/StatusBadge";
import { TaskBoard } from "@/components/portal/TaskBoard";
import { usePortal } from "@/components/portal/PortalContext";
import { useQuick } from "@/components/portal/useQuick";
import { useRecordDialog } from "@/components/portal/useRecordDialog";
import { ErrorToast } from "@/components/portal/Toast";
import { ATTENDANCE, EVENT_STATUS } from "@/lib/constants";
import { formatDate, formatMoney, formatPhone, formatTime, todayPK } from "@/lib/format";
import type { Lookups } from "@/lib/lookups";
import type { Donation, EventRecord, Task } from "@/lib/types";

export type Participant = {
  event_participant_id: number; event_id: number; member_id: number; assigned_duty: string | null; attendance_status: string | null;
  member: { full_name: string; designation: string; contact_number: string } | null;
};

export function EventDetail({ event: e, participants, tasks, donations, lookups }: {
  event: EventRecord; participants: Participant[]; tasks: Task[]; donations: Donation[]; lookups: Lookups;
}) {
  const { canEdit, isAdmin, profile } = usePortal();
  const quick = useQuick();
  const edit = useRecordDialog({ entity: "events", lookups });
  const participant = useRecordDialog({ entity: "participants", lookups, fixed: { event_id: e.event_id } });
  const task = useRecordDialog({
    entity: "tasks", lookups, fixed: { event_id: e.event_id },
    defaults: { assigned_date: todayPK(), priority: "Medium", task_status: "Not Started", assigned_by: profile.member_id },
  });
  const donation = useRecordDialog({
    entity: "donations", lookups, fixed: { event_id: e.event_id },
    defaults: { donation_date: e.event_date, units_donated: 1, donation_status: "Completed", recorded_by: profile.member_id },
    title: "Record a donation at this event",
  });
  const units = donations.filter((d) => d.donation_status === "Completed").reduce((s, d) => s + d.units_donated, 0);
  const over = e.actual_expenses !== null && e.estimated_budget !== null && Number(e.actual_expenses) > Number(e.estimated_budget);

  return (
    <>
      <PageHeader
        back={{ href: "/dashboard/events", label: "All events" }}
        title={e.event_name}
        description={[formatDate(e.event_date), e.start_time && `${formatTime(e.start_time)}${e.end_time ? ` to ${formatTime(e.end_time)}` : ""}`, e.venue].filter(Boolean).join(", ")}
        actions={canEdit && (
          <>
            <label>
              <span className="sr-only">Event status</span>
              <select className="input w-auto" value={e.event_status} disabled={quick.pending}
                onChange={(ev) => quick.run(() => quickUpdate("events", e.event_id, "event_status", ev.target.value))}>
                {EVENT_STATUS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <button className="btn btn-outline" onClick={() => edit.open(e)}><Pencil className="h-4 w-4" aria-hidden="true" /> Edit event</button>
          </>
        )}
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <section className="panel p-5 sm:p-6">
          <dl className="grid gap-5 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Status</dt><dd className="mt-1"><StatusBadge value={e.event_status} /> {e.is_public && <span className="ml-1 text-xs text-muted">shown publicly</span>}</dd></div>
            <div><dt className="text-muted">Event lead</dt><dd className="mt-0.5 font-semibold">{e.lead?.full_name ?? "Not assigned"}</dd></div>
            {e.event_objective && <div className="sm:col-span-2"><dt className="text-muted">Objective</dt><dd className="mt-0.5 whitespace-pre-line">{e.event_objective}</dd></div>}
            {e.event_report && <div className="sm:col-span-2"><dt className="text-muted">Event report</dt><dd className="mt-0.5 whitespace-pre-line">{e.event_report}</dd></div>}
            {e.media_coverage_link && (
              <div className="sm:col-span-2"><dt className="text-muted">Media coverage</dt>
                <dd className="mt-0.5"><a className="inline-flex items-center gap-1 underline" href={e.media_coverage_link} target="_blank" rel="noreferrer">{e.media_coverage_link}<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a></dd>
              </div>
            )}
            {e.remarks && <div className="sm:col-span-2"><dt className="text-muted">Remarks</dt><dd className="mt-0.5 whitespace-pre-line">{e.remarks}</dd></div>}
          </dl>
        </section>
        <aside className="panel self-start divide-y divide-line text-sm">
          <div className="flex justify-between p-4"><span className="text-muted">Budget</span><span className="tabular font-semibold">{formatMoney(e.estimated_budget)}</span></div>
          <div className="flex justify-between p-4"><span className="text-muted">Spent</span><span className={`tabular font-semibold ${over ? "text-blood" : ""}`}>{formatMoney(e.actual_expenses)}</span></div>
          <div className="flex justify-between p-4"><span className="text-muted">Attendance</span><span className="tabular font-semibold">{e.attendance_count ?? "—"}</span></div>
          <div className="flex justify-between p-4"><span className="text-muted">Units collected</span><span className="tabular font-semibold">{units}</span></div>
          <div className="flex justify-between p-4"><span className="text-muted">Team on duty</span><span className="tabular font-semibold">{participants.length}</span></div>
        </aside>
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-lg font-semibold">Team on duty</h2>
          {canEdit && <button className="btn btn-outline btn-sm" onClick={() => participant.open()}><Plus className="h-4 w-4" aria-hidden="true" /> Add member</button>}
        </div>
        <div className="panel overflow-x-auto">
          {participants.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted">No executives assigned to this event yet.</p> : (
            <table className="table">
              <thead><tr><th>Member</th><th>Duty</th><th>Mobile</th><th>Attendance</th>{isAdmin && <th />}</tr></thead>
              <tbody>
                {participants.map((p) => (
                  <tr key={p.event_participant_id}>
                    <td><button className="text-left font-semibold hover:underline" onClick={() => canEdit && participant.open(p)}>{p.member?.full_name}</button><span className="block text-xs text-muted">{p.member?.designation}</span></td>
                    <td>{p.assigned_duty ?? "—"}</td>
                    <td className="tabular">{formatPhone(p.member?.contact_number)}</td>
                    <td>
                      {canEdit ? (
                        <select className="input h-8 w-auto text-[13px]" value={p.attendance_status ?? ""} disabled={quick.pending} aria-label="Attendance"
                          onChange={(ev) => quick.run(() => quickUpdate("participants", p.event_participant_id, "attendance_status", ev.target.value))}>
                          <option value="">Not marked</option>
                          {ATTENDANCE.map((a) => <option key={a}>{a}</option>)}
                        </select>
                      ) : <StatusBadge value={p.attendance_status} />}
                    </td>
                    {isAdmin && (
                      <td className="text-right">
                        <button className="btn btn-ghost btn-sm" aria-label={`Remove ${p.member?.full_name}`} disabled={quick.pending}
                          onClick={() => quick.run(() => deleteRecord("participants", p.event_participant_id))}><Trash2 className="h-4 w-4" /></button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-lg font-semibold">Tasks for this event</h2>
          {canEdit && <button className="btn btn-outline btn-sm" onClick={() => task.open()}><Plus className="h-4 w-4" aria-hidden="true" /> Assign task</button>}
        </div>
        {tasks.length === 0 ? <p className="panel px-5 py-8 text-center text-sm text-muted">No tasks linked to this event.</p>
          : <TaskBoard tasks={tasks} onOpen={(t) => canEdit && task.open(t)} />}
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-lg font-semibold">Donations at this event</h2>
          {canEdit && <button className="btn btn-outline btn-sm" onClick={() => donation.open()}><Plus className="h-4 w-4" aria-hidden="true" /> Record donation</button>}
        </div>
        <div className="panel overflow-x-auto">
          {donations.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted">No donations recorded for this event.</p> : (
            <table className="table">
              <thead><tr><th>Donor</th><th>Group</th><th>Date</th><th>Units</th><th>Status</th></tr></thead>
              <tbody>
                {donations.map((d) => (
                  <tr key={d.donation_id}>
                    <td className="font-semibold">{d.donor?.full_name}</td><td><GroupChip group={d.donor?.blood_group} /></td>
                    <td>{formatDate(d.donation_date)}</td><td className="tabular">{d.units_donated}</td><td><StatusBadge value={d.donation_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <RecordDialog {...edit.props} />
      <RecordDialog {...participant.props} />
      <RecordDialog {...task.props} />
      <RecordDialog {...donation.props} />
      <ErrorToast message={quick.error} onClose={quick.clear} />
    </>
  );
}
