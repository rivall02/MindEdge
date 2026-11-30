# Decision Log

## Purpose

This log separates established founder direction, proposals, assumptions, and open decisions. Add a dated decision record whenever the founder approves or changes a consequential product or architecture choice.

## Status vocabulary

- **Founder decision:** Established directly by the founder.
- **Approved:** Proposal explicitly accepted by the founder.
- **Proposed:** Recommended but not accepted.
- **Assumption:** Temporary premise requiring validation.
- **TBD:** Decision not yet made.
- **Superseded:** Replaced by a later decision.

## Established decisions

| ID | Decision | Status | Source |
|---|---|---|---|
| FD-001 | The project name is MindEdge. | Founder decision | Project initialization prompt |
| FD-002 | MindEdge is an open-source project intended for a global market. | Founder decision | Project initialization prompt |
| FD-003 | MindEdge is positioned as a Self-Evolving Personal Intelligence Platform, alternatively an AI-Powered Personal Operating System. | Founder decision | Project initialization prompt |
| FD-004 | The tagline is “Your mind. Your world. Connected.” | Founder decision | Project initialization prompt |
| FD-005 | CMMC—Connect, Merge, Manage, Control—is the core product philosophy. | Founder decision | Project initialization prompt |
| FD-006 | Continuous, evidence-based self-improvement is a fundamental capability. | Founder decision | Project initialization prompt |
| FD-007 | MindEdge covers both digital work and personal-life management. | Founder decision | Project initialization prompt |
| FD-008 | Users retain control of data, permissions, memory, devices, and sensitive actions. | Founder decision | Project initialization prompt |
| FD-009 | MindEdge must avoid permanent dependence on a single AI model or provider. | Founder decision | Project initialization prompt |
| FD-010 | The project is currently in Phase 0 and implementation requires founder approval. | Founder decision | Project initialization prompt |
| FD-011 | Foundational documentation is stored under `.intro` for the current stage. | Founder decision | Founder instruction, 2026-11-30 |
| FD-012 | The initial user is a student/developer managing multiple software projects on Windows who needs remote project awareness and control when away from the laptop. | Founder decision | MVP discovery, 2026-11-30 |
| FD-013 | The MVP focuses on project status/progress, logs/errors/test results, sending agent instructions, and Emergency Stop. | Founder decision | MVP discovery, 2026-11-30 |
| FD-014 | The primary MVP client is a PWA for Android, iPhone, and iPad; native mobile apps are later. | Founder decision | MVP discovery, 2026-11-30 |
| FD-015 | The MVP supports multiple Windows laptops/desktops and lets the user select a device and project. | Founder decision | MVP discovery, 2026-11-30 |
| FD-016 | The MVP uses a hybrid connection model with a relay between mobile clients and Windows devices. | Founder decision | MVP discovery, 2026-11-30 |
| FD-017 | Relay status, logs, and reports have a 7-day retention period; summaries are default and full logs are opt-in per project. | Founder decision | MVP discovery, 2026-11-30 |
| FD-018 | Automatic reconnect/wake may restore status but must wait for explicit approval before resuming an agent. | Founder decision | MVP discovery, 2026-11-30 |
| FD-019 | Initial agent start, reconnect/resume, and high-risk actions require biometric or PIN confirmation. | Founder decision | MVP discovery, 2026-11-30 |
| FD-020 | Device pairing uses an authenticated account plus QR verification. | Founder decision | MVP discovery, 2026-11-30 |
| FD-021 | WhatsApp and Telegram are optional, user-enabled reporting channels; the PWA remains primary. | Founder decision | MVP discovery, 2026-11-30 |
| FD-022 | Git repositories are prioritized, while manually added ordinary folders are also supported. | Founder decision | MVP discovery, 2026-11-30 |
| FD-023 | Agent–project relationships may be detected automatically but require user confirmation or correction when unclear. | Founder decision | MVP discovery, 2026-11-30 |
| FD-024 | Windows scanning is limited to registered projects and explicitly enabled coding folders; whole-drive scanning is not allowed. | Founder decision | MVP discovery, 2026-11-30 |
| FD-025 | MVP success means the user can quickly identify accurate project status remotely, understand important problems, send an instruction, and stop the agent when needed. | Founder decision | MVP discovery, 2026-11-30 |
| FD-026 | The MVP supports one personal account owner and their own devices/projects; multi-user collaboration is deferred. | Founder decision | MVP discovery, 2026-11-30 |
| FD-027 | Account recovery uses email and revokes all existing sessions and device connections, requiring re-pairing. | Founder decision | MVP discovery, 2026-11-30 |
| FD-028 | Normal login uses email and password, and email verification is required before pairing, project connection, or remote control. | Founder decision | MVP discovery, 2026-11-30 |
| FD-029 | MindEdge should support both a managed relay and a self-hosted relay. | Founder decision | MVP discovery, 2026-11-30 |
| FD-030 | Relay data uses end-to-end encryption; the user holds the recovery key, and encrypted history is unrecoverable if all trusted devices and the recovery key are lost. | Founder decision | MVP discovery, 2026-11-30 |
| FD-031 | WhatsApp and Telegram receive only short alerts; full reports and sensitive details remain in the PWA. | Founder decision | MVP discovery, 2026-11-30 |
| FD-032 | Reports are generated locally by the Windows connector and encrypted before relay storage or forwarding. | Founder decision | MVP discovery, 2026-11-30 |
| FD-033 | The Windows connector starts automatically in the background with minimum permissions and an approved project/folder scope. | Founder decision | MVP discovery, 2026-11-30 |
| FD-034 | The PWA may start a new agent in the background on a connected Windows device; the last-used agent may be the default, and initial start requires biometric/PIN approval. | Founder decision | MVP discovery, 2026-11-30 |
| FD-035 | Background execution uses safe defaults and configurable per-project profiles for duration, CPU/RAM, network, temperature, and battery limits. | Founder decision | MVP discovery, 2026-11-30 |
| FD-036 | When an execution limit is reached, the default is graceful pause, report, and wait for approval; critical hardware safety may require a protective stop. | Founder decision | MVP discovery, 2026-11-30 |
| FD-037 | The founder approved the MVP direction and proceeding to architecture and technical validation before implementation. | Founder decision | Founder approval, 2026-11-30 |
| FD-038 | MindEdge adopts the Apache License 2.0 for the repository foundation. | Founder-approved recommendation | Milestone 0, 2026-11-30 |
| FD-039 | The local repository uses `main` as its initial branch and founder-led governance during foundation and validation. | Founder-approved direction | Milestone 0, 2026-11-30 |

