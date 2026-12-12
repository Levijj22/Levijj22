import { LineItems, Submit } from "@/components/client";
import { Field, PageHeader } from "@/components/ui";
import { createInvoiceAction } from "@/lib/actions";
import { q } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { int, today } from "@/lib/util";

export const metadata = { title: "New invoice" };

export default async function NewInvoice({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const sp = await searchParams;
  const pre = int(sp.customer);
  const [s, customers] = await Promise.all([
    getSettings(),
    q<{ id: number; name: string; suburb: string }>(`SELECT id, name, suburb FROM customers WHERE active ORDER BY name`),
  ]);
  return (
    <div className="max-w-2xl">
      <PageHeader title="New invoice" back={pre ? `/customers/${pre}` : "/invoices"} sub="Jobs you tick off are invoiced automatically - this is for extras." />
      <form action={createInvoiceAction} className="card space-y-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Customer">
            <select name="customer_id" className="input" defaultValue={pre || ""} required>
              <option value="" disabled>Choose…</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.suburb ? ` – ${c.suburb}` : ""}</option>)}
            </select>
          </Field>
          <Field label="Invoice date"><input type="date" name="issue_date" className="input" defaultValue={today()} /></Field>
        </div>
        <LineItems gst={s.gst_registered} suggestions={["Window clean - external", "Window clean - internal", "Screens & tracks", "Gutter clean", "Solar panel clean"]} />
        <Field label="Notes (shown on invoice)"><textarea name="notes" rows={2} className="input" /></Field>
        <Submit>Create invoice</Submit>
      </form>
    </div>
  );
}
