import { PageHeader, Section, Stat } from "@/components/ui";
import { q, q1 } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { money, today } from "@/lib/util";

export const metadata = { title: "Reports" };

function quarterStart(iso: string) {
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7));
  const qm = Math.floor((m - 1) / 3) * 3 + 1;
  return `${y}-${String(qm).padStart(2, "0")}-01`;
}

export default async function ReportsPage() {
  const t = today();
  const m0 = Number(t.slice(0, 4)) * 12 + Number(t.slice(5, 7)) - 1 - 11;
  const from = `${Math.floor(m0 / 12)}-${String((m0 % 12) + 1).padStart(2, "0")}-01`;
  const qs = quarterStart(t);
  const [s, months, round, bas, jobsDone] = await Promise.all([
    getSettings(),
    q<{ m: string; invoiced: number; received: number; expenses: number }>(
      `WITH m AS (SELECT to_char(d, 'YYYY-MM') AS m FROM generate_series($1::date, $2::date, interval '1 month') d)
       SELECT m.m,
         (SELECT COALESCE(SUM(total_cents),0) FROM invoices WHERE status <> 'void' AND substr(issue_date,1,7) = m.m)::int AS invoiced,
         (SELECT COALESCE(SUM(amount_cents),0) FROM payments WHERE substr(date,1,7) = m.m)::int AS received,
         (SELECT COALESCE(SUM(amount_cents),0) FROM expenses WHERE substr(date,1,7) = m.m)::int AS expenses
       FROM m ORDER BY m.m DESC`, [from, t]),
    q<{ area: string; customers: number; monthly: number }>(
      `SELECT COALESCE(NULLIF(c.area,''),'(no area)') AS area, COUNT(DISTINCT c.id)::int AS customers,
              ROUND(SUM(s.price_cents * 52.0 / 12 / s.frequency_weeks))::int AS monthly
         FROM services s JOIN customers c ON c.id = s.customer_id
        WHERE s.active AND c.active AND s.frequency_weeks > 0 GROUP BY 1 ORDER BY 3 DESC`),
    q1<{ sales: number; gst_sales: number; gst_purchases: number }>(
      `SELECT (SELECT COALESCE(SUM(total_cents),0) FROM invoices WHERE status <> 'void' AND issue_date >= $1)::int AS sales,
              (SELECT COALESCE(SUM(gst_cents),0) FROM invoices WHERE status <> 'void' AND issue_date >= $1)::int AS gst_sales,
              (SELECT COALESCE(SUM(gst_cents),0) FROM expenses WHERE date >= $1)::int AS gst_purchases`, [qs]),
    q1<{ n: number }>(`SELECT COUNT(*)::int AS n FROM jobs WHERE status = 'done' AND substr(date,1,7) = $1`, [t.slice(0, 7)]),
  ]);
  const roundTotal = round.reduce((a, r) => a + r.monthly, 0);
  const cur = months[0];
  const ym = (m: string) => new Date(m + "-01T00:00:00Z").toLocaleDateString("en-AU", { month: "short", year: "2-digit", timeZone: "UTC" });
  return (
    <div className="space-y-4">
      <PageHeader title="Reports" back="/more" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Received this month" value={money(cur?.received)} tone="good" />
        <Stat label="Expenses this month" value={money(cur?.expenses)} />
        <Stat label="Profit this month" value={money((cur?.received ?? 0) - (cur?.expenses ?? 0))} />
        <Stat label="Jobs done this month" value={jobsDone?.n ?? 0} />
      </div>

      <Section title={`Round value · ${money(roundTotal)}/month`}>
        <p className="muted mb-2">What your regular customers are worth on average per month, by area.</p>
        <table className="w-full text-sm">
          <tbody>
            {round.map((r) => (
              <tr key={r.area} className="border-b border-slate-100"><td className="py-2">{r.area}</td><td className="py-2 text-right text-slate-500">{r.customers} {r.customers === 1 ? "customer" : "customers"}</td><td className="py-2 text-right font-semibold">{money(r.monthly)}</td></tr>
            ))}
          </tbody>
        </table>
      </Section>

      {s.gst_registered && (
        <Section title="BAS helper · this quarter so far">
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div><div className="label">G1 Total sales</div><div className="text-lg font-bold">{money(bas?.sales)}</div></div>
            <div><div className="label">1A GST on sales</div><div className="text-lg font-bold">{money(bas?.gst_sales)}</div></div>
            <div><div className="label">1B GST on purchases</div><div className="text-lg font-bold">{money(bas?.gst_purchases)}</div></div>
          </div>
          <p className="muted mt-2">Accruals basis (by invoice date). Net GST payable: <b>{money((bas?.gst_sales ?? 0) - (bas?.gst_purchases ?? 0))}</b>. Check with your accountant before lodging.</p>
        </Section>
      )}

      <Section title="Last 12 months">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="py-2">Month</th><th className="py-2 text-right">Invoiced</th><th className="py-2 text-right">Received</th><th className="py-2 text-right">Expenses</th><th className="py-2 text-right">Profit</th>
            </tr></thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.m} className="border-b border-slate-100">
                  <td className="py-2">{ym(m.m)}</td><td className="py-2 text-right">{money(m.invoiced)}</td><td className="py-2 text-right">{money(m.received)}</td>
                  <td className="py-2 text-right">{money(m.expenses)}</td><td className={`py-2 text-right font-semibold ${m.received - m.expenses < 0 ? "text-red-600" : ""}`}>{money(m.received - m.expenses)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