## Current proposals

| ID | Proposal | Status | Notes |
|---|---|---|---|
| PR-001 | Use the name Adaptive Intelligence Engine (AIE). | Proposed | Working name only |
| PR-002 | Organize the ecosystem as Core, Intelligence, Agent, Relay, Web, Desktop, Mobile, CLI, and SDK. | Proposed | Boundaries require MVP and architecture analysis |
| PR-003 | Prefer a modular monolith for the first implementation unless evidence justifies distributed services. | Proposed | Architecture guidance, not approval |
| PR-004 | Begin new or sensitive capabilities in reactive mode and expand autonomy progressively. | Proposed | Requires formal policy design |
| PR-005 | Use adaptive reporting: live/on-demand status, milestone reports, immediate important alerts, and quiet periods when stable. | Proposed | Exact report rules and thresholds remain to be specified |
| PR-006 | Use Apache-2.0 as the likely project license. | Recommended | Requires final founder/legal review |
| PR-007 | Use a modular monolith control plane plus a separately permissioned Windows connector for the first implementation. | Recommended | Avoid premature distributed-service complexity |
| PR-008 | Use three consecutive stable post-incident heartbeats before entering quiet mode, with backoff. | Recommended | Must be validated against notification fatigue |
| PR-009 | Validate the Windows connector, adapter contract, encryption lifecycle, relay, and PWA approval flows before broad implementation. | Recommended | Highest-risk-first validation |
| PR-010 | Use a provider-neutral capability contract and evidence-based report model for all adapters. | Recommended | Prevents provider-specific assumptions from leaking into the product model |
| PR-011 | Treat provider APIs and coding-agent CLIs as separate adapter families, using capability negotiation rather than assuming identical lifecycle support. | Recommended | Supported by the preliminary official-documentation review |
| PR-012 | Use C#/.NET for the Windows Connector and TypeScript for the PWA and modular relay/control plane, gated by a thin vertical validation. | Recommended | Best fit for Windows integration, shared web contracts, and self-hosting |
| PR-013 | Use PostgreSQL for metadata and short-retention ciphertext initially; avoid brokers, microservices, graph/vector databases, and orchestration platforms until measured need. | Recommended | Minimize early operational complexity |
| PR-014 | Use versioned JSON Schema as the initial cross-language contract format. | Recommended | Human-readable, language-neutral, and testable |

