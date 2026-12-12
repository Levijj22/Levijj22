"use client";
import { useActionState } from "react";
import { loginAction, setupAction, type FormState } from "@/lib/actions";

function Err({ s }: { s: FormState }) {
  return s?.error ? <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{s.error}</p> : null;
}

export function LoginForm({ demoEmail, demoPassword }: { demoEmail?: string; demoPassword?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="space-y-3">
      <Err s={state} />
      <label className="block"><span className="label">Email</span><input className="input" name="email" type="email" autoComplete="email" required defaultValue={state?.values?.email ?? demoEmail} key={state?.values?.email} /></label>
      <label className="block"><span className="label">Password</span><input className="input" name="password" type="password" autoComplete="current-password" required autoFocus={!!state?.error} defaultValue={state?.error ? undefined : demoPassword} /></label>
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export function SetupForm() {
  const [state, action, pending] = useActionState(setupAction, undefined);
  return (
    <form action={action} className="space-y-3">
      <Err s={state} />
      <label className="block"><span className="label">Business name</span><input className="input" name="business_name" placeholder="Crystal Clear Windows" required defaultValue={state?.values?.business_name} /></label>
      <label className="block"><span className="label">Your name</span><input className="input" name="name" autoComplete="name" required defaultValue={state?.values?.name} /></label>
      <label className="block"><span className="label">Email</span><input className="input" name="email" type="email" autoComplete="email" required defaultValue={state?.values?.email} /></label>
      <label className="block"><span className="label">Password (8+ characters)</span><input className="input" name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Setting up…" : "Create account"}</button>
    </form>
  );
}
