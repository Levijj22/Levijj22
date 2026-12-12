import Link from "next/link";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { q } from "@/lib/db";
import { frequencyLabel, money } from "@/lib/util";

export const metadata = { title: "Quotes" };

export default async function QuotesPage() {
  const rows = await q<{ id: number; number: string; status: string; total_cents: number; frequency_weeks: number; name: string; created: string }>(
    `SELECT qt.id, qt.number, qt.status, qt.total_cents, qt.frequency_weeks, c.name, to_char(qt.created_at, 'DD Mon') AS created
       FROM quotes qt JOIN customers c ON c.id = qt.customer_id ORDER BY qt.id DESC LIMIT 200`);
  const open = rows.filter((r) => r.status === "draft" || r.status === "sent");
  return (
    <div>
      <PageHeader title="Quotes" sub={`${open.length} open · ${money(open.reduce((a, r) => a + r.total_cents, 0))}`} back="/more"
        actions={<Link href="/quotes/new" className="btn-primary">+ Quote</Link>} />
      {rows.length === 0 ? <Empty>No quotes yet. Send one and the customer can accept it from their phone.</Empty> : (
        <ul className="card divide-y divide-slate-100">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/quotes/${r.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                <div className="min-w-0">
                  <div className="truncate font-medium">{r.name}</div>
                  <div className="text-xs text-slate-500">{r.number} · {r.created} · {frequencyLabel(r.frequency_weeks)}</div>
                </div>
                <div className="shrink-0 text-right"><div className="font-semibold">{money(r.total_cents)}</div><Badge status={r.status} /></div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
