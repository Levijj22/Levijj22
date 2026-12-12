import { CustomerForm } from "@/components/CustomerForm";
import { PageHeader } from "@/components/ui";
import { allAreas } from "@/lib/areas";

export const metadata = { title: "New customer" };

export default async function NewCustomer() {
  return (
    <div className="max-w-2xl">
      <PageHeader title="New customer" back="/customers" />
      <CustomerForm areas={await allAreas()} />
    </div>
  );
}
