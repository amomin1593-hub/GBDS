import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Member } from "@/lib/types";
import { TeamView } from "./TeamView";

export const metadata: Metadata = { title: "Executive team" };

export default async function TeamPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("executive_directory").select("*").order("member_status").order("full_name");
  return <TeamView rows={(data ?? []) as Member[]} />;
}
