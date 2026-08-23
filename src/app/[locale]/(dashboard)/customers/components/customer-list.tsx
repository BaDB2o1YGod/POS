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
import { Input } from "@/components/ui/input";
import { Search, User } from "lucide-react";
import { format } from "date-fns";
import { useTranslations } from "next-intl";

export default function CustomerList({ initialCustomers }: { initialCustomers: any[] }) {
  const [search, setSearch] = useState("");
  const t = useTranslations("customers");

  const filtered = initialCustomers.filter(c => 
    c.phone.includes(search) || 
    (c.firstName && c.firstName.toLowerCase().includes(search.toLowerCase())) ||
    (c.lastName && c.lastName.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg border shadow-sm">
      <div className="p-4 border-b flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
          <Input 
            placeholder={t("search")} 
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("table_customer")}</TableHead>
            <TableHead>{t("table_phone")}</TableHead>
            <TableHead>{t("table_gender")}</TableHead>
            <TableHead>{t("table_tier")}</TableHead>
            <TableHead className="text-right">{t("table_points")}</TableHead>
            <TableHead className="text-right">{t("table_spent")}</TableHead>
            <TableHead className="text-right">{t("table_joined")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                {t("no_customers")}
              </TableCell>
            </TableRow>
          ) : (
            filtered.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell>
                  <div className="flex items-center gap-2 font-medium">
                    <User className="h-4 w-4 text-gray-400" />
                    {customer.firstName} {customer.lastName}
                    {!customer.firstName && !customer.lastName && "-"}
                  </div>
                </TableCell>
                <TableCell>{customer.phone}</TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {customer.gender === "MALE"
                    ? t("gender_male")
                    : customer.gender === "FEMALE"
                    ? t("gender_female")
                    : customer.gender === "OTHER"
                    ? t("gender_other")
                    : "-"}
                </TableCell>
                <TableCell>
                  <Badge variant={customer.tier === "MEMBER" ? "secondary" : "default"} className="text-[10px]">
                    {customer.tier}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-medium text-primary">
                  {customer.points}
                </TableCell>
                <TableCell className="text-right">
                  ฿{Number(customer.totalSpent).toFixed(2)}
                </TableCell>
                <TableCell className="text-right text-muted-foreground text-xs">
                  {format(new Date(customer.createdAt), "dd MMM yyyy")}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
