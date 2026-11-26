"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ENTITIES, QUICK_FIELDS, type EntityKey, type FieldDef } from "@/lib/entities";
import { friendlyError } from "@/lib/format";

export type SaveState = { ok: boolean; error?: string; id?: number; at?: number };

function coerce(field: FieldDef, form: FormData): unknown {
  if (field.type === "boolean") return form.get(field.name) === "on";
  const raw = String(form.get(field.name) ?? "").trim();
  if (raw === "") return null;
  switch (field.type) {
    case "number":
    case "member":
    case "event":
    case "donor":
    case "request":
    case "money":
      return Number(raw.replace(/,/g, ""));
    case "hidden":
      return /^\d+$/.test(raw) ? Number(raw) : raw;
    case "email":
      return raw.toLowerCase();
    default:
      return field.uppercase ? raw.toUpperCase() : raw;
  }
}

function refresh(entity: EntityKey) {
  const path = ENTITIES[entity].path;
  if (path) revalidatePath(path, "layout");
  revalidatePath("/dashboard");
}

export async function saveRecord(entity: EntityKey, id: number | null, _prev: SaveState, form: FormData): Promise<SaveState> {
  const def = ENTITIES[entity];
  if (!def) return { ok: false, error: "Unknown record type." };

  const payload: Record<string, unknown> = {};
  for (const field of def.fields as FieldDef[]) {
    // Skip fields the form didn't render (for example admin-only fields for non-admins).
    if (field.type !== "boolean" && !form.has(field.name)) continue;
    if (field.type === "boolean" && !form.has(`${field.name}__present`)) continue;
    const value = coerce(field, form);
    if (field.required && (value === null || Number.isNaN(value))) {
      return { ok: false, error: `${field.label} is required.` };
    }
    if (typeof value === "number" && Number.isNaN(value)) {
      return { ok: false, error: `${field.label} must be a number.` };
    }
    payload[field.name] = value;
  }

  const supabase = await createClient();
  const query = id
    ? supabase.from(def.table).update(payload).eq(def.pk, id).select(def.pk).single()
    : supabase.from(def.table).insert(payload).select(def.pk).single();
  const { data, error } = await query;
  if (error) return { ok: false, error: friendlyError(error) };

  refresh(entity);
  return { ok: true, id: (data as unknown as Record<string, number>)[def.pk], at: Date.now() };
}

export async function quickUpdate(entity: EntityKey, id: number, field: string, value: string | number | null) {
  if (!QUICK_FIELDS[entity]?.includes(field)) return { ok: false, error: "This field can't be changed here." };
  const def = ENTITIES[entity];
  const supabase = await createClient();
  const { error } = await supabase.from(def.table).update({ [field]: value === "" ? null : value }).eq(def.pk, id);
  if (error) return { ok: false, error: friendlyError(error) };
  refresh(entity);
  return { ok: true };
}

export async function deleteRecord(entity: EntityKey, id: number) {
  if (entity === "members") return { ok: false, error: "Team records are kept permanently. Set the member to Inactive instead." };
  const def = ENTITIES[entity];
  const supabase = await createClient();
  const { error, count } = await supabase.from(def.table).delete({ count: "exact" }).eq(def.pk, id);
  if (error) return { ok: false, error: friendlyError(error) };
  if (!count) return { ok: false, error: "Only admins can delete records." };
  refresh(entity);
  return { ok: true };
}

/** Line up a matching donor for a request: creates a Scheduled donation. */
export async function lineUpDonor(requestId: number, donorId: number) {
  const supabase = await createClient();
  const { data: me } = await supabase.rpc("current_member_id");
  const { error } = await supabase.from("donation_history").insert({
    donor_id: donorId, request_id: requestId, donation_status: "Scheduled", recorded_by: me ?? null,
  });
  if (error) return { ok: false, error: friendlyError(error) };
  refresh("requests");
  refresh("donations");
  return { ok: true };
}

export type ImportRow = {
  full_name: string; blood_group: string; contact_number: string; roll_number?: string | null;
  department?: string | null; semester?: number | null; registration_date?: string | null;
  last_external_donation?: string | null; consent_to_contact?: boolean; remarks?: string | null;
};
export type ImportResult = { line: number; outcome: "added" | "duplicate" | "error"; message?: string };

export async function importDonors(rows: (ImportRow & { line: number })[]): Promise<ImportResult[]> {
  const supabase = await createClient();
  const results: ImportResult[] = [];
  const limited = rows.slice(0, 5000);
  for (let i = 0; i < limited.length; i += 500) {
    const { data, error } = await supabase.rpc("import_donors", { p_rows: limited.slice(i, i + 500) });
    if (error) {
      limited.slice(i, i + 500).forEach((r) => results.push({ line: r.line, outcome: "error", message: friendlyError(error) }));
      continue;
    }
    results.push(...((data ?? []) as ImportResult[]));
  }
  refresh("donors");
  return results;
}

/** Mark several members present at a meeting in one go. */
export async function addAttendees(meetingId: number, memberIds: number[]) {
  const supabase = await createClient();
  const { error } = await supabase.from("meeting_attendees").upsert(
    memberIds.map((member_id) => ({ meeting_id: meetingId, member_id, attendance_status: "Present" })),
    { onConflict: "meeting_id,member_id", ignoreDuplicates: true },
  );
  if (error) return { ok: false, error: friendlyError(error) };
  refresh("attendees");
  return { ok: true };
}
