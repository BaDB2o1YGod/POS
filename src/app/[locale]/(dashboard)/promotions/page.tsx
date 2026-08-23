import { getPromotions } from "@/app/actions/promotions";
import PromotionList from "./components/promotion-list";
import AddPromotionDialog from "./components/add-promotion-dialog";
import { getTranslations } from "next-intl/server";

export default async function PromotionsPage() {
  const promotions = await getPromotions();
  const t = await getTranslations("promotions");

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
          <AddPromotionDialog />
        </div>
      </div>

      <PromotionList initialPromotions={promotions} />
    </div>
  );
}
