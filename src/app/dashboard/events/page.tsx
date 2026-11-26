import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getLookups } from "@/lib/lookups.server";
import { EVENT_SELECT } from "@/lib/queries";
import type { EventRecord } from "@/lib/types";
import { EventsView } from "./EventsView";

export const metadata: Metadata = { title: "Events" };

export default async function EventsPage() {
  const supabase = await createClient();
  const [{ data }, lookups] = await Promise.all([
    supabase.from("event_records").select(EVENT_SELECT).order("event_date", { ascending: false }).limit(2000),
    getLookups(supabase, ["members"]),
  ]);
  return <EventsView rows={(data ?? []) as EventRecord[]} lookups={lookups} />;
}
