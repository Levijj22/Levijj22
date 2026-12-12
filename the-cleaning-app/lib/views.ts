import "server-only";
import { q } from "./db";

export type JobRow = {
  id: number; customer_id: number; service_id: number | null; description: string; price_cents: number; date: string;
  status: string; notes: string; reminder_sent: boolean; invoice_id: number | null; sort_order: number;
  name: string; phone: string; email: string; address: string; suburb: string; postcode: string; area: string; access_notes: string;
  frequency_weeks: number | null; invoice_token: string | null; invoice_status: string | null; invoice_number: string | null;
};

const JOB_SELECT = `
  SELECT j.id, j.customer_id, j.service_id, j.description, j.price_cents, j.date, j.status, j.notes, j.reminder_sent,
         j.invoice_id, j.sort_order, c.name, c.phone, c.email, c.address, c.suburb, c.postcode, c.area, c.access_notes,
         s.frequency_weeks, i.token AS invoice_token, i.status AS invoice_status, i.number AS invoice_number
    FROM jobs j
    JOIN customers c ON c.id = j.customer_id
    LEFT JOIN services s ON s.id = j.service_id
    LEFT JOIN invoices i ON i.id = j.invoice_id`;

const ORDER = `ORDER BY j.sort_order, c.area, c.suburb, c.address, j.id`;

export function jobsOn(date: string) {
  return q<JobRow>(`${JOB_SELECT} WHERE j.date = $1 AND j.status <> 'skipped' ${ORDER}`, [date]);
}

export function overdueJobs(before: string) {
  return q<JobRow>(`${JOB_SELECT} WHERE j.date < $1 AND j.status = 'scheduled' ORDER BY j.date, c.area, c.suburb, j.id`, [before]);
}

export function jobsBetween(from: string, to: string) {
  return q<JobRow>(`${JOB_SELECT} WHERE j.date >= $1 AND j.date <= $2 AND j.status <> 'skipped' ORDER BY j.date, j.sort_order, c.area, c.suburb, c.address, j.id`, [from, to]);
}

export function jobsForCustomer(customerId: number) {
  return q<JobRow>(`${JOB_SELECT} WHERE j.customer_id = $1 ORDER BY j.date DESC, j.id DESC LIMIT 50`, [customerId]);
}

export function jobById(id: number) {
  return q<JobRow>(`${JOB_SELECT} WHERE j.id = $1`, [id]).then((r) => r[0] ?? null);
}

export type InvoiceRow = {
  id: number; number: string; customer_id: number; name: string; phone: string; email: string; issue_date: string; due_date: string;
  total_cents: number; paid_cents: number; status: string; token: string; sent_at: string | null;
};

export function invoiceList(where = "TRUE", params: unknown[] = [], limit = 200) {
  return q<InvoiceRow>(
    `SELECT i.id, i.number, i.customer_id, c.name, c.phone, c.email, i.issue_date, i.due_date, i.total_cents, i.status, i.token, i.sent_at,
            COALESCE((SELECT SUM(p.amount_cents) FROM payments p WHERE p.invoice_id = i.id), 0)::int AS paid_cents
       FROM invoices i JOIN customers c ON c.id = i.customer_id
      WHERE ${where}
      ORDER BY i.issue_date DESC, i.id DESC LIMIT ${limit}`,
    params,
  );
}
