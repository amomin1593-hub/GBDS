"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function reviewAccess(_state: string, form: FormData): Promise<string> {
  const accountId = form.get("accountId");
  const email = form.get("email");
  const decision = form.get("decision");
  if (typeof accountId !== "string" || typeof email !== "string" ||
    !["approved", "declined", "revoked"].includes(String(decision))) {
    return "The access decision was invalid.";
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "Sign in as a portal owner to review requests.";
  const { data, error } = await supabase.rpc("decide_portal_access", {
    p_account_id: accountId, p_email: email, p_decision: decision,
  });
  if (error) return "Access could not be changed. Check that you’re signed in as a portal owner.";
  revalidatePath("/dashboard/access-requests");
  return data === true ? "Access updated." : "This request has already changed. Review its current status.";
}
