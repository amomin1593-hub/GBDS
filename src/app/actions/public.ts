"use server";

import { publicClient } from "@/lib/supabase/public";
import { isConfigured } from "@/lib/supabase/env";
import { friendlyError } from "@/lib/format";

export type RegisterState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "registered"; name: string }
  | { status: "already_registered" };

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function registerDonor(_prev: RegisterState, form: FormData): Promise<RegisterState> {
  if (str(form, "website")) return { status: "registered", name: "" }; // bot honeypot
  if (!isConfigured) return { status: "error", message: "Registration isn't open yet: the database isn't connected." };

  const name = str(form, "full_name");
  const group = str(form, "blood_group");
  if (name.length < 2) return { status: "error", message: "Enter your full name." };
  if (!group) return { status: "error", message: "Choose your blood group. If you don't know it, the team can arrange a free test." };

  const semester = str(form, "semester");
  const { data, error } = await publicClient().rpc("register_donor", {
    p_full_name: name,
    p_blood_group: group,
    p_contact_number: str(form, "contact_number"),
    p_department: str(form, "department") || null,
    p_semester: semester ? Number(semester) : null,
    p_roll_number: str(form, "roll_number") || null,
    p_last_external_donation: str(form, "last_donation") || null,
    p_consent: form.get("consent") === "on",
  });
  if (error) return { status: "error", message: friendlyError(error) };
  return data === "already_registered" ? { status: "already_registered" } : { status: "registered", name: name.split(" ")[0] };
}

export type RequestState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "submitted"; ref: string };

export async function submitBloodRequest(_prev: RequestState, form: FormData): Promise<RequestState> {
  if (str(form, "website")) return { status: "submitted", ref: "--------" };
  if (!isConfigured) return { status: "error", message: "Requests can't be received yet: the database isn't connected." };

  const required = ["patient_name", "attendant_name", "contact_number", "blood_group", "hospital_name", "required_date"];
  for (const k of required) {
    if (!str(form, k)) return { status: "error", message: "Fill in every field marked as required." };
  }

  const { data, error } = await publicClient().rpc("submit_blood_request", {
    p_patient_name: str(form, "patient_name"),
    p_attendant_name: str(form, "attendant_name"),
    p_contact_number: str(form, "contact_number"),
    p_blood_group: str(form, "blood_group"),
    p_hospital_name: str(form, "hospital_name"),
    p_hospital_address: str(form, "hospital_address") || null,
    p_units_required: Number(str(form, "units_required") || 1),
    p_required_date: str(form, "required_date"),
    p_urgency_level: str(form, "urgency_level") || "Normal",
    p_remarks: str(form, "remarks") || null,
  });
  if (error) return { status: "error", message: friendlyError(error) };
  return { status: "submitted", ref: String(data) };
}
