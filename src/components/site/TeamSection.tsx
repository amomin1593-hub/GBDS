import { TeamAvatar } from "./TeamAvatar";
import { bg } from "@/lib/constants";
import { teamPhotoSrc, type TeamCard } from "@/lib/team";

/** "Meet the team" cards: swipe on phones, grid on larger screens. */
export function TeamSection({ heading, intro, cards }: { heading: string; intro: string | null; cards: TeamCard[] }) {
  if (cards.length === 0) return null;
  return (
    <section aria-labelledby="team-title" className="border-y border-line bg-paper py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl">
            <h2 id="team-title" className="type-display text-[30px] sm:text-4xl">{heading}</h2>
            {intro && <p className="mt-3 leading-relaxed text-muted">{intro}</p>}
          </div>
          {cards.length > 1 && <p className="text-sm text-muted sm:hidden">Swipe to see everyone →</p>}
        </div>
      </div>
      <ul className="mx-auto mt-8 flex max-w-6xl snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:thin]
        sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 md:grid-cols-3 lg:grid-cols-4">
        {cards.map((c) => (
          <li key={c.card_id} className="w-[78%] shrink-0 snap-start sm:w-auto">
            <article className="relative h-full overflow-hidden rounded-2xl border border-line bg-white shadow-[0_10px_30px_-20px_rgba(26,29,36,0.35)]">
              <div className="h-20 bg-gradient-to-br from-blood-deep to-[#2a0a0e]" aria-hidden="true" />
              {c.blood_group && (
                <span className="type-label absolute right-4 top-24 text-[30px] text-blood" aria-label={`Blood group ${c.blood_group}`}>
                  {bg(c.blood_group)}
                </span>
              )}
              <div className="-mt-12 px-5 pb-6">
                <TeamAvatar name={c.full_name} src={teamPhotoSrc(c)} size={96} />
                <h3 className="mt-4 text-[18px] font-bold leading-snug">{c.full_name}</h3>
                <p className="mt-1 font-medium text-blood-deep">{c.post}</p>
                {c.department && <p className="mt-1.5 text-sm text-muted">{c.department}</p>}
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
