import { redirect } from "next/navigation";
import { Nav } from "@/components/Nav";
import { NoDatabase } from "@/components/NoDatabase";
import { currentUser } from "@/lib/auth";
import { databaseUrl, q1 } from "@/lib/db";
import { getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (process.env.VERCEL && !databaseUrl()) return <NoDatabase />;
  const user = await currentUser();
  if (!user) {
    const n = await q1<{ n: number }>(`SELECT COUNT(*)::int AS n FROM users`);
    redirect(n && n.n > 0 ? "/login" : "/setup");
  }
  const s = await getSettings();
  return (
    <>
      <Nav business={s.business_name} />
      <main className="mx-auto max-w-5xl px-4 pb-28 pt-4 md:pb-10">{children}</main>
    </>
  );
}
