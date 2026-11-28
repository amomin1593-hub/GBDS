import type { Metadata } from "next";
import Image from "next/image";
import { Users } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { getPublicStats } from "@/lib/supabase/public";
import campHim from "@/assets/camp/camp-donor-him.webp";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = { title: "Become a donor" };
export const revalidate = 60;

export default async function DonatePage() {
  const stats = await getPublicStats();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-6xl gap-8 px-5 pt-10 sm:pt-12 lg:grid-cols-[5fr_7fr] lg:gap-14 lg:pt-16">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <h1 className="type-display text-[38px] sm:text-[48px]">Join the GBDS donor list</h1>
          <p className="mt-4 text-[16.5px] leading-relaxed text-ink-soft">
            Registering doesn&apos;t commit you to anything. When a patient needs your blood group, a coordinator
            asks if you can donate, and you decide.
          </p>

          <figure className="relative mt-7 overflow-hidden rounded-2xl border border-line bg-wash shadow-[0_14px_40px_-18px_rgba(100,16,32,0.45)] sm:border-0">
            <Image src={campHim} alt="A GIFT University student giving a thumbs-up while donating blood at a GBDS camp"
              placeholder="blur" priority sizes="(min-width: 1024px) 440px, 100vw"
              className="aspect-[16/10] w-full object-cover object-[30%_center]" />
            {stats && stats.donors > 0 && (
              <figcaption className="flex items-center gap-2.5 bg-white px-3.5 py-3 text-sm sm:absolute sm:bottom-3 sm:left-3 sm:rounded-xl sm:bg-white/95 sm:py-2.5 sm:shadow-sm sm:backdrop-blur">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blood-wash text-blood">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="leading-tight">
                  <strong className="tabular text-ink">{stats.donors.toLocaleString()}</strong>{" "}
                  <span className="text-ink-soft">students and faculty are already on the list</span>
                </span>
              </figcaption>
            )}
          </figure>

          <dl className="mt-7 grid gap-5 text-sm sm:grid-cols-3 lg:grid-cols-1">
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
