"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { importDonors, type ImportResult, type ImportRow } from "@/app/actions/records";
import { PageHeader } from "@/components/portal/PageHeader";
import { GroupChip } from "@/components/portal/StatusBadge";
import { usePortal } from "@/components/portal/PortalContext";
import { FormError } from "@/components/ui/Field";
import { BLOOD_GROUPS, type BloodGroup } from "@/lib/constants";
import { formatPhone } from "@/lib/format";
import { readSpreadsheet, toIsoDate, type Sheet } from "@/lib/spreadsheet";

const ALIASES: Record<keyof ImportRow, string[]> = {
  full_name: ["full name", "name", "donor name", "student name", "full_name"],
  blood_group: ["blood group", "group", "bg", "blood type", "blood_group", "blood"],
  contact_number: ["contact number", "contact", "phone", "mobile", "mobile number", "phone number", "cell", "whatsapp", "contact no", "contact_number"],
  roll_number: ["roll number", "roll no", "roll", "roll #", "registration no", "reg no", "roll_number"],
  department: ["department", "dept", "program", "programme", "faculty"],
  semester: ["semester", "sem"],
  registration_date: ["registration date", "registered on", "date", "registration_date"],
  last_external_donation: ["last donation", "last donated", "last donation date", "last_external_donation"],
  consent_to_contact: ["consent", "consent to contact", "consent_to_contact"],
  remarks: ["remarks", "notes", "comments", "remark"],
};

// "Mobile No.", "Phone #", "Roll Number" and "roll_no" all reduce to the same word.
const norm = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9#]+/g, " ").replace(/(^|\s)(no|number|num|nr|#)(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();

export function normalizeGroup(raw: string): BloodGroup | null {
  const s = raw.toUpperCase().replace(/\s+/g, "").replace("POSITIVE", "+").replace("NEGATIVE", "-")
    .replace("POS", "+").replace("NEG", "-").replace("VE", "").replace("−", "-");
  return (BLOOD_GROUPS as readonly string[]).includes(s) ? (s as BloodGroup) : null;
}

function normalizePhone(raw: string) {
  const d = raw.replace(/\D/g, "");
  if (/^92\d{10}$/.test(d)) return `0${d.slice(2)}`;
  if (/^3\d{9}$/.test(d)) return `0${d}`;
  return d;
}

type Parsed = { line: number; row: ImportRow; problem?: string; duplicate?: boolean };

function mapSheet(sheet: Sheet, phones: Set<string>, rolls: Set<string>) {
  const [header = [], ...body] = sheet;
  const cols: Partial<Record<keyof ImportRow, number>> = {};
  header.forEach((h, i) => {
    const key = (Object.keys(ALIASES) as (keyof ImportRow)[]).find((k) => norm(h) !== "" && ALIASES[k].some((a) => norm(a) === norm(h)));
    if (key && cols[key] === undefined) cols[key] = i;
  });
  const missing = (["full_name", "blood_group", "contact_number"] as const).filter((k) => cols[k] === undefined);
  const seenPhones = new Set<string>(), seenRolls = new Set<string>();

  const rows: Parsed[] = body.map((r, i) => {
    const cell = (k: keyof ImportRow) => (cols[k] === undefined ? "" : String(r[cols[k]!] ?? "").trim());
    const group = normalizeGroup(cell("blood_group"));
    const phone = normalizePhone(cell("contact_number"));
    const roll = cell("roll_number").toUpperCase() || null;
    const sem = Number(cell("semester").replace(/\D/g, ""));
    const consent = cell("consent_to_contact").toLowerCase();
    const row: ImportRow = {
      full_name: cell("full_name"),
      blood_group: group ?? cell("blood_group"),
      contact_number: phone,
      roll_number: roll,
      department: cell("department") || null,
      semester: sem >= 1 && sem <= 12 ? sem : null,
      registration_date: toIsoDate(cell("registration_date")),
      last_external_donation: toIsoDate(cell("last_external_donation")),
      consent_to_contact: consent ? !["no", "n", "false", "0"].includes(consent) : true,
      remarks: cell("remarks") || null,
    };
    let problem: string | undefined;
    let duplicate = false;
    if (row.full_name.length < 2) problem = "Name is missing";
    else if (!group) problem = `Blood group "${cell("blood_group")}" isn't recognised`;
    else if (!/^03\d{9}$/.test(phone)) problem = `Mobile "${cell("contact_number")}" isn't a valid 03XX number`;
    else if (phones.has(phone) || (roll && rolls.has(roll))) { duplicate = true; problem = "Already in the register"; }
    else if (seenPhones.has(phone) || (roll && seenRolls.has(roll))) { duplicate = true; problem = "Repeated earlier in this file"; }
    seenPhones.add(phone); if (roll) seenRolls.add(roll);
    return { line: i + 2, row, problem, duplicate };
  });
  return { rows, missing, matched: Object.keys(cols) as (keyof ImportRow)[] };
}

function downloadTemplate() {
  const csv = "﻿Full name,Blood group,Mobile,Roll number,Department,Semester,Last donation,Consent,Remarks\r\nAli Raza,B+,0300 1234567,231980045,Computer Science,3,15/08/2026,Yes,\r\n";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = "gbds-donor-import-template.csv";
  a.click();
}

