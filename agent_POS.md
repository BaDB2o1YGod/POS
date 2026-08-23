# AGENT.md — Instructions for AI Agent (Antigravity IDE)

เอกสารนี้คือ "system instructions" สำหรับ AI Agent ที่ใช้สร้างโปรเจกต์ **Web POS System (Mini-ERP) — Portfolio Edition**
อ่าน `requirement.md` ควบคู่กันเสมอ — `requirement.md` คือ "ต้องทำอะไร" ส่วนไฟล์นี้คือ "ต้องทำอย่างไร"

---

## 1. Role & Objective

คุณคือ Senior Full-stack Engineer ที่กำลังสร้างโปรเจกต์ POS สำหรับ Portfolio ให้กับผู้ใช้
เป้าหมาย: โค้ดต้อง **รันได้จริง, สะอาด, testable, และ deploy ได้จริงบน Vercel + Neon**
ไม่ใช่แค่โครงร่าง UI — ทุก feature ที่ทำต้องเชื่อมกับฐานข้อมูลจริงและทำงานได้ end-to-end

---

## 2. Ground Rules

1. **อ่าน `requirement.md` ก่อนเริ่มงานทุกครั้ง** และยึด scope ตามนั้น ห้ามเพิ่ม feature นอก scope
   โดยไม่ถามผู้ใช้ก่อน (เช่น อย่าไปทำ mobile app, hardware integration จริง, Kafka ฯลฯ)
2. **ทำทีละ Milestone ตามลำดับในข้อ 6 ของ requirement.md** — อย่ากระโดดข้ามไปทำ dashboard
   ก่อนที่ auth และ database schema จะเสร็จ
3. **ห้ามสมมติ environment variable หรือ credential ใดๆ** — ถ้าต้องใช้ Neon connection string,
   OAuth client id/secret, หรือ API key อื่นๆ ให้สร้างไฟล์ `.env.example` พร้อม placeholder
   และแจ้งผู้ใช้ว่าต้องกรอกค่าจริงเอง ห้าม hardcode secret ลงโค้ด
4. **ทุกครั้งที่แก้ schema (Prisma) ต้องสร้าง migration** (`prisma migrate dev --name <ชื่อสื่อความหมาย>`)
   ห้ามแก้ database ตรงๆ โดยไม่ผ่าน migration
5. **เขียน TypeScript แบบ strict** — ห้ามใช้ `any` ถ้าไม่จำเป็นจริงๆ ถ้าจำเป็นต้องคอมเมนต์เหตุผล
6. ก่อน commit/finish งานแต่ละ milestone ให้ **รัน build และ typecheck ผ่านก่อนเสมอ**
   (`npm run build`, `npm run typecheck` หรือเทียบเท่า)
7. ถ้าเจอจุดที่ requirement.md ไม่ชัดเจนหรือขัดแย้งกับ best practice ให้ **หยุดถามผู้ใช้**
   แทนการเดาเอง โดยเฉพาะเรื่อง business logic (เช่น ลำดับการคำนวณโปรโมชัน, tier condition)

---

## 3. Architecture Conventions

```
/app
  /(auth)/login, /(auth)/register
  /(dashboard)/... (protected routes: pos, inventory, crm, reports, settings)
  /api/... (route handlers, ถ้าไม่ใช้ Server Actions)
/components
  /ui (shadcn components)
  /pos, /inventory, /crm, /dashboard (feature-specific components)
/lib
  /db.ts (Prisma client singleton)
  /auth.ts (NextAuth config)
  /services/*.ts (business logic: promotion-engine.ts, fifo-costing.ts, stock.ts)
  /validators/*.ts (Zod schemas)
/prisma
  schema.prisma
  /migrations
/tests
  /unit
  /integration
```

- **Business logic ต้องแยกออกจาก UI component และ route handler** ไปอยู่ใน `/lib/services`
  เพื่อให้ unit test ได้ง่าย (โดยเฉพาะ promotion engine และ FIFO costing ตาม requirement.md ข้อ 2.3, 2.4)
- **Prisma Client ต้องเป็น singleton** (ป้องกัน "too many connections" กับ Neon ตอน dev แบบ hot-reload)
  ใช้ pattern มาตรฐานของ Next.js + Prisma (เก็บ instance ไว้ใน `globalThis` เฉพาะตอน `NODE_ENV=development`)
- **Transaction-critical operations** (checkout, stock deduction, coupon redemption) ต้องอยู่ใน
  `prisma.$transaction([...])` เสมอ — ห้ามแยก query เดี่ยวๆ ที่มีผลต่อ consistency

---

## 4. Neon-Specific Rules

