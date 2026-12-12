import Link from "next/link";
import {
  completeJobAction, moveJobAction, reorderJob, skipJobAction, undoJobAction,
} from "@/lib/actions";
import type { JobRow } from "@/lib/views";
import { fillTemplate, firstName, frequencyLabel, fullAddress, mapsHref, money, phoneHref, fmtDay } from "@/lib/util";
import { Badge } from "./ui";
import { SmsLink, Submit } from "./client";

export function JobCard({ job, index, total, onWay, invoiceMsg, business, showDate = false }: {
  job: JobRow; index?: number; total?: number; onWay: string; invoiceMsg: string; business: string; showDate?: boolean;
}) {
  const addr = fullAddress(job);
  const vars = { first: firstName(job.name), name: job.name, business, amount: money(job.price_cents) };
  const done = job.status === "done";
  return (
    <div className={`card p-3 ${done ? "opacity-80" : ""}`}>
      <div className="flex items-start gap-3">
        {index !== undefined && (
          <div className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${done ? "bg-emerald-100 text-emerald-700" : "bg-brand-100 text-brand-700"}`}>
            {done ? "✓" : index + 1}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link href={`/jobs/${job.id}`} className="font-semibold text-slate-900 hover:underline">{job.name}</Link>
            {job.area && <span className="badge bg-slate-100 text-slate-600">{job.area}</span>}
            {showDate && <span className="badge bg-slate-100 text-slate-600">{fmtDay(job.date)}</span>}
            {done && <Badge status={job.invoice_status === "paid" ? "paid" : "done"} label={job.invoice_status === "paid" ? "Paid" : "Done"} />}
          </div>
          {addr && <a href={mapsHref(addr)} target="_blank" className="block truncate text-sm text-slate-500 hover:text-brand-600">{addr}</a>}
          <div className="mt-0.5 text-sm text-slate-700">
            {job.description} · <b>{money(job.price_cents)}</b>
            {job.frequency_weeks ? <span className="text-slate-400"> · {frequencyLabel(job.frequency_weeks)}</span> : null}
          </div>
          {job.access_notes && <div className="mt-1 rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-800">🔑 {job.access_notes}</div>}
          {job.notes && <div className="mt-1 text-xs text-slate-500">📝 {job.notes}</div>}
        </div>
        {!done && index !== undefined && total !== undefined && (
          <div className="flex shrink-0 flex-col">
            <form action={reorderJob}><input type="hidden" name="id" value={job.id} /><input type="hidden" name="dir" value="up" />
              <button className="btn-ghost btn-sm px-2" disabled={index === 0} aria-label="Move up">▲</button></form>
            <form action={reorderJob}><input type="hidden" name="id" value={job.id} /><input type="hidden" name="dir" value="down" />
              <button className="btn-ghost btn-sm px-2" disabled={index === total - 1} aria-label="Move down">▼</button></form>
          </div>
        )}
      </div>

      {!done ? (
        <div className="mt-3 space-y-2">
          <form action={completeJobAction} className="grid grid-cols-3 gap-2">
            <input type="hidden" name="id" value={job.id} />
            <Submit className="btn-success btn-sm py-2.5" name="pay" value="">✓ Done</Submit>
            <Submit className="btn-secondary btn-sm py-2.5" name="pay" value="cash">✓ + Cash</Submit>
            <Submit className="btn-secondary btn-sm py-2.5" name="pay" value="bank">✓ + Bank</Submit>
          </form>
          <div className="flex flex-wrap items-center gap-2">
            {job.phone && <a className="btn-secondary btn-sm" href={`tel:${phoneHref(job.phone)}`}>Call</a>}
            {job.phone && <SmsLink phone={job.phone} body={fillTemplate(onWay, vars)}>On my way</SmsLink>}
            <form action={skipJobAction}><input type="hidden" name="id" value={job.id} />
              <Submit className="btn-ghost btn-sm" confirm={`Skip this visit for ${job.name}? ${job.frequency_weeks ? "The next one will be booked as normal." : ""}`}>Skip</Submit></form>
            <form action={moveJobAction} className="ml-auto flex items-center gap-1">
              <input type="hidden" name="id" value={job.id} />
              <input type="date" name="date" defaultValue={job.date} className="input w-auto py-1 text-xs" aria-label="Move to date" />
              <Submit className="btn-ghost btn-sm">Move</Submit>
            </form>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {job.invoice_id && (
            <>
              <Link className="btn-secondary btn-sm" href={`/invoices/${job.invoice_id}`}>Invoice {job.invoice_number}</Link>
              {job.phone && job.invoice_status !== "paid" && (
                <SmsLink phone={job.phone} body={fillTemplate(invoiceMsg, vars)} linkPath={`/i/${job.invoice_token}`}>Text invoice</SmsLink>
              )}
            </>
          )}
          <form action={undoJobAction} className="ml-auto"><input type="hidden" name="id" value={job.id} />
            <Submit className="btn-ghost btn-sm" confirm="Undo this job? Its invoice and any payment allocation will be reversed.">Undo</Submit></form>
        </div>
      )}
    </div>
  );
}
