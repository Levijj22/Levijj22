"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Today", icon: "M12 6v6l4 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z" },
  { href: "/week", label: "Schedule", icon: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" },
  { href: "/customers", label: "Customers", icon: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" },
  { href: "/invoices", label: "Money", icon: "M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" },
  { href: "/more", label: "More", icon: "M4 6h16M4 12h16M4 18h16" },
];

const MORE = ["/more", "/quotes", "/expenses", "/reports", "/settings", "/messages"];

function active(path: string, href: string) {
  if (href === "/") return path === "/";
  if (href === "/more") return MORE.some((m) => path.startsWith(m));
  if (href === "/invoices") return path.startsWith("/invoices");
  return path.startsWith(href);
}

export function Nav({ business }: { business: string }) {
  const path = usePathname();
  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M4 20 14 10M14 10l3-7 4 4-7 3ZM6 14l4 4" /></svg>
            </span>
            <span className="truncate">{business}</span>
          </Link>
          <nav className="hidden gap-1 md:flex">
            {TABS.map((t) => (
              <Link key={t.href} href={t.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${active(path, t.href) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"}`}>
                {t.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="grid grid-cols-5">
          {TABS.map((t) => {
            const on = active(path, t.href);
            return (
              <Link key={t.href} href={t.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${on ? "text-brand-600" : "text-slate-500"}`}>
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={on ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round"><path d={t.icon} /></svg>
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
