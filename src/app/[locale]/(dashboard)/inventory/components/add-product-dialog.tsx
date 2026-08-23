"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { createProduct } from "@/app/actions/inventory";
import { useTranslations } from "next-intl";

export default function AddProductDialog({ categories }: { categories: any[] }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const t = useTranslations("inventory");
  const tCommon = useTranslations("common");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      sku: formData.get("sku") as string,
      price: Number(formData.get("price")),
      cost: Number(formData.get("cost")),
      type: formData.get("type") as string,
      categoryId: formData.get("categoryId") as string,
    };

    const res = await createProduct(data);
    
    setLoading(false);
    if (res.success) {
      setOpen(false);
    } else {
      alert("Failed to create product: " + res.error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger 
        render={
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            {t("add_product")}
          </Button>
        } 
      />
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t("add_new_product")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid gap-2">
            <Label htmlFor="name">{t("product_name")}</Label>
            <Input id="name" name="name" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="sku">{t("table_sku")}</Label>
              <Input id="sku" name="sku" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="type">{t("table_type")}</Label>
              <Select name="type" defaultValue="STANDARD">
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="STANDARD">Standard</SelectItem>
                  <SelectItem value="RECIPE">Recipe (BOM)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="price">{t("sale_price")}</Label>
              <Input id="price" name="price" type="number" step="0.01" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="cost">{t("table_cost")}</Label>
              <Input id="cost" name="cost" type="number" step="0.01" />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="categoryId">{t("table_category")}</Label>
            <Select name="categoryId">
              <SelectTrigger>
                <SelectValue placeholder={t("select_category")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Category</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={loading}>
              {loading ? tCommon("loading") : t("save_product")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
