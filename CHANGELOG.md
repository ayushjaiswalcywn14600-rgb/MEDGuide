# Changelog

All notable changes to **MEDGUIDE** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-08

### Added

- **Infrastructure & Hygiene (Phase 1):** Multi-stage Dockerfiles (`apps/web-app`, `apps/admin-dashboard`), updated `docker-compose.yml` with PostgreSQL 16 + Redis 7 healthchecks, `node-pg-migrate` migrations (`001`–`004`), Indian clinic/doctor/medicine seeds, Zod startup env validation, Helmet/CORS/rate-limiting, ESLint/Prettier/Ruff/Black/Husky configs.
- **Auth, Users & DPDP Consent (Phase 2):** Redis OTP with 5-minute TTL and brute-force protection, pluggable SMS providers (`Console`, `MSG91`, `Twilio`), rotating hashed refresh tokens, RBAC across 5 roles, revocable DPDP Act 2023 consent gate, JSON data portability export, account anonymization, and owner-scoped family profiles.
- **Symptom Intake & Triage Engine (Phase 3):** Bilingual (English/Hindi) guided questionnaires for 11 conditions, free-text intake, circuit-breaker AI client with safe rule fallback, server-side escalate-only reconciliation, and Tele-MANAS (`14416` / `1-800-891-4416`) + `112` self-harm protocol.
- **Care Directory, Appointments & Clinical Tools (Phase 4):** Verified-only doctor/clinic Haversine geo-search, double-booking-safe appointment booking/rescheduling/cancellation, consent-gated WebRTC/Agora/Twilio video session tokens (zero media recording), and doctor-only e-prescriptions with duplicate-composition warning hook and printable PDF export manifest.
- **Pharmacy, Records, Tracking & Admin (Phase 5):** Brand/salt search, exact-salt generic alternatives, savings calculator with mandatory substitution caution, AES-256 encrypted health record uploads, 24h share links, unified timeline, daily vitals tracker, moderated verified-patient reviews, notifications + preferences, and Super-Admin KYC/audit-log governance routes.
- **Emergency SOS Protocol (Phase 6):** PostgreSQL-backed `sos_events` & `emergency_contacts`, immediate dispatch on `red_triage`, 30-second cancellation window with auto-escalation, 2-hour live location share links, and nearby Indian ER & blood bank lookup.
- **AI Microservice & Parity (Phase 7):** FastAPI sub-routers (`language_detection`, `speech_to_text`, `translation`, `image_document_analysis`, `symptom_classification`, `safety_red_flag_rules`), RED short-circuiting, non-diagnostic `"draft suggestion"` output framing, and 37-case shared parity fixture verified in both Jest and Pytest.
- **Frontends (Phase 8):** Responsive Next.js Patient Web App (`apps/web-app`), Super-Admin Governance Dashboard (`apps/admin-dashboard`), and 17-screen React Native Mobile App (`apps/mobile-app`).
- **Testing & Documentation (Phases 9–10):** Comprehensive Jest & Pytest suites, OpenAPI overview, DPDP 2023 privacy mapping, and repository governance documentation.
