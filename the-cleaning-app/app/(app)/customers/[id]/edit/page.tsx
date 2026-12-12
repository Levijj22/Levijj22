import { notFound } from "next/navigation";
import { Submit } from "@/components/client";
import { CustomerForm } from "@/components/CustomerForm";
import { PageHeader } from "@/components/ui";
import { deleteCustomer, setCustomerActive } from "@/lib/actions";
import { allAreas } from "@/lib/areas";
import { q1 } from "@/lib/db";
import type { Customer } from "@/lib/data";
import { int } from "@/lib/util";

export default async function EditCustomer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await q1<Customer>(`SELECT * FROM customers WHERE id = $1`, [int(id)]);
  if (!c) notFound();
  return (
    <div className="max-w-2xl space-y-4">
      <PageHeader title={`Edit ${c.name}`} back={`/customers/${c.id}`} />
      <CustomerForm c={c} areas={await allAreas()} />
      <div className="card flex flex-wrap gap-2 p-4">
        <form action={setCustomerActive}>
          <input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={c.active ? "0" : "1"} />
          <Submit className="btn-secondary btn-sm" confirm={c.active ? "Archive this customer? Their upcoming visits are removed." : undefined}>
            {c.active ? "Archive customer" : "Restore customer"}
          </Submit>
        </form>
        <form action={deleteCustomer}>
          <input type="hidden" name="id" value={c.id} />
          <Submit className="btn-danger btn-sm" confirm={`Permanently delete ${c.name} and ALL their jobs, invoices and payments? This can't be undone.`}>Delete forever</Submit>
        </form>
      </div>
    </div>
  );
}
