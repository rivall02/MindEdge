# @mindedge/contracts

Canonical, language-neutral contracts for MindEdge protocol version `1.0`.

## Rules

- `schema/protocol.schema.json` is the source of truth.
- Every message carries `contract_kind` and `protocol_version`.
- Commands identify account, device, project, agent, task, and adapter explicitly.
- Relay envelopes contain ciphertext and routing metadata only.
- Fixtures under `fixtures/valid` must pass in every supported language.
- Fixtures under `fixtures/invalid` must fail in every supported language.

## Validation gate

Run `npm test` in this package for TypeScript/Node validation. Run `npm run test:dotnet` from the repository root for the .NET 10 compatibility gate against the same fixture corpus. The C# gate exits non-zero if any valid fixture is rejected or any unsafe fixture is accepted.
