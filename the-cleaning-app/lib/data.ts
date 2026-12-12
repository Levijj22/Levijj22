import "server-only";
import { randomBytes } from "node:crypto";
import { q, q1 } from "./db";
import { addDays, today, totals, type LineItem } from "./util";

export type Settings = {
  business_name: string; abn: string; phone: string; email: string; address: string;
  gst_registered: boolean; bank_name: string; bsb: string; account_number: string; payid: string;
  payment_terms_days: number; auto_invoice: boolean;
  invoice_prefix: string; next_invoice_number: number; quote_prefix: string; next_quote_number: number;
  msg_reminder: string; msg_on_way: string; msg_invoice: string; msg_quote: string; msg_overdue: string;
};

export type Customer = {
  id: number; name: string; phone: string; email: string; address: string; suburb: string; postcode: string;
  area: string; access_notes: string; notes: string; active: boolean;
};

export type Service = {
  id: number; customer_id: number; description: string; price_cents: number; frequency_weeks: number;
  next_due: string | null; active: boolean; notes: string;
};

export type Job = {
  id: number; customer_id: number; service_id: number | null; description: string; price_cents: number;
  date: string; sort_order: number; status: string; notes: string; reminder_sent: boolean; invoice_id: number | null;
};

export type Invoice = {
  id: number; number: string; customer_id: number; issue_date: string; due_date: string; items: LineItem[];
  subtotal_cents: number; gst_cents: number; total_cents: number; status: string; notes: string; token: string;
  paid_cents: number; sent_at: string | null;
};

export type Quote = {
  id: number; number: string; customer_id: number; items: LineItem[]; subtotal_cents: number; gst_cents: number;
  total_cents: number; frequency_weeks: number; start_date: string | null; valid_until: string | null; status: string;
  notes: string; token: string; accepted_name: string | null; service_id: number | null;
};

export function newToken() {
  return randomBytes(18).toString("base64url");
}

export async function getSettings(): Promise<Settings> {
  return (await q1<Settings>(`SELECT * FROM settings WHERE id = 1`))!;
}

async function nextNumber(kind: "invoice" | "quote"): Promise<string> {
  const col = kind === "invoice" ? "next_invoice_number" : "next_quote_number";
  const pre = kind === "invoice" ? "invoice_prefix" : "quote_prefix";
  for (;;) {
    const r = await q1<{ prefix: string; n: number }>(
      `UPDATE settings SET ${col} = ${col} + 1 WHERE id = 1 RETURNING ${pre} AS prefix, ${col} - 1 AS n`,
    );
    const num = `${r!.prefix}${r!.n}`;
    const table = kind === "invoice" ? "invoices" : "quotes";
    const clash = await q1(`SELECT 1 FROM ${table} WHERE number = $1`, [num]);
    if (!clash) return num;
  }
}

/** Make sure every active recurring/one-off service has exactly one open visit on the schedule. */
export async function ensureJobs() {
  await q(
    `INSERT INTO jobs (customer_id, service_id, description, price_cents, date)
     SELECT s.customer_id, s.id, s.description, s.price_cents, s.next_due
       FROM services s JOIN customers c ON c.id = s.customer_id
      WHERE s.active AND c.active AND s.next_due IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM jobs j WHERE j.service_id = s.id AND j.status = 'scheduled')
     ON CONFLICT (service_id) WHERE status = 'scheduled' DO NOTHING`,
  );
}

// ---------- invoices & payments ----------

export async function refreshInvoiceStatuses(customerId: number) {
  await q(
    `UPDATE invoices i SET status = CASE
        WHEN i.status = 'void' THEN 'void'
        WHEN (SELECT COALESCE(SUM(p.amount_cents), 0) FROM payments p WHERE p.invoice_id = i.id) >= i.total_cents THEN 'paid'
        ELSE 'unpaid' END
      WHERE i.customer_id = $1`,
    [customerId],
  );
}

