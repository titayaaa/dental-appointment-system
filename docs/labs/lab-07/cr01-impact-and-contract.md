# Lab 7 — Change Request `CR-01`: Impact Analysis & Contract Revision
## 24-Hour Advance Cutoff for Customer Appointment Cancellation (`F-02 / F-05 / BR-06`)

| Metadata | Value |
| :--- | :--- |
| **Change Request ID** | `CR-01` (GitHub Issue `#50` / `Issue 29`) |
| **Accepted Sprint 1 Baseline** | Commit `06894ee` (PR `#49`) · Cloud Run Revision `s719900af-00006-wlt` (Accepted 9/9 PASS in Lab 6) |
| **Pre-Change Commit to Modify** | `5064ff7` (`staging`) / `06894ee` (`main`) — no intervening Sprint 2/3 code before this contract revision |
| **Approval Record** | `APPROVED` (Team Self-Approved per Prof. Suthep Madarasmi's official Lab 7 Spec Sheet announcement waiving Instructor/TA pre-approval) — Approvers: `@titayaaa` (67070505201) & `@jejaebubu` (67070505222), Date: `2026-11-29` |
| **Contract PR** | `PR L7-1` (`docs/lab7-cr01-contract` → `staging`) — reviewed & approved **before** code implementation |

---

## 1. Old vs. New Behavior & Exact Boundaries

* **Old Sprint 1 Rule (`06894ee`):**
  A `CUSTOMER` can self-cancel their own `PENDING_REVIEW` or `CONFIRMED` appointment via `PATCH /api/my-appointments/:id/cancel` at any time before completion/cancellation, releasing the `TimeSlot` back to `AVAILABLE` (`BR-06`).
* **New Maintained Rule (`CR-01` — `BR-06b`):**
  A `CUSTOMER` may self-cancel their own active appointment **only when at least 24 hours remain before `timeSlot.slotStart`** (`slotStart.getTime() - now.getTime() >= 24 * 60 * 60 * 1000`).
  - **Valid Boundary (`>= 24h`):** e.g., `24h 00m 00s` or `48h` ahead → `HTTP 200 OK`, status becomes `CANCELLED_BY_CUSTOMER`, `TimeSlot` returns to `AVAILABLE`.
  - **Rejected Boundary (`< 24h`):** e.g., `23h 59m 00s`, `2h`, or already started → `HTTP 400 Bad Request` (`"Bad Request: Appointments can only be cancelled at least 24 hours before the scheduled start time. Please contact clinic staff."`); DB appointment & slot state remain **unchanged**.
  - **Access & Priority Order:** Authentication (`401`) → Role `CUSTOMER` (`403`) → Appointment existence (`404`) → Ownership `BR-04` (`403`) → Active status guard (`400`) → **24-hour cutoff guard (`400`)** → Atomic transaction (`200`).
  - **Unaffected Staff Authority (`BR-05`):** `STAFF` cancelling/rejecting via `PATCH /api/admin/appointments/:id/status` (`CANCELLED_CONFLICT` with non-empty `staffNotes`) is **exempt** from the 24-hour customer cutoff so clinic emergencies can still be handled anytime.

---

## 2. Change Impact Analysis Matrix

| Req ID | Feature | Affected Docs (SRS / Feature SDS / System SDS) | Acceptance Criteria | STS Test IDs | Code Modules & Layers Affected | Impact Details & N/A Rationale |
| :---: | :---: | :--- | :--- | :--- | :--- | :--- |
| **FR-06** | `F-02` / `F-05` | `docs/srs.md` (§4 FR-06, §5 BR-06b)<br>`docs/sprints/sprint-1/feature-f02.md` (§2.2 E)<br>`docs/system-sds.md` (N/A — no new service/table) | `AC-CR01-1`<br>`AC-CR01-2`<br>`AC-CR01-3` | `TEST-LAB7-CR01-01`<br>`TEST-LAB7-CR01-02`<br>`TEST-LAB7-CR01-03`<br>`TEST-LAB7-CR01-06` (UI) | **API:** `server/src/controllers/appointment.controller.ts` (`cancelMyAppointment`)<br>**UI:** `client/src/App.tsx` (My Appointments cancel button, `<24h` notice badge, error alert)<br>**Tests:** `server/tests/lab7-cr01.test.ts`, `server/tests/booking.test.ts` | **API Validation:** Fetch `timeSlot` relation in `findUnique` and check `slotStart - now < 24h`.<br>**UI Validation:** Disable/warn on `<24h` appointments and surface backend 400 message (`TEST-LAB7-CR01-06`).<br>**DB / Migration:** **N/A** — `TimeSlot.slotStart` (`DateTime`) already exists; zero schema changes needed.<br>**Historical Data:** **N/A** — Past/cancelled rows already blocked by status guard. |
| **BR-04** | `F-05` | `docs/srs.md` (§5 BR-04) — **Preserved** | `AC-CR01-4` | `TEST-LAB7-CR01-04` + existing `booking.test.ts` | `appointment.controller.ts` | Ownership check (`customerId !== userId` → `403`) executes **before** 24-hour cutoff so non-owners never learn appointment timing details. |
| **BR-05** | `F-04` | `docs/srs.md` (§5 BR-05) — **Preserved** | `AC-CR01-4` | `TEST-LAB7-CR01-05` + existing `staff.test.ts` | `admin.controller.ts` (unchanged) | Staff `PATCH /api/admin/appointments/:id/status` remains exempt from 24-hour cutoff and retains mandatory non-empty `staffNotes` (`DEF-08`). |
| **BR-06** | `F-02` / `F-05` | `docs/sprints/sprint-1/sts-f02.md` | `AC-CR01-1`, `AC-CR01-4` | `TEST-LAB6-DEF02`, `TEST-CUST-06` | `appointment.controller.ts`, `migration.sql` (unchanged) | Valid `>= 24h` cancellations still release `TimeSlot` to `AVAILABLE` and allow re-booking via partial unique index. |

---

## 3. Preserved Existing Behaviors & Regression Protection Plan

The following Sprint 1 & Lab 6 behaviors **must remain completely unchanged** and are guarded by the existing **50 automated Vitest tests** plus new Lab 7 tests:
1. **Authentication & RBAC (`server/tests/auth.test.ts` — 11 tests):** JWT validation (`401`), role guards (`403`), login/register hygiene.
2. **Booking, Double-Booking `409`, Quota `403` & Privacy (`server/tests/booking.test.ts` — 20 tests):** `BR-01`, `BR-02`, `BR-03`, `BR-04`, and `TEST-CUST-06` (updated fixture to future `>= 24h` slot to align with `CR-01` while verifying `BR-06` release).
3. **Staff Schedule & Master Status (`server/tests/staff.test.ts` — 14 tests):** Schedule generation, `CONFIRMED`, and `CANCELLED_CONFLICT` slot release without 24h restriction.
4. **Lab 6 Defect Regressions (`server/tests/lab6-defects.test.ts` — 5 tests):** Partial unique index (`DEF-02`), schedule overlap `409` (`DEF-06`), required `staffNotes` `400` & trim (`DEF-08`), and Bangkok timezone helper (`DEF-04`).
