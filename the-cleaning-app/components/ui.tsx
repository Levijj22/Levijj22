import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, sub, back, actions }: { title: string; sub?: ReactNode; back?: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {back && (
          <Link href={back} className="mb-1 inline-block text-sm text-brand-600">
            ‹ Back
          </Link>
        )}
        <h1 className="truncate text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {sub && <div className="muted mt-0.5">{sub}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Section({ title, actions, children, className = "" }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card p-4 ${className}`}>
      {(title || actions) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{children}</p>;
}

export function Stat({ label, value, tone = "default", href }: { label: string; value: ReactNode; tone?: "default" | "good" | "warn" | "bad"; href?: string }) {
  const color = { default: "text-slate-900", good: "text-emerald-600", warn: "text-amber-600", bad: "text-red-600" }[tone];
  const body = (
    <div className="card h-full p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 text-xl font-bold ${color}`}>{value}</div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

const BADGES: Record<string, string> = {
  scheduled: "bg-brand-100 text-brand-700",
  done: "bg-emerald-100 text-emerald-700",
  skipped: "bg-slate-200 text-slate-600",
  paid: "bg-emerald-100 text-emerald-700",
  unpaid: "bg-amber-100 text-amber-700",
  overdue: "bg-red-100 text-red-700",
  void: "bg-slate-200 text-slate-500",
  draft: "bg-slate-200 text-slate-600",
  sent: "bg-brand-100 text-brand-700",
  accepted: "bg-emerald-100 text-emerald-700",
  declined: "bg-red-100 text-red-700",
};

export function Badge({ status, label }: { status: string; label?: string }) {
  return <span className={`badge ${BADGES[status] ?? "bg-slate-100 text-slate-600"}`}>{label ?? status}</span>;
}

export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}
