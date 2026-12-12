# MEDGUIDE

MEDGUIDE is a **health-navigation and care-access platform** for India — **NOT a diagnostic app**.
It collects structured or free-text symptoms under DPDP Act 2023 consent, runs deterministic rule-based red-flag triage _before_ any AI call, connects users to KYC-verified doctors and clinics, compares medicines by exact chemical salt composition, stores encrypted health records, tracks daily vitals, and coordinates emergency SOS responses.

> ⚠️ **NOT MEDICAL ADVICE:** MEDGUIDE never issues a final medical diagnosis and never lets AI prescribe medicine. AI outputs are strictly labelled `"draft suggestion"` and may only escalate severity (`GREEN → YELLOW → RED`), never downgrade.
>
> 🚨 **IN AN EMERGENCY IN INDIA:** Call **112** (National Emergency) or **108** (Ambulance) immediately. For mental health crisis support, call **Tele-MANAS 14416** or **1-800-891-4416**.

## Architecture

```mermaid
flowchart LR
  Web["Web App (Next.js :3000)"] --> API["Backend API (Express :4000)"]
  Admin["Admin Console (Next.js :3001)"] --> API
  Mobile["Mobile App (React Native)"] --> API

  API --> Rules["Rule-Based Triage Engine (rules.js)"]
  Rules -- "RED verdict" --> SOS["Short-Circuit -> SOS (112 / 108)"]
  Rules -- "GREEN / YELLOW" --> CB["Circuit Breaker AI Client"]
  CB -- "Escalate-only" --> AI["AI Microservice (FastAPI :8001)"]

  API --> PG["PostgreSQL 16 (Migrations + Immutable Audit Trigger)"]
  API --> Redis["Redis 7 (OTP TTL & Rate Limits)"]
```

## Repository Structure

```text
medguide/
├── apps/
│   ├── web-app/                     # Next.js 14 patient web portal
│   ├── admin-dashboard/             # Next.js 14 super-admin KYC, moderation & audit console
│   └── mobile-app/                  # React Native 17-screen patient app
├── backend/                         # Node 20 / Express modular REST API
│   ├── admin-verification/          # Doctor/clinic KYC queue & audit-log viewer
│   ├── appointments/                # Slot locking, booking, reschedule, cancel
│   ├── auth/                        # Redis OTP, rotating hashed refresh tokens, RBAC
│   ├── consents/                    # DPDP Act 2023 versioned consent grant/withdraw
│   ├── daily-health-tracking/       # Daily vitals, trends, JSON/CSV export
│   ├── doctor-clinic-directory/     # Verified-only Haversine geo-search
│   ├── emergency-sos/               # Persistent SOS, 30s auto-escalate, nearby ER/blood banks
│   ├── family-profiles/             # Strictly owner-scoped family member CRUD
│   ├── health-records/              # AES-256 encrypted uploads, 24h share links, timeline
│   ├── migrations/                  # node-pg-migrate numbered SQL migrations (001-004)
│   ├── notifications/               # In-app, SMS & preference-aware dispatch
│   ├── pharmacy-medicine/           # Brand/salt search, generics & savings calculator
│   ├── prescriptions/               # Doctor-only e-prescriptions + interaction warnings
│   ├── providers/sms/               # Pluggable Console, MSG91 & Twilio SMS adapters
│   ├── reviews-testimonials/        # Verified-patient moderated reviews
│   ├── seeds/                       # Sample verified/pending clinics, doctors & stock
│   ├── shared/                      # Env validation (Zod), DB pool, Redis, JWT/consent/audit
│   ├── symptom-intake/              # 11 bilingual (EN/HI) questionnaires & free-text intake
│   ├── triage-engine/               # Deterministic red-flag engine + escalate-only reconcile
│   └── video-consultation/          # Consent-gated Agora/Twilio/WebRTC session tokens
├── ai-service/                      # Python FastAPI microservice
│   ├── image_document_analysis/     # Pattern OCR draft field extractor
│   ├── language_detection/          # English, Hindi, Hinglish & Indic script detection
│   ├── safety-red-flag-rules/       # Synced Python mirror of rules.js
│   ├── safety_red_flag_rules/       # Snake-case Python package re-export
│   ├── speech_to_text/              # Pluggable ASR transcript endpoint
│   ├── symptom_classification/      # RED-short-circuiting escalate-only classifier
│   ├── translation/                 # EN/HI/Hinglish clinical-glossary translator
│   └── tests/                       # Pytest API & JS/Python parity test suites
├── shared-fixtures/
│   └── triage-cases.json            # 37 shared test cases across all 11 conditions
├── docs/
│   ├── api-documentation/overview.md
│   ├── emergency-protocols/red-flags.md
│   └── privacy-policy/data-protection.md
└── docker-compose.yml
```

