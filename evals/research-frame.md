# Research frame — where domain knowledge should become model-visible

> **Added 2026-09-22.** This file says **why the questions in
> [`open-questions.md`](open-questions.md) are the questions**. That file is the
> register: one section per experiment, prediction written before the run, result
> written after. This one is the map it is drawn on — the axes, the coverage, and the
> principles still to be falsified.
>
> Source: *If Domain Knowledge Belongs in the Response* (working draft, 2026-09-22),
> the follow-up note to [*The Missing Layer*](https://davidgolverdingen.nl/en/the-missing-layer).
> Where the draft and `results/` disagree, `results/` wins and this file says so.

## The objective, stated so it can fail

The goal is **not** to show that response metadata beats tool descriptions. It is to
find out whether the effectiveness of domain knowledge is a function of:

| axis | the question it asks |
|---|---|
| **channel** | tool definition, guidance response, output schema, or final tool result? |
| **timing** | before tool selection, during operation, or during post-tool interpretation? |
| **distance** | how far does the knowledge sit from the data and from the final reasoning step? |
| **conditionality** | is the knowledge globally true, or does it depend on the returned instance? |
| **addressability** | is it explicitly bound to the fields it explains, or merely adjacent to them? |
| **activation** | does the model evaluate the domain condition, or does the server resolve it first? |

The intended output is an evidence-backed answer to **when, where and how domain
knowledge should become model-visible in an MCP interaction** — not a recommendation to
write more of it.

### The distinction the whole frame turns on

> **Protocol-visible knowledge is not necessarily model-effective knowledge.**

A server can expose every rule the caller needs and still produce bad behaviour, because
it exposed them through the wrong surface at the wrong moment. That makes **placement an
architectural concern**, not a style question — and it means an experiment must inspect
the **actual model-facing context** wherever it can, instead of inferring visibility from
what exists in the MCP protocol objects. Q7 is that inspection, and nothing in this file
about "the description weakened" is safe to quote until Q7 lands.

> **Q7 landed on 2026-09-22 and proved this paragraph right in the bluntest way.** The
> host (Claude Code up to 2.1.294) sends only the first 2,048 characters of each MCP tool description. So 70–72% of the
> `words` / `rich` prose, which exists in the protocol objects, was never in the model's
> context. Protocol-visible and model-effective were different on every run here. See
> [`results/2026-09-22-q7-description-truncation.json`](results/2026-09-22-q7-description-truncation.json).

## Coverage — what the six axes have and have not been tested on

| axis | tested by | status |
|---|---|---|
| channel | **Q1** (description vs response, byte-identical) · **Q1b** · **Q15 / Q15b** | **Answered 2026-09-23: delivery, not channel.** Q1's 4/30 vs 29/30 was undelivered vs delivered (Q7). With the sentence delivered in both channels, they tie: 20/20 vs 20/20 at the default cap (line inside the cut) and with the cap raised (whole block). Haiku, one question. **Replicated on a second data domain (Q12, weather):** sonnet 10/20 vs 10/20 from a 3/20 no-rule baseline. haiku, however, applied neither copy of a rule that required fetching more data. |
| channel | **Q8** (bootstrap/guidance call) · **Q11** (`outputSchema`) | **Q8 answered 2026-09-23: the guidance call works when it is made, and whether it is made depends on the model.** sonnet 10/10 called and 10/10 correct; haiku 0/10 called and 0/10 route-correct. **Q11's main half answered by accounting (2026-09-23): `outputSchema` is not in the model-facing request on Claude Code** — a 7,659-char schema difference shows up as +181–336 tokens. |
| timing | **Q7** (is the description still present post-tool?) | **Answered 2026-09-22.** Yes: definitions are re-sent every request. But the description is cut to its first 2,048 chars on every request. |
| distance | **Q9** (position within a response; turns between guidance and data) | **Distance answered 2026-09-23: flat** — a recipe fetched once was applied 10/10, 10/10, 9/10 at 0, 1 and 3 intervening quarterly weather calls (up to ~62k chars; haiku). **Position not measured at scale.** Host limit found on the way: a tool result over ~25k tokens is replaced by a file notice, and its guidance with it. |
| conditionality | **Q2** (prune the block to the record) | **Answered: free, not cheap.** −67% of the block, 0 answers changed, −4.8% tokens. |
| conditionality | **Q5** (does irrelevant metadata cost?) | **Answered: yes, at list price.** +1,172 tokens on a question the alerts do not answer. |
| addressability | **Q10** (`relates_to_fields` / `triggered_by`) | **Answered 2026-09-23 (reopened): not a lever for haiku.** Same sentence, delivered in the response, as prose / `relates_to_fields` / plus a computed `triggered_by`: 1 / 0 / 1 of 20 on the single-quarter rule, 11 / 14 / 14 on the area rule. Its old prior (Q6) was absence (RB2: delivered, the glossary gives 20/20). |
| activation | server-side alerts vs prose (readable ladder) · **Q4** | **Partly answered.** Computed values: 78/78, identical on all three models — and the worst failure mode in the repo. |

Two axes the draft treats as one and this repo has had to split:

- **Fact vs instruction** (Q4). Opus named the calculated-vs-measured trap 7 times in 10
  and returned the forbidden verdict 10 times in 10. Knowing what a field *means* is not
  the same intervention as being told what to *say*.
- **Prose vs naming** (Q6). Neither carried it. The threshold sentence was present,
  explicit and ignored in `words` (2 of 7); renaming the field to a neutral code scored
  **0 of 7**, because the model then lost the field entirely. *Put interpretation next to
  the thing being interpreted* was tested here and **the interpretation was read and not
  used** — the indicated fix was server-side computation, not better placement.

## The layered model being tested

Not a conclusion. The hypothesis the axes above are meant to break.

| stage | surface | what belongs there | this repo's evidence |
|---|---|---|---|
| **WHEN** | tool description | what the capability does, when to pick it, stable preconditions | **Only the first 2,048 chars arrive on Claude Code (Q7).** Q1's 4/30 was text past that cut. Inside it, a domain line is applied as often as in the response: 20/20 = 20/20 (Q15); uncut, `words` 20/20 (Q15b) and `schema` 1/10 → `words` 10/10 (RB3) |
| **INPUT** | input schema | valid inputs, required fields, formats | `thin` 0/18 → `schema` 18/18 where the call cannot be *expressed* without the parameter; ≈0 elsewhere. Input schemas ARE delivered; the `select` field list there is load-bearing for haiku (2/10 without it, sonnet 8/10 guessing from the question; Q11) |
| **HOW** | guidance / bootstrap response | parameter strategy, sequencing, recipes, examples | **Works when the call is made (Q8):** sonnet made it 10/10 and was 10/10. Whether it is made depends on the pointer's wording: haiku 0/10 behind a hint, 10/10 behind *"REQUIRED: … before any lookup"* or as its own tool (Q8b) |
| **CONTRACT** | output schema | types, units, stable field meaning, invariants | **Not delivered on Claude Code (Q11, by accounting):** a 7,659-char schema difference costs +181–336 tokens. Stable meaning placed here never reaches the model; keep it canonical for the server, and project it into the description head or the response |
| **WHAT** | returned data | the instance, **and the data a rule needs** | **Ship the data a rule depends on (Q16, Q16b):** a server-computed reference period took haiku 2/20 → 15/20. It also cut sonnet's and opus's calls by ~87% and wall time by ~3/4, with the answer converging. A result over ~25k tokens is replaced by a file notice (Q9) |
| **MEANING** | runtime projection in the response | activated conditional interpretation, cross-field semantics, caveats | Delivered here it works (Q13/Q14: 20/20; one line suffices), and it ties a delivered description (Q15). Q2: pruning is free · Q5: irrelevant projection is charged in full · **the form does not matter** (Q10: prose = `relates_to_fields` = computed trigger) · **volume does not matter up to 100 rules** (Q17) |

Compact form, as originally written, to be falsified rather than quoted:

> Discover with the description. Operate with guidance. Define stable meaning in the
> schema. Interpret the instance in the response.

**Where it stands (2026-09-23):**
- *"Define stable meaning in the schema"* is **falsified on this host**: the output schema is
  not delivered (Q11).
- *"Discover with the description"* holds, but only for its first 2,048 characters (Q7).
- *"Operate with guidance"* holds only if the pointer to that guidance is an instruction
  (Q8b).

Revised form:

> **Discover with the first 2,048 characters. Operate with guidance you REQUIRE to be
> fetched. Ship the data your rules need. Interpret the instance in the response. Record
> why each rule exists, for whoever improves the server.**

## The token hypothesis

The claim is not that richer responses are better. It is that the right unit is:

```text
domain-knowledge tokens per correct answer
```

A domain may hold hundreds of rules while one response needs four. If semantics are
projected at the point of use, domain richness can scale without proportional context
growth.

**What the runs say so far, and it is not a clean win:**

- Pruning the interpretation block to the record is **free** — no accuracy cost — but the
  block is ~2% of a ~38,000-token run, so the saving is not worth having on its own
  (Q2). The case for conditional projection is structural, not economic.
- Metadata that **answers the question being asked** can pay for itself several times
  over: `rich` ran 594 tokens *cheaper* than `words` on `gas-estimate` despite ~378
  tokens more input per call, because the model had less to work out (Q3).
- Metadata that is merely present and irrelevant is **charged at list price on every
  turn**: +1,172 tokens on `overheating` (Q5).

So the efficiency argument for projection is real, and it is about **relevance**, not
about size. That is a sharper claim than the draft makes.

**And there is a counterweight the draft does not have, added 2026-09-22.** Everywhere
measured so far, pruning was free — which is why *project only what is relevant* reads as
costless. `get_weather_context`'s `select` is the first case where **projection is the
mechanism of the error**: a model told to keep the response small drops `tempMax`, or
picks `hdd` over `weightedHdd`, and returns a well-formed answer with no alert and a wrong
conclusion. Nothing in the response distinguishes it from a correct one.

That puts a condition on principle 8. Projecting away what the *server* knows is
irrelevant is safe; letting the *caller* project on a guess about what matters is not —
and the caller can only avoid the guess if it knows what the fields mean before it
chooses. Questions `select-hides-the-evidence` and `select-wrong-degree-day` in
`questions-weather.json` measure it; see `open-questions.md` Q11.

## Candidate design principles, with status

The draft lists eight principles to falsify. Here is where each one actually stands in
`results/`. **Three are in trouble.**

| # | principle | status |
|---|---|---|
| 1 | Descriptions are for capability discovery | **Falsified as an exclusive rule** (Q15) — a domain sentence inside the first 2,048 chars was applied 20/20, the same as in the response. What holds: on this host a description only carries its first 2,048 chars, so anything past that must go elsewhere. |
| 2 | Guidance is for operating the capability | **Supported, if the pointer is an instruction** (Q8, Q8b): a guidance call delivers as well as the response when it is made. Behind a soft pointer haiku never made it (0/10); behind "REQUIRED: …" or as its own tool, 10/10, every caller correct. |
| 3 | Output schemas are the canonical home for stable output semantics | **Not deliverable on Claude Code** (Q11, by accounting): `outputSchema` never reaches the model there. It can be canonical for the SERVER; anything the model needs must be projected into the description's first 2,048 chars or the response. |
| 4 | Responses are for interpreting returned instances | **Supported as a robust default, not as a better channel** — Q1's 29/30 was against an undelivered description (Q7), and a delivered description ties it (Q15/Q15b). The response is host-independent and can be conditional on the record. |
| 5 | Data-dependent semantics should travel with the data | **Supported structurally, not economically** (Q2: free, not cheap) |
| 6 | Domain knowledge should be addressable to the fields it explains | **Not supported on haiku (Q10):** addressing and a computed trigger moved nothing where prose failed, and +3 (noise) where it half-worked. The old counter-signal (Q6) was absence. **What did move it (Q16):** shipping the DATA the rule needs, 2 → 15 of 20. **At scale (Q17)** one relevant rule among 100 was found as easily as alone, on haiku and sonnet: no dilution, so addressing has nothing to recover at runtime. **Nor at design time (Q18, sonnet + opus):** an improving agent found the rule a failing trace points at, the rules a schema change orphans, and the fields with no semantics as well from today's prose (99–100%) as from `relates_to_fields` records. Only **provenance** changed anything: the agent then cited why the rule exists, 16/16 against 0/16. **Falsified as a requirement at this scale; field lists remain useful for projection and for links the prose leaves implicit.** |
| 7 | Resolve conditional domain logic server-side | **Strongest effect; a wrong verdict is repeated.** 78/78 when right. Models repeated `rich`'s wrong Paris Proof alert (Q19), but removing it was not enough: 1/20 right until the missing fact was delivered (Q20, Q21). _(Corrected 2026-12-30: this row credited a computed line with 59 of 60 wrong answers. That run had a prose line, which stayed in place when the added sentence fixed the question.)_ |
| 8 | Project only the semantics relevant to the current response and intent | **Supported on cost** (Q5), **null on accuracy** (Q2). **Caller-side projection measured (Q11):** no run silently dropped the field the conclusion needed (0/40 chose `tempMean`). The failures were elsewhere. A weak model that cannot name the fields claims they do not exist (haiku 5/8). A strong model with the right fields misreads the threshold (sonnet 0/20). |

### The rule that outranks all eight

> **Volume does not hurt. A missing fact does.**

The largest single effect measured anywhere in `results/` is one added sentence: 0/60 → 59/60.
_(Corrected 2026-12-30; this read "Wrongness does" and called the effect a defect.)_
See *Design guidance* in [`open-questions.md`](open-questions.md).

## Claim boundaries

What can be said today, and nothing wider:

> **In the evaluated record-conditional task, the same domain guidance was applied when
> it reached the model, whichever channel carried it. On the Claude Code these runs used
> (2.1.275–2.1.280) a tool description reached the model only up to character 2,048; guidance
> past that point was never applied because it never arrived.** Since 2.1.296 the cut is 4,096,
> or 16,384 through tool search ([CC](results/2026-10-26-claude-code-cut-raised.json)). (Until 2026-09-23 this read "far more effective
> when delivered with the tool result". Q15/Q15b withdrew that.)

Still hypotheses, and to be written as hypotheses:

- that all interpretation data belongs in responses;
- ~~that response placement beats descriptions in general~~ — tested and not supported on
  haiku once both channels deliver (Q15/Q15b);
- that end-of-response placement wins, and that recency is why (Q9);
- that `outputSchema` semantics are ineffective in all MCP hosts (Q11);
- that `relates_to_fields` improves attention routing (Q10);
- that the layered WHEN/HOW/CONTRACT/WHAT/MEANING split is both more accurate and more
  token-efficient;
- that progressive projection scales as the domain grows.

And the standing caveat on every number in `results/`: **the same party wrote the
metadata, the questions, the ground truth and the scoring.** One domain, one host, one
model family, n=10.

The strongest version of this work finds not only where the architecture wins, but
**where it stops helping or turns harmful** — which so far is: a wrong computed value,
a value whose name overrides the sentence explaining it, and metadata that answers a
question nobody asked.
