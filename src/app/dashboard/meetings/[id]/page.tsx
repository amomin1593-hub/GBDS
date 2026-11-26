import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLookups } from "@/lib/lookups.server";
import { MEETING_SELECT } from "@/lib/queries";
import type { Meeting } from "@/lib/types";
import { MeetingDetail, type ActionPoint, type Attendee } from "./MeetingDetail";

export default async function MeetingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meetingId = Number(id);
  if (!Number.isInteger(meetingId)) notFound();
  const supabase = await createClient();
  const [{ data: meeting }, { data: attendees }, { data: actions }, lookups] = await Promise.all([
    supabase.from("meeting_minutes").select(MEETING_SELECT).eq("meeting_id", meetingId).maybeSingle(),
    supabase.from("meeting_attendees").select("*, member:executive_directory(full_name, designation)").eq("meeting_id", meetingId).order("created_at"),
    supabase.from("meeting_action_points").select("*, assignee:executive_directory(full_name)").eq("meeting_id", meetingId).order("created_at"),
    getLookups(supabase, ["members"]),
  ]);
  if (!meeting) notFound();
  return <MeetingDetail meeting={meeting as Meeting} attendees={(attendees ?? []) as Attendee[]} actions={(actions ?? []) as ActionPoint[]} lookups={lookups} />;
}
