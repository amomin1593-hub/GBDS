"use client";

import { keepValues } from "@/components/ui/keepValues";
import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { registerDonor, type RegisterState } from "@/app/actions/public";
import { BloodGroupPicker } from "@/components/ui/BloodGroupPicker";
import { Field, FormError } from "@/components/ui/Field";
import { ACADEMIC_DEPARTMENTS } from "@/lib/constants";
import { todayPK } from "@/lib/format";

export function RegisterForm() {
  const [state, action, pending] = useActionState<RegisterState, FormData>(registerDonor, { status: "idle" });

  if (state.status === "registered" || state.status === "already_registered") {
    const fresh = state.status === "registered";
    return (
      <div className="panel p-8" role="status">
        <CheckCircle2 className="h-9 w-9 text-ok" aria-hidden="true" />
        <h2 className="mt-4 text-2xl font-semibold">
          {fresh ? `You're on the donor list${state.name ? `, ${state.name}` : ""}.` : "You're already on the donor list."}
        </h2>
        <p className="mt-3 max-w-prose text-ink-soft">
          {fresh
            ? "When a patient needs your blood group, a GBDS coordinator will call or message you. You can always say no if you can't make it."
            : "Your number is already registered. To change your details or stop being contacted, message the GBDS team."}
        </p>
        <Link href="/" className="btn btn-outline mt-6">Back to the homepage</Link>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => keepValues(e, action)} className="panel space-y-6 p-6 sm:p-8">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      <Field label="Full name" htmlFor="full_name">
        <input id="full_name" name="full_name" required minLength={2} maxLength={120} autoComplete="name" className="input" />
      </Field>

      <BloodGroupPicker legend="Your blood group" />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Mobile number" htmlFor="contact_number" hint="We'll call or WhatsApp this number.">
          <input id="contact_number" name="contact_number" required inputMode="tel" autoComplete="tel"
            placeholder="03XX XXXXXXX" pattern="[0-9+\s\-]{10,16}" className="input tabular" />
        </Field>
        <Field label="Roll number" htmlFor="roll_number" optional>
          <input id="roll_number" name="roll_number" maxLength={20} className="input uppercase" />
        </Field>
        <Field label="Department" htmlFor="department" optional>
          <input id="department" name="department" list="departments" maxLength={80} className="input" />
          <datalist id="departments">
            {ACADEMIC_DEPARTMENTS.map((d) => <option key={d} value={d} />)}
          </datalist>
        </Field>
        <Field label="Semester" htmlFor="semester" optional>
          <select id="semester" name="semester" className="input" defaultValue="">
            <option value="">Not a student / prefer not to say</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>Semester {n}</option>)}
          </select>
        </Field>
      </div>

      <Field label="When did you last donate blood?" htmlFor="last_donation" optional
        hint="Leave blank if you've never donated. We won't call you within 90 days of a donation.">
        <input id="last_donation" name="last_donation" type="date" max={todayPK()} className="input sm:max-w-xs" />
      </Field>

      <label className="flex gap-3 rounded-md border border-line bg-paper p-4 text-sm leading-relaxed">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-blood)]" />
        <span>
          GBDS executives may contact me when a patient needs my blood group. My number is shared only with the
          society&apos;s executive team, never published.
        </span>
      </label>

      <FormError message={state.status === "error" ? state.message : null} />

      <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full sm:w-auto">
        {pending ? "Registering…" : "Join the donor list"}
      </button>
    </form>
  );
}
