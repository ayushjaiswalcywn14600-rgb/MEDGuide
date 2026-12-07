# Data Protection & Consent — DPDP Act 2023 Alignment

> **[NEEDS LEGAL REVIEW]:** This implementation and policy mapping is structured for India's Digital Personal Data Protection (DPDP) Act, 2023 and must undergo formal legal review by qualified Indian privacy counsel prior to production release.

MEDGUIDE processes sensitive personal health data and complies with DPDP Act 2023 principles requiring consent to be **free, specific, informed, unconditional, unambiguous, and revocable**.

## Implemented DPDP Controls Mapping

| DPDP Principle / Right                    | Implementation Location                                                                                                                          | Verification & Audit                                                                                                                                                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Notice & Granular Purpose Consent**     | `GET /api/consents/policy-text`, `POST /api/consents`, `apps/web-app/components/ConsentModal.js`, `apps/mobile-app/src/screens/ConsentScreen.js` | Bilingual (`en`/`hi`) purpose-by-purpose consent (`symptom_analysis`, `history_personalization`, `health_records_storage`, `teleconsultation`, `notifications`); versioned in `consents` table.                              |
| **Mandatory Pre-Processing Consent Gate** | `backend/shared/consentGate.js` (`requireConsent`)                                                                                               | Enforced on `POST /api/symptom-intake/sessions` and `POST /api/symptom-intake/free-text` (returns `403 CONSENT_REQUIRED` if missing or withdrawn).                                                                           |
| **Easy Consent Withdrawal**               | `POST /api/consents/withdraw`, `GET /api/consents/history`                                                                                       | Withdrawal writes timestamped record and triggers `CONSENT_WITHDRAW` audit entry.                                                                                                                                            |
| **Right to Access & Data Portability**    | `GET /api/users/export`, `GET /api/health-records/timeline`, `GET /api/tracking/export`                                                          | Structured JSON export covering user profile, family profiles, consents, symptom/triage history, records, and appointments (`DATA_EXPORT` audit-logged).                                                                     |
| **Right to Correction**                   | `PATCH /api/users/profile`, `PATCH /api/family-profiles/:id`                                                                                     | Owner-scoped profile updates (`PROFILE_UPDATE` audit-logged).                                                                                                                                                                |
| **Right to Erasure & Anonymization**      | `DELETE /api/users/account`, `DELETE /api/health-records/:id`                                                                                    | Initiates 30-day grace window, revokes refresh tokens & consents, and anonymizes PII (`full_name`, `phone`) while retaining non-identifying `audit_logs` rows for clinical/regulatory traceability (`[NEEDS LEGAL REVIEW]`). |
| **Child / Caregiver Governance**          | `backend/family-profiles/routes.js`                                                                                                              | Strictly scoped to `managed_by_user_id = req.user.id`; verified by cross-user isolation tests (`familyProfiles.test.js`).                                                                                                    |

## Encryption & Storage Security

- **In transit:** TLS 1.2+ enforced at ingress/reverse proxy in deployment.
- **At rest (Application Envelope):** `backend/health-records/routes.js` validates MIME/magic bytes (`scanFileHook`) and encrypts uploaded buffers with `AES-256-CBC` using cryptographic keys before storage (`[NEEDS LEGAL REVIEW]` / KMS key-rotation check recommended for production S3/MinIO SSE-KMS).
- **Video Consultation Privacy:** `backend/video-consultation/routes.js` issues ephemeral WebRTC/Agora/Twilio tokens only within the appointment window with explicit consent and **never records or stores call audio/video media**.

## Append-Only Audit Trail

`backend/shared/auditLog.js` + `backend/migrations/002_audit_logs_immutable_trigger.js` enforce database-level immutability (`UPDATE` and `DELETE` raise exceptions on `audit_logs`) for:

- Logins (`LOGIN_OTP_VERIFIED`, `TOKEN_REFRESHED`, `LOGOUT`)
- Consent grants and withdrawals (`CONSENT_GRANT`, `CONSENT_WITHDRAW`)
- Doctor/clinic KYC verifications & rejections (`DOCTOR_VERIFIED`, `DOCTOR_REJECTED`, `CLINIC_VERIFIED`, `CLINIC_REJECTED`)
- Health record uploads, views, shares, exports, and deletions (`HEALTH_RECORD_UPLOADED`, `HEALTH_RECORD_VIEWED`, `HEALTH_RECORD_SHARED`, `HEALTH_RECORD_DELETED`, `DATA_EXPORT`, `ACCOUNT_DELETE`)
- Prescriptions (`PRESCRIPTION_CREATED`, `PRESCRIPTION_VIEWED`, `PRESCRIPTION_EXPORTED`)
- Emergency SOS triggers, confirmations, cancellations, and auto-escalations (`SOS_TRIGGERED`, `SOS_CONFIRMED`, `SOS_CANCELLED`, `SOS_DISPATCHED`, `SOS_AUTO_ESCALATED`)
