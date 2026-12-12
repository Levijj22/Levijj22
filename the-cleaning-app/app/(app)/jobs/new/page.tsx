import Link from "next/link";
import { Submit } from "@/components/client";
import { Field, PageHeader } from "@/components/ui";
import { q } from "@/lib/db";
import { saveService } from "@/lib/actions";
import { FREQUENCIES, frequencyLabel, int, isISODate, today } from "@/lib/util";

export const metadata = { title: "New job" };

export default async function NewJobPage({ searchParams }: { searchParams: Promise<{ customer?: string; d?: string }> }) {
  const sp = await searchParams;
  const customers = await q<{ id: number; name: string; suburb: string }>(`SELECT id, name, suburb FROM customers WHERE active ORDER BY name`);
  const pre = int(sp.customer);
  const date = isISODate(sp.d) ? sp.d : today();
  if (!customers.length) {
    return (
      <div>
        <PageHeader title="New job" back="/" />
        <p className="card p-6 text-sm">Add a customer first. <Link className="link" href="/customers/new">New customer</Link></p>
      </div>
    );
  }
  return (
    <div className="max-w-xl">
      <PageHeader title="New job" back={pre ? `/customers/${pre}` : "/"} sub="One-off or set it to repeat and it lands on your round automatically." />
      <form action={saveService} className="card space-y-4 p-4">
        <input type="hidden" name="back" value={`/?d=${date}`} />
        <Field label="Customer">
          <select name="customer_id" className="input" defaultValue={pre || ""} required>
            <option value="" disabled>Choose…</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.suburb ? ` – ${c.suburb}` : ""}</option>)}
          </select>
        </Field>
        <Field label="What"><input name="description" className="input" defaultValue="Window clean - external" list="svc" required /></Field>
        <datalist id="svc">
          <option value="Window clean - external" /><option value="Window clean - internal & external" /><option value="Screens & tracks" />
          <option value="Gutter clean" /><option value="Solar panel clean" /><option value="Pressure wash" />
        </datalist>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Price $ (inc GST)"><input name="price" className="input" inputMode="decimal" required /></Field>
          <Field label="Date"><input name="next_due" type="date" className="input" defaultValue={date} required /></Field>
        </div>
        <Field label="Repeat">
          <select name="frequency_weeks" className="input" defaultValue="0">
            {FREQUENCIES.map((f) => <option key={f} value={f}>{frequencyLabel(f)}</option>)}
          </select>
        </Field>
        <Field label="Notes"><input name="notes" className="input" /></Field>
        <Submit>Add to schedule</Submit>
      </form>
    </div>
  );
}
