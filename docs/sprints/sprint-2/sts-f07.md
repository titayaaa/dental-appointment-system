# Software Test Specification (STS): Feature F-07
## Dentist Specialty Filtering & Doctor Profiles (Sprint 2)

| Attribute | Value |
| :--- | :--- |
| **Feature ID** | **F-07: Dentist Specialty Filtering & Doctor Profiles** |
| **Test Suite** | `server/tests/sprint2-f07.test.ts` (Vitest + Supertest) |
| **Linked Issue** | Issue `#52` (`Issue 31`) |

## Acceptance Criteria to Test Mapping Matrix

| Test ID | Linked AC | Level | Precondition / Input | Action | Expected Outcome |
| :---: | :---: | :---: | :--- | :--- | :--- |
| **TEST-S2-F07-01** ⭐ | `AC-F07-1` | Integration (API) | DB has active dentists across multiple specialties. | `GET /api/dentists?specialty=จัดฟัน` | `200 OK`. Returns only matching orthodontist(s) and `meta.specialties` list. |
| **TEST-S2-F07-02** ⭐ | `AC-F07-2` | Integration (API) | Active dentist with 4 future `AVAILABLE` slots. | `GET /api/dentists?search=สมชาย` | `200 OK`. Matches by name and includes `availableSlotCount: 4`. |
| **TEST-S2-F07-03** | `AC-F07-3` | Integration (Boundary) | No dentist matches `"NonExistentSpecialty"`. | `GET /api/dentists?specialty=NonExistentSpecialty` | `200 OK` with `data: []`, `meta.total: 0`. |
| **TEST-S2-F07-04** | `AC-F07-1` | Integration (Compat) | No query parameters supplied. | `GET /api/dentists` | `200 OK`. Returns all active dentists (100% Sprint 1 backward-compatible). |
