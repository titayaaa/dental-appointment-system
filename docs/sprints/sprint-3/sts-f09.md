# Software Test Specification (STS): Feature F-09
## Automated In-App Reminders & Notices (Sprint 3 — Planned)

| Attribute | Value |
| :--- | :--- |
| **Feature ID** | **F-09: Automated In-App Reminders & Notices** |
| **Test Suite** | `server/tests/sprint3-f09.test.ts` *(Planned for Final Delivery — 13 Dec 2026)* |
| **Linked Issue** | Issue `#54` (`Issue 33`) |

## Acceptance Criteria to Test Mapping Matrix

| Test ID | Linked AC | Level | Precondition / Input | Action | Expected Outcome | Status (29 Nov) |
| :---: | :---: | :---: | :--- | :--- | :--- | :---: |
| **TEST-S3-F09-01** | `AC-F09-1` | Integration (API) | Customer 1 has `CONFIRMED` appointment in `+18h`; Customer 2 has appointment in `+12h`. | `GET /api/my-appointments/reminders` as Customer 1 | `200 OK`. Returns only Customer 1's reminder (`upcomingCount: 1`); Customer 2's booking excluded (`BR-04`). | Planned |
| **TEST-S3-F09-02** | `AC-F09-2` | Integration (Boundary) | Customer 1 has appointment in `+72h` and a `CANCELLED_BY_CUSTOMER` booking in `+10h`. | `GET /api/my-appointments/reminders` as Customer 1 | `200 OK`. `upcomingCount: 0`, `reminders: []`. | Planned |
| **TEST-S3-F09-03** | `AC-F09-3` | Integration (RBAC) | Unauthenticated request and `STAFF` request. | `GET /api/my-appointments/reminders` | `401 Unauthorized` (unauth) and `403 Forbidden` (`STAFF`). | Planned |
