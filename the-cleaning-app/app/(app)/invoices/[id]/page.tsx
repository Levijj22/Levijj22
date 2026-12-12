import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton, PrintButton, SmsLink, Submit } from "@/components/client";
import { DocView } from "@/components/Doc";
import { PaymentForm } from "@/components/PaymentForm";
import { Badge, PageHeader, Section } from "@/components/ui";
import { markInvoiceSent, voidInvoiceAction } from "@/lib/actions";
import { q, q1 } from "@/lib/db";
import { getSettings, type Customer, type Invoice } from "@/lib/data";
import { PAYMENT_METHODS, fillTemplate, firstName, fmtDate, int, money, today } from "@/lib/util";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inv = await q1<Invoice>(
    `SELECT i.*, COALESCE((SELECT SUM(p.amount_cents) FROM payments p WHERE p.invoice_id = i.id),0)::int AS paid_cents, i.sent_at::text AS sent_at
       FROM invoices i WHERE i.id = $1`, [int(id)]);
  if (!inv) notFound();
  const [s, c, payments] = await Promise.all([
    getSettings(),
    q1<Customer>(`SELECT * FROM customers WHERE id = $1`, [inv.customer_id]),
    q<{ id: number; amount_cents: number; method: string; date: string }>(`SELECT id, amount_cents, method, date FROM payments WHERE invoice_id = $1 ORDER BY date`, [inv.id]),
  ]);
  const owing = inv.total_cents - inv.paid_cents;
  const overdue = inv.status === "unpaid" && inv.due_date < today();
  const link = `/i/${inv.token}`;
  const body = fillTemplate(s.msg_invoice, { first: firstName(c!.name), name: c!.name, business: s.business_name, amount: money(owing) });
  const mailBody = body.replace("{link}", "(see link below)");

  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader title={`Invoice ${inv.number}`} back={`/customers/${inv.customer_id}`}
        sub={<><Badge status={overdue ? "overdue" : inv.status} /> {c!.name} {inv.sent_at ? `· sent ${fmtDate(inv.sent_at.slice(0, 10))}` : "· not sent yet"}</>}
        actions={<Link href={link} target="_blank" className="btn-secondary btn-sm">Customer view</Link>} />

      {inv.status !== "void" && (
        <Section title="Send">
          <div className="flex flex-wrap gap-2">
            {c!.phone && <SmsLink phone={c!.phone} body={body} linkPath={link} className="btn-primary btn-sm">Text invoice</SmsLink>}
            {c!.email && (
              <a className="btn-secondary btn-sm" href={`mailto:${c!.email}?subject=${encodeURIComponent(`Invoice ${inv.number} from ${s.business_name}`)}&body=${encodeURIComponent(mailBody)}`}>Email</a>
            )}
            <CopyButton text={link} label="Copy / share link" />
            <PrintButton className="btn-secondary btn-sm" />
            {!inv.sent_at && <form action={markInvoiceSent}><input type="hidden" name="id" value={inv.id} /><Submit className="btn-ghost btn-sm">Mark as sent</Submit></form>}
          </div>
        </Section>
      )}

      {inv.status === "unpaid" && (
        <Section title={`Record payment · ${money(owing)} owing`}>
          <PaymentForm customerId={inv.customer_id} invoiceId={inv.id} amount={owing} />
        </Section>
      )}

      {payments.length > 0 && (
        <Section title="Payments">
          <ul className="text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex justify-between py-1">
                <span>{fmtDate(p.date)} · {PAYMENT_METHODS.find((m) => m.value === p.method)?.label ?? p.method}</span><b>{money(p.amount_cents)}</b>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <DocView kind="invoice" s={s} c={c!} number={inv.number} issue={inv.issue_date} due={inv.due_date} items={inv.items}
        subtotal={inv.subtotal_cents} gst={inv.gst_cents} total={inv.total_cents} paid={inv.paid_cents} notes={inv.notes} />

      {inv.status !== "void" && (
        <form action={voidInvoiceAction}>
          <input type="hidden" name="id" value={inv.id} />
          <Submit className="btn-danger btn-sm" confirm="Void this invoice? Any payments on it become credit on the customer's account.">Void invoice</Submit>
        </form>
      )}
    </div>
  );
}
