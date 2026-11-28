import Image from "next/image";
import { Clock, HeartPulse, RefreshCw } from "lucide-react";
import campWide from "@/assets/camp/camp-wide.webp";
import campCampus from "@/assets/camp/camp-campus.webp";
import type { PublicStats } from "@/lib/supabase/public";

/** Photo section with live register numbers and plain donation facts. */
export function CampGallery({ stats }: { stats: PublicStats | null }) {
  const facts = [
    { icon: Clock, value: "10 min", label: "for the donation itself, about an hour with screening and rest" },
    { icon: HeartPulse, value: "Up to 3", label: "patients can be helped by one donation once it's separated" },
    { icon: RefreshCw, value: "90 days", label: "between whole-blood donations, so your body fully recovers" },
  ];
  return (
    <section aria-labelledby="camp-title" className="bg-white py-14 sm:py-18">
      <div className="mx-auto max-w-6xl px-5">
        <div className="max-w-2xl">
          <h2 id="camp-title" className="type-display text-[30px] sm:text-4xl">Inside a GBDS blood camp</h2>
          <p className="mt-3 leading-relaxed text-muted">
            Camps run on campus with a partner blood bank. Students register at the desk, get a quick health check,
            donate, and are back in class within the hour.
          </p>
        </div>

        <div className="mt-8 grid gap-3 sm:gap-4 lg:grid-cols-[1.55fr_1fr]">
          <figure className="relative overflow-hidden rounded-2xl bg-wash">
            <Image src={campWide} alt="Students registering and donating blood under the GBDS tents at a GIFT University camp"
              placeholder="blur" sizes="(min-width: 1024px) 680px, 100vw" className="aspect-[16/10] h-full w-full object-cover sm:aspect-[16/9] lg:aspect-auto" />
            {stats && (
              <figcaption className="absolute inset-x-3 bottom-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-white/30 text-center shadow-lg backdrop-blur sm:inset-x-4 sm:bottom-4">
                {[
                  [stats.donors, "donors registered"],
                  [stats.units_donated, "units donated"],
                  [stats.requests_completed, "requests fulfilled"],
                ].map(([n, l]) => (
                  <span key={String(l)} className="bg-white/92 px-2 py-2.5 sm:py-3">
                    <span className="tabular block text-xl font-bold text-blood-deep sm:text-2xl">{Number(n).toLocaleString()}</span>
                    <span className="block text-[11px] leading-tight text-ink-soft sm:text-xs">{l}</span>
                  </span>
                ))}
              </figcaption>
            )}
          </figure>

          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-1">
            <figure className="overflow-hidden rounded-2xl bg-wash">
              <Image src={campCampus} alt="The GBDS registration desk and donation tent on the GIFT University lawn"
                placeholder="blur" sizes="(min-width: 1024px) 430px, (min-width: 640px) 50vw, 100vw" className="aspect-[16/9] w-full object-cover" />
            </figure>
            <ul className="grid content-start gap-3 rounded-2xl bg-paper p-4 sm:p-5">
              {facts.map(({ icon: Icon, value, label }) => (
                <li key={value} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blood-wash text-blood">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="text-[14.5px] leading-snug text-ink-soft">
                    <strong className="block text-[17px] text-ink">{value}</strong>{label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
