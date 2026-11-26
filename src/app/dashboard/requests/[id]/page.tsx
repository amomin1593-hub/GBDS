import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLookups } from "@/lib/lookups.server";
import type { BloodRequest, Donation, Donor } from "@/lib/types";
import { RequestDetail } from "./RequestDetail";

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const requestId = Number(id);
  if (!Number.isInteger(requestId)) notFound();
  const supabase = await createClient();

  const [{ data: request }, { data: donations }, { data: matches }, lookups] = await Promise.all([
    supabase.from("request_overview").select("*").eq("request_id", requestId).maybeSingle(),
    supabase.from("donation_history")
      .select("*, donor:donor_register(full_name, blood_group, contact_number), recorder:executive_directory!donation_history_recorded_by_fkey(full_name)")
      .eq("request_id", requestId).order("created_at"),
    supabase.rpc("find_matching_donors", { p_request_id: requestId }),
    getLookups(supabase, ["members", "donors"]),
  ]);
  if (!request) notFound();

  return (
    <RequestDetail
      request={request as BloodRequest}
      donations={(donations ?? []) as Donation[]}
      matches={(matches ?? []) as Donor[]}
      lookups={lookups}
    />
  );
}
