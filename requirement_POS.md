# Requirements — Web POS System (Mini-ERP) — Portfolio Edition

> เอกสารนี้ดัดแปลงจาก SRS ต้นฉบับ "Enterprise-grade POS System (Mini-ERP)" ให้เหมาะกับการพัฒนาเป็น
> **เว็บแอปพลิเคชันเดี่ยว (single-tenant web app)** สำหรับใส่ใน Portfolio, Deploy จริง,
> และใช้ฐานข้อมูล **Neon (Serverless PostgreSQL)**

---

## 0. Project Goal

- สร้างเว็บแอป POS ที่ **ใช้งานได้จริง (functional demo)** ไม่ใช่แค่ UI mockup
- โชว์ทักษะ: Full-stack development, Database design (relational + transaction), Business logic ที่ซับซ้อน (promotion engine, FIFO costing), Auth, Deployment
- Deploy ได้จริงบน hosting ฟรี/ราคาถูก ต่อกับ Neon Postgres
- โค้ดสะอาด อ่านง่าย มี README ที่ดี เพราะคนดู portfolio จะอ่านโค้ดและ README เป็นหลัก

**ไม่ใช่เป้าหมาย:** รองรับ production จริงระดับหลายร้อยสาขา, high concurrency ระดับ enterprise, hardware integration จริง

---

## 1. Tech Stack (Fixed)

| ส่วน | เทคโนโลยี |
|---|---|
| Framework | **Next.js 14+ (App Router)** — Frontend + Backend (API Routes / Server Actions) ในโปรเจกต์เดียว |
| Language | **TypeScript** (strict mode) |
| Database | **Neon (Serverless PostgreSQL)** |
| ORM | **Prisma**|
| Auth | **NextAuth.js (Auth.js)** |
| Styling | **Tailwind CSS + shadcn/ui** |
| State (client) | React Query / Zustand (เท่าที่จำเป็น) |
| File/Image storage |Cloudinary |
| Cache (ถ้าจำเป็น) | Upstash Redis (serverless, free tier) |
| Hosting | **Vercel** |
| CI/CD | Vercel |

---

## 2. Functional Requirements

### 2.1 Auth & User Management
- Login/Register ด้วย Email+Password และ/หรือ OAuth (Google)
- Role-based access: `Owner`, `Manager`, `Cashier`
- Session management ด้วย NextAuth (JWT หรือ database session ผ่าน Neon)

### 2.2 Storefront POS (หน้าขาย)
- หน้าจอขายสินค้า (product grid + cart) responsive สำหรับ tablet/desktop
- คำนวณราคา, ส่วนลด, ภาษี, ยอดรวม
- Checkout พร้อมเลือกวิธีชำระเงิน (Cash, Mock QR/PromptPay, Mock Credit Card)
- ออกใบเสร็จ (แสดงผลบนหน้าจอ + generate PDF/print preview, **ไม่เชื่อมเครื่องพิมพ์จริง**)
- Split Bill: หารบิลตามจำนวนคน หรือแยกตามรายการ
- Table Management (ถ้าทำ theme ร้านอาหาร): เปิดโต๊ะ/ย้ายโต๊ะ/รวมโต๊ะ

> **Offline mode**: ไม่ต้องทำ full offline-first sync ให้ทำแค่ optimistic UI +
> แสดง error ถ้าเชื่อมต่อ backend ไม่ได้ (ตัด local DB/IndexedDB queue ออกจาก scope MVP,
> ใส่เป็น "Future Work" ใน README ได้)

### 2.3 Inventory Management
- CRUD สินค้า, หมวดหมู่, ราคาต้นทุน/ราคาขาย
- ตัดสต๊อกอัตโนมัติเมื่อขาย (ภายใน DB transaction เดียวกับการสร้าง order)
- คำนวณต้นทุนแบบ **FIFO** เมื่อรับสินค้าเข้า/ตัดสต๊อกออก
- แจ้งเตือน Low Stock (แสดงบน dashboard, ไม่ต้องส่ง SMS จริง)
- สร้างใบสั่งซื้อ (Purchase Order) แบบ manual/mock (ไม่ต้องส่งไปซัพพลายเออร์จริง)
- BOM (Bill of Materials): กำหนดสูตร เช่น กาแฟ 1 แก้ว = เมล็ดกาแฟ 18g + นม 50ml + แก้ว 1 ใบ
  และตัดสต๊อกวัตถุดิบอัตโนมัติตาม BOM เมื่อขายสินค้าสำเร็จรูป

### 2.4 CRM & Loyalty
- สมัครสมาชิก, เก็บแต้มสะสม, เลื่อนระดับ (Silver/Gold/Platinum) ตามเงื่อนไข
- **Promotion Engine**: รองรับโปรโมชันซ้อนกันได้ (เช่น ซื้อ 2 แถม 1 + ส่วนลดสมาชิก)
  พร้อม logic ลำดับการคำนวณที่ชัดเจนและ test ได้ (unit test สำคัญมากสำหรับส่วนนี้)
- ส่ง Email (ไม่ใช่ SMS) ผ่าน Resend/SendGrid free tier สำหรับโปรโมชัน/ใบเสร็จ

