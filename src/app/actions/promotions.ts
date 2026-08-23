"use server";

import prisma from "@/lib/db";
import { DiscountType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/require-auth";

export async function getPromotions() {
  const promos = await prisma.promotion.findMany({
    orderBy: { createdAt: "desc" }
  });
  return promos.map((p) => ({
    ...p,
    discountValue: Number(p.discountValue),
    minOrderAmount: p.minOrderAmount != null ? Number(p.minOrderAmount) : null,
  }));
}

export async function createPromotion(data: {
  name: string;
  code?: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number;
  startDate: Date;
  endDate: Date;
}) {
  try {
    await requireRole("OWNER", "MANAGER");
    const promo = await prisma.promotion.create({
      data: {
        name: data.name,
        code: data.code || null,
        discountType: data.discountType,
        discountValue: data.discountValue,
        minOrderAmount: data.minOrderAmount || null,
        startDate: data.startDate,
        endDate: data.endDate,
        isActive: true,
      }
    });

    revalidatePath("/promotions");
    revalidatePath("/pos");
    return { 
      success: true, 
      data: {
        ...promo,
        discountValue: Number(promo.discountValue),
        minOrderAmount: promo.minOrderAmount != null ? Number(promo.minOrderAmount) : null,
      }
    };
  } catch (error: any) {
    console.error("Create promotion error:", error);
    return { success: false, error: error.message };
  }
}

export async function togglePromotionStatus(id: string, isActive: boolean) {
  try {
    await requireRole("OWNER", "MANAGER");
    const promo = await prisma.promotion.update({
      where: { id },
      data: { isActive }
    });
    revalidatePath("/promotions");
    revalidatePath("/pos");
    return { 
      success: true, 
      data: {
        ...promo,
        discountValue: Number(promo.discountValue),
        minOrderAmount: promo.minOrderAmount != null ? Number(promo.minOrderAmount) : null,
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
