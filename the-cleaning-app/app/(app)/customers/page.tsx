import Link from "next/link";
import { Empty, PageHeader } from "@/components/ui";
import { q } from "@/lib/db";
import { fmtDay, frequencyLabel, money } from "@/lib/util";

export const metadata = { title: "Customers" };

type Row = { id: number; name: string; address: string; suburb: string; area: string; phone: string; active: boolean;
  next_due: string | null; price_cents: number | null; frequency_weeks: number | null; balance: number };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; area?: string; archived?: string }> }) {
  const sp = await searchParams;
  const term = (sp.q ?? "").trim();
  const params: unknown[] = [sp.archived ? false : true];
  let where = `c.active = $1`;
  if (term) { params.push(`%${term}%`); where += ` AND (c.name ILIKE $${params.length} OR c.address ILIKE $${params.length} OR c.suburb ILIKE $${params.length} OR c.phone ILIKE $${params.length})`; }
  if (sp.area) { params.push(sp.area); where += ` AND c.area = $${params.length}`; }
  const rows = await q<Row>(
    `SELECT c.id, c.name, c.address, c.suburb, c.area, c.phone, c.active,
            (SELECT MIN(j.date) FROM jobs j WHERE j.customer_id = c.id AND j.status = 'scheduled') AS next_due,
            (SELECT SUM(s.price_cents)::int FROM services s WHERE s.customer_id = c.id AND s.active AND s.frequency_weeks > 0) AS price_cents,
            (SELECT MIN(s.frequency_weeks) FROM services s WHERE s.customer_id = c.id AND s.active AND s.frequency_weeks > 0) AS frequency_weeks,
            ((SELECT COALESCE(SUM(total_cents),0) FROM invoices WHERE customer_id = c.id AND status <> 'void')
             - (SELECT COALESCE(SUM(amount_cents),0) FROM payments WHERE customer_id = c.id))::int AS balance
       FROM customers c WHERE ${where} ORDER BY c.name LIMIT 500`,
    params,
  );
  const areas = await q<{ area: string; n: number }>(`SELECT area, COUNT(*)::int AS n FROM customers WHERE active AND area <> '' GROUP BY area ORDER BY area`);
  return (
    <div>
      <PageHeader title="Customers" sub={`${rows.length} ${sp.archived ? "archived" : "active"}`}
        actions={<Link href="/customers/new" className="btn-primary">+ New</Link>} />
      <form className="mb-3 flex gap-2">
        <input name="q" defaultValue={term} placeholder="Search name, address, phone…" className="input" />
        {sp.area && <input type="hidden" name="area" value={sp.area} />}
        <button className="btn-secondary">Search</button>
      </form>
      {areas.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          <Link href="/customers" className={`badge px-3 py-1 text-xs ${!sp.area ? "bg-brand-600 text-white" : "bg-white ring-1 ring-slate-300"}`}>All</Link>
          {areas.map((a) => (
            <Link key={a.area} href={`/customers?area=${encodeURIComponent(a.area)}`} className={`badge px-3 py-1 text-xs ${sp.area === a.area ? "bg-brand-600 text-white" : "bg-white ring-1 ring-slate-300"}`}>{a.area} ({a.n})</Link>
          ))}
        </div>
      )}
      {rows.length === 0 ? <Empty>No customers yet. <Link href="/customers/new" className="link">Add your first</Link></Empty> : (
        <ul className="card divide-y divide-slate-100">
          {rows.map((c) => (
            <li key={c.id}>
              <Link href={`/customers/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                <div className="min-w-0">
                  <div className="truncate font-medium">{c.name}</div>
                  <div className="truncate text-xs text-slate-500">{[c.address, c.suburb].filter(Boolean).join(", ") || c.phone}</div>
                </div>
                <div className="shrink-0 text-right text-xs">
                  {c.balance > 0 && <div className="font-semibold text-red-600">owes {money(c.balance)}</div>}
                  {c.balance < 0 && <div className="font-semibold text-emerald-600">credit {money(-c.balance)}</div>}
                  {c.next_due ? <div className="text-slate-600">next {fmtDay(c.next_due)}</div> : <div className="text-slate-400">nothing booked</div>}
                  {c.frequency_weeks ? <div className="text-slate-400">{frequencyLabel(c.frequency_weeks)} · {money(c.price_cents)}</div> : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 text-center">
        <Link className="link text-sm" href={sp.archived ? "/customers" : "/customers?archived=1"}>{sp.archived ? "Show active customers" : "Show archived customers"}</Link>
      </div>
    </div>
  );
}
