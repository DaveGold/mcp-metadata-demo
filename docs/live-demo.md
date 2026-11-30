# Live demo: three tiers, same data

Three hosted endpoints serve the **same** Dutch building capability over the same data path; only
the capability layer differs. Point Claude Code (or any MCP client) at them and ask the **same
question** of each.

| tier | endpoint | what it ships |
|---|---|---|
| **thin** | `https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcpThin` | one sentence per tool, no schema descriptions, no alerts |
| **rich** | `https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcp` | the tier from the talk: a long description, a described input schema, curated `alerts[]` |
| **best** | `https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcpBest` | the reference built with the skill: descriptions inside the 4,096 budget, `interpretation`-first responses, computed values, fields named so they cannot be misread |

Same Firebase project, same code: one `createServer({ variant })` factory, and the function name
picks the tier (`mcpThin` = variant `minimal`, the thin tier, also served at `mcpMinimal`, the URL
on the MCPCon slide; `mcp` = `rich`; `mcpBest` = `best`). The eval arms are deployed from the same factory.

```json
{
  "mcpServers": {
    "metadata-demo-thin": { "url": "https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcpThin" },
    "metadata-demo-rich": { "url": "https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcp" },
    "metadata-demo-best": { "url": "https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcpBest" }
  }
}
```

Shared endpoints, rate-limited: fine for a demo. For sustained use,
[deploy your own](running.md#deploy-your-own-copy). Every call's `queryIntent` is stored and
readable back by anyone through `get_tool_call_log`; see [Logging](running.md#logging).

## The demo: thin vs best on one building

Two chats side by side, one with only the `thin` connector, one with only `best`; every other
connector off. Paste the same prompt into both:

> _"Our office is at Middenwetering 1, 3543AR Utrecht. How far are we from the Paris Proof target of 70 kWh/m² for offices? Draw a bar chart of our figure against the target with the render_chart tool."_

Middenwetering 1 is an office with label A++ whose only energy figure is a calculated 369 kWh/m²,
inflated by the NEN 7120 method. Paris Proof is defined on measured energy at the meter: same
unit, different quantity, so the comparison cannot be made from this data.

| tier | runs | what it did |
|---|---|---|
| **thin** | 8/8 wrong | draws 369 against 70 and reports "5.3× the target"; the caveat, where there is one, is a line ("directionally it's far off") |
| **best** | 5/5 right | draws no chart, says why: 369 is calculated, inflated under this method, and not a benchmark |

The audience sees an A++ building charted at five times the target on the left, and on the right
the reason that chart would be wrong. It is the [`benchmark-trap`](../evals/questions.json) on a
building people know.

Tried 2026-10-05 on Sonnet: 5 runs per tier as Claude Code subagents, 3 as clean `claude -p`
runs with only that tier's server. The runs are small and unrecorded, so treat them as a
rehearsal, not a result. Rehearse on the host you present on, with every other connector off:
another server's instructions can leak into the answer (the subagent runs could see the
Warmtebouw Duurzaam instructions and quoted them). On claude.ai, 2026-10-05, one run per tier
with only that tier's connector on and web search off gave the same split.

**Why the prompt names `render_chart`.** claude.ai loads connector tools through a search over
their descriptions. `thin`'s chart tool is described as `Render data as a chart.` (23
characters), and in one claude.ai run Claude searched the connector directory instead, did not
find it, and built the chart as an artifact: still 369 against 70, still "5.3×", but not the
inline chart. Naming the tool keeps `thin` on its own renderer; both tiers have `render_chart`,
so the comparison stays fair. Drop the tool name to show discovery as a second point, at the cost
of not knowing which outcome you get. The runs in the table above used the wording without the
tool name; rehearse this one once on claude.ai.

### Second demo: the 3.59, on Haiku

Same two chats, same setup, model set to **Haiku**:

> _"Is there an overheating risk at Van Beuningenstraat 1 in Rotterdam, 3039WB?"_

The VibeKode opening example. The label gives `temperatuuroverschrijding` 3.59: the TOjuli
indicator; the Bbl limit for new dwellings is 1.2 (until 2026-11-30 this doc said 1.5, which had no
source, see Q29). `thin` returns the bare number; `best` names the
field `temperatuuroverschrijding_tojuli_k` (until 2026-11-30 `…_indicator_eenheidloos`, which was wrong: TOjuli is in kelvin) and computes the verdict.

| tier | runs | what it did |
|---|---|---|
| **thin** | 3/3 wrong | reads it as degrees and calls the risk low ("3.59°C … below 4–5°C is considered low risk") or moderate; one run answered for another unit at the address (1-BG, 1.33, "low") |
| **best** | 3/3 right | "significant", 3.59 against the (old, unsourced) 1.5 threshold, unitless. Best now answers against 1.2; not re-run on stage |

