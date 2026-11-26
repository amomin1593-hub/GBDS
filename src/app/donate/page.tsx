import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = { title: "Become a donor" };

export default function DonatePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-6xl gap-10 px-5 pt-12 lg:grid-cols-[4fr_7fr] lg:gap-16 lg:pt-16">
        <div>
          <h1 className="type-display text-[40px] sm:text-[48px]">Join the GBDS donor list</h1>
          <p className="mt-4 text-[16.5px] leading-relaxed text-ink-soft">
            Registering doesn&apos;t commit you to anything. When a patient needs your blood group, a coordinator
            asks if you can donate, and you decide.
          </p>
          <dl className="mt-8 space-y-5 border-t border-line pt-6 text-sm">
            <div>
              <dt className="font-semibold">Takes one minute</dt>
              <dd className="mt-1 text-muted">Name, blood group and a number to reach you.</dd>
            </div>
            <div>
              <dt className="font-semibold">Your number stays private</dt>
              <dd className="mt-1 text-muted">Only signed-in executive members can see donor contact details.</dd>
            </div>
            <div>
              <dt className="font-semibold">Don&apos;t know your blood group?</dt>
              <dd className="mt-1 text-muted">Visit a GBDS screening camp, or ask the team to arrange a test.</dd>
            </div>
          </dl>
        </div>
        <RegisterForm />
      </main>
      <SiteFooter />
    </>
  );
}
