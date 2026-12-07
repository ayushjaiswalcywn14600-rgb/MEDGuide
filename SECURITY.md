# Security Policy

## Supported Versions

| Version                      | Supported |
| ---------------------------- | --------- |
| `0.1.x` (`main` / `develop`) | Yes       |

## Security Architecture Highlights

- **Authentication:** Mobile OTP stored in Redis with 5-minute TTL, max 5 verification attempts, resend cooldown, and rotating SHA-256 hashed refresh tokens.
- **Role-Based Access Control:** Strict role enforcement across `patient`, `doctor`, `clinic_admin`, `pharmacist`, and `super_admin`.
- **Encryption & Storage:** Health record uploads pass MIME/magic-byte validation (`scanFileHook`) and AES-256 encryption at rest.
- **Auditability:** Append-only `audit_logs` protected by a PostgreSQL immutability trigger (`002_audit_logs_immutable_trigger.js`).
- **Startup Validation:** Zod environment validation prevents booting with missing `DATABASE_URL` or weak `JWT_SECRET` (<32 chars).

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities, exposed credentials, or triage-safety bypasses.

Instead, report vulnerabilities responsibly by emailing the repository maintainers or using GitHub Private Vulnerability Reporting on the repository **Security** tab. Include:

- Affected component/endpoint
- Steps to reproduce
- Impact assessment

We will acknowledge receipt within 48 hours and coordinate a fix prior to public disclosure.
