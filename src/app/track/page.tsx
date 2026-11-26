import type { Metadata } from "next";
import { CircleCheck, CircleDashed, CircleX } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { TrackForm } from "@/components/site/TrackForm";
import { publicClient } from "@/lib/supabase/public";
import { isConfigured } from "@/lib/supabase/env";
import { bg } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Track a request" };
export const dynamic = "force-dynamic";

type Tracked = {
  public_ref: string; blood_group: string; units_required: number; units_completed: number;
  required_date: string; verification_status: string; request_status: string; updated_at: string;
};

const closedCopy: Record<string, string> = {
  Completed: "Every unit has been arranged. We hope the patient recovers well.",
  Unfulfilled: "The team couldn't arrange all the units in time. Call the GBDS helpline if blood is still needed.",
  Cancelled: "This request was cancelled. If that's a mistake, send a new request or call the team.",
};

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref = "" } = await searchParams;
  let result: Tracked | null = null;
  let searched = false;
  if (ref && isConfigured) {
    searched = true;
    const { data } = await publicClient().rpc("track_request", { p_ref: ref });
    result = (data as Tracked[] | null)?.[0] ?? null;
  }

  const steps = result
    ? [
        { label: "Request received", state: "done" as const },
        {
          label: result.verification_status === "Rejected" ? "Couldn't be verified" : "Verified by a coordinator",
          state: result.verification_status === "Verified" ? ("done" as const)
            : result.verification_status === "Rejected" ? ("failed" as const) : ("waiting" as const),
        },
        {
          label: `Donors arranged: ${result.units_completed} of ${result.units_required} units`,
          state: result.units_completed >= result.units_required ? ("done" as const)
            : result.request_status === "In Progress" ? ("active" as const) : ("waiting" as const),
        },
      ]
    : [];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 pt-12 lg:pt-16">
        <h1 className="type-display text-[40px]">Track a request</h1>
        <p className="mt-3 text-ink-soft">Enter the 8-character code you received when you sent the request.</p>
        <TrackForm className="mt-6" defaultValue={ref} />

        {searched && !result && (
          <p role="alert" className="mt-8 rounded-md border border-line bg-white p-5 text-sm">
            No request matches <span className="font-semibold tabular">{ref.toUpperCase()}</span>. Check the code for
            typos, or call the GBDS helpline.
          </p>
        )}

        {result && (
          <section className="panel mt-8 overflow-hidden" aria-label="Request status">
            <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-5">
              <div>
                <p className="text-sm text-muted">Request {result.public_ref}</p>
                <p className="mt-1 text-lg font-semibold">
                  {result.units_required} {result.units_required === 1 ? "unit" : "units"} needed by {formatDate(result.required_date)}
                </p>
              </div>
              <span className="type-label text-[44px] text-blood">{bg(result.blood_group)}</span>
            </div>
            {closedCopy[result.request_status] ? (
              <p className="px-6 py-5">
                <span className="font-semibold">{result.request_status}.</span> {closedCopy[result.request_status]}
              </p>
            ) : (
              <ol className="space-y-4 px-6 py-6">
                {steps.map((s) => (
                  <li key={s.label} className="flex items-center gap-3">
                    {s.state === "done" && <CircleCheck className="h-5 w-5 text-ok" aria-hidden="true" />}
                    {s.state === "active" && <CircleDashed className="h-5 w-5 text-blood" aria-hidden="true" />}
                    {s.state === "waiting" && <CircleDashed className="h-5 w-5 text-line" aria-hidden="true" />}
                    {s.state === "failed" && <CircleX className="h-5 w-5 text-blood" aria-hidden="true" />}
                    <span className={s.state === "waiting" ? "text-muted" : ""}>{s.label}</span>
                  </li>
                ))}
              </ol>
            )}
            <p className="border-t border-line bg-paper px-6 py-3 text-xs text-muted">
              Last updated {formatDate(result.updated_at)}
            </p>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
