# Software Test Specification (STS): Feature F-08
## Clinic Appointment Analytics Dashboard (Sprint 3)

| Attribute | Value |
| :--- | :--- |
| **Feature ID** | **F-08: Clinic Appointment Analytics Dashboard** |
| **Test Suite** | `server/tests/sprint3-f08.test.ts` (Vitest + Supertest) |
| **Linked Issue** | Issue `#53` (`Issue 32`) |

## Acceptance Criteria to Test Mapping Matrix

| Test ID | Linked AC | Level | Precondition / Input | Action | Expected Outcome |
| :---: | :---: | :---: | :--- | :--- | :--- |
| **TEST-S3-F08-01** ⭐ | `AC-F08-1` | Integration (API) | Staff authenticated; DB has 10 appointments (3 cancelled) and 20 slots (5 booked). | `GET /api/admin/analytics` as `STAFF` | `200 OK`. `totalAppointments: 10`, `cancellationRatePercent: 30`, `utilizationRatePercent: 25`, sorted `topServices`. |
| **TEST-S3-F08-02** | `AC-F08-2` | Integration (Boundary) | Staff authenticated; DB has `0` appointments and `0` slots. | `GET /api/admin/analytics` as `STAFF` | `200 OK`. `cancellationRatePercent: 0`, `utilizationRatePercent: 0`, `topServices: []` (no `NaN`). |
| **TEST-S3-F08-03** ⭐ | `AC-F08-3` | Integration (RBAC `BR-05`) | Customer authenticated as `CUSTOMER`. | `GET /api/admin/analytics` as `CUSTOMER` | `403 Forbidden`. Zero clinic analytics disclosed. |
| **TEST-S3-F08-04** | `AC-F08-3` | Integration (Auth `NFR-01`) | No Authorization header. | `GET /api/admin/analytics` unauthenticated | `401 Unauthorized`. |
