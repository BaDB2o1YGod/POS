"use server";

import prisma from "@/lib/db";
import { format, subDays, startOfDay, endOfDay } from "date-fns";
import { requireRole } from "@/lib/require-auth";

export async function getDashboardStats() {
  await requireRole("OWNER", "MANAGER");
  const today = new Date();
  
  // 1. Basic Stats
  const todayStart = startOfDay(today);
  const todayEnd = endOfDay(today);
  
  const todayOrders = await prisma.order.findMany({
    where: {
      createdAt: { gte: todayStart, lte: todayEnd },
      status: "PAID"
    }
  });
  
  const todayRevenue = todayOrders.reduce((sum, order) => sum + Number(order.netAmount), 0);
  const totalOrders = todayOrders.length;
  
  const totalCustomers = await prisma.customer.count();
  
  // 2. Revenue Chart (Last 7 days)
  const last7Days = Array.from({ length: 7 }).map((_, i) => subDays(today, 6 - i));
  const revenueChartData = await Promise.all(
    last7Days.map(async (date) => {
      const dStart = startOfDay(date);
      const dEnd = endOfDay(date);
      
      const orders = await prisma.order.findMany({
        where: { createdAt: { gte: dStart, lte: dEnd }, status: "PAID" },
        select: { netAmount: true }
      });
      
      return {
        date: format(date, "MMM dd"),
        revenue: orders.reduce((sum, o) => sum + Number(o.netAmount), 0)
      };
    })
  );

  // 3. Top Products (All time or this month, we'll do simple all time for MVP)
  const topItems = await prisma.orderItem.groupBy({
    by: ['productId'],
    _sum: { quantity: true, subTotal: true },
    orderBy: { _sum: { quantity: 'desc' } },
    take: 5
  });

  const topProducts = await Promise.all(
    topItems.map(async (item) => {
      const product = await prisma.product.findUnique({ where: { id: item.productId } });
      return {
        name: product?.name || "Unknown",
        quantity: Number(item._sum.quantity),
        revenue: Number(item._sum.subTotal)
      };
    })
  );

  return {
    todayRevenue,
    totalOrders,
    totalCustomers,
    revenueChartData,
    topProducts
  };
}
