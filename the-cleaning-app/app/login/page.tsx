import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/AuthForms";
import { NoDatabase } from "@/components/NoDatabase";
import { currentUser } from "@/lib/auth";
import { databaseUrl, q1 } from "@/lib/db";
import { DEMO_EMAIL, DEMO_PASSWORD, isDemo } from "@/lib/demo";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  await connection();
  if (process.env.VERCEL && !databaseUrl()) return <NoDatabase />;
  const n = await q1<{ n: number }>(`SELECT COUNT(*)::int AS n FROM users`);
  if (!n || n.n === 0) redirect("/setup");
  if (await currentUser()) redirect("/");
  return (
    <AuthShell title="The Cleaning App" sub="Sign in to your round">
      {isDemo() && (
        <div className="mb-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-900">
          <b>Demo:</b> sign in with <b>{DEMO_EMAIL}</b> / <b>{DEMO_PASSWORD}</b>. Sample data resets now and then.
        </div>
      )}
      <LoginForm demoEmail={isDemo() ? DEMO_EMAIL : undefined} demoPassword={isDemo() ? DEMO_PASSWORD : undefined} />
    </AuthShell>
  );
}
