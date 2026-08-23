import { getProducts, getCategories, getBranches } from "@/app/actions/inventory";
import ProductList from "./components/product-list";
import AddProductDialog from "./components/add-product-dialog";
import { Button } from "@/components/ui/button";
import { getTranslations } from "next-intl/server";

export default async function InventoryPage() {
  const rawProducts = await getProducts();
  const categories = await getCategories();
  const branches = await getBranches();
  const t = await getTranslations("inventory");

  // Serialize Decimal fields so they can cross the Server → Client boundary
  const products = rawProducts.map((p: any) => ({
    ...p,
    price: Number(p.price),
    cost: p.cost != null ? Number(p.cost) : null,
    stock: p.stock?.map((s: any) => ({
      ...s,
      quantity: Number(s.quantity),
    })),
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
          <Button variant="outline">{t("manage_categories")}</Button>
          <AddProductDialog categories={categories} />
        </div>
      </div>

      <ProductList initialProducts={products} categories={categories} branches={branches} />
    </div>
  );
}
