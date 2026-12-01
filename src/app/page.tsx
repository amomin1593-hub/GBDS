import Link from "next/link";
import { ArrowRight, CalendarDays, Check, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import Image from "next/image";
import { DonorBoard } from "@/components/site/DonorBoard";
import { CampGallery } from "@/components/site/CampGallery";
import { DonateBand } from "@/components/site/DonateBand";
import campusPhoto from "@/assets/camp/gift-campus.webp";
import { TrackForm } from "@/components/site/TrackForm";
import { getPublicStats } from "@/lib/supabase/public";
import { getHomepageHero, getHomepageText, getTeamCards } from "@/lib/homepage";
import { TeamSection } from "@/components/site/TeamSection";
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
  const [stats, hero, text, team] = await Promise.all([getPublicStats(), getHomepageHero(), getHomepageText(), getTeamCards()]);
  const helpline = process.env.NEXT_PUBLIC_HELPLINE;
  const ready = stats ? stats.groups.reduce((n, g) => n + g.ready, 0) : null;

  return (
    <>
      <SiteHeader />
      <main>
        <section aria-labelledby="home-title" className="relative isolate flex min-h-[78svh] items-center overflow-hidden bg-ink sm:min-h-[640px] lg:min-h-[86vh]">
          {hero.custom ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={hero.src} alt={hero.alt} fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          ) : (
            <Image src={campusPhoto} alt="GIFT University main campus and gardens in Gujranwala" priority placeholder="blur"
              fill sizes="100vw" className="-z-20 object-cover" />
          )}
          {/* Darkens the photo so white text stays readable on any picture. */}
          <div className="absolute inset-0 -z-10 bg-[#0d0f14]/60" aria-hidden="true" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0d0f14]/85 via-transparent to-[#0d0f14]/30" aria-hidden="true" />

          <div className="mx-auto w-full max-w-4xl px-5 py-20 text-center text-white sm:py-24">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.18em] text-white/75 sm:text-[13px]">GIFT Blood Donors Society · GIFT University, Gujranwala</p>
            <h1 id="home-title" className="type-display mx-auto max-w-[18ch] text-[clamp(2.4rem,7vw,5rem)] leading-[1.04] tracking-[-0.035em] [text-wrap:balance]">
              <Headline title={text.hero_title} highlight={text.hero_highlight} />
            </h1>
            <p className="mx-auto mt-6 max-w-[38rem] text-[16.5px] leading-relaxed text-white/88 sm:text-[18px]">{text.hero_subtitle}</p>
            <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Link href="/request" className="btn btn-primary btn-lg">Request blood <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              <Link href="/donate" className="btn btn-lg border-white/50 bg-white/10 text-white backdrop-blur hover:border-white hover:bg-white/20">
                Register as a donor
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm">
              {ready !== null && (
                <span className="flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 font-semibold backdrop-blur">
                  <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4ade80] opacity-70 motion-reduce:hidden" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#4ade80]" />
                  </span>
                  <span className="tabular">{ready}</span> donors ready right now
                </span>
              )}
              <Link href="/track" className="py-1.5 font-semibold text-white underline underline-offset-4 hover:text-white/80">Track an existing request</Link>
            </div>
            {helpline && (
              <p className="mt-4 text-sm text-white/75">
                Emergency? Call{" "}
                <a className="font-semibold text-white underline underline-offset-2" href={`tel:${helpline.replace(/\s/g, "")}`}>{helpline}</a>
              </p>
            )}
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

        <TeamSection heading={text.team_heading} intro={text.team_intro} cards={team} />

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

/** Headline with the chosen words set on a red block, as on many campaign sites. */
function Headline({ title, highlight }: { title: string; highlight: string | null }) {
  const i = highlight ? title.indexOf(highlight) : -1;
  if (!highlight || i === -1) return <>{title}</>;
  return (
    <>
      {title.slice(0, i)}
      <span className="box-decoration-clone rounded-md bg-blood px-2 text-white">{highlight}</span>
      {title.slice(i + highlight.length)}
    </>
  );
}
