"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Field, FormError } from "@/components/ui/Field";

type Mode = "signin" | "signup" | "reset";

const titles: Record<Mode, string> = {
  signin: "Sign in to the GBDS portal",
  signup: "Create your team account",
  reset: "Reset your password",
};

export function LoginForm({ next = "/dashboard" }: { next?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setNotice(null);
    const supabase = createClient();
    const callback = `${window.location.origin}/auth/callback`;
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace(next);
        router.refresh();
        return;
      }
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password, options: { emailRedirectTo: `${callback}?next=/dashboard` },
        });
        if (error) throw error;
        setNotice(`We sent a confirmation link to ${email}. Open it to finish setting up your account.`);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${callback}?next=/account/password`,
        });
        if (error) throw error;
        setNotice(`If ${email} has an account, a reset link is on its way.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(
        msg.includes("Invalid login credentials") ? "That email and password don't match. Check both, or reset your password."
          : msg.includes("Email not confirmed") ? "Confirm your email first: open the link we sent when you created the account."
          : msg,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel w-full max-w-md p-7 sm:p-8">
      <h1 className="text-2xl font-semibold">{titles[mode]}</h1>
      {mode === "signup" && (
        <p className="mt-2 text-sm text-muted">
          Verify your email and sign in to send an access request to the portal owners.
        </p>
      )}
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Field label="Email" htmlFor="email">
          <input id="email" type="email" required autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} className="input" />
        </Field>
        {mode !== "reset" && (
          <Field label="Password" htmlFor="password" hint={mode === "signup" ? "At least 8 characters." : undefined}>
            <input id="password" type="password" required minLength={mode === "signup" ? 8 : 1}
              autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password}
              onChange={(e) => setPassword(e.target.value)} className="input" />
          </Field>
        )}
        <FormError message={error} />
        {notice && <p role="status" className="rounded-md bg-ok-wash px-3.5 py-2.5 text-sm text-ok">{notice}</p>}
        <button type="submit" disabled={busy} className="btn btn-dark w-full">
          {busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
        </button>
      </form>
      <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-line pt-4 text-sm">
        {mode !== "signin" ? (
          <button className="text-ink-soft underline-offset-2 hover:underline" onClick={() => setMode("signin")}>Back to sign in</button>
        ) : (
          <>
            <button className="text-ink-soft underline-offset-2 hover:underline" onClick={() => setMode("signup")}>First time? Create an account</button>
            <button className="text-ink-soft underline-offset-2 hover:underline" onClick={() => setMode("reset")}>Forgot password</button>
          </>
        )}
      </div>
    </div>
  );
}
