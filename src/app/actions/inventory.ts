"use server";

import prisma from "@/lib/db";
import { MovementType, ProductType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/require-auth";

export async function createProduct(data: any) {
  try {
    await requireRole("OWNER", "MANAGER");
    const product = await prisma.product.create({
      data: {
        name: data.name,
        sku: data.sku,
        barcode: data.barcode || null,
        description: data.description || null,
        price: data.price,
        cost: data.cost || 0,
        type: data.type || ProductType.STANDARD,
        categoryId: data.categoryId || null,
      },
    });
    revalidatePath("/inventory");
    return { success: true, data: product };
  } catch (error: any) {
    console.error(error);
    return { success: false, error: error.message };
  }
}

export async function getProducts() {
  return await prisma.product.findMany({
    include: { category: true, stock: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getCategories() {
  return await prisma.category.findMany({
    orderBy: { name: "asc" },
  });
}

export async function createCategory(name: string, description?: string) {
  try {
    await requireRole("OWNER", "MANAGER");
    const category = await prisma.category.create({
      data: { name: name.trim(), description: description?.trim() },
    });
    revalidatePath("/inventory");
    return { success: true, data: category };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getBranches() {
  return await prisma.branch.findMany({
    orderBy: { name: "asc" },
  });
}

export async function adjustStock(
  productId: string, 
  branchId: string, 
  quantity: number, 
  type: MovementType, 
  cost?: number, 
  notes?: string
) {
  try {
    await requireRole("OWNER", "MANAGER");
    const result = await prisma.$transaction(async (tx) => {
      const existingStock = await tx.inventoryStock.findUnique({
        where: {
          productId_branchId: { productId, branchId },
        },
      });

      const currentQty = existingStock ? Number(existingStock.quantity) : 0;
      let newQty = currentQty;
      let movementQty = 0;

      if (type === MovementType.IN) {
        movementQty = Math.abs(quantity);
        newQty = currentQty + movementQty;
      } else if (type === MovementType.OUT) {
        movementQty = -Math.abs(quantity);
        newQty = Math.max(0, currentQty - Math.abs(quantity));
      } else if (type === MovementType.ADJUST) {
        newQty = Math.max(0, quantity);
        movementQty = newQty - currentQty;
      }

      // 1. Create stock movement
      await tx.stockMovement.create({
        data: {
          productId,
          branchId,
          type,
          quantity: movementQty,
          costAtTime: cost || null,
          notes: notes || null,
        },
      });

      // 2. Update current stock
      let updatedStock;
      if (existingStock) {
        updatedStock = await tx.inventoryStock.update({
          where: { id: existingStock.id },
          data: { quantity: newQty },
        });
      } else {
        updatedStock = await tx.inventoryStock.create({
          data: {
            productId,
            branchId,
            quantity: newQty,
          },
        });
      }

      // 3. Update cost if this is an IN movement with cost provided
      if (type === MovementType.IN && cost != null && cost > 0) {
        await tx.product.update({
          where: { id: productId },
          data: { cost },
        });
      }

      return updatedStock;
    });

    revalidatePath("/inventory");
    revalidatePath("/pos");
    return { 
      success: true, 
      data: {
        ...result,
        quantity: Number(result.quantity)
      } 
    };
  } catch (error: any) {
    console.error("Adjust stock error:", error);
    return { success: false, error: error.message };
  }
}
