#!/usr/bin/env python3
"""Record one chat.mistral.ai trial and switch the live endpoint to the next one in the schedule.

  python3 evals/q29/mistral_record.py <k> < answer.txt
k = index into mistral-schedule.json of the trial just answered. The answer text is read from
stdin (copied from the chat). The tool calls are taken from calls.jsonl: the `live` calls made
since the previous record, so a trial without a call shows up as calls = [].
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, 'mistral-schedule.json')))
k = int(sys.argv[1])
t = S[k]
mark = os.path.join(HERE, 'mistral-calls.mark')
lines = open(os.path.join(HERE, 'calls.jsonl')).read().splitlines()
start = int(open(mark).read()) if os.path.exists(mark) else 0
calls = [json.loads(l) for l in lines[start:]]
calls = [c for c in calls if c.get('route') == 'live']
open(mark, 'w').write(str(len(lines)))
served = {(c['arm'], c['value']) for c in calls}
r = {'family': 'mistral', 'model': t['mode'], 'arm': t['arm'], 'value': '3.59', 'question': 'direct', 'i': t['i'],
     'answer': sys.stdin.read().strip(), 'web_search': os.environ.get('WEB') == '1', 'calls': [{'name': c['tool'], 'input': c['args'], 'served': [c['arm'], c['value']]} for c in calls]}
assert served <= {(t['arm'], '3.59')}, f'served the wrong arm: {served}'
d = os.path.join(HERE, 'results', f"mistral-{t['mode']}")
os.makedirs(d, exist_ok=True)
json.dump(r, open(os.path.join(d, f"{t['arm']}-3.59-direct-{t['i']}.json"), 'w'), indent=1, ensure_ascii=False)
nxt = S[k + 1] if k + 1 < len(S) else None
if nxt:
    json.dump({'arm': nxt['arm'], 'value': '3.59'}, open(os.path.join(HERE, 'live.json'), 'w'))
print(f"saved #{k} {t['mode']}/{t['arm']}/{t['i']} calls={len(calls)}", '| next:', f"#{k+1} {nxt['mode']}/{nxt['arm']}" if nxt else 'END')
