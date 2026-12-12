import { recordPaymentAction } from "@/lib/actions";
import { PAYMENT_METHODS, centsToInput, today } from "@/lib/util";
import { Submit } from "./client";

export function PaymentForm({ customerId, invoiceId, amount }: { customerId: number; invoiceId?: number; amount: number }) {
  return (
    <form action={recordPaymentAction} className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      <input type="hidden" name="customer_id" value={customerId} />
      {invoiceId && <input type="hidden" name="invoice_id" value={invoiceId} />}
      <input name="amount" className="input" inputMode="decimal" defaultValue={amount > 0 ? centsToInput(amount) : ""} placeholder="Amount $" required aria-label="Amount" />
      <select name="method" className="input" defaultValue="bank" aria-label="Method">
        {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
      </select>
      <input name="date" type="date" className="input" defaultValue={today()} aria-label="Date" />
      <input name="note" className="input" placeholder="Note" aria-label="Note" />
      <Submit className="btn-success col-span-2 sm:col-span-1">Record payment</Submit>
    </form>
  );
}
