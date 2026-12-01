---
title: The lab, offline
description: One file with no script and no network — the map to keep when the lab is not answering.
order: 14
updated: 2026-11-30
tags: guides, offline, lab, operations
seeds: lab-operator
---

# The lab, offline

A shell prompt, four lab surfaces, and the checks that tell them apart. This page is also the
source of `deck.html`: one file, no script, no network.

---

## What runs

- **Alarm:** watches targets and reports the last observed state.
- **Dashboard:** answers status, lights, peers and cost.
- **Proxy:** routes calls without becoming a second agent.
- **Tick:** gives the parts a shared clock.

A green observation is not a stability guarantee. One probe can miss a crashloop.

---

## Ask three questions

1. **What is running?** Read the alarm's `/status` or the dashboard's `adhd.status`.
2. **What is it doing?** Follow the target id, light source, log `run` or monotonic tick.
3. **What does it cost?** Count calls, rotations and rate-limit budget before starting a loop.

Start at the nearest process you own. A wrapper that cannot launch its child is not a model
provider failure.

---

## Find the alarm

```sh
ocd-smoke-alarm ops self-check --config=my-alarm.yaml
ocd-smoke-alarm ops reload --config=my-alarm.yaml
curl -s http://127.0.0.1:PORT/status | jq '.targets'
```

`healthy` means the last check passed. `regression` means it was healthy and now fails. `outage`
means it failed the configured threshold in a row.

---

## Ask the dashboard

```sh
curl -s http://127.0.0.1:PORT/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Then call `adhd.status`, `adhd.lights.list` and `adhd.isotope.status`. A tool list is also an
exposure statement: a credentialed tool behind the endpoint is part of the boundary.

---

## Troubleshoot the wrapper first

```sh
lezz dev check
lezz dev print-config
opencode auth list
```

`lezz dev` is stdio ACP in front of `opencode acp`. It adds no listener. Check the workspace,
OpenCode binary and MCP mounts before touching the shared service.

Only when the shared service is involved:

```sh
opencode service status
opencode api get /api/info
```

The API command may start the background service. Read the log at
`~/.local/share/opencode/log/opencode.log`, and follow one `run` and `role`.

---

## Keep the evidence safe

- Reproduce once; do not loop a failing call.
- Change one thing, then repeat the first check.
- Do not delete OpenCode's service files or database while troubleshooting.
- Remove prompts, file contents, authorization headers and credentials before sharing logs.
- A heap snapshot can contain the session. Do not share it publicly.

---

## Check the code index

```sh
skillz-synapse doctor
synapse_indexer_control  action: status  repo_id: <verbatim>
```

An empty search is evidence about the index before it is evidence about the code. Use `regex` or
`symbol` while embeddings are partial. If the store count disagrees with the reported count, do
not restart Synapse mid-pass.

---

## Keep the map

The live collection is at
https://james-gibson.github.io/le.gume-shell/troubleshooting/start-here/. The adopted runbooks are
https://james-gibson.github.io/le.gume-shell/troubleshooting/opencode/ and
https://james-gibson.github.io/le.gume-shell/troubleshooting/synapse/.

Generic documentation about the seed itself stays at https://james-gibson.github.io/le.gume/.
