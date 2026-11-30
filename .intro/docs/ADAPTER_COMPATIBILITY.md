# Adapter Compatibility Matrix

## Status

This is a preliminary evidence-based matrix from official documentation review. It records what is documented, not what has been implemented or fully tested. A capability marked `API` describes a model/provider API; it does not automatically mean that a coding agent exposes the same lifecycle to MindEdge.

## Summary matrix

| Integration | Category | Streaming/events | Tool or function calls | Non-interactive/background path | Direct task lifecycle for MindEdge | Initial adapter direction |
|---|---|---:|---:|---:|---:|---|
| OpenAI API / Responses | Provider API | Documented | Documented | Application-managed | Not equivalent to a coding-agent session | API adapter |
| Anthropic Messages API | Provider API | Documented | Documented | Application-managed | Not equivalent to Claude Code CLI | API adapter |
| Gemini API / Interactions | Provider API | Documented | Documented | Documented in current API guidance | Not equivalent to Gemini CLI sessions | API adapter |
| Ollama API | Local provider API | Documented | Documented | Local application-managed | Depends on local runner | Local API adapter |
| Codex CLI/Desktop | Coding agent | Agent/process evidence required | Agent-specific | CLI/local/cloud paths exist | External lifecycle contract requires validation | Process/CLI adapter first |
| Claude Code CLI | Coding agent | CLI/session evidence required | Agent-specific | CLI/SDK path requires validation | External lifecycle contract requires validation | Process/CLI adapter first |
| Gemini CLI | Coding agent | Hooks and structured output documented | Tool/hook lifecycle documented | Headless/non-interactive documented | Requires controlled Windows validation | CLI/hooks adapter |
| Other agents | Third-party | Unknown | Unknown | Unknown | Unknown | Capability discovery only |

## Provider API findings

### OpenAI

The Responses API documents typed semantic streaming events and tool/function calling. The API is a strong candidate for a provider adapter, but it is not by itself an adapter for a local Codex CLI session. Local Codex observation and control require separate validation of the CLI or desktop process boundary.

Sources: [Responses overview](https://developers.openai.com/api/reference/responses/overview), [streaming responses](https://developers.openai.com/api/docs/guides/streaming-responses), and [Codex usage guidance](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan).

### Anthropic

The Messages API documents SSE streaming, typed content-block events, and client-side tool use through `tool_use` and `tool_result` blocks. These capabilities support a provider adapter. They do not establish that Claude Code CLI exposes a stable external lifecycle API, so Claude Code requires a separate CLI/process validation track.

Sources: [streaming messages](https://docs.anthropic.com/en/api/messages-streaming) and [tool use with Claude](https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview).

### Gemini

The current Gemini Interactions API documents streaming steps and function-call events, including a follow-up flow for sending function results. This supports a provider adapter. Gemini CLI separately documents headless mode, structured JSON/stream-JSON output, session resume, hooks, approval modes, and sandboxing; these are useful adapter surfaces but must be tested on Windows.

Sources: [Gemini API documentation](https://ai.google.dev/gemini-api/docs), [streaming interactions](https://ai.google.dev/gemini-api/docs/streaming), [Gemini CLI documentation](https://github.com/google-gemini/gemini-cli/blob/main/docs/index.md), [CLI reference](https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/cli-reference.md), and [hooks reference](https://github.com/google-gemini/gemini-cli/blob/main/docs/hooks/reference.md).

### Ollama

Ollama documents newline-delimited JSON streaming and tool calling through its local API. This supports a local provider adapter. Agent-level start, pause, resume, and stop semantics remain the responsibility of the local runner and must not be inferred from model API support.

Sources: [Ollama streaming](https://docs.ollama.com/api/streaming) and [Ollama tool calling](https://docs.ollama.com/capabilities/tool-calling).

## Coding-agent findings

### Codex

Official guidance documents Codex CLI, desktop, IDE, web, cloud tasks, agent view, usage information, and local/remote distinctions. It also states that remote access to a task running on the user's own computer depends on that computer and its access settings. MindEdge should therefore treat Codex as a process/CLI integration until an officially supported external lifecycle interface is verified.

### Claude Code

Anthropic's API documentation establishes the provider API contract, but provider API support must not be treated as proof that the Claude Code CLI exposes stable status, instruction, pause, resume, or stop interfaces. The adapter must begin with process/session observation and a controlled test of supported CLI behavior.

### Gemini CLI

The official repository documents non-interactive execution, JSON and streaming JSON output, session resume, hooks for lifecycle/tool events, approval modes, and sandboxing. This makes Gemini CLI the clearest candidate for an event-aware CLI adapter, subject to Windows validation and version compatibility.

## Capability policy

The first compatibility release must not claim every adapter has every capability. Each adapter publishes a capability map:

| Capability | Required for all adapters? | Policy |
|---|---:|---|
| Status | Yes | Must be observable or marked unavailable |
| Evidence collection | Yes | At least process/task evidence |
| Logs/errors | Yes | Must be redacted before relay |
| Instructions | MVP target | Must be scoped and auditable |
| Remote start | MVP target | Only when runner supports bounded start |
| Graceful pause | No | Explicitly report unsupported |
| Safe stop | Preferred | Verify final state |
| Force stop | Fallback | Windows process stop, visibly degraded |
| Tests/builds | No | Report only when evidence exists |
| Stream events | No | Polling is acceptable fallback |

## Initial validation set

Before broad adapter work, validate one representative from each category:

1. OpenAI Responses API.
2. Anthropic Messages API.
3. Gemini Interactions API.
4. Ollama local API.
5. Codex CLI on Windows.
6. Claude Code CLI on Windows.
7. Gemini CLI on Windows.

For each candidate, record version, authentication mode, supported commands, event surface, log format, lifecycle behavior, stop behavior, resource behavior, and licensing/terms constraints.

## Current conclusion

MindEdge can reasonably design a provider-neutral adapter layer now. It cannot honestly promise identical lifecycle capabilities across all agents yet. The safest initial architecture is capability negotiation plus evidence-based observation, with provider APIs and CLI processes treated as separate adapter families.

