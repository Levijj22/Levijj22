import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthShell } from "@/components/AuthShell";
import { SetupForm } from "@/components/AuthForms";
import { NoDatabase } from "@/components/NoDatabase";
import { databaseUrl, q1 } from "@/lib/db";

export const metadata = { title: "Set up" };

export default async function SetupPage() {
  await connection();
  if (process.env.VERCEL && !databaseUrl()) return <NoDatabase />;
  const n = await q1<{ n: number }>(`SELECT COUNT(*)::int AS n FROM users`);
  if (n && n.n > 0) redirect("/login");
  return (
    <AuthShell title="Welcome" sub="Set up your business - takes 30 seconds">
      <SetupForm />
    </AuthShell>
  );
}
