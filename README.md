# Rich Domain MCP

Most MCP servers expose data. This repo shows what happens when the server also carries the domain
knowledge an agent needs to use that data correctly, and measures whether that knowledge actually
reaches the model.

> Domain knowledge belongs with the capability that owns the data.
> Then measure whether it arrives.

Built from eight and a half months of MCP in production at a 350-person Dutch building-services contractor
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

### Update Conference Prague: _Adoption is the hard part_

The closing slide promised three things. Here they are:

1. **The slides of this talk**: [_Adoption is the hard part_, PDF](talks/adoption-is-the-hard-part-update-conference-2026.pdf)
2. **The capability architecture**: the _How it all fits together_ slide, written out. Systems of
   record, capabilities with their meaning, skills, activation (a prompt, a schedule, an event),
   and a general agent on top: [Capability architecture](docs/capability-architecture.md#the-shape-in-one-view)
3. **A reference MCP server**: one capability with the meaning built in. The 3.59 from
   _Is this building at risk of overheating?_, in code: [`bp.overheating`](src/domain/best-building-rules.ts#L290);
   read through in [`docs/reference-implementation.md`](docs/reference-implementation.md), and
   [try it live](#try-it-live) next to the thin server that gets it wrong

**From the slides to the repo.** The talk is a field report: what happened at one company
(`PRODUCTION`), which this repo cannot reproduce. Where the repo has more:

| slide | read more |
|---|---|
| _The bet: put the meaning in the capability_ | [Capabilities first, agents on top](docs/capability-architecture.md#2--capabilities-first-agents-on-top) · what goes in the tool: [Rich Domain MCP](docs/terminology.md#rich-domain-mcp) · [Design](docs/design.md), measured |
| _We didn't wait for clean data_ | how the capability tells the agent: [alert vs refusal](docs/terminology.md#alert-vs-refusal) |
| _One person, one problem, fixed the next day_ · _What got people started_ | [Start with one useful capability](docs/capability-architecture.md#4--start-with-one-useful-capability) · [Adoption is part of the loop](docs/capability-architecture.md#5--adoption-is-part-of-the-loop) · [Ambassador](docs/terminology.md#ambassador) |
| _What was hard_: one server, many clients | [The cut](docs/terminology.md#the-cut--the-delivered-budget), measured per client ([HD2](evals/results/2026-11-17-host-delivery-retest.json), [HD](evals/results/2026-09-27-host-delivery.json)) · check your own server: [`mcp-compat-check`](.claude/skills/mcp-compat-check/SKILL.md) · build or audit one: [`rich-domain-mcp-server`](.claude/skills/rich-domain-mcp-server/SKILL.md) |
| _What people build: skills_ · _personal agents_ · _How it all fits together_ | [Skills: the procedure layer](docs/capability-architecture.md#6--skills-the-procedure-layer) · [A skill is a journey](docs/capability-architecture.md#7--a-skill-is-a-journey) |
| _The analyst's skill, IT's controlled write_ | the human at the right step: [A skill is a journey](docs/capability-architecture.md#7--a-skill-is-a-journey) · the apps in this repo (chart, table, map; the approval form is production only): [MCP Apps](docs/mcp-apps.md) |
| _An AI-native SDLC_ · _When everybody can build_ | [The engineering multiplier](docs/capability-architecture.md#8--the-engineering-multiplier) · where it leads: [the agent-readable company](docs/capability-architecture.md#9--the-agent-readable-company) |
| the lines worth quoting | [Quotes & principles](docs/quotes.md#what-production-taught) |

### VibeKode Utrecht: _Domain knowledge belongs in the MCP server_

The closing slide promised six things. Here they are:

1. **A skill that runs the loop on your server**: builds a new one or audits an existing one,
   every rule linked to the run behind it: [Claude Code](.claude/skills/rich-domain-mcp-server/SKILL.md)
   · [Codex](.codex/skills/rich-domain-mcp-server/SKILL.md)
2. **A check of what each client drops from it**: reads your server's `tools/list` and scores it
   against the measured limits of Claude Code, claude.ai, ChatGPT, Codex and Mistral:
   [Claude Code](.claude/skills/mcp-compat-check/SKILL.md)
   · [Codex](.codex/skills/mcp-compat-check/SKILL.md)
3. **The practitioner paper**: [_The Missing Layer_](https://davidgolverdingen.nl/en/the-missing-layer)
4. **The reference implementation, and the runs behind it**: walked through by WHY / HOW / WHAT in
   [`docs/reference-implementation.md`](docs/reference-implementation.md); every run, with its
   registered prediction, in [`evals/`](evals/README.md). The 3.59 from the opening slide, in
   code: [`bp.overheating`](src/domain/best-building-rules.ts#L290), and
   [how to try it](#try-it-live)
5. **thin, rich and best: three MCP servers on the same public API**: [try it live](#try-it-live)
6. **These slides, as a PDF**: [_Domain knowledge belongs in the MCP server_](talks/domain-knowledge-belongs-in-the-mcp-server-vibekode-2026.pdf)

### MCPCon Europe: _Most MCP servers are empty_

The talk the VibeKode one builds on. Its slides:
[PDF](talks/most-mcp-servers-are-empty-mcpcon-europe-2026.pdf) ·
[slide by slide](talks/most-mcp-servers-are-empty-mcpcon-europe-2026.md), with what the evals
changed since. The skill, the paper, the reference implementation and the servers above are the
ones its closing slide promised.

**What changed since the talk.** The talk said _bound is not the same as delivered_, and marked
the tool description as reaching the model before the call. Four days later the evals showed that
on Claude Code only the first **2,048 characters** of a description arrived, and 74% of the rich
tier's description never did. That line is the host's, and it moves: in September Cowork cut at
4,096 and claude.ai chat not at all ([HD](evals/results/2026-09-27-host-delivery.json)); in October
Claude Code moved its cut to 4,096 (16,384 through tool search) ([CC](evals/results/2026-10-26-claude-code-cut-raised.json));
by November chat and Cowork had merged into one claude.ai at 16,384, and ChatGPT, Codex and Mistral
deliver the whole description ([HD2](evals/results/2026-11-17-host-delivery-retest.json)). The
thesis held; what changed is where the knowledge has to go.

- **`rich` is the server from the talk.** Afterwards only its measured defects were fixed, among
  them a wrong alert removed and one correcting sentence moved inside the cut. The rest is as
  presented.
- **`best` is rebuilt from what the evals found.** Use it as the reference.

## thin → rich → best

**Thin** is the raw API as a tool, with a one-line description and a bare schema. The model reconstructs
the domain itself, and guesses. Level 1 of the talk's ladder, the API wrapper.

**Rich** is the tier from the talk (levels 2–3): long descriptions, typed schemas, curated alerts.
Much better, but most of the description never arrived, and one computed alert was confidently
wrong.

**Best** is what the evals left standing:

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
before its run, every run audited against the server's own call log. Six results that shaped `best`:

- **Wrong is worse than missing.** One plausible line (`EP-1 … Paris Proof: 70 kWh/m²`) made 59 of
  60 answers wrong; one sentence saying the figures are CALCULATED, not MEASURED, took the same
  question from 0/60 to 59/60. ([BT](.claude/skills/rich-domain-mcp-server/references/evidence.md#content--what-to-ship))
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

The VibeKode talk's opening example. Thin returns `temperatuuroverschrijding: 3.59` and nothing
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
  [`overheatingRisk`](src/domain/best-building-rules.ts#L169)
- the rule that renders it, only when the value is there, with its provenance:
  [`bp.overheating`](src/domain/best-building-rules.ts#L290)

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

## Talks

- **Most MCP servers are empty**: [AGNTCon + MCPCon Europe 2026](https://agntconmcpconeu26.sched.com/event/2VmKE)
  · Amsterdam · Sep 17–18 2026 ([slides, PDF](talks/most-mcp-servers-are-empty-mcpcon-europe-2026.pdf)
  · [slide by slide](talks/most-mcp-servers-are-empty-mcpcon-europe-2026.md))
- **Domain knowledge belongs in the MCP server**: [VibeKode Netherlands 2026](https://vibekode.it/agentic-engineering/domain-knowledge-belongs-in-the-mcp-server/)
  · Utrecht · Oct 7 2026 ([slides, PDF](talks/domain-knowledge-belongs-in-the-mcp-server-vibekode-2026.pdf))
- **Adoption is the hard part: 8.5 months of MCP in production at an HVAC company**:
  [Update Conference Prague 2026](https://prague.updateconference.net/en/2026/schedule/adoption-is-the-hard-part-six-months-of-mcp-in-production-at-an-hvac-company)
  · Prague · Nov 12 2026 ([slides, PDF](talks/adoption-is-the-hard-part-update-conference-2026.pdf))

Full, up-to-date list: [davidgolverdingen.nl/en/talks](https://davidgolverdingen.nl/en/talks).

## Who built this, and why

**David Golverdingen**, AI Engineering Lead at Warmtebouw, a 350-person Dutch
mechanical building-services contractor with a small IT team and no AI department.

There, eighteen custom MCP servers run in production (ERP, estimating, BIM, building automation,
energy, tickets, product data), with 114 tools and 8 MCP Apps, used mostly by people who are not
developers. One general-purpose model on top, no agent per domain: _we scaled capabilities, not
agents_.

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

## License

MIT