export function ImportView({ existingPhones, existingRolls }: { existingPhones: string[]; existingRolls: string[] }) {
  const { canEdit } = usePortal();
  const [fileName, setFileName] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ImportResult[] | null>(null);
  const [pending, start] = useTransition();

  const phones = useMemo(() => new Set(existingPhones), [existingPhones]);
  const rolls = useMemo(() => new Set(existingRolls.map((r) => r.toUpperCase())), [existingRolls]);
  const mapped = useMemo(() => (sheet ? mapSheet(sheet, phones, rolls) : null), [sheet, phones, rolls]);
  const ready = mapped?.rows.filter((r) => !r.problem) ?? [];

  async function onFile(file?: File) {
    setError(null); setResults(null); setSheet(null);
    if (!file) return;
    setFileName(file.name);
    try { setSheet(await readSpreadsheet(file)); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  if (!canEdit) return <p className="panel p-6 text-sm">Importing needs coordinator or admin access.</p>;

  const added = results?.filter((r) => r.outcome === "added").length ?? 0;

  return (
    <>
      <PageHeader
        title="Import donors from Excel"
        description="Bring your existing donor sheet into the register. Duplicate mobile and roll numbers are skipped, so it's safe to import the same sheet twice."
        back={{ href: "/dashboard/donors", label: "Donor register" }}
        actions={<button className="btn btn-outline" onClick={downloadTemplate}><Download className="h-4 w-4" aria-hidden="true" /> Download template</button>}
      />

      {results ? (
        <section className="panel p-6">
          <h2 className="text-xl font-semibold">{added} donors added to the register</h2>
          <p className="mt-2 text-sm text-muted">
            {results.filter((r) => r.outcome === "duplicate").length} skipped as duplicates, {results.filter((r) => r.outcome === "error").length} couldn&apos;t be saved.
          </p>
          {results.some((r) => r.outcome === "error") && (
            <ul className="mt-4 space-y-1 text-sm">
              {results.filter((r) => r.outcome === "error").map((r) => <li key={r.line}>Row {r.line}: {r.message}</li>)}
            </ul>
          )}
          <div className="mt-6 flex gap-3">
            <Link href="/dashboard/donors" className="btn btn-dark">Open the donor register</Link>
            <button className="btn btn-outline" onClick={() => { setResults(null); setSheet(null); setFileName(null); }}>Import another file</button>
          </div>
        </section>
      ) : (
        <>
          <label className="panel flex cursor-pointer flex-col items-center justify-center gap-3 border-dashed px-6 py-12 text-center hover:border-ink">
            <FileSpreadsheet className="h-9 w-9 text-ok" aria-hidden="true" />
            <span className="font-semibold">{fileName ?? "Choose an Excel (.xlsx) or CSV file"}</span>
            <span className="max-w-md text-sm text-muted">
              The first sheet is read. It needs columns for name, blood group and mobile; roll number, department, semester, last donation, consent and remarks are picked up too.
            </span>
            <input type="file" accept=".xlsx,.csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
            <span className="btn btn-outline btn-sm pointer-events-none"><Upload className="h-4 w-4" aria-hidden="true" /> Browse</span>
          </label>
          <div className="mt-4"><FormError message={error} /></div>

          {mapped && (
            <section className="mt-6">
              {mapped.missing.length > 0 ? (
                <FormError message={`The first row needs these column headings: ${mapped.missing.map((m) => ALIASES[m][0]).join(", ")}. Download the template to see the expected layout.`} />
              ) : (
                <>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm">
                      <strong className="tabular">{ready.length}</strong> ready to import,{" "}
                      <span className="tabular">{mapped.rows.filter((r) => r.duplicate).length}</span> duplicates,{" "}
                      <span className="tabular">{mapped.rows.filter((r) => r.problem && !r.duplicate).length}</span> with problems.
                      <span className="text-muted"> Columns found: {mapped.matched.join(", ")}.</span>
                    </p>
                    <button className="btn btn-primary" disabled={!ready.length || pending}
                      onClick={() => start(async () => setResults(await importDonors(ready.map((r) => ({ ...r.row, line: r.line })))))}>
                      {pending ? "Importing…" : `Import ${ready.length} donors`}
                    </button>
                  </div>
                  <div className="panel max-h-[32rem] overflow-auto">
                    <table className="table">
                      <thead className="sticky top-0"><tr><th>Row</th><th>Name</th><th>Group</th><th>Mobile</th><th>Department</th><th>Check</th></tr></thead>
                      <tbody>
                        {mapped.rows.map((r) => (
                          <tr key={r.line} className={r.problem ? (r.duplicate ? "text-muted" : "bg-blood-wash/50") : ""}>
                            <td className="tabular text-muted">{r.line}</td>
                            <td className="font-semibold">{r.row.full_name || "—"}</td>
                            <td>{normalizeGroup(r.row.blood_group) ? <GroupChip group={r.row.blood_group} /> : r.row.blood_group || "—"}</td>
                            <td className="tabular">{formatPhone(r.row.contact_number)}</td>
                            <td>{r.row.department ?? "—"}</td>
                            <td>{r.problem ? <span className={r.duplicate ? "badge" : "badge badge-red"}>{r.problem}</span> : <span className="badge badge-green">Ready</span>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
