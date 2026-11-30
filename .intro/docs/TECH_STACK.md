# Technology Stack Evaluation

## Status

The technology stack is **TBD**. No framework, language, database, AI provider, cloud, or deployment platform is approved by this document.

## Decision sequence

Technology selection should occur only after:

1. The initial user and problem are selected.
2. The MVP workflow and supported platforms are defined.
3. Security and privacy requirements are prioritized.
4. The architecture and deployment model are narrowed.
5. Evaluation criteria and constraints are agreed upon.

## Evaluation criteria

### Product fit

- Supported platforms and required native capabilities
- Offline, local-first, and synchronization needs
- Accessibility and internationalization
- Developer and contributor experience

### Security and privacy

- Secure defaults and patch history
- Sandboxing and process isolation capabilities
- Credential and key management
- Authentication and authorization ecosystem
- Data ownership and self-hosting options

### Architecture and operations

- Modularity and testability
- Performance and resource use
- Distribution and updates
- Observability and debugging
- Backup, recovery, and migration
- Hosting and operational burden

### Open-source sustainability

- License compatibility
- Community health and maintenance
- Avoidance of vendor lock-in
- Availability of contributors and documentation
- Long-term migration cost

### AI and integration support

- Provider-neutral interfaces
- Streaming and tool-calling support
- Local model compatibility
- Structured output and evaluation tooling
- Reliable SDK/API maturity

## Categories to evaluate

- Primary languages and runtimes
- Web, desktop, mobile, and CLI frameworks
- API and real-time communication
- Local and hosted persistence
- Search, vector retrieval, and knowledge relationships
- Identity and device authentication
- Agent execution and sandboxing
- Workflow and scheduling
- AI provider adapters and local inference
- Testing, evaluation, observability, and security tooling
- Packaging, distribution, hosting, and updates

## Required outputs before approval

Each major choice should include candidate options, selection criteria, trade-offs, security implications, licensing, operational cost, proof-of-concept evidence when needed, migration risk, and founder approval.

## Explicit non-decisions

Mentioning OpenAI, Anthropic, Gemini, Ollama, Codex, Claude Code, Gemini CLI, or any framework does not approve it as a dependency. All support claims require verification against current APIs, SDKs, licenses, and product requirements.

## Current recommendation

Do not finalize the stack by preference or popularity. Select it after the validation plan produces evidence for the Windows connector, adapter contract, end-to-end encryption lifecycle, relay topology, and PWA approval flows. The selected stack must minimize irreversible decisions and preserve the ability to support managed and self-hosted relay deployments.

The first implementation should prefer a cohesive modular control plane and a separately permissioned Windows connector. Splitting the control plane into independently deployed services is not recommended unless validation demonstrates a clear need.

The concrete recommended direction and its alternatives are recorded in `TECH_STACK_RECOMMENDATION.md`. It remains evidence-gated by `VALIDATION_TEST_PLAN.md`.