## Open decisions

| ID | Decision needed | Why it matters | Status |
|---|---|---|---|
| OD-001 | Initial target user and primary problem | Determines MVP and validation approach | Decided for discovery; requires validation |
| OD-002 | MVP workflow, scope, exclusions, and metrics | Prevents building all modules at once | Scope direction decided; acceptance criteria and metrics TBD |
| OD-003 | License and governance model | Required for a credible open-source release | Apache-2.0 adopted; founder-led early governance defined |
| OD-004 | Primary client and supported platforms | Drives architecture and stack | PWA + Windows direction decided; native clients later |
| OD-005 | Local, self-hosted, managed, or hybrid deployment | Defines trust and operations | Hybrid direction decided; packaging and operations under validation |
| OD-006 | Identity, device trust, and permission model | Foundation for remote and autonomous actions | Account, QR pairing, email verification, biometric/PIN, and recovery rules defined; implementation under validation |
| OD-007 | Data ownership, synchronization, and retention design | Controls privacy and reliability | E2E encryption and 7-day relay retention defined; key lifecycle and sync protocol under validation |
| OD-008 | Memory storage, retrieval, and validation design | Core to adaptive intelligence | TBD |
| OD-009 | Agent sandbox and plugin capability model | Core security boundary | TBD |
| OD-010 | Technology stack | Must follow approved product and architecture requirements | TBD |
| OD-011 | Visual identity and detailed brand system | Needed before public presentation | TBD |
| OD-012 | Sustainable funding and operating model | Affects hosting, support, and governance | TBD |

## Decision record template

### DR-XXX — Decision title

- **Date:** YYYY-MM-DD
- **Status:** Proposed / Approved / Superseded
- **Owner:** Founder or named decision owner
- **Context:** What problem or constraint requires a decision?
- **Options considered:** What credible alternatives were evaluated?
- **Decision:** What was selected?
- **Rationale:** Why was it selected?
- **Consequences:** Benefits, costs, risks, and follow-up work.
- **Related documents:** Links to affected documentation.

### DR-001 — MVP direction and validation approval

- **Date:** 2026-11-30
- **Status:** Approved
- **Owner:** Founder
- **Context:** MindEdge requires a focused, safe first product direction before implementation.
- **Options considered:** Begin coding immediately; continue broad concept expansion; validate the approved MVP and highest-risk architecture first.
- **Decision:** Approve the current MVP direction and proceed with architecture and technical validation before implementation.
- **Rationale:** The MVP depends on high-risk capabilities including Windows background control, multi-agent adapters, end-to-end encryption, relay connectivity, and recovery behavior.
- **Consequences:** No production implementation or dependency installation begins until validation gates are satisfied. Technical recommendations may still be revised based on evidence.
- **Related documents:** `MVP_BRIEF.md`, `TECHNICAL_FEASIBILITY.md`, `ARCHITECTURE_VALIDATION_PLAN.md`.

