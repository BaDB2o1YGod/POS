"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { openShift } from "@/app/actions/shift";
import { Lock } from "lucide-react";

export default function OpenShiftOverlay({ branchId }: { branchId: string }) {
  const [loading, setLoading] = useState(false);
  const t = useTranslations("pos");
  const tCommon = useTranslations("common");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const startingCash = Number(formData.get("startingCash"));
    
    const res = await openShift({
      branchId,
      startingCash
    });

    setLoading(false);
    if (!res.success) {
      alert("Failed to open shift: " + res.error);
    }
  };

  return (
    <Card className="w-[400px] shadow-lg border-primary/20">
      <CardHeader className="text-center pb-4">
        <div className="mx-auto bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center mb-4">
          <Lock className="h-6 w-6 text-primary" />
        </div>
        <CardTitle className="text-2xl">{t("shift_closed")}</CardTitle>
        <CardDescription>
          {t("shift_closed_desc")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="startingCash">{t("starting_cash")}</Label>
            <Input 
              id="startingCash" 
              name="startingCash" 
              type="number" 
              step="0.01" 
              placeholder={t("starting_cash_placeholder")}
              required 
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? tCommon("loading") : t("open_shift")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
