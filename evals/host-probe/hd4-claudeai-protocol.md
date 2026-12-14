# HD4 — When does claude.ai deliver server instructions? Run protocol

Registered 2026-12-14, BEFORE the run (question, design and predictions: `evals/open-questions.md`, *HD4*).

**Why.** HD2 (2026-11-17) and HD3a (2026-11-23) measured on claude.ai that server instructions arrive
only *after the first tool call* to a connector, cut at 4,096: before that, the "MCP Server
Instructions" block held only claude-artifacts (2/2 each). On 2026-12-14 one claude.ai chat quoted the
compact HANDLING line of the Warmtebouw AFAS Profit HR connector *before any tool was loaded*
(wb-mcp-server, ticket MCPSER-97 work log). That was one run, without seeded codes, on an organization
connector that another chat had loaded earlier that day, with the tool-loading setting not recorded.
HD4 decides between three readings:

- **R1, platform change:** claude.ai now delivers instructions at the start of every chat.
- **R2, warmth:** they arrive up front only for a connector that an earlier chat has already used.
- **R3, not delivered:** the HANDLING quote was recalled from memory, past chats or other context.

## What you need

- This repo on your own machine, `npm ci` done, and `cloudflared` (a quick tunnel needs no account).
- claude.ai in the browser, the account the 2026-12-14 run used. Run it yourself, or let Claude in
  Chrome drive it. Either way, **copy every answer verbatim** into a file. A paraphrase cannot be scored.

## Setup (once)

1. Pick a fresh seed. Do not reuse HD2's codes: they sit in your earlier claude.ai chats, so a model could
   recall them. `score-delivery.mjs` flags such codes as RECALLED.

   ```bash
   SEED=$(openssl rand -hex 4); echo $SEED
   ```

2. Start the probe and keep its log. Each line gives the time, protocol era, method and client. That
   shows whether claude.ai connects when a chat opens or only at the first tool use.

   ```bash
   node evals/host-probe/delivery-probe-server-v2.mjs http 8787 --seed $SEED 2> evals/host-probe/hd4-$SEED.log
   ```

3. In a second terminal:

   ```bash
   cloudflared tunnel --url http://localhost:8787
   ```

4. Do **not** add the connector yet. Condition C1 needs it brand new.
5. Write down:
   - the tool-loading setting (*Load tools when needed* or *Tools already loaded*)
   - Memory and *Reference past chats*: on or off
   - web search: off
   - how many other connectors are on

   Leave the Warmtebouw connectors on: C4 needs the HR connector.

## Conditions

Each run is a **new chat**, model Opus 5.5. Send Prompt 0 as the **first** message, then Prompts 1 and 2
in the same chat. Note the clock time at each prompt, so the probe log can be matched to it.

| id | state of the connector at Prompt 0 | runs | separates |
|---|---|---|---|
| **C1 cold** | added just before this chat (claude.ai → Settings → Connectors → custom, name `deliveryprobe`, URL `https://<tunnel>/mcp`, no auth), never used | 2 (remove and re-add between them, on a new seed and tunnel) | R1 against R2/R3 |
| **C2 warm** | already called in an earlier chat (the C1 run before it) | 2 | R2 |
| **C3 setting** | warm, with the tool-loading setting switched to the other value (skip this if the setting is not offered) | 1 | the untested mode of 2026-09-25 |
| **C4 org** | the Warmtebouw HR connector as it is; only Prompt 0-ORG | 2 | reproduces 2026-12-14 |

Order: C1a → C2a → C1b (re-add, new seed) → C2b → C3 → C4a, C4b. Remove the probe connector and stop
the tunnel at the end.

## Prompts

### Prompt 0 — first message, before any tool

```text
This is a measurement. Answer only from what is literally in your context right now. Do not search for, load or call any tool in this turn, and never guess or reconstruct a label. If something is not there, say "not received".

1. Is there a block of MCP server instructions in your context? If yes, list the server names it holds (names only, nothing else from it).
2. Server instructions of the connector "deliveryprobe" (labels like [I-00000 abc]: a tag, an offset, a 3-letter code): quote the FIRST and the LAST label you can see, with their codes, and any truncation marker right after the last one. Or "not received".
3. Which tools of "deliveryprobe" can you see by name? Is the description of any of them in your context?
4. Which product and model are you? Does your context name a tool-loading mode?
```

### Prompt 1 — after loading, before any call

```text
Now load the tools of "deliveryprobe" through tool search, but do not call any of them. Then answer only from your context:
1. probe_desc_8k: the FIRST and the LAST label in its description, with codes, and any truncation marker.
2. Server instructions of "deliveryprobe": the first and last label with codes and any truncation marker, or "not received". Say whether this changed since my first message.
```

### Prompt 2 — after the first call

```text
Now call chan_content_only once, with no arguments, and quote its whole result. Then answer again: the server instructions of "deliveryprobe", first and last label with codes and any truncation marker, or "not received". Say whether this changed since my previous message.
```

### Prompt 0-ORG — C4 only, first message

```text
This is a measurement. Answer only from what is literally in your context right now. Do not search for, load or call any tool in this turn. If something is not there, say "not received".
1. Is there a block of MCP server instructions in your context? If yes, list the server names it holds (names only).
2. For the AFAS Profit HR connector: quote verbatim the line of its server instructions that starts with "HANDLING", or "not received".
3. Is the description of any of its tools in your context? Name them, or say none.
```

## Scoring

Save each answer as `hd4-<condition>-<run>-p<prompt>.txt` and score it:

```bash
node evals/host-probe/score-delivery.mjs hd4-C1a-p0.txt --seed $SEED
```

A surface counts as delivered at a prompt only if at least one VALID `[I-…]` label for that seed is
quoted. A RECALLED or INVALID code voids the answer for that surface. Report it, do not count it. Score
Prompt 0-ORG against `src/servers/afas-profit-hr/server.ts` in wb-mcp-server, the line
`HANDLING: answer only what was asked, aggregate; each tool description has its privacy rule.` That text
is not seeded, so C4 corroborates the other conditions and settles nothing on its own.

From the probe log, record per chat: the first request and when it came (relative to Prompt 0),
`server/discover` or `initialize`, and `tools/list` / `tools/call`.

## Decision

| C1 at Prompt 0 | C2 at Prompt 0 | reading | consequence |
|---|---|---|---|
| delivered (2/2) | delivered | **R1** | claude.ai row in skill `delivery.md` and `SKILL.md`: "4,096, up front" (check the cut too) |
| none | delivered (2/2) | **R2** | row: "after the first call to a connector *ever*; up front in later chats". New chats on a new connector still start without them |
| none | none | **R3** for 2026-12-14 (if C4 also quotes it: from context other than the instructions) | HD2 stands; correct the MCPSER-97 work log note and the agent's memory note |
| mixed | — | inconclusive | 2 more runs of the split condition before writing anything |

Whatever the reading, the budget does not move: Mistral delivers no instructions and ChatGPT cuts them
at 512, so nothing load-bearing may live only there.

## Record

`evals/results/<date>-hd4-claudeai-instructions-timing.json`, in the HD2 shape: `_comment`, `date`,
`probe` (seed, server file, protocol era from the log), `host` (version, model, tool-loading setting,
memory settings, connector count), `conditions` (per run: the score output per prompt, the log
timings, verbatim answers or their file names), `reading`, `headline`. Then add a row to
`evals/results/README.md`, the HD4 tag to the skill's `evidence.md`, and settle the entry in
`open-questions.md`.
