import "server-only";
import { q } from "./db";

export async function allAreas() {
  return (await q<{ area: string }>(`SELECT DISTINCT area FROM customers WHERE area <> '' ORDER BY area`)).map((r) => r.area);
}
