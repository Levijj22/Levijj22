import { notFound } from "next/navigation";
import { PrintButton } from "@/components/client";
import { DocView } from "@/components/Doc";
import { q1 } from "@/lib/db";
import { getSettings, type Customer, type Invoice } from "@/lib/data";

export const metadata = { title: "Invoice", robots: { index: false } };

export default async function PublicInvoice({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = await q1<Invoice>(
    `SELECT i.*, COALESCE((SELECT SUM(p.amount_cents) FROM payments p WHERE p.invoice_id = i.id),0)::int AS paid_cents
       FROM invoices i WHERE i.token = $1 AND i.status <> 'void'`, [token]);
  if (!inv) notFound();
  const [s, c] = await Promise.all([getSettings(), q1<Customer>(`SELECT * FROM customers WHERE id = $1`, [inv.customer_id])]);
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      {inv.status === "paid" && <div className="card bg-emerald-50 p-3 text-center font-semibold text-emerald-700">Paid - thank you!</div>}
      <DocView kind="invoice" s={s} c={c!} number={inv.number} issue={inv.issue_date} due={inv.due_date} items={inv.items}
        subtotal={inv.subtotal_cents} gst={inv.gst_cents} total={inv.total_cents} paid={inv.paid_cents} notes={inv.notes} />
      <div className="no-print text-center"><PrintButton /></div>
    </main>
  );
}
