"use client";
import { useFormStatus } from "react-dom";
import { useState, type ReactNode } from "react";

export function Submit({ children, className = "btn-primary", confirm: confirmMsg, name, value, title }: {
  children: ReactNode; className?: string; confirm?: string; name?: string; value?: string; title?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      title={title}
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (confirmMsg && !window.confirm(confirmMsg)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

export function CopyButton({ text, label = "Copy link", className = "btn-secondary btn-sm" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const url = text.startsWith("/") ? window.location.origin + text : text;
        try {
          if (navigator.share && /iPhone|Android/i.test(navigator.userAgent)) await navigator.share({ url });
          else await navigator.clipboard.writeText(url);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {}
      }}
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

/** SMS link that fills in the absolute public URL client-side. */
export function SmsLink({ phone, body, linkPath, children, className = "btn-secondary btn-sm" }: {
  phone: string; body: string; linkPath?: string; children: ReactNode; className?: string;
}) {
  return (
    <a
      className={className}
      href="#"
      onClick={(e) => {
        e.preventDefault();
        const text = linkPath ? body.replace("{link}", window.location.origin + linkPath) : body;
        window.location.href = `sms:${phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(text)}`;
      }}
    >
      {children}
    </a>
  );
}

export function PrintButton({ className = "btn-secondary" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      Print / Save PDF
    </button>
  );
}

type Item = { description: string; qty: string; unit: string };

export function LineItems({ initial, gst, suggestions = [] }: { initial?: { description: string; qty: number; unit_cents: number }[]; gst: boolean; suggestions?: string[] }) {
  const [items, setItems] = useState<Item[]>(
    initial?.length
      ? initial.map((i) => ({ description: i.description, qty: String(i.qty), unit: (i.unit_cents / 100).toFixed(2) }))
      : [{ description: "", qty: "1", unit: "" }],
  );
  const total = items.reduce((s, i) => s + Math.round((parseFloat(i.qty) || 0) * Math.round((parseFloat(i.unit) || 0) * 100)), 0);
  const set = (k: number, patch: Partial<Item>) => setItems(items.map((it, i) => (i === k ? { ...it, ...patch } : it)));
  const fmt = (c: number) => (c / 100).toLocaleString("en-AU", { style: "currency", currency: "AUD" });
  return (
    <div>
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <datalist id="item-suggestions">
        {suggestions.map((s) => <option key={s} value={s} />)}
      </datalist>
      <div className="space-y-2">
        {items.map((it, k) => (
          <div key={k} className="grid grid-cols-12 gap-2">
            <input className="input col-span-12 sm:col-span-7" placeholder="e.g. External windows & screens" list="item-suggestions"
              value={it.description} onChange={(e) => set(k, { description: e.target.value })} />
            <input className="input col-span-3 sm:col-span-1" inputMode="decimal" placeholder="Qty" value={it.qty}
              onChange={(e) => set(k, { qty: e.target.value })} />
            <input className="input col-span-6 sm:col-span-3" inputMode="decimal" placeholder="Price $ (inc GST)" value={it.unit}
              onChange={(e) => set(k, { unit: e.target.value })} />
            <button type="button" className="btn-ghost col-span-3 sm:col-span-1" aria-label="Remove line"
              onClick={() => setItems(items.length > 1 ? items.filter((_, i) => i !== k) : [{ description: "", qty: "1", unit: "" }])}>
              ✕
            </button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <button type="button" className="btn-secondary btn-sm" onClick={() => setItems([...items, { description: "", qty: "1", unit: "" }])}>
          + Add line
        </button>
        <div className="text-right text-sm">
          <div className="text-lg font-bold">{fmt(total)}</div>
          {gst && <div className="text-slate-500">incl. GST {fmt(Math.round(total / 11))}</div>}
        </div>
      </div>
    </div>
  );
}
