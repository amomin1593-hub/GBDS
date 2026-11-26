"use client";

import { MessageCircle, Pencil, Phone, UserPlus } from "lucide-react";
import { lineUpDonor, quickUpdate } from "@/app/actions/records";
import { PageHeader } from "@/components/portal/PageHeader";
import { RecordDialog } from "@/components/portal/RecordDialog";
import { GroupChip, StatusBadge } from "@/components/portal/StatusBadge";
import { usePortal } from "@/components/portal/PortalContext";
import { useQuick } from "@/components/portal/useQuick";
import { useRecordDialog } from "@/components/portal/useRecordDialog";
import { ErrorToast } from "@/components/portal/Toast";
import { bg } from "@/lib/constants";
import { formatDate, formatPhone, relativeDay, todayPK, whatsappLink } from "@/lib/format";
import type { Lookups } from "@/lib/lookups";
import type { BloodRequest, Donation, Donor } from "@/lib/types";
import { NeededBy } from "../RequestsView";

const OPEN = ["Pending", "In Progress"];

export function RequestDetail({ request: r, donations, matches, lookups }: {
  request: BloodRequest; donations: Donation[]; matches: Donor[]; lookups: Lookups;
}) {
  const { canEdit, profile } = usePortal();
  const quick = useQuick();
  const edit = useRecordDialog({ entity: "requests", lookups });
  const addDonation = useRecordDialog({
    entity: "donations", lookups,
    fixed: { request_id: r.request_id },
    defaults: { donation_date: todayPK(), units_donated: 1, donation_status: "Completed", recorded_by: profile.member_id },
    title: "Record a donation for this request",
  });

  const open = OPEN.includes(r.request_status);
  const remaining = Math.max(0, r.units_required - r.units_completed);
  const pct = Math.min(100, Math.round((r.units_completed / r.units_required) * 100));
  const message = (name: string) =>
    `Assalam o Alaikum ${name.split(" ")[0]}, this is the GIFT Blood Donor Society. A patient at ${r.hospital_name} needs ${bg(r.blood_group)} blood by ${formatDate(r.required_date)}. Are you able to donate? Please reply yes or no.`;

  const set = (field: string, value: string | number | null) => quick.run(() => quickUpdate("requests", r.request_id, field, value));

  return (
    <>
      <PageHeader
        back={{ href: "/dashboard/requests", label: "All requests" }}
        title={<span className="flex items-center gap-3">Request {r.public_ref}</span>}
        description={`Received ${formatDate(r.request_date)} via ${r.source.toLowerCase()}${r.received_by_name ? ` by ${r.received_by_name}` : ""}.`}
        actions={canEdit && (
          <>
            {r.verification_status === "Unverified" && (
              <>
                <button className="btn btn-dark" disabled={quick.pending} onClick={() => set("verification_status", "Verified")}>Mark verified</button>
                <button className="btn btn-outline" disabled={quick.pending} onClick={() => set("verification_status", "Rejected")}>Couldn&apos;t verify</button>
              </>
            )}
            {open && (
              <>
                <button className="btn btn-outline" disabled={quick.pending} onClick={() => set("request_status", "Unfulfilled")}>Close as unfulfilled</button>
                <button className="btn btn-outline" disabled={quick.pending} onClick={() => set("request_status", "Cancelled")}>Cancel request</button>
              </>
            )}
            {!open && (
              <button className="btn btn-outline" disabled={quick.pending} onClick={() => set("request_status", "In Progress")}>Reopen</button>
            )}
            <button className="btn btn-ghost" onClick={() => edit.open(r)}><Pencil className="h-4 w-4" aria-hidden="true" /> Edit</button>
          </>
        )}
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <section className="panel overflow-hidden">
          <div className="flex flex-wrap items-center gap-6 border-b border-line p-5 sm:p-6">
            <span className="type-label text-[72px] text-blood">{bg(r.blood_group)}</span>
            <div className="min-w-[12rem] flex-1">
              <p className="tabular text-2xl font-semibold">
                {r.units_completed} of {r.units_required} {r.units_required === 1 ? "unit" : "units"} donated
              </p>
              <div className="mt-2 h-2 rounded-full bg-wash"><div className="h-2 rounded-full bg-blood" style={{ width: `${pct}%` }} /></div>
              <p className="mt-2 text-sm text-muted">
                {r.donors_scheduled > 0 && `${r.donors_scheduled} donor${r.donors_scheduled > 1 ? "s" : ""} lined up and not yet donated. `}
                {open && remaining > r.donors_scheduled ? `Line up ${remaining - r.donors_scheduled} more.` : null}
              </p>
            </div>
            <div className="flex flex-col items-start gap-1.5">
              <StatusBadge value={r.request_status} />
              <StatusBadge value={r.verification_status} />
              <StatusBadge value={r.urgency_level} />
            </div>
          </div>
          <dl className="grid gap-x-8 gap-y-5 p-5 text-sm sm:grid-cols-2 sm:p-6">
            <div><dt className="text-muted">Patient</dt><dd className="mt-0.5 text-[15px] font-semibold">{r.patient_name}</dd></div>
            <div><dt className="text-muted">Needed by</dt><dd className="mt-0.5 text-[15px] font-semibold"><NeededBy r={r} /></dd></div>
            <div><dt className="text-muted">Hospital</dt><dd className="mt-0.5 text-[15px]">{r.hospital_name}{r.hospital_address && <span className="block text-muted">{r.hospital_address}</span>}</dd></div>
            <div>
              <dt className="text-muted">Attendant</dt>
              <dd className="mt-0.5 text-[15px]">
                {r.attendant_name}
                <span className="mt-1.5 flex flex-wrap gap-2">
                  <a href={`tel:${r.contact_number}`} className="btn btn-outline btn-sm"><Phone className="h-3.5 w-3.5" aria-hidden="true" />{formatPhone(r.contact_number)}</a>
                  {r.contact_number.startsWith("03") && (
                    <a href={whatsappLink(r.contact_number)} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm"><MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />WhatsApp</a>
                  )}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-muted"><label htmlFor="coordinator">Coordinator</label></dt>
              <dd className="mt-1">
                {canEdit ? (
                  <select id="coordinator" className="input" value={r.assigned_coordinator ?? ""} disabled={quick.pending}
                    onChange={(e) => set("assigned_coordinator", e.target.value ? Number(e.target.value) : null)}>
                    <option value="">Unassigned</option>
                    {(lookups.members ?? []).filter((m) => !m.inactive || m.id === r.assigned_coordinator).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                ) : (r.coordinator_name ?? "Unassigned")}
              </dd>
            </div>
            {r.remarks && <div className="sm:col-span-2"><dt className="text-muted">Remarks</dt><dd className="mt-0.5 whitespace-pre-line">{r.remarks}</dd></div>}
          </dl>
        </section>

        <aside className="panel self-start p-5 text-sm">
          <h2 className="font-semibold">Who can donate to {bg(r.blood_group)}</h2>
          <p className="mt-1 text-muted">Donors below are compatible, available, consented, and past the 90-day gap. Exact matches come first.</p>
          {r.verification_status !== "Verified" && open && (
            <p className="mt-3 rounded-md bg-plasma-wash px-3 py-2 text-[#7a5300]">Verify the request with the attendant before calling donors.</p>
          )}
        </aside>
      </div>

      <section className="mt-6">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">Donors for this request</h2>
          {canEdit && <button className="btn btn-outline btn-sm" onClick={() => addDonation.open()}>Record a donation</button>}
        </div>
        <div className="panel overflow-x-auto">
          {donations.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">No donors lined up yet. Pick from the matching donors below.</p>
          ) : (
            <table className="table">
              <thead><tr><th>Donor</th><th>Group</th><th>Contact</th><th>Date</th><th>Units</th><th>Status</th>{canEdit && <th className="text-right">Update</th>}</tr></thead>
              <tbody>
                {donations.map((d) => (
                  <tr key={d.donation_id}>
                    <td className="font-semibold">{d.donor?.full_name}</td>
                    <td><GroupChip group={d.donor?.blood_group} /></td>
                    <td className="tabular">{d.donor && <a className="hover:underline" href={`tel:${d.donor.contact_number}`}>{formatPhone(d.donor.contact_number)}</a>}</td>
                    <td>{formatDate(d.donation_date)}</td>
                    <td className="tabular">{d.units_donated}</td>
                    <td><StatusBadge value={d.donation_status} /></td>
                    {canEdit && (
                      <td className="text-right">
                        {d.donation_status === "Scheduled" ? (
                          <span className="inline-flex gap-1.5">
                            <button className="btn btn-dark btn-sm" disabled={quick.pending} onClick={() => quick.run(() => quickUpdate("donations", d.donation_id, "donation_status", "Completed"))}>Donated</button>
                            <button className="btn btn-outline btn-sm" disabled={quick.pending} onClick={() => quick.run(() => quickUpdate("donations", d.donation_id, "donation_status", "No Show"))}>No show</button>
                            <button className="btn btn-ghost btn-sm" disabled={quick.pending} onClick={() => quick.run(() => quickUpdate("donations", d.donation_id, "donation_status", "Cancelled"))}>Cancel</button>
                          </span>
                        ) : <span className="text-xs text-muted">{d.recorder?.full_name ? `Recorded by ${d.recorder.full_name}` : ""}</span>}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {open && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">
            Matching donors <span className="tabular font-normal text-muted">({matches.length})</span>
          </h2>
          <div className="panel overflow-x-auto">
            {matches.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">
                No eligible donors match right now. Share the request with the wider network, or check donors marked temporarily unavailable.
              </p>
            ) : (
              <table className="table">
                <thead><tr><th>Donor</th><th>Group</th><th>Department</th><th>Last donated</th><th>Donations</th><th className="text-right">Contact</th></tr></thead>
                <tbody>
                  {matches.slice(0, 60).map((d) => (
                    <tr key={d.donor_id}>
                      <td><span className="font-semibold">{d.full_name}</span><span className="tabular block text-xs text-muted">{formatPhone(d.contact_number)}</span></td>
                      <td>
                        <span className="flex items-center gap-2">
                          <GroupChip group={d.blood_group} />
                          {d.blood_group === r.blood_group && <span className="text-xs text-ok">exact</span>}
                        </span>
                      </td>
                      <td className="text-ink-soft">{d.department ?? "—"}{d.semester ? `, sem ${d.semester}` : ""}</td>
                      <td>{d.last_donation_date ? relativeDay(d.last_donation_date) : <span className="text-muted">Never</span>}</td>
                      <td className="tabular">{d.total_donations}</td>
                      <td>
                        <span className="flex justify-end gap-1.5">
                          <a href={`tel:${d.contact_number}`} className="btn btn-outline btn-sm" aria-label={`Call ${d.full_name}`}><Phone className="h-3.5 w-3.5" /></a>
                          <a href={whatsappLink(d.contact_number, message(d.full_name))} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm" aria-label={`WhatsApp ${d.full_name}`}><MessageCircle className="h-3.5 w-3.5" /></a>
                          {canEdit && (
                            <button className="btn btn-dark btn-sm" disabled={quick.pending}
                              onClick={() => quick.run(() => lineUpDonor(r.request_id, d.donor_id))}>
                              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Line up
                            </button>
                          )}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      <RecordDialog {...edit.props} />
      <RecordDialog {...addDonation.props} />
      <ErrorToast message={quick.error} onClose={quick.clear} />
    </>
  );
}
