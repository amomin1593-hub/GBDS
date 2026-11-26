"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/** Runs a server action, refreshes the page, and keeps any error message. */
export function useQuick() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error ?? "That didn't work. Try again.");
      else router.refresh();
    });
  }
  return { run, pending, error, clear: () => setError(null) };
}
