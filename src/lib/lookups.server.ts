import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { bg } from "./constants";
import { formatShortDate } from "./format";
import type { Lookups, Option } from "./lookups";

type Kind = keyof Lookups;

export async function getLookups(supabase: SupabaseClient, kinds: Kind[]): Promise<Lookups> {
  const out: Lookups = {};
  await Promise.all(kinds.map(async (kind) => {
    if (kind === "members") {
      const { data } = await supabase.from("executive_directory")
        .select("member_id, full_name, designation, member_status").order("member_status").order("full_name");
      out.members = (data ?? []).map((m): Option => ({
        id: m.member_id, label: `${m.full_name} (${m.designation})`, inactive: m.member_status === "Inactive",
      }));
    }
    if (kind === "events") {
      const { data } = await supabase.from("event_records").select("event_id, event_name, event_date")
        .order("event_date", { ascending: false }).limit(300);
      out.events = (data ?? []).map((e) => ({ id: e.event_id, label: `${e.event_name}, ${formatShortDate(e.event_date)}` }));
    }
    if (kind === "donors") {
      const { data } = await supabase.from("donor_register").select("donor_id, full_name, blood_group, contact_number")
        .order("full_name").limit(5000);
      out.donors = (data ?? []).map((d) => ({ id: d.donor_id, label: `${d.full_name} | ${bg(d.blood_group)} | ${d.contact_number}` }));
    }
    if (kind === "requests") {
      const { data } = await supabase.from("blood_requests")
        .select("request_id, public_ref, patient_name, blood_group, hospital_name, request_status")
        .order("request_date", { ascending: false }).limit(300);
      out.requests = (data ?? []).map((r) => ({
        id: r.request_id,
        label: `${r.public_ref}: ${r.patient_name}, ${bg(r.blood_group)} at ${r.hospital_name}`,
        inactive: ["Completed", "Unfulfilled", "Cancelled"].includes(r.request_status),
      }));
    }
  }));
  return out;
}
