# Contributing to MEDGUIDE

Thank you for helping improve **MEDGUIDE**, an open-source health-navigation and care-access platform for India.

## Safety Rules (Mandatory for All PRs)

1. **Rule-Based Red Flags Always Run First:** Never bypass or delay `backend/triage-engine/rules.js` or `ai-service/safety-red-flag-rules/rules.py` behind an AI call. A `RED` verdict must short-circuit immediately.
2. **Parity Requirement:** Any change to emergency rules must be applied identically to:
   - `backend/triage-engine/rules.js`
   - `ai-service/safety-red-flag-rules/rules.py`
   - `docs/emergency-protocols/red-flags.md`
   - `shared-fixtures/triage-cases.json`
     Both `npx jest triage-engine/parity.test.js` and `pytest tests/test_parity.py` must pass 100%.
3. **Never Loosen Rules Without Clinical Sign-Off:** Do not weaken or remove existing red-flag rules. Any clinical threshold update requires documented sign-off (`[NEEDS CLINICAL REVIEW]`).
4. **AI Escalate-Only:** AI models may only escalate severity (`GREEN → YELLOW → RED`), never downgrade. AI outputs must remain labelled `"draft suggestion"` and never issue a confirmed diagnosis or prescription.
5. **No Secrets:** Never commit `.env` files, API keys, or patient PII.

## Development Workflow

1. Branch from `develop` using Conventional Branch names (`feat/...`, `fix/...`, `docs/...`, `test/...`).
2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Run checks before committing:
   ```bash
   npm run lint
   cd backend && npm test
   cd ../ai-service && pytest -v
   ```
4. Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
5. Open a Pull Request targeting `develop`.
