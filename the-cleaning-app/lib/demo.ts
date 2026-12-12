// Demo mode: seeds a realistic round so the app can be tried without setup.
import { randomBytes } from "node:crypto";

type Run = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

export const DEMO_EMAIL = "demo@thecleaningapp.com.au";
export const DEMO_PASSWORD = "squeegee";
// bcrypt hash of DEMO_PASSWORD (cost 10)
const DEMO_HASH = "$2b$10$blaAGu//DflXBdTzllOnR.EZHRfeVRBpJlMjJRivNPbDhZ692rSAC";

export function isDemo() {
  return process.env.DEMO_MODE === "1";
}

function sydneyToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(new Date());
}
function add(iso: string, d: number) {
  const x = new Date(iso + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + d);
  return x.toISOString().slice(0, 10);
}
const tok = () => randomBytes(18).toString("base64url");

const CUSTOMERS: [string, string, string, string, string, string, string, number, number, number][] = [
  // name, phone, address, suburb, postcode, area, access, price$, freqWeeks, nextDueOffset
  ["Sarah Mitchell", "0412 345 678", "14 Pittwater Rd", "Manly", "2095", "Northern Beaches", "Side gate code 2580", 140, 4, 0],
  ["Tom Nguyen", "0423 111 222", "5 Ocean St", "Dee Why", "2099", "Northern Beaches", "", 95, 8, 0],
  ["Rachel & Ben Cooper", "0434 222 333", "27 Lagoon St", "Narrabeen", "2101", "Northern Beaches", "Beware of dog - Max is friendly", 180, 4, 0],
  ["Margaret Hughes", "0445 333 444", "3/11 The Corso", "Manly", "2095", "Northern Beaches", "Unit 3, buzz on arrival", 75, 6, 0],
  ["Daniel Rossi", "0456 444 555", "88 Military Rd", "Mosman", "2088", "Lower North Shore", "", 220, 12, 1],
  ["Priya Sharma", "0467 555 666", "42 Ben Boyd Rd", "Neutral Bay", "2089", "Lower North Shore", "Park in driveway", 160, 8, 1],
  ["James O'Brien", "0478 666 777", "9 Bradleys Head Rd", "Mosman", "2088", "Lower North Shore", "", 260, 12, 1],
  ["Lisa Chen", "0489 777 888", "16 Darling St", "Balmain", "2041", "Inner West", "Key under the pot plant", 130, 4, 3],
  ["Mark Thompson", "0490 888 999", "61 Norton St", "Leichhardt", "2040", "Inner West", "", 110, 4, 3],
  ["Emma Wilson", "0401 999 000", "7 Annandale St", "Annandale", "2038", "Inner West", "Shop front - clean before 9am", 65, 2, 4],
  ["Harbour View Cafe", "0402 121 212", "120 Sydney Rd", "Fairlight", "2094", "Northern Beaches", "Commercial - ask for Gina", 85, 2, -1],
  ["Kate Robinson", "0403 343 434", "22 Bower St", "Manly", "2095", "Northern Beaches", "", 150, 8, 7],
];

