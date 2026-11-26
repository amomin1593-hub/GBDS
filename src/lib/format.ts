const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
const shortFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" });

/** Dates from Postgres arrive as "YYYY-MM-DD"; parse them as local calendar days. */
function toDate(value: string | Date) {
  if (value instanceof Date) return value;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00+05:00`) : new Date(value);
}

export function formatDate(value?: string | Date | null) {
  return value ? dateFmt.format(toDate(value)) : "—";
}

export function formatShortDate(value?: string | Date | null) {
  return value ? shortFmt.format(toDate(value)) : "—";
}

export function formatTime(value?: string | null) {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** Today in Pakistan time, as YYYY-MM-DD. */
export function todayPK() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
}

export function daysFromToday(value: string) {
  const ms = toDate(value).getTime() - toDate(todayPK()).getTime();
  return Math.round(ms / 86_400_000);
}

export function relativeDay(value?: string | null) {
  if (!value) return "";
  const d = daysFromToday(value);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}

export function formatPhone(value?: string | null) {
  if (!value) return "—";
  return value.length === 11 ? `${value.slice(0, 4)} ${value.slice(4)}` : value;
}

export function whatsappLink(phone: string, text?: string) {
  const intl = phone.startsWith("0") ? `92${phone.slice(1)}` : phone;
  return `https://wa.me/${intl}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function formatMoney(value?: number | string | null) {
  if (value === null || value === undefined || value === "") return "—";
  return `Rs ${Number(value).toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;
}

/** Turn a Postgres / PostgREST error into a sentence a team member can act on. */
export function friendlyError(error: { message?: string; code?: string; details?: string } | null | undefined) {
  if (!error) return "";
  const msg = error.message ?? "";
  if (error.code === "23505") {
    if (msg.includes("contact_number")) return "A record with this contact number already exists.";
    if (msg.includes("roll_number")) return "A record with this roll number already exists.";
    if (msg.includes("email")) return "This email is already used by another member.";
    if (msg.includes("donation_one_active_per_request")) return "This donor is already lined up for this request.";
    return "This record already exists.";
  }
  if (error.code === "23503") return "This record is linked to other records, so it can't be removed. Change its status instead.";
  if (error.code === "23514") {
    if (msg.includes("contact_number")) return "Enter the contact number as 03XX XXXXXXX.";
    if (msg.includes("roll_number_required")) return "Students need a roll number. Faculty can leave it blank.";
    if (msg.includes("deadline")) return "The deadline can't be before the assigned date.";
    if (msg.includes("event_times")) return "The end time must be after the start time.";
    if (msg.includes("semester")) return "Semester must be between 1 and 12.";
    if (msg.includes("units")) return "Check the number of units.";
    return "One of the values isn't in an accepted format.";
  }
  if (error.code === "42501" || msg.includes("row-level security")) return "Your access level doesn't allow this change. Ask an admin.";
  if (error.code === "P0001") return msg;
  return msg || "Something went wrong. Try again.";
}
