# HMS MVP Pending Tasks

## Phase 1: Foundation & Database Environment Setup
- [x] Initialize Next.js project structure
- [x] Initialize Node.js (Express/Fastify) project structure
- [x] Create Prisma Schema (Users, Patients, Visits, Prescriptions, Inventory, Audit)
- [x] Setup Express + Socket.io infrastructure
- [x] Implement Glass Keypad PIN Authentication

## Phase 2: Reception & Triage
- [x] Implement Patient Search DB logic (`pg_trgm`)
- [x] Build Optimistic Patient Registration UI (with Vitals)
- [x] Create Real-time Queue API endpoints

## Phase 3: Doctor Module
- [x] Build Kanban Queue UI (Drag & Drop)
- [x] Develop EMR Slide-over UI
- [x] Implement E-Prescription Builder (Stock Lookup & Undo)

## Phase 4: Pharmacy Module & Inventory Management
- [x] Build Fulfillment Table (Live Sync Alerts)
- [x] Implement Pessimistic Locking Checkout Logic
- [x] Create Refund/Undo Flow & Audit Logging
- [x] Create Inventory Manager Interface for manual stock updates

## Phase 5: Billing & Invoicing
- [x] Create Consolidated Checkout UI
- [x] Implement Payment Settlement Backend Route