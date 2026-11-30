# Product Specification

## Product objective

MindEdge provides a user-controlled intelligence and coordination layer across work, devices, knowledge, productivity, personal life, finances, and automation. This document defines the long-term product model; it is not an approved MVP specification.

## Primary actor

The primary actor is the individual user who owns or is authorized to access connected data and systems. Future multi-user, household, team, organization, and delegated-access models are **TBD**.

## Product areas

1. **Workspace:** Projects, files, terminal, development workflows, devices, monitoring, previews, deployment, and remote access.
2. **Personal:** Goals, habits, routines, journals, development, and contextual guidance.
3. **Knowledge:** Notes, documents, retrieval, learning, knowledge relationships, and source-aware answers.
4. **Productivity:** Tasks, calendar, scheduling, reminders, priorities, rescheduling, and analysis.
5. **Finance:** Income, expenses, budgets, assets, goals, and analysis.
6. **Automation:** Agents, workflows, schedules, events, integrations, and plugins.

## Shared intelligence capabilities

- Context assembly from authorized sources.
- Transparent and correctable memory.
- Provider-agnostic model access.
- Planning and tool orchestration.
- Policy and permission checks.
- Outcome evaluation and feedback.
- Audit trails for sensitive actions.

## Operating modes

### Reactive

The system acts only after a direct user instruction. This should be the safest default for new capabilities and sensitive areas.

### Proactive

The system offers recommendations, warnings, or reminders using authorized context. Suggestions do not become actions unless policy or user approval permits them.

### Autonomous

The system performs bounded actions under explicit permissions, policies, limits, and approval rules. Autonomous operation must support monitoring, suspension, audit, and recovery.

## Functional requirements

- Users can connect and disconnect supported services and devices.
- Users can inspect and manage permissions by integration and capability.
- Users can inspect, correct, export, and delete memories where applicable.
- Users can distinguish recommendations from executed actions.
- Sensitive actions require appropriate approval and authentication.
- The system records meaningful action provenance and outcomes.
- Core modules interact through defined contracts rather than hidden coupling.
- Provider failures do not corrupt user data or silently change behavior.

## Non-functional requirements

- Security and privacy by design.
- Cross-platform where feasible.
- Accessible, understandable interaction design.
- Maintainable modular architecture.
- Observable behavior and actionable errors.
- Resilient synchronization and recovery.
- Internationalization readiness for a global audience.
- Performance targets and supported platforms: **TBD**.

## Out of scope until approved

- Unrestricted autonomous computer control.
- Automated financial transactions.
- Silent data collection or training on private user data.
- Self-modifying production code without review and recovery controls.
- Medical, legal, or financial authority beyond clearly bounded informational support.

## MVP status

The following MVP direction has been approved for architecture and technical validation. It does not authorize production implementation until the validation gates in `ARCHITECTURE_VALIDATION_PLAN.md` are satisfied.

### Initial user and problem

- **Initial user:** A student/developer who works on several software projects from Windows devices and may need to leave the laptop unexpectedly.
- **Primary problem:** The user loses visibility into and control over projects and AI coding agents running on a remote Windows device.
- **Secondary problem:** Personal finance management is part of the long-term vision, but it is not the first MVP problem.

### MVP experience

The user opens a PWA from a mobile device and can select a registered Windows device and project to:

1. See current project status and progress.
2. Read concise but meaningful reports, logs, errors, and test results.
3. Send a new instruction to the agent.
4. Trigger an emergency stop.

Normal instructions should follow the direct, fast interaction intended by the initial use case; a lengthy confirmation form is not required for every ordinary instruction. Biometric/PIN confirmation is reserved for initial start, reconnect/resume, and high-risk actions according to the approval policy.

Reports combine live status, on-demand reports, milestone updates, and adaptive periodic reports. Stable work should not generate repetitive notifications. Important failures, blocked work, and meaningful changes may trigger immediate reporting. WhatsApp and Telegram are optional, user-enabled notification channels; the PWA remains the primary experience.

External messaging channels may send only short alerts that direct the user to the PWA. Full reports and sensitive project details remain available through the end-to-end encrypted PWA experience.

### Supported devices and connection

- Multiple Windows laptops/desktops may be registered under one account.
- Android, iPhone, and iPad are mobile control clients through the PWA in the MVP.
- Native mobile applications are a later expansion, not an MVP requirement.
- The connection model is hybrid: execution remains on Windows; a relay enables secure remote communication.
- The relay may retain status, logs, and reports for up to 7 days.
- Summary data is the default. Full logs may be enabled per selected project.
- Source code, credentials, tokens, and secrets are not relay data and must be redacted or excluded.

### Reconnection and approval

MindEdge may attempt automatic reconnect and supported wake behavior. After reconnect or wake, it may read and report status, but the agent must not resume work until the user explicitly approves it. Initial agent starts, reconnect/resume, and high-risk actions require biometric or PIN confirmation.

### MVP decision boundary

The remaining implementation gates include final acceptance test cases, measured performance targets, verified initial adapter set, relay deployment details, and technical implementation choices. These are documented as validation work rather than unresolved product intent.

### MVP success definition

The MVP is successful when a user who is away from the laptop can open the PWA quickly, identify the accurate state of a selected project, understand important problems, send an instruction, and stop the agent when necessary.

### MVP ownership model

The MVP is designed for one personal account owner connecting their own devices and projects. Team workspaces, multi-user access, delegated permissions, shared projects, and collaboration are deferred until a later phase.

### Account recovery

Account recovery uses a time-limited email recovery flow. A successful recovery revokes all active sessions and device connections; devices must be paired again before they can execute or report under the recovered account.

Email verification is required before a user can pair a Windows device, connect a project, or use remote control.

### Project and agent discovery

- Git repositories are the priority project type.
- Ordinary Windows folders may also be added manually.
- MindEdge may detect agent processes and working folders automatically.
- The user must be able to confirm or correct the detected agent–project relationship.
- Automatic detection is not permission to expose the entire computer.
- Scanning is limited to user-registered project folders and explicitly enabled coding locations such as selected folders under Documents or Desktop.
- Whole-drive automatic scanning is not allowed.
- The Windows connector starts automatically in the background when Windows starts, while remaining disableable by the user.

The PWA may start a new agent in the background on an available, connected Windows device. The previously used agent for a project may be selected as the default, but the user can change it. Initial remote start requires biometric or PIN confirmation.

Background execution uses safe default resource limits and supports per-project profiles. Limits include maximum duration, CPU/RAM use, network data, temperature, and battery level. Users may adjust profiles for individual projects.

