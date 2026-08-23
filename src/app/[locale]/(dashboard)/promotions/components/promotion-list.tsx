"use client";

import { useState } from "react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { togglePromotionStatus } from "@/app/actions/promotions";
import { format } from "date-fns";
import { useTranslations } from "next-intl";

export default function PromotionList({ initialPromotions }: { initialPromotions: any[] }) {
  const [promotions, setPromotions] = useState(initialPromotions);
  const t = useTranslations("promotions");

  const handleToggle = async (id: string, currentStatus: boolean) => {
    // Optimistic UI update
    setPromotions(prev => prev.map(p => p.id === id ? { ...p, isActive: !currentStatus } : p));
    const res = await togglePromotionStatus(id, !currentStatus);
    if (!res.success) {
      // Revert if failed
      setPromotions(prev => prev.map(p => p.id === id ? { ...p, isActive: currentStatus } : p));
      alert("Failed to update status: " + res.error);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg border shadow-sm">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("table_status")}</TableHead>
            <TableHead>{t("table_name")}</TableHead>
            <TableHead>{t("table_code")}</TableHead>
            <TableHead>{t("table_discount")}</TableHead>
            <TableHead>{t("table_min_order")}</TableHead>
            <TableHead>{t("table_valid_period")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {promotions.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                {t("no_promotions")}
              </TableCell>
            </TableRow>
          ) : (
            promotions.map((promo) => {
              const now = new Date();
              const isExpired = new Date(promo.endDate) < now;
              const isFuture = new Date(promo.startDate) > now;
              
              let statusText = promo.isActive ? "Active" : "Inactive";
              let badgeVar = promo.isActive ? "default" : "secondary";
              if (promo.isActive) {
                if (isExpired) {
                  statusText = "Expired";
                  badgeVar = "destructive";
                } else if (isFuture) {
                  statusText = "Scheduled";
                  badgeVar = "outline";
                }
              }

              return (
                <TableRow key={promo.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch 
                        checked={promo.isActive} 
                        onCheckedChange={() => handleToggle(promo.id, promo.isActive)} 
                      />
                      <Badge variant={badgeVar as any} className="text-[10px]">
                        {statusText}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{promo.name}</TableCell>
                  <TableCell>{promo.code || "-"}</TableCell>
                  <TableCell>
                    {promo.discountType === "PERCENTAGE" 
                      ? `${Number(promo.discountValue)}%` 
                      : `฿${Number(promo.discountValue)}`
                    }
                  </TableCell>
                  <TableCell>
                    {promo.minOrderAmount ? `฿${Number(promo.minOrderAmount)}` : "None"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {format(new Date(promo.startDate), "dd MMM yyyy")} - {format(new Date(promo.endDate), "dd MMM yyyy")}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
