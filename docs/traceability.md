# SmileSync: Requirements Traceability Matrix
## Part B: Traceability from Requirements to Features, Sprints, and Test Cases

| Requirement ID | Requirement Summary | Feature ID | Target Sprint | Planned Verification / Test ID |
| :---: | :--- | :---: | :---: | :---: |
| **FR-01** | User authentication with JWT & role identity | F-01 | Sprint 1 | AC-01 / TEST-AUTH-01, TEST-AUTH-02 |
| **FR-02** | Staff schedule registration & slot generation | F-03 | Sprint 1 | AC-04 / TEST-STAFF-01 |
| **FR-03** | Query available unreserved future slots | F-02 | Sprint 1 | AC-02 / TEST-CUST-01 |
| **FR-04** | Patient booking submission with details | F-02 | Sprint 1 | AC-02 / TEST-CUST-02 |
| **FR-05** | Master clinic overview & status transitions | F-04 | Sprint 1 | AC-05 / TEST-STAFF-02, TEST-STAFF-03 |
| **FR-06** | Personal appointment retrieval & cancellation | F-05 | Sprint 1 | AC-03 / TEST-CUST-03, TEST-CUST-04, TEST-CUST-06 |
| **FR-07** | Atomic customer appointment rescheduling | F-06 | Sprint 2 | AC-F06-1..4 / TEST-S2-F06-01..06 |
| **FR-08** | Dentist specialty filtering & doctor profiles | F-07 | Sprint 2 | AC-F07-1..4 / TEST-S2-F07-01..04 |
| **FR-09** | Clinic appointment analytics dashboard (Staff) | F-08 | Sprint 3 (D2 Progress) | AC-F08-1..4 / TEST-S3-F08-01..04 |
| **FR-10** | Automated in-app reminders & notices | F-09 | Sprint 3 (Planned 13 Dec) | AC-F09-1..3 / TEST-S3-F09-01..03 (Planned) |
| **BR-01** | Reject double booking / competing slot reservation | F-02 | Sprint 1 | AC-02 / TEST-TDD-01 (409 Conflict) |
| **BR-02** | Prevent past slot generation & booking | F-02, F-03 | Sprint 1 | AC-02, AC-04 / TEST-VAL-01 (400 Bad Request) |
| **BR-03** | Enforce patient active booking quota (max 2) | F-02 | Sprint 1 | AC-02 / TEST-VAL-02 (400 Bad Request) |
| **BR-04** | Enforce patient data isolation & privacy | F-05 | Sprint 1 | AC-03 / TEST-SEC-01 (403 Forbidden) |
| **BR-05** | Restrict administrative operations to Staff | F-03, F-04 | Sprint 1 | AC-04, AC-05 / TEST-SEC-02 (403 Forbidden) |
| **BR-06** | Automatic slot release on cancellation | F-04, F-05 | Sprint 1 | AC-03, AC-05 / TEST-INTEG-01, TEST-LAB6-DEF02 |
| **BR-06b (CR-01)** | 24-hour advance cutoff for customer self-cancellation | F-02, F-05 | Lab 7 (Maint.) | AC-CR01-1..4 / TEST-LAB7-CR01-01..06 |
| **NFR-01** | Protect unauthenticated & unauthorized access | F-01 | Sprint 1 | AC-01 / TEST-SEC-03 (401 Unauthorized) |
| **NFR-02** | Guarantee atomic slot booking under concurrency | F-02 | Sprint 1 | AC-02 / TEST-CONC-01 |
| **NFR-03** | Maintain responsive API execution (< 500ms) | All | Sprint 1 | TEST-PERF-01 |

