# SmileSync – Dental Clinic Appointment & Scheduling System

> **CPE 334 Introduction to Software Engineering (Semester 1/2026) — Final Project Delivery (`v1.0.0`)**  
> **Live Cloud Run URL:** https://s719900af-4d7hbszvwq-as.a.run.app (`/api/health`, `/api/ready`)  
> **Team Members (กลุ่มครีมสุ — Section 1):**  
> - **ฑิตญา ผ่องสกุล (`67070505201`, `@titayaaa`)** — Staff Domain, Specs & Frontend Lead  
> - **พัฒนาวดี แสงเงินยอด (`67070505222`, `@jejaebubu`)** — Customer Domain, Backend, Auth & QA Lead  

---

## 1. Release Scope & Implemented Capabilities

- **Sprint 1 Baseline (`v0.1.0-sprint1` → Lab 6 Accepted `v0.1.1-lab6-accepted` / `06894ee`):**
  - `F-01` Auth & RBAC (`401`/`403` JWT guards, production auth hygiene), `F-02` Atomic Slot Booking (`BR-01` `409`, `BR-02`, `BR-03` max-2 quota), `F-03` Staff Schedule Planner & 30-Min Slot Generator (`409` overlap guard, Bangkok timezone), `F-04` Master Appointment Review (mandatory `staffNotes`), `F-05` Patient History & Self-Cancel with PostgreSQL partial unique index slot recycling (`BR-06`).
- **Lab 7 Controlled Maintenance (`CR-01` / `BR-06b`, Issue `#50`, PRs `#55` & `#56`):**
  - Enforced **24-hour advance cutoff** on customer self-cancellation (`PATCH /api/my-appointments/:id/cancel`) while preserving `BR-04` ownership precedence (`403`) and `BR-05` Staff override exemption.
- **Sprint 2 Complete (`F-06` & `F-07`, Issues `#51` & `#52`, Deliverable 2 Part B):**
  - **`F-06` Appointment Rescheduling Flow:** Atomic `PATCH /api/my-appointments/:id/reschedule` swapping old slot → `AVAILABLE` and new slot → `BOOKED` while preserving `appointmentCode`, plus Customer Reschedule Modal.
  - **`F-07` Dentist Specialty Filtering & Profiles:** `GET /api/dentists?specialty=&search=` with live `availableSlotCount`, `meta.specialties`, specialty filter pills, and clickable Doctor Profile cards.
- **Sprint 3 Complete (`F-08` & `F-09`, Issues `#53`, `#54`, `#63`, Final Delivery `v1.0.0`):**
  - **`F-08` Clinic Appointment Analytics Dashboard:** Staff-only `GET /api/admin/analytics` (`403` for `CUSTOMER`) + Staff Analytics Dashboard tab with visual CSS progress bars displaying total appointments, status breakdown, cancellation rate %, slot utilization %, and top services.
  - **`F-09` Automated In-App Reminders & Notices:** Owner-scoped `GET /api/my-appointments/reminders` (`401`/`403`/`BR-04`) surfacing upcoming visits within 48h and recent `CANCELLED_CONFLICT` notices in a dismissible Customer banner (`PR #64`).
- **Automated CI Quality Gates:** `73` backend Vitest tests (`cd server && npm test`) + `6` frontend guard tests (`cd client && npm test`) + zero-error TypeScript/Vite production builds + unified 3-stage Docker verification.

---

## 2. Engineering Documentation

All versioned specifications live in [`docs/`](./docs):
- **System Baseline:** [`docs/srs.md`](./docs/srs.md) · [`docs/features.md`](./docs/features.md) · [`docs/system-sds.md`](./docs/system-sds.md) · [`docs/traceability.md`](./docs/traceability.md) · [`docs/sprints/plan.md`](./docs/sprints/plan.md)
- **Sprint 1 & Lab 7:** [`docs/sprints/sprint-1/feature-f02.md`](./docs/sprints/sprint-1/feature-f02.md), [`sts-f02.md`](./docs/sprints/sprint-1/sts-f02.md), [`feature-f03.md`](./docs/sprints/sprint-1/feature-f03.md), [`sts-f03.md`](./docs/sprints/sprint-1/sts-f03.md), [`docs/labs/lab-07/cr01-impact-and-contract.md`](./docs/labs/lab-07/cr01-impact-and-contract.md)
- **Sprint 2 (`F-06`, `F-07`):** [`docs/sprints/sprint-2/feature-f06.md`](./docs/sprints/sprint-2/feature-f06.md), [`sts-f06.md`](./docs/sprints/sprint-2/sts-f06.md), [`feature-f07.md`](./docs/sprints/sprint-2/feature-f07.md), [`sts-f07.md`](./docs/sprints/sprint-2/sts-f07.md)
- **Sprint 3 (`F-08`, `F-09`):** [`docs/sprints/sprint-3/feature-f08.md`](./docs/sprints/sprint-3/feature-f08.md), [`sts-f08.md`](./docs/sprints/sprint-3/sts-f08.md), [`feature-f09.md`](./docs/sprints/sprint-3/feature-f09.md), [`sts-f09.md`](./docs/sprints/sprint-3/sts-f09.md)

---

## 3. Local Setup, Migrations, Testing & Build

### Prerequisites
- Node.js v20+ (CI runs Node 24) and PostgreSQL 15+ (or Docker).
- Copy `server/.env.example` to `server/.env` and configure `DATABASE_URL` and `JWT_SECRET` (never commit real secrets or passwords to Git).

### Database Setup & Seed
```bash
cd server
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
```
*Synthetic test accounts (`staff@clinic.com`, `customer1@test.com`, `customer2@test.com`) are seeded without exposing real credentials in documentation; passwords are provided via the private course handoff.*

### Automated Tests & Production Builds
```bash
# Run full automated Vitest integration & regression suite (Sprint 1 + Lab 6 + Lab 7 + Sprint 2 + Sprint 3)
cd server && npm test

# Verify Backend & Frontend TypeScript production builds
cd server && npm run build
cd ../client && npm install && npm run build
```

### Start Local Dev Servers
```bash
# Terminal 1: API Server (http://localhost:5000)
cd server && npm run dev

# Terminal 2: React Vite Client (http://localhost:5173)
cd client && npm run dev
```