export async function seedDemo(run: Run) {
  const n = await run(`SELECT COUNT(*)::int AS n FROM users`);
  if (Number(n[0].n) > 0) return;
  const t = sydneyToday();
  await run(`INSERT INTO users (email, name, password_hash, role) VALUES ($1, 'Demo User', $2, 'owner')`, [DEMO_EMAIL, DEMO_HASH]);
  await run(`UPDATE settings SET business_name = 'Crystal Clear Windows', abn = '12 345 678 901', phone = '0400 123 456',
    email = 'hello@crystalclear.example', gst_registered = true, bank_name = 'Crystal Clear Windows', bsb = '062-000',
    account_number = '1234 5678', payid = '0400 123 456' WHERE id = 1`);

  let inv = 1001;
  for (const [i, c] of CUSTOMERS.entries()) {
    const [name, phone, address, suburb, postcode, area, access, price, freq, off] = c;
    const cid = Number((await run(
      `INSERT INTO customers (name, phone, email, address, suburb, postcode, area, access_notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [name, phone, name.toLowerCase().replace(/[^a-z]+/g, ".") + "@example.com", address, suburb, postcode, area, access],
    ))[0].id);
    const cents = price * 100;
    const desc = i % 3 === 0 ? "Window clean - internal & external" : "Window clean - external";
    const next = add(t, off);
    const sid = Number((await run(
      `INSERT INTO services (customer_id, description, price_cents, frequency_weeks, next_due) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [cid, desc, cents, freq, next],
    ))[0].id);
    // last visit: done + invoiced; most paid, a couple owing
    const last = add(next, -freq * 7);
    if (last <= t) {
      const number = `INV-${inv++}`;
      const gst = Math.round(cents / 11);
      const iid = Number((await run(
        `INSERT INTO invoices (number, customer_id, issue_date, due_date, items, subtotal_cents, gst_cents, total_cents, token, sent_at, status)
         VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9, now(), $10) RETURNING id`,
        [number, cid, last, add(last, 7), JSON.stringify([{ description: desc, qty: 1, unit_cents: cents }]), cents - gst, gst, cents, tok(),
         i === 1 || i === 8 ? "unpaid" : "paid"],
      ))[0].id);
      await run(`INSERT INTO jobs (customer_id, service_id, description, price_cents, date, status, completed_at, invoice_id)
                 VALUES ($1,$2,$3,$4,$5,'done', now(), $6)`, [cid, sid, desc, cents, last, iid]);
      if (!(i === 1 || i === 8)) {
        await run(`INSERT INTO payments (customer_id, invoice_id, amount_cents, method, date) VALUES ($1,$2,$3,$4,$5)`,
          [cid, iid, cents, i % 2 ? "cash" : "bank", add(last, i % 4)]);
      }
    }
    await run(`INSERT INTO jobs (customer_id, service_id, description, price_cents, date, sort_order) VALUES ($1,$2,$3,$4,$5,$6)`,
      [cid, sid, desc, cents, next, i + 1]);
  }
  await run(`UPDATE settings SET next_invoice_number = $1 WHERE id = 1`, [inv]);

  // a lead with a quote out
  const lead = Number((await run(
    `INSERT INTO customers (name, phone, email, address, suburb, postcode, area, notes)
     VALUES ('Olivia Martin', '0404 565 656', 'olivia.martin@example.com', '4 Beach Rd', 'Collaroy', '2097', 'Northern Beaches', 'Enquiry via Facebook') RETURNING id`,
  ))[0].id);
  const items = [{ description: "External windows - 2 storey", qty: 1, unit_cents: 18000 }, { description: "Screens & tracks", qty: 1, unit_cents: 4000 }];
  await run(`INSERT INTO quotes (number, customer_id, items, subtotal_cents, gst_cents, total_cents, frequency_weeks, start_date, valid_until, status, notes, token)
             VALUES ('Q-101', $1, $2::jsonb, 20000, 2000, 22000, 8, $3, $4, 'sent', 'Includes all external glass, frames and sills.', $5)`,
    [lead, JSON.stringify(items), add(t, 5), add(t, 30), tok()]);
  await run(`UPDATE settings SET next_quote_number = 102 WHERE id = 1`);

  for (const [d, cat, desc, amt] of [[-2, "Fuel", "Ampol Brookvale", 8650], [-6, "Chemicals", "Window solution 20L", 12900], [-12, "Equipment", "New squeegee rubbers", 4500], [-20, "Fuel", "BP Mosman", 9120]] as const) {
    await run(`INSERT INTO expenses (date, category, description, amount_cents, gst_cents) VALUES ($1,$2,$3,$4,$5)`,
      [add(t, d), cat, desc, amt, Math.round(amt / 11)]);
  }
}
