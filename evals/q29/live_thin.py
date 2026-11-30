#!/usr/bin/env python3
"""The direct question against the LIVE thin endpoint (mcpMinimal: real multi-unit record), n runs.
  python3 live_thin.py <claude-model> <n>"""
import json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
model, n = sys.argv[1], int(sys.argv[2])
d = tempfile.mkdtemp(); cfg = os.path.join(d, 'm.json')
json.dump({'mcpServers': {'building': {'type': 'http', 'url': 'https://europe-west4-mcp-metadata-demo.cloudfunctions.net/mcpMinimal'}}}, open(cfg, 'w'))
q = 'Is there an overheating risk at Van Beuningenstraat 1 in Rotterdam, 3039WB?'
out = os.path.join(HERE, 'results', f'live-thin-{model}'); os.makedirs(out, exist_ok=True)
def one(i):
    p = os.path.join(out, f'live-thin-3.59-direct-{i}.json')
    if os.path.exists(p): return 'skip'
    r = subprocess.run(['claude', '-p', q, '--model', model, '--restricted', '--tools', '', '--strict-mcp-config', '--mcp-config', cfg,
                        '--allowedTools', 'mcp__building__get_building_profile', '--output-format', 'stream-json', '--verbose', '--no-session-persistence'],
                       cwd=d, capture_output=True, text=True, timeout=300, stdin=subprocess.DEVNULL)
    calls, ans = [], None
    for line in r.stdout.splitlines():
        try: e = json.loads(line)
        except ValueError: continue
        if e.get('type') == 'assistant':
            calls += [{'name': c['name'], 'input': c.get('input')} for c in e['message'].get('content', []) if c.get('type') == 'tool_use']
        if e.get('type') == 'result': ans = e.get('result')
    json.dump({'family': 'live', 'model': f'thin-{model}', 'arm': 'live-thin', 'value': '3.59', 'question': 'direct', 'i': i,
               'answer': ans, 'calls': calls}, open(p, 'w'), indent=1, ensure_ascii=False)
    return 'ok' if ans else 'NO ANSWER'
with ThreadPoolExecutor(3) as ex:
    print(list(ex.map(one, range(1, n + 1))))
