import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { logoutAction } from "@/lib/actions";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "More" };

const LINKS = [
  { href: "/quotes", label: "Quotes", sub: "Send quotes customers accept from their phone" },
  { href: "/messages", label: "Messages", sub: "Tomorrow's reminders and overdue chasers" },
  { href: "/expenses", label: "Expenses", sub: "Fuel, gear, chemicals" },
  { href: "/reports", label: "Reports", sub: "Monthly takings, round value, BAS helper" },
  { href: "/settings", label: "Settings", sub: "Business details, bank, GST, message templates, logins" },
];

export default async function MorePage() {
  const u = await requireUser();
  return (
    <div>
      <PageHeader title="More" sub={`Signed in as ${u.name}`} />
      <ul className="card divide-y divide-slate-100">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50">
              <div><div className="font-medium">{l.label}</div><div className="text-xs text-slate-500">{l.sub}</div></div>
              <span className="text-slate-400">›</span>
            </Link>
          </li>
        ))}
      </ul>
      <form action={logoutAction} className="mt-4"><button className="btn-secondary w-full">Sign out</button></form>
    </div>
  );
}
