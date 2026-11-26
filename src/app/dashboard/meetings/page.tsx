import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getLookups } from "@/lib/lookups.server";
import { MEETING_SELECT } from "@/lib/queries";
import type { Meeting } from "@/lib/types";
import { MeetingsView, type MeetingRow } from "./MeetingsView";

export const metadata: Metadata = { title: "Meetings" };

export default async function MeetingsPage() {
  const supabase = await createClient();
  const [{ data }, lookups] = await Promise.all([
    supabase.from("meeting_minutes")
      .select(`${MEETING_SELECT}, attendees:meeting_attendees(attendance_status), actions:meeting_action_points(action_status)`)
      .order("meeting_date", { ascending: false }).limit(2000),
    getLookups(supabase, ["members"]),
  ]);
  return <MeetingsView rows={(data ?? []) as (Meeting & MeetingRow)[]} lookups={lookups} />;
}
