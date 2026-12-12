import "server-only";
import { neon } from "@neondatabase/serverless";
import { MIGRATIONS } from "./schema";
import { isDemo, seedDemo } from "./demo";

type Row = Record<string, unknown>;
type Runner = (text: string, params?: unknown[]) => Promise<Row[]>;

const g = globalThis as unknown as { __tcaRunner?: Promise<Runner>; __tcaReady?: Promise<void> };

export function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || (isDemo() ? "demo" : "");
}

function realDatabaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

async function makeRunner(): Promise<Runner> {
  const url = realDatabaseUrl();
  if (url) {
    const sql = neon(url);
    return (text, params = []) => sql.query(text, params) as Promise<Row[]>;
  }
  if (process.env.VERCEL && !isDemo()) {
    throw new Error("NO_DATABASE");
  }
  // Local dev / tests: embedded Postgres, persisted to ./.pglite (or in-memory)
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR ?? (process.env.VERCEL ? "/tmp/pglite" : "./.pglite");
  const db = dir === "memory" ? new PGlite() : new PGlite(dir);
  return async (text, params = []) => (await db.query<Row>(text, params)).rows;
}

async function migrate(run: Runner) {
  await run(`CREATE TABLE IF NOT EXISTS app_meta (key text PRIMARY KEY, value text NOT NULL)`);
  const rows = await run(`SELECT value FROM app_meta WHERE key = 'schema_version'`);
  let version = rows.length ? Number(rows[0].value) : 0;
  for (; version < MIGRATIONS.length; version++) {
    for (const stmt of MIGRATIONS[version]) await run(stmt);
    await run(
      `INSERT INTO app_meta (key, value) VALUES ('schema_version', $1)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [String(version + 1)],
    );
  }
}

async function runner(): Promise<Runner> {
  if (!g.__tcaRunner) g.__tcaRunner = makeRunner();
  const run = await g.__tcaRunner.catch((e) => {
    g.__tcaRunner = undefined;
    throw e;
  });
  if (!g.__tcaReady) {
    g.__tcaReady = migrate(run).then(() => (isDemo() ? seedDemo(run) : undefined)).catch((e) => {
      g.__tcaReady = undefined;
      throw e;
    });
  }
  await g.__tcaReady;
  return run;
}

/** Run a parameterised query and return rows. */
export async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  const run = await runner();
  return (await run(text, params)) as T[];
}

/** Run a query and return the first row (or null). */
export async function q1<T = Row>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}
