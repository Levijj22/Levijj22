# The Cleaning App

A web app for running a window cleaning round. It combines Squeegee's round and recurring-schedule workflow with ServiceM8's job cards and quotes. Built with Next.js and Postgres (Neon), hosted on Vercel.

## What it does

| Area | Features |
|---|---|
| **Today** (day planner) | Jobs due today in run order (▲▼ to reorder). One tap for **Done**, **Done + Cash** or **Done + Bank**. Skip, move to another date, call, "on my way" text, start the route in Google Maps, plus missed/overdue jobs and undo. |
| **Rounds** | Each customer has recurring services (weekly up to yearly, or one-off). Ticking a job off books the next visit automatically. Areas group customers by round. |
| **Schedule** | Week view with job count and value per day, filterable by area. |
| **Customers** | Contact details, access notes (gate codes, dogs) shown on every job, balance owing or credit, job history, invoices, payments and quotes. |
| **Invoicing** | Completing a job creates an invoice automatically (configurable). AU GST with "Tax Invoice" and ABN. Shareable public invoice link with bank/PayID details, print/save as PDF, and a payment ledger with automatic credit allocation. |
| **Quotes** | Line-item quotes with a public link. The customer taps **Accept** and the work is booked onto the round at the quoted frequency. |
| **Messages** | Pre-filled SMS from your own phone: day-before reminders, on my way, invoice link, quote link, overdue chasers. Templates are editable. |
| **Money** | Owed and overdue totals, expenses log, monthly takings and profit, round value per area, and a BAS helper (G1/1A/1B). |
| **Logins** | Owner account plus extra staff logins. |

The app is mobile-first and installable to the home screen (Share → Add to Home Screen).

## Deploy

1. Import the repo into Vercel.
2. **Storage → Create Database → Neon (Postgres)**, then connect it to the project. This sets `DATABASE_URL`.
3. Add the env var `SESSION_SECRET` (any long random string).
4. Deploy, open the site, and create the owner account. Tables are created automatically.

## Local dev

```bash
npm install
npm run dev   # without DATABASE_URL it uses an embedded Postgres (PGlite) in ./.pglite
```
