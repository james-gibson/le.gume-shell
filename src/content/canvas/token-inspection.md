---
title: A skill for the token repo
description: Seven stations for duckduckgo/design-tokens, sealed in the lab's canon — and what a first pass actually found.
order: 10
updated: 2026-12-03
tags: canvas, skills, design-tokens, review
---

# A skill for the token repo

On 25 November 2026, [`duckduckgo/design-tokens`](https://github.com/duckduckgo/design-tokens) was at
commit `0992610`: 23 property files, 2,805 values, four generators, and a release that tags a
build onto an orphan branch. If you own that repository, this page is for you. It describes a
skill that inspects it, shows what a first pass found, and leaves the prompt you need to run the
same pass yourself.

Two disclaimers, because a public page about someone else's repository should carry them: this is
an unaffiliated worked example, not a review commissioned by DuckDuckGo; and it is a
point-in-time read of public source, not a verdict on the people who maintain it.

## The subject

Design tokens are the layer every product inherits. The repository's own README states the
contract: option → semantic → component, a `ds` prefix, and a single change transformed for each
platform. The machinery is Style Dictionary: four configs, one per consumer, merged from the
TypeScript property files.

| Input | What the build makes of it |
| --- | --- |
| `src/properties/web/**/*.ts` | 2,805 `$value` entries, 910 of them aliases |
| `serp-style-dictionary.config.js` | 740 flat tokens, 17 files |
| `static-pages-dictionary.config.js` | 1,397 flat tokens, 16 files |
| `embedded-fe-dictionary.config.js` | 3 CSS files |
| `duckai-style-dictionary.config.js` | 2 JS files |
| `colorsfromfigma/` | a checked-in Figma export and its extraction script |

Those are measurements from a local `npm ci && npm run build` at that commit, not estimates. Four
consumers, four output shapes. Only two emit a flat `tokens.json`, which is the artefact that
makes a cross-platform diff possible; the other two emit CSS or JavaScript with no inventory.

## The skill

`token-inspection` is a seven-station review adapted from
[Brad Frost's design-system multi-point inspection](https://github.com/bradfrost/skills). The
adaptation is deliberate: a token
repository needs two stations a component library does not — **origin** (where the values come
from) and **release** (whether a tag is a promise). The other five are the ones a token package
cannot skip.

| # | Station | The question | What turns the light red |
| --- | --- | --- | --- |
| 1 | Origin | One source of truth, and can you reproduce it? | A generated file whose input is not in the repo |
| 2 | Tiers | Does every value have a rung, and does it point down? | A raw value in a semantic or component token |
| 3 | Naming | Can a person who did not write it pick the right token? | The same idea under two names |
| 4 | Build parity | Do consumers get complete artefacts, and does a shared name keep its value? | A shared name that resolves differently per platform |
| 5 | Release | Is a version a promise? | A tag without its build, or metadata that disagrees |
| 6 | Contrast | Are the pairs that carry text declared anywhere? | No pair, or a declared body pair below 4.5:1 |
| 7 | Legibility | Can a new engineer or an agent find the right token? | No grammar and no types |

Every finding is tagged `[verified: path:line]` when the reviewer read the file or ran the
command, or `[reported]` when the owner said it and the evidence was out of reach. A station with
no evidence scores `N/I`, not zero. The output is three files: a profile, a report out of 70, and
a work order ranked by blast radius rather than by ease.

## A first pass, not a verdict

This was not a full inspection. Origin, release, build parity and legibility were read; tiers and
naming were sampled; contrast was measured only on the obvious pairs. The score below is
provisional, and the page says so because the skill says so.

| Station | Light | What the evidence says |
| --- | --- | --- |
| Origin | yellow | The generated Desktop theme names a Figma export that is not in the repository |
| Tiers | yellow | The shared theme is all aliases; the platform edge is not |
| Naming | yellow | One `ds` prefix, but four of the README's seven example names are not in the build |
| Build parity | red | 37 collision warnings, last write wins; 16 of 714 shared names carry different values |
| Release | red | The licence field disagrees with the licence file; the test script is a placeholder |
| Contrast | yellow | The obvious pairs pass; no pair list exists to test the next surface |
| Legibility | yellow | Real grammar and generated types; stale examples and no agent entry |
| **Total** | **36 / 70** | provisional, with the caveats above |

### What the evidence found

**The licence field disagrees with the licence.** `[verified: package.json:19]` says
`"license": "ISC"`, while `LICENSE.md` is Apache-2.0. A registry and a dependency scanner read
the field, not the file. This is the cheapest finding on the page and the one most likely to
reach a lawyer.

**The test script is a placeholder.** `[verified: package.json:16]` is `"test": "test"`, and
`[verified: .github/workflows/test.yml]` runs `npm ci` and `npm run build` and nothing else. A
build proves the generator ran. It does not prove a token kept its value, that two platforms
agree, or that a text pair is readable.

**The README documents tokens the build does not emit.** `[verified: README.md:58-60,74]`
`ds-color-primary`, `ds-color-disabled-text-color`, `ds-color-page-background` and
`ds-color-mandarin-400` are absent from both flat inventories; `ds-color-white`,
`ds-radius-x04` and `ds-font-family-display` are present. There is no `disabled` token and no
`focus` token anywhere in the output. A reader cannot tell which example is real without
rebuilding the package.

**The override is a collision, and the build is green.** `[verified: build log]` reports 37
`Collision detected at:` warnings; nine of them name the same `theme.{light,dark}.surface.*`
paths. `src/properties/web/serp/theme-colors.ts` re-declares what
`src/properties/web/theme/theme-colors.ts` already defines, so the later file wins. The override
is intentional — the file's comment says it follows a different Figma theme vertical — but the
mechanism is indistinguishable from an accident. A warning that always fires is a warning nobody
reads.

**The platform is part of the token's identity, and the name does not say so.**
`[verified: build/serp/tokens.json, build/static-pages/tokens.json]` 714 names are shared between
the SERP and static-pages outputs. After normalising case and alpha formatting, 16 of them carry
different values: the theme surfaces (light canvas `#ffffff` against `#FBFAF9`) and the type
scale (`ds-font-body-line-height` at `16px` against `24px`). A consumer that switches packages
gets a different result from the same name.

**One generated file has no source in the tree.**
`[verified: src/properties/web/embedded-fe/theme.ts:2]` says it was "automatically generated from
a Figma theme export". The README explains how to obtain that export; `[verified: find]` no
`theme-variables.json` is committed. The file is auditable but not reproducible, which is exactly
the gap the origin station exists to name.

**The tier contract stops at the platform edge.** `[verified: grep]` the shared theme files
contain 0 raw hex values; the platform files contain `serp` 10, `duckai` 4 and `embedded-fe`
1,185. Some of that is a generated snapshot and some is a deliberate override. Both are defensible
and neither is written down, so the next person cannot tell which is which.

### What held up

The release path is better than most token repositories manage: the workflow bumps the version,
builds an orphan `releases` branch, force-adds `build/`, tags the commit, and a changelog skill
diffs token values from the tagged artefacts. The shared theme is consistently aliased. The two
flat inventories agree on 698 of 714 shared names. And the obvious contrast pairs pass, with
secondary text at 6.77:1 on the light surface and 8.23:1 on the dark one.

That is the shape of an honest review: two reds, five yellows, and a next move that is cheaper
than the status quo.

## What the system did

None of this is a mock-up. The skill was authored in the lab's canon and sealed, and this page is
the build that publishes the story.

| Receipt | Value |
| --- | --- |
| Skill | `token-inspection`, 5 files, authored and sealed |
| Seal | `sha256:51827c93dcf0…462be8` — a tree hash over every file; change one byte and `skillz verify` fails until resealed |
| Citations | `bradfrost-skills` (MIT) and `duckduckgo-design-tokens` (Apache-2.0), both in the external ledger |
| Catalogue | a generated row, not a hand-maintained list |
| Page | one Markdown file; `Canvas` is one entry in `SECTIONS` plus a folder |
| Derived | nav, section index, breadcrumb, table of contents, previous/next, sitemap, `llms.txt`, route shell |
| Gate | `npm run build` — type-check, Vite, prerender, postbuild, DOOM, a11y, contrast, overflow, publish guard — then `npm run smoke` |

Adding a section touched no nav array, no footer list and no route table: one entry in
`SECTIONS`, one folder, and one presentation label in the postbuild script. The build read the
folder.
That is the claim this site makes about itself, exercised on a new canvas rather than described
on an old one.

The machine entry changed with it. `dist/llms.txt` now carries the line an agent needs:

```text
- [A skill for the token repo](https://james-gibson.github.io/le.gume-shell/canvas/token-inspection/):
  Seven stations for duckduckgo/design-tokens, sealed in the lab's canon — and what a first
  pass actually found.
```

## The report, in miniature

This is the shape of what the owner gets. It is short on purpose: the station records live under
`reports/`, and the work order is a separate file.

```text
# Token inspection — design-tokens @ 0992610 — 2026-12-03

Station 4  Build parity   3/10  red
  [verified: build log] 37 collision warnings; 9 theme paths; build green.
  [verified: build/*/tokens.json] 16 of 714 shared names differ after normalising.
Station 5  Release        4/10  red
  [verified: package.json:19] licence ISC; LICENSE.md is Apache-2.0.
  [verified: package.json:16] "test": "test"; CI runs build only.

Work order
1  Release       licence field disagrees with the licence file
2  Release       make the test assert one token fact
3  Build parity  fail the build on a collision, or name the override as an override
```

## What the owner does next

1. **Make the collision fail the build, or make it explicit.** An override is fine; a warning
   that always fires is not. A named merge layer is better than a source glob that happens to
   contain the same path twice.
2. **Make the metadata agree.** The licence field is one word, and it is the word a registry
   trusts. Then give `npm test` one assertion: a key count, a flat-inventory diff, or a contrast
   pair. One is enough to stop the regression that the build cannot see.
3. **Declare the pairs.** The obvious ones pass; the ones nobody wrote down are the ones that
   will not. A pair list also gives the contrast station something to measure on the next pass,
   instead of `N/I`.

Re-run the seven stations at the next minor. The score is a conversation starter; the delta is
the point.

## Limits

- Unaffiliated and not commissioned. The findings are about public source at `0992610`, not about
  the team that maintains it.
- No Figma access. The origin station reports what the repository can prove, not what the design
  file says.
- Not a security audit, not a component-library review, and not a substitute for testing rendered
  pages.
- Contrast was measured on the obvious text pairs, not swept across every surface and state.
- The skill lives in the lab's canon. The prompt below is the portable part.

## Agent prompt

```text
You are inspecting a design-token repository for its owner. Do not edit it.

Profile first: commit, consumers and how they pin, the design source, the build command,
the release path, and what you cannot reach.

Run seven stations in order: origin, tiers, naming, build parity, release, contrast,
legibility. Gather evidence before scoring. Tag every finding [verified: path:line] or
[reported]. Score each station 0-10; use N/I when there is no evidence. Never fill a gap
with a guess.

Write three files: PROFILE.md, reports/YYYY-MM-DD.md scored out of 70, and
work-orders/YYYY-MM-DD.md ranked by blast radius. Lead the report with the three findings
that would change the score. End with one command per red station.
```

The site runs on its own tokens: [`/palette`](/palette) shows them and [`/design`](/design) shows
the components that consume them.
