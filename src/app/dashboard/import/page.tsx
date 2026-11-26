import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ImportView } from "./ImportView";

export const metadata: Metadata = { title: "Import donors" };

export default async function ImportPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("donor_register").select("contact_number, roll_number").limit(20000);
  return (
    <ImportView
      existingPhones={(data ?? []).map((d) => d.contact_number)}
      existingRolls={(data ?? []).map((d) => d.roll_number).filter(Boolean) as string[]}
    />
  );
}
