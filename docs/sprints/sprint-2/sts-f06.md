# Software Test Specification (STS): Feature F-06
## Appointment Rescheduling Flow (Sprint 2)

| Attribute | Value |
| :--- | :--- |
| **Feature ID** | **F-06: Appointment Rescheduling Flow** |
| **Test Suite** | `server/tests/sprint2-f06.test.ts` (Vitest + Supertest) |
| **Linked Issue** | Issue `#51` (`Issue 30`) |

## Acceptance Criteria to Test Mapping Matrix

| Test ID | Linked AC | Level | Precondition / Input | Action | Expected Outcome |
| :---: | :---: | :---: | :--- | :--- | :--- |
| **TEST-S2-F06-01** ⭐ | `AC-F06-1` | Integration (API + Tx) | Customer 1 owns `CONFIRMED` appointment (`+48h`); target `slot-new` is `AVAILABLE` and `+72h`. | `PATCH /api/my-appointments/:id/reschedule` with `{ newTimeSlotId: 'slot-new' }` | `200 OK`. Inside `$transaction`: old slot → `AVAILABLE`, new slot → `BOOKED`, appointment updated to `slot-new` & `PENDING_REVIEW`. |
| **TEST-S2-F06-02** ⭐ | `AC-F06-2` | Integration (BR-01) | Target `slot-taken` has `status: 'BOOKED'`. | `PATCH /api/my-appointments/:id/reschedule` with `{ newTimeSlotId: 'slot-taken' }` | `409 Conflict`. Old slot remains `BOOKED`; appointment unchanged. |
| **TEST-S2-F06-03** | `AC-F06-3` | Integration (BR-02) | Target `slot-past` has `slotStart = now - 2h`. | `PATCH /api/my-appointments/:id/reschedule` with `{ newTimeSlotId: 'slot-past' }` | `400 Bad Request` (past slot). DB unchanged. |
| **TEST-S2-F06-04** | `AC-F06-3` | Integration (BR-06b) | Current appointment has `slotStart = now + 12h` (`< 24h`). | `PATCH /api/my-appointments/:id/reschedule` with valid future slot | `400 Bad Request` (24-hour cutoff). `$transaction` not called. |
| **TEST-S2-F06-05** | `AC-F06-4` | Integration (BR-04) | Customer 2 attempts to reschedule Customer 1's appointment. | `PATCH /api/my-appointments/:id/reschedule` as Customer 2 | `403 Forbidden`. `$transaction` not called. |
| **TEST-S2-F06-06** | `AC-F06-3` | Unit / Validation | `newTimeSlotId` equals current `timeSlotId` or is missing. | `PATCH /api/my-appointments/:id/reschedule` | `400 Bad Request`. |
