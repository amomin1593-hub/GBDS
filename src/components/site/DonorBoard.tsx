import { BLOOD_GROUPS, bg } from "@/lib/constants";
import type { PublicStats } from "@/lib/supabase/public";

export function DonorBoard({ stats }: { stats: PublicStats | null }) {
  const byGroup = new Map(stats?.groups.map((g) => [g.group, g]) ?? []);
  return (
    <section aria-labelledby="board-title" className="panel self-start overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-3.5">
        <h2 id="board-title" className="font-semibold">Donors ready to give, by blood group</h2>
        <p className="text-xs text-muted">Live from the donor register</p>
      </div>
      <ul className="grid grid-cols-2 sm:grid-cols-4">
        {BLOOD_GROUPS.map((group, i) => {
          const g = byGroup.get(group) ?? { registered: 0, ready: 0 };
          const share = g.registered ? Math.round((g.ready / g.registered) * 100) : 0;
          const none = g.ready === 0;
          return (
            <li
              key={group}
              className={`relative border-line p-4 sm:p-5 ${i % 2 === 0 ? "border-r" : ""} sm:border-r ${
                i % 4 === 3 ? "sm:border-r-0" : ""
              } ${i < 6 ? "border-b" : ""} ${i < 4 ? "sm:border-b" : "sm:border-b-0"} ${none ? "bg-plasma-wash/60" : ""}`}
            >
              <span className="type-label block text-[52px] text-blood sm:text-[56px]">{bg(group)}</span>
              <p className="mt-3 flex items-baseline gap-1.5">
                <span className="tabular text-[26px] font-bold leading-none">{g.ready}</span>
                <span className="text-[13px] text-muted">ready</span>
              </p>
              <div className="mt-2.5 h-1 rounded-full bg-wash" aria-hidden="true">
                <div className="h-1 rounded-full bg-blood" style={{ width: `${share}%` }} />
              </div>
              <p className="mt-2 text-[12.5px] text-muted">
                {none ? (
                  <span className="font-semibold text-[#7a5300]">Donors needed</span>
                ) : (
                  <>
                    <span className="tabular">{g.registered}</span> registered
                  </>
                )}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-line bg-paper px-5 py-3 text-xs leading-relaxed text-muted">
        Ready means the donor is available, has agreed to be contacted, and last gave blood more than 90 days ago.
      </p>
    </section>
  );
}
