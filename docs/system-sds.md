# SmileSync: System-Level Software Design Specification (SDS)
## Part C: Architecture, Data Model, API Design, and Security

### 1. Technology Stack & Component Responsibilities
* **Frontend:** React 18 + TypeScript + Vite + TailwindCSS
  - Client-side Single Page Application (SPA).
  - Role-based routing: `/staff/*` restricted to staff, `/booking` and `/my-appointments` for patients.
  - State management and API integration with safe empty/loading/error boundaries.
* **Backend:** Node.js 24 + Express + TypeScript
  - Modular routers: `/api/auth`, `/api/admin`, `/api/slots`, `/api/appointments`.
  - Layered architecture: Controllers (HTTP parsing) -> Services (Business rules) -> Prisma ORM (Data persistence).
* **Database:** PostgreSQL with Prisma ORM
  - Strong schema constraints, transactional booking operations, and foreign keys.

### 2. Full-Stack Architecture Diagram

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (React 18 + Vite SPA)"]
        UI_Auth["Login View (/login)"]
        UI_Customer["Customer Views<br/>• Slot Browser (/booking)<br/>• My Appointments (/my-appointments)"]
        UI_Staff["Staff Views<br/>• Schedule Planner (/staff/schedules)<br/>• Master Dashboard (/staff/appointments)"]
    end

    subgraph ApiLayer ["Application Layer (Express + TypeScript)"]
        MW_Auth["Authentication Middleware<br/>(requireAuth / JWT Verify)"]
        MW_Role["Role Guard Middleware<br/>(requireRole: STAFF vs CUSTOMER)"]
        Router_Auth["/api/auth Router"]
        Router_Cust["/api/slots & /api/appointments Router"]
        Router_Staff["/api/admin Router"]
        Service_Booking["Booking & Concurrency Service"]
        Service_Schedule["Schedule & Slot Service"]
    end

    subgraph DataLayer ["Data & Persistence Layer"]
        Prisma["Prisma ORM Client"]
        Postgres[("PostgreSQL 16 Database<br/>Users, Dentists, Schedules, Slots, Appointments")]
    end

    ClientLayer -->|HTTP / JSON + Bearer JWT| MW_Auth
    MW_Auth --> MW_Role
    MW_Role --> Router_Auth & Router_Cust & Router_Staff
    Router_Cust --> Service_Booking
    Router_Staff --> Service_Schedule
    Service_Booking & Service_Schedule --> Prisma
    Prisma -->|SQL Queries & Transactions| Postgres
