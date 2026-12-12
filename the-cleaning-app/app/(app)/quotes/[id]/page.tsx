import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton, SmsLink, Submit } from "@/components/client";
import { DocView } from "@/components/Doc";
import { QuoteForm } from "@/components/QuoteForm";
import { Badge, PageHeader, Section } from "@/components/ui";
import { acceptQuoteManually, deleteQuote, markQuoteSent } from "@/lib/actions";
import { q, q1 } from "@/lib/db";
import { getSettings, type Customer, type Quote } from "@/lib/data";
import { fillTemplate, firstName, int, money } from "@/lib/util";

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const qt = await q1<Quote & { created: string }>(`SELECT *, to_char(created_at, 'YYYY-MM-DD') AS created FROM quotes WHERE id = $1`, [int(id)]);
  if (!qt) notFound();
  const [s, c, customers] = await Promise.all([
    getSettings(),
    q1<Customer>(`SELECT * FROM customers WHERE id = $1`, [qt.customer_id]),
    q<{ id: number; name: string; suburb: string }>(`SELECT id, name, suburb FROM customers WHERE active ORDER BY name`),
  ]);
  const link = `/q/${qt.token}`;
  const body = fillTemplate(s.msg_quote, { first: firstName(c!.name), name: c!.name, business: s.business_name, amount: money(qt.total_cents) });
  const open = qt.status === "draft" || qt.status === "sent";
  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader title={`Quote ${qt.number}`} back="/quotes" sub={<><Badge status={qt.status} /> {c!.name}{qt.accepted_name ? ` · accepted by ${qt.accepted_name}` : ""}</>}
        actions={<Link href={link} target="_blank" className="btn-secondary btn-sm">Customer view</Link>} />
      {open && (
        <Section title="Send">
          <div className="flex flex-wrap gap-2">
            {c!.phone && <SmsLink phone={c!.phone} body={body} linkPath={link} className="btn-primary btn-sm">Text quote</SmsLink>}
            {c!.email && <a className="btn-secondary btn-sm" href={`mailto:${c!.email}?subject=${encodeURIComponent(`Quote ${qt.number} from ${s.business_name}`)}&body=${encodeURIComponent(body.replace("{link}", "(link below)"))}`}>Email</a>}
            <CopyButton text={link} label="Copy / share link" />
            {qt.status === "draft" && <form action={markQuoteSent}><input type="hidden" name="id" value={qt.id} /><Submit className="btn-ghost btn-sm">Mark sent</Submit></form>}
            <form action={acceptQuoteManually}><input type="hidden" name="id" value={qt.id} /><Submit className="btn-success btn-sm" confirm="Mark accepted and book the work in?">Accepted by phone</Submit></form>
          </div>
        </Section>
      )}
      {qt.status === "accepted" && (
        <div className="card bg-emerald-50 p-4 text-sm text-emerald-800">
          Accepted and booked in. <Link className="link" href={`/customers/${qt.customer_id}`}>See it on {c!.name}&apos;s schedule →</Link>
        </div>
      )}
      <DocView kind="quote" s={s} c={c!} number={qt.number} issue={qt.created} items={qt.items} subtotal={qt.subtotal_cents} gst={qt.gst_cents}
        total={qt.total_cents} notes={qt.notes} frequency={qt.frequency_weeks} validUntil={qt.valid_until} />
      {open && (
        <details className="card p-4">
          <summary className="cursor-pointer font-semibold">Edit quote</summary>
          <div className="mt-3"><QuoteForm quote={qt} customers={customers} gst={s.gst_registered} /></div>
        </details>
      )}
      <form action={deleteQuote}><input type="hidden" name="id" value={qt.id} /><Submit className="btn-danger btn-sm" confirm="Delete this quote?">Delete quote</Submit></form>
    </div>
  );
}
