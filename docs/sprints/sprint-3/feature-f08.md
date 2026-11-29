# Engineering Contract & Feature SDS: Feature F-08
## Clinic Appointment Analytics Dashboard (Sprint 3 — Working Progress in Deliverable 2 Part C)

| Attribute | Specification |
| :--- | :--- |
| **Feature ID** | **F-08: Clinic Appointment Analytics Dashboard** |
| **Linked Issue** | Issue `#53` (`Issue 32: [Sprint 3][F-08]`) |
| **Linked Requirements** | `FR-09` (Clinic Analytics), `FR-05`, `BR-05` (Staff-Only RBAC) |
| **Target Sprint** | Sprint 3 (**Implemented & Tested Working Progress in Deliverable 2**; full export/charts in Final Delivery 13 Dec) |
| **Actors / Permissions** | `STAFF` only (`401` unauthenticated, `403 Forbidden` for `CUSTOMER`) |

---

## 1. Workflow & Layer Specifications

### 1.1 API Contract — `GET /api/admin/analytics`
* **Access Control:** `requireAuth` (`401`) + `requireRole([Role.STAFF])` (`403 Forbidden` for `CUSTOMER`).
* **Response (`HTTP 200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "totalAppointments": 10,
      "statusBreakdown": {
        "PENDING_REVIEW": 2,
        "CONFIRMED": 4,
        "COMPLETED": 1,
        "CANCELLED_CONFLICT": 1,
        "CANCELLED_BY_CUSTOMER": 2
      },
      "cancellationRatePercent": 30.0,
      "slotUtilization": {
        "totalSlots": 24,
        "bookedSlots": 6,
        "availableSlots": 18,
        "utilizationRatePercent": 25.0
      },
      "topServices": [
        { "serviceType": "ขูดหินปูนและขัดฟัน", "count": 5 }
      ]
    }
  }
  ```
* **Calculation & Boundary Rules:**
  - `cancellationRatePercent = totalAppointments === 0 ? 0 : round(((CANCELLED_CONFLICT + CANCELLED_BY_CUSTOMER) / totalAppointments) * 100, 1)` (safe against division-by-zero).
  - `utilizationRatePercent = totalSlots === 0 ? 0 : round((bookedSlots / totalSlots) * 100, 1)`.
  - `topServices`: grouped by `serviceType`, ordered descending by count (top 5).
  - **DB Migration:** **No schema migration required** — aggregates existing `appointments` and `time_slots` tables.

### 1.2 UI Specification (`client/src/App.tsx`)
* Add a Staff-only tab **สถิติคลินิก (Analytics)** displaying KPI summary cards (Total Appointments, Slot Utilization %, Cancellation Rate %), Status Breakdown bar list, and Top Dental Services table fetched live from `GET /api/admin/analytics`.

---

## 2. Numbered Acceptance Criteria & Definition of Done
* **AC-F08-1:** `GET /api/admin/analytics` as `STAFF` returns `200 OK` with accurate `totalAppointments`, `statusBreakdown`, `cancellationRatePercent`, `slotUtilization`, and `topServices`.
* **AC-F08-2:** Empty database (`0` appointments / `0` slots) returns `200 OK` with `0` rates (no `NaN` / division-by-zero).
* **AC-F08-3:** `GET /api/admin/analytics` as `CUSTOMER` returns `403 Forbidden` (`BR-05`), and unauthenticated returns `401 Unauthorized`.
* **AC-F08-4:** Staff UI renders the Analytics tab with live backend metrics.
* **Definition of Done (DoD):** Contract reviewed; automated API tests (`TEST-S3-F08-01`..`04`) passing; Staff Analytics UI builds cleanly; teammate PR review & CI green.
