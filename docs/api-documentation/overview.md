# MEDGUIDE API — Documentation & OpenAPI Specification

- **Backend Base URL (dev):** `http://localhost:4000/api`
- **AI Service Base URL (dev):** `http://localhost:8001` (Interactive OpenAPI docs at `http://localhost:8001/docs`)
- **Authentication:** `Authorization: Bearer <accessToken>` issued via `POST /api/auth/otp/verify`

## Complete Backend Route Groups

| Prefix                    | Module                    | Auth / Role                           | Key Endpoints                                                                                                                                                                                |
| ------------------------- | ------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/health`                 | `server.js`               | Public                                | `GET /health`                                                                                                                                                                                |
| `/api/auth`               | `auth`                    | Public / Bearer                       | `POST /otp/request`, `POST /otp/verify`, `POST /token/refresh`, `POST /logout`                                                                                                               |
| `/api/consents`           | `consents`                | Public policy / Bearer                | `GET /policy-text`, `GET /`, `POST /`, `POST /withdraw`, `GET /history`                                                                                                                      |
| `/api/users`              | `users`                   | Bearer / `super_admin`                | `GET /profile`, `GET /me`, `PATCH /profile`, `GET /export`, `DELETE /account`, `GET /`, `PATCH /:id/role`                                                                                    |
| `/api/family-profiles`    | `family-profiles`         | Bearer (owner-scoped)                 | `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`                                                                                                                                   |
| `/api/symptom-intake`     | `symptom-intake`          | Bearer + Consent Gate                 | `GET /questionnaires`, `GET /questionnaires/:condition`, `POST /sessions`, `POST /free-text`, `GET /sessions`, `GET /sessions/:id`                                                           |
| `/api/triage`             | `triage-engine`           | Bearer                                | `POST /evaluate`, `POST /reconcile`                                                                                                                                                          |
| `/api/directory`          | `doctor-clinic-directory` | Public (verified only)                | `GET /doctors`, `GET /doctors/:id`, `GET /clinics`                                                                                                                                           |
| `/api/appointments`       | `appointments`            | Bearer (participant-scoped)           | `GET /`, `GET /:id`, `POST /book`, `PATCH /:id/reschedule`, `PATCH /:id/cancel`, `GET /doctors/:doctorId/available-slots`                                                                    |
| `/api/video-consultation` | `video-consultation`      | Bearer + Consent                      | `POST /session`, `POST /join`, `GET /:id`                                                                                                                                                    |
| `/api/prescriptions`      | `prescriptions`           | Bearer (`doctor` create / owner read) | `POST /`, `GET /`, `GET /:id`, `GET /:id/pdf`                                                                                                                                                |
| `/api/pharmacy`           | `pharmacy-medicine`       | Public                                | `GET /search`, `GET /alternatives/:medicineId`, `POST /savings-calculator`                                                                                                                   |
| `/api/health-records`     | `health-records`          | Bearer (owner-scoped)                 | `POST /upload`, `GET /timeline`, `GET /`, `GET /:id`, `POST /:id/share`, `DELETE /:id`                                                                                                       |
| `/api/tracking`           | `daily-health-tracking`   | Bearer (owner-scoped)                 | `GET /`, `GET /today`, `GET /trends`, `GET /export`, `POST /`                                                                                                                                |
| `/api/emergency-sos`      | `emergency-sos`           | Bearer / Token / `super_admin`        | `POST /trigger`, `POST /:eventId/confirm`, `POST /:eventId/cancel`, `POST /:eventId/auto-escalate`, `GET /nearby-help`, `GET /live/:token`, `GET/POST/DELETE /contacts`, `GET /admin/events` |
| `/api/reviews`            | `reviews-testimonials`    | Public approved / Bearer / Admin      | `GET /doctor/:doctorId`, `GET /clinic/:clinicId`, `GET /my`, `POST /`, `GET /pending`, `PATCH /:id/moderate`, `DELETE /:id`                                                                  |
| `/api/notifications`      | `notifications`           | Bearer / Staff dispatch               | `GET /`, `PATCH /:id/read`, `PATCH /read-all`, `GET /preferences`, `PATCH /preferences`, `POST /dispatch`                                                                                    |
| `/api/admin/verification` | `admin-verification`      | Bearer (`super_admin`)                | `GET/PATCH /doctors`, `GET/PATCH /clinics`, `GET /audit-logs`, `PATCH /users/:id/status`                                                                                                     |

## AI Microservice Endpoints (`ai-service` :8001)

All AI endpoints validate `X-API-Key` when `AI_SERVICE_API_KEY` is configured:

- `GET /health`
- `POST /triage/rule-check` — Deterministic Python rule engine (`safety-red-flag-rules/rules.py`)
- `POST /symptom-classification/suggest` — Runs `evaluate_triage()` first; short-circuits immediately on `RED`; escalate-only `"draft suggestion"` output
- `POST /symptom-classification/free-text` — Detects self-harm (`14416` Tele-MANAS + `112`) and emergency phrases before draft classification
- `POST /language-detection/detect` — English, Hindi (`Devanagari`), Hinglish, Bengali, Tamil, Telugu, Kannada, Malayalam, Gujarati, Punjabi
- `POST /speech-to-text/transcribe` & `POST /speech-to-text/transcribe-file`
- `POST /translation/translate` — Preserves emergency helplines (`112`, `108`, `14416`, `1-800-891-4416`) verbatim
- `POST /image-document-analysis/extract` — Draft lab marker & medicine extraction (non-diagnostic)

## OpenAPI 3.0 Summary Specification

```yaml
openapi: 3.0.3
info:
  title: MEDGUIDE Backend API
  version: 0.1.0
  description: Health-navigation and care-access API for India (non-diagnostic, DPDP Act 2023 compliant).
servers:
  - url: http://localhost:4000
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
paths:
  /health:
    get:
      summary: Service health check
      responses:
        "200":
          description: Service OK
  /api/auth/otp/request:
    post:
      summary: Request 6-digit OTP via SMS provider
      responses:
        "200":
          description: OTP queued
        "429":
          description: Resend cooldown or rate limit reached
  /api/auth/otp/verify:
    post:
      summary: Verify OTP and issue access + rotating refresh JWTs
      responses:
        "200":
          description: Authenticated user session
  /api/consents:
    get:
      security: [{ bearerAuth: [] }]
      summary: List user consent statuses
      responses:
        "200":
          description: Consent list
    post:
      security: [{ bearerAuth: [] }]
      summary: Grant purpose-specific DPDP consent
      responses:
        "201":
          description: Consent recorded and audit-logged
  /api/triage/evaluate:
    post:
      security: [{ bearerAuth: [] }]
      summary: Deterministic red-flag triage with optional escalate-only AI assist
      responses:
        "200":
          description: GREEN | YELLOW | RED triage guidance (never a diagnosis)
  /api/emergency-sos/trigger:
    post:
      security: [{ bearerAuth: [] }]
      summary: Trigger SOS event (immediate on red_triage, 30s window otherwise)
      responses:
        "201":
          description: SOS event created with India emergency numbers 112 / 108
```
