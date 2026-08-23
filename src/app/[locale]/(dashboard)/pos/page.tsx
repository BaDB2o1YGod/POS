import { getPosProducts, getActivePromotions } from "@/app/actions/pos";
import { getActiveShift } from "@/app/actions/shift";
import POSInterface from "./components/pos-interface";
import OpenShiftOverlay from "./components/open-shift-overlay";
import prisma from "@/lib/db";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export default async function POSPage() {
  const session = await getServerSession(authOptions);
  const userRole = session?.user?.role || "CASHIER";

  // Get a default branch for MVP
  let branch = await prisma.branch.findFirst();
  if (!branch) {
    branch = await prisma.branch.create({
      data: { name: "Main Branch", location: "Bangkok" }
    });
  }

  const rawProducts = await getPosProducts(branch.id);
  const rawPromotions = await getActivePromotions();

  // Serialize Decimal fields
  const products = rawProducts.map((p: any) => ({
    ...p,
    price: Number(p.price),
    cost: p.cost != null ? Number(p.cost) : null,
    stock: p.stock?.map((s: any) => ({ ...s, quantity: Number(s.quantity) })),
  }));
  const promotions = rawPromotions.map((promo: any) => ({
    ...promo,
    discountValue: Number(promo.discountValue),
    minOrderAmount: promo.minOrderAmount != null ? Number(promo.minOrderAmount) : null,
  }));

  // Get active shift
  const activeShift = await getActiveShift(branch.id);

  if (!activeShift) {
    return (
      <div className="h-[calc(100vh-6rem)] w-full flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <OpenShiftOverlay branchId={branch.id} />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-6rem)] w-full">
      <POSInterface 
        products={products} 
        branchId={branch.id} 
        promotions={promotions} 
        shiftId={activeShift.id}
        userRole={userRole}
      />
    </div>
  );
}
