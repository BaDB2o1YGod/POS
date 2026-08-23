"use server";

import prisma from "@/lib/db";
import { OrderStatus, PaymentMethod, MovementType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/require-auth";

export async function getPosProducts(branchId?: string) {
  return await prisma.product.findMany({
    where: { isArchived: false },
    include: { 
      category: true,
      stock: branchId ? { where: { branchId } } : true,
    },
    orderBy: { name: "asc" },
  });
}

export async function getActivePromotions() {
  return await prisma.promotion.findMany({
    where: { 
      isActive: true,
      startDate: { lte: new Date() },
      endDate: { gte: new Date() }
    },
    orderBy: { createdAt: "desc" }
  });
}

export type CartItem = {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
};

export async function checkoutOrder({
  items,
  branchId,
  paymentMethod,
  promotionId,
  customerId,
}: {
  items: CartItem[];
  branchId: string;
  paymentMethod: PaymentMethod;
  promotionId?: string;
  customerId?: string;
}) {
  try {
    await requireAuth();
    let earnedPoints = 0;
    const result = await prisma.$transaction(async (tx) => {
      // 1. Calculate totals
      let totalAmount = 0;
      for (const item of items) {
        totalAmount += item.price * item.quantity;
      }
      
      let discount = 0;
      if (promotionId) {
        const promo = await tx.promotion.findUnique({ where: { id: promotionId } });
        if (promo && promo.isActive) {
          if (!promo.minOrderAmount || totalAmount >= Number(promo.minOrderAmount)) {
            if (promo.discountType === "PERCENTAGE") {
              discount = totalAmount * (Number(promo.discountValue) / 100);
            } else {
              discount = Number(promo.discountValue);
            }
          }
        }
      }

      const netAmount = totalAmount - discount;

      // 2. Create Order
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const count = await tx.order.count({
        where: { orderNumber: { startsWith: `ORD-${dateStr}` } }
      });
      const orderNumber = `ORD-${dateStr}-${(count + 1).toString().padStart(4, "0")}`;

      const order = await tx.order.create({
        data: {
          orderNumber,
          branchId,
          totalAmount,
          discount,
          netAmount,
          promotionId,
          customerId,
          status: OrderStatus.PAID,
          items: {
            create: items.map(item => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.price,
              subTotal: item.price * item.quantity,
            }))
          },
          payments: {
            create: {
              amount: netAmount,
              method: paymentMethod,
            }
          }
        },
        include: { items: true }
      });

      // 3. Deduct Stock & Record Stock Movement
      for (const item of order.items) {
        // Find current stock
        const stock = await tx.inventoryStock.findUnique({
          where: { productId_branchId: { productId: item.productId, branchId } }
        });

        if (stock) {
          await tx.inventoryStock.update({
            where: { id: stock.id },
            data: { quantity: Number(stock.quantity) - Number(item.quantity) }
          });
        } else {
          // If no stock record, create one with negative balance (allowing backorder/oversell)
          await tx.inventoryStock.create({
            data: {
              productId: item.productId,
              branchId,
              quantity: -Number(item.quantity)
            }
          });
        }

        // Record stock movement
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            branchId,
            type: MovementType.SALE,
            quantity: -Number(item.quantity),
            referenceId: order.id,
            notes: `Sale for order ${order.orderNumber}`
          }
        });
      }

      // 4. Update Customer Points (1 point per 10 THB)
      let earnedPoints = 0;
      if (customerId && netAmount > 0) {
        earnedPoints = Math.floor(netAmount / 10);
        
        // Fetch current customer to check tier upgrade
        const currentCustomer = await tx.customer.findUnique({ where: { id: customerId } });
        const newTotalSpent = (currentCustomer ? Number(currentCustomer.totalSpent) : 0) + netAmount;
        
        let newTier = currentCustomer?.tier || "MEMBER";
        if (newTotalSpent >= 10000) newTier = "PLATINUM";
        else if (newTotalSpent >= 5000) newTier = "GOLD";
        else if (newTotalSpent >= 2000) newTier = "SILVER";

        if (earnedPoints > 0) {
          // Update customer
          await tx.customer.update({
            where: { id: customerId },
            data: {
              points: { increment: earnedPoints },
              totalSpent: { increment: netAmount },
              tier: newTier,
            }
          });

          // Record transaction
          await tx.loyaltyPointTransaction.create({
            data: {
              customerId,
              orderId: order.id,
              points: earnedPoints,
              type: "EARN",
              description: `Earned ${earnedPoints} points from order ${order.orderNumber} (฿10 = 1 pt)`
            }
          });
        } else {
          // Just update total spent and tier
          await tx.customer.update({
            where: { id: customerId },
            data: {
              totalSpent: { increment: netAmount },
              tier: newTier,
            }
          });
        }
      }

      return order;
    });

    revalidatePath("/pos");
    revalidatePath("/inventory");
    revalidatePath("/customers");
    return { 
      success: true, 
      data: {
        id: result.id,
        orderNumber: result.orderNumber,
        branchId: result.branchId,
        totalAmount: Number(result.totalAmount),
        discount: Number(result.discount),
        netAmount: Number(result.netAmount),
        earnedPoints,
        items: result.items?.map((item) => ({
          id: item.id,
          orderId: item.orderId,
          productId: item.productId,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          subTotal: Number(item.subTotal),
          notes: item.notes,
        })),
      } 
    };
  } catch (error: any) {
    console.error("Checkout error:", error);
    return { success: false, error: error.message };
  }
}
