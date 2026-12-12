import Link from "next/link";
import { Badge, Empty, PageHeader, Stat } from "@/components/ui";
import { invoiceList } from "@/lib/views";
import { fmtDate, money, today } from "@/lib/util";

export const metadata = { title: "Money" };

const FILTERS = [
  { key: "unpaid", label: "Unpaid" },
  { key: "overdue", label: "Overdue" },
  { key: "paid", label: "Paid" },
  { key: "all", label: "All" },
];

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const sp = await searchParams;
  const f = FILTERS.some((x) => x.key === sp.f) ? sp.f! : "unpaid";
  const t = today();
  const where = { unpaid: [`i.status = 'unpaid'`, []], overdue: [`i.status = 'unpaid' AND i.due_date < $1`, [t]], paid: [`i.status = 'paid'`, []], all: [`TRUE`, []] }[f] as [string, unknown[]];
  const [rows, unpaid] = await Promise.all([invoiceList(where[0], where[1]), invoiceList(`i.status = 'unpaid'`, [], 1000)]);
  const owed = unpaid.reduce((a, i) => a + i.total_cents - i.paid_cents, 0);
  const overdue = unpaid.filter((i) => i.due_date < t).reduce((a, i) => a + i.total_cents - i.paid_cents, 0);
  return (
    <div>
      <PageHeader title="Money" actions={<><Link href="/invoices/new" className="btn-primary">+ Invoice</Link><Link href="/reports" className="btn-secondary">Reports</Link></>} />
      <div className="mb-4 grid grid-cols-2 gap-3">
        <Stat label="Owed to you" value={money(owed)} href="/invoices?f=unpaid" />
        <Stat label="Overdue" value={money(overdue)} tone={overdue ? "bad" : "default"} href="/invoices?f=overdue" />
      </div>
      <div className="mb-3 flex gap-2">
        {FILTERS.map((x) => (
          <Link key={x.key} href={`/invoices?f=${x.key}`} className={`badge px-3 py-1 text-xs ${f === x.key ? "bg-brand-600 text-white" : "bg-white ring-1 ring-slate-300"}`}>{x.label}</Link>
        ))}
      </div>
      {rows.length === 0 ? <Empty>Nothing here.</Empty> : (
        <ul className="card divide-y divide-slate-100">
          {rows.map((i) => {
            const od = i.status === "unpaid" && i.due_date < t;
            return (
              <li key={i.id}>
                <Link href={`/invoices/${i.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{i.name}</div>
                    <div className="text-xs text-slate-500">{i.number} · {fmtDate(i.issue_date)}{i.status === "unpaid" ? ` · due ${fmtDate(i.due_date)}` : ""}{i.sent_at ? " · sent" : ""}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-semibold">{money(i.status === "unpaid" ? i.total_cents - i.paid_cents : i.total_cents)}</div>
                    <Badge status={od ? "overdue" : i.status} />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
