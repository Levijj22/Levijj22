import Link from "next/link";
import { JobCard } from "@/components/JobCard";
import { Empty, Stat } from "@/components/ui";
import { q1 } from "@/lib/db";
import { ensureJobs, getSettings } from "@/lib/data";
import { jobsOn, overdueJobs } from "@/lib/views";
import { addDays, fmtDate, fullAddress, isISODate, money, routeHref, today } from "@/lib/util";

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const sp = await searchParams;
  const t = today();
  const d = isISODate(sp.d) ? sp.d : t;
  await ensureJobs();
  const [s, jobs, overdue, owed, tomorrowCount] = await Promise.all([
    getSettings(),
    jobsOn(d),
    d === t ? overdueJobs(t) : Promise.resolve([]),
    q1<{ owed: number; overdue: number }>(
      `SELECT COALESCE(SUM(i.total_cents - COALESCE((SELECT SUM(p.amount_cents) FROM payments p WHERE p.invoice_id = i.id),0)),0)::int AS owed,
              COALESCE(SUM(CASE WHEN i.due_date < $1 THEN i.total_cents - COALESCE((SELECT SUM(p.amount_cents) FROM payments p WHERE p.invoice_id = i.id),0) ELSE 0 END),0)::int AS overdue
         FROM invoices i WHERE i.status = 'unpaid'`, [t]),
    q1<{ n: number }>(`SELECT COUNT(*)::int AS n FROM jobs WHERE date = $1 AND status = 'scheduled' AND NOT reminder_sent`, [addDays(t, 1)]),
  ]);
  const todo = jobs.filter((j) => j.status === "scheduled");
  const done = jobs.filter((j) => j.status === "done");
  const value = jobs.reduce((a, j) => a + j.price_cents, 0);
  const doneValue = done.reduce((a, j) => a + j.price_cents, 0);
  const route = routeHref(todo.map((j) => fullAddress(j)));
  const label = d === t ? "Today" : d === addDays(t, 1) ? "Tomorrow" : d === addDays(t, -1) ? "Yesterday" : fmtDate(d, { weekday: "long" });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link href={`/?d=${addDays(d, -1)}`} className="btn-secondary btn-sm" aria-label="Previous day">‹</Link>
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight">{label}</h1>
          <div className="muted">{fmtDate(d, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</div>
        </div>
        <Link href={`/?d=${addDays(d, 1)}`} className="btn-secondary btn-sm" aria-label="Next day">›</Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Jobs" value={`${done.length}/${jobs.length}`} />
        <Stat label="Day value" value={money(value)} />
        <Stat label="Done so far" value={money(doneValue)} tone="good" />
        <Stat label="Owed to you" value={money(owed?.owed)} tone={owed?.overdue ? "bad" : "default"} href="/invoices?f=unpaid" />
      </div>

      <div className="flex flex-wrap gap-2">
        {route && <a href={route} target="_blank" className="btn-primary">Start route in Maps</a>}
        <Link href="/jobs/new" className="btn-secondary">+ Add job</Link>
        {d === t && (tomorrowCount?.n ?? 0) > 0 && (
          <Link href={`/messages?d=${addDays(t, 1)}`} className="btn-secondary">Text tomorrow&apos;s reminders ({tomorrowCount!.n})</Link>
        )}
        {d !== t && <Link href="/" className="btn-ghost">Back to today</Link>}
      </div>

      {overdue.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-red-600">Missed / overdue ({overdue.length})</h2>
          <div className="space-y-2">
            {overdue.map((j) => (
              <JobCard key={j.id} job={j} showDate onWay={s.msg_on_way} invoiceMsg={s.msg_invoice} business={s.business_name} />
            ))}
          </div>
        </div>
      )}

      <div>
        {overdue.length > 0 && <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">{label}</h2>}
        {jobs.length === 0 ? (
          <Empty>
            Nothing booked. {d === t ? "Enjoy the coffee." : ""} <Link href="/jobs/new" className="link">Add a job</Link>
          </Empty>
        ) : (
          <div className="space-y-2">
            {[...todo, ...done].map((j, i) => (
              <JobCard key={j.id} job={j} index={i} total={todo.length} onWay={s.msg_on_way} invoiceMsg={s.msg_invoice} business={s.business_name} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
