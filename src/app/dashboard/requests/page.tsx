import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getLookups } from "@/lib/lookups.server";
import type { BloodRequest } from "@/lib/types";
import { RequestsView } from "./RequestsView";

export const metadata: Metadata = { title: "Blood requests" };

export default async function RequestsPage() {
  const supabase = await createClient();
  const [{ data }, lookups, { data: me }] = await Promise.all([
    supabase.from("request_overview").select("*").order("required_date", { ascending: true }).limit(3000),
    getLookups(supabase, ["members"]),
    supabase.rpc("current_member_id"),
  ]);
  return <RequestsView rows={(data ?? []) as BloodRequest[]} lookups={lookups} me={me as number | null} />;
}
