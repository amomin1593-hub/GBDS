import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getHomepageHero } from "@/lib/homepage";
import { HeroEditor } from "./HeroEditor";

export default async function HomepageSettings() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) notFound();
  const { data: admin } = await supabase.rpc("is_admin");
  if (admin !== true) notFound();

  return <HeroEditor hero={await getHomepageHero()} />;
}
