import Link from "next/link";
import { QuoteForm } from "@/components/QuoteForm";
import { PageHeader } from "@/components/ui";
import { q } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { int } from "@/lib/util";

export const metadata = { title: "New quote" };

export default async function NewQuote({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const sp = await searchParams;
  const [s, customers] = await Promise.all([getSettings(), q<{ id: number; name: string; suburb: string }>(`SELECT id, name, suburb FROM customers WHERE active ORDER BY name`)]);
  return (
    <div className="max-w-2xl">
      <PageHeader title="New quote" back="/quotes" sub={<>New lead? <Link className="link" href="/customers/new">Add them as a customer</Link> first.</>} />
      <QuoteForm customers={customers} pre={int(sp.customer)} gst={s.gst_registered} />
    </div>
  );
}
