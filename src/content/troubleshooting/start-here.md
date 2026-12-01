---
title: Troubleshooting
description: Start at the failing boundary, collect one receipt, and take the smallest reversible action.
order: 1
updated: 2026-11-30
tags: troubleshooting, operations, runbooks
seeds: lab-operator
---

# Troubleshooting

The lab grows by addition. A new proxy, a new MCP surface, a new editor command: each one is
small alone and changes the failure path for everything behind it. This is the collection for
the moment one of those additions stops answering.

Each runbook starts with a read-only check, names the evidence that separates possible causes,
and ends with the same check repeated. A restart is an action, not a diagnosis.

## Choose the failing boundary

| Symptom | First check | Open |
| --- | --- | --- |
| The editor cannot start the dev agent | `lezz dev check` | [OpenCode and lezz dev](/troubleshooting/opencode) |
| OpenCode authentication, service or logs are involved | `opencode auth list`, then `opencode service status` | [OpenCode and lezz dev](/troubleshooting/opencode) |
| A code search returns nothing, or the index says it is complete but looks empty | `skillz-synapse doctor`, then the store count | [Synapse](/troubleshooting/synapse) |
| An alarm target is red | the target's last message in `/status` | [Find the alarm](/guides/find-the-alarm) |
| A dashboard light or tool looks wrong | `tools/list`, then `adhd.status` | [Ask the dashboard](/guides/ask-the-dashboard) |
| A rotation changed latency or availability | a before-and-after measurement | [Price a rotation](/guides/price-a-rotation) |

Start at the nearest process you own. If `lezz dev` cannot resolve OpenCode, the model provider
is not the first suspect. If an alarm cannot reach a peer, the peer's internals are not the first
suspect.

## The five-step loop

1. **Reproduce once.** Record the exact command, time, working directory and client. Do not loop
   a failing call: a retry can hide a restart and spend a rate limit.
2. **Read before writing.** Run the plan or status command. A check that only discovers state is
   cheaper than a restart and leaves evidence.
3. **Follow one identifier.** A log `run` and `role`, an alarm target id, or a dashboard tick will
   connect the symptom to one process. A screen full of red lights will not.
4. **Change one thing.** Restart the process named by the evidence, or change the one setting the
   runbook names. Two changes make the result unreadable.
5. **Repeat the first check.** The runbook is complete when the original command gives the expected
   answer, not when a different screen looks better.

## What a runbook records

An adopted runbook owes the next operator five things:

- the upstream source and adoption date, when the material came from elsewhere;
- the local delta — what changed for this lab, and why;
- a read-only first action;
- the destructive action, when one is justified, with its warning beside it;
- the evidence safe to share, with secrets and prompt content removed.

The adopted runbooks are:

- [OpenCode and lezz dev](/troubleshooting/opencode) — keeps OpenCode's service, API, log and
  reporting path, and puts the lab's wrapper checks before them.
- [Synapse](/troubleshooting/synapse) — consolidates the MCP recovery ladder, the front doctor and
  the read-only index-health probe, with the store checked beside the reported count.

## What this collection cannot promise

A green check proves the last observed state, not stability. A single probe can miss a crashloop;
a log line can be the only copy of a secret; a restart can clear the symptom while destroying the
evidence. The runbooks say which limit applies at the step where it matters.

If the lab changes and a runbook no longer matches, fix the page. A private note that dies with
one shell is how the next operator pays for the same diagnosis twice.

Generic guidance about the documentation seed itself stays in the parent
[le.gume site](https://james-gibson.github.io/le.gume/).
