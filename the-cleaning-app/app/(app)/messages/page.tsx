import Link from "next/link";
import { SmsLink, Submit } from "@/components/client";
import { Empty, PageHeader, Section } from "@/components/ui";
import { markReminderSent } from "@/lib/actions";
import { getSettings } from "@/lib/data";
import { invoiceList, jobsOn } from "@/lib/views";
import { addDays, fillTemplate, firstName, fmtDate, isISODate, money, relDay, today } from "@/lib/util";

export const metadata = { title: "Messages" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const sp = await searchParams;
  const t = today();
  const d = isISODate(sp.d) ? sp.d : addDays(t, 1);
  const [s, jobs, overdue] = await Promise.all([
    getSettings(),
    jobsOn(d),
    invoiceList(`i.status = 'unpaid' AND i.due_date < $1`, [t]),
  ]);
  const todo = jobs.filter((j) => j.status === "scheduled");
  return (
    <div className="space-y-4">
      <PageHeader title="Messages" sub="Tap to open a pre-filled text on your phone." back="/more" />
      <Section title={`Reminders for ${fmtDate(d, { weekday: "long", day: "numeric", month: "short" })}`}
        actions={<div className="flex gap-1"><Link className="btn-ghost btn-sm" href={`?d=${addDays(d, -1)}`}>‹</Link><Link className="btn-ghost btn-sm" href={`?d=${addDays(d, 1)}`}>›</Link></div>}>
        {todo.length === 0 ? <Empty>No jobs booked that day.</Empty> : (
          <ul className="divide-y divide-slate-100">
            {todo.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <div className="font-medium">{j.name} {j.reminder_sent && <span className="badge bg-emerald-100 text-emerald-700">sent</span>}</div>
                  <div className="text-xs text-slate-500">{j.phone || "no mobile on file"}</div>
                </div>
                <div className="flex gap-2">
                  {j.phone && <SmsLink phone={j.phone} body={fillTemplate(s.msg_reminder, { first: firstName(j.name), name: j.name, business: s.business_name, when: relDay(d, t), amount: money(j.price_cents) })}>Text</SmsLink>}
                  {!j.reminder_sent && (
                    <form action={markReminderSent}><input type="hidden" name="id" value={j.id} /><Submit className="btn-ghost btn-sm">Mark sent</Submit></form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title={`Overdue invoices (${overdue.length})`}>
        {overdue.length === 0 ? <Empty>Nobody owes you anything overdue. Rare. Enjoy it.</Empty> : (
          <ul className="divide-y divide-slate-100">
            {overdue.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <Link href={`/invoices/${i.id}`} className="font-medium hover:underline">{i.name}</Link>
                  <div className="text-xs text-slate-500">{i.number} · {money(i.total_cents - i.paid_cents)} · due {fmtDate(i.due_date)}</div>
                </div>
                {i.phone && <SmsLink phone={i.phone} linkPath={`/i/${i.token}`} body={fillTemplate(s.msg_overdue, { first: firstName(i.name), name: i.name, business: s.business_name, amount: money(i.total_cents - i.paid_cents) })}>Chase</SmsLink>}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
