import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { GroupChip, StatusBadge } from "@/components/portal/StatusBadge";
import { BLOOD_GROUPS, bg } from "@/lib/constants";
import { daysFromToday, formatDate, formatShortDate, relativeDay, todayPK } from "@/lib/format";
import { EVENT_SELECT, TASK_SELECT } from "@/lib/queries";
import type { PublicStats } from "@/lib/supabase/public";
import type { BloodRequest, EventRecord, Task } from "@/lib/types";

export const dynamic = "force-dynamic";
const urgencyRank: Record<string, number> = { Critical: 0, Urgent: 1, Normal: 2 };

export default async function Overview() {
  const supabase = await createClient();
  const today = todayPK();
  const monthStart = `${today.slice(0, 7)}-01`;
  const { data: me } = await supabase.rpc("my_profile");
  const profile = (me as { member_id: number | null; full_name: string; member_status: string }[] | null)?.[0];
  if (!profile || profile.member_status !== "Active") return null;
  const assignedMemberId = profile.member_id ?? 0;

  const [stats, openReq, myTasks, overdue, events, monthDonations, myActions] = await Promise.all([
    supabase.rpc("public_stats"),
    supabase.from("request_overview").select("*").in("request_status", ["Pending", "In Progress"]).order("required_date").limit(50),
    supabase.from("task_tracker").select(TASK_SELECT).eq("assigned_to", assignedMemberId).neq("task_status", "Completed").order("deadline", { nullsFirst: false }).limit(8),
    supabase.from("task_tracker").select("task_id", { count: "exact", head: true }).neq("task_status", "Completed").lt("deadline", today),
    supabase.from("event_records").select(EVENT_SELECT).gte("event_date", today).neq("event_status", "Cancelled").order("event_date").limit(4),
    supabase.from("donation_history").select("units_donated").eq("donation_status", "Completed").gte("donation_date", monthStart),
    supabase.from("meeting_action_points").select("action_id, meeting_id, action_description, deadline, action_status")
      .eq("assigned_to", assignedMemberId).neq("action_status", "Completed").order("deadline", { nullsFirst: false }).limit(6),
  ]);

  const s = stats.data as PublicStats | null;
  const requests = ((openReq.data ?? []) as BloodRequest[]).sort(
    (a, b) => urgencyRank[a.urgency_level] - urgencyRank[b.urgency_level] || a.required_date.localeCompare(b.required_date),
  );
  const critical = requests.filter((r) => r.urgency_level === "Critical").length;
  const unverified = requests.filter((r) => r.verification_status === "Unverified").length;
  const ready = s?.groups.reduce((n, g) => n + g.ready, 0) ?? 0;
  const units = (monthDonations.data ?? []).reduce((n, d) => n + d.units_donated, 0);
  const tasks = (myTasks.data ?? []) as Task[];
  const upcoming = (events.data ?? []) as EventRecord[];
  const actions = myActions.data ?? [];

  const metrics = [
    { label: "Open requests", value: requests.length, note: requests.length ? `${critical} critical, ${unverified} to verify` : "All caught up", href: "/dashboard/requests", alert: critical > 0 },
    { label: "Donors ready now", value: ready, note: `of ${s?.donors ?? 0} registered`, href: "/dashboard/donors" },
    { label: "Units donated this month", value: units, note: `${s?.units_donated ?? 0} in total`, href: "/dashboard/donations" },
    { label: "Overdue tasks", value: overdue.count ?? 0, note: "past their deadline", href: "/dashboard/tasks", alert: (overdue.count ?? 0) > 0 },
  ];

  return (
    <>
      <div className="mb-6">
        <p className="text-sm text-muted">{formatDate(today)}</p>
        <h1 className="type-display mt-1 text-[30px] sm:text-[34px]">Assalam o Alaikum, {profile.full_name.split(" ")[0]}</h1>
      </div>

      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
        {metrics.map((m) => (
          <Link key={m.label} href={m.href} className="bg-white p-5 hover:bg-paper">
            <p className="text-[13px] text-muted">{m.label}</p>
            <p className={`tabular mt-1 text-[34px] font-bold leading-none ${m.alert ? "text-blood" : ""}`}>{m.value}</p>
            <p className="mt-1.5 text-xs text-muted">{m.note}</p>
          </Link>
        ))}
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_20rem]">
        <section className="panel min-w-0">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="font-semibold">Open blood requests</h2>
            <Link href="/dashboard/requests" className="text-sm text-ink-soft hover:underline">All requests</Link>
          </div>
          {requests.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">No open requests right now.</p>
          ) : (
            <ul className="divide-y divide-line">
              {requests.slice(0, 8).map((r) => {
                const late = daysFromToday(r.required_date) < 0;
                return (
                  <li key={r.request_id}>
                    <Link href={`/dashboard/requests/${r.request_id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-paper">
                      <GroupChip group={r.blood_group} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{r.patient_name}, {r.hospital_name}</span>
                        <span className="block text-xs text-muted">
                          <span className="tabular">{r.public_ref}</span>, {r.units_completed} of {r.units_required} units,{" "}
                          <span className={late ? "font-semibold text-blood" : ""}>needed {relativeDay(r.required_date)}</span>
                        </span>
                      </span>
                      <span className="hidden flex-col items-end gap-1 sm:flex">
                        <StatusBadge value={r.urgency_level} />
                        {r.verification_status === "Unverified" && <span className="text-xs text-[#7a5300]">verify first</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="panel self-start">
          <h2 className="border-b border-line px-5 py-3.5 font-semibold">Ready donors by group</h2>
          <ul className="grid grid-cols-4">
            {BLOOD_GROUPS.map((g, i) => {
              const row = s?.groups.find((x) => x.group === g);
              const n = row?.ready ?? 0;
              return (
                <li key={g} className={`border-line px-2 py-3 text-center ${i % 4 !== 3 ? "border-r" : ""} ${i < 4 ? "border-b" : ""} ${n === 0 ? "bg-plasma-wash/70" : ""}`}>
                  <span className="type-label block text-[26px] text-blood">{bg(g)}</span>
                  <span className="tabular mt-1 block text-sm font-semibold">{n}</span>
                </li>
              );
            })}
          </ul>
          <p className="px-5 py-3 text-xs text-muted">Shaded groups have no donor ready. Ask the marketing team to run a drive for them.</p>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="panel">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="font-semibold">My tasks</h2>
            <Link href="/dashboard/tasks" className="text-sm text-ink-soft hover:underline">Task tracker</Link>
          </div>
          {tasks.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted">Nothing assigned to you.</p> : (
            <ul className="divide-y divide-line">
              {tasks.map((t) => {
                const late = t.deadline && daysFromToday(t.deadline) < 0;
                return (
                  <li key={t.task_id} className="px-5 py-3">
                    <p className="font-semibold leading-snug">{t.task_title}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {t.task_status}{t.deadline && <>, <span className={late ? "font-semibold text-blood" : ""}>due {formatShortDate(t.deadline)}</span></>}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="font-semibold">My meeting action points</h2>
            <Link href="/dashboard/meetings" className="text-sm text-ink-soft hover:underline">Minutes</Link>
          </div>
          {actions.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted">No open action points for you.</p> : (
            <ul className="divide-y divide-line">
              {actions.map((a) => (
                <li key={a.action_id}>
                  <Link href={`/dashboard/meetings/${a.meeting_id}`} className="block px-5 py-3 hover:bg-paper">
                    <p className="line-clamp-2 leading-snug">{a.action_description}</p>
                    <p className="mt-0.5 text-xs text-muted">{a.action_status}{a.deadline ? `, due ${formatShortDate(a.deadline)}` : ""}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="font-semibold">Coming up</h2>
            <Link href="/dashboard/events" className="text-sm text-ink-soft hover:underline">Events</Link>
          </div>
          {upcoming.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted">No upcoming events. Propose the next drive.</p> : (
            <ul className="divide-y divide-line">
              {upcoming.map((e) => (
                <li key={e.event_id}>
                  <Link href={`/dashboard/events/${e.event_id}`} className="flex gap-4 px-5 py-3 hover:bg-paper">
                    <span className="w-12 shrink-0 text-center">
                      <span className="type-label block text-[26px]">{e.event_date.slice(8, 10)}</span>
                      <span className="block text-xs text-muted">{formatShortDate(e.event_date).split(" ")[1]}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{e.event_name}</span>
                      <span className="mt-0.5 flex items-center gap-2 text-xs text-muted"><StatusBadge value={e.event_status} /> {e.lead?.full_name}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