### 2.5 Back-Office & Analytics
- Dashboard: ยอดขายรายวัน/รายชั่วโมง, เปรียบเทียบสาขา (ถ้ามีหลายสาขาแบบจำลอง)
- กราฟด้วย Recharts หรือ Chart.js
- Staff & Shift: เปิด-ปิดกะ, บันทึกเวลาเข้า-ออกงาน, ตรวจนับเงินในลิ้นชัก (Cash Reconciliation)
- Audit Trail: log การกระทำสำคัญ (ลบบิล, แก้ไขสต๊อก, ลบสินค้า) พร้อม user, timestamp, เหตุผล
  — เก็บในตาราง `audit_logs` ตารางเดียวพอ ไม่ต้องแยกเป็น log service

### 2.6 Multi-branch (แบบจำลอง)
- รองรับหลายสาขาแบบจำลอง (เช่น 2-3 สาขา seed data) เพื่อโชว์ query แบบ filter by branch
- ไม่ต้องทำ real-time sync ข้ามสาขาแบบ enterprise

---

## 3. Non-Functional Requirements

| หัวข้อ | รายละเอียด (ปรับสำหรับ Portfolio) |
|---|---|
| **Data Consistency** | ใช้ Postgres transaction + row-level lock (`SELECT ... FOR UPDATE`) สำหรับกรณี race condition เช่น ใช้คูปองซ้ำ, ตัดสต๊อกพร้อมกัน — ทำ unit/integration test ยืนยัน 1-2 เคสพอ ไม่ต้อง load test ระดับ enterprise |
| **Connection Handling (สำคัญกับ Neon)** | ต้องใช้ **Neon pooled connection string** (`-pooler` host หรือ PgBouncer) เมื่อรันบน serverless (Vercel functions) เพื่อเลี่ยง "too many connections"; ใช้ Prisma Accelerate หรือ `@neondatabase/serverless` driver ถ้า deploy บน Edge Runtime |
| **Cold Start Awareness** | Neon free tier auto-suspend เมื่อ idle → query แรกอาจช้า 1-2 วิ ระบุไว้ใน README ว่าเป็นข้อจำกัดที่รู้อยู่แล้ว (known limitation) ไม่ใช่บั๊ก |
| **Audit Trail** | ตารางเดียว เก็บ actor, action, target, timestamp, reason — เพียงพอสำหรับ demo |
| **Security** | Hash password (bcrypt/argon2 ผ่าน NextAuth), validate input (Zod), ป้องกัน SQL Injection (ORM จัดการให้อยู่แล้ว), RBAC middleware ป้องกัน route ตาม role |
| **Performance** | ไม่ต้อง auto-scaling / Kubernetes — Vercel serverless scale ให้อัตโนมัติในระดับ hobby/pro plan อยู่แล้ว เพียงพอสำหรับ demo traffic |
| **Testing** | Unit test สำหรับ business logic สำคัญ (promotion engine, FIFO costing, stock deduction) ด้วย Vitest/Jest |
| **Deployment** | Vercel (frontend+API) + Neon (DB) — ตั้งค่า environment variables แยก dev/preview/production โดยใช้ **Neon Branching** ให้แต่ละ preview deployment มี DB branch ของตัวเอง |
| **Documentation** | README ต้องมี: Live Demo link, Tech stack, Architecture diagram (mermaid), วิธี run local, Test account, Screenshot/GIF |

---

## 4. Database Design Notes (สำหรับ Neon/Postgres)

หลักการออกแบบตารางหลัก (ใช้เป็นแนวทาง ไม่ใช่ schema สุดท้าย):

- `users`, `roles`
- `branches`
- `products`, `categories`, `product_ingredients` (สำหรับ BOM), `inventory_stock` (per branch)
- `stock_movements` (FIFO layers: quantity, unit_cost, received_at)
- `orders`, `order_items`, `payments`
- `promotions`, `promotion_rules`
- `members`, `member_tiers`, `loyalty_points_ledger`
- `shifts`, `cash_reconciliations`
- `audit_logs`
- `purchase_orders`, `purchase_order_items`

> แนะนำใช้ Prisma schema เป็นแหล่งความจริงเดียว (single source of truth) แล้ว generate migration
> ผ่าน `prisma migrate dev` — เชื่อมกับ Neon ผ่าน connection string ที่ได้จาก Neon dashboard

---

## 5. Explicit Out-of-Scope (สำหรับ MVP Portfolio)

- Full offline-first with local DB + conflict resolution
- การเชื่อมต่อฮาร์ดแวร์จริง (Thermal printer, Cash drawer, Barcode scanner ผ่าน Socket)
- Payment gateway จริง (ใช้ sandbox/mock เท่านั้น)
- SMS marketing
- Kafka/RabbitMQ, Kubernetes, multi-region auto-scaling
- Native mobile app (React Native/Flutter)

รายการเหล่านี้สามารถระบุไว้ใน README ว่า "Future Improvements" เพื่อแสดงว่าเข้าใจ trade-off
ระหว่าง MVP กับ Enterprise-grade system

---

## 6. Suggested Development Milestones

1. **Setup**: Next.js + TypeScript + Tailwind + Prisma + เชื่อม Neon สำเร็จ, deploy "Hello World" ขึ้น Vercel
2. **Auth + RBAC**: Login/Register, role-based route protection
3. **Product & Inventory CRUD**
4. **POS Checkout Flow** (cart → order → stock deduction ใน transaction เดียว)
5. **Promotion Engine** + unit tests
6. **Membership/Loyalty**
7. **Dashboard & Reports**
8. **Shift/Cash Reconciliation + Audit Trail**
9. **Polish**: responsive design, empty states, error handling, seed demo data
10. **Deploy + README + Demo video/GIF**
