import { getCustomers } from "@/app/actions/crm";
import CustomerList from "./components/customer-list";
import AddCustomerDialog from "./components/add-customer-dialog";
import { getTranslations } from "next-intl/server";

export default async function CustomersPage() {
  const rawCustomers = await getCustomers();
  const t = await getTranslations("customers");

  const customers = rawCustomers.map((c: any) => ({
    ...c,
    totalSpent: Number(c.totalSpent),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{t("title")}</h2>
          <p className="text-muted-foreground mt-1">
            {t("description")}
          </p>
        </div>
        <div className="flex gap-2">
          <AddCustomerDialog />
        </div>
      </div>

      <CustomerList initialCustomers={customers} />
    </div>
  );
}
