import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getLookups } from "@/lib/lookups.server";
import type { Donation } from "@/lib/types";
import { DonationsView } from "./DonationsView";

export const metadata: Metadata = { title: "Donations" };

export default async function DonationsPage() {
  const supabase = await createClient();
  const [{ data }, lookups] = await Promise.all([
    supabase.from("donation_history")
      .select("*, donor:donor_register(full_name, blood_group, contact_number), request:blood_requests(public_ref, patient_name, hospital_name), event:event_records(event_name), recorder:executive_directory!donation_history_recorded_by_fkey(full_name)")
      .order("donation_date", { ascending: false }).limit(10000),
    getLookups(supabase, ["members", "donors", "requests", "events"]),
  ]);
  return <DonationsView rows={(data ?? []) as Donation[]} lookups={lookups} />;
}
