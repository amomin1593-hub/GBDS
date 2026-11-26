import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/site/Logo";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./LoginForm";
import { portalReturnPath } from "@/lib/auth-return";

export const metadata: Metadata = { title: "Team sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  if (isConfigured) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) redirect(portalReturnPath(next));
  }
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-wash px-5 py-12">
      <Logo />
      {error && (
        <p role="alert" className="max-w-md rounded-md bg-blood-wash px-4 py-3 text-sm text-blood-deep">
          That link has expired or was already used. Sign in, or request a new link.
        </p>
      )}
      {isConfigured ? (
        <LoginForm next={portalReturnPath(next)} />
      ) : (
        <p className="panel max-w-md p-6 text-sm">Sign-in is unavailable until the Supabase keys are added to the environment.</p>
      )}
      <p className="max-w-md text-center text-xs text-muted">
        This portal is for the GBDS executive team. Donors and attendants don&apos;t need an account.
      </p>
    </main>
  );
}
