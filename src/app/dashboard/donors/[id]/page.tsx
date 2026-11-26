import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Donation, Donor } from "@/lib/types";
import { DonorDetail } from "./DonorDetail";

export default async function DonorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const donorId = Number(id);
  if (!Number.isInteger(donorId)) notFound();
  const supabase = await createClient();
  const [{ data: donor }, { data: donations }] = await Promise.all([
    supabase.from("donor_overview").select("*").eq("donor_id", donorId).maybeSingle(),
    supabase.from("donation_history")
      .select("*, request:blood_requests(public_ref, patient_name, hospital_name), event:event_records(event_name), recorder:executive_directory!donation_history_recorded_by_fkey(full_name)")
      .eq("donor_id", donorId).order("donation_date", { ascending: false }),
  ]);
  if (!donor) notFound();
  return <DonorDetail donor={donor as Donor} donations={(donations ?? []) as Donation[]} />;
}
