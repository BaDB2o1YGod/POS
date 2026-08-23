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
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import AdjustStockDialog from "./adjust-stock-dialog";

export default function ProductList({ 
  initialProducts, 
  categories, 
  branches = [] 
}: { 
  initialProducts: any[]; 
  categories: any[]; 
  branches?: any[];
}) {
  const [search, setSearch] = useState("");
  const t = useTranslations("inventory");
  
  const filteredProducts = initialProducts.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.sku.toLowerCase().includes(search.toLowerCase())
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
            <TableHead>{t("table_sku")}</TableHead>
            <TableHead>{t("table_name")}</TableHead>
            <TableHead>{t("table_category")}</TableHead>
            <TableHead>{t("table_type")}</TableHead>
            <TableHead className="text-right">{t("table_price")}</TableHead>
            <TableHead className="text-right">{t("table_cost")}</TableHead>
            <TableHead className="text-right">{t("table_stock")}</TableHead>
            <TableHead className="text-right">{t("table_action")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredProducts.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                {t("no_products")}
              </TableCell>
            </TableRow>
          ) : (
            filteredProducts.map((product) => (
              <TableRow key={product.id}>
                <TableCell className="font-medium text-gray-600">{product.sku}</TableCell>
                <TableCell>{product.name}</TableCell>
                <TableCell>{product.category?.name || "-"}</TableCell>
                <TableCell>
                  <Badge variant={product.type === "RECIPE" ? "secondary" : "default"} className="text-xs">
                    {product.type}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">฿{Number(product.price).toFixed(2)}</TableCell>
                <TableCell className="text-right">
                  {product.cost ? `฿${Number(product.cost).toFixed(2)}` : "-"}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {product.stock?.reduce((acc: number, curr: any) => acc + Number(curr.quantity), 0) || 0}
                </TableCell>
                <TableCell className="text-right">
                  <AdjustStockDialog product={product} branches={branches} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
