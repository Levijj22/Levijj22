"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { q, q1 } from "./db";
import { createSession, destroySession, requireUser } from "./auth";
import { isDemo } from "./demo";
import {
  acceptQuote, allocateCredit, completeJob, createInvoice, createQuoteNumber, ensureJobs, getSettings,
  newToken, recordPayment, skipJob, undoJob,
} from "./data";
import { int, isISODate, str, toCents, today, totals, type LineItem } from "./util";

function refresh() {
  revalidatePath("/", "layout");
}

function safeBack(fd: FormData, fallback: string) {
  const b = str(fd.get("back"));
  return b.startsWith("/") && !b.startsWith("//") ? b : fallback;
}

function parseItems(fd: FormData): LineItem[] {
  try {
    const raw = JSON.parse(str(fd.get("items")) || "[]") as { description?: string; qty?: number | string; unit?: string; unit_cents?: number }[];
    return raw
      .map((i) => ({
        description: String(i.description ?? "").trim().slice(0, 300),
        qty: Math.max(0, Number(i.qty) || 0),
        unit_cents: i.unit_cents ?? toCents(i.unit),
      }))
      .filter((i) => i.description && i.qty > 0);
  } catch {
    return [];
  }
}

export type FormState = { error?: string; ok?: string; values?: Record<string, string> } | undefined;

// ---------------- auth ----------------

export async function setupAction(_: FormState, fd: FormData): Promise<FormState> {
  const existing = await q1<{ n: number }>(`SELECT COUNT(*)::int AS n FROM users`);
  if (existing && existing.n > 0) redirect("/login");
  const name = str(fd.get("name"));
  const email = str(fd.get("email")).toLowerCase();
  const password = str(fd.get("password"));
  const business = str(fd.get("business_name"));
  const values = { name, email, business_name: business };
  if (!name || !email.includes("@")) return { error: "Enter your name and a valid email.", values };
  if (password.length < 8) return { error: "Password needs at least 8 characters.", values };
  const hash = await bcrypt.hash(password, 10);
  const u = await q1<{ id: number }>(
    `INSERT INTO users (email, name, password_hash, role) VALUES ($1,$2,$3,'owner') RETURNING id`,
    [email, name, hash],
  );
  if (business) await q(`UPDATE settings SET business_name = $1, email = $2 WHERE id = 1`, [business, email]);
  await createSession(u!.id);
  redirect("/settings?welcome=1");
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd.get("email")).toLowerCase();
  const password = str(fd.get("password"));
  const u = await q1<{ id: number; password_hash: string }>(`SELECT id, password_hash FROM users WHERE email = $1`, [email]);
  const ok = u ? await bcrypt.compare(password, u.password_hash) : await bcrypt.compare(password, "$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva");
  if (!u || !ok) return { error: "Email or password is wrong.", values: { email } };
  await createSession(u.id);
  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

// ---------------- customers ----------------

