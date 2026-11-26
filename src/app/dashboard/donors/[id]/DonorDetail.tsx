"use client";

import Link from "next/link";
import { MessageCircle, Pencil, Phone } from "lucide-react";
import { quickUpdate } from "@/app/actions/records";
import { PageHeader } from "@/components/portal/PageHeader";
import { RecordDialog } from "@/components/portal/RecordDialog";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { usePortal } from "@/components/portal/PortalContext";
import { useQuick } from "@/components/portal/useQuick";
import { useRecordDialog } from "@/components/portal/useRecordDialog";
import { ErrorToast } from "@/components/portal/Toast";
import { AVAILABILITY, bg } from "@/lib/constants";
import { formatDate, formatPhone, whatsappLink } from "@/lib/format";
import type { Donation, Donor } from "@/lib/types";
import { Eligibility } from "../DonorsView";

export function DonorDetail({ donor: d, donations }: { donor: Donor; donations: Donation[] }) {
  const { canEdit } = usePortal();
  const quick = useQuick();
  const edit = useRecordDialog({ entity: "donors" });

  return (
    <>
      <PageHeader
        back={{ href: "/dashboard/donors", label: "Donor register" }}
        title={d.full_name}
        description={`Registered ${formatDate(d.registration_date)} via ${d.registered_via.toLowerCase()}.`}
        actions={canEdit && <button className="btn btn-outline" onClick={() => edit.open(d)}><Pencil className="h-4 w-4" aria-hidden="true" /> Edit donor</button>}
      />
      <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
        <section className="panel self-start overflow-hidden">
          <div className="border-b border-line p-6 text-center">
            <span className="type-label text-[88px] text-blood">{bg(d.blood_group)}</span>
            <div className="mt-2"><Eligibility d={d} /></div>
          </div>
          <dl className="space-y-4 p-5 text-sm">
            <div>
              <dt className="text-muted">Mobile</dt>
              <dd className="mt-1 flex flex-wrap gap-2">
                <a href={`tel:${d.contact_number}`} className="btn btn-outline btn-sm"><Phone className="h-3.5 w-3.5" aria-hidden="true" />{formatPhone(d.contact_number)}</a>
                <a href={whatsappLink(d.contact_number)} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm"><MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />WhatsApp</a>
              </dd>
            </div>
            <div>
              <dt className="text-muted"><label htmlFor="availability">Availability</label></dt>
              <dd className="mt-1">
                {canEdit ? (
                  <select id="availability" className="input" value={d.availability_status} disabled={quick.pending}
                    onChange={(e) => quick.run(() => quickUpdate("donors", d.donor_id, "availability_status", e.target.value))}>
                    {AVAILABILITY.map((a) => <option key={a}>{a}</option>)}
                  </select>
                ) : <StatusBadge value={d.availability_status} />}
              </dd>
            </div>
            <div><dt className="text-muted">Department</dt><dd className="mt-0.5">{d.department ?? "—"}{d.semester ? `, semester ${d.semester}` : ""}</dd></div>
            <div><dt className="text-muted">Roll number</dt><dd className="mt-0.5">{d.roll_number ?? "—"}</dd></div>
            <div><dt className="text-muted">Consent to contact</dt><dd className="mt-0.5">{d.consent_to_contact ? "Yes" : <span className="font-semibold text-blood">No, don&apos;t call for requests</span>}</dd></div>
            {d.last_external_donation && <div><dt className="text-muted">Last donation outside GBDS</dt><dd className="mt-0.5">{formatDate(d.last_external_donation)}</dd></div>}
            {d.remarks && <div><dt className="text-muted">Remarks</dt><dd className="mt-0.5 whitespace-pre-line">{d.remarks}</dd></div>}
          </dl>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">Donation history <span className="tabular font-normal text-muted">({d.total_donations} completed)</span></h2>
          <div className="panel overflow-x-auto">
            {donations.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted">No donations recorded through GBDS yet.</p>
            ) : (
              <table className="table">
                <thead><tr><th>Date</th><th>For</th><th>Units</th><th>Status</th><th>Recorded by</th></tr></thead>
                <tbody>
                  {donations.map((x) => (
                    <tr key={x.donation_id}>
                      <td>{formatDate(x.donation_date)}</td>
                      <td>
                        {x.request ? (
                          <Link className="hover:underline" href={`/dashboard/requests/${x.request_id}`}>
                            <span className="tabular font-semibold">{x.request.public_ref}</span> {x.request.patient_name}, {x.request.hospital_name}
                          </Link>
                        ) : x.event ? x.event.event_name : <span className="text-muted">General donation</span>}
                      </td>
                      <td className="tabular">{x.units_donated}</td>
                      <td><StatusBadge value={x.donation_status} /></td>
                      <td className="text-ink-soft">{x.recorder?.full_name ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
      <RecordDialog {...edit.props} />
      <ErrorToast message={quick.error} onClose={quick.clear} />
    </>
  );
}
