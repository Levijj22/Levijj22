import { Submit } from "@/components/client";
import { AddUserForm, ChangePasswordForm } from "@/components/UserForms";
import { Field, PageHeader, Section } from "@/components/ui";
import { deleteUserAction, saveSettings } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { getSettings } from "@/lib/data";

export const metadata = { title: "Settings" };

const TEMPLATES = [
  { key: "msg_reminder", label: "Reminder (day before)", vars: "{first} {name} {business} {when} {amount}" },
  { key: "msg_on_way", label: "On my way", vars: "{first} {name} {business}" },
  { key: "msg_invoice", label: "Invoice", vars: "{first} {name} {business} {amount} {link}" },
  { key: "msg_quote", label: "Quote", vars: "{first} {name} {business} {amount} {link}" },
  { key: "msg_overdue", label: "Overdue chaser", vars: "{first} {name} {business} {amount} {link}" },
] as const;

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; welcome?: string }> }) {
  const sp = await searchParams;
  const me = await requireUser();
  const [s, users] = await Promise.all([getSettings(), q<{ id: number; name: string; email: string; role: string }>(`SELECT id, name, email, role FROM users ORDER BY id`)]);
  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader title="Settings" back="/more" />
      {sp.welcome && <div className="card bg-brand-50 p-4 text-sm text-brand-900"><b>You&apos;re in.</b> Add your ABN and bank details so invoices are ready to send, then add your first customer.</div>}
      {sp.saved && <div className="card bg-emerald-50 p-3 text-sm text-emerald-800">Saved.</div>}

      <form action={saveSettings} className="space-y-4">
        <input type="hidden" name="_flags" value="1" />
        <Section title="Business">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Business name"><input name="business_name" className="input" defaultValue={s.business_name} /></Field>
            <Field label="ABN"><input name="abn" className="input" defaultValue={s.abn} inputMode="numeric" /></Field>
            <Field label="Phone"><input name="phone" className="input" defaultValue={s.phone} /></Field>
            <Field label="Email"><input name="email" className="input" defaultValue={s.email} /></Field>
            <Field label="Address (on invoices)" className="sm:col-span-2"><input name="address" className="input" defaultValue={s.address} /></Field>
          </div>
        </Section>
        <Section title="Invoicing">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="gst_registered" defaultChecked={s.gst_registered} /> Registered for GST (prices include 10% GST, invoices say &quot;Tax Invoice&quot;)</label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="auto_invoice" defaultChecked={s.auto_invoice} /> Create an invoice automatically when a job is ticked off</label>
            <Field label="Payment terms (days)"><input name="payment_terms_days" type="number" min={0} className="input" defaultValue={s.payment_terms_days} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Invoice prefix"><input name="invoice_prefix" className="input" defaultValue={s.invoice_prefix} /></Field>
              <Field label="Quote prefix"><input name="quote_prefix" className="input" defaultValue={s.quote_prefix} /></Field>
            </div>
          </div>
        </Section>
        <Section title="Bank details (shown on invoices)">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Account name"><input name="bank_name" className="input" defaultValue={s.bank_name} /></Field>
            <Field label="PayID (optional)"><input name="payid" className="input" defaultValue={s.payid} /></Field>
            <Field label="BSB"><input name="bsb" className="input" defaultValue={s.bsb} inputMode="numeric" /></Field>
            <Field label="Account number"><input name="account_number" className="input" defaultValue={s.account_number} inputMode="numeric" /></Field>
          </div>
        </Section>
        <Section title="Text message templates">
          <div className="space-y-3">
            {TEMPLATES.map((t) => (
              <Field key={t.key} label={t.label}>
                <textarea name={t.key} rows={2} className="input" defaultValue={s[t.key]} />
                <span className="mt-1 block text-[11px] text-slate-400">Placeholders: {t.vars}</span>
              </Field>
            ))}
          </div>
        </Section>
        <div className="sticky bottom-20 md:bottom-4"><Submit className="btn-primary w-full shadow-lg">Save settings</Submit></div>
      </form>

      <Section title="Logins">
        <ul className="mb-3 divide-y divide-slate-100 text-sm">
          {users.map((u) => (
            <li key={u.id} className="flex items-center justify-between py-2">
              <span>{u.name} <span className="text-slate-500">· {u.email} · {u.role}</span></span>
              {u.id !== me.id && <form action={deleteUserAction}><input type="hidden" name="id" value={u.id} /><Submit className="btn-ghost btn-sm" confirm={`Remove ${u.name}'s login?`}>Remove</Submit></form>}
            </li>
          ))}
        </ul>
        <AddUserForm />
      </Section>
      <Section title="Your password"><ChangePasswordForm /></Section>
    </div>
  );
}
