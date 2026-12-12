import { notFound } from "next/navigation";
import { DocView } from "@/components/Doc";
import { QuoteResponse } from "@/components/QuoteResponse";
import { q1 } from "@/lib/db";
import { getSettings, type Customer, type Quote } from "@/lib/data";
import { today } from "@/lib/util";

export const metadata = { title: "Quote", robots: { index: false } };

export default async function PublicQuote({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const qt = await q1<Quote & { created: string }>(`SELECT *, to_char(created_at, 'YYYY-MM-DD') AS created FROM quotes WHERE token = $1`, [token]);
  if (!qt) notFound();
  const [s, c] = await Promise.all([getSettings(), q1<Customer>(`SELECT * FROM customers WHERE id = $1`, [qt.customer_id])]);
  const expired = qt.valid_until && qt.valid_until < today();
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <DocView kind="quote" s={s} c={c!} number={qt.number} issue={qt.created} items={qt.items} subtotal={qt.subtotal_cents} gst={qt.gst_cents}
        total={qt.total_cents} notes={qt.notes} frequency={qt.frequency_weeks} validUntil={qt.valid_until} />
      {qt.status === "accepted" ? (
        <div className="card bg-emerald-50 p-5 text-center font-semibold text-emerald-700">Accepted by {qt.accepted_name}. Thanks!</div>
      ) : qt.status === "declined" ? (
        <div className="card p-5 text-center text-slate-600">This quote was declined.</div>
      ) : expired ? (
        <div className="card p-5 text-center text-slate-600">This quote has expired - give {s.business_name} a call{s.phone ? ` on ${s.phone}` : ""} for an updated one.</div>
      ) : (
        <QuoteResponse token={qt.token} business={s.business_name} />
      )}
    </main>
  );
}
