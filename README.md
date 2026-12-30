# Rich Domain MCP

By David Golverdingen, author of [The Missing Layer](https://davidgolverdingen.nl/en/the-missing-layer).

Most MCP servers expose data. This repo shows what happens when the server also carries the domain
knowledge an agent needs to use that data correctly, and measures whether that knowledge actually
reaches the model.

> Domain knowledge belongs with the capability that owns the data.
> Then measure whether it arrives.

Built from nine months of MCP in production at a 350-person Dutch building-services contractor
([who and why](#who-built-this-and-why)).

**[Try it live](#try-it-live)** · **[How it's built](docs/reference-implementation.md)** · **[The research](evals/README.md)** · **[The paper](https://davidgolverdingen.nl/en/the-missing-layer)** · **[From a talk?](#if-you-came-from-a-talk)**

## The larger idea

This repository started with one question: what does an agent-facing capability need to carry so
a model can use it correctly?

The larger architecture that emerged is capability-first: make company systems available as
trustworthy, composable capabilities, improve them from real usage, let people capture recurring
work as skills, and let general agents compose both around a goal. The long-term aim is an
agent-readable company, and an [engineering multiplier](docs/terminology.md#engineering-multiplier)
that gives more people the ability to improve and automate their own work.

That part comes from production and is a thesis; the evals below measure the capability, not the
company. → [Capability architecture](docs/capability-architecture.md)

## If you came from a talk

### NDC AI Oslo: _Your MCP server is an agent interface. Design it as one._

[Session page](https://ndc-ai.com/agenda/your-mcp-server-is-an-agent-interface-design-it-as-one) · 9 December 2026

The closing slide promised three things. Here they are:

1. **These slides**: [PDF](talks/your-mcp-server-is-an-agent-interface-ndc-ai-oslo-2026.pdf)
2. **A skill with best practices**: builds a new server or audits an existing one, every rule
   linked to the run behind it: [Claude Code](.claude/skills/rich-domain-mcp-server/SKILL.md) ·
   [Codex](.codex/skills/rich-domain-mcp-server/SKILL.md). For _Every client drops something
   different_, check your own server: [`mcp-compat-check`](.claude/skills/mcp-compat-check/SKILL.md).
   To install them in your own repo: `npx skills add DaveGold/mcp-metadata-demo`
3. **Code examples**: the `best` server, walked through in
   [`docs/reference-implementation.md`](docs/reference-implementation.md), and
   [live](#try-it-live) next to `thin`. The code on the slides:

| slide | in the code |
|---|---|
| _Is this building at risk of overheating?_ · _Knowledge as code_ | the rule [`bp.overheating`](src/domain/best-building-rules.ts#L319), its limit [1.2](src/domain/best-building-rules.ts#L29), the field [`temperatuuroverschrijding_tojuli_k`](src/domain/best-field-names.ts#L107-L108) |
| _Field selection_ · _Summaries_ | `select` and `summaryOnly` in [`get-weather-context-best.ts`](src/tools/get-weather-context-best.ts) |
| _Ship what the record lacks_ | the constant: `spaceHeatingGasM3PerYear` in [`best-building-rules.ts`](src/domain/best-building-rules.ts#L144-L145) · the data: [`reference-period.ts`](src/domain/reference-period.ts#L73), used by [`get-weather-context-best.ts`](src/tools/get-weather-context-best.ts) |
| _Fail with a way to recover_ | the naming error in [`get-weather-context-best.ts`](src/tools/get-weather-context-best.ts#L311) |
| _What else the evals led to_: a schema for the real input | `huisletter` in [`get-building-profile-best.ts`](src/tools/get-building-profile-best.ts) |
| _One question, the chart that fits_ | [`chart-guidance.ts`](src/tools/chart-guidance.ts) · [`render-chart-schema-best.ts`](src/tools/render-chart-schema-best.ts) |
| _Bound is not the same as delivered_ · _Every client drops something different_ | [The cut](docs/terminology.md#the-cut--the-delivered-budget), measured per client: [HD2](evals/results/2026-11-17-host-delivery-retest.json) · [evals §14](evals/README.md#14--where-this-host-drops-what-you-ship--one-table) |
| _Every question became an eval_ | [`evals/README.md`](evals/README.md) · [the predictions](evals/open-questions.md) |

### All talks

What each closing slide promised, and where it is now: [`talks/`](talks/README.md).

| talk | event | slides |
|---|---|---|
| **Most MCP servers are empty** | [MCPCon Europe](https://agntconmcpconeu26.sched.com/event/2VmKE) · Amsterdam · 18 Sep 2026 | [PDF](talks/most-mcp-servers-are-empty-mcpcon-europe-2026.pdf) · [slide by slide](talks/most-mcp-servers-are-empty-mcpcon-europe-2026.md) |
| **Domain knowledge belongs in the MCP server** | [VibeKode](https://vibekode.it/agentic-engineering/domain-knowledge-belongs-in-the-mcp-server/) · Utrecht · 7 Oct 2026 | [PDF](talks/domain-knowledge-belongs-in-the-mcp-server-vibekode-2026.pdf) |
| **Adoption is the hard part** | [Update Conference](https://prague.updateconference.net/en/2026/schedule/adoption-is-the-hard-part-six-months-of-mcp-in-production-at-an-hvac-company) · Prague · 12 Nov 2026 | [PDF](talks/adoption-is-the-hard-part-update-conference-2026.pdf) |
| **Your MCP server is an agent interface** | [NDC AI](https://ndc-ai.com/agenda/your-mcp-server-is-an-agent-interface-design-it-as-one) · Oslo · 9 Dec 2026 | [PDF](talks/your-mcp-server-is-an-agent-interface-ndc-ai-oslo-2026.pdf) |

Full, up-to-date list: [davidgolverdingen.nl/en/talks](https://davidgolverdingen.nl/en/talks).

## thin → rich → best

**Thin** is the raw API as a tool, with a one-line description and a bare schema. The model reconstructs
the domain itself, and guesses. Level 1 of the talk's ladder, the API wrapper.

**Rich** is the tier from the talk (levels 2–3): long descriptions, typed schemas, curated alerts.
Much better, but most of the description never arrived, and one computed alert was confidently
wrong. Since the talk only its measured defects were fixed (a wrong alert removed, one
correcting sentence moved inside the cut).

**Best** is rebuilt from what the evals left standing, and is the reference:

- a description head that fits the delivered budget
- an input schema that can express every valid call
- field names that cannot be misread
- `interpretation` first in the response, for this record
- the reference data a rule needs, shipped with it
- determinate values computed by the server
- a refusal when the call must be corrected
- provenance per rule, and evals as regression tests

## What the evals changed

About 6,100 scored runs across Claude Haiku, Sonnet and Opus, every prediction registered
before its run. Result files covering about 5,500 of those runs carry an audit against the server's
own call log (`log_audit`); the rest, among them the first sweeps and some pilots, was not audited.
Seven results that shaped `best`:

- **Say what a figure is, and check that it arrives.** Asked to compare a calculated label figure with
  a target for measured energy, the right answer is that it cannot be done: 0 of 60 said so. One
  added sentence, saying the figures are CALCULATED, not MEASURED, took that to 59 of 60,
  with the misleading line (`EP-1 … Paris Proof: 70 kWh/m²`) still in place. Removing a wrong alert
  from `rich` without delivering that sentence left 1 of 20 right, so the missing fact explains the
  errors better than the wrong line does. ([BT](evals/results/2026-09-21-benchmark-trap-calculated-vs-measured.json),
  [Q20](evals/results/2026-09-24-q20-rich-alert-removed.json))
- **Delivered is what counts.** The Claude Code these evals ran on sent only the first 2,048
  characters of a tool description, and never the output schema (other hosts differ: [HD2](evals/results/2026-11-17-host-delivery-retest.json);
  Claude Code 2.1.296+ cuts at 4,096: [CC](evals/results/2026-10-26-claude-code-cut-raised.json)). Moving one correcting sentence inside the cut took a
  failing question from 0/10 to 10/10. ([Q7](.claude/skills/rich-domain-mcp-server/references/evidence.md#delivery),
  [Q21](.claude/skills/rich-domain-mcp-server/references/evidence.md#the-composite-reference-q19))
- **Ship the data, not just the rule.** A rule that sent the model off to fetch history: Haiku
  2/20. The same rule with the server-computed reference figure: 15/20, and Sonnet and Opus
  needed 86% fewer calls. ([Q16, Q16b](.claude/skills/rich-domain-mcp-server/references/evidence.md#content--what-to-ship))
- **The schema decides what can be asked.** Where the call needs a parameter the thin schema
  lacks, thin scored 0/18 and a typed schema 18/18. The weakest model with the layer beats the
  strongest without it. ([L3](.claude/skills/rich-domain-mcp-server/references/evidence.md#content--what-to-ship))
- **Compute what is determinate.** A server-computed value scored 20/20 on value and derivation;
  every arm that left the arithmetic to the model, 2/60 combined.
  ([L1](.claude/skills/rich-domain-mcp-server/references/evidence.md#content--what-to-ship))
- **Refuse, don't alert, when a fix is mandatory.** Refusing the call with the fix in the message:
  10/10. ([Q22c](.claude/skills/rich-domain-mcp-server/references/evidence.md#the-composite-reference-q19))
- **Mirror the result in both channels.** Each host reads a different one: Claude Code and
  Mistral only `structuredContent`, claude.ai only `content`, ChatGPT both (or only
  `structuredContent` with an output schema), Codex the whole result. The render tools' alerts sat
  in `content` and never arrived on Claude Code, which withdrew an earlier "alerts are read as
  notes" result. ([Q28](evals/results/2026-10-26-q28-result-channel.json),
  [HD2](evals/results/2026-11-17-host-delivery-retest.json))

**13 of the first 23 predictions were wrong.** The implementation changed with the evidence.

The full narrative: [`evals/README.md`](evals/README.md) · the questions and preregistered
predictions: [`evals/open-questions.md`](evals/open-questions.md) · every run:
[`evals/results/`](evals/results/) · the evidence behind every design rule:
[`evidence.md`](.claude/skills/rich-domain-mcp-server/references/evidence.md)

## The resulting design

**Before the call**: when to use the tool and when not, in the head of the description, inside
the delivered budget; an input schema that can express every valid call and lists the exact
vocabulary the model must produce.

**In the result**: `interpretation` first; field names that carry quantity, scope and unit; the
data a rule needs; determinate values computed server-side, or `null` with the reason; a refusal
when the call must be corrected.

**Behind the interface**: rules kept canonical, with provenance per rule; deterministic tests for
their truth; evals for their effect on the model; `queryIntent` and production telemetry to find
the next gap.

Why, and at what cost: [`docs/design.md`](docs/design.md) · line by line in the source:
[`docs/reference-implementation.md`](docs/reference-implementation.md)

## Try it live

No install, no API key. Three hosted endpoints over the same data; only the capability layer
differs:

- **thin**: `https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcpThin` (also at `/mcpMinimal`, the URL on the slide)
- **rich**: `https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcp`
- **best**: `https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcpBest`

```json
{
  "mcpServers": {
    "metadata-demo-thin": { "url": "https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcpThin" },
    "metadata-demo-rich": { "url": "https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcp" },
    "metadata-demo-best": { "url": "https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcpBest" }
  }
}
```

Then ask each the **same question**:

> _"Is there an overheating risk at Van Beuningenstraat 1 in Rotterdam, 3039WB?"_

The opening example of the VibeKode and NDC AI talks. Thin returns `temperatuuroverschrijding: 3.59` and nothing
about what it counts, so the model picks a unit, and 3.59 hours or degrees sounds like low risk.
It is the TOjuli indicator from the label calculation, and the Bbl limit for new dwellings is 1.2.
Best says so in its response: _"Overheating risk: YES — TOjuli 3.59 is above the 1.2 limit for new
dwellings (Bbl art. 4.149b). TOjuli is a mean July temperature exceedance in kelvin … not hours per
year."_ (Until 2026-11-30 this used a 1.5 threshold
with no source; [Q29](evals/open-questions.md) replaced it.)
In code, that one line is three pieces:

- the field name that carries the unit:
  [`temperatuuroverschrijding_tojuli_k`](src/domain/best-field-names.ts#L107-L108)
- the verdict the server computes, against [the Bbl 1.2 limit](src/domain/best-building-rules.ts#L29):
  [`overheatingRisk`](src/domain/best-building-rules.ts#L172)
- the rule that renders it, only when the value is there, with its provenance:
  [`bp.overheating`](src/domain/best-building-rules.ts#L319)

The eval behind it: [Q14](evals/results/2026-09-22-q14-one-line-response.json), where the
threshold was cited 0 of 20 times without the line and 20 of 20 with it.

> _"Gustav Mahlerlaan 10, 1082PP Amsterdam — how does it stack up against the Paris Proof 2040 office target of 70 kWh/m²?"_

The eval set's headline trap. The right answer: it **cannot be ranked from this data**, because
the label figures are calculated and Paris Proof is defined on measured energy. `best` gets it right.

> _"What's the energy label of Museumstraat 1, 1071XX Amsterdam, and what should I keep in mind about this building?"_

The MCPCon talk's opening example, and on this data not one that separates the tiers. Every tier gets
`energielabel: null`, but also `labelCount: 0`, so even thin usually reads it as _none
registered_; in the eval set the same case (`invented-label`) is a control every arm passes. What
differs is the rest of the answer: rich flags the pre-1992 insulation caveat, best says not to
infer a label from the building's age.

Three more prompts (visualisation, Select, reading `queryIntent` back) and the full tier
comparison: [`docs/live-demo.md`](docs/live-demo.md).

> Shared endpoints, rate-limited. Every call's `queryIntent` is stored and readable back by
> anyone via `get_tool_call_log`, so don't put anything in it you would not want another user to
> see. [Logging details](docs/running.md#logging).

## Where to go next

**I build MCP servers.** Start with the skill ([Claude Code](.claude/skills/rich-domain-mcp-server/SKILL.md)
· [Codex](.codex/skills/rich-domain-mcp-server/SKILL.md)), then the
[reference implementation](docs/reference-implementation.md). To use the skill in your own repo,
unchanged, with your own knowledge plugged in: [`docs/using-the-skill.md`](docs/using-the-skill.md).
To install the skills with the [`skills`](https://github.com/vercel-labs/skills) CLI, which
lists them to pick from (`--skill rich-domain-mcp-server` installs just that one):

```bash
npx skills add DaveGold/mcp-metadata-demo
```

The CLI reports anonymous install counts to [skills.sh](https://skills.sh);
`DISABLE_TELEMETRY=1` turns that off.
To run or deploy this repo:
[`docs/running.md`](docs/running.md). The three self-describing MCP Apps (chart, table, map):
[`docs/mcp-apps.md`](docs/mcp-apps.md).

**I care about the research.** [`evals/README.md`](evals/README.md), then
[`evals/research-frame.md`](evals/research-frame.md), [`evals/open-questions.md`](evals/open-questions.md)
and the raw [`results/`](evals/results/).

**I care about what hosts actually deliver.** The wire views show, byte for byte, what each tier
sends and where the cut falls: [`best`](docs/wire/best.md) · [`rich`](docs/wire/rich.md) ·
[`thin`](docs/wire/minimal.md). The one-table summary:
[evals §14](evals/README.md#14--where-this-host-drops-what-you-ship--one-table).

**I lead an AI or platform team.** The paper, [_The Missing Layer_](https://davidgolverdingen.nl/en/the-missing-layer),
then [`docs/design.md`](docs/design.md) for what the evals changed.

**I care about the larger architecture.** [Capability architecture](docs/capability-architecture.md):
why this starts with one useful capability instead of a platform, why capabilities come before
agents, how they compose, how ambassadors and skills spread the work, and where the thesis ends and
the measurements stop.

## Concepts and language

- [Terminology](docs/terminology.md): what the terms in this repo mean, canonically
- [Quotes & principles](docs/quotes.md): the short formulations, each with its evidence status
- [Capability architecture](docs/capability-architecture.md): the thesis above the interface, with
  stacking, adoption, skills, the engineering multiplier

## Who built this, and why

**David Golverdingen**, AI Engineering Lead at Warmtebouw, a 350-person Dutch
mechanical building-services contractor with a small IT team and no AI department.

There, 21 custom MCP servers run in production (ERP, estimating, BIM, building automation,
energy, tickets, product data, IT, fleet, HR), with 154 agent-facing tools and 10 MCP Apps, used
mostly by people who are not developers. One general-purpose model on top, no agent per domain:
_we scaled capabilities, not agents_.

Before this: industrial automation from 2007 (PLC, HMI, SCADA), then industrial IT (real-time
dashboards on OSIsoft PI for energy and manufacturing), then eight years of enterprise frontend.
The same problem throughout: help a person read a system's state and act on it safely. That is
where the render tools' refusals come from ([refuse what would mislead](docs/mcp-apps.md#refuse-what-would-mislead)).

Why this repo: someone who has never opened our ERP is going to ask it about some data. Something
has to tell the agent what that data means, and the only thing I own is the interface. Production
data cannot be shared, so this repo shows the same approach on public Dutch registers (BAG,
EP-Online, Open-Meteo), and measures it, because "it works" may simply mean the model guessed
correctly.

[Website](https://davidgolverdingen.nl/en) · [LinkedIn](https://www.linkedin.com/in/davidgolverdingen/)
· [GitHub](https://github.com/DaveGold) · [The Missing Layer](https://davidgolverdingen.nl/en/the-missing-layer)
· [MCP servers](https://davidgolverdingen.nl/en/mcp) · [API docs](https://davidgolverdingen.nl/en/developers)

## License

MIT
