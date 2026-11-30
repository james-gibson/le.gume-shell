---
title: OpenCode and lezz dev
description: Check the wrapper before the agent — resolve the workspace, binary and MCP mounts, then inspect OpenCode's service and logs.
order: 10
updated: 2026-11-30
tags: troubleshooting, opencode, lezz, acp, mcp, adopted
seeds: lab-operator, agent-operations
---

# OpenCode and lezz dev

`lezz dev` is a stdio ACP proxy in front of `opencode acp`. It chooses the workspace, resolves the
OpenCode binary and mounts the lab's MCP surfaces. OpenCode still owns the model, tools, plugins,
credentials and session store.

Start here when an editor agent will not start, opens the wrong workspace, cannot authenticate,
or loses an MCP surface. The wrapper can fail before OpenCode starts, so its plan is the first
piece of evidence.

## 1. Prove the launch plan

```sh
lezz dev check
lezz dev print-config
opencode --version
```

`check` should name the workspace, the OpenCode path and version, the session root, each mounted
MCP server, and the transport. `print-config` prints the ACP session's MCP list and redacts an
`Authorization` value.

Read the result by boundary:

| Observation | Meaning | Next action |
| --- | --- | --- |
| `opencode` is missing | the proxy cannot launch its child | install OpenCode, or pass `--opencode /path/to/opencode` |
| `workspace` is wrong | the session will read the wrong `AGENTS.md` and skills | pass `--root`, set `LEZZ_DEV_WORKSPACE`, or use `--keep-cwd` deliberately |
| `session cwd` is wrong | the client root and workspace root differ | use `--include-cwd` when both are required |
| an MCP name is absent | discovery did not mount that surface | check the registry or explicit `--adhd` / `--skillz` URL |
| the registry is absent | discovery had no alarm to ask | this is a note, not a failed agent; the fixed loopback probes still run |
| `transport` says stdio ACP | the proxy has no listener | expected; do not open a port to fix it |

A missing optional MCP surface does not prevent the editor from getting an agent. A missing
OpenCode binary does.

## 2. Check authentication without printing a credential

```sh
opencode auth list
```

If the provider is absent, run the login flow through the same path the editor uses:

```sh
lezz dev --login
```

This runs `opencode acp --login` with the resolved workspace and environment, then exits. A
missing credential normally surfaces as ACP `auth_required`; `lezz dev` does not hold or forward a
provider token.

## 3. Decide whether the shared service is involved

`opencode acp` starts a private server for its own use. It is not the shared background service,
and `lezz dev` adds no network port. Check the shared service when the symptom names it, or when
an OpenCode client other than the ACP session is affected:

```sh
opencode service status
opencode api get /api/info
```

`status` is read-only. `api` uses local service discovery and authentication, and **may start the
background service** when no compatible healthy service is available. Run it only when starting
that service is acceptable.

If the shared service is stuck or unhealthy, restart that service:

```sh
opencode service restart
```

Do not restart the lab's alarm, dashboard or MCP servers to fix an OpenCode service problem. They
are separate processes with separate evidence.

CORS is also a separate path. It matters to a browser client connecting to a server on another
origin; it does not change the listening address, bypass authentication, or repair a stdio ACP
launch. Leave it alone unless the failing client is a browser and the error names CORS.

## 4. Read the log while reproducing once

Installed builds write to:

```text
~/.local/share/opencode/log/opencode.log
```

Follow the log, reproduce the failure one time, then stop the follower:

```sh
tail -f ~/.local/share/opencode/log/opencode.log
```

Each line includes a process `run` id and a `role`. Session, provider, plugin, permission and tool
activity is under `role=server`:

```sh
grep 'role=server' ~/.local/share/opencode/log/opencode.log
grep 'run=<id>' ~/.local/share/opencode/log/opencode.log
```

`lezz dev --verbose` passes `--print-logs` to OpenCode and writes to stderr. The output includes
request metadata; treat it as session material, not as a harmless diagnostic.

## 5. Capture deeper diagnostics only when needed

For a memory problem in an already-running shared server:

```sh
opencode debug heap-dump --directory ./snapshots
```

The command prints the snapshot path when it finishes. It does not start, replace or restart the
server. The server pauses while writing, memory can rise briefly, and the snapshot can contain
prompts, file contents and credentials. Do not share it publicly.

On macOS and Linux, a running process can write a profile when signalled. Get its pid from
`opencode api get /api/info`, then use one signal:

```sh
kill -SIGPROF <pid>   # ten-second CPU profile
kill -SIGUSR1 <pid>   # heap snapshot
```

Wait for `CPU profile written` or `heap snapshot written` in the log before opening the file. The
log entry carries the full path. Windows uses `opencode debug heap-dump` for heap snapshots
instead.

Telemetry export and CORS configuration remain on the upstream page. They are useful for a shared
service or a browser client, but neither is the default path for `lezz dev`.

## 6. Keep persistent state intact

The shared server registers itself at:

```text
~/.local/state/opencode/service.json
```

Its private service configuration is separate:

```text
~/.config/opencode/service.json
```

The database normally lives at:

```text
~/.local/share/opencode/opencode.db
```

Do not delete or edit these files while troubleshooting. Use the service commands to manage the
daemon, and make a backup before inspecting persistent data with an external tool. Setting or
unsetting service configuration stops the background service; its next start picks up the change.

## 7. Report one reproducible failure

Include:

- `opencode --version`;
- `lezz dev check`;
- `opencode service status`, when the shared service is involved;
- the smallest sequence that reproduces the failure;
- whether it affects the ACP proxy, the shared service, one client, or one project;
- relevant log lines with their `run` and `role` fields.

Remove API keys, authorization headers, prompts, file contents and other sensitive data before
sharing logs. A heap snapshot needs the same treatment and usually should not be shared at all.

## Adoption record

- **Source:** [OpenCode troubleshooting](https://opencode.ai/docs/troubleshooting/), © 2025
  opencode, [MIT](https://github.com/anomalyco/opencode/blob/dev/LICENSE).
- **Adopted:** 2026-11-30.
- **Local delta:** `lezz dev check`, `print-config` and `--login` come first; the stdio ACP private
  server is distinguished from OpenCode's shared background service; CORS and telemetry stay
  upstream because they are not the default proxy path.

The upstream page remains the reference for changes after this adoption. Update this runbook
deliberately when the wrapper or OpenCode changes the evidence path.