/** Apply any unallocated payments (credit) to the customer's oldest unpaid invoices. */
export async function allocateCredit(customerId: number) {
  const credits = await q<{ id: number; amount_cents: number; method: string; date: string; note: string }>(
    `SELECT id, amount_cents, method, date, note FROM payments
      WHERE customer_id = $1 AND invoice_id IS NULL ORDER BY date, id`,
    [customerId],
  );
  if (credits.length) {
    const invs = await q<{ id: number; owing: number }>(
      `SELECT i.id, (i.total_cents - COALESCE((SELECT SUM(p.amount_cents) FROM payments p WHERE p.invoice_id = i.id), 0))::int AS owing
         FROM invoices i WHERE i.customer_id = $1 AND i.status <> 'void'
        ORDER BY i.issue_date, i.id`,
      [customerId],
    );
    for (const c of credits) {
      let left = c.amount_cents;
      for (const inv of invs) {
        if (left <= 0) break;
        if (inv.owing <= 0) continue;
        const take = Math.min(left, inv.owing);
        if (take === left) {
          await q(`UPDATE payments SET invoice_id = $1 WHERE id = $2`, [inv.id, c.id]);
        } else {
          await q(
            `INSERT INTO payments (customer_id, invoice_id, amount_cents, method, date, note) VALUES ($1,$2,$3,$4,$5,$6)`,
            [customerId, inv.id, take, c.method, c.date, c.note],
          );
          await q(`UPDATE payments SET amount_cents = $1 WHERE id = $2`, [left - take, c.id]);
        }
        left -= take;
        inv.owing -= take;
      }
    }
  }
  await refreshInvoiceStatuses(customerId);
}

export async function createInvoice(opts: {
  customerId: number; items: LineItem[]; issueDate?: string; notes?: string;
}): Promise<number> {
  const s = await getSettings();
  const issue = opts.issueDate ?? today();
  const t = totals(opts.items, s.gst_registered);
  const number = await nextNumber("invoice");
  const inv = await q1<{ id: number }>(
    `INSERT INTO invoices (number, customer_id, issue_date, due_date, items, subtotal_cents, gst_cents, total_cents, notes, token)
     VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10) RETURNING id`,
    [number, opts.customerId, issue, addDays(issue, s.payment_terms_days), JSON.stringify(opts.items),
     t.subtotal_cents, t.gst_cents, t.total_cents, opts.notes ?? "", newToken()],
  );
  await allocateCredit(opts.customerId);
  return inv!.id;
}

export async function recordPayment(opts: {
  customerId: number; amountCents: number; method: string; date?: string; note?: string; invoiceId?: number | null;
}) {
  if (opts.amountCents <= 0) return;
  const date = opts.date ?? today();
  let remaining = opts.amountCents;
  if (opts.invoiceId) {
    const inv = await q1<{ owing: number }>(
      `SELECT (i.total_cents - COALESCE((SELECT SUM(p.amount_cents) FROM payments p WHERE p.invoice_id = i.id), 0))::int AS owing
         FROM invoices i WHERE i.id = $1 AND i.customer_id = $2 AND i.status <> 'void'`,
      [opts.invoiceId, opts.customerId],
    );
    if (inv && inv.owing > 0) {
      const take = Math.min(inv.owing, remaining);
      await q(
        `INSERT INTO payments (customer_id, invoice_id, amount_cents, method, date, note) VALUES ($1,$2,$3,$4,$5,$6)`,
        [opts.customerId, opts.invoiceId, take, opts.method, date, opts.note ?? ""],
      );
      remaining -= take;
    }
  }
  if (remaining > 0) {
    await q(
      `INSERT INTO payments (customer_id, invoice_id, amount_cents, method, date, note) VALUES ($1,NULL,$2,$3,$4,$5)`,
      [opts.customerId, remaining, opts.method, date, opts.note ?? ""],
    );
  }
  await allocateCredit(opts.customerId);
}

export async function customerBalance(customerId: number): Promise<number> {
  const r = await q1<{ bal: number }>(
    `SELECT ((SELECT COALESCE(SUM(total_cents),0) FROM invoices WHERE customer_id = $1 AND status <> 'void')
           - (SELECT COALESCE(SUM(amount_cents),0) FROM payments WHERE customer_id = $1))::int AS bal`,
    [customerId],
  );
  return r?.bal ?? 0;
}

// ---------- jobs ----------