export async function saveCustomer(fd: FormData) {
  await requireUser();
  const id = int(fd.get("id"));
  const f = {
    name: str(fd.get("name")), phone: str(fd.get("phone")), email: str(fd.get("email")),
    address: str(fd.get("address")), suburb: str(fd.get("suburb")), postcode: str(fd.get("postcode")),
    area: str(fd.get("area")), access_notes: str(fd.get("access_notes")), notes: str(fd.get("notes")),
  };
  if (!f.name) throw new Error("Customer name is required");
  const vals = [f.name, f.phone, f.email, f.address, f.suburb, f.postcode, f.area, f.access_notes, f.notes];
  let cid = id;
  if (id) {
    await q(
      `UPDATE customers SET name=$1, phone=$2, email=$3, address=$4, suburb=$5, postcode=$6, area=$7, access_notes=$8, notes=$9 WHERE id=$10`,
      [...vals, id],
    );
  } else {
    const r = await q1<{ id: number }>(
      `INSERT INTO customers (name, phone, email, address, suburb, postcode, area, access_notes, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      vals,
    );
    cid = r!.id;
    // Optional first service straight from the new-customer form
    const desc = str(fd.get("svc_description"));
    const price = toCents(fd.get("svc_price"));
    if (desc && price > 0) {
      const start = str(fd.get("svc_next_due"));
      await q(
        `INSERT INTO services (customer_id, description, price_cents, frequency_weeks, next_due) VALUES ($1,$2,$3,$4,$5)`,
        [cid, desc, price, int(fd.get("svc_frequency")), isISODate(start) ? start : today()],
      );
      await ensureJobs();
    }
  }
  refresh();
  redirect(`/customers/${cid}`);
}

export async function setCustomerActive(fd: FormData) {
  await requireUser();
  const id = int(fd.get("id"));
  const active = str(fd.get("active")) === "1";
  await q(`UPDATE customers SET active = $1 WHERE id = $2`, [active, id]);
  if (!active) await q(`DELETE FROM jobs WHERE customer_id = $1 AND status = 'scheduled'`, [id]);
  else await ensureJobs();
  refresh();
}

export async function deleteCustomer(fd: FormData) {
  await requireUser();
  await q(`DELETE FROM customers WHERE id = $1`, [int(fd.get("id"))]);
  refresh();
  redirect("/customers");
}

// ---------------- services (recurring work) ----------------

export async function saveService(fd: FormData) {
  await requireUser();
  const id = int(fd.get("id"));
  const customerId = int(fd.get("customer_id"));
  const description = str(fd.get("description")) || "Window cleaning";
  const price = toCents(fd.get("price"));
  const freq = int(fd.get("frequency_weeks"));
  const nextDue = str(fd.get("next_due"));
  const notes = str(fd.get("notes"));
  const due = isISODate(nextDue) ? nextDue : today();
  if (id) {
    await q(
      `UPDATE services SET description=$1, price_cents=$2, frequency_weeks=$3, next_due=$4, notes=$5, active=true WHERE id=$6`,
      [description, price, freq, due, notes, id],
    );
    // keep the open visit in step with the plan
    await q(
      `UPDATE jobs SET description=$1, price_cents=$2, date=$3 WHERE service_id=$4 AND status='scheduled'`,
      [description, price, due, id],
    );
  } else {
    await q(
      `INSERT INTO services (customer_id, description, price_cents, frequency_weeks, next_due, notes) VALUES ($1,$2,$3,$4,$5,$6)`,
      [customerId, description, price, freq, due, notes],
    );
  }
  await ensureJobs();
  refresh();
  redirect(safeBack(fd, `/customers/${customerId}`));
}

export async function stopService(fd: FormData) {
  await requireUser();
  const id = int(fd.get("id"));
  await q(`UPDATE services SET active = false WHERE id = $1`, [id]);
  await q(`DELETE FROM jobs WHERE service_id = $1 AND status = 'scheduled'`, [id]);
  refresh();
}

export async function resumeService(fd: FormData) {
  await requireUser();
  const id = int(fd.get("id"));
  await q(`UPDATE services SET active = true, next_due = COALESCE(next_due, $2) WHERE id = $1`, [id, today()]);
  await ensureJobs();
  refresh();
}

// ---------------- jobs / schedule ----------------

export async function completeJobAction(fd: FormData) {
  await requireUser();
  const pay = str(fd.get("pay"));
  await completeJob(int(fd.get("id")), pay || null);
  refresh();
}

export async function skipJobAction(fd: FormData) {
  await requireUser();
  await skipJob(int(fd.get("id")));
  refresh();
}

export async function undoJobAction(fd: FormData) {
  await requireUser();
  await undoJob(int(fd.get("id")));
  refresh();
}

export async function moveJobAction(fd: FormData) {
  await requireUser();
  const id = int(fd.get("id"));
  const date = str(fd.get("date"));
  if (!isISODate(date)) return;
  await q(`UPDATE jobs SET date = $1, sort_order = 0, reminder_sent = false WHERE id = $2 AND status = 'scheduled'`, [date, id]);
  // move the plan with it so a one-off reschedule doesn't snap back
  await q(`UPDATE services SET next_due = $1 WHERE id = (SELECT service_id FROM jobs WHERE id = $2)`, [date, id]);
  refresh();
}

export async function updateJobAction(fd: FormData) {
  await requireUser();
  const id = int(fd.get("id"));
  await q(`UPDATE jobs SET description = $1, price_cents = $2, notes = $3 WHERE id = $4`, [
    str(fd.get("description")), toCents(fd.get("price")), str(fd.get("notes")), id,
  ]);
  refresh();
}

/** Re-order a day's run. dir = up | down */
export async function reorderJob(fd: FormData) {
  await requireUser();
  const id = int(fd.get("id"));
  const dir = str(fd.get("dir"));
  const job = await q1<{ date: string }>(`SELECT date FROM jobs WHERE id = $1`, [id]);
  if (!job) return;
  const list = await q<{ id: number }>(
    `SELECT j.id FROM jobs j JOIN customers c ON c.id = j.customer_id
      WHERE j.date = $1 AND j.status <> 'skipped' ORDER BY j.sort_order, c.area, c.suburb, c.address, j.id`,
    [job.date],
  );
  const ids = list.map((r) => r.id);
  const i = ids.indexOf(id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  for (let k = 0; k < ids.length; k++) await q(`UPDATE jobs SET sort_order = $1 WHERE id = $2`, [k + 1, ids[k]]);
  refresh();
}

export async function markReminderSent(fd: FormData) {
  await requireUser();
  await q(`UPDATE jobs SET reminder_sent = true WHERE id = $1`, [int(fd.get("id"))]);
  refresh();
}

export async function deleteJobAction(fd: FormData) {
  await requireUser();
  const id = int(fd.get("id"));
  const job = await q1<{ service_id: number | null; customer_id: number }>(`SELECT service_id, customer_id FROM jobs WHERE id = $1`, [id]);
  await q(`DELETE FROM jobs WHERE id = $1`, [id]);
  if (job?.service_id) await q(`UPDATE services SET active = false WHERE id = $1 AND frequency_weeks = 0`, [job.service_id]);
  refresh();
  redirect(job ? `/customers/${job.customer_id}` : "/");
}

// ---------------- invoices & payments ----------------

export async function createInvoiceAction(fd: FormData) {
  await requireUser();
  const customerId = int(fd.get("customer_id"));
  const items = parseItems(fd);
  if (!customerId || !items.length) throw new Error("Add at least one line item");
  const issue = str(fd.get("issue_date"));
  const id = await createInvoice({ customerId, items, issueDate: isISODate(issue) ? issue : today(), notes: str(fd.get("notes")) });
  refresh();
  redirect(`/invoices/${id}`);
}

export async function recordPaymentAction(fd: FormData) {
  await requireUser();
  const date = str(fd.get("date"));
  await recordPayment({
    customerId: int(fd.get("customer_id")),
    invoiceId: int(fd.get("invoice_id")) || null,
    amountCents: toCents(fd.get("amount")),
    method: str(fd.get("method")) || "cash",
    date: isISODate(date) ? date : today(),
    note: str(fd.get("note")),
  });
  refresh();
}

export async function deletePaymentAction(fd: FormData) {
  await requireUser();
  const p = await q1<{ customer_id: number }>(`DELETE FROM payments WHERE id = $1 RETURNING customer_id`, [int(fd.get("id"))]);
  if (p) await allocateCredit(p.customer_id);
  refresh();
}

export async function voidInvoiceAction(fd: FormData) {
  await requireUser();
  const id = int(fd.get("id"));
  const inv = await q1<{ customer_id: number }>(`UPDATE invoices SET status = 'void' WHERE id = $1 RETURNING customer_id`, [id]);
  await q(`UPDATE payments SET invoice_id = NULL WHERE invoice_id = $1`, [id]);
  if (inv) await allocateCredit(inv.customer_id);
  refresh();
}

export async function markInvoiceSent(fd: FormData) {
  await requireUser();
  await q(`UPDATE invoices SET sent_at = COALESCE(sent_at, now()) WHERE id = $1`, [int(fd.get("id"))]);
  refresh();
}

// ---------------- quotes ----------------

export async function saveQuote(fd: FormData) {
  await requireUser();
  const id = int(fd.get("id"));
  const customerId = int(fd.get("customer_id"));
  const items = parseItems(fd);
  if (!customerId || !items.length) throw new Error("Pick a customer and add at least one line item");
  const s = await getSettings();
  const t = totals(items, s.gst_registered);
  const start = str(fd.get("start_date"));
  const valid = str(fd.get("valid_until"));
  const vals = [
    customerId, JSON.stringify(items), t.subtotal_cents, t.gst_cents, t.total_cents, int(fd.get("frequency_weeks")),
    isISODate(start) ? start : null, isISODate(valid) ? valid : null, str(fd.get("notes")),
  ];
  let qid = id;
  if (id) {
    await q(
      `UPDATE quotes SET customer_id=$1, items=$2::jsonb, subtotal_cents=$3, gst_cents=$4, total_cents=$5, frequency_weeks=$6,
        start_date=$7, valid_until=$8, notes=$9 WHERE id=$10 AND status IN ('draft','sent')`,
      [...vals, id],
    );
  } else {
    const number = await createQuoteNumber();
    const r = await q1<{ id: number }>(
      `INSERT INTO quotes (customer_id, items, subtotal_cents, gst_cents, total_cents, frequency_weeks, start_date, valid_until, notes, number, token)
       VALUES ($1,$2::jsonb,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      [...vals, number, newToken()],
    );
    qid = r!.id;
  }
  refresh();
  redirect(`/quotes/${qid}`);
}

export async function markQuoteSent(fd: FormData) {
  await requireUser();
  await q(`UPDATE quotes SET status = 'sent' WHERE id = $1 AND status = 'draft'`, [int(fd.get("id"))]);
  refresh();
}

export async function acceptQuoteManually(fd: FormData) {
  const u = await requireUser();
  await acceptQuote(int(fd.get("id")), `Accepted by phone (${u.name})`);
  refresh();
}

export async function deleteQuote(fd: FormData) {
  await requireUser();
  await q(`DELETE FROM quotes WHERE id = $1`, [int(fd.get("id"))]);
  refresh();
  redirect("/quotes");
}

/** Public: customer accepts from the quote link. */
export async function publicQuoteResponse(_: FormState, fd: FormData): Promise<FormState> {
  const token = str(fd.get("token"));
  const qt = await q1<{ id: number; status: string; valid_until: string | null }>(
    `SELECT id, status, valid_until FROM quotes WHERE token = $1`, [token],
  );
  if (!qt) return { error: "Quote not found." };
  if (qt.status === "accepted" || qt.status === "declined") return { error: "This quote has already been answered." };
  if (str(fd.get("decision")) === "decline") {
    await q(`UPDATE quotes SET status = 'declined' WHERE id = $1`, [qt.id]);
    refresh();
    return { ok: "declined" };
  }
  const name = str(fd.get("name"));
  if (!name) return { error: "Please type your name to accept." };
  await acceptQuote(qt.id, name.slice(0, 120));
  refresh();
  return { ok: "accepted" };
}

// ---------------- expenses ----------------

export async function addExpense(fd: FormData) {
  await requireUser();
  const amount = toCents(fd.get("amount"));
  if (amount <= 0) return;
  const s = await getSettings();
  const date = str(fd.get("date"));
  const hasGst = str(fd.get("has_gst")) === "1";
  await q(`INSERT INTO expenses (date, category, description, amount_cents, gst_cents) VALUES ($1,$2,$3,$4,$5)`, [
    isISODate(date) ? date : today(), str(fd.get("category")) || "Other", str(fd.get("description")), amount,
    s.gst_registered && hasGst ? Math.round(amount / 11) : 0,
  ]);
  refresh();
}

export async function deleteExpense(fd: FormData) {
  await requireUser();
  await q(`DELETE FROM expenses WHERE id = $1`, [int(fd.get("id"))]);
  refresh();
}

// ---------------- settings & users ----------------

export async function saveSettings(fd: FormData) {
  await requireUser();
  const text = ["business_name", "abn", "phone", "email", "address", "bank_name", "bsb", "account_number", "payid",
    "invoice_prefix", "quote_prefix", "msg_reminder", "msg_on_way", "msg_invoice", "msg_quote", "msg_overdue"] as const;
  const sets: string[] = [];
  const vals: unknown[] = [];
  for (const k of text) {
    if (fd.has(k)) { vals.push(str(fd.get(k))); sets.push(`${k} = $${vals.length}`); }
  }
  if (fd.has("payment_terms_days")) { vals.push(Math.max(0, int(fd.get("payment_terms_days"), 7))); sets.push(`payment_terms_days = $${vals.length}`); }
  if (fd.has("_flags")) {
    vals.push(fd.get("gst_registered") === "on"); sets.push(`gst_registered = $${vals.length}`);
    vals.push(fd.get("auto_invoice") === "on"); sets.push(`auto_invoice = $${vals.length}`);
  }
  if (sets.length) await q(`UPDATE settings SET ${sets.join(", ")} WHERE id = 1`, vals);
  refresh();
  redirect(safeBack(fd, "/settings?saved=1"));
}

export async function addUserAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  if (isDemo()) return { error: "Logins are locked in the demo." };
  const name = str(fd.get("name"));
  const email = str(fd.get("email")).toLowerCase();
  const password = str(fd.get("password"));
  if (!name || !email.includes("@")) return { error: "Name and email please." };
  if (password.length < 8) return { error: "Password needs at least 8 characters." };
  const exists = await q1(`SELECT 1 FROM users WHERE email = $1`, [email]);
  if (exists) return { error: "That email already has a login." };
  await q(`INSERT INTO users (email, name, password_hash, role) VALUES ($1,$2,$3,'staff')`, [email, name, await bcrypt.hash(password, 10)]);
  refresh();
  return { ok: `Login created for ${name}.` };
}

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  if (isDemo()) return { error: "Passwords are locked in the demo." };
  const current = str(fd.get("current"));
  const next = str(fd.get("password"));
  const row = await q1<{ password_hash: string }>(`SELECT password_hash FROM users WHERE id = $1`, [u.id]);
  if (!row || !(await bcrypt.compare(current, row.password_hash))) return { error: "Current password is wrong." };
  if (next.length < 8) return { error: "New password needs at least 8 characters." };
  await q(`UPDATE users SET password_hash = $1 WHERE id = $2`, [await bcrypt.hash(next, 10), u.id]);
  return { ok: "Password changed." };
}

export async function deleteUserAction(fd: FormData) {
  const u = await requireUser();
  const id = int(fd.get("id"));
  if (id === u.id || isDemo()) return;
  await q(`DELETE FROM users WHERE id = $1`, [id]);
  refresh();
}