## Quick Start (Local Development)

### Option 1: Docker Compose (Recommended)

```bash
cp .env.example .env
docker compose up --build
```

### Option 2: Run Services Locally

```bash
# 1. Install Node workspace dependencies
npm install --legacy-peer-deps

# 2. Configure environment variables
cp .env.example .env

# 3. Run PostgreSQL migrations & seeds (requires Postgres 16 + Redis 7 running)
cd backend
npm run migrate:up
npm run seed

# 4. Start backend API (:4000)
npm run dev

# 5. Start AI microservice (:8001) in a separate terminal
cd ../ai-service
python -m venv .venv
# Linux/macOS: source .venv/bin/activate | Windows: .\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8001

# 6. Start Web App (:3000) and Admin Dashboard (:3001)
npm run dev:web
npm run dev:admin
```

## Running Tests & Linting

```bash
# Workspace ESLint (backend, web-app, admin-dashboard)
npm run lint

# Backend Jest unit & parity suite with coverage
cd backend && npm run test:coverage

# AI Service Pytest & JS/Python parity suite
cd ai-service && pytest -v

# Next.js production builds
cd apps/web-app && npm run build
cd apps/admin-dashboard && npm run build
```

## Environment Variables

| Variable                    | Required | Default / Example                                   | Description                                                                 |
| --------------------------- | -------- | --------------------------------------------------- | --------------------------------------------------------------------------- |
| `NODE_ENV`                  | Yes      | `development`                                       | `development`, `test`, or `production`                                      |
| `PORT`                      | No       | `4000`                                              | Express API listen port                                                     |
| `DATABASE_URL`              | Yes      | `postgresql://medguide:...@localhost:5432/medguide` | PostgreSQL 16 connection string                                             |
| `REDIS_URL`                 | No       | `redis://localhost:6379`                            | Redis 7 connection string (falls back to memory in test/dev)                |
| `JWT_SECRET`                | Yes      | _(min 32 chars)_                                    | Secret for signing access & refresh JWTs                                    |
| `CORS_ORIGINS`              | No       | `http://localhost:3000,http://localhost:3001`       | Comma-separated CORS allowlist                                              |
| `SMS_PROVIDER`              | No       | `console`                                           | `console` (dev logs only when `NODE_ENV=development`), `msg91`, or `twilio` |
| `VIDEO_PROVIDER`            | No       | `mock`                                              | `mock`, `agora`, or `twilio`                                                |
| `AI_SERVICE_BASE_URL`       | No       | `http://localhost:8001`                             | Internal FastAPI base URL                                                   |
| `AI_SERVICE_API_KEY`        | No       | _(min 32 chars recommended)_                        | Shared header key (`X-API-Key`) for AI service                              |
| `NATIONAL_EMERGENCY_NUMBER` | No       | `112`                                               | India national emergency helpline                                           |
| `NATIONAL_AMBULANCE_NUMBER` | No       | `108`                                               | India ambulance helpline                                                    |
| `TELE_MANAS_HELPLINE`       | No       | `14416`                                             | India national tele-mental health helpline                                  |

## Non-Negotiable Safety & Compliance Guarantees

1. **Rule-Based Checks First:** `backend/triage-engine/rules.js` and `ai-service/safety-red-flag-rules/rules.py` execute before any AI call. A `RED` result short-circuits immediately (`[NEEDS CLINICAL REVIEW]` for any future rule additions).
2. **Escalate-Only AI:** Server-side `reconcileWithAiSuggestion()` allows `GREEN → YELLOW → RED` escalations only, never downgrades.
3. **No Autonomous Diagnosis or Prescribing:** All AI outputs carry `"draft suggestion"` labels; only verified doctors may author prescriptions (`[NEEDS CLINICAL REVIEW]` for interaction warning dictionaries).
4. **DPDP Act 2023 Compliance:** Explicit, granular, revocable consent is enforced by `requireConsent()` before symptom session persistence, with full JSON export and account PII anonymization (`[NEEDS LEGAL REVIEW]` before production launch).
5. **Immutable Audit Trail:** Login, consent changes, doctor/clinic KYC decisions, health record uploads/views/shares/deletions, prescriptions, and SOS events append to `audit_logs`, guarded against updates/deletes by PostgreSQL triggers.
