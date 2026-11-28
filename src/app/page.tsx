import Link from "next/link";
import { ArrowRight, CalendarDays, Check, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import Image from "next/image";
import { DonorBoard } from "@/components/site/DonorBoard";
import { CampGallery } from "@/components/site/CampGallery";
import { DonateBand } from "@/components/site/DonateBand";
import campHim from "@/assets/camp/camp-donor-him.webp";
import { TrackForm } from "@/components/site/TrackForm";
import { getPublicStats } from "@/lib/supabase/public";
import { getHomepageHero } from "@/lib/homepage";
import { formatDate, formatTime } from "@/lib/format";

export const revalidate = 60;

const steps = [
  { title: "You send the request", body: "Patient's blood group, hospital, units needed and when. It takes about two minutes." },
  { title: "We verify it", body: "A coordinator calls the attendant and confirms the details with the hospital." },
  { title: "We call matching donors", body: "Compatible, eligible donors from the register are contacted, nearest need first." },
  { title: "Donors reach the hospital", body: "Each donation is recorded against your request until every unit is arranged." },
];

const eligibility = [
  "Aged 18 to 60 and weighing at least 50 kg",
  "Feeling well on the day, with no fever, cold or infection",
  "At least 90 days since your last whole-blood donation",
  "Not on antibiotics, and no tattoo or piercing in the past 6 months",
];

export default async function HomePage() {
  const [stats, hero] = await Promise.all([getPublicStats(), getHomepageHero()]);
  const helpline = process.env.NEXT_PUBLIC_HELPLINE;
  const ready = stats ? stats.groups.reduce((n, g) => n + g.ready, 0) : null;

  return (
    <>
      <SiteHeader />
      <main>
        <section aria-labelledby="home-title" className="home-hero overflow-hidden border-b border-[#eddbdd]">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:gap-10 sm:py-14 lg:grid-cols-[1.03fr_1fr] lg:items-center lg:py-19">
            <div>
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-blood-deep">GIFT University · Gujranwala</p>
              <h1 id="home-title" className="type-display max-w-[13ch] text-[clamp(2.7rem,6.1vw,4.75rem)] tracking-[-0.045em]">
                When someone needs blood, <span className="text-blood">GIFT gives.</span>
              </h1>
              <p className="mt-5 max-w-[31rem] text-[17px] leading-relaxed text-ink-soft">
                Request blood for a patient, register as a donor, or track a request with the GIFT Blood Donors Society.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/request" className="btn btn-primary btn-lg">Request blood <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                <Link href="/donate" className="btn btn-outline btn-lg">Register as a donor</Link>
              </div>
              <Link href="/track" className="mt-4 inline-block py-1.5 text-sm font-semibold text-blood-deep underline underline-offset-4">Track an existing request</Link>
            {helpline && (
              <p className="mt-5 text-sm text-muted">
                In an emergency, also call{" "}
                <a className="font-semibold text-ink underline underline-offset-2" href={`tel:${helpline.replace(/\s/g, "")}`}>
                  {helpline}
                </a>
                .
              </p>
            )}
            </div>
            <figure className="relative overflow-hidden rounded-[24px] bg-[#ead7d7] shadow-[0_16px_55px_#64102024]">
              {hero.custom ? (
                <img src={hero.src} alt={hero.alt} fetchPriority="high"
                  className="aspect-[1.65] w-full object-cover sm:aspect-[1.9] lg:aspect-[1.35]" />
              ) : (
                <Image src={campHim} alt="A GIFT University student donating blood at a GBDS camp" priority placeholder="blur"
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className="aspect-[1.65] w-full object-cover object-[30%_center] sm:aspect-[1.9] lg:aspect-[1.35]" />
              )}
              {ready !== null && (
                <figcaption className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm sm:text-[13px]">
                  <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60 motion-reduce:hidden" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-ok" />
                  </span>
                  <span className="tabular">{ready}</span> donors ready right now
                </figcaption>
              )}
            </figure>
          </div>
        </section>
        <section aria-labelledby="donor-network" className="mx-auto grid max-w-6xl gap-8 px-5 py-14 lg:grid-cols-[1fr_1.3fr] lg:items-center lg:gap-14">
          <div>
            <h2 id="donor-network" className="type-display text-4xl">The GIFT donor network</h2>
            <p className="mt-4 max-w-md leading-relaxed text-muted">
              Our team verifies requests with the hospital and contacts compatible donors from the register.
            </p>
            {stats && (
              <dl className="mt-7 grid grid-cols-3 gap-2 border-t border-line pt-5 sm:gap-4">
                {[
                  ["Registered donors", stats.donors],
                  ["Units donated", stats.units_donated],
                  ["Requests fulfilled", stats.requests_completed],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs font-medium text-muted">{label}</dt>
                    <dd className="tabular mt-1 text-2xl font-bold text-blood-deep">{value.toLocaleString()}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <DonorBoard stats={stats} />
        </section>

        <CampGallery stats={stats} />

        <section className="border-y border-line bg-paper">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className="type-display text-[30px]">What happens after you request blood</h2>
            <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s, i) => (
                <li key={s.title} className="rounded-2xl border border-line bg-white p-5">
                  <span className="tabular text-sm font-semibold text-blood">Step {i + 1}</span>
                  <h3 className="mt-1 text-[17px] font-semibold">{s.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl items-start gap-10 px-5 py-16 lg:grid-cols-2">
          <div>
            <h2 className="type-display text-[30px]">Can you donate?</h2>
            <p className="mt-3 max-w-md text-muted">
              Most healthy students can. The blood bank does a short screening before every donation.
            </p>
            <ul className="mt-6 space-y-3">
              {eligibility.map((e) => (
                <li key={e} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-ok" aria-hidden="true" />
                  <span>{e}</span>
                </li>
              ))}
            </ul>
            <Link href="/donate" className="btn btn-dark mt-8">Join the donor list</Link>
          </div>
          <div className="panel p-6 sm:p-8">
            <h2 className="text-xl font-semibold">Already sent a request?</h2>
            <p className="mt-2 text-sm text-muted">
              Enter the reference code you received to see where your request stands.
            </p>
            <TrackForm className="mt-5" />
          </div>
        </section>

        {stats && stats.events.length > 0 && (
          <section className="mx-auto max-w-6xl px-5">
            <h2 className="type-display text-[30px]">Upcoming blood drives</h2>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {stats.events.map((e) => (
                <li key={`${e.event_name}-${e.event_date}`} className="grid gap-2 py-5 sm:grid-cols-[12rem_1fr]">
                  <p className="flex items-center gap-2 font-semibold">
                    <CalendarDays className="h-4 w-4 text-blood" aria-hidden="true" />
                    {formatDate(e.event_date)}
                  </p>
                  <div>
                    <p className="text-[17px] font-semibold">{e.event_name}</p>
                    {e.event_objective && <p className="mt-1 text-sm text-muted">{e.event_objective}</p>}
                    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
                      {e.venue && (
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-muted" aria-hidden="true" />
                          {e.venue}
                        </span>
                      )}
                      {e.start_time && (
                        <span>
                          {formatTime(e.start_time)}
                          {e.end_time ? ` to ${formatTime(e.end_time)}` : ""}
                        </span>
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="mt-16"><DonateBand stats={stats} /></div>
      </main>
      <SiteFooter flush />
    </>
  );
}
