import "server-only";
import { supabaseAdmin } from "./supabase-admin";

export const LAB_TIME_ZONE = "America/Chicago";
const RETENTION_DAYS = 395; // about 13 months, as stated in the privacy policy
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// "2026-12-01" for a Date, in the lab's time zone
export function toDay(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: LAB_TIME_ZONE }).format(date);
}

function addDays(day: string, days: number) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Read ?from=&to= safely. Defaults to the last 30 days.
export function parseRange(from: unknown, to: unknown) {
  const today = toDay(new Date());
  let end = typeof to === "string" && DATE_RE.test(to) ? to : today;
  let start = typeof from === "string" && DATE_RE.test(from) ? from : addDays(end, -29);
  if (end > today) end = today;
  if (start > end) [start, end] = [end, start];
  return { from: start, to: end };
}

export function daysBetween(from: string, to: string) {
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  return days;
}

export function presetRange(days: number) {
  const to = toDay(new Date());
  return { from: addDays(to, -(days - 1)), to };
}

const params = (from: string, to: string) => ({ p_from: from, p_to: to, p_tz: LAB_TIME_ZONE });

export type Totals = {
  unique_visitors: number;
  visits: number;
  new_visitors: number;
  returning_visitors: number;
  return_visits: number;
  page_views: number;
};

export type DailyRow = {
  day: string;
  unique_visitors: number;
  visits: number;
  new_visitors: number;
  return_visits: number;
  page_views: number;
};

export type VisitorRow = {
  visitor_id: string;
  first_visit: string;
  last_visit: string;
  visits_in_range: number;
  return_visits_in_range: number;
  total_visits: number;
  page_views: number;
};

export async function getTotals(from: string, to: string): Promise<Totals> {
  const { data, error } = await supabaseAdmin.rpc("analytics_totals", params(from, to));
  if (error) throw new Error(`Analytics totals failed: ${error.message}`);
  const row = data?.[0] ?? {};
  return {
    unique_visitors: Number(row.unique_visitors ?? 0),
    visits: Number(row.visits ?? 0),
    new_visitors: Number(row.new_visitors ?? 0),
    returning_visitors: Number(row.returning_visitors ?? 0),
    return_visits: Number(row.return_visits ?? 0),
    page_views: Number(row.page_views ?? 0),
  };
}

// Every day in the range, with zeros for days without visits
export async function getDaily(from: string, to: string): Promise<DailyRow[]> {
  const { data, error } = await supabaseAdmin.rpc("analytics_daily", params(from, to));
  if (error) throw new Error(`Analytics daily failed: ${error.message}`);
  const byDay = new Map<string, DailyRow>();
  for (const r of data ?? []) {
    byDay.set(r.day, {
      day: r.day,
      unique_visitors: Number(r.unique_visitors),
      visits: Number(r.visits),
      new_visitors: Number(r.new_visitors),
      return_visits: Number(r.return_visits),
      page_views: Number(r.page_views),
    });
  }
  return daysBetween(from, to).map(
    (day) =>
      byDay.get(day) ?? {
        day,
        unique_visitors: 0,
        visits: 0,
        new_visitors: 0,
        return_visits: 0,
        page_views: 0,
      },
  );
}

// Visitors, most frequent first. `limit` = null loads all (for exports).
export async function getVisitors(from: string, to: string, limit: number | null): Promise<VisitorRow[]> {
  const pageSize = 1000; // Supabase returns at most 1000 rows per request
  const rows: VisitorRow[] = [];
  for (let start = 0; ; start += pageSize) {
    const end = limit === null ? start + pageSize - 1 : Math.min(start + pageSize, limit) - 1;
    const { data, error } = await supabaseAdmin
      .rpc("analytics_visitors", params(from, to))
      .range(start, end);
    if (error) throw new Error(`Analytics visitors failed: ${error.message}`);
    for (const r of data ?? []) {
      rows.push({
        visitor_id: r.visitor_id,
        first_visit: r.first_visit,
        last_visit: r.last_visit,
        visits_in_range: Number(r.visits_in_range),
        return_visits_in_range: Number(r.return_visits_in_range),
        total_visits: Number(r.total_visits),
        page_views: Number(r.page_views),
      });
    }
    const got = data?.length ?? 0;
    if (got < end - start + 1 || (limit !== null && rows.length >= limit)) break;
  }
  return rows;
}

export async function getTopPages(from: string, to: string) {
  const { data, error } = await supabaseAdmin.rpc("analytics_pages", params(from, to));
  if (error) throw new Error(`Analytics pages failed: ${error.message}`);
  return (data ?? []).map((r: { landing_path: string; visits: number }) => ({
    path: r.landing_path,
    visits: Number(r.visits),
  }));
}

// Delete visits older than the retention period
export async function purgeOldVisits() {
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 86400 * 1000).toISOString();
  const { error } = await supabaseAdmin
    .from("analytics_visits")
    .delete()
    .lt("started_at", cutoff);
  if (error) console.error("Analytics purge failed:", error.message);
}

// A short, readable label for an anonymous ID
export const shortId = (id: string) => id.slice(0, 8);
