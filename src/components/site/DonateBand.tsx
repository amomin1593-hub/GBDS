import Image from "next/image";
import Link from "next/link";
import campHer from "@/assets/camp/camp-donor-her.webp";
import { BLOOD_GROUPS, bg } from "@/lib/constants";
import type { PublicStats } from "@/lib/supabase/public";

/** Closing call to action, naming the blood groups that are short right now. */
export function DonateBand({ stats }: { stats: PublicStats | null }) {
  const short = stats ? stats.groups.filter((g) => g.ready < 5).map((g) => g.group) : [];
  const ordered = BLOOD_GROUPS.filter((g) => short.includes(g));
  return (
    <section aria-labelledby="donate-band" className="relative isolate overflow-hidden bg-ink">
      <Image src={campHer} alt="" placeholder="blur" fill sizes="100vw" className="-z-20 object-cover object-[30%_center]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1a0609]/95 via-[#3b0a10]/80 to-[#3b0a10]/20 sm:bg-gradient-to-l sm:from-[#1a0609]/95 sm:via-[#3b0a10]/75 sm:to-transparent" aria-hidden="true" />
      <div className="mx-auto flex min-h-[520px] max-w-6xl items-end px-5 py-12 sm:min-h-0 sm:items-center sm:justify-end sm:py-20">
        <div className="max-w-lg text-white">
          <h2 id="donate-band" className="type-display text-[32px] sm:text-[44px]">Ten minutes of your day can be someone&apos;s tomorrow.</h2>
          {ordered.length > 0 ? (
            <p className="mt-4 text-[16px] leading-relaxed text-white/85">
              We&apos;re short of ready donors for{" "}
              {ordered.map((g, i) => (
                <span key={g}>
                  <strong className="text-white">{bg(g)}</strong>
                  {i < ordered.length - 2 ? ", " : i === ordered.length - 2 ? " and " : ""}
                </span>
              ))}
              . If that&apos;s your group, your registration matters even more.
            </p>
          ) : (
            <p className="mt-4 text-[16px] leading-relaxed text-white/85">
              Join the register once, and the team will only call when a patient needs your blood group.
            </p>
          )}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/donate" className="btn btn-primary btn-lg">Register as a donor</Link>
            <Link href="/request" className="btn btn-lg border-white/40 bg-white/10 text-white backdrop-blur hover:border-white hover:bg-white/20">
              Request blood
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
