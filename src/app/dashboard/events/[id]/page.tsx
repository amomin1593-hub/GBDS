import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLookups } from "@/lib/lookups.server";
import { DONATION_SELECT, EVENT_SELECT, TASK_SELECT } from "@/lib/queries";
import type { Donation, EventRecord, Task } from "@/lib/types";
import { EventDetail, type Participant } from "./EventDetail";

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId)) notFound();
  const supabase = await createClient();
  const [{ data: event }, { data: participants }, { data: tasks }, { data: donations }, lookups] = await Promise.all([
    supabase.from("event_records").select(EVENT_SELECT).eq("event_id", eventId).maybeSingle(),
    supabase.from("event_participants").select("*, member:executive_directory(full_name, designation, contact_number)").eq("event_id", eventId).order("created_at"),
    supabase.from("task_tracker").select(TASK_SELECT).eq("event_id", eventId),
    supabase.from("donation_history").select(DONATION_SELECT).eq("event_id", eventId).order("donation_date"),
    getLookups(supabase, ["members", "events", "donors"]),
  ]);
  if (!event) notFound();
  return (
    <EventDetail event={event as EventRecord} participants={(participants ?? []) as Participant[]}
      tasks={(tasks ?? []) as Task[]} donations={(donations ?? []) as Donation[]} lookups={lookups} />
  );
}
