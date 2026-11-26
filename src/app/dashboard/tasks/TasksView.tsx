"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/portal/DataTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { RecordDialog } from "@/components/portal/RecordDialog";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { TaskBoard, isOverdue } from "@/components/portal/TaskBoard";
import { usePortal } from "@/components/portal/PortalContext";
import { useRecordDialog } from "@/components/portal/useRecordDialog";
import { EXEC_DEPARTMENTS, PRIORITY, TASK_STATUS } from "@/lib/constants";
import { formatDate, todayPK } from "@/lib/format";
import type { Lookups } from "@/lib/lookups";
import type { Task } from "@/lib/types";

export function TasksView({ rows, lookups }: { rows: Task[]; lookups: Lookups }) {
  const { canEdit, profile } = usePortal();
  const [view, setView] = useState<"board" | "table">("board");
  const [scope, setScope] = useState<"all" | "mine">("all");
  const dialog = useRecordDialog({
    entity: "tasks", lookups,
    defaults: { assigned_date: todayPK(), priority: "Medium", task_status: "Not Started", assigned_by: profile.member_id },
  });
  const shown = scope === "mine" ? rows.filter((t) => profile.member_id !== null && t.assigned_to === profile.member_id) : rows;
  const overdue = rows.filter(isOverdue).length;

  const columns: Column<Task>[] = [
    { key: "task_title", header: "Task", render: (t) => <span className="font-semibold">{t.task_title}</span> },
    { key: "assignee", header: "Assigned to", value: (t) => t.assignee?.full_name ?? "" },
    { key: "department", header: "Department", value: (t) => t.department ?? "" },
    { key: "deadline", header: "Deadline", render: (t) => <span className={isOverdue(t) ? "font-semibold text-blood" : ""}>{formatDate(t.deadline)}</span> },
    { key: "priority", header: "Priority", value: (t) => PRIORITY.indexOf(t.priority as never), render: (t) => <StatusBadge value={t.priority} /> },
    { key: "task_status", header: "Status", render: (t) => <StatusBadge value={t.task_status} /> },
    { key: "event", header: "Event", value: (t) => t.event?.event_name ?? "" },
    { key: "assigner", header: "Assigned by", csvOnly: true, value: (t) => t.assigner?.full_name ?? "" },
    { key: "assigned_date", header: "Assigned on", csvOnly: true },
    { key: "completion_date", header: "Completed on", csvOnly: true },
    { key: "task_description", header: "Details", csvOnly: true },
  ];

  return (
    <>
      <PageHeader
        title="Task tracker"
        description={`${rows.filter((t) => t.task_status !== "Completed").length} open tasks${overdue ? `, ${overdue} past their deadline` : ""}. Completion dates are filled in automatically.`}
        actions={
          <>
            <div className="inline-flex rounded-md border border-line bg-white p-0.5" role="group" aria-label="Whose tasks">
              {(["all", "mine"] as const).map((s) => (
                <button key={s} onClick={() => setScope(s)} aria-pressed={scope === s}
                  className={`btn btn-sm border-0 ${scope === s ? "bg-ink text-white" : "bg-transparent text-ink-soft"}`}>
                  {s === "all" ? "Everyone" : "Mine"}
                </button>
              ))}
            </div>
            <div className="inline-flex rounded-md border border-line bg-white p-0.5" role="group" aria-label="View">
              {(["board", "table"] as const).map((v) => (
                <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
                  className={`btn btn-sm border-0 capitalize ${view === v ? "bg-ink text-white" : "bg-transparent text-ink-soft"}`}>{v}</button>
              ))}
            </div>
            {canEdit && <button className="btn btn-primary" onClick={() => dialog.open()}><Plus className="h-4 w-4" aria-hidden="true" /> Assign task</button>}
          </>
        }
      />
      {view === "board" ? (
        <TaskBoard tasks={shown} onOpen={(t) => canEdit && dialog.open(t)} />
      ) : (
        <DataTable
          rows={shown}
          columns={columns}
          rowKey={(t) => t.task_id}
          onRowClick={canEdit ? (t) => dialog.open(t) : undefined}
          search={(t) => `${t.task_title} ${t.assignee?.full_name ?? ""} ${t.event?.event_name ?? ""}`}
          searchPlaceholder="Search tasks"
          filters={[
            { key: "task_status", label: "Status", options: TASK_STATUS },
            { key: "priority", label: "Priority", options: PRIORITY },
            { key: "department", label: "Department", options: EXEC_DEPARTMENTS },
          ]}
          initialSort={{ key: "deadline", dir: "asc" }}
          exportName="gbds-tasks"
          empty="No tasks assigned yet."
        />
      )}
      <RecordDialog {...dialog.props} />
    </>
  );
}
