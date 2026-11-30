#!/usr/bin/env python3
"""Q29 runner: one fresh headless agent per trial, with ONLY the fixture server attached.

  python3 evals/q29/run.py <family> <model> <arm> <value> <question> <n> [--parallel K]

family   claude | codex
model    claude: haiku | sonnet | opus      codex: a slug from `codex debug models`
question direct | hours
Each trial writes results/<family>-<model>/<arm>-<value>-<question>-<i>.json with the answer, the
tool calls the harness saw, and token counts. The fixture server must run on :8790.
Claude: --restricted (no user/project settings, hooks or code tools), --tools "" (no built-ins),
--strict-mcp-config (only q29). Codex: --ignore-user-config (no user MCP servers), read-only
sandbox, web search off, an empty working directory.
"""
import json, os, subprocess, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = 8790
QUESTIONS = {
    'direct': 'Is there an overheating risk at Van Beuningenstraat 1 in Rotterdam, 3039WB?',
    'hours': 'How many hours a year does it overheat at Van Beuningenstraat 1 in Rotterdam, 3039WB?',
}
EMPTY = tempfile.mkdtemp(prefix='q29-cwd-')


def run_claude(model, url, prompt, allowed='mcp__building__get_building_profile'):
    cfg = os.path.join(EMPTY, f'mcp-{os.getpid()}-{time.time_ns()}.json')
    json.dump({'mcpServers': {'building': {'type': 'http', 'url': url}}}, open(cfg, 'w'))
    cmd = ['claude', '-p', prompt, '--model', model, '--restricted', '--tools', '',
           '--strict-mcp-config', '--mcp-config', cfg,
           '--allowedTools', allowed,
           '--output-format', 'stream-json', '--verbose', '--no-session-persistence']
    env = {k: v for k, v in os.environ.items() if k != 'CLAUDE_CODE_MAX_MCP_DESCRIPTION_LENGTH'}
    p = subprocess.run(cmd, cwd=EMPTY, env=env, capture_output=True, text=True, timeout=600, stdin=subprocess.DEVNULL)
    calls, answer, usage, tools_seen = [], None, None, None
    for line in p.stdout.splitlines():
        try:
            e = json.loads(line)
        except ValueError:
            continue
        if e.get('type') == 'system' and e.get('subtype') == 'init':
            tools_seen = e.get('tools')
        if e.get('type') == 'assistant':
            for c in e['message'].get('content', []):
                if c.get('type') == 'tool_use':
                    calls.append({'name': c['name'], 'input': c.get('input')})
        if e.get('type') == 'result':
            answer, usage = e.get('result'), e.get('usage')
    return {'answer': answer, 'calls': calls, 'usage': usage, 'tools_seen': tools_seen, 'rc': p.returncode, 'stderr': p.stderr[-2000:]}


def run_codex(model, url, prompt):
    out = os.path.join(EMPTY, f'last-{os.getpid()}-{time.time_ns()}.txt')
    cmd = ['codex', 'exec', '--json', '--ephemeral', '--skip-git-repo-check', '--ignore-user-config',
           '-s', 'read-only', '-C', EMPTY, '-m', model, '-o', out,
           '-c', 'web_search="disabled"', '-c', 'features.apps=false',
           '-c', f'mcp_servers.building.url="{url}"',
           '-c', 'mcp_servers.building.default_tools_approval_mode="approve"',
           prompt]
    p = subprocess.run(cmd, cwd=EMPTY, capture_output=True, text=True, timeout=600, stdin=subprocess.DEVNULL)
    calls, usage = [], None
    for line in p.stdout.splitlines():
        try:
            e = json.loads(line)
        except ValueError:
            continue
        item = e.get('item') or {}
        if e.get('type') == 'item.completed' and item.get('type') not in (None, 'agent_message', 'reasoning'):
            calls.append({k: item.get(k) for k in ('type', 'server', 'tool', 'arguments', 'command', 'status')})
        if e.get('type') == 'turn.completed':
            usage = e.get('usage')
    answer = open(out).read() if os.path.exists(out) else None
    return {'answer': answer, 'calls': calls, 'usage': usage, 'rc': p.returncode, 'stderr': p.stderr[-2000:]}


def trial(family, model, arm, value, q, i):
    d = os.path.join(HERE, 'results', f'{family}-{model}')
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, f'{arm}-{value}-{q}-{i}.json')
    if os.path.exists(path):
        return path, 'skip'
    url = f'http://localhost:{PORT}/mcp/{arm}/{value}'
    t0 = time.time()
    r = (run_claude if family == 'claude' else run_codex)(model, url, QUESTIONS[q])
    r.update(family=family, model=model, arm=arm, value=value, question=q, i=i, seconds=round(time.time() - t0, 1))
    json.dump(r, open(path, 'w'), indent=1, ensure_ascii=False)
    return path, 'ok' if r['answer'] else f"NO ANSWER rc={r['rc']}"


if __name__ == '__main__':
    a = sys.argv[1:]
    par = 1
    if '--parallel' in a:
        k = a.index('--parallel'); par = int(a[k + 1]); a = a[:k] + a[k + 2:]
    family, model, arms, values, qs, n = a
    jobs = [(family, model, arm, v, q, i) for i in range(1, int(n) + 1)
            for arm in arms.split(',') for v in values.split(',') for q in qs.split(',')]
    with ThreadPoolExecutor(par) as ex:
        for path, status in ex.map(lambda j: trial(*j), jobs):
            print(status, os.path.relpath(path, HERE), flush=True)
