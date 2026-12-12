import Link from "next/link";
import { notFound } from "next/navigation";
import { SmsLink, Submit } from "@/components/client";
import { PaymentForm } from "@/components/PaymentForm";
import { Badge, Empty, Field, PageHeader, Section } from "@/components/ui";
import { deletePaymentAction, resumeService, saveService, stopService } from "@/lib/actions";
import { q, q1 } from "@/lib/db";
import { customerBalance, getSettings, type Customer, type Service } from "@/lib/data";
import { invoiceList, jobsForCustomer } from "@/lib/views";
import {
  FREQUENCIES, PAYMENT_METHODS, centsToInput, fillTemplate, firstName, fmtDate, fmtDay, frequencyLabel, fullAddress, int, mapsHref, money, phoneHref, today,
} from "@/lib/util";

function ServiceForm({ customerId, s }: { customerId: number; s?: Service }) {
  return (
    <form action={saveService} className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-6">
      <input type="hidden" name="customer_id" value={customerId} />
      {s && <input type="hidden" name="id" value={s.id} />}
      <Field label="Service" className="col-span-2"><input name="description" className="input" defaultValue={s?.description ?? "Window clean - external"} required /></Field>
      <Field label="Price $"><input name="price" className="input" inputMode="decimal" defaultValue={s ? centsToInput(s.price_cents) : ""} required /></Field>
      <Field label="Every">
        <select name="frequency_weeks" className="input" defaultValue={s?.frequency_weeks ?? 4}>
          {FREQUENCIES.map((f) => <option key={f} value={f}>{frequencyLabel(f)}</option>)}
        </select>
      </Field>
      <Field label={s ? "Next visit" : "First visit"}><input name="next_due" type="date" className="input" defaultValue={s?.next_due ?? today()} /></Field>
      <div className="flex items-end"><Submit className="btn-primary w-full">{s ? "Save" : "Add"}</Submit></div>
    </form>
  );
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = int(raw);
  const c = await q1<Customer>(`SELECT * FROM customers WHERE id = $1`, [id]);
  if (!c) notFound();
  const [s, services, jobs, invoices, payments, quotes, balance] = await Promise.all([
    getSettings(),
    q<Service>(`SELECT * FROM services WHERE customer_id = $1 ORDER BY active DESC, id`, [id]),
    jobsForCustomer(id),
    invoiceList(`i.customer_id = $1`, [id], 50),
    q<{ id: number; amount_cents: number; method: string; date: string; note: string; number: string | null }>(
      `SELECT p.id, p.amount_cents, p.method, p.date, p.note, i.number FROM payments p LEFT JOIN invoices i ON i.id = p.invoice_id
        WHERE p.customer_id = $1 ORDER BY p.date DESC, p.id DESC LIMIT 50`, [id]),
    q<{ id: number; number: string; status: string; total_cents: number; created_at: string }>(
      `SELECT id, number, status, total_cents, created_at::text FROM quotes WHERE customer_id = $1 ORDER BY id DESC`, [id]),
    customerBalance(id),
  ]);
  const addr = fullAddress(c);
  const upcoming = jobs.filter((j) => j.status === "scheduled").sort((a, b) => a.date.localeCompare(b.date));
  const history = jobs.filter((j) => j.status !== "scheduled");
  const vars = { first: firstName(c.name), name: c.name, business: s.business_name, amount: money(balance) };
  const methodLabel = (m: string) => PAYMENT_METHODS.find((x) => x.value === m)?.label ?? m;

  return (
    <div className="space-y-4">
      <PageHeader title={c.name} back="/customers"
        sub={<>{c.area && <span className="badge mr-1 bg-slate-100 text-slate-600">{c.area}</span>}{!c.active && <Badge status="void" label="Archived" />}</>}
        actions={<Link href={`/customers/${c.id}/edit`} className="btn-secondary btn-sm">Edit</Link>} />

      <div className="grid gap-4 md:grid-cols-3">
        <Section className="md:col-span-2">
          <div className="space-y-1 text-sm">
            {addr && <a href={mapsHref(addr)} target="_blank" className="block text-slate-700 hover:text-brand-600">📍 {addr}</a>}
            {c.phone && <div>📱 {c.phone}</div>}
            {c.email && <div>✉️ {c.email}</div>}
            {c.access_notes && <div className="rounded-lg bg-amber-50 px-2 py-1 text-amber-800">🔑 {c.access_notes}</div>}
            {c.notes && <div className="whitespace-pre-wrap text-slate-500">{c.notes}</div>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {c.phone && <a className="btn-secondary btn-sm" href={`tel:${phoneHref(c.phone)}`}>Call</a>}
            {c.phone && <SmsLink phone={c.phone} body={`Hi ${firstName(c.name)}, `}>Text</SmsLink>}
            {c.email && <a className="btn-secondary btn-sm" href={`mailto:${c.email}`}>Email</a>}
            <Link className="btn-secondary btn-sm" href={`/jobs/new?customer=${c.id}`}>+ Job</Link>
            <Link className="btn-secondary btn-sm" href={`/quotes/new?customer=${c.id}`}>+ Quote</Link>
            <Link className="btn-secondary btn-sm" href={`/invoices/new?customer=${c.id}`}>+ Invoice</Link>
          </div>
        </Section>
        <Section title="Balance">
          <div className={`text-3xl font-bold ${balance > 0 ? "text-red-600" : balance < 0 ? "text-emerald-600" : "text-slate-900"}`}>
            {balance < 0 ? `${money(-balance)} credit` : money(balance)}
          </div>
          <div className="muted">{balance > 0 ? "owing" : balance < 0 ? "paid in advance" : "all square"}</div>
          {balance > 0 && c.phone && (
            <div className="mt-2"><SmsLink phone={c.phone} body={fillTemplate(s.msg_overdue, vars).replace(/\s*Details: \{link\}\.?/, "")}>Text a reminder</SmsLink></div>
          )}
        </Section>
      </div>

      <Section title="Regular work">
        {services.length === 0 && <p className="muted mb-2">No services yet - add one and it lands on the round.</p>}
        <ul className="divide-y divide-slate-100">
          {services.map((sv) => (
            <li key={sv.id} className="py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className={`font-medium ${sv.active ? "" : "text-slate-400 line-through"}`}>{sv.description}</div>
                  <div className="text-xs text-slate-500">
                    {money(sv.price_cents)} · {frequencyLabel(sv.frequency_weeks)}
                    {sv.active && sv.next_due && <> · next {fmtDay(sv.next_due)}</>}
                    {!sv.active && " · stopped"}
                  </div>
                </div>
                <div className="flex gap-2">
                  {sv.active ? (
                    <form action={stopService}><input type="hidden" name="id" value={sv.id} /><Submit className="btn-ghost btn-sm" confirm="Stop this service? Upcoming visit is removed.">Stop</Submit></form>
                  ) : (
                    <form action={resumeService}><input type="hidden" name="id" value={sv.id} /><Submit className="btn-ghost btn-sm">Resume</Submit></form>
                  )}
                </div>
              </div>
              {sv.active && (
                <details className="mt-1">
                  <summary className="cursor-pointer text-xs text-brand-600">Edit</summary>
                  <ServiceForm customerId={c.id} s={sv} />
                </details>
              )}
            </li>
          ))}
        </ul>
        <details className="mt-2" open={services.length === 0}>
          <summary className="cursor-pointer text-sm font-medium text-brand-600">+ Add service</summary>
          <ServiceForm customerId={c.id} />
        </details>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title="Upcoming">
          {upcoming.length === 0 ? <Empty>Nothing booked.</Empty> : (
            <ul className="divide-y divide-slate-100 text-sm">
              {upcoming.map((j) => (
                <li key={j.id} className="flex justify-between py-2">
                  <Link href={`/jobs/${j.id}`} className="hover:underline">{fmtDay(j.date)} · {j.description}</Link>
                  <span>{money(j.price_cents)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="History">
          {history.length === 0 ? <Empty>No completed jobs yet.</Empty> : (
            <ul className="divide-y divide-slate-100 text-sm">
              {history.slice(0, 12).map((j) => (
                <li key={j.id} className="flex items-center justify-between gap-2 py-2">
                  <Link href={`/jobs/${j.id}`} className="truncate hover:underline">{fmtDate(j.date)} · {j.description}</Link>
                  <span className="flex shrink-0 items-center gap-2"><Badge status={j.status} />{money(j.price_cents)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Invoices" actions={<Link href={`/invoices/new?customer=${c.id}`} className="btn-ghost btn-sm">+ New</Link>}>
        {invoices.length === 0 ? <Empty>No invoices yet.</Empty> : (
          <ul className="divide-y divide-slate-100 text-sm">
            {invoices.map((i) => {
              const overdue = i.status === "unpaid" && i.due_date < today();
              return (
                <li key={i.id} className="flex items-center justify-between gap-2 py-2">
                  <Link href={`/invoices/${i.id}`} className="hover:underline">{i.number} · {fmtDate(i.issue_date)}</Link>
                  <span className="flex items-center gap-2"><Badge status={overdue ? "overdue" : i.status} />{money(i.total_cents)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section title="Payments">
        <PaymentForm customerId={c.id} amount={Math.max(0, balance)} />
        {payments.length > 0 && (
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                <span>{fmtDate(p.date)} · {methodLabel(p.method)}{p.number ? ` · ${p.number}` : " · credit"}{p.note ? ` · ${p.note}` : ""}</span>
                <span className="flex items-center gap-2">
                  <b>{money(p.amount_cents)}</b>
                  <form action={deletePaymentAction}><input type="hidden" name="id" value={p.id} /><Submit className="btn-ghost btn-sm" confirm="Delete this payment?">✕</Submit></form>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {quotes.length > 0 && (
        <Section title="Quotes">
          <ul className="divide-y divide-slate-100 text-sm">
            {quotes.map((x) => (
              <li key={x.id} className="flex justify-between py-2">
                <Link href={`/quotes/${x.id}`} className="hover:underline">{x.number}</Link>
                <span className="flex items-center gap-2"><Badge status={x.status} />{money(x.total_cents)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
