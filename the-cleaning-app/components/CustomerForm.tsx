import { saveCustomer } from "@/lib/actions";
import type { Customer } from "@/lib/data";
import { FREQUENCIES, frequencyLabel, today } from "@/lib/util";
import { Submit } from "./client";
import { Field } from "./ui";

export function CustomerForm({ c, areas }: { c?: Customer; areas: string[] }) {
  return (
    <form action={saveCustomer} className="space-y-4">
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="card space-y-3 p-4">
        <Field label="Name"><input name="name" className="input" defaultValue={c?.name} required autoFocus={!c} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Mobile"><input name="phone" type="tel" className="input" defaultValue={c?.phone} /></Field>
          <Field label="Email"><input name="email" type="email" className="input" defaultValue={c?.email} /></Field>
        </div>
        <Field label="Street address"><input name="address" className="input" defaultValue={c?.address} autoComplete="street-address" /></Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Suburb" className="col-span-2"><input name="suburb" className="input" defaultValue={c?.suburb} /></Field>
          <Field label="Postcode"><input name="postcode" className="input" inputMode="numeric" defaultValue={c?.postcode} /></Field>
        </div>
        <Field label="Round / area (groups your schedule)">
          <input name="area" className="input" defaultValue={c?.area} list="areas" placeholder="e.g. North - Tuesdays" />
          <datalist id="areas">{areas.map((a) => <option key={a} value={a} />)}</datalist>
        </Field>
        <Field label="Access notes (shown on every job)"><input name="access_notes" className="input" defaultValue={c?.access_notes} placeholder="Gate code 1234, beware of dog" /></Field>
        <Field label="Private notes"><textarea name="notes" rows={2} className="input" defaultValue={c?.notes} /></Field>
      </div>
      {!c && (
        <div className="card space-y-3 p-4">
          <div>
            <h2 className="font-semibold">Regular clean (optional)</h2>
            <p className="muted">Fill this in and they&apos;re on your round straight away.</p>
          </div>
          <Field label="Service"><input name="svc_description" className="input" defaultValue="Window clean - external" /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Price $"><input name="svc_price" className="input" inputMode="decimal" placeholder="0.00" /></Field>
            <Field label="Every">
              <select name="svc_frequency" className="input" defaultValue="4">
                {FREQUENCIES.map((f) => <option key={f} value={f}>{frequencyLabel(f)}</option>)}
              </select>
            </Field>
            <Field label="First visit"><input name="svc_next_due" type="date" className="input" defaultValue={today()} /></Field>
          </div>
        </div>
      )}
      <Submit>{c ? "Save changes" : "Add customer"}</Submit>
    </form>
  );
}
