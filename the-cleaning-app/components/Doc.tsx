import type { Settings } from "@/lib/data";
import type { LineItem } from "@/lib/util";
import { fmtDate, frequencyLabel, fullAddress, money } from "@/lib/util";

type Party = { name: string; address: string; suburb: string; postcode: string; email: string; phone: string };

export function DocView({ kind, s, c, number, issue, due, items, subtotal, gst, total, paid, notes, frequency, validUntil }: {
  kind: "invoice" | "quote"; s: Settings; c: Party; number: string; issue: string; due?: string | null; items: LineItem[];
  subtotal: number; gst: number; total: number; paid?: number; notes?: string; frequency?: number; validUntil?: string | null;
}) {
  const title = kind === "quote" ? "Quote" : s.gst_registered ? "Tax Invoice" : "Invoice";
  const balance = total - (paid ?? 0);
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 bg-brand-600 p-5 text-white">
        <div>
          <div className="text-xl font-bold">{s.business_name}</div>
          <div className="text-sm opacity-90">
            {s.abn && <div>ABN {s.abn}</div>}
            {s.phone && <div>{s.phone}</div>}
            {s.email && <div>{s.email}</div>}
            {s.address && <div>{s.address}</div>}
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold uppercase tracking-wide">{title}</div>
          <div className="text-sm opacity-90">#{number}</div>
        </div>
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-2">
        <div>
          <div className="label">{kind === "quote" ? "Prepared for" : "Bill to"}</div>
          <div className="font-semibold">{c.name}</div>
          <div className="text-sm text-slate-600">{fullAddress(c)}</div>
          {c.email && <div className="text-sm text-slate-600">{c.email}</div>}
        </div>
        <div className="text-sm sm:text-right">
          <div><span className="text-slate-500">Date:</span> {fmtDate(issue)}</div>
          {due && <div><span className="text-slate-500">Due:</span> {fmtDate(due)}</div>}
          {validUntil && <div><span className="text-slate-500">Valid until:</span> {fmtDate(validUntil)}</div>}
          {kind === "quote" && frequency !== undefined && <div><span className="text-slate-500">Frequency:</span> {frequencyLabel(frequency)}</div>}
        </div>
      </div>
      <div className="px-5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="py-2">Description</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Price</th><th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i, k) => (
              <tr key={k} className="border-b border-slate-100">
                <td className="py-2 pr-2">{i.description}</td>
                <td className="py-2 text-right">{i.qty}</td>
                <td className="py-2 text-right">{money(i.unit_cents)}</td>
                <td className="py-2 text-right">{money(Math.round(i.qty * i.unit_cents))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ml-auto mt-3 w-full max-w-xs space-y-1 pb-5 text-sm">
          {s.gst_registered && (
            <>
              <div className="flex justify-between"><span className="text-slate-500">Subtotal (ex GST)</span><span>{money(subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">GST</span><span>{money(gst)}</span></div>
            </>
          )}
          <div className="flex justify-between text-base font-bold"><span>Total{s.gst_registered ? " (inc GST)" : ""}</span><span>{money(total)}</span></div>
          {kind === "invoice" && (paid ?? 0) > 0 && (
            <>
              <div className="flex justify-between text-emerald-700"><span>Paid</span><span>−{money(paid)}</span></div>
              <div className="flex justify-between text-base font-bold"><span>Balance due</span><span>{money(balance)}</span></div>
            </>
          )}
        </div>
      </div>
      {notes && <div className="whitespace-pre-wrap border-t border-slate-100 px-5 py-3 text-sm text-slate-600">{notes}</div>}
      {kind === "invoice" && (s.bsb || s.account_number || s.payid) && balance > 0 && (
        <div className="border-t border-slate-100 bg-slate-50 px-5 py-4 text-sm">
          <div className="label">How to pay</div>
          {s.bank_name && <div>Account name: <b>{s.bank_name}</b></div>}
          {s.bsb && <div>BSB: <b>{s.bsb}</b></div>}
          {s.account_number && <div>Account: <b>{s.account_number}</b></div>}
          {s.payid && <div>PayID: <b>{s.payid}</b></div>}
          <div>Reference: <b>{number}</b></div>
        </div>
      )}
    </div>
  );
}
