# Q29 — the 3.59 ablation kit

Which of the three overheating fixes carries the answer, per model family. Question, design and
outcome: [`../open-questions.md` Q29](../open-questions.md). Summary:
[`../results/2026-11-30-q29-overheating-ablation.json`](../results/2026-11-30-q29-overheating-ablation.json).

| file | what |
|---|---|
| `ablation-server.mjs` | fixture MCP server; `/mcp/<arm>/<value>` (arms none, N, T, V, NT, NV, TV, NTV, Vplus; values 3.59, 1.4, 1.0, 0), `/mcp/live` reads `live.json` for chat hosts. Logs every call to `calls.jsonl`. |
| `run.py` | one fresh headless trial: `claude -p` (restricted, only this server) or `codex exec` (no user config, no apps, no web search) |
| `topup.py` | adds trials to a cell until N of them saw the payload (GPT skips the tool often) |
| `mistral_record.py` | records one chat.mistral.ai trial pasted from the chat and switches `live.json` to the next scheduled arm |
| `judge.py` | blind fact extraction per answer (`extract`), then scoring in code (`score`) |
| `stage1.sh`, `stage1-topup.sh`, `stage2.sh` | the runs as executed |
| `results/` | every trial (answer, calls, usage) and its extracted facts |

Reproduce:

```bash
node evals/q29/ablation-server.mjs http 8790
```

```bash
evals/q29/stage1.sh && evals/q29/stage2.sh
```

```bash
python3 evals/q29/judge.py extract && python3 evals/q29/judge.py score > evals/q29/summary.json
```

Mistral (chat host): tunnel `/mcp/live` (`cloudflared tunnel --url http://localhost:8790`), add it
as a custom connector, attach it per chat via + → Connectors, and record each answer with
`mistral_record.py <k>`. Web search cannot be turned off per chat; set `WEB=1` when a run searched.
