# Memory System

## Objective

MindEdge memory should preserve useful context and experience without becoming an opaque record of the user's life. Memory is a controlled subsystem with provenance, purpose, retention, correction, and deletion.

## Proposed memory types

| Type | Purpose | Example |
|---|---|---|
| Short-Term | Current session and active task context | Current plan and temporary constraints |
| Long-Term | Durable user-approved knowledge | Stable preferences or recurring goals |
| Episodic | Significant events and outcomes | A deployment incident and its resolution |
| Semantic | Facts and relationships | Project technology and documented concepts |
| Procedural | Reusable successful procedures | Verified release checklist |
| Error | Failures, causes, and prevention | A command that failed due to a known configuration |
| Device | Authorized device facts and capabilities | Operating system and connection status |
| Project | Project-specific decisions and history | Architecture decision and coding convention |
| Preference | User choices and interaction preferences | Notification window or preferred workflow |

## Memory lifecycle

`Candidate → Classified → Validated → Stored → Retrieved → Re-evaluated → Updated/Archived/Deleted`

Every durable memory should carry, where applicable:

- Identifier and memory type
- Content or structured value
- Source and provenance
- Creation and last-validation time
- Scope: user, project, device, or integration
- Confidence and validation status
- Sensitivity classification
- Retention or expiry policy
- Access policy
- Supersession and correction history

## Storage rules

- Do not store all activity by default.
- Minimize collected and retained data.
- Separate facts from inferences and user preferences.
- Mark conflicts instead of silently selecting a convenient memory.
- Prefer source references over unnecessary duplication.
- Encrypt sensitive data in transit and at rest where applicable.
- Never place credentials or raw secrets into general memory.

## Retrieval rules

Retrieval should consider relevance, scope, recency, validity, source trust, user permissions, and sensitivity. Retrieved content must be treated as untrusted context and protected against prompt injection.

## User controls

Users should be able to inspect why a memory exists, where it came from, how it is used, and which scopes can access it. Controls should include correction, deletion, export, retention configuration, and the ability to disable categories of memory.

## Open decisions

Storage engine, schema, embedding strategy, graph usage, synchronization model, retention defaults, local/cloud split, and conflict resolution remain **TBD**.

