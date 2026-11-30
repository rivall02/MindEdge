# Proposed Ecosystem

## Status

The component names and boundaries in this document are **proposals**, not approved architecture.

## Proposed components

| Component | Proposed responsibility |
|---|---|
| MindEdge Core | Domain coordination, policies, configuration, and shared contracts |
| MindEdge Intelligence | Context, memory, retrieval, reasoning, evaluation, and model routing |
| MindEdge Agent | Bounded task execution and tool orchestration |
| MindEdge Relay | Secure connectivity between authorized clients and remote devices |
| MindEdge Web | Browser-based user interface |
| MindEdge Desktop | Desktop experience and local capabilities |
| MindEdge Mobile | Mobile access, approvals, capture, and notifications |
| MindEdge CLI | Scriptable and developer-oriented interface |
| MindEdge SDK | Extension and integration contracts |

## Ecosystem rules

- Interfaces should depend on stable capabilities, not provider-specific details.
- Remote execution must pass through identity, authorization, policy, and audit controls.
- Intelligence may recommend or plan, but execution remains subject to agent permissions.
- Memory storage and retrieval must expose provenance and user controls.
- Plugins must declare requested capabilities and operate within enforceable boundaries.
- Clients should degrade gracefully when remote services, AI providers, or devices are unavailable.

## Integration categories

- AI providers and local models
- Coding agents
- Devices and remote environments
- Files and knowledge sources
- Calendar and task services
- Financial data providers
- Communication and notification services
- Automation and developer tools

Each integration requires separate evaluation of API availability, authentication, licensing, data handling, rate limits, cost, and failure modes.

## Open ecosystem questions

- Which component is the trusted authority for identity and permissions?
- Which capabilities run locally, remotely, or in a hybrid model?
- How are plugins isolated and reviewed?
- What protocol connects clients, agents, and relays?
- Which data remains authoritative when synchronization conflicts occur?
- What is the minimum ecosystem needed for the first validated workflow?

