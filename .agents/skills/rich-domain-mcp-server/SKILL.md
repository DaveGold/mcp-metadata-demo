---
name: rich-domain-mcp-server
description: >-
  Builds a NEW rich-domain MCP server or tool, or audits an EXISTING one against a measured
  reference, using Introspective Context Engineering: discover the domain from live data, name
  fields so they cannot be misread, put guidance where every target client receives it
  (description head, input schema, response), compute determinate verdicts, record provenance per
  rule, and measure the result. Invoke when asked to add, build, scaffold or wire an MCP server or
  tool; review, audit, enrich or fix tool metadata (descriptions, inputSchema, outputSchema, field
  names, alerts, interpretation, summaries); run a data-discovery session against an API (what
  does this field mean, which fields are null, probe the API); decide where discovered knowledge
  belongs; prepare a domain-expert validation session; or measure a metadata change with an eval.
  Also triggers on "the agent picks the wrong tool", "the agent misreads this field", "the agent
  ignores the description", user-feedback triage, and tool-call-log pattern analysis.
metadata:
  version: 1.6.3
  author: David Golverdingen
  source: https://github.com/DaveGold/mcp-metadata-demo
  reference: https://davidgolverdingen.nl/en/the-missing-layer
---

Read and follow the canonical project skill at
[`.codex/skills/rich-domain-mcp-server/SKILL.md`](../../../.codex/skills/rich-domain-mcp-server/SKILL.md).
It is a byte-identical copy of `.claude/skills/rich-domain-mcp-server/`; `src/skill-copies.test.ts`
keeps the two in sync.
