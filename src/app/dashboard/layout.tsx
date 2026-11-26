import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/env";
import { PortalProvider, type Profile } from "@/components/portal/PortalContext";
import { Sidebar } from "@/components/portal/Sidebar";
import { Logo } from "@/components/site/Logo";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!isConfigured) redirect("/login");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  const { data: rows, error: profileError } = await supabase.rpc("approved_portal_profile");
  const profile = (rows as (Profile & { member_status: string })[] | null)?.[0];

  if (!profile || profile.member_status !== "Active") {
    const { data: status, error: requestError } = profileError || profile
      ? { data: null, error: profileError }
      : await supabase.rpc("request_portal_access");
    const unavailable = Boolean(requestError) || status == null;
    const title = profile ? "Your access is inactive"
      : unavailable ? "Portal access is unavailable"
      : status === "pending" ? "Access request sent"
      : status === "declined" ? "Access request declined"
      : status === "revoked" ? "Portal access revoked"
      : status === "unverified" ? "Verify your email" : "Refresh to open the portal";
    const description = profile ? "Ask a portal owner to reactivate your executive directory record."
      : unavailable ? "Ask the portal owner to check the database setup."
      : status === "pending" ? "Your request is in the portal owner’s dashboard. Refresh this page after they approve it."
      : status === "unverified" ? "Open the confirmation link in your inbox, then sign in again."
      : status === "approved" ? "Your access has been approved."
      : "Contact a portal owner if you need access.";
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-wash px-5">
        <Logo />
        <div className="panel max-w-md p-8">
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="mt-2 break-all text-sm font-medium">{user.email}</p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">{description}</p>
          <form action="/auth/signout" method="post" className="mt-6">
            <button className="btn btn-outline">Sign out</button>
          </form>
        </div>
      </main>
    );
  }

  const { count } = await supabase.from("blood_requests").select("request_id", { count: "exact", head: true })
    .in("request_status", ["Pending", "In Progress"]);

  return (
    <PortalProvider profile={profile}>
      <div className="min-h-dvh bg-wash lg:flex">
        <Sidebar openRequests={count ?? 0} />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-[1200px]">{children}</div>
        </main>
      </div>
    </PortalProvider>
  );
}
