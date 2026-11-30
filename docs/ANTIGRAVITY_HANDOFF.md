# MindEdge continuation handoff

Use the following prompt when transferring the project to Antigravity. It is deliberately strict: preserve the implemented security boundaries and work through the open issues instead of replacing the project with a mock.

```text
You are continuing the MindEdge MVP in this repository. Read `AGENTS.md` and the entire `.intro/` documentation set first, then read `docs/OPEN_ISSUES.md`. Treat `.intro` as the product/security source of truth and the open-issues document as the remaining backlog.

Current implemented state:
- React/Vite PWA in `apps/pwa`: liquid-glass UI, PWA manifest/service worker, email/password auth client, verification/recovery UI, QR/manual pairing, multi-device session-only state, encrypted report loading/caching, ordinary instruction sending, WebAuthn step-up before sensitive controls, best-effort wake request UI.
- TypeScript relay in `apps/relay`: opaque protocol-1.0 envelope validation, HTTP inbox transport, retention/replay checks, account/session/recovery, two-endpoint QR pairing, ECDH public-key exchange, endpoint token hashing, persistent JSON prototype state, token-delivery webhook/dev outbox, generic notifications/wake webhooks, Docker Compose starter.
- .NET 10 Windows connector in `apps/windows-connector`: project allow-list, Git/file/process evidence, report generation/redaction, DPAPI-protected endpoint state, ECDH P-256 + HKDF-SHA-256/AES-256-GCM compatibility with Web Crypto, local QR SVG generation, remote inbox polling, scoped/idempotent instruction processing, WebAuthn approval decision validation, generic allow-listed executable adapter, safe pause/resume/stop/force-stop fallback, partial resource guard, startup-task scripts.
- Shared protocol/types are in `packages/contracts`; shared browser crypto is in `packages/crypto`.
- Cross-runtime end-to-end test is `npm run test:e2e`. It exercises pairing, encrypted report, instruction, idempotency, and emergency force-stop using a test agent.

Non-negotiable security/product rules:
1. Relay never receives plaintext project reports, logs, instructions, or approval content. Do not add server-side decryption.
2. Never persist endpoint AES keys, endpoint bearer tokens, account session tokens, or plaintext reports in browser storage. Current PWA pairing material is intentionally in memory only.
3. Recovery must revoke every session and endpoint; re-pair is mandatory.
4. Reconnect/wake restores observation only. It must never resume agent execution without a fresh approval.
5. Start, resume, pause, and force-stop require a valid, expiring WebAuthn biometric/PIN approval decision; ordinary bounded instructions do not.
6. Every remote action needs a specific account/device/project/agent/task/adapter target, expiry, and idempotency key. Never broaden an adapter process or project scope.
7. Do not claim an agent is stopped/completed without observed process/evidence state. A wake signal sent is not proof that a device woke.
8. Respect the user’s UI constraints: use the installed frontend/GSAP/UI skills, preserve the approved red liquid-glass direction, reduced-motion support, accessible labels, and mobile-first control clarity.
9. Do not implement explicitly deferred product scope: native apps, multi-user collaboration, financial modules, remote desktop, marketplace, or unbounded autonomy.

Execution order:
1. Run and record: `npm test`, `npm run test:dotnet`, `npm run test:connector -- --no-restore`, `npm run test:e2e` (relay/e2e need localhost permission in constrained shells).
2. Turn every heading in `docs/OPEN_ISSUES.md` into a GitHub issue if not already created; link implementation PRs/tests to it.
3. Address P0 first: independent security review preparation, PostgreSQL/migrations, durable security/audit controls, and recovery-key design. Do not call the project production-ready before they are complete.
4. Then build P1 incrementally, with tests and documentation updates for each milestone.
5. Before any handoff, update `.intro/docs/IMPLEMENTATION_PLAN.md`, `README.md`, and relevant threat/validation docs to separate implemented evidence from planned work.

Technical cautions:
- The current relay persistent store is intentionally a JSON prototype. Replace it with PostgreSQL rather than trying to scale it.
- Pairing routes use mixed JSON casing in some older relay replies; normalize this under an explicit versioned compatibility test rather than making silent breaking changes.
- The connector QR is generated locally using `Net.Codecrete.QrCodeGenerator`; do not send QR payloads to third-party generators.
- Generic webhook notification/wake adapters are only infrastructure seams. Implement provider consent, redaction, retry, and operational controls before advertising WhatsApp/Telegram support.
- The generic CLI adapter is a safety harness, not a validated Codex/Claude/Gemini integration. Build real adapters only from evidence-backed stable interfaces.
- Avoid custom cryptography. Any crypto change needs vectors across TypeScript Web Crypto and .NET plus external review.

Work autonomously within these constraints. Make small cohesive changes, use `apply_patch` for edits, preserve unrelated work, test proportionally to risk, and finish each task with an evidence-backed summary plus remaining risks.
```
