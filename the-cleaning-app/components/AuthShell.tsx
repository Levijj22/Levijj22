export function AuthShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-brand-50 to-slate-100 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-brand-600 text-white shadow-lg">
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M4 20 14 10M14 10l3-7 4 4-7 3ZM6 14l4 4" /></svg>
          </div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="muted mt-1">{sub}</p>
        </div>
        <div className="card p-5">{children}</div>
      </div>
    </main>
  );
}
