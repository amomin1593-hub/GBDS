import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { RequestForm } from "./RequestForm";

export const metadata: Metadata = { title: "Request blood" };

export default function RequestPage() {
  const helpline = process.env.NEXT_PUBLIC_HELPLINE;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-6xl gap-10 px-5 pt-12 lg:grid-cols-[4fr_7fr] lg:gap-16 lg:pt-16">
        <div>
          <h1 className="type-display text-[40px] sm:text-[48px]">Request blood for a patient</h1>
          <p className="mt-4 text-[16.5px] leading-relaxed text-ink-soft">
            Tell us what the hospital needs. A coordinator will call you to verify the request before donors are
            contacted.
          </p>
          {helpline && (
            <div className="mt-8 rounded-md border-l-4 border-blood bg-blood-wash px-4 py-3.5">
              <p className="text-sm font-semibold text-blood-deep">Critical case?</p>
              <p className="mt-1 text-sm text-blood-deep/85">
                Send the form, then call{" "}
                <a className="font-semibold underline" href={`tel:${helpline.replace(/\s/g, "")}`}>{helpline}</a> so we
                can start right away.
              </p>
            </div>
          )}
          <p className="mt-8 border-t border-line pt-6 text-sm leading-relaxed text-muted">
            GBDS arranges voluntary donors. It doesn&apos;t sell blood, and no donor should ask for payment. Report any
            such request to the team.
          </p>
        </div>
        <RequestForm helpline={helpline} />
      </main>
      <SiteFooter />
    </>
  );
}
