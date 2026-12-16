# AGENTS.md

Guidance for AI coding agents working in this repository. Humans: start at the [README](README.md).

## What this is

The companion repo to the paper
[_The Missing Layer_](https://davidgolverdingen.nl/en/the-missing-layer). One MCP server over
public Dutch building data (BAG, EP-Online, Open-Meteo), built in several tiers ("arms") from a
single `createServer({ variant })` factory in [`src/server.ts`](src/server.ts), plus an eval set
that measures whether each tier's metadata actually reaches the model. `best` is the reference
implementation; `thin` and `rich` are the comparison tiers; the other arms exist only for evals.

TypeScript, ESM, Node 24 or later ([`.nvmrc`](.nvmrc)).

## Layout

| path | what is there |
|---|---|
| [`src/`](src/) | the server. `tools/` holds each tool's description, schemas and handler, one file per tier variant; `domain/` the pure functions and the `best` rule registry; `clients/` one class per upstream API; `middleware/` the hosted-only rate limits and logging. Entrypoints: `stdio.ts`, `http.ts`, `functions.ts` (Firebase Cloud Functions). Tests sit next to the code as `*.test.ts`. |
| [`ui/`](ui/) | the three MCP Apps (chart, table, map), Angular, built to single-file HTML by `npm run build:ui` |
| [`evals/`](evals/README.md) | question sets, ground-truth tests, the host-delivery probes in `host-probe/`, and one JSON per run in `results/` |
| [`docs/`](docs/) | design, findings and terminology. `docs/wire/` is generated. |
| [`talks/`](talks/README.md) | slides from each talk, and what each closing slide promised |
| [`scripts/`](scripts/) | UI build, live smoke test, wire-view generator, skill version check |
| `.claude/skills/`, `.codex/skills/`, `skills/` | the skills for Claude Code, Codex and the Agent Plugin: `rich-domain-mcp-server` and `mcp-compat-check` in all three, `run-eval` in `.claude/` only, marked `metadata.internal` so the skills CLI does not offer it elsewhere |
| `.agents/skills/` | pointers to the skills above, and a full copy of `run-eval`, for clients that read that location |
| `.claude/agents/`, `.codex/agents/` | one eval subagent per arm (`eval-<arm>`) |
| [`.skill-local/rich-domain-mcp-server/`](.skill-local/rich-domain-mcp-server/README.md) | this repo's overlays for the `rich-domain-mcp-server` skill |
| `plugin.json`, `mcp.json` | the [Agent Plugin](https://agent-plugins.org/specification) manifest: the skills in `skills/` plus the three hosted servers, named as each server reports itself |
| `server.json` | the [MCP Registry](https://registry.modelcontextprotocol.io) entry for the best tier, `nl.davidgolverdingen/metadata-demo-best`; its `version` follows `package.json` (`src/registry-manifest.test.ts`) |
| `.mcp.json`, `.codex/config.toml` | MCP config for working in this repo: the local stdio server and every hosted eval arm |

## Commands

```bash
npm ci
npm run build          # build:ui, then tsc into dist/
npm test               # vitest run: src/, ui/ and evals/ tests
npm run typecheck      # tsc --noEmit
npm run format:check   # prettier; this is the lint step
```

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs `format:check`, `typecheck`,
`test` and `build`, and on pull requests `node scripts/check-skill-version.mjs origin/main`.
Run the first four before pushing.

To run the server locally, copy `.env.example` to `.env.local` and set `EP_ONLINE_API_KEY`. Then
`npm run dev` serves `rich` over stdio, `npm run dev:minimal` serves `thin`, `npm run dev:best`
serves `best`, and `npm run inspect` opens the MCP Inspector. `MCP_VARIANT` selects any other arm
(see [`src/stdio.ts`](src/stdio.ts)). `npm run test:live` hits the real APIs and needs the key; it
is not part of `npm test`. `npm run deploy` is for the maintainer only.

## Evals

Two kinds, run differently:

- **Deterministic**: `evals/ground-truth.test.ts` and `evals/ground-truth-weather.test.ts` prove
  each ground truth from the data. They run under `npm test`.
- **Agent runs**: the `run-eval` skill drives the `eval-<arm>` subagents against the hosted arms
  listed in `.mcp.json`. Follow [`evals/README.md`](evals/README.md#running-it): ask the question
  verbatim, n of at least 10 per cell, all arms of a question in the same batch, and audit every
  run against `get_tool_call_log`. Record results in `evals/results/`. Predictions are
  registered in [`evals/open-questions.md`](evals/open-questions.md) before the run.

## Conventions

- **Invoke the `rich-domain-mcp-server` skill before creating or editing anything under
  `src/tools/` or `src/domain/`.** This repo's overlays for it are in `.skill-local/`.
- **Measured arms are byte-frozen.** `src/arms-frozen.test.ts` hashes each arm's `tools/list` and
  server instructions. A diff there means an old result became unreproducible. Re-baseline
  deliberately, with proof in `evals/results/`; never update the snapshot to make CI pass.
- **Skill copies stay in sync.** `.claude/skills/`, `.codex/skills/` and `skills/` are
  byte-identical, the pointers in `.agents/skills/` carry the same frontmatter, and the two
  `run-eval` copies are byte-identical
  (`src/skill-copies.test.ts`). Any change to `rich-domain-mcp-server` bumps `metadata.version`
  in its `SKILL.md` and adds a `CHANGELOG.md` entry. Links inside a skill stay relative within
  the skill or are GitHub URLs, because the skill is copied into other repos.
- **Shipped code uses the MCP SDK v2 packages** (`@modelcontextprotocol/server`, `client`,
  `core`, `node`). SDK v1 is installed only for `evals/host-probe/` (`src/sdk-v2-only.test.ts`).
- **The source explains the domain, not the experiments.** No eval question numbers, model names
  or scores in `src/`, except in files marked `EVAL ARM`. A provenance line may point into
  `evals/results/` (`src/example-code-clean.test.ts`).
- **`outputSchema` is shape-only.** Output-field meaning lives in field names and in the
  response's `interpretation`, not in `.describe()` on output fields.
- **Server code never writes to stdout.** stdio MCP framing owns it; use `src/logger.ts`, which
  writes to stderr.
- **`docs/wire/` is generated** by `npm run wire-view`; `src/wire-view.test.ts` fails when it is
  stale. Do not edit it by hand.
- **Links are tested.** Relative links in `README.md`, `docs/`, `talks/` and this file must
  resolve, and `#L` line ranges must still cover the names in their link text
  (`src/doc-links.test.ts`). Update the ranges when you move code.
- **Markdown and eval data are records.** Prettier ignores them on purpose; do not reflow them.

## Hosted endpoints

Free, no API key, rate-limited, defined in [`src/functions.ts`](src/functions.ts):

| tier | URL |
|---|---|
| thin | `https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcpThin` (also `/mcpMinimal`) |
| rich | `https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcp` |
| best | `https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcpBest` |

The eval arms are at the URLs in `.mcp.json`. Every call's `queryIntent` is stored and readable
by anyone through `get_tool_call_log`, so test prompts must not contain anything private.
