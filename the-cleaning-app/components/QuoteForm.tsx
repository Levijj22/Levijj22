import { saveQuote } from "@/lib/actions";
import type { Quote } from "@/lib/data";
import { FREQUENCIES, addDays, frequencyLabel, today } from "@/lib/util";
import { LineItems, Submit } from "./client";
import { Field } from "./ui";

export function QuoteForm({ quote, customers, pre, gst }: { quote?: Quote; customers: { id: number; name: string; suburb: string }[]; pre?: number; gst: boolean }) {
  return (
    <form action={saveQuote} className="card space-y-4 p-4">
      {quote && <input type="hidden" name="id" value={quote.id} />}
      <Field label="Customer">
        <select name="customer_id" className="input" defaultValue={quote?.customer_id ?? (pre || "")} required>
          <option value="" disabled>Choose…</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.suburb ? ` – ${c.suburb}` : ""}</option>)}
        </select>
      </Field>
      <LineItems initial={quote?.items} gst={gst} suggestions={["Window clean - external", "Window clean - internal & external", "Screens & tracks", "Gutter clean", "Solar panel clean", "Pressure wash"]} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="If accepted, repeat">
          <select name="frequency_weeks" className="input" defaultValue={quote?.frequency_weeks ?? 4}>
            {FREQUENCIES.map((f) => <option key={f} value={f}>{frequencyLabel(f)}</option>)}
          </select>
        </Field>
        <Field label="Start date"><input type="date" name="start_date" className="input" defaultValue={quote?.start_date ?? ""} /></Field>
        <Field label="Valid until"><input type="date" name="valid_until" className="input" defaultValue={quote?.valid_until ?? addDays(today(), 30)} /></Field>
      </div>
      <Field label="Notes (shown to customer)"><textarea name="notes" rows={3} className="input" defaultValue={quote?.notes} placeholder="Includes all external glass, frames and sills. Screens extra." /></Field>
      <Submit>{quote ? "Save quote" : "Create quote"}</Submit>
    </form>
  );
}
