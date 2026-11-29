# Engineering Contract & Feature SDS: Feature F-09
## Automated In-App Reminders & Notices (Sprint 3 — Planned for Final Delivery 13 Dec)

| Attribute | Specification |
| :--- | :--- |
| **Feature ID** | **F-09: Automated In-App Reminders & Notices** |
| **Linked Issue** | Issue `#54` (`Issue 33: [Sprint 3][F-09]`) |
| **Linked Requirements** | `FR-10` (In-App Reminders & Status Notices), `FR-06`, `BR-04` (Customer Data Isolation) |
| **Target Sprint** | Sprint 3 (**Contract Specified in Deliverable 2; Implementation & Verification Planned for Final Delivery 13 Dec 2026**) |
| **Actors / Permissions** | `CUSTOMER` (strictly owner-scoped `BR-04`) |

---

## 1. Workflow & Layer Specifications

### 1.1 API Contract — `GET /api/my-appointments/reminders`
* **Access Control:** `requireAuth` (`401`) + `requireRole([Role.CUSTOMER])` (`403`). Returns reminders strictly where `appointment.customerId === req.user.id` (`BR-04`).
* **Selection Logic:**
  1. **Upcoming Visit Reminders:** Active (`CONFIRMED` or `PENDING_REVIEW`) appointments whose `timeSlot.slotStart` falls within `(now, now + 48 hours]`.
  2. **Recent Status-Change Notices:** Appointments updated to `CONFIRMED` or `CANCELLED_CONFLICT` (with `staffNotes`) within the past 7 days.
* **Response (`HTTP 200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "upcomingCount": 1,
      "reminders": [
        {
          "appointmentId": "apt-uuid",
          "appointmentCode": "APT-202612-101",
          "type": "UPCOMING_48H",
          "hoursUntilStart": 18,
          "message": "Upcoming dental visit with ทพ.สมชาย ใจดี in 18 hours"
        }
      ]
    }
  }
  ```
* **DB Migration:** No schema migration required for computed reminders (optional `dismissedAt` column if read-receipts are added in Sprint 3).

### 1.2 UI Specification (`client/src/App.tsx`)
* Display a top-of-dashboard **Reminder Banner / Notification Bell** showing upcoming appointments within 48 hours and any recent `CANCELLED_CONFLICT` clinic notes.

---

## 2. Numbered Acceptance Criteria & Planned Completion Status
* **AC-F09-1:** `GET /api/my-appointments/reminders` returns only the authenticated customer's active appointments within 48 hours (`BR-04` isolation).
* **AC-F09-2:** Appointments more than 48 hours away or already `CANCELLED_BY_CUSTOMER` are excluded from `UPCOMING_48H` reminders.
* **AC-F09-3:** Unauthenticated (`401`) and `STAFF` (`403`) requests are rejected appropriately.
* **Status at Deliverable 2 Checkpoint (29 Nov 2026):** **Planned / Contract Specified** — Implementation, automated tests (`TEST-S3-F09-01`..`03`), and UI banner scheduled for completion by **10 December 2026** (ahead of Final Delivery **13 December 2026**).
