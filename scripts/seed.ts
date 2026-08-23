import { config } from "dotenv";
config();
import bcrypt from "bcryptjs";
const prisma = require("../src/lib/db").default;

async function main() {
  console.log("Seeding database...");

  // 1. Create User
  const passwordHash = await bcrypt.hash('password123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'admin@pos.local' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@pos.local',
      password: passwordHash,
      role: 'OWNER',
    },
  });
  console.log(`Created user: ${user.email} (password: password123)`);

  const manager = await prisma.user.upsert({
    where: { email: 'manager@pos.local' },
    update: {},
    create: {
      name: 'Manager User',
      email: 'manager@pos.local',
      password: passwordHash,
      role: 'MANAGER',
    },
  });
  console.log(`Created user: ${manager.email} (password: password123)`);

  const cashier = await prisma.user.upsert({
    where: { email: 'cashier@pos.local' },
    update: {},
    create: {
      name: 'Cashier User',
      email: 'cashier@pos.local',
      password: passwordHash,
      role: 'CASHIER',
    },
  });
  console.log(`Created user: ${cashier.email} (password: password123)`);

  // 2. Create Branch
  const branch = await prisma.branch.upsert({
    where: { id: 'main-branch' },
    update: {},
    create: {
      id: 'main-branch',
      name: 'Main Store',
      location: 'Bangkok, TH',
    },
  });
  console.log(`Created branch: ${branch.name}`);

  // 3. Create Categories
  const category1 = await prisma.category.upsert({
    where: { id: 'cat-beverages' },
    update: {},
    create: { id: 'cat-beverages', name: 'Beverages' },
  });
  const category2 = await prisma.category.upsert({
    where: { id: 'cat-snacks' },
    update: {},
    create: { id: 'cat-snacks', name: 'Snacks' },
  });

  // 4. Create Products
  const prod1 = await prisma.product.upsert({
    where: { sku: 'COFFEE-001' },
    update: {},
    create: {
      name: 'Iced Latte',
      sku: 'COFFEE-001',
      price: 85.0,
      categoryId: category1.id,
      stock: {
        create: {
          branchId: branch.id,
          quantity: 100,
        }
      }
    },
  });
  
  const prod2 = await prisma.product.upsert({
    where: { sku: 'SNACK-001' },
    update: {},
    create: {
      name: 'Chocolate Chip Cookie',
      sku: 'SNACK-001',
      price: 45.0,
      categoryId: category2.id,
      stock: {
        create: {
          branchId: branch.id,
          quantity: 50,
        }
      }
    },
  });

  console.log(`Created products: ${prod1.name}, ${prod2.name}`);
  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
