import Link from "next/link";
import { requireAdmin } from "@/app/lib/admin";
import {
  getDaily,
  getTopPages,
  getTotals,
  getVisitors,
  parseRange,
  presetRange,
  purgeOldVisits,
  shortId,
  LAB_TIME_ZONE,
} from "@/app/lib/analytics";

const panel =
  "rounded-2xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-5 sm:p-6 backdrop-blur-xl";
const field =
  "rounded-lg border border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-3 py-2 text-sm outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/15";
const subtle = "text-black/55 dark:text-white/55";

const number = new Intl.NumberFormat("en-US");
const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: LAB_TIME_ZONE,
  });

export default async function AnalyticsPage({
  searchParams,
}: PageProps<"/portal/admin/analytics">) {
  await requireAdmin();
  const params = await searchParams;
  const { from, to } = parseRange(params.from, params.to);

  let data;
  try {
    await purgeOldVisits();
    const [totals, daily, visitors, pages] = await Promise.all([
      getTotals(from, to),
      getDaily(from, to),
      getVisitors(from, to, 20),
      getTopPages(from, to),
    ]);
    data = { totals, daily, visitors, pages };
  } catch (error) {
    console.error(error);
    data = null;
  }

  const presets = [7, 30, 90, 365].map((days) => ({ days, ...presetRange(days) }));
  const exportUrl = (type: string) =>
    `/portal/admin/analytics/export?type=${type}&from=${from}&to=${to}`;

  return (
    <div className="relative min-h-screen px-4 py-12 sm:px-8 sm:py-16 text-black dark:text-white">
      <div className="absolute inset-0 -z-10 h-full w-full bg-white dark:bg-black bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:14px_24px]">
        <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-fuchsia-400 opacity-20 blur-[100px]" />
      </div>

      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href="/portal/admin" className={`text-sm underline underline-offset-4 ${subtle}`}>
              Back to requests
            </Link>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Visitor analytics
            </h1>
            <p className={`mt-2 max-w-2xl ${subtle}`}>
              Visitors who accepted the cookie banner, counted anonymously. Days
              follow New Orleans time.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={exportUrl("daily")} className="rounded-lg border border-black/15 dark:border-white/15 px-4 py-2 text-sm font-semibold transition hover:bg-black/5 dark:hover:bg-white/10">
              Export daily CSV
            </a>
            <a href={exportUrl("visitors")} className="rounded-lg border border-black/15 dark:border-white/15 px-4 py-2 text-sm font-semibold transition hover:bg-black/5 dark:hover:bg-white/10">
              Export visitors CSV
            </a>
          </div>
        </header>

        {/* Date range filter */}
        <form method="get" className={`${panel} flex flex-wrap items-end gap-3`}>
          <label className="flex flex-col gap-1 text-sm font-medium">
            From
            <input type="date" name="from" defaultValue={from} max={to} className={field} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            To
            <input type="date" name="to" defaultValue={to} className={field} />
          </label>
          <button className="rounded-lg bg-gradient-to-r from-red-500 to-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90">
            Apply
          </button>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            {presets.map((p) => {
              const active = p.from === from && p.to === to;
              return (
                <Link
                  key={p.days}
                  href={`/portal/admin/analytics?from=${p.from}&to=${p.to}`}
                  className={`rounded-full border px-3 py-1.5 text-sm transition ${
                    active
                      ? "border-red-500/50 bg-red-500/10 font-semibold"
                      : "border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10"
                  }`}
                >
                  Last {p.days === 365 ? "year" : `${p.days} days`}
                </Link>
              );
            })}
          </div>
        </form>

        {!data ? (
          <p role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
            Analytics isn&apos;t set up yet. Run <code>supabase/analytics.sql</code> in
            the Supabase SQL Editor, then reload this page.
          </p>
        ) : (
          <>
            {/* Headline numbers */}
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: "Unique visitors", value: data.totals.unique_visitors, note: `${number.format(data.totals.new_visitors)} visiting for the first time` },
                { label: "Visits", value: data.totals.visits, note: `${number.format(data.totals.page_views)} pages viewed` },
                { label: "Returning visitors", value: data.totals.returning_visitors, note: "came back at least once" },
                { label: "Return visits", value: data.totals.return_visits, note: data.totals.unique_visitors ? `${(data.totals.visits / data.totals.unique_visitors).toFixed(1)} visits per visitor` : "no visitors yet" },
              ].map((tile) => (
                <div key={tile.label} className={panel}>
                  <p className={`text-sm ${subtle}`}>{tile.label}</p>
                  <p className="mt-1 text-3xl font-semibold tabular-nums">{number.format(tile.value)}</p>
                  <p className={`mt-1 text-xs ${subtle}`}>{tile.note}</p>
                </div>
              ))}
            </section>

            {/* Visits per day */}
            <section className={panel}>
              <h2 className="text-lg font-semibold">Visits per day</h2>
              <DailyBars daily={data.daily} />
              <details className="mt-4">
                <summary className={`cursor-pointer text-sm ${subtle}`}>Show as a table</summary>
                <div className="mt-3 max-h-80 overflow-auto">
                  <table className="w-full text-left text-sm tabular-nums">
                    <thead className={subtle}>
                      <tr>
                        <th className="py-1.5 pr-4 font-medium">Date</th>
                        <th className="py-1.5 pr-4 font-medium">Visitors</th>
                        <th className="py-1.5 pr-4 font-medium">Visits</th>
                        <th className="py-1.5 pr-4 font-medium">Return visits</th>
                        <th className="py-1.5 font-medium">Page views</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.daily.map((d) => (
                        <tr key={d.day} className="border-t border-black/5 dark:border-white/10">
                          <td className="py-1.5 pr-4">{dayLabel(d.day)}</td>
                          <td className="py-1.5 pr-4">{d.unique_visitors}</td>
                          <td className="py-1.5 pr-4">{d.visits}</td>
                          <td className="py-1.5 pr-4">{d.return_visits}</td>
                          <td className="py-1.5">{d.page_views}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </section>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              {/* Most frequent visitors */}
              <section className={panel}>
                <h2 className="text-lg font-semibold">Most frequent visitors</h2>
                <p className={`mt-1 text-sm ${subtle}`}>
                  Anonymous IDs. The same person on another device or browser counts separately.
                </p>
                {data.visitors.length === 0 ? (
                  <p className={`mt-4 text-sm ${subtle}`}>No visits in this period.</p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm tabular-nums">
                      <thead className={subtle}>
                        <tr>
                          <th className="py-1.5 pr-4 font-medium">Visitor</th>
                          <th className="py-1.5 pr-4 font-medium">Visits</th>
                          <th className="py-1.5 pr-4 font-medium">Returns</th>
                          <th className="py-1.5 pr-4 font-medium">First visit</th>
                          <th className="py-1.5 font-medium">Last visit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.visitors.map((v) => (
                          <tr key={v.visitor_id} className="border-t border-black/5 dark:border-white/10">
                            <td className="py-1.5 pr-4 font-mono text-xs">{shortId(v.visitor_id)}</td>
                            <td className="py-1.5 pr-4">{v.visits_in_range}</td>
                            <td className="py-1.5 pr-4">{v.return_visits_in_range}</td>
                            <td className="py-1.5 pr-4 whitespace-nowrap">{dateTime(v.first_visit)}</td>
                            <td className="py-1.5 whitespace-nowrap">{dateTime(v.last_visit)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Where visits start */}
              <section className={panel}>
                <h2 className="text-lg font-semibold">First page of each visit</h2>
                {data.pages.length === 0 ? (
                  <p className={`mt-4 text-sm ${subtle}`}>No visits in this period.</p>
                ) : (
                  <ul className="mt-4 space-y-2 text-sm">
                    {data.pages.map((p: { path: string; visits: number }) => (
                      <li key={p.path} className="flex justify-between gap-4 border-t border-black/5 dark:border-white/10 pt-2">
                        <span className="truncate">{p.path}</span>
                        <span className="tabular-nums">{number.format(p.visits)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <p className={`text-xs ${subtle}`}>
              A visit ends after 30 minutes without activity. A return visit is
              any visit that isn&apos;t the visitor&apos;s first. Visitors who
              decline cookies aren&apos;t counted, and data older than 13 months
              is deleted automatically.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

// Simple bar chart: one bar per day, height = visits
function DailyBars({ daily }: { daily: { day: string; visits: number; unique_visitors: number }[] }) {
  const max = Math.max(1, ...daily.map((d) => d.visits));
  const gap = daily.length > 60 ? "gap-px" : "gap-0.5";
  return (
    <div className="mt-4">
      <div className={`flex h-48 items-end ${gap} border-b border-black/15 dark:border-white/20`} role="img" aria-label="Visits per day">
        {daily.map((d) => (
          <div
            key={d.day}
            title={`${dayLabel(d.day)}: ${d.visits} visits, ${d.unique_visitors} visitors`}
            className="group flex h-full min-w-0 flex-1 items-end"
          >
            <div
              className="w-full rounded-t-[4px] bg-red-500 transition-opacity group-hover:opacity-70 dark:bg-red-400"
              style={{ height: `${(d.visits / max) * 100}%`, minHeight: d.visits ? 2 : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-black/55 dark:text-white/55">
        <span>{dayLabel(daily[0].day)}</span>
        <span>Max {max} visits/day</span>
        <span>{dayLabel(daily[daily.length - 1].day)}</span>
      </div>
    </div>
  );
}
