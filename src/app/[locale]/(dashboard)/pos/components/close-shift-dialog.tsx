"use client";

import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getShiftSummary, closeShift } from "@/app/actions/shift";
import { 
  LogOut, 
  Calculator, 
  Receipt, 
  CheckCircle2, 
  AlertTriangle, 
  AlertCircle, 
  Printer, 
  Coins, 
  Banknote,
  Sparkles,
  ShieldCheck
} from "lucide-react";
import { useTranslations } from "next-intl";

interface CloseShiftDialogProps {
  shiftId: string;
  userRole?: string;
  trigger?: React.ReactElement;
}

const BILL_DENOMINATIONS = [1000, 500, 100, 50, 20];
const COIN_DENOMINATIONS = [10, 5, 2, 1];

export default function CloseShiftDialog({ shiftId, userRole = "CASHIER", trigger }: CloseShiftDialogProps) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("count");
  const [loading, setLoading] = useState(false);
  const [closing, setClosing] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  
  // Denomination counts
  const [billCounts, setBillCounts] = useState<Record<number, string>>({
    1000: "", 500: "", 100: "", 50: "", 20: ""
  });
  const [coinCounts, setCoinCounts] = useState<Record<number, string>>({
    10: "", 5: "", 2: "", 1: ""
  });
  const [directCash, setDirectCash] = useState<string>("");
  const [useDenomination, setUseDenomination] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>("");

  const t = useTranslations("pos");
  const tCommon = useTranslations("common");

  const isOwnerOrManager = userRole === "OWNER" || userRole === "MANAGER";

  // Load summary when modal opens (only if owner/manager or needed for expected cash calculation)
  useEffect(() => {
    if (open && shiftId) {
      setLoading(true);
      getShiftSummary(shiftId).then((res) => {
        if (res.success && res.data) {
          setSummary(res.data);
        }
        setLoading(false);
      });
    }
  }, [open, shiftId]);

  // Calculate actual cash from denominations or direct input
  const calculatedActualCash = useMemo(() => {
    if (!useDenomination) {
      const parsed = parseFloat(directCash);
      return isNaN(parsed) ? 0 : parsed;
    }
    let total = 0;
    BILL_DENOMINATIONS.forEach((d) => {
      const count = parseInt(billCounts[d] || "0", 10);
      if (!isNaN(count)) total += count * d;
    });
    COIN_DENOMINATIONS.forEach((d) => {
      const count = parseInt(coinCounts[d] || "0", 10);
      if (!isNaN(count)) total += count * d;
    });
    return total;
  }, [useDenomination, directCash, billCounts, coinCounts]);

  const expectedCash = summary?.expectedCash || 0;
  const diff = calculatedActualCash - expectedCash;

  const handleCloseShift = async () => {
    if (isOwnerOrManager && diff !== 0 && !notes.trim()) {
      alert(t("discrepancy_reason"));
      return;
    }

    setClosing(true);
    const res = await closeShift({
      shiftId,
      actualCash: calculatedActualCash,
      notes: notes.trim() || undefined,
    });
    setClosing(false);

    if (res.success) {
      alert(t("shift_closed_success"));
      setOpen(false);
      window.location.reload();
    } else {
      alert(res.error || "Failed to close shift");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Cash Counting Component
  const renderCashCountingSection = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between bg-muted/40 p-2.5 rounded-lg border">
        <span className="text-sm font-medium">{t("denomination_counter")}</span>
        <Button 
          type="button"
          variant="ghost" 
          size="sm" 
          className="text-xs text-primary"
          onClick={() => setUseDenomination(!useDenomination)}
        >
          {useDenomination ? "สลับไปกรอกยอดรวมโดยตรง" : "สลับไปใช้ตัวช่วยนับเหรียญ/แบงก์"}
        </Button>
      </div>

      {useDenomination ? (
        <div className="space-y-4">
          {/* Banknotes */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">
              <Banknote className="h-3.5 w-3.5 text-green-600" />
              {t("bills")}
            </div>
            <div className="grid grid-cols-5 gap-2">
              {BILL_DENOMINATIONS.map((d) => (
                <div key={d} className="space-y-1 text-center bg-gray-50 dark:bg-gray-800 p-2 rounded-lg border">
                  <Label className="text-xs font-semibold text-primary">฿{d}</Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={billCounts[d]}
                    onChange={(e) => setBillCounts({ ...billCounts, [d]: e.target.value })}
                    className="h-8 text-center text-sm font-medium"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    = ฿{((parseInt(billCounts[d] || "0", 10) || 0) * d).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Coins */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">
              <Coins className="h-3.5 w-3.5 text-amber-600" />
              {t("coins")}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {COIN_DENOMINATIONS.map((d) => (
                <div key={d} className="space-y-1 text-center bg-gray-50 dark:bg-gray-800 p-2 rounded-lg border">
                  <Label className="text-xs font-semibold text-primary">฿{d}</Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={coinCounts[d]}
                    onChange={(e) => setCoinCounts({ ...coinCounts, [d]: e.target.value })}
                    className="h-8 text-center text-sm font-medium"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    = ฿{((parseInt(coinCounts[d] || "0", 10) || 0) * d).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2 py-4">
          <Label htmlFor="directCash" className="text-sm font-medium">
            {t("direct_cash_input")}
          </Label>
          <Input
            id="directCash"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={directCash}
            onChange={(e) => setDirectCash(e.target.value)}
            className="text-lg font-bold h-12"
          />
        </div>
      )}

      {/* Total Counted Banner */}
      <div className="bg-primary/10 border border-primary/30 rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground font-medium">{t("actual_cash_counted")}</p>
          <p className="text-2xl font-black text-primary">
            ฿{calculatedActualCash.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        {isOwnerOrManager ? (
          <Button onClick={() => setActiveTab("summary")} className="gap-1.5 font-semibold">
            ถัดไป: ตรวจสอบยอดขาย
          </Button>
        ) : (
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <ShieldCheck className="h-4 w-4 text-green-600" />
            ระบบบันทึกยอดนับแบบ Blind Close
          </div>
        )}
      </div>

      {/* Cashier Specific: Simple notes and submit without revealing sales breakdown */}
      {!isOwnerOrManager && (
        <div className="space-y-4 pt-2 border-t">
          <div className="space-y-1.5">
            <Label htmlFor="cashierNotes" className="text-xs font-medium">
              หมายเหตุเพิ่มเติม (ไม่บังคับ)
            </Label>
            <Input
              id="cashierNotes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ระบุข้อความหรือหมายเหตุสำหรับกะนี้..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={closing}>
              {tCommon("cancel")}
            </Button>
            <Button 
              type="button" 
              variant="destructive" 
              onClick={handleCloseShift} 
              disabled={closing}
              className="font-semibold gap-1.5"
            >
              <LogOut className="h-4 w-4" />
              {closing ? tCommon("loading") : t("confirm_close_shift")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          trigger || (
            <Button 
              variant="outline" 
              className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 gap-1.5 h-9"
            >
              <LogOut className="h-4 w-4" />
              {t("close_shift")}
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <LogOut className="h-5 w-5 text-red-600" />
            {t("close_shift_title")}
          </DialogTitle>
          <DialogDescription>
            {isOwnerOrManager 
              ? t("close_shift_desc") 
              : "กรุณานับเงินสดจริงทั้งหมดที่อยู่ในลิ้นชัก และกดยืนยันปิดกะ"}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-12 text-center text-muted-foreground flex flex-col items-center gap-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p>{tCommon("loading")}</p>
          </div>
        ) : isOwnerOrManager ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 pt-1">
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="count" className="gap-2">
                <Calculator className="h-4 w-4" />
                {t("step_cash_count")}
              </TabsTrigger>
              <TabsTrigger value="summary" className="gap-2">
                <Receipt className="h-4 w-4" />
                {t("step_summary")}
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: Cash Counting for Owner / Manager */}
            <TabsContent value="count" className="space-y-4">
              {renderCashCountingSection()}
            </TabsContent>

            {/* TAB 2: Shift Revenue & Reconciliation (OWNER/MANAGER ONLY) */}
            <TabsContent value="summary" className="space-y-4">
              {/* Sales & Revenue Breakdown */}
              <div className="bg-gray-50 dark:bg-gray-800/60 rounded-xl p-4 border space-y-3">
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="font-bold text-sm text-foreground flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-primary" />
                    {t("net_revenue")}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {summary?.totalOrders || 0} {t("total_orders")}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t("gross_sales")}:</span>
                    <span>฿{Number(summary?.grossSales || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t("total_discounts")}:</span>
                    <span className="text-red-500">-฿{Number(summary?.totalDiscount || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-primary text-base col-span-2 pt-1 border-t">
                    <span>{t("net_revenue")}:</span>
                    <span>฿{Number(summary?.netRevenue || 0).toFixed(2)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t text-muted-foreground">
                  <div className="flex justify-between">
                    <span>{t("cash_sales")}:</span>
                    <span className="font-semibold text-foreground">฿{Number(summary?.cashSales || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t("card_sales")}:</span>
                    <span className="font-semibold text-foreground">฿{Number(summary?.cardSales || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Cash Reconciliation */}
              <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border space-y-3 shadow-sm">
                <h4 className="font-bold text-sm">{t("expected_cash_drawer")}</h4>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t("starting_cash_drawer")}:</span>
                    <span>฿{Number(summary?.startingCash || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t("cash_sales")}:</span>
                    <span>+฿{Number(summary?.cashSales || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-semibold border-t pt-1">
                    <span>{t("expected_cash_drawer")}:</span>
                    <span className="text-foreground">฿{expectedCash.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span>{t("actual_cash_counted")}:</span>
                    <span className="text-primary font-bold">฿{calculatedActualCash.toFixed(2)}</span>
                  </div>
                </div>

                {/* Discrepancy Alert */}
                <div className={`p-3 rounded-lg border flex items-center justify-between text-sm ${
                  diff === 0 
                    ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-900" 
                    : diff > 0 
                      ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900" 
                      : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900"
                }`}>
                  <div className="flex items-center gap-2 font-semibold">
                    {diff === 0 ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    ) : diff > 0 ? (
                      <AlertCircle className="h-5 w-5 text-amber-600" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-red-600" />
                    )}
                    <span>
                      {diff === 0 
                        ? t("exact_match") 
                        : diff > 0 
                          ? t("cash_over", { amount: diff.toFixed(2) }) 
                          : t("cash_short", { amount: Math.abs(diff).toFixed(2) })}
                    </span>
                  </div>
                  <span className="font-mono font-bold">
                    {diff > 0 ? `+฿${diff.toFixed(2)}` : diff < 0 ? `-฿${Math.abs(diff).toFixed(2)}` : "฿0.00"}
                  </span>
                </div>

                {/* Mandatory / Optional notes for discrepancy */}
                <div className="space-y-1.5 pt-1">
                  <Label htmlFor="closeNotes" className="text-xs">
                    {diff !== 0 ? (
                      <span className="text-red-600 font-bold">* {t("discrepancy_reason")}</span>
                    ) : (
                      <span>{t("discrepancy_reason")}</span>
                    )}
                  </Label>
                  <Input
                    id="closeNotes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t("discrepancy_reason_placeholder")}
                    className={diff !== 0 && !notes ? "border-red-300 focus-visible:ring-red-400" : ""}
                  />
                </div>
              </div>

              <div className="flex justify-between items-center pt-2">
                <Button type="button" variant="outline" size="sm" onClick={handlePrint} className="gap-1.5 text-xs">
                  <Printer className="h-3.5 w-3.5" />
                  {t("print_z_report")}
                </Button>

                <div className="flex gap-2">
                  <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={closing}>
                    {tCommon("cancel")}
                  </Button>
                  <Button 
                    type="button" 
                    variant="destructive" 
                    onClick={handleCloseShift} 
                    disabled={closing || (diff !== 0 && !notes.trim())}
                    className="font-semibold"
                  >
                    {closing ? tCommon("loading") : t("confirm_close_shift")}
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        ) : (
          /* Cashier View: Only Cash Counting (Blind Close) */
          renderCashCountingSection()
        )}
      </DialogContent>
    </Dialog>
  );
}
