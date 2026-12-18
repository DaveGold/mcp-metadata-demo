---
name: mcp-compat-check
description: >-
  Checks in about a minute whether an MCP server's metadata survives the clients it will run in
  (Claude Code, claude.ai, ChatGPT Chat and Work, Codex, Mistral Vibe): reads tools/list and the server
  instructions over HTTP or stdio, and scores each tool against each client's measured limits on
  descriptions, server instructions, input schemas and output schemas. Invoke when asked to check,
  health-check, lint or score an MCP server, to ask "will this server work in ChatGPT / Codex /
  claude.ai", "why does the agent ignore my description or parameter docs", or to compare public
  servers. Hands fixes to the rich-domain-mcp-server skill.
metadata:
  version: 1.1.0
  author: David Golverdingen
  source: https://github.com/DaveGold/mcp-metadata-demo
  reference: https://davidgolverdingen.nl/en/the-missing-layer
---

# mcp-compat-check — does the metadata reach the model on every client?

A server can ship perfect metadata and still not deliver it, because each client cuts or drops
different surfaces. This check compares what a server ships with what each client delivered when
it was measured (2026-11-17; evidence: `rich-domain-mcp-server` → `references/evidence.md`, tag
HD2; the 5,000 schema limit from HD). It is static: no model and no tool calls, so it runs in seconds and gives the same answer
every time.

## Run it

```bash
node .claude/skills/mcp-compat-check/check.mjs https://example.com/mcp
node .claude/skills/mcp-compat-check/check.mjs --header "Authorization: Bearer $TOKEN" https://example.com/mcp
node .claude/skills/mcp-compat-check/check.mjs --stdio -- node dist/stdio.js
node .claude/skills/mcp-compat-check/check.mjs --json https://example.com/mcp   # for CI or diffing
node .claude/skills/mcp-compat-check/check.mjs --oauth https://mcp.example.com/mcp  # OAuth servers (needs @modelcontextprotocol/client)
```

Never put a token in the command yourself: ask the user to export it as an environment variable,
and pass the variable. For OAuth servers use `--oauth`: it opens the user's browser, the user signs
in and approves, and the token lives only in the checking process. Run one OAuth server at a time,
and tell the user which service the next tab is for.

## What it checks, per client column

| surface | Claude only (Code, claude.ai) | ChatGPT / Codex only | Mistral only (Vibe Work, Code) | all clients |
|---|---|---|---|---|
| tool description | ≤ 4,096 (Claude Code, a tool sent up front; 16,384 through tool search, also on claude.ai) | no cut measured | no cut measured | ≤ 4,096 |
| server instructions | ≤ 4,096, and nothing required (claude.ai gets them only after the first call) | ≤ 512 (ChatGPT Chat and Work; Codex whole) | none delivered: nothing may live there | ≤ 512, nothing required |
| input schema | whole | ≤ 5,000 serialized, or every describe is dropped (Codex and ChatGPT Work; bisected on Codex) | whole | ≤ 5,000 |
| output schema | never delivered: meaning there is review-only | delivered on ChatGPT and Codex | not on Mistral Code: review-only | review-only |

It also flags: guidance that lives mostly in the server instructions, tools with a first sentence
too short to be found by clients that load tools by search, missing annotations, and the size of
`tools/list`, which is re-sent every turn.

## Reading the report

The **Verdict** table has one column per client group and one row per surface:

| row | what it counts |
|---|---|
| **overall** | the worst surface in that column, which surfaces fail, and how many tools are affected |
| tool description | tools whose description is longer than the column's cut |
| server instructions | their length against the column's budget, and whether the guidance lives there; within budget is green, with a note that some clients deliver none |
| input schema | tools whose serialized schema is over 5,000, so Codex and ChatGPT Work drop every describe |
| output schema | tools that ship one; on the Claude clients and Mistral Code it never arrives, so meaning found only there is flagged |

- 🟢 **portable**: within every measured limit for that column.
- 🟡 **host-dependent**: it arrives on some clients, or is never needed; review it. Output-schema
  meaning is fine if the same meaning travels in the field names or the response, which a static
  check cannot see.
- 🔴 **not portable**: the server relies on a surface or size that some measured client in that
  column does not deliver.

**A portability finding, not a quality rating.** A protocol-correct, well-built server can be red:
the protocol lets it ship metadata that some clients never pass on. The report's last section lists
the rule behind every cell, so anyone can recompute the matrix.

Start with the "Start here" list. For each fix, use the `rich-domain-mcp-server` skill: its
*Budgets by target client* table has the rule and its evidence, and its REQUIRED guidance-tool
pattern holds detail that does not fit a budget.

## Limits

- One day's client versions. Re-measure before relying on a number: the quote probe and the Codex
  request trace are in `rich-domain-mcp-server` → `references/delivery.md`.
- It does not call tools, so it cannot see the response, where most meaning should live.
- A green report means the metadata arrives. It says nothing about whether the metadata is right.

## Attribution

David Golverdingen wrote this skill for the companion repository of The Missing Layer (2026): https://davidgolverdingen.nl/en/the-missing-layer. The client limits it checks against were measured there: https://github.com/DaveGold/mcp-metadata-demo.
