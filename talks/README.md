# Talks

Each talk has its slides as a PDF. Below the table: what each closing slide promised, and where
it is in the repo. A page with the talk's name next to its PDF summarises it slide by slide, with
notes where later evals changed a claim.

| talk | event | slides | summary |
|---|---|---|---|
| **Most MCP servers are empty** | MCPCon Europe 2026 · Amsterdam · 18 Sep 2026 | [PDF](most-mcp-servers-are-empty-mcpcon-europe-2026.pdf) | [slide by slide](most-mcp-servers-are-empty-mcpcon-europe-2026.md) |
| **Domain knowledge belongs in the MCP server** | VibeKode Netherlands · Utrecht · 7 Oct 2026 | [PDF](domain-knowledge-belongs-in-the-mcp-server-vibekode-2026.pdf) | |
| **Adoption is the hard part** | Update Conference · Prague · 12 Nov 2026 | [PDF](adoption-is-the-hard-part-update-conference-2026.pdf) | |
| **Your MCP server is an agent interface. Design it as one.** | [NDC AI](https://ndc-ai.com/agenda/your-mcp-server-is-an-agent-interface-design-it-as-one) · Oslo · 9 Dec 2026 | [PDF](your-mcp-server-is-an-agent-interface-ndc-ai-oslo-2026.pdf) | |

The full, up-to-date list: [davidgolverdingen.nl/en/talks](https://davidgolverdingen.nl/en/talks).

## What each closing slide promised

### NDC AI Oslo: _Your MCP server is an agent interface_

The slides, the skill and the code examples, with the code behind each slide:
[in the README](../README.md#if-you-came-from-a-talk).

### Update Conference Prague: _Adoption is the hard part_

The closing slide promised three things. Here they are:

1. **The slides of this talk**: [_Adoption is the hard part_, PDF](adoption-is-the-hard-part-update-conference-2026.pdf)
2. **The capability architecture**: the _How it all fits together_ slide, written out. Systems of
   record, capabilities with their meaning, skills, activation (a prompt, a schedule, an event),
   and a general agent on top: [Capability architecture](../docs/capability-architecture.md#the-shape-in-one-view)
3. **A reference MCP server**: one capability with the meaning built in. The 3.59 from
   _Is this building at risk of overheating?_, in code: [`bp.overheating`](../src/domain/best-building-rules.ts#L290);
   read through in [`docs/reference-implementation.md`](../docs/reference-implementation.md), and
   [try it live](../README.md#try-it-live) next to the thin server that gets it wrong

**From the slides to the repo.** The talk is a field report: what happened at one company
(`PRODUCTION`), which this repo cannot reproduce. Where the repo has more:

| slide | read more |
|---|---|
| _The bet: put the meaning in the capability_ | [Capabilities first, agents on top](../docs/capability-architecture.md#2--capabilities-first-agents-on-top) · what goes in the tool: [Rich Domain MCP](../docs/terminology.md#rich-domain-mcp) · [Design](../docs/design.md), measured |
| _We didn't wait for clean data_ | how the capability tells the agent: [alert vs refusal](../docs/terminology.md#alert-vs-refusal) |
| _One person, one problem, fixed the next day_ · _What got people started_ | [Start with one useful capability](../docs/capability-architecture.md#4--start-with-one-useful-capability) · [Adoption is part of the loop](../docs/capability-architecture.md#5--adoption-is-part-of-the-loop) · [Ambassador](../docs/terminology.md#ambassador) |
| _What was hard_: one server, many clients | [The cut](../docs/terminology.md#the-cut--the-delivered-budget), measured per client ([HD2](../evals/results/2026-11-17-host-delivery-retest.json), [HD](../evals/results/2026-09-27-host-delivery.json)) · check your own server: [`mcp-compat-check`](../.claude/skills/mcp-compat-check/SKILL.md) · build or audit one: [`rich-domain-mcp-server`](../.claude/skills/rich-domain-mcp-server/SKILL.md) |
| _What people build: skills_ · _personal agents_ · _How it all fits together_ | [Skills: the procedure layer](../docs/capability-architecture.md#6--skills-the-procedure-layer) · [A skill is a journey](../docs/capability-architecture.md#7--a-skill-is-a-journey) |
| _The analyst's skill, IT's controlled write_ | the human at the right step: [A skill is a journey](../docs/capability-architecture.md#7--a-skill-is-a-journey) · the apps in this repo (chart, table, map; the approval form is production only): [MCP Apps](../docs/mcp-apps.md) |
| _An AI-native SDLC_ · _When everybody can build_ | [The engineering multiplier](../docs/capability-architecture.md#8--the-engineering-multiplier) · where it leads: [the agent-readable company](../docs/capability-architecture.md#9--the-agent-readable-company) |
| the lines worth quoting | [Quotes & principles](../docs/quotes.md#what-production-taught) |

### VibeKode Utrecht: _Domain knowledge belongs in the MCP server_

The closing slide promised six things. Here they are:

1. **A skill that runs the loop on your server**: builds a new one or audits an existing one,
   every rule linked to the run behind it: [Claude Code](../.claude/skills/rich-domain-mcp-server/SKILL.md)
   · [Codex](../.codex/skills/rich-domain-mcp-server/SKILL.md)
2. **A check of what each client drops from it**: reads your server's `tools/list` and scores it
   against the measured limits of Claude Code, claude.ai, ChatGPT, Codex and Mistral:
   [Claude Code](../.claude/skills/mcp-compat-check/SKILL.md)
   · [Codex](../.codex/skills/mcp-compat-check/SKILL.md)
3. **The practitioner paper**: [_The Missing Layer_](https://davidgolverdingen.nl/en/the-missing-layer)
4. **The reference implementation, and the runs behind it**: walked through by WHY / HOW / WHAT in
   [`docs/reference-implementation.md`](../docs/reference-implementation.md); every run, with its
   registered prediction, in [`evals/`](../evals/README.md). The 3.59 from the opening slide, in
   code: [`bp.overheating`](../src/domain/best-building-rules.ts#L290), and
   [how to try it](../README.md#try-it-live)
5. **thin, rich and best: three MCP servers on the same public API**: [try it live](../README.md#try-it-live)
6. **These slides, as a PDF**: [_Domain knowledge belongs in the MCP server_](domain-knowledge-belongs-in-the-mcp-server-vibekode-2026.pdf)

### MCPCon Europe: _Most MCP servers are empty_

The talk the VibeKode one builds on. Its closing slide promised a skill that runs the loop, the
practitioner paper, example code, a thin and a rich server on the same public API, and these
slides: the same as items 1 and 3 to 6 under VibeKode above. What the evals changed since,
slide by slide: [the talk page](most-mcp-servers-are-empty-mcpcon-europe-2026.md); the biggest
change, _bound is not the same as delivered_, is at
[slide 17](most-mcp-servers-are-empty-mcpcon-europe-2026.md#17--bound-is-not-the-same-as-delivered).

## How they fit together

| talk | question | answer |
|---|---|---|
| _Most MCP servers are empty_ | where did the meaning go when the application disappeared behind the agent? | into the capability boundary |
| _Domain knowledge belongs in the MCP server_ | what context does a capability need, where does it live, and does the model receive and use it? | measure it: own the knowledge at the capability, deliver it where the model reads |
| _Adoption is the hard part_ | how does useful AI get into a real organisation without a platform programme first? | one problem, one ambassador, one capability; let usage improve it, then spread through reuse and skills |
| _Your MCP server is an agent interface_ | how do you design what an agent meets, and know it works? | as an interface: knowledge, guidance, visualisation and tailor-made tools, delivered when the agent needs them, and measured by what arrives |

Meaning, then reliability, then adoption; the Oslo talk pulls them together as the design of an
agent interface. The architecture that ties them together:
[Capability architecture](../docs/capability-architecture.md).
