"use client";

import { quickUpdate } from "@/app/actions/records";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { usePortal } from "@/components/portal/PortalContext";
import { useQuick } from "@/components/portal/useQuick";
import { ErrorToast } from "@/components/portal/Toast";
import { TASK_STATUS } from "@/lib/constants";
import { daysFromToday, formatShortDate, relativeDay } from "@/lib/format";
import type { Task } from "@/lib/types";

const priorityRank: Record<string, number> = { High: 0, Medium: 1, Low: 2 };

export function isOverdue(t: Task) {
  return t.task_status !== "Completed" && t.deadline !== null && daysFromToday(t.deadline) < 0;
}

export function TaskBoard({ tasks, onOpen }: { tasks: Task[]; onOpen: (t: Task) => void }) {
  const { canEdit } = usePortal();
  const quick = useQuick();
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {(["Not Started", "In Progress", "Delayed", "Completed"] as const).map((status) => {
          const list = tasks.filter((t) => t.task_status === status)
            .sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority] || (a.deadline ?? "9").localeCompare(b.deadline ?? "9"));
          return (
            <section key={status} className="flex flex-col rounded-lg border border-line bg-paper" aria-label={status}>
              <h2 className="flex items-center justify-between border-b border-line px-4 py-3 text-sm font-semibold">
                {status} <span className="tabular font-normal text-muted">{list.length}</span>
              </h2>
              <ul className="flex flex-col gap-2 p-2">
                {list.length === 0 && <li className="px-2 py-6 text-center text-xs text-muted">No tasks</li>}
                {list.map((t) => (
                  <li key={t.task_id}>
                    <article className="rounded-md border border-line bg-white p-3">
                      <button className="block w-full text-left" onClick={() => onOpen(t)}>
                        <span className="flex items-start justify-between gap-2">
                          <span className="font-semibold leading-snug">{t.task_title}</span>
                          <StatusBadge value={t.priority} />
                        </span>
                        <span className="mt-1.5 block text-xs text-muted">
                          {t.assignee?.full_name ?? "Unassigned"}
                          {t.event ? `, for ${t.event.event_name}` : ""}
                        </span>
                        {t.deadline && t.task_status !== "Completed" && (
                          <span className={`mt-1 block text-xs ${isOverdue(t) ? "font-semibold text-blood" : "text-ink-soft"}`}>
                            Due {formatShortDate(t.deadline)}, {isOverdue(t) ? `overdue ${relativeDay(t.deadline)}` : relativeDay(t.deadline)}
                          </span>
                        )}
                        {t.completion_date && t.task_status === "Completed" && (
                          <span className="mt-1 block text-xs text-ok">Done {formatShortDate(t.completion_date)}</span>
                        )}
                      </button>
                      {canEdit && (
                        <label className="mt-2 block">
                          <span className="sr-only">Move {t.task_title}</span>
                          <select className="input h-8 text-[13px]" value={t.task_status} disabled={quick.pending}
                            onChange={(e) => quick.run(() => quickUpdate("tasks", t.task_id, "task_status", e.target.value))}>
                            {TASK_STATUS.map((s) => <option key={s} value={s}>{s === t.task_status ? s : `Move to ${s}`}</option>)}
                          </select>
                        </label>
                      )}
                    </article>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <ErrorToast message={quick.error} onClose={quick.clear} />
    </>
  );
}
