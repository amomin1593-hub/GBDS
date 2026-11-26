import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getLookups } from "@/lib/lookups.server";
import type { Task } from "@/lib/types";
import { TASK_SELECT } from "@/lib/queries";
import { TasksView } from "./TasksView";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage() {
  const supabase = await createClient();
  const [{ data }, lookups] = await Promise.all([
    supabase.from("task_tracker").select(TASK_SELECT).order("deadline", { ascending: true, nullsFirst: false }).limit(5000),
    getLookups(supabase, ["members", "events"]),
  ]);
  return <TasksView rows={(data ?? []) as Task[]} lookups={lookups} />;
}