export async function completeJob(jobId: number, payMethod?: string | null) {
  const job = await q1<Job>(`SELECT * FROM jobs WHERE id = $1`, [jobId]);
  if (!job || job.status !== "scheduled") return;
  await q(`UPDATE jobs SET status = 'done', completed_at = now() WHERE id = $1`, [jobId]);
  if (job.service_id) {
    const svc = await q1<Service>(`SELECT * FROM services WHERE id = $1`, [job.service_id]);
    if (svc) {
      if (svc.frequency_weeks > 0) {
        await q(`UPDATE services SET next_due = $1 WHERE id = $2`, [addDays(job.date, svc.frequency_weeks * 7), svc.id]);
      } else {
        await q(`UPDATE services SET next_due = NULL, active = false WHERE id = $1`, [svc.id]);
      }
    }
  }
  const s = await getSettings();
  let invoiceId: number | null = null;
  if (s.auto_invoice && job.price_cents > 0) {
    invoiceId = await createInvoice({
      customerId: job.customer_id,
      issueDate: job.date > today() ? today() : job.date,
      items: [{ description: job.description, qty: 1, unit_cents: job.price_cents }],
    });
    await q(`UPDATE jobs SET invoice_id = $1 WHERE id = $2`, [invoiceId, jobId]);
  }
  if (payMethod && job.price_cents > 0) {
    await recordPayment({ customerId: job.customer_id, amountCents: job.price_cents, method: payMethod, invoiceId, date: today() });
  }
  await ensureJobs();
}

/** Put a completed/skipped job back on the schedule (fat-finger fix). */
export async function undoJob(jobId: number) {
  const job = await q1<Job>(`SELECT * FROM jobs WHERE id = $1`, [jobId]);
  if (!job || job.status === "scheduled") return;
  if (job.service_id) {
    // remove the follow-up visit that was generated
    await q(`DELETE FROM jobs WHERE service_id = $1 AND status = 'scheduled' AND id <> $2`, [job.service_id, jobId]);
    await q(`UPDATE services SET next_due = $1, active = true WHERE id = $2`, [job.date, job.service_id]);
  }
  if (job.invoice_id) {
    // release payments back to credit, then remove the auto invoice
    await q(`UPDATE payments SET invoice_id = NULL WHERE invoice_id = $1`, [job.invoice_id]);
    await q(`DELETE FROM invoices WHERE id = $1`, [job.invoice_id]);
  }
  await q(`UPDATE jobs SET status = 'scheduled', completed_at = NULL, invoice_id = NULL WHERE id = $1`, [jobId]);
  await allocateCredit(job.customer_id);
}

export async function skipJob(jobId: number) {
  const job = await q1<Job>(`SELECT * FROM jobs WHERE id = $1`, [jobId]);
  if (!job || job.status !== "scheduled") return;
  await q(`UPDATE jobs SET status = 'skipped', completed_at = now() WHERE id = $1`, [jobId]);
  if (job.service_id) {
    const svc = await q1<Service>(`SELECT * FROM services WHERE id = $1`, [job.service_id]);
    if (svc && svc.frequency_weeks > 0) {
      await q(`UPDATE services SET next_due = $1 WHERE id = $2`, [addDays(job.date, svc.frequency_weeks * 7), svc.id]);
    } else if (svc) {
      await q(`UPDATE services SET next_due = NULL, active = false WHERE id = $1`, [svc.id]);
    }
  }
  await ensureJobs();
}

// ---------- quotes ----------

export async function createQuoteNumber() {
  return nextNumber("quote");
}

export async function acceptQuote(quoteId: number, name: string) {
  const qt = await q1<Quote>(`SELECT * FROM quotes WHERE id = $1`, [quoteId]);
  if (!qt || qt.status === "accepted" || qt.status === "declined") return;
  const desc = qt.items.length === 1 ? qt.items[0].description : qt.items.map((i) => i.description).join(", ");
  const svc = await q1<{ id: number }>(
    `INSERT INTO services (customer_id, description, price_cents, frequency_weeks, next_due, notes)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [qt.customer_id, desc.slice(0, 200) || "Window cleaning", qt.total_cents, qt.frequency_weeks,
     qt.start_date && qt.start_date >= today() ? qt.start_date : addDays(today(), 1), `From quote ${qt.number}`],
  );
  await q(
    `UPDATE quotes SET status = 'accepted', accepted_name = $1, accepted_at = now(), service_id = $2 WHERE id = $3`,
    [name, svc!.id, quoteId],
  );
  await ensureJobs();
}
