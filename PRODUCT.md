# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 14+ (App Router), TypeScript (strict mode), Tailwind CSS + shadcn/ui, Neon (Serverless PostgreSQL) with Prisma, NextAuth.js. Vercel for hosting.

## Users

Primary users are Owners, Managers, and Cashiers of retail or food & beverage businesses.

## Product Purpose

A fully functional Web POS System (Mini-ERP) designed as a portfolio piece to demonstrate enterprise-grade full-stack skills, database design, and complex business logic without the true high-concurrency scale requirements of a real enterprise application.

## Positioning

A portfolio application showcasing a realistic functional demo of a Point of Sale system. It balances advanced functionality (like FIFO costing and promotion engines) with a lean cloud-native architecture (serverless DB and frontend hosting) to prove technical competence.

## Operating Context

Operating in both general retail and F&B environments, utilized via tablet/desktop interfaces at checkout counters, or back-office dashboards for management tasks like opening/closing shifts, managing inventory, and checking analytics.

## Capabilities and Constraints

- Storefront POS with cart, discount, tax, split bill, and checkout.
- Table management and Bill of Materials (BOM) for F&B usage.
- Inventory management with automatic FIFO-based stock deduction within transactions.
- CRM and Loyalty system with a robust Promotion Engine (supports stacked promotions).
- Back-Office Dashboard with charts, shift management, cash reconciliation, and audit logs.
- Constraints: Only a single-tenant demo. No hardware integration (mock receipts/printing), mock payment gateways only, no offline-first sync (optimistic UI only). Cold starts on Neon free tier might result in initial slow queries.

## Evidence on Hand

The project is currently greenfield. Requirements have been established in `requirement_POS.md` and agent instructions in `agent_POS.md`. No existing assets or real user data to preserve.

## Product Principles

1. Code Quality as the Primary Deliverable: The codebase itself is the portfolio piece—it must be clean, readable, well-commented, and strongly typed.
2. Robust Business Logic over Superficial UI: Core logic like promotion engines and FIFO costing must be robust and covered by unit tests.
3. Realistic Yet Scaled-Down: Simulates an enterprise environment without over-engineering (e.g., uses optimistic UI instead of full offline-sync).
