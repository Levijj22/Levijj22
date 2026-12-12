import Link from "next/link";
import { notFound } from "next/navigation";
import { Submit } from "@/components/client";
import { JobCard } from "@/components/JobCard";
import { Field, PageHeader, Section, Badge } from "@/components/ui";
import { deleteJobAction, updateJobAction } from "@/lib/actions";
import { getSettings } from "@/lib/data";
import { jobById } from "@/lib/views";
import { centsToInput, fmtDate, int } from "@/lib/util";

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [job, s] = await Promise.all([jobById(int(id)), getSettings()]);
  if (!job) notFound();
  return (
    <div className="max-w-2xl space-y-4">
      <PageHeader title={job.name} back={`/?d=${job.date}`} sub={<>{fmtDate(job.date, { weekday: "long", day: "numeric", month: "long" })} · <Badge status={job.status} /></>}
        actions={<Link className="btn-secondary btn-sm" href={`/customers/${job.customer_id}`}>Customer</Link>} />
      <JobCard job={job} onWay={s.msg_on_way} invoiceMsg={s.msg_invoice} business={s.business_name} />
      <Section title="Edit this visit">
        <form action={updateJobAction} className="space-y-3">
          <input type="hidden" name="id" value={job.id} />
          <Field label="Description"><input name="description" className="input" defaultValue={job.description} /></Field>
          <Field label="Price $ (inc GST)"><input name="price" className="input" inputMode="decimal" defaultValue={centsToInput(job.price_cents)} /></Field>
          <Field label="Notes for this visit"><textarea name="notes" className="input" rows={2} defaultValue={job.notes} /></Field>
          <div className="flex justify-between">
            <Submit>Save</Submit>
          </div>
        </form>
        <p className="muted mt-2">Changes here only affect this visit. To change the regular price or frequency, edit the service on the customer.</p>
      </Section>
      <form action={deleteJobAction}>
        <input type="hidden" name="id" value={job.id} />
        <Submit className="btn-danger btn-sm" confirm="Delete this visit? A one-off job will be removed for good.">Delete visit</Submit>
      </form>
    </div>
  );
}
