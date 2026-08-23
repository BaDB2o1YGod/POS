"use server";

import prisma from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function getActiveShift(branchId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;

  return await prisma.shift.findFirst({
    where: {
      userId: session.user.id,
      branchId,
      status: "OPEN"
    }
  });
}

export async function openShift(data: {
  branchId: string;
  startingCash: number;
  notes?: string;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return { success: false, error: "Unauthorized" };

  try {
    // Check if there is already an open shift for this user and branch
    const active = await getActiveShift(data.branchId);
    if (active) {
      return { success: false, error: "You already have an open shift" };
    }

    const shift = await prisma.shift.create({
      data: {
        userId: session.user.id,
        branchId: data.branchId,
        startingCash: data.startingCash,
        notes: data.notes
      }
    });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "OPEN_SHIFT",
        entityId: shift.id,
        entityType: "Shift",
        details: `Opened shift with starting cash ฿${data.startingCash}`
      }
    });

    revalidatePath("/pos");
    revalidatePath("/shifts");
    return { 
      success: true, 
      data: {
        ...shift,
        startingCash: Number(shift.startingCash),
        expectedCash: shift.expectedCash ? Number(shift.expectedCash) : null,
        actualCash: shift.actualCash ? Number(shift.actualCash) : null
      } 
    };
  } catch (error: any) {
    console.error("Open shift error:", error);
    return { success: false, error: error.message };
  }
}

export async function getShiftSummary(shiftId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return { success: false, error: "Unauthorized" };

  try {
    const shift = await prisma.shift.findUnique({
      where: { id: shiftId },
      include: { user: true, branch: true }
    });
    if (!shift) return { success: false, error: "Shift not found" };

    const isAuthorized = session.user.role === "OWNER" || session.user.role === "MANAGER" || shift.userId === session.user.id;
    if (!isAuthorized) {
      return { success: false, error: "Forbidden: You are not authorized to view this shift summary" };
    }

    // Fetch all PAID orders in this branch during this shift
    const orders = await prisma.order.findMany({
      where: {
        branchId: shift.branchId,
        status: "PAID",
        createdAt: {
          gte: shift.startTime,
          ...(shift.endTime ? { lte: shift.endTime } : {})
        }
      },
      include: { payments: true }
    });

    let totalOrders = orders.length;
    let grossSales = 0;
    let totalDiscount = 0;
    let netRevenue = 0;
    let cashSales = 0;
    let cardSales = 0;

    for (const order of orders) {
      grossSales += Number(order.totalAmount);
      totalDiscount += Number(order.discount || 0);
      netRevenue += Number(order.netAmount);

      for (const p of order.payments) {
        if (p.method === "CASH") {
          cashSales += Number(p.amount);
        } else {
          cardSales += Number(p.amount);
        }
      }
    }

    const startingCash = Number(shift.startingCash);
    const expectedCash = startingCash + cashSales;

    return {
      success: true,
      data: {
        shiftId: shift.id,
        userName: shift.user?.name || shift.user?.email || "Unknown",
        branchName: shift.branch?.name || "Main Branch",
        startTime: shift.startTime,
        status: shift.status,
        startingCash,
        expectedCash,
        totalOrders,
        grossSales,
        totalDiscount,
        netRevenue,
        cashSales,
        cardSales,
      }
    };
  } catch (error: any) {
    console.error("Get shift summary error:", error);
    return { success: false, error: error.message };
  }
}

export async function closeShift(data: {
  shiftId: string;
  actualCash: number;
  notes?: string;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return { success: false, error: "Unauthorized" };

  try {
    const shift = await prisma.shift.findUnique({ 
      where: { id: data.shiftId },
      include: { user: true, branch: true }
    });
    if (!shift || shift.userId !== session.user.id || shift.status === "CLOSED") {
      return { success: false, error: "Invalid shift" };
    }

    // Calculate sales during this shift
    const orders = await prisma.order.findMany({
      where: {
        branchId: shift.branchId,
        status: "PAID",
        createdAt: {
          gte: shift.startTime
        }
      },
      include: { payments: true }
    });

    let totalOrders = orders.length;
    let grossSales = 0;
    let totalDiscount = 0;
    let netRevenue = 0;
    let totalCashSales = 0;
    let totalCardSales = 0;

    for (const order of orders) {
      grossSales += Number(order.totalAmount);
      totalDiscount += Number(order.discount || 0);
      netRevenue += Number(order.netAmount);

      for (const p of order.payments) {
        if (p.method === "CASH") {
          totalCashSales += Number(p.amount);
        } else {
          totalCardSales += Number(p.amount);
        }
      }
    }

    const expectedCash = Number(shift.startingCash) + totalCashSales;
    const diff = data.actualCash - expectedCash;
    const diffText = diff === 0 
      ? "Exact Match" 
      : diff > 0 
        ? `Over +฿${diff.toFixed(2)}` 
        : `Short -฿${Math.abs(diff).toFixed(2)}`;

    const closed = await prisma.shift.update({
      where: { id: shift.id },
      data: {
        status: "CLOSED",
        endTime: new Date(),
        expectedCash,
        actualCash: data.actualCash,
        notes: data.notes || null
      }
    });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "CLOSE_SHIFT",
        entityId: shift.id,
        entityType: "Shift",
        details: `Closed shift. Net Revenue: ฿${netRevenue.toFixed(2)} (Cash: ฿${totalCashSales.toFixed(2)}, Card: ฿${totalCardSales.toFixed(2)}), Expected Cash: ฿${expectedCash.toFixed(2)}, Actual Cash: ฿${data.actualCash.toFixed(2)}, Diff: ${diffText}${data.notes ? ` | Notes: ${data.notes}` : ""}`
      }
    });

    revalidatePath("/pos");
    revalidatePath("/shifts");
    revalidatePath("/audit");
    return { 
      success: true, 
      data: {
        id: closed.id,
        status: closed.status,
        startTime: closed.startTime,
        endTime: closed.endTime,
        startingCash: Number(closed.startingCash),
        expectedCash: Number(closed.expectedCash),
        actualCash: Number(closed.actualCash),
        diff,
        netRevenue,
        grossSales,
        totalDiscount,
        totalOrders,
        cashSales: totalCashSales,
        cardSales: totalCardSales,
        notes: closed.notes
      } 
    };
  } catch (error: any) {
    console.error("Close shift error:", error);
    return { success: false, error: error.message };
  }
}

export async function getAuditLogs() {
  return await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    include: { user: true }
  });
}
