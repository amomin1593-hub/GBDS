import Link from "next/link";
import { DropMark } from "./Logo";

export function SiteFooter({ flush = false }: { flush?: boolean }) {
  const helpline = process.env.NEXT_PUBLIC_HELPLINE;
  return (
    <footer className={`${flush ? "" : "mt-24"} bg-ink text-white/80`}>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <DropMark />
            <span className="type-label text-[19px] text-white">GIFT Blood Donors Society</span>
          </div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65">
            A student-run society at GIFT University, Gujranwala, connecting patients who need blood with
            student and faculty donors.
          </p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Get help</p>
          <ul className="mt-2 space-y-0.5">
            <li><Link href="/request" className="inline-block py-1.5 hover:text-white">Request blood</Link></li>
            <li><Link href="/track" className="inline-block py-1.5 hover:text-white">Track a request</Link></li>
            {helpline && (
              <li>
                <a href={`tel:${helpline.replace(/\s/g, "")}`} className="inline-block py-1.5 hover:text-white">Helpline {helpline}</a>
              </li>
            )}
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Give</p>
          <ul className="mt-2 space-y-0.5">
            <li><Link href="/donate" className="inline-block py-1.5 hover:text-white">Join the donor list</Link></li>
            <li><Link href="/admin" className="inline-block py-1.5 hover:text-white">Team sign in</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-5 py-5 text-xs text-white/50">
          GIFT Blood Donors Society, session 2026–2027. Donor details are seen only by the society&apos;s executive team.
        </p>
      </div>
    </footer>
  );
}
