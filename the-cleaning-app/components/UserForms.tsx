"use client";
import { useActionState } from "react";
import { addUserAction, changePasswordAction } from "@/lib/actions";

export function AddUserForm() {
  const [state, action, pending] = useActionState(addUserAction, undefined);
  return (
    <form action={action} className="grid gap-2 sm:grid-cols-4">
      <input name="name" className="input" placeholder="Name" required />
      <input name="email" type="email" className="input" placeholder="Email" required />
      <input name="password" type="password" className="input" placeholder="Temp password" minLength={8} required />
      <button className="btn-secondary" disabled={pending}>Add login</button>
      {state?.error && <p className="text-sm text-red-600 sm:col-span-4">{state.error}</p>}
      {state?.ok && <p className="text-sm text-emerald-700 sm:col-span-4">{state.ok}</p>}
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, undefined);
  return (
    <form action={action} className="grid gap-2 sm:grid-cols-3">
      <input name="current" type="password" className="input" placeholder="Current password" autoComplete="current-password" required />
      <input name="password" type="password" className="input" placeholder="New password" autoComplete="new-password" minLength={8} required />
      <button className="btn-secondary" disabled={pending}>Change password</button>
      {state?.error && <p className="text-sm text-red-600 sm:col-span-3">{state.error}</p>}
      {state?.ok && <p className="text-sm text-emerald-700 sm:col-span-3">{state.ok}</p>}
    </form>
  );
}
