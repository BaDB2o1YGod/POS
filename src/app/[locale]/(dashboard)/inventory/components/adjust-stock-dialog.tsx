"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adjustStock } from "@/app/actions/inventory";
import { MovementType } from "@prisma/client";
import { SlidersHorizontal, ArrowDownCircle, ArrowUpCircle, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";

interface AdjustStockDialogProps {
  product: {
    id: string;
    name: string;
    sku: string;
    stock?: { branchId: string; quantity: number }[];
  };
  branches: { id: string; name: string }[];
  trigger?: React.ReactElement;
}

export default function AdjustStockDialog({ product, branches = [], trigger }: AdjustStockDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [branchId, setBranchId] = useState<string>(branches[0]?.id || "");
  const [type, setType] = useState<MovementType>(MovementType.IN);
  const [quantity, setQuantity] = useState<string>("");
  const [cost, setCost] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const t = useTranslations("inventory");
  const tCommon = useTranslations("common");

  // Get current stock for the selected branch
  const branchStockItem = product.stock?.find((s) => s.branchId === branchId);
  const currentStock = branchStockItem ? Number(branchStockItem.quantity) : (product.stock?.[0]?.quantity || 0);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const qtyNumber = parseFloat(quantity);
    if (isNaN(qtyNumber) || qtyNumber < 0) {
      alert("Please enter a valid positive number.");
      return;
    }

    if (!branchId && branches.length > 0) {
      alert("Please select a branch.");
      return;
    }

    const selectedBranch = branchId || branches[0]?.id || "main-branch";
    const costNumber = cost ? parseFloat(cost) : undefined;

    setLoading(true);

    const res = await adjustStock(
      product.id,
      selectedBranch,
      qtyNumber,
      type,
      costNumber,
      notes.trim() || undefined
    );

    setLoading(false);
    if (res.success) {
      alert(t("adjust_success"));
      setOpen(false);
      setQuantity("");
      setCost("");
      setNotes("");
      setType(MovementType.IN);
    } else {
      alert(t("adjust_failed", { error: res.error || "Unknown error" }));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => {
      setOpen(val);
      if (val && branches.length > 0 && !branchId) {
        setBranchId(branches[0].id);
      }
    }}>
      <DialogTrigger
        render={
          trigger ? (
            trigger
          ) : (
            <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs font-medium">
              <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
              {t("adjust_stock")}
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-primary" />
            {t("adjust_stock_title")}
          </DialogTitle>
          <DialogDescription>
            {t("adjust_stock_desc")}
          </DialogDescription>
        </DialogHeader>

        {/* Product summary banner */}
        <div className="bg-muted/40 rounded-lg p-3 border space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="font-semibold text-foreground">{product.name}</span>
            <span className="text-xs font-mono text-muted-foreground">{product.sku}</span>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{t("current_stock")}:</span>
            <span className="font-bold text-primary text-sm">{currentStock}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Branch selector if multiple branches */}
          {branches.length > 1 && (
            <div className="grid gap-2">
              <Label htmlFor="branch">{t("branch")}</Label>
              <Select value={branchId} onValueChange={(val) => setBranchId(val || "")}>
                <SelectTrigger id="branch">
                  <SelectValue placeholder={t("branch")} />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Movement Type selector */}
          <div className="grid gap-2">
            <Label htmlFor="movementType">{t("movement_type")}</Label>
            <Select value={type} onValueChange={(val) => setType(val as MovementType)}>
              <SelectTrigger id="movementType">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={MovementType.IN}>
                  <div className="flex items-center gap-2 text-green-600 font-medium">
                    <ArrowDownCircle className="h-4 w-4" />
                    {t("type_in")}
                  </div>
                </SelectItem>
                <SelectItem value={MovementType.OUT}>
                  <div className="flex items-center gap-2 text-red-600 font-medium">
                    <ArrowUpCircle className="h-4 w-4" />
                    {t("type_out")}
                  </div>
                </SelectItem>
                <SelectItem value={MovementType.ADJUST}>
                  <div className="flex items-center gap-2 text-blue-600 font-medium">
                    <RefreshCw className="h-4 w-4" />
                    {t("type_adjust")}
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Quantity */}
          <div className="grid gap-2">
            <Label htmlFor="quantity">
              {type === MovementType.ADJUST 
                ? t("type_adjust") 
                : t("quantity")}
            </Label>
            <Input
              id="quantity"
              name="quantity"
              type="number"
              min="0"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder={type === MovementType.ADJUST ? `${currentStock}` : "0"}
              required
            />
          </div>

          {/* Cost per unit (only for IN) */}
          {type === MovementType.IN && (
            <div className="grid gap-2">
              <Label htmlFor="cost">{t("cost_per_unit")}</Label>
              <Input
                id="cost"
                name="cost"
                type="number"
                min="0"
                step="0.01"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="฿ 0.00"
              />
            </div>
          )}

          {/* Notes */}
          <div className="grid gap-2">
            <Label htmlFor="notes">{t("notes")}</Label>
            <Input
              id="notes"
              name="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("notes_placeholder")}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              {tCommon("cancel")}
            </Button>
            <Button type="submit" disabled={loading || !quantity}>
              {loading ? tCommon("loading") : t("save_adjust")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
