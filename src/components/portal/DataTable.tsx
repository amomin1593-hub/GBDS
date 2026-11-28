"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Download, Search } from "lucide-react";

export type Column<T> = {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  /** Value used for sorting and CSV export when it differs from row[key]. */
  value?: (row: T) => string | number | boolean | null | undefined;
  className?: string;
  sortable?: boolean;
  csvOnly?: boolean;
};

export type Filter<T> = {
  key: string;
  label: string;
  options: readonly string[];
  get?: (row: T) => string | null | undefined;
  format?: (option: string) => string;
};

type Props<T> = {
  rows: T[];
  columns: Column<T>[];
  search?: (row: T) => string;
  searchPlaceholder?: string;
  filters?: Filter<T>[];
  rowKey: (row: T) => string | number;
  rowHref?: (row: T) => string;
  onRowClick?: (row: T) => void;
  exportName?: string;
  actions?: ReactNode;
  empty?: ReactNode;
  pageSize?: number;
  initialSort?: { key: string; dir: "asc" | "desc" };
  initialFilters?: Record<string, string>;
};

function cellValue<T>(row: T, col: Column<T>) {
  return col.value ? col.value(row) : (row as Record<string, unknown>)[col.key];
}

function toCsv<T>(rows: T[], cols: Column<T>[]) {
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.map((c) => esc(c.header)).join(",")];
  for (const r of rows) lines.push(cols.map((c) => esc(cellValue(r, c))).join(","));
  return "﻿" + lines.join("\r\n"); // BOM so Excel reads Urdu names and symbols correctly
}

