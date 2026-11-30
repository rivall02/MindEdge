# MindEdge Windows Connector

Early read-only connector validation for .NET 10 on Windows.

The current implementation covers the V-01 permission-boundary baseline and local state foundation:

- explicit in-memory project allow-list;
- canonical absolute paths;
- rejection of drive roots and network paths;
- rejection of traversal outside an approved project;
- rejection of unapproved capabilities and unknown projects;
- reparse-point checks before observation.
- persistent non-secret device identity;
- versioned project registry persisted through atomic JSON writes;
- fail-closed handling for malformed or unsupported local state.
- scoped Git metadata snapshots with branch, commit, and staged/unstaged counts;
- shell-free Git invocation with timeout and bounded output checks.
- bounded file metadata observation that excludes common dependency/build directories;
- process observation only after explicit user-confirmed PID binding;
- protocol `1.0` local report generation validated against the canonical schema.
- bounded local secret redaction for common tokens, credentials, bearer headers, private keys, and connection strings.

It does not yet run as a Windows service, protect cryptographic identity keys, inspect process evidence, connect to a relay, or execute remote instructions.

Commands:

- `identity`
- `register-project <id> <absolute-path>`
- `list-projects`
- `observe-git <id>`
- `report <id>`
- `validate-project <absolute-path>`

Set `MINDEDGE_STATE_DIR` to override the default `%LocalAppData%\MindEdge\Connector` state directory.

Run `npm run test:connector` from the repository root.
