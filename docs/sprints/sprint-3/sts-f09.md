# Software Test Specification (STS): Feature F-09
## Automated In-App Reminders & Notices (Sprint 3 — Complete v1.0.0)

| Attribute | Value |
| :--- | :--- |
| **Feature ID** | **F-09: Automated In-App Reminders & Notices** |
| **Test Suite** | `server/tests/sprint3-f09.test.ts` (Vitest + Supertest — Executed in PR `#64` & Final Release `v1.0.0`) |
| **Linked Issue** | Issue `#54` (`Issue 33`) |

## Acceptance Criteria to Test Mapping Matrix

| Test ID | Linked AC | Level | Precondition / Input | Action | Expected Outcome | Final Status (`v1.0.0`) |
| :---: | :---: | :---: | :--- | :--- | :--- | :---: |
| **TEST-S3-F09-01** | `AC-F09-1` | Integration (API) | Customer 1 has `CONFIRMED` appointment in `+18h`; Customer 2 has appointment in `+12h`. | `GET /api/my-appointments/reminders` as Customer 1 | `200 OK`. Returns only Customer 1's reminder (`upcomingCount: 1`); Customer 2's booking excluded (`BR-04`). | **PASS (`v1.0.0`)** |
| **TEST-S3-F09-02** | `AC-F09-2` | Integration (Boundary) | Customer 1 has appointment in `+72h` and a `CANCELLED_BY_CUSTOMER` booking in `+10h`. | `GET /api/my-appointments/reminders` as Customer 1 | `200 OK`. `upcomingCount: 0`, `reminders: []`. | **PASS (`v1.0.0`)** |
| **TEST-S3-F09-03** | `AC-F09-3` | Integration (RBAC) | Unauthenticated request and `STAFF` request. | `GET /api/my-appointments/reminders` | `401 Unauthorized` (unauth) and `403 Forbidden` (`STAFF`). | **PASS (`v1.0.0`)** |
| **TEST-S3-F09-04** | `AC-F09-1` | Integration (Notice) | Customer 1 has a `CANCELLED_CONFLICT` appointment updated within past 7 days with `staffNotes`. | `GET /api/my-appointments/reminders` as Customer 1 | `200 OK`. `upcomingCount: 0`, `reminders` includes `CANCELLED_CONFLICT` notice carrying exact `staffNotes`. | **PASS (`v1.0.0`)** |
