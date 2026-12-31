# Changelog — rich-domain-mcp-server

Semantic versions; each release is the git tag `skill-v<version>` in
[DaveGold/mcp-metadata-demo](https://github.com/DaveGold/mcp-metadata-demo). Vendor a tag, not
`main`. A **major** version changes the overlay contract (`overlays.json`); a **minor** adds or
sharpens rules; a **patch** fixes wording, links or tooling. Every change to the skill bumps
`metadata.version` in `SKILL.md` and adds an entry here (CI checks both).

## 1.6.4 — 2026-12-30

Corrects how one result is explained; what to do stays the same.

- **BT no longer blames the misleading line.** `SKILL.md`, `references/audit.md`,
  `references/metadata.md` and `references/evidence.md` said that one plausible line
  (`ep1 … Paris Proof kantoor: 70 kWh/m²`) produced 59 of 60 wrong answers. That line was in place
  both before and after the fix: the added sentence alone took the question from 0/60 to 59/60. In
  Q20, `rich` lost its wrong alert but still did not deliver the sentence, and scored 1/20. The
  missing fact is what the runs support; the effect of the line itself was never isolated.
- "Volume does not hurt. Wrongness does." is replaced by "volume does not hurt. A missing fact does,
  and a wrong line gets repeated."

## 1.6.3 — 2026-12-21

Evidence only; no rule changes.

- `references/evidence.md`: new row **HD4**. On claude.ai, 2 of 9 new chats got every connector's
  server instructions up front, cut at 4,096; the other 7 got them only after the first call, as in
  HD2. The claude.ai row stays "after the first call" as the floor until the split is re-measured.

## 1.6.2 — 2026-12-18

Attribution only; no rule changes.

- `SKILL.md` frontmatter: `metadata` now carries `author`, `source` (this repository) and
  `reference` (_The Missing Layer_), so a copy of the skill installed elsewhere still says where it
  comes from.
- `SKILL.md` ends with an *Attribution* section that names the approach, the paper and the
  reference implementation.

## 1.6.1 — 2026-12-16

Wording only; no rule changes.

- `SKILL.md` frontmatter: the `description` is cut from 1,098 to 1,020 characters, inside the
  1,024 the [Agent Skills specification](https://agentskills.io/specification) allows. Agent
  Plugin clients skip a skill that breaks that limit. The opening clause is tighter, the
  parenthesis on where guidance arrives no longer lists what does not arrive (the body covers
  it), and "decide where discovered knowledge should be written down" is now "decide where
  discovered knowledge belongs". Every trigger phrase is kept.

## 1.6.0 — 2026-12-08

Four rules from production, from the NDC AI Oslo talk. None is measured; each carries a `U` tag
in `evidence.md`.

- `metadata.md` §0: when a field keeps being misread and no name fixes it, remove it [U11].
- `metadata.md` §4: when two fields are misread together, return one derived value that says
  what it is [U9]; a write returns what it changed, so the agent does not read it again [U10].
- `metadata.md` §4: the _compute determinate verdicts_ rule now carries its numbers: 20/20
  against 2/60 [L1], the 31.65 MJ/m³ divisor off by exactly 3.6, opus no better than haiku
  without the constant [L2].

## 1.5.2 — 2026-12-01

Wording only; no rule changes.

- `evidence.md`: the Q29 row had four cells under the five-column header; its status cell is added
  (settled for the provenance check and the verdict flip, direction for which fix each model
  needs).
- The Codex / ChatGPT Work input-schema limit is reworded everywhere it appears (`delivery.md`,
  `SKILL.md`, `audit.md`, `evidence.md`): once the serialized input schema exceeds 5,000 chars,
  ALL parameter describes are dropped, the first included, not only those past char 5,000 [HD]
  [HD2].
- `delivery.md` and the HD2 row: the 2026-11-17 claude.ai values were measured in the web browser
  only; the Claude desktop app's Chat/Cowork surface was not probed.

## 1.5.1 — 2026-11-30

Example corrected. The renamed overheating field in `metadata.md` was
`temperatuuroverschrijding_indicator_eenheidloos`; TOjuli is in kelvin (NTA 8800 §5.7.2), so the
reference implementation now names it `temperatuuroverschrijding_tojuli_k`. The rule [N5] (a name
without a unit gets one invented) is unchanged; the example had the wrong unit. Its threshold was
also an unsourced 1.5; the Bbl limit is 1.2 [Q29].

## 1.5.0 — 2026-11-17

Delivery re-measured on every host [HD2]; budgets sharpened, nothing loosened.

- claude.ai chat and Cowork merged onto a Claude Code harness: descriptions 16,384 through tool
  search, server instructions 4,096 **only after the first call** to the server, no output
  schema, `content` read instead of `structuredContent`. The Cowork column is gone.
- Mistral (Vibe Work and Code) added as its own column: whole description and input schema, no
  server instructions, output schema only on Work.
- ChatGPT Work now gets 512 chars of server instructions; ChatGPT Chat now always gets the output
  schema; Codex CLI 0.165 unchanged and measured on the result channel (both channels).
- `delivery.md` has the 2026-11-17 per-host table with a result-channel column, keeps the
  2026-09-27 table as history, and points at the new delivery probe. New evidence row HD2; HD
  marked partly superseded.

## 1.4.1 — 2026-10-26

Q22b re-run with the alert delivered [Q22d]; no rule changes.

- One experiment build of `best`, the header alert on a rendered table in two channels. haiku 4.5:
  mirrored, the alert arrived in 6/6 runs it fired in, and all 6 re-rendered and fixed the table;
  in `content` only it arrived in 0/2, and neither did. haiku 5.5 is at ceiling on the question.
- The refusal rule stands (a refusal does not depend on delivery or reading); its parenthesis on
  Q22b is replaced by Q22d. New evidence row Q22d.

## 1.4.0 — 2026-10-26

**Description budget raised from 2,048 to 4,096 characters** (working ceiling ~3,600) [CC].

- Claude Code cuts a description sent up front at 4,096 since 2.1.296, and Cowork cuts at 4,096.
  Claude Code updates itself, so the versions that cut at 2,048 are no longer a target, and 2,048
  had become too tight for the before-the-call blocks. Rules: nothing load-bearing past char 4,096;
  most important first, because tool search ranks on the head.
- Claude-only server instructions: ≤ 4,096. For ChatGPT / Codex and all clients they stay ≤ 512.
- Evals that need the old cut set `CLAUDE_CODE_MAX_MCP_DESCRIPTION_LENGTH=2048`.

## 1.3.0 — 2026-10-26

Which result channel reaches the model [Q28].

- **New rule: mirror the result, the same JSON in `structuredContent` and as the `content`
  text.** Each host reads a different channel: Claude Code (2.1.296, 2.1.308) only
  `structuredContent`; claude.ai chat only `content` (`structuredContent` when content is empty);
  ChatGPT Chat both, or only `structuredContent` once an `outputSchema` is declared. No host
  delivered `_meta`; every host delivered an error's text. Probe server, Claude Code read from the
  delivered tool_result, chat hosts 2/2 by fingerprint. Cowork, ChatGPT Work and Codex not run.
- **Q22b withdrawn.** Its alert sat in `content` beside a `structuredContent` echo and never
  arrived; the eval transcripts show the echo in every render result of Q22–Q24. The refusal rule
  stands on Q22c, which now has its mechanism.
- `handlers.md`, `delivery.md` and the SKILL.md table say where the response's meaning must sit.
- The reference implementation follows the rule: `best`'s render tools put `interpretation` first
  in `structuredContent`, before the UI payload, and mirror it as the text.

## 1.2.2 — 2026-10-26

Claude Code's description cut moved [CC]; no rule changes.

- Claude Code cut descriptions and server instructions at 2,048 up to 2.1.294. Since 2.1.296 it
  cuts descriptions sent up front and server instructions at 4,096, and since 2.1.295 a description
  loaded through tool search (the default for MCP tools) at 16,384. Changelog, binary and a live
  probe on 2.1.308 agree. New evidence row CC; Q7 is scoped to the versions it ran on.
- The 2,048 description budget stays, now because it is the strictest cut a client in use applies
  (older Claude Code installs), not because current Claude Code applies it. Cowork still cuts at
  4,096. (Superseded by 1.4.0.)
- `delivery.md` gets a Claude Code 2.1.296+ row, and notes that
  `CLAUDE_CODE_MAX_MCP_DESCRIPTION_LENGTH=2048` reproduces the old cut for an eval that needs it.

## 1.2.1 — 2026-09-29

Wording brought in line with the per-client delivery measurements [HD]; no rule changes.

- The server-instructions budget of 1.2.0 (≤ 512) now also holds in `audit.md`, `evaluation.md`,
  `scaffolding.md`, `metadata.md` and the local overlay template, which still said ≤ 2,048 (or ~900).
  The scaffolding test adds the 5,000-character input-schema check.
- The output schema is scoped per client everywhere: not delivered on Claude Code, Cowork or
  claude.ai chat; delivered on Codex and ChatGPT Work. The HD row in `evidence.md` left out ChatGPT
  Work; the Q11 and IS rows are now scoped to Claude Code and point at HD for the other clients.
- The skill description says "where every target client receives it … not past the host's cut"
  instead of a fixed 2,048.

## 1.2.0 — 2026-09-27

Delivery measured beyond Claude Code [HD].

- **Server instructions: ≤ 512 characters, and nothing load-bearing only there.** ChatGPT cuts
  them at 512; claude.ai chat and ChatGPT Work do not deliver them; Cowork delivers them whole;
  Codex prepends them to every tool description. The old budget (≤ 2,048) was Claude Code's.
- The 2,048-character description budget stays: it is the strictest cut measured. Cowork (web)
  cuts at 4,096; Codex CLI, ChatGPT and claude.ai chat deliver the whole description, often only
  after the model searches for the tool.
- **Budgets by target client:** one table with three columns (Claude only, ChatGPT / Codex only,
  all clients). For all clients: server instructions ≤ 512 with nothing required in them;
  description ≤ 2,048; input schema ≤ 5,000 per tool (Codex and ChatGPT Work drop every describe
  above that hard limit; nesting does not matter); output schema for validation only; the meaning
  of the record in the response. Detail that does not fit goes in a REQUIRED guidance tool, and the
  tool name and first sentence say what the user can do, because claude.ai, Cowork, Codex and
  ChatGPT Work defer tools until the model searches.
- Points to the new `mcp-compat-check` skill, which scores a server's `tools/list` against the
  table per client, statically.
- `best` follows it for the instructions (744 → 492 characters, every line also in a description
  head). Its `render_table` input schema (6,155 characters) is over the 5,000 limit: on Codex and
  ChatGPT Work it arrives without a single describe.

## 1.1.1 — 2026-09-25

Evidence only; no rule changed.

- [Q25] and [Q26b] hold on sonnet (Q27). The when-to-pick lines matter there too, most on a score
  that haiku read right without them.
- [Q26] confirmed at n=10 for the types that were reached (Q26c). The when-to-pick lines showed
  no side effect on other columns or on whether a table is drawn (Q26d).

## 1.1.0 — 2026-09-25

Rules for app (render) tools and their input schemas, each with its evidence row.

- **Size the input schema to what forming the call needs.** It is re-sent every turn for every
  tool. Trim words first; move the shapes only some calls need behind a REQUIRED guidance tool
  [Q25].
- **Guidance is its own tool, not a mode of the tool it guides** [Q25c].
- **When trimming an enum's describe, keep the line on when to pick each value**, keyed on what
  the data is [Q26b].
- **Walk a type with data built for it before cutting it or moving it behind guidance**: absence
  from the logs is not unreachability [Q26].
- Evidence rows Q25, Q25c, Q26 and Q26b; the delivery table's input-schema row gains the cost
  paragraph.

## 1.0.1 — 2026-09-24

- `check-overlays.mjs` also works through a symlinked path.
- Enum guidance keyed on what the data is, and every enum value reachable, as a rule [Q24].

## 1.0.0 — 2026-09-24

- First release as a vendorable package with local overlays at fixed points (overlay contract 1.0).
