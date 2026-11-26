"use client";

import { keepValues } from "@/components/ui/keepValues";
import { useActionState, useState } from "react";
import Link from "next/link";
import { Copy } from "lucide-react";
import { submitBloodRequest, type RequestState } from "@/app/actions/public";
import { BloodGroupPicker } from "@/components/ui/BloodGroupPicker";
import { Field, FormError } from "@/components/ui/Field";
import { URGENCY } from "@/lib/constants";
import { todayPK } from "@/lib/format";

const urgencyHelp: Record<string, string> = {
  Critical: "Needed within hours",
  Urgent: "Needed within a day or two",
  Normal: "Planned, such as before surgery",
};

export function RequestForm({ helpline }: { helpline?: string }) {
  const [state, action, pending] = useActionState<RequestState, FormData>(submitBloodRequest, { status: "idle" });
  const [copied, setCopied] = useState(false);

  if (state.status === "submitted") {
    return (
      <div className="panel overflow-hidden" role="status">
        <div className="bg-ink px-6 py-8 text-white sm:px-8">
          <p className="text-sm text-white/70">Your reference code</p>
          <div className="mt-2 flex items-center gap-3">
            <p className="type-label tabular text-[56px] tracking-wide">{state.ref}</p>
            <button
              type="button"
              className="btn btn-sm border-white/30 bg-transparent text-white hover:border-white"
              onClick={() => { navigator.clipboard?.writeText(state.ref); setCopied(true); }}
            >
              <Copy className="h-4 w-4" aria-hidden="true" /> {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
        <div className="p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Request received</h2>
          <p className="mt-2 max-w-prose text-ink-soft">
            A GBDS coordinator will call the attendant to verify the details, then start contacting donors. Keep this
            code to check progress at any time.
          </p>
          {helpline && (
            <p className="mt-3 text-sm text-muted">If the patient&apos;s condition changes, call {helpline}.</p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/track?ref=${state.ref}`} className="btn btn-dark">Track this request</Link>
            <Link href="/" className="btn btn-outline">Back to the homepage</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => keepValues(e, action)} className="panel space-y-7 p-6 sm:p-8">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      <BloodGroupPicker legend="Patient's blood group" />

      <div className="grid gap-5 sm:grid-cols-[1fr_9rem]">
        <fieldset>
          <legend className="field-label">How soon is it needed?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {URGENCY.map((u) => (
              <label key={u} className="cursor-pointer">
                <input type="radio" name="urgency_level" value={u} defaultChecked={u === "Urgent"} className="peer sr-only" />
                <span className="block rounded-md border-[1.5px] border-line bg-white px-3 py-2.5 transition-colors hover:border-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blood">
                  <span className="block text-sm font-semibold">{u}</span>
                  <span className="block text-xs opacity-75">{urgencyHelp[u]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Units needed" htmlFor="units_required">
          <input id="units_required" name="units_required" type="number" min={1} max={20} defaultValue={1} required className="input tabular" />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Patient's name" htmlFor="patient_name">
          <input id="patient_name" name="patient_name" required minLength={2} maxLength={120} className="input" />
        </Field>
        <Field label="Needed by" htmlFor="required_date">
          <input id="required_date" name="required_date" type="date" required min={todayPK()} defaultValue={todayPK()} className="input" />
        </Field>
        <Field label="Hospital" htmlFor="hospital_name">
          <input id="hospital_name" name="hospital_name" required maxLength={150} placeholder="e.g. DHQ Teaching Hospital" className="input" />
        </Field>
        <Field label="Ward or address" htmlFor="hospital_address" optional>
          <input id="hospital_address" name="hospital_address" maxLength={250} className="input" />
        </Field>
        <Field label="Your name (attendant)" htmlFor="attendant_name">
          <input id="attendant_name" name="attendant_name" required minLength={2} maxLength={120} autoComplete="name" className="input" />
        </Field>
        <Field label="Your phone number" htmlFor="contact_number" hint="The coordinator will call this number.">
          <input id="contact_number" name="contact_number" required inputMode="tel" autoComplete="tel" placeholder="03XX XXXXXXX" className="input tabular" />
        </Field>
      </div>

      <Field label="Anything the team should know" htmlFor="remarks" optional>
        <textarea id="remarks" name="remarks" maxLength={1000} rows={3} className="input"
          placeholder="Diagnosis, whether whole blood or platelets are needed, best time to call" />
      </Field>

      <FormError message={state.status === "error" ? state.message : null} />

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="btn btn-primary btn-lg">
          {pending ? "Sending…" : "Send blood request"}
        </button>
        <p className="text-xs text-muted">Patient details are seen only by the GBDS executive team.</p>
      </div>
    </form>
  );
}
