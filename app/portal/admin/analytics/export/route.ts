import { requireAdmin } from "@/app/lib/admin";
import { getDaily, getVisitors, parseRange, shortId } from "@/app/lib/analytics";

function csvCell(value: string | number) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(header: string[], rows: (string | number)[][]) {
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}

// Download a CSV report (admins only): ?type=daily|visitors&from=&to=
export async function GET(request: Request) {
  await requireAdmin();

  const url = new URL(request.url);
  const { from, to } = parseRange(url.searchParams.get("from"), url.searchParams.get("to"));
  const type = url.searchParams.get("type") === "visitors" ? "visitors" : "daily";

  let csv: string;
  if (type === "daily") {
    const daily = await getDaily(from, to);
    csv = toCsv(
      ["date", "unique_visitors", "visits", "first_visits", "return_visits", "page_views"],
      daily.map((d) => [d.day, d.unique_visitors, d.visits, d.new_visitors, d.return_visits, d.page_views]),
    );
  } else {
    const visitors = await getVisitors(from, to, null);
    csv = toCsv(
      ["visitor", "first_visit_ever", "last_visit", "visits_in_range", "return_visits_in_range", "total_visits_ever", "page_views_in_range"],
      visitors.map((v) => [
        shortId(v.visitor_id),
        v.first_visit,
        v.last_visit,
        v.visits_in_range,
        v.return_visits_in_range,
        v.total_visits,
        v.page_views,
      ]),
    );
  }

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kgrc-analytics-${type}-${from}-to-${to}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
