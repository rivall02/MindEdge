# Contributing to MindEdge

MindEdge is currently in foundation and validation. Contributions should focus on documentation quality, threat analysis, contract design, validation tooling, and narrowly approved milestones.

## Before contributing

1. Read `AGENTS.md` and `.intro/AGENTS.md`.
2. Read the relevant product and technical specifications.
3. Check the decision log before treating a recommendation as approved.
4. Discuss broad architecture, dependency, protocol, security, or scope changes before implementation.

## Change expectations

- Keep changes focused and reviewable.
- Add or update tests when behavior changes.
- Document security and privacy impact.
- Preserve backward compatibility or describe migration requirements.
- Never commit credentials, personal data, generated secrets, or private logs.
- Avoid unrelated formatting or refactoring.

## Commit guidance

Use clear, imperative summaries. Explain why a change exists, the evidence used, and any remaining limitations.

## Pull request checklist

- Scope matches an approved milestone.
- Relevant tests or validation evidence are included.
- Documentation is updated.
- Security/privacy impact is described.
- No secrets or sensitive data are present.
- New dependencies include license and maintenance review.
- Rollback or recovery is described for consequential changes.

## Architecture decisions

Consequential technical decisions require an ADR in `docs/adr/` and an update to `.intro/docs/DECISION_LOG.md` after approval.

