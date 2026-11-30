# ADR 0002: JSON Schema as the canonical protocol contract

- **Status:** Accepted for technical validation
- **Date:** 2026-11-30

## Context

MindEdge must exchange the same identity, event, evidence, instruction, approval, report, and encrypted-envelope shapes across TypeScript clients/services and a future C# Windows connector. Ambiguous targets and plaintext relay payloads are security failures.

## Decision

Use versioned JSON Schema Draft 2020-12 as the language-neutral source of truth. Protocol `1.0` messages carry an explicit `contract_kind` and `protocol_version`. Fixtures are divided into values every implementation must accept and unsafe values every implementation must reject.

TypeScript interfaces improve editor and compiler feedback but do not replace runtime schema validation. The future C# connector must consume the same schema and fixture corpus.

## Consequences

- PWA, relay, connector, and adapters share one wire contract.
- Unknown fields are rejected in protocol `1.0` to avoid silent interpretation drift.
- Schema changes require fixture updates and compatibility review.
- Node and .NET 10 compatibility gates validate the same fixture corpus; Milestone 1 can close for protocol `1.0`.
