#!/usr/bin/env python3
"""
GBDS database backup -> one Excel workbook, one sheet per table.

    pip install -r scripts/requirements.txt
    python scripts/backup.py                 # writes backups/GBDS_Record_Management_<date>.xlsx
    python scripts/backup.py --out D:/GBDS   # choose another folder

Needs two values, from the environment or a .env.local / .env file in the project root:
    NEXT_PUBLIC_SUPABASE_URL   (or SUPABASE_URL)
    SUPABASE_SERVICE_ROLE_KEY  (Supabase -> Project Settings -> API keys -> service_role / secret key)

The service role key bypasses row-level security, so it can read every record.
Keep it on the backup machine or in GitHub secrets only. Never put it in Netlify
or in any variable starting with NEXT_PUBLIC_.
"""
from __future__ import annotations

import argparse
import datetime as dt
import os
import sys
from pathlib import Path

try:
    import requests
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter
except ImportError:
    sys.exit("Missing packages. Run: pip install -r scripts/requirements.txt")

ROOT = Path(__file__).resolve().parent.parent

# Sheet name -> table, in the order of the GBDS database structure document.
TABLES = [
    ("Donor_Register", "donor_register", "donor_id"),
    ("Blood_Requests", "blood_requests", "request_id"),
    ("Donation_History", "donation_history", "donation_id"),
    ("Executive_Directory", "executive_directory", "member_id"),
    ("Task_Tracker", "task_tracker", "task_id"),
    ("Event_Records", "event_records", "event_id"),
    ("Meeting_Minutes", "meeting_minutes", "meeting_id"),
    ("Event_Participants", "event_participants", "event_participant_id"),
    ("Meeting_Attendees", "meeting_attendees", "meeting_attendee_id"),
    ("Meeting_Action_Points", "meeting_action_points", "action_id"),
]

# Kept as text so Excel doesn't drop the leading zero of 03XX numbers.
TEXT_COLUMNS = {"contact_number", "roll_number", "public_ref", "academic_session"}
SKIP_COLUMNS = {"auth_user_id"}
PAGE = 1000


def load_env() -> None:
    for name in (".env.local", ".env"):
        path = ROOT / name
        if not path.exists():
            continue
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def fetch_table(base: str, headers: dict, table: str, order: str) -> list[dict]:
    rows: list[dict] = []
    start = 0
    while True:
        resp = requests.get(
            f"{base}/rest/v1/{table}",
            params={"select": "*", "order": f"{order}.asc"},
            headers={**headers, "Range-Unit": "items", "Range": f"{start}-{start + PAGE - 1}"},
            timeout=60,
        )
        if resp.status_code not in (200, 206):
            raise RuntimeError(f"{table}: HTTP {resp.status_code} {resp.text[:300]}")
        batch = resp.json()
        rows.extend(batch)
        if len(batch) < PAGE:
            return rows
        start += PAGE


def write_sheet(wb: Workbook, title: str, rows: list[dict]) -> None:
    ws = wb.create_sheet(title)
    if not rows:
        ws["A1"] = "No records"
        return
    columns = [c for c in rows[0].keys() if c not in SKIP_COLUMNS]
    ws.append(columns)
    for row in rows:
        ws.append([_cell(c, row.get(c)) for c in columns])

    header_fill = PatternFill("solid", fgColor="1A1D24")
    for cell in ws[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = header_fill
        cell.alignment = Alignment(vertical="center")
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions
    for i, col in enumerate(columns, start=1):
        width = max(len(col), *(len(str(r.get(col) or "")) for r in rows[:500]))
        ws.column_dimensions[get_column_letter(i)].width = min(max(width + 2, 10), 60)
        if col in TEXT_COLUMNS:
            for cell in ws[get_column_letter(i)][1:]:
                cell.number_format = "@"


def _cell(column: str, value):
    if value is None:
        return None
    if isinstance(value, bool):
        return "Yes" if value else "No"
    if isinstance(value, (list, dict)):
        return str(value)
    if isinstance(value, str) and column not in TEXT_COLUMNS:
        if len(value) == 10 and value[4] == "-" and value[7] == "-":
            try:
                return dt.date.fromisoformat(value)
            except ValueError:
                return value
        if column.endswith("_at"):
            try:
                return dt.datetime.fromisoformat(value.replace("Z", "+00:00")).replace(tzinfo=None)
            except ValueError:
                return value
    return value


def main() -> int:
    parser = argparse.ArgumentParser(description="Back up the GBDS database to Excel.")
    parser.add_argument("--out", default=str(ROOT / "backups"), help="folder for the backup file")
    args = parser.parse_args()

    load_env()
    base = (os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL") or "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not base or not key:
        print("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first (see the docstring at the top of this file).")
        return 1

    headers = {"apikey": key, "Accept": "application/json"}
    if key.startswith("eyJ"):  # legacy JWT-style service_role key
        headers["Authorization"] = f"Bearer {key}"

    wb = Workbook()
    wb.remove(wb.active)
    summary = []
    for title, table, order in TABLES:
        rows = fetch_table(base, headers, table, order)
        write_sheet(wb, title, rows)
        summary.append((title, len(rows)))
        print(f"  {title:<24} {len(rows):>6} rows")

    info = wb.create_sheet("About", 0)
    stamp = dt.datetime.now().strftime("%Y-%m-%d %H:%M")
    info.append(["GBDS_Record_Management backup"])
    info.append(["Created", stamp])
    info.append(["Source", base])
    info.append([])
    info.append(["Sheet", "Rows"])
    for title, n in summary:
        info.append([title, n])
    info["A1"].font = Font(bold=True, size=14)
    info.column_dimensions["A"].width = 28
    info.column_dimensions["B"].width = 40

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / f"GBDS_Record_Management_{dt.date.today().isoformat()}.xlsx"
    wb.save(out)
    print(f"Saved {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
