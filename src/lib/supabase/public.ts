import "server-only";
import { createClient } from "@supabase/supabase-js";
import { isConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";
import type { BloodGroup } from "@/lib/constants";

/** Cookie-free client for public pages, so they can be cached. */
export function publicClient() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
}

export type PublicStats = {
  groups: { group: BloodGroup; registered: number; ready: number }[];
  donors: number;
  units_donated: number;
  requests_completed: number;
  events: {
    event_name: string;
    event_objective: string | null;
    event_date: string;
    start_time: string | null;
    end_time: string | null;
    venue: string | null;
  }[];
};

export async function getPublicStats(): Promise<PublicStats | null> {
  if (!isConfigured) return null;
  const { data, error } = await publicClient().rpc("public_stats");
  if (error) {
    console.error("public_stats failed", error);
    return null;
  }
  return data as PublicStats;
}
