# Engineering Contract & Feature SDS: Feature F-06
## Appointment Rescheduling Flow (Sprint 2 — Deliverable 2 Part B)

| Attribute | Specification |
| :--- | :--- |
| **Feature ID** | **F-06: Appointment Rescheduling Flow** |
| **Linked Issue** | Issue `#51` (`Issue 30: [Sprint 2][F-06]`) |
| **Linked Requirements** | `FR-07` (Rescheduling), `FR-04`, `BR-01` (No Double Booking), `BR-02` (Future Slot Only), `BR-04` (Ownership), `BR-06` (Slot Release), `BR-06b` (24-Hour Advance Cutoff) |
| **Target Sprint** | Sprint 2 (Complete in Deliverable 2) |
| **Actors / Permissions** | `CUSTOMER` (owner-only self-reschedule) |

---

## 1. Workflow & Layer Specifications

### 1.1 API Contract — `PATCH /api/my-appointments/:id/reschedule`
* **Authentication & Authorization:** `requireAuth` (`401`), `requireRole([Role.CUSTOMER])` (`403`).
* **Request Body:**
  ```json
  { "newTimeSlotId": "<uuid-of-available-future-slot>" }
  ```
* **Validation, Guard Order & Error Responses:**
  1. Missing `newTimeSlotId` → `400 Bad Request` (`"Bad Request: newTimeSlotId is required"`).
  2. Appointment not found → `404 Not Found`.
  3. Ownership (`appointment.customerId !== req.user.id`, `BR-04`) → `403 Forbidden` (checked **before** time/cutoff checks).
  4. State guard: appointment must be `PENDING_REVIEW` or `CONFIRMED` → `400 Bad Request` if `COMPLETED` or `CANCELLED_*`.
  5. 24-hour advance cutoff (`BR-06b`): current `appointment.timeSlot.slotStart - now < 24h` → `400 Bad Request` (`"Bad Request: Appointments can only be rescheduled at least 24 hours before the scheduled start time. Please contact clinic staff."`).
  6. Same slot (`newTimeSlotId === appointment.timeSlotId`) → `400 Bad Request` (`"Bad Request: New time slot must be different from the current time slot"`).
  7. Target slot validation inside atomic `prisma.$transaction`:
     - Target slot does not exist → `404 Not Found`.
     - Target slot `slotStart <= now` (`BR-02`) → `400 Bad Request` (`"Bad Request: Cannot reschedule to a time slot in the past"`).
     - Target slot `status !== 'AVAILABLE'` (`BR-01`) → `409 Conflict` (`"Conflict: The selected time slot is no longer available"`).
* **Atomic Database Transition (`HTTP 200 OK`):**
  - Inside `prisma.$transaction`:
    1. Release old `TimeSlot` (`appointment.timeSlotId`) → `status = 'AVAILABLE'` (`BR-06`).
    2. Reserve new `TimeSlot` (`newTimeSlotId`) → `status = 'BOOKED'` (`BR-01`).
    3. Update `Appointment`: `timeSlotId = newTimeSlotId`, `dentistId = targetSlot.schedule.dentistId`, `status = 'PENDING_REVIEW'` (requires staff re-confirmation for the new round).
  - **DB Migration:** **No schema migration required** — reuses existing `appointments` (with partial unique index `appointments_active_time_slot_id_key`) and `time_slots` tables.

### 1.2 UI Specification (`client/src/App.tsx`)
* In **My Appointments**, active appointments with `>= 24h` remaining display a **เลื่อนนัดหมาย (Reschedule)** button alongside Cancel.
* Clicking **Reschedule** opens a modal allowing the patient to select a dentist, date (`min={toLocalDateStr(new Date())}`), and an `AVAILABLE` 30-minute slot, then submit `PATCH /api/my-appointments/:id/reschedule`.
* Displays explicit red error banners on `400`/`409` without mutating local state, and refreshes appointments & slots on `200 OK`.

---

## 2. Numbered Acceptance Criteria & Definition of Done
* **AC-F06-1:** Owner `CUSTOMER` can reschedule an active appointment (`>= 24h` away) to a different future `AVAILABLE` slot (`200 OK`), atomically releasing the old slot to `AVAILABLE` and marking the new slot `BOOKED`.
* **AC-F06-2:** Competing or already-`BOOKED` target slot is rejected with `409 Conflict` (`BR-01`) without releasing the old slot.
* **AC-F06-3:** Past target slot (`BR-02`) or `< 24h` current appointment (`BR-06b`) or identical slot is rejected with `400 Bad Request`.
* **AC-F06-4:** Non-owner `CUSTOMER` attempting to reschedule another patient's booking is rejected with `403 Forbidden` (`BR-04`).
* **Definition of Done (DoD):** Contract reviewed before implementation; TDD RED → GREEN tests (`TEST-S2-F06-01`..`06`) passing; UI Reschedule modal builds with 0 TS errors; teammate PR review approved; CI `test-and-docker` green; existing Sprint 1 & Lab 6/7 regression tests 100% passing.
