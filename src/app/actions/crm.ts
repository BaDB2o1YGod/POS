"use server";

import prisma from "@/lib/db";
import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/require-auth";

export async function getCustomers() {
  await requireAuth();
  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" }
  });
  return customers.map((c) => ({
    ...c,
    totalSpent: Number(c.totalSpent),
  }));
}

export async function searchCustomerByPhone(phone: string) {
  await requireAuth();
  const customer = await prisma.customer.findUnique({
    where: { phone }
  });
  if (!customer) return null;
  return {
    ...customer,
    totalSpent: Number(customer.totalSpent),
  };
}

export async function searchCustomers(query: string) {
  await requireAuth();
  if (!query || query.trim().length === 0) return [];
  const cleanQuery = query.trim();
  const customers = await prisma.customer.findMany({
    where: {
      OR: [
        { phone: { contains: cleanQuery, mode: "insensitive" } },
        { firstName: { contains: cleanQuery, mode: "insensitive" } },
        { lastName: { contains: cleanQuery, mode: "insensitive" } },
      ],
    },
    take: 5,
    orderBy: { createdAt: "desc" },
  });

  return customers.map((c) => ({
    ...c,
    totalSpent: Number(c.totalSpent),
  }));
}

export async function createCustomer(data: {
  phone: string;
  firstName?: string;
  lastName?: string;
  gender?: string;
  email?: string;
}) {
  try {
    await requireAuth();

    const cleanPhone = data.phone?.replace(/\D/g, "") || "";
    if (cleanPhone.length !== 10) {
      return { success: false, error: "Phone number must be exactly 10 digits (เบอร์โทรศัพท์ต้องมี 10 หลัก)" };
    }

    const cleanEmail = data.email?.trim() ? data.email.trim() : null;

    const customer = await prisma.customer.create({
      data: {
        phone: cleanPhone,
        firstName: data.firstName?.trim() || null,
        lastName: data.lastName?.trim() || null,
        gender: data.gender?.trim() || null,
        email: cleanEmail,
      }
    });

    revalidatePath("/customers");
    return { 
      success: true, 
      data: {
        ...customer,
        totalSpent: Number(customer.totalSpent)
      }
    };
  } catch (error: any) {
    console.error("Create customer error:", error);
    if (error.code === "P2002") {
      return { success: false, error: "This phone number is already registered (เบอร์โทรศัพท์นี้ถูกใช้งานแล้ว)" };
    }
    return { success: false, error: error.message };
  }
}
