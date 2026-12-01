---
title: Synapse
description: Diagnose the code index before trusting an empty result — check the face, the front, the repo state, then the store.
order: 20
updated: 2026-12-01
tags: troubleshooting, synapse, mcp, index, adopted
seeds: lab-operator
---

# Synapse

Synapse is a code-knowledge graph in front of a repository. Its failure mode is not usually a
crash; it is an index that reports **complete** while the store searches actually read is empty,
truncated or only partly embedded. An empty result is therefore evidence about the index before it
is evidence about the code.

Work in this order: which tool face you have, the front's state, the repository's state, then the
store.

## 1. Read the face you actually have

| Face | What it looks like | What it means |
| --- | --- | --- |
| Surface | dotted intents such as `kb.search.regex` or `kb.index.status` | a configured surface is on; fixed arguments are already applied |
| Upstream | flat tools such as `synapse_search_codebase` or `synapse_indexer_control` | no surface is on; call the upstream tool directly |
| Absent | neither | the server is not attached to this session |

If neither is attached, say so once and use file tools. A missing tool is a fact about the
session, not a reason to invent a search. The next session may attach with the tools; this one
will not.

Read the state before spending calls. A status call is cheap; a semantic search against a partial
index is a wasted call that also looks like a wrong answer.

## 2. Check the front

The mirror is the session front. It terminates the MCP session, queues reads while the upstream is
down, refuses mutations immediately, and re-handshakes in the background. Its stability is not the
upstream index's health.

```sh
skillz-synapse doctor
skillz-synapse doctor --json
```

`doctor` prints the state, distance, rung, queue depth and catalog. It exits non-zero when the
front is down or off its rung.

Heal only the front, and only when the doctor says it is down or at rung 2 or worse:

```sh
skillz-synapse heal
skillz-synapse heal --force   # restart even when HEALTHY
```

`heal` asks the owning `install.sh` to restart the launchd job. It does not edit the plist, kill a
pid directly, or repair the upstream index. A front that restarts and still cannot handshake will
report the same rung again.

## 3. Check the repository state

On the upstream face:

```text
synapse_indexer_control  action: health
synapse_indexer_control  action: status  repo_id: <verbatim>
synapse_manage_repos     action: list
```

Read the readiness flags, not just the percentage:

| Flag | Meaning | Action |
| --- | --- | --- |
| `quick_pass_ready: false` | initial file discovery is still running | wait, or re-check status |
| `embeddings_partial: true` | vectors are still computing | use `symbol` or `regex`; do not use `semantic` or `find` |
| `embeddings_partial: false` | full retrieval surface is available | semantic search is allowed |
| `is_provisional: true` | an indexing pass is active | scope queries tightly with `path` |

Copy `repo_id` verbatim from `list`. A near-miss is a different repository or no repository.

## 4. Walk the empty-result ladder

When a Synapse call returns zero results, use this order before reaching for shell:

1. Execute `_synapse.suggested_retry` if the payload carries it.
2. Confirm the exact `repo_id` with `synapse_manage_repos` (`list`).
3. Read `repo_status` and switch search mode if `embeddings_partial` is true.
4. Check the query syntax: natural language in a symbol search is the wrong mode.
5. Check whether the path was excluded with `synapse_manage_repos` (`update_excludes` shows the live list).
6. Read the file with `synapse_inspect_files` (`read_files` or `read_chunk`), then fall back to shell.

Shell is a valid last resort after the ladder is exhausted, or when Synapse is unavailable. Do not
loop through Synapse indefinitely. Use the fallback, make progress, then record a useful finding
with `synapse_knowledge_cache` (`learn` or `save_summary`).

## 5. Check the store, not the bookkeeping

`repo_index_status` and the MCP `status` tool read the indexer's metadata. Searches read the chunk
store. The two can disagree, and the disagreement is the defect.

Measured on this machine before the probe existed:

| Reported | Store actually held |
| --- | --- |
| `fully_indexed`, 47 files | 2 chunks |
| `percent_complete: 100`, 19,954 chunks | 7,120 chunks |

