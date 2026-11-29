# Engineering Contract & Feature SDS: Feature F-07
## Dentist Specialty Filtering & Doctor Profiles (Sprint 2 — Deliverable 2 Part B)

| Attribute | Specification |
| :--- | :--- |
| **Feature ID** | **F-07: Dentist Specialty Filtering & Doctor Profiles** |
| **Linked Issue** | Issue `#52` (`Issue 31: [Sprint 2][F-07]`) |
| **Linked Requirements** | `FR-08` (Specialty Filtering & Profiles), `FR-03` (Available Slot Discovery) |
| **Target Sprint** | Sprint 2 (Complete in Deliverable 2) |
| **Actors / Permissions** | Public / Authenticated (`CUSTOMER`, `STAFF`) |

---

## 1. Workflow & Layer Specifications

### 1.1 API Contract — `GET /api/dentists`
* **Query Parameters (Optional):**
  - `specialty`: Case-insensitive substring filter on `Dentist.specialty` (e.g., `?specialty=ทันตกรรมทั่วไป` or `?specialty=จัดฟัน`).
  - `search`: Case-insensitive substring filter across `Dentist.name` OR `Dentist.specialty`.
* **Response (`HTTP 200 OK`):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "dentist-somchai",
        "name": "ทพ.สมชาย ใจดี",
        "specialty": "ทันตกรรมทั่วไป",
        "isActive": true,
        "availableSlotCount": 6
      }
    ],
    "meta": {
      "total": 1,
      "specialties": ["ทันตกรรมทั่วไป", "ทันตกรรมเพื่อความงาม", "ทันตกรรมจัดฟัน"]
    }
  }
  ```
* **Validation & Backward Compatibility:**
  - Calling `GET /api/dentists` with no query params remains 100% backward-compatible with Sprint 1 clients (`data` array of active dentists).
  - Returns empty `data: []` with `200 OK` when no dentist matches filter (never `500`).
  - **DB Migration:** **No schema migration required** — queries existing `dentists`, `dentist_schedules`, and `time_slots` tables.

### 1.2 UI Specification (`client/src/App.tsx`)
* In the Customer Booking view, add **Specialty Filter Pills** (All / ทันตกรรมทั่วไป / ทันตกรรมเพื่อความงาม / ทันตกรรมจัดฟัน) and a **Doctor Search Input** that calls `GET /api/dentists?specialty=...&search=...` (or filters active dentist profile cards).
* Display clickable **Doctor Profile Cards** showing doctor name, specialty badge, and upcoming available slot count; clicking a card selects that dentist and loads their available slots immediately.

---

## 2. Numbered Acceptance Criteria & Definition of Done
* **AC-F07-1:** `GET /api/dentists?specialty=<term>` returns only active dentists matching that specialty (case-insensitive) plus distinct `meta.specialties`.
* **AC-F07-2:** `GET /api/dentists?search=<term>` filters active dentists by name or specialty and includes `availableSlotCount` for future `AVAILABLE` slots.
* **AC-F07-3:** Non-matching filter returns `200 OK` with `data: []` cleanly.
* **AC-F07-4:** Customer Booking UI renders Specialty Filter Pills & Dentist Profile Cards and updates the selected dentist & available slots on click.
* **Definition of Done (DoD):** Contract reviewed before code; TDD RED → GREEN tests (`TEST-S2-F07-01`..`04`) passing; frontend builds with 0 TS errors; teammate PR review approved; CI green.
