"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/site/Logo";
import { Field, FormError } from "@/components/ui/Field";

export default function NewPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message);
    router.replace("/dashboard");
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-wash px-5">
      <Logo />
      <form onSubmit={onSubmit} className="panel w-full max-w-md space-y-4 p-8">
        <h1 className="text-2xl font-semibold">Choose a new password</h1>
        <Field label="New password" htmlFor="password" hint="At least 8 characters.">
          <input id="password" type="password" minLength={8} required autoComplete="new-password"
            value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
        </Field>
        <FormError message={error} />
        <button className="btn btn-dark w-full" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
      </form>
    </main>
  );
}
