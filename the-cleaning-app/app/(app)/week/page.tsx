import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { ensureJobs } from "@/lib/data";
import { jobsBetween } from "@/lib/views";
import { addDays, fmtDate, isISODate, money, today, weekStart } from "@/lib/util";

export const metadata = { title: "Schedule" };

export default async function WeekPage({ searchParams }: { searchParams: Promise<{ start?: string; area?: string }> }) {
  const sp = await searchParams;
  const t = today();
  const start = weekStart(isISODate(sp.start) ? sp.start : t);
  const end = addDays(start, 6);
  await ensureJobs();
  const all = await jobsBetween(start, end);
  const areas = [...new Set(all.map((j) => j.area).filter(Boolean))].sort();
  const jobs = sp.area ? all.filter((j) => j.area === sp.area) : all;
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const total = jobs.reduce((a, j) => a + j.price_cents, 0);
  const qs = (extra: Record<string, string>) => "?" + new URLSearchParams({ start, ...(sp.area ? { area: sp.area } : {}), ...extra }).toString();

  return (
    <div>
      <PageHeader
        title="Schedule"
        sub={`${fmtDate(start, { day: "numeric", month: "short" })} – ${fmtDate(end)} · ${jobs.length} jobs · ${money(total)}`}
        actions={
          <>
            <Link className="btn-secondary btn-sm" href={qs({ start: addDays(start, -7) })}>‹ Prev</Link>
            <Link className="btn-secondary btn-sm" href={qs({ start: weekStart(t) })}>This week</Link>
            <Link className="btn-secondary btn-sm" href={qs({ start: addDays(start, 7) })}>Next ›</Link>
          </>
        }
      />
      {areas.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-2">
          <Link href={`?start=${start}`} className={`badge px-3 py-1 text-xs ${!sp.area ? "bg-brand-600 text-white" : "bg-white ring-1 ring-slate-300"}`}>All areas</Link>
          {areas.map((a) => (
            <Link key={a} href={`?start=${start}&area=${encodeURIComponent(a)}`} className={`badge px-3 py-1 text-xs ${sp.area === a ? "bg-brand-600 text-white" : "bg-white ring-1 ring-slate-300"}`}>{a}</Link>
          ))}
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {days.map((d) => {
          const dj = jobs.filter((j) => j.date === d);
          const val = dj.reduce((a, j) => a + j.price_cents, 0);
          return (
            <Link key={d} href={`/?d=${d}`} className={`card block p-3 hover:ring-brand-300 ${d === t ? "ring-2 ring-brand-500" : ""}`}>
              <div className="flex items-baseline justify-between">
                <div className="font-semibold">{fmtDate(d, { weekday: "long", day: "numeric", month: "short" })}</div>
                <div className="text-sm text-slate-500">{dj.length} · {money(val)}</div>
              </div>
              {dj.length === 0 ? (
                <div className="mt-2 text-sm text-slate-400">Free</div>
              ) : (
                <ul className="mt-2 space-y-1 text-sm">
                  {dj.slice(0, 8).map((j) => (
                    <li key={j.id} className="flex justify-between gap-2">
                      <span className={`truncate ${j.status === "done" ? "text-slate-400 line-through" : ""}`}>{j.name}<span className="text-slate-400"> · {j.suburb || j.area}</span></span>
                      <span className="shrink-0 text-slate-500">{money(j.price_cents)}</span>
                    </li>
                  ))}
                  {dj.length > 8 && <li className="text-slate-400">+{dj.length - 8} more</li>}
                </ul>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