A read-only count is the cheapest second opinion:

```sh
sqlite3 -readonly ~/.synapse-mcp/data/synapse.db \
  "select repo_id, count(*) from chunks group by repo_id;"
```

If the count disagrees with the reporter, the index is the problem, not your query. Do not
"fix" it by restarting Synapse mid-pass.

The lab's probe reads the store directly and emits one verdict per repository:

```sh
cd ~/projects/kb
./scripts/synapse/index-health.py --dry-run   # report only, no export
./scripts/synapse/index-health.py --json
./scripts/synapse/index-health.py --db /path/to/synapse.db --stall-after 3600
```

Anomaly kinds include `chunk_store_shortfall`, `stalled_pass`, `reported_zero_chunks`,
`claimed_fully_embedded`, `vector_store_mismatch` and `sparse_chunk_store`. It exits `0` clean,
`1` on anomalies and `2` when the store cannot be read.

## 6. Never restart Synapse mid-pass

A Synapse indexing pass deletes a repository's chunks before refilling them. Anything that
interrupts or duplicates a pass is how the store gets lost. That is why the probe is read-only:
it opens the database with `mode=ro`, issues SELECTs only, and treats its own failure as a warning
rather than a reason to write.

The front and the upstream are separate owners. `skillz-synapse heal` rotates the front; it must
not be used to interrupt an index pass. If the store is short, let the pass finish or trigger a
fresh pass deliberately, then measure again.

## 7. Report one reproducible failure

Include:

- the face you had: surface, upstream or absent;
- `skillz-synapse doctor` output;
- `repo_id`, `quick_pass_ready`, `embeddings_partial` and `is_provisional`;
- the store count beside the reported count;
- the query, mode, `path` filter and `limit`;
- the probe output, if it was run.

Remove tokens, authorization headers, prompts and file contents before sharing. A database or
heap snapshot can contain the indexed source and session material; do not publish it.

## Provenance and log

- **Baseline:** Synapse MCP skill v3.8.0 (© myelix labs); the lab's `scripts/synapse/README.md`
  read-only index-health contract; `skillz-synapse doctor/heal` (local execution authority).
- **Why this page exists:** the default Synapse skill was already difficult to optimize. It is the
  first isotope in a new [le.stalk](https://james-gibson.github.io/le.stalk/) set, not a finished
  reference to mirror.
- **Lineage:** le.stalk is the reference; the isotope set grows by adding records, not by rewriting
  the earlier ones. This page is Synapse's public face and change log.
- **Approach:** incremental. Each divergence gets a dated entry here, so the next operator can see
  what changed without diffing a private skill copy.
- **Local delta:** the generic recovery ladder is combined with this lab's front doctor, read-only
  store probe and the measured metadata-versus-store failures. The page keeps the split between
  session stability (the mirror) and index correctness (the upstream).

An adoption record can store both the content address and the keyed receipt:

```text
tree_hash  sha256:ed63d5d6c2ed3ab34c5fa1a22f462a9f66edaa1dea8d9f61899653a8e9818fdd
hmac       hmac-sha256, key_id: seed-42
            f4fa1e99db6f72aa61c0512dd30ddd6a476a48926ca4c8ff074daba8712d60e9
```

`tree_hash` names the canonical tree — `relpath NUL filedigest LF`, as `skillz seal` computes it.
The HMAC is over that same preimage. `seed-42` is the public canon key, so this proves the bytes
were canonicalised, not who adopted them. Store the algorithm and `key_id` with the value; never
store the key itself.

### Log

Newest first. One line per deliberate divergence, with the reason beside it.

| Date | Change |
| --- | --- |
| 2026-12-01 | Baseline adopted. Recovery ladder, front doctor and read-only store probe consolidated; mirror health separated from index correctness. Baseline receipt recorded above. |

The upstream skill is the starting point, not the authority. This page is the troubleshooting path:
what to read when the answer is empty, partial or self-contradictory.
