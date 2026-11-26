import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Donor } from "@/lib/types";
import { DonorsView } from "./DonorsView";

export const metadata: Metadata = { title: "Donors" };

export default async function DonorsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("donor_overview").select("*").order("full_name").limit(10000);
  return <DonorsView rows={(data ?? []) as Donor[]} />;
}