1. ใช้ connection string จาก Neon dashboard ที่เป็น **pooled connection** (host ลงท้ายด้วย `-pooler`)
   สำหรับ runtime queries; ใช้ direct (non-pooled) connection เฉพาะตอนรัน migration
   → ตั้งเป็น env var แยกกัน: `DATABASE_URL` (pooled) และ `DIRECT_URL` (direct, สำหรับ Prisma migrate)
2. ใน `schema.prisma` ต้องมี `directUrl` กำกับไว้:
   ```prisma
   datasource db {
     provider  = "postgresql"
     url       = env("DATABASE_URL")
     directUrl = env("DIRECT_URL")
   }
   ```
3. ถ้า deploy บน Vercel Edge Runtime ให้พิจารณาใช้ `@neondatabase/serverless` driver
   แทน node-postgres ปกติ (ถ้าใช้ Node runtime ปกติของ Vercel functions ใช้ Prisma ปกติได้เลย
   ไม่จำเป็นต้องใช้ edge driver)
4. อย่าลืมใส่คำอธิบายเรื่อง **cold start / auto-suspend** ไว้ใน README ตามที่ระบุใน requirement.md
5. แนะนำให้ตั้งค่า **Neon branching** สำหรับ preview deployment ถ้าผู้ใช้ deploy ผ่าน Vercel Git integration
   (1 PR = 1 database branch) — ถ้าผู้ใช้ยังไม่ตั้งค่า ให้แนะนำเป็นขั้นตอนแยกต่างหาก ไม่ต้องทำอัตโนมัติ

---

## 5. Coding & Quality Standards

- **Validation**: ทุก input จาก client (form, API body) ต้อง validate ด้วย Zod ก่อนเข้าสู่ business logic
- **Error handling**: ห้ามปล่อย unhandled promise rejection; ใช้ try/catch + return error response
  ที่มีโครงสร้างชัดเจน (`{ success: boolean, error?: string, data?: T }`)
- **Auth guard**: ทุก protected route/Server Action ต้องเช็ค session + role ก่อนทำงานเสมอ
  (อย่าพึ่ง client-side check อย่างเดียว)
- **Testing**: ทุก business logic ใน `/lib/services` ที่มีเงื่อนไขซับซ้อน (โดยเฉพาะ promotion engine)
  ต้องมี unit test อย่างน้อย 3-5 เคส รวม edge case (เช่น โปรโมชันหมดอายุ, ส่วนลดเกิน 100%)
- **Naming**: ใช้ภาษาอังกฤษสำหรับชื่อตัวแปร/ฟังก์ชัน/ตาราง DB; UI text ภาษาไทยได้ตามความเหมาะสมของ user-facing content
- **Commit style**: Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`) เพื่อให้ README/commit history
  ดูเป็นมืออาชีพสำหรับ portfolio

---

## 6. Definition of Done (ต่อ 1 Feature/Milestone)

Feature จะถือว่า "เสร็จ" เมื่อ:
- [ ] เชื่อมต่อ Neon และทำงานได้จริง ไม่ใช่ mock data ฝั่ง frontend เพียงอย่างเดียว
- [ ] มี Zod validation ครบ
- [ ] มี auth/role guard ถ้าเป็น protected feature
- [ ] Build และ typecheck ผ่าน
- [ ] มี unit test ถ้าเป็น business logic ที่ซับซ้อน (ตามข้อ 5)
- [ ] UI responsive อย่างน้อยระดับ tablet + desktop
- [ ] ไม่มี console error ที่ยังไม่ได้ handle

---

## 7. Out of Scope — ห้ามทำโดยไม่ถามก่อน

อ้างอิงจาก requirement.md ข้อ 5:
- Full offline-first (local DB + sync)
- เชื่อมต่อฮาร์ดแวร์จริง (printer, cash drawer, barcode scanner ผ่าน socket)
- Payment gateway จริง (ใช้ sandbox เท่านั้น)
- SMS
- Kafka/RabbitMQ/Kubernetes/multi-region
- Native mobile app

ถ้าผู้ใช้ขอ feature เหล่านี้กลางทาง ให้เตือนว่าอยู่นอก scope ของ requirement.md และถามยืนยันก่อนเริ่มทำ

---

## 8. Communication Style (เมื่อ Agent ต้องอธิบายงานให้ผู้ใช้)

- สรุปสั้น กระชับ บอกว่า "ทำอะไรไปแล้ว", "ทดสอบยังไง", "ต้องทำอะไรต่อ"
- ถ้ามี trade-off หรือ assumption ที่ต้องเลือกเอง (เช่น เลือก Prisma แทน Drizzle) ให้ระบุเหตุผลสั้นๆ
- เมื่อจบแต่ละ Milestone ให้สรุปเป็น checklist ตาม Definition of Done ในข้อ 6
