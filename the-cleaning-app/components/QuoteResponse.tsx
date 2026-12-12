"use client";
import { useActionState } from "react";
import { publicQuoteResponse } from "@/lib/actions";

export function QuoteResponse({ token, business }: { token: string; business: string }) {
  const [state, action, pending] = useActionState(publicQuoteResponse, undefined);
  if (state?.ok === "accepted") return <div className="card bg-emerald-50 p-5 text-center font-semibold text-emerald-700">Thanks! You&apos;re booked in - {business} will be in touch.</div>;
  if (state?.ok === "declined") return <div className="card p-5 text-center text-slate-600">No worries - thanks for letting us know.</div>;
  return (
    <form action={action} className="card space-y-3 p-5">
      <input type="hidden" name="token" value={token} />
      <h2 className="text-lg font-semibold">Happy with this quote?</h2>
      {state?.error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{state.error}</p>}
      <label className="block"><span className="label">Your name</span><input name="name" className="input" autoComplete="name" /></label>
      <div className="flex gap-2">
        <button className="btn-success flex-1" name="decision" value="accept" disabled={pending}>Accept quote</button>
        <button className="btn-ghost" name="decision" value="decline" disabled={pending}>Decline</button>
      </div>
    </form>
  );
}
