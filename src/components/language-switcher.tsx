"use client";

import { useTransition } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/routing";
import { Button } from "@/components/ui/button";

export function LanguageSwitcher() {
  const [isPending, startTransition] = useTransition();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  function onSelectChange(nextLocale: "en" | "th") {
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant={locale === "th" ? "default" : "outline"}
        size="sm"
        className="h-8 px-3 text-xs"
        disabled={isPending}
        onClick={() => onSelectChange("th")}
      >
        TH
      </Button>
      <Button
        variant={locale === "en" ? "default" : "outline"}
        size="sm"
        className="h-8 px-3 text-xs"
        disabled={isPending}
        onClick={() => onSelectChange("en")}
      >
        EN
      </Button>
    </div>
  );
}
