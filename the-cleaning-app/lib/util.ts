// Shared helpers (safe on client and server)
export const TZ = "Australia/Sydney";

export function money(cents: number | null | undefined) {
  const v = (cents ?? 0) / 100;
  return v.toLocaleString("en-AU", { style: "currency", currency: "AUD" });
}

export function toCents(v: FormDataEntryValue | string | null | undefined): number {
  const n = parseFloat(String(v ?? "").replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function centsToInput(c: number | null | undefined) {
  return ((c ?? 0) / 100).toFixed(2);
}

/** Today's date (YYYY-MM-DD) in Sydney. */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

export function isISODate(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}

/** Monday of the week containing iso. */
export function weekStart(iso: string) {
  const d = new Date(iso + "T00:00:00Z");
  const dow = (d.getUTCDay() + 6) % 7;
  return addDays(iso, -dow);
}

export function fmtDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "-";
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-AU", { timeZone: "UTC", ...opts });
}

export function fmtDay(iso: string) {
  return fmtDate(iso, { weekday: "short", day: "numeric", month: "short" });
}

/** "today", "tomorrow", "on Tue 14 Jan" */
export function relDay(iso: string, from = today()) {
  const d = daysBetween(from, iso);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return "on " + fmtDate(iso, { weekday: "long", day: "numeric", month: "short" });
}

export function frequencyLabel(weeks: number) {
  if (!weeks) return "One-off";
  if (weeks === 1) return "Weekly";
  if (weeks === 2) return "Fortnightly";
  if (weeks === 4) return "Every 4 weeks";
  if (weeks % 52 === 0) return weeks === 52 ? "Yearly" : `Every ${weeks / 52} years`;
  if (weeks === 13) return "Quarterly";
  if (weeks === 26) return "6-monthly";
  return `Every ${weeks} weeks`;
}

export const FREQUENCIES = [0, 1, 2, 3, 4, 6, 8, 12, 13, 16, 26, 52];

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "bank", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "other", label: "Other" },
];

export const EXPENSE_CATEGORIES = ["Fuel", "Equipment", "Chemicals", "Vehicle", "Insurance", "Phone", "Advertising", "Wages", "Other"];

export type LineItem = { description: string; qty: number; unit_cents: number };

/** AU GST: prices are entered GST-inclusive. GST component = total / 11. */
export function totals(items: LineItem[], gstRegistered: boolean) {
  const total = items.reduce((s, i) => s + Math.round(i.qty * i.unit_cents), 0);
  const gst = gstRegistered ? Math.round(total / 11) : 0;
  return { total_cents: total, gst_cents: gst, subtotal_cents: total - gst };
}

export function fillTemplate(tpl: string, vars: Record<string, string>) {
  return tpl.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

/** Normalise an AU mobile for sms:/tel: links. */
export function phoneHref(phone: string) {
  return phone.replace(/[^\d+]/g, "");
}

export function smsHref(phone: string, body: string) {
  // "?&body=" works on both iOS and Android
  return `sms:${phoneHref(phone)}?&body=${encodeURIComponent(body)}`;
}

export function mapsHref(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/** Google Maps directions from current location through stops (max ~10 per link). */
export function routeHref(addresses: string[]) {
  const stops = addresses.filter(Boolean);
  if (!stops.length) return null;
  const dest = stops[stops.length - 1];
  const way = stops.slice(0, -1).slice(0, 9);
  let url = `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${encodeURIComponent(dest)}`;
  if (way.length) url += `&waypoints=${encodeURIComponent(way.join("|"))}`;
  return url;
}

export function fullAddress(c: { address: string; suburb: string; postcode: string }) {
  return [c.address, c.suburb, c.postcode].filter(Boolean).join(", ");
}

export function str(v: FormDataEntryValue | null | undefined) {
  return String(v ?? "").trim();
}

export function int(v: FormDataEntryValue | null | undefined, d = 0) {
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? n : d;
}