export function DataTable<T>({
  rows, columns, search, searchPlaceholder = "Search", filters = [], rowKey, rowHref, onRowClick,
  exportName, actions, empty, pageSize = 50, initialSort, initialFilters,
}: Props<T>) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [active, setActive] = useState<Record<string, string>>(initialFilters ?? {});
  const [sort, setSort] = useState(initialSort ?? null);
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (needle && search && !search(r).toLowerCase().includes(needle)) return false;
      for (const f of filters) {
        const want = active[f.key];
        if (!want) continue;
        const got = f.get ? f.get(r) : (r as Record<string, unknown>)[f.key];
        if (String(got ?? "") !== want) return false;
      }
      return true;
    });
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col) {
        out = [...out].sort((a, b) => {
          const va = cellValue(a, col), vb = cellValue(b, col);
          if (va === vb) return 0;
          if (va === null || va === undefined || va === "") return 1;
          if (vb === null || vb === undefined || vb === "") return -1;
          const cmp = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "en", { numeric: true });
          return sort.dir === "asc" ? cmp : -cmp;
        });
      }
    }
    return out;
  }, [rows, q, active, sort, search, filters, columns]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * pageSize, (current + 1) * pageSize);
  const shown = columns.filter((c) => !c.csvOnly);
  const anyFilter = q || Object.values(active).some(Boolean);

  function exportCsv() {
    const blob = new Blob([toCsv(filtered, columns)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${exportName ?? "gbds-export"}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="panel">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
        {search && (
          <label className="relative min-w-[14rem] flex-1">
            <span className="sr-only">{searchPlaceholder}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder={searchPlaceholder}
              className="input pl-9" type="search" />
          </label>
        )}
        {filters.map((f) => (
          <label key={f.key}>
            <span className="sr-only">{f.label}</span>
            <select value={active[f.key] ?? ""} onChange={(e) => { setActive({ ...active, [f.key]: e.target.value }); setPage(0); }}
              className={`input w-auto min-w-[9rem] ${active[f.key] ? "border-ink font-semibold" : ""}`}>
              <option value="">{f.label}: all</option>
              {f.options.map((o) => <option key={o} value={o}>{f.format ? f.format(o) : o}</option>)}
            </select>
          </label>
        ))}
        {anyFilter && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setQ(""); setActive({}); }}>Clear</button>
        )}
        <label className="md:hidden">
          <span className="sr-only">Sort by</span>
          <select className="input w-auto min-w-[9rem]" value={sort ? `${sort.key}:${sort.dir}` : ""}
            onChange={(e) => { const [key, dir] = e.target.value.split(":"); setSort(key ? { key, dir: dir as "asc" | "desc" } : null); }}>
            <option value="">Sort: default</option>
            {shown.filter((c) => c.sortable !== false && c.header).flatMap((c) => [
              <option key={`${c.key}:asc`} value={`${c.key}:asc`}>{c.header} (A to Z, low to high)</option>,
              <option key={`${c.key}:desc`} value={`${c.key}:desc`}>{c.header} (Z to A, high to low)</option>,
            ])}
          </select>
        </label>
        <div className="ml-auto flex items-center gap-2">
          {exportName && (
            <button className="btn btn-outline" onClick={exportCsv} disabled={!filtered.length}
              title="Download the rows shown as a CSV file that opens in Excel">
              <Download className="h-4 w-4" aria-hidden="true" /> Export
            </button>
          )}
          {actions}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="px-6 py-14 text-center text-sm text-muted">{empty ?? "Nothing here yet."}</div>
      ) : (
        <>
        {/* Phones: one card per record, so nothing is cut off or squeezed. */}
        <ul className="divide-y divide-line md:hidden">
          {visible.map((r) => {
            const href = rowHref?.(r);
            const clickable = Boolean(href || onRowClick);
            const [first, second, ...rest] = shown;
            const cell = (c: Column<T>) => (c.render ? c.render(r) : String(cellValue(r, c) ?? "—"));
            return (
              <li key={rowKey(r)}
                className={`px-4 py-3.5 ${clickable ? "cursor-pointer active:bg-paper" : ""}`}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a,button,select,input,label")) return;
                  if (href) router.push(href); else onRowClick?.(r);
                }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 text-[15px] font-semibold">{first && cell(first)}</div>
                  {second && <div className="shrink-0 text-right text-sm">{cell(second)}</div>}
                </div>
                {rest.length > 0 && (
                  <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2.5">
                    {rest.map((c) => c.header ? (
                      <div key={c.key} className="min-w-0">
                        <dt className="text-[11.5px] font-medium text-muted">{c.header}</dt>
                        <dd className="mt-0.5 break-words text-[13.5px]">{cell(c)}</dd>
                      </div>
                    ) : (
                      <div key={c.key} className="col-span-2">{cell(c)}</div>
                    ))}
                  </dl>
                )}
              </li>
            );
          })}
          {visible.length === 0 && <li className="px-4 py-10 text-center text-sm text-muted">No records match these filters.</li>}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="table">
            <thead>
              <tr>
                {shown.map((c) => {
                  const sorted = sort?.key === c.key ? sort.dir : null;
                  return (
                    <th key={c.key} className={c.className} aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}>
                      {c.sortable === false ? c.header : (
                        <button className="inline-flex items-center gap-1 hover:text-ink"
                          onClick={() => setSort({ key: c.key, dir: sorted === "asc" ? "desc" : "asc" })}>
                          {c.header}
                          {sorted === "asc" && <ArrowUp className="h-3 w-3" aria-hidden="true" />}
                          {sorted === "desc" && <ArrowDown className="h-3 w-3" aria-hidden="true" />}
                        </button>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const href = rowHref?.(r);
                const clickable = Boolean(href || onRowClick);
                return (
                  <tr key={rowKey(r)}
                    className={clickable ? "cursor-pointer" : undefined}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("a,button,select,input,label")) return;
                      if (href) router.push(href); else onRowClick?.(r);
                    }}>
                    {shown.map((c) => (
                      <td key={c.key} className={c.className}>
                        {c.render ? c.render(r) : String(cellValue(r, c) ?? "—")}
                      </td>
                    ))}
                  </tr>
                );
              })}
              {visible.length === 0 && (
                <tr><td colSpan={shown.length} className="py-10 text-center text-muted">No records match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        </>
      )}

      {rows.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-[13px] text-muted">
          <span className="tabular">
            {filtered.length === rows.length ? `${rows.length} records` : `${filtered.length} of ${rows.length} records`}
          </span>
          {pages > 1 && (
            <span className="flex items-center gap-2">
              <button className="btn btn-ghost btn-sm" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</button>
              <span className="tabular">Page {current + 1} of {pages}</span>
              <button className="btn btn-ghost btn-sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</button>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
