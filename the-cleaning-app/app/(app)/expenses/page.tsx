import { Submit } from "@/components/client";
import { Empty, Field, PageHeader, Section } from "@/components/ui";
import { addExpense, deleteExpense } from "@/lib/actions";
import { q } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { EXPENSE_CATEGORIES, fmtDate, money, today } from "@/lib/util";

export const metadata = { title: "Expenses" };

export default async function ExpensesPage() {
  const [s, rows] = await Promise.all([
    getSettings(),
    q<{ id: number; date: string; category: string; description: string; amount_cents: number; gst_cents: number }>(
      `SELECT id, date, category, description, amount_cents, gst_cents FROM expenses ORDER BY date DESC, id DESC LIMIT 200`),
  ]);
  const month = today().slice(0, 7);
  const thisMonth = rows.filter((r) => r.date.startsWith(month)).reduce((a, r) => a + r.amount_cents, 0);
  return (
    <div className="space-y-4">
      <PageHeader title="Expenses" sub={`${money(thisMonth)} this month`} back="/more" />
      <Section title="Add expense">
        <form action={addExpense} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          <Field label="Date"><input type="date" name="date" className="input" defaultValue={today()} /></Field>
          <Field label="Category">
            <select name="category" className="input">{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="What" className="col-span-2"><input name="description" className="input" placeholder="Fuel - Ampol" /></Field>
          <Field label="Amount $"><input name="amount" className="input" inputMode="decimal" required /></Field>
          <div className="flex flex-col justify-end gap-2">
            {s.gst_registered && <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="has_gst" value="1" defaultChecked /> Includes GST</label>}
            <Submit>Add</Submit>
          </div>
        </form>
      </Section>
      <Section title="Recent">
        {rows.length === 0 ? <Empty>No expenses logged.</Empty> : (
          <ul className="divide-y divide-slate-100 text-sm">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0"><div className="truncate">{r.description || r.category}</div><div className="text-xs text-slate-500">{fmtDate(r.date)} · {r.category}{r.gst_cents ? ` · GST ${money(r.gst_cents)}` : ""}</div></div>
                <div className="flex items-center gap-2"><b>{money(r.amount_cents)}</b>
                  <form action={deleteExpense}><input type="hidden" name="id" value={r.id} /><Submit className="btn-ghost btn-sm" confirm="Delete this expense?">✕</Submit></form></div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
