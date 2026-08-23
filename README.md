# Antigravity POS

ระบบบริหารจัดการร้านค้า (Point of Sale - POS) และระบบจัดการคลังสินค้าที่ทันสมัย รวดเร็ว และมีฟีเจอร์ครบครัน สร้างด้วย Next.js 14 (App Router), Prisma, Neon Postgres และ Tailwind CSS

## ฟีเจอร์หลัก (Features)

- **POS Interface:** หน้าจอคิดเงินที่คำนวณยอดแบบเรียลไทม์ พร้อมแอนิเมชันลื่นไหล รองรับการค้นหาสินค้าด้วยบาร์โค้ด/SKU และจัดการการชำระเงินได้อย่างรวดเร็ว
- **Inventory Management:** ระบบจัดการแคตตาล็อกสินค้า, การติดตามจำนวนสต็อกสินค้า และการตัดสต็อกอัตโนมัติเมื่อเกิดการขาย
- **Promotions Engine:** ระบบโปรโมชันที่สามารถกำหนดเงื่อนไขส่วนลด (แบบเปอร์เซ็นต์หรือแบบจำนวนเงิน), กำหนดระยะเวลาใช้งาน และยอดซื้อขั้นต่ำได้
- **CRM & Loyalty:** ระบบติดตามข้อมูลลูกค้า, จัดการระดับสมาชิก (Tier) และระบบสะสม/แลกคะแนน
- **Shift Management & Audit:** ระบบควบคุมการเปิด/ปิดกะของพนักงาน พร้อมติดตามยอดเงินสดในลิ้นชัก และบันทึกประวัติการกระทำต่างๆ (Audit Trails) เพื่อความปลอดภัย
- **Dashboard Analytics:** แดชบอร์ดสรุปยอดขายและการนำเสนอข้อมูลแบบกราฟ สำหรับเจ้าของร้านหรือผู้จัดการ
- **Role-Based Access Control (RBAC):** ระบบรักษาความปลอดภัยและจัดการสิทธิ์ผู้ใช้งานด้วย NextAuth

## เทคโนโลยีที่ใช้งาน (Tech Stack)

- **Framework:** Next.js 14+ (React 18)
- **Styling:** Tailwind CSS + shadcn/ui + Framer Motion
- **Database:** PostgreSQL (Neon)
- **ORM:** Prisma
- **Authentication:** NextAuth.js

## เริ่มต้นใช้งาน (Getting Started)

### สิ่งที่ต้องมีเบื้องต้น (Prerequisites)
- Node.js >= 20
- ฐานข้อมูล PostgreSQL (เช่น Neon)

### 1. โคลนโปรเจกต์และติดตั้ง (Clone & Install)
```bash
git clone <repository-url>
cd POS
npm install
```

### 2. ตั้งค่าตัวแปรสภาพแวดล้อม (Environment Variables)
คัดลอกไฟล์เทมเพลตและกรอกข้อมูลการเชื่อมต่อฐานข้อมูลของคุณ:
```bash
cp .env.example .env
```
อย่าลืมสร้างรหัสผ่านที่ปลอดภัยสำหรับ `NEXTAUTH_SECRET` (ตัวอย่างการสร้างด้วย `openssl rand -base64 32`)

### 3. การเตรียมฐานข้อมูล (Database Setup)
รันคำสั่ง Prisma migrations เพื่อสร้างตารางในฐานข้อมูลและสร้าง Prisma Client:
```bash
npx prisma generate
npx prisma migrate dev --name init
```

*(หมายเหตุ: หากต้องการเพิ่มข้อมูลเริ่มต้น คุณสามารถใช้ seed script ของ Prisma หรือเพิ่มผู้ใช้งานและสาขาตั้งต้นผ่าน `npx prisma studio` ได้เลย)*

### 4. รันโปรเจกต์ในเครื่อง (Run Locally)
```bash
npm run dev
```
เปิดบราวเซอร์และไปที่ [http://localhost:3000](http://localhost:3000)

## การนำขึ้นเซิร์ฟเวอร์จริง (Deployment)

แอปพลิเคชันนี้ถูกปรับแต่งมาให้เหมาะสมกับ Vercel แต่ก็สามารถนำไปใช้งานบนเซิร์ฟเวอร์ใดๆ ก็ได้ที่รองรับ Node.js

**ตัวอย่างการ Deploy ด้วย Vercel:**
1. เชื่อมต่อ Repository ของคุณเข้ากับ Vercel
2. เพิ่มตัวแปร `DATABASE_URL` และ `NEXTAUTH_SECRET` ลงในหน้าตั้งค่า Environment Variables ของโปรเจกต์ใน Vercel
3. ในส่วนของ Build Settings, Vercel จะรันคำสั่ง `npm run build` ให้อัตโนมัติ ซึ่งจะเป็นการเรียก `prisma generate` (โปรดแน่ใจว่าในไฟล์ package.json มี `"postinstall": "prisma generate"` หรือได้ตั้งค่า Build step ใน Vercel ไว้แล้ว)
4. กด Deploy

---

*ออกแบบและพัฒนาอย่างพิถีพิถัน (Impeccable detail) โดย Antigravity AI*
