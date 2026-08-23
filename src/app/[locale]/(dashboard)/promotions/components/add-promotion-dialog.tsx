"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { createPromotion } from "@/app/actions/promotions";
import { useTranslations } from "next-intl";

export default function AddPromotionDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const t = useTranslations("promotions");
  const tCommon = useTranslations("common");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      code: formData.get("code") as string,
      discountType: formData.get("discountType") as any,
      discountValue: Number(formData.get("discountValue")),
      minOrderAmount: formData.get("minOrderAmount") ? Number(formData.get("minOrderAmount")) : undefined,
      startDate: new Date(formData.get("startDate") as string),
      endDate: new Date(formData.get("endDate") as string),
    };

    const res = await createPromotion(data);
    
    setLoading(false);
    if (res.success) {
      setOpen(false);
    } else {
      alert("Failed to create promotion: " + res.error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger 
        render={
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            {t("add_promotion")}
          </Button>
        } 
      />
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t("create_new")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid gap-2">
            <Label htmlFor="name">{t("promo_name")}</Label>
            <Input id="name" name="name" placeholder={t("promo_name_placeholder")} required />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="discountType">{t("discount_type")}</Label>
              <Select name="discountType" defaultValue="PERCENTAGE">
                <SelectTrigger>
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                  <SelectItem value="FIXED_AMOUNT">Fixed Amount (฿)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="discountValue">{t("discount_value")}</Label>
              <Input id="discountValue" name="discountValue" type="number" step="0.01" required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="code">{t("promo_code")}</Label>
              <Input id="code" name="code" placeholder={t("promo_code_placeholder")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="minOrderAmount">{t("min_order_amount")}</Label>
              <Input id="minOrderAmount" name="minOrderAmount" type="number" step="0.01" placeholder={t("optional")} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="startDate">{t("start_date")}</Label>
              <Input id="startDate" name="startDate" type="datetime-local" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="endDate">{t("end_date")}</Label>
              <Input id="endDate" name="endDate" type="datetime-local" required />
            </div>
          </div>
          
          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={loading}>
              {loading ? tCommon("loading") : t("save_promotion")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