```

### 3. Entity-Relationship Model (5 Entities)

```mermaid
erDiagram
    USERS ||--o{ APPOINTMENTS : "books"
    DENTISTS ||--o{ DENTIST_SCHEDULES : "has"
    DENTISTS ||--o{ APPOINTMENTS : "assigned_to"
    DENTIST_SCHEDULES ||--o{ TIME_SLOTS : "generates"
    TIME_SLOTS ||--o| APPOINTMENTS : "reserved_for"

    USERS {
        string id PK
        string email UK
        string password_hash
        string full_name
        string phone_number
        string role "CUSTOMER | STAFF"
    }

    DENTISTS {
        string id PK
        string name
        string specialty
        boolean is_active
    }

    DENTIST_SCHEDULES {
        string id PK
        string dentist_id FK
        datetime work_date
        datetime start_time
        datetime end_time
        string status "ACTIVE | CANCELLED"
    }

    TIME_SLOTS {
        string id PK
        string schedule_id FK
        datetime slot_start
        datetime slot_end
        string status "AVAILABLE | BOOKED | BLOCKED"
    }

    APPOINTMENTS {
        string id PK
        string appointment_code UK
        string customer_id FK
        string dentist_id FK
        string time_slot_id FK "Partial UK (active only)"
        string service_type
        string reason_for_visit
        string status "PENDING_REVIEW | CONFIRMED | CANCELLED_CONFLICT | CANCELLED_BY_CUSTOMER | COMPLETED"
        string staff_notes
        datetime created_at
        datetime updated_at
    }
```
> **Lab 6 Schema Update (`migration 20261129000000`):** Replaced the global unique constraint on `appointments.time_slot_id` with PostgreSQL partial unique index `appointments_active_time_slot_id_key WHERE status IN ('PENDING_REVIEW', 'CONFIRMED')` so cancelled/recycled slots (`BR-06`) can be re-booked cleanly without `P2002` collisions.

### 4. Main Screens, Navigation Flow & Shared UI States
* **Screen Navigation Hierarchy:**
  - `/login`: Public authentication entry point (production auth hygiene — no hardcoded passwords or production Quick-Login). Redirects by role (`STAFF` -> `/staff/appointments`, `CUSTOMER` -> `/booking`).
  - `/booking`: Patient slot selector with **Specialty Filter Pills, Dentist Search, and Doctor Profile Cards (`F-07`)**, calendar/grid view, and booking confirmation modal.
  - `/my-appointments`: Patient's personal appointment list with status badges, **24-hour cutoff guard (`CR-01` / `BR-06b`)**, **Reschedule Modal (`F-06`)**, and cancel action.
  - `/staff/schedules`: Administrative provider duty hours manager, overlap conflict guard (`409`), Bangkok-timezone calendar view, and 30-min slot generator.
  - `/staff/appointments`: Master appointment queue with master-state status counts and review modal (Confirm / Reject with mandatory `staffNotes`).
  - `/staff/analytics`: **Staff-only Clinic Analytics Dashboard (`F-08`)** displaying total appointments, slot utilization %, cancellation rate %, status breakdown, and top services.
* **Shared UI Behavior & States:**
  - **Loading States:** Skeleton placeholders on cards and tables while asynchronous API fetches execute.
  - **Empty States:** Clear messaging with call-to-actions when records are zero (e.g. *"No appointments found. Book your first visit today!"*).
  - **Error States:** Toast alerts and inline field warnings on failed requests (e.g. displaying specific 409 conflict messages).
  - **Validation States:** Real-time form validation blocking past dates and negative working durations before submission.

### 5. Database Setup, Migrations & Seed Procedure
* **Setup & Migration Commands:**
  ```bash
  # Initialize schema and apply initial migration
  npx prisma migrate dev --name init_smile_sync_schema
  
  # Generate Prisma Client
  npx prisma generate
  
  # Seed synthetic accounts and dentists
  npx prisma db seed
  ```
* **Seed Accounts & Fixtures (Synthetic Only — Passwords Distributed via Private Handoff):**
  - Staff: `staff@clinic.com` (Role: `STAFF`)
  - Customer 1: `customer1@test.com` (Role: `CUSTOMER`)
  - Customer 2: `customer2@test.com` (Role: `CUSTOMER`)
  - Dentists: Dr. Somchai (General Dentistry), Dr. Suda (Orthodontics) with 30-minute availability slots.

### 6. Credential Handling, Session & Logout Design
* **Password Security:** Passwords hashed with `bcryptjs` using 10 salt rounds prior to storage. Plaintext passwords never logged or returned.
* **Token Issuance:** Upon successful verification at `POST /api/auth/login`, an HMAC-SHA256 JWT is issued containing `{ id, email, role }` with a 24-hour expiration (`exp: 24h`).
* **Session Enforcement:** Secured endpoints extract token from `Authorization: Bearer <token>`. `requireAuth` validates token integrity and attaches `req.user`. `requireRole` checks role permissions.
* **Logout Behavior:** Handled client-side by invalidating and removing the stored token from `localStorage`/`sessionStorage` and redirecting to `/login`.

### 7. Configuration & Environment Variables
Every setting is externalized into environment variables; no real credentials are committed to Git:

| Variable Name | Purpose | Example / Default Value | Secret? |
| :--- | :--- | :--- | :---: |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/smilesync` | Yes |
| `JWT_SECRET` | Secret key for signing/verifying JWTs | `smilesync-dev-secret-key-change-in-prod` | Yes |
| `PORT` | API server listen port | `3000` | No |
| `NODE_ENV` | Runtime environment | `development` / `production` | No |
| `CLIENT_URL` | Allowed CORS origin for frontend | `http://localhost:5173` | No |

### 8. Planned GCP Cloud Deployment Components (Lab 5 Alignment)
* **Compute:** Containerized full-stack application deployed on **Google Cloud Run** with min instances = 0 (scales to zero to eliminate idle billing).
* **Persistence:** **Cloud SQL for PostgreSQL** (Enterprise edition, `db-f1-micro` tier, single-zone, storage auto-increase disabled for cost control).
* **Image Registry:** **Artifact Registry** storing multi-stage Docker images tagged by full Git commit SHA.
* **Secret Management:** Runtime secrets (`DATABASE_URL`, `JWT_SECRET`) managed via **Google Secret Manager** and injected into Cloud Run container environment securely.
* **CI/CD Pipeline:** **GitHub Actions** connecting to GCP via **Workload Identity Federation (WIF)** without persistent JSON key files.

### 9. Role & Permission Matrix

| Operation / Endpoint | Public | CUSTOMER | STAFF |
| :--- | :---: | :---: | :---: |
| `POST /api/auth/login` | Yes | Yes | Yes |
| `GET /api/auth/me` | No | Yes | Yes |
| `GET /api/dentists` (`?specialty=&search=`) | Yes | Yes | Yes |
| `GET /api/slots/available` | No | Yes | Yes |
| `POST /api/appointments` (Book) | No | **Yes** | No |
| `GET /api/my-appointments` | No | **Yes (Own only)** | No |
| `PATCH /api/my-appointments/:id/cancel` (`>= 24h`) | No | **Yes (Own only)** | No |
| `PATCH /api/my-appointments/:id/reschedule` (`F-06`) | No | **Yes (Own only)** | No |
| `GET /api/my-appointments/reminders` (`F-09`, Planned) | No | **Yes (Own only)** | No |
| `POST /api/admin/schedules` | No | No | **Yes** |
| `GET /api/admin/schedules` | No | No | **Yes** |
| `GET /api/admin/appointments` | No | No | **Yes (All)** |
| `PATCH /api/admin/appointments/:id/status` | No | No | **Yes** |
| `GET /api/admin/analytics` (`F-08`, Sprint 3) | No | No (`403`) | **Yes** |

### 10. API Response Conventions & Error Codes
* Standard Success Envelope:
  ```json
  { "success": true, "data": { ... } }
  ```
* Standard Error Envelope:
  ```json
  { "success": false, "error": "Human-readable error description" }
  ```
* Status Codes:
  - `200 OK` / `201 Created`: Request succeeded.
  - `400 Bad Request`: Input validation failed (e.g. past dates, negative slot length).
  - `401 Unauthorized`: Missing or malformed Bearer token.
  - `403 Forbidden`: Authenticated user lacks permission for the resource.
  - `404 Not Found`: Target entity not found.
  - `409 Conflict`: Slot is already occupied (double booking prevented).
