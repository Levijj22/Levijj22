export function NoDatabase() {
  return (
    <main className="mx-auto max-w-lg p-6">
      <div className="card p-6">
        <h1 className="text-xl font-bold">Almost there - connect a database</h1>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-700">
          <li>Open this project in the Vercel dashboard.</li>
          <li>Go to <b>Storage</b> → <b>Create Database</b> → <b>Neon (Postgres)</b> → free plan, region Sydney.</li>
          <li>Connect it to this project (all environments).</li>
          <li>Redeploy. Tables are created automatically on first load.</li>
        </ol>
      </div>
    </main>
  );
}