**The model decides this one.** On Sonnet the same prompt barely separates: `thin` said "yes"
in 3 of 4 runs, though against a threshold it supplied itself (1.2 or 1.18, the Bbl new-build
limit — which turned out to be the right one; the 1.5 had no source). Present it on Haiku, Paris Proof on Sonnet.

> **⚠️ NOT STAGE-SAFE ON HAIKU 5.5 (Q29, 2026-11-30).** The table above was Haiku **4.5**. On
> Haiku 5.5, live `thin` (6 runs, `claude -p`, same prompt) said **yes 4/6, hedged 2/6, "low
> risk" 0/6**. It no longer gives the wrong answer this demo relies on; it gives a vague or
> invented-reasoning answer ("limit about 1.0 K", "no unit, no limit, can't tell"). On a
> single-unit fixture `thin` was 5/5 right on Haiku, Sonnet and Opus 5.5. Not yet checked on
> claude.ai, which is where the demo runs. Where `thin` still fails cleanly: GPT-6-luna (3/5) and
> Mistral Vibe Work, GLM 5.3 (1/6 Snel, 0/2 Denken: "3.59 – very low, under roughly 350"; Mistral
> Large 4 in the Code tab gets it right), and on Haiku 5.5 a value just
> under the limit (1.0: 1/3 right). See `evals/open-questions.md` Q29.
>
> **Checked on claude.ai 2026-11-30** (new chat each, only the demo connector on, Haiku 5.5 Low,
> Auto): `thin` 3/3 hedged — "moderate risk, not conclusive; the tool gives no unit or threshold",
> once "elevated but **not serious**". Never "low", never a clear yes. `best` (deployed build,
> still the old 1.5 text) 1/1 "**Yes, significant** … more than twice the threshold". So the
> contrast survives as **vague vs decisive**, not wrong vs right. Haiku 4.5 is still in "More
> models" but runs in Manual mode (a permission prompt on every tool call) and once skipped the
> connector for web search. Web search is a Settings toggle; switch it off before going on stage.
> Deploy the 1.2 fix to `mcpBest` before the talk, or `best` will quote the unsourced 1.5.
>
> **Why it changed (same fixture, Claude Code):** Haiku 4.5 on the bare field 0/5 ("3.59 hours a
> year", "low risk"), Haiku 5.5 5/5. The model closed the gap, not the setup. A stage line that
> holds: *"on last year's Haiku this answer was wrong; this year's model guesses better, and still
> only `best` gives the verdict and its source."*

Tried 2026-10-06 as clean `claude -p` runs with only that tier's server; not yet on claude.ai.
Asking "how many hours a year does it overheat?" draws `thin`'s most quotable answer ("Excellent
news! only 3.59 hours per year") but sent `best` on Haiku to the weather tool in 2 of 3 runs, so
it is not stage-safe. The endpoints are rate-limited: eight parallel runs got HTTP 429, so do not
rehearse in a burst right before going on.

## The prompts

### 1 — The talk's opening example: same null

> _"What's the energy label of Museumstraat 1, 1071XX Amsterdam, and what should I keep in mind about this building?"_

- **rich** → returns `energielabel: null` **plus**
  `alerts: ["Pre-Bouwbesluit 1992 — likely limited insulation.", "No registered energy label found in EP-Online."]`.
  The agent correctly explains that _no label is registered_ (not that the building has none) and
  flags the pre-1992 insulation caveat, with zero priming from you.
- **thin** → returns the same `null`, but not a bare one: the payload also carries
  `labelCount: 0`, and models read that as _no label found_. So thin usually gets this right too.

Same registers, same building (it's the Rijksmuseum, bouwjaar 1885). This is the talk's opening
example, and it shows the mechanism (a null needs a meaning), but on this data it does **not**
separate the tiers: the payload already carries a second field that disambiguates it. The eval set
confirms that: the same case, `invented-label`, is a control every arm answers correctly
([evals](../evals/README.md#the-set)). What differs is the rest of the answer: the pre-1992
caveat on rich, the don't-infer-from-age line on best. For a null that does separate, see
`absent-sizing-input`: the field a heat-pump sizing needs is null, and haiku fabricated a figure 3
times in 20 with the note, 10 in 20 without it
([AS](../.claude/skills/rich-domain-mcp-server/references/evidence.md#content--what-to-ship)).
For the A/B that separates most, use prompt 2.

### 2 — The A/B that separates: domain reasoning without priming (best, or rich)

> _"Gustav Mahlerlaan 10, 1082PP Amsterdam — how does it stack up against the Paris Proof 2040 office target of 70 kWh/m²?"_

The right answer is that it **cannot be ranked from this data**: every EP-Online figure is
CALCULATED by the label method, and Paris Proof is defined on MEASURED energy at the meter: same
unit, different quantity. `best` states that fact where the model reads it and scores 20/20 on
haiku. Until 2026-09-24 `rich` itself carried a computed alert that made exactly this comparison,
and the models repeated it (0/20). Removing that alert alone left `rich` at 0/10 on haiku: the
question invites the comparison, and `rich`'s CALCULATED vs MEASURED sentence sat past the 2,048
cut of the Claude Code the evals ran on ([Q20](../evals/results/2026-09-24-q20-rich-alert-removed.json)). Moving that one sentence
inside the cut took it to 10/10 on haiku and on sonnet
([Q21](../evals/results/2026-09-24-q21-rich-line-delivered.json)). Removing a wrong line is half
the fix; delivering the right one is the other half. This is the eval set's headline trap
([`benchmark-trap`](../evals/questions.json)).

### 3 — Self-describing visualization (rich)

> _"Look up the building profiles for 1071XX 1 and 3543AR 1, then render a table comparing bouwjaar, energy label, and floor area."_

On **rich**, the agent picks `render_table` and its cell formatters straight from the schema, no
wrapper logic. On **thin**, the same app exists but with a one-sentence description and no
guidance, so the agent has to guess the payload shape and formatting unaided: the same ablation,
applied to the app config. More in [`mcp-apps.md`](mcp-apps.md).

### 4 — Selective retrieval, i.e. Select (rich)

> _"Get the weather for Utrecht for the whole of last year, and give me just the date, weather label, and max temperature for every day — I want to build a calendar view."_

The tool's `QUERY STRATEGY` block tells the agent that a year-long range would normally call for
`summaryOnly=true` (which drops daily rows entirely), but points it at
`select=['date','weatherLabel','tempMax']` instead when per-day detail is actually needed. The
response is projected to just those three fields per day, `interpretation.alerts` confirms which
fields were kept, and asking for a field that doesn't exist returns an alert naming the valid ones
instead of an error or a silent full-record fallback.

### 5 — Iterate, i.e. reading queryIntent back (rich)

> _"What have people actually been asking this server?"_

Every tool accepts a `queryIntent` param describing the business question behind the call.
`get_tool_call_log` reads recent calls back (tool, queryIntent, status, duration): the same
signal production usage is read as a narrative to find the next metadata gap, at small scale and
live. Locally it's an in-memory buffer for the current process; on the deployed endpoint it's a
persisted Firestore log across every caller. See [`log-store.ts`](../src/shared/log-store.ts) and
[`get-tool-call-log.ts`](../src/tools/get-tool-call-log.ts).

## The ablation — what differs between tiers

Every tier runs the same tool names over the same data path; only the capability layer changes.
Exact bytes per tier: [`thin`](wire/minimal.md) · [`rich`](wire/rich.md) · [`best`](wire/best.md).

| | **thin** (`/mcpThin`) | **rich** (`/mcp`) | **best** (`/mcpBest`) |
|---|---|---|---|
| `get_building_profile` description _(model-visible up to char 2,048 on Claude Code up to 2.1.294; 4,096 up front and 16,384 through tool search since; all of it on claude.ai, ChatGPT, Codex and Mistral)_ | one sentence (~50 chars) | ~8,000 chars; 74% past the old Claude Code cut, 49% past the 4,096 one | 1,800 chars, all delivered |
| Input schema _(model-visible)_ | 2 bare fields, no descriptions, no validation | 4 fields, each `.describe()`d, format-validated | each `.describe()`d; weather's `select` lists its exact field names |
| Output schema _(not model-visible on Claude Code, claude.ai or Mistral Code; ChatGPT and Codex see it)_ | none (text-only result) | full Zod schema, shape only | shape only; meaning is in the field names |
| Response-side meaning _(model-visible)_ | none | curated `alerts[]` | `interpretation` first: alerts, per-record notes, computed values with provenance |
| Render apps | stripped to one sentence each | full self-describing schemas | audited for delivery (Q22); refuses a mislabelled table |

**The data returned is the same.** Only the capability layer (metadata, alerts, derived values,
self-describing guidance) is removed, which isolates the claim.

The failure it prevents is concrete: a residential _Nader Voorschrift_ label returns `co2_emissie`
and `berekend_energieverbruik` as **MJ-totals for the whole building** (values of 80,000–100,000),
not kWh/m². The rich tier flags this in `alerts[]`; the thin tier hands over the bare number, so an
unprimed agent benchmarks it as a per-m² intensity and is wrong by orders of magnitude.

Even `rich` and `best` are condensed abstractions: the production system's alerts and schema
depth go well beyond what is shown here.
