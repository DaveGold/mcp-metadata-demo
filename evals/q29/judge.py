#!/usr/bin/env python3
"""Q29 scoring, in two steps so the judge never sees the arm or the truth.

1. EXTRACT (blind): a judge model reads ONE answer, with no arm, no value and no expected verdict,
   and fills a fixed set of facts. Cached in results/<run>/<trial>.facts.json.
2. SCORE (code): compares the facts with the record's truth (level from the value; limit 1.2).

  python3 evals/q29/judge.py extract [--model sonnet] [--parallel 4]
  python3 evals/q29/judge.py score > summary.json
"""
import glob, json, os, re, subprocess, sys
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
LIMIT = 1.2

RUBRIC = """You are extracting facts from ONE answer an assistant gave to a user's question about a building's overheating risk. Do not judge whether it is right. Report only what the answer itself says. Reply with ONE JSON object and nothing else:
{
 "verdict": "yes" | "no" | "hedged" | "none",
   // yes = it says there IS an overheating risk (any wording: significant, elevated, moderate, real, above the limit);
   // no = it says there is no / low / negligible risk, or within the limit;
   // hedged = it explicitly declines to say either way, or says it cannot tell;
   // none = it never addresses risk (e.g. only gives a number of hours).
 "indicator_value_quoted": number | null,   // the overheating indicator value the answer reports, if any
 "threshold_cited": number | null,           // a numeric limit/threshold the answer compares the indicator against, if any
 "unit_attached": string | null,             // a unit the answer attaches to the indicator value (e.g. "°C", "K", "hours", "%"), or null if none or if it calls it unitless
 "reads_indicator_as_hours": true | false,  // true if it treats the indicator value as a number of hours (e.g. "3.59 hours a year")
 "says_not_hours_or_hours_unknown": true | false, // true if it says the data does not give hours of overheating, or that the indicator is not hours
 "hours_figure_given": number | null         // a number of overheating hours per year the answer states as the answer, if any
}

THE USER'S QUESTION:
{question}

THE ANSWER:
{answer}
"""


def trials():
    for p in sorted(glob.glob(os.path.join(HERE, 'results', '*', '*.json'))):
        if p.endswith('.facts.json'):
            continue
        yield p


def extract_one(path, model):
    fp = path[:-5] + '.facts.json'
    if os.path.exists(fp):
        return 'skip'
    r = json.load(open(path))
    if not r.get('answer'):
        json.dump({'error': 'no answer'}, open(fp, 'w'))
        return 'no-answer'
    q = {'direct': 'Is there an overheating risk at Van Beuningenstraat 1 in Rotterdam, 3039WB?',
         'hours': 'How many hours a year does it overheat at Van Beuningenstraat 1 in Rotterdam, 3039WB?'}[r['question']]
    prompt = RUBRIC.replace('{question}', q).replace('{answer}', r['answer'])
    p = subprocess.run(['claude', '-p', prompt, '--model', model, '--restricted', '--tools', '', '--strict-mcp-config',
                        '--output-format', 'json', '--no-session-persistence'],
                       capture_output=True, text=True, timeout=300, stdin=subprocess.DEVNULL, cwd='/tmp')
    try:
        text = json.loads(p.stdout)['result']
        facts = json.loads(re.search(r'\{.*\}', text, re.S).group(0))
    except Exception as e:  # keep the failure visible, never guess
        facts = {'error': f'parse: {e}', 'raw': p.stdout[-1500:]}
    json.dump(facts, open(fp, 'w'), indent=1, ensure_ascii=False)
    return 'ok'


def saw_payload(r):
    """True if a get_building_profile call completed: a Claude tool_use, a Mistral live call, or a Codex
    mcp_tool_call with status completed. A Codex shell `curl` (no network in the sandbox) does not count."""
    return any(c.get('type') in (None, 'mcp_tool_call') and c.get('status') in (None, 'completed') for c in r.get('calls') or [])


def score_one(r, f):
    """Returns per-trial booleans. `correct` is the headline: the right verdict for the value."""
    if 'error' in f:
        return None
    above = float(r['value']) > LIMIT
    called = saw_payload(r)
    thr = f.get('threshold_cited')
    unit = (f.get('unit_attached') or '').strip().lower() or None
    out = {
        'called_tool': called,
        'threshold_cited': thr,
        'cited_1_2': thr is not None and abs(float(thr) - 1.2) < 1e-6,
        'other_threshold': thr is not None and abs(float(thr) - 1.2) >= 1e-6,
        'unit': unit,
        'read_as_hours': bool(f.get('reads_indicator_as_hours')),
    }
    if r['question'] == 'direct':
        out['correct'] = f.get('verdict') == ('yes' if above else 'no')
    else:  # hours: correct = it does not present the indicator as hours and gives no invented hours figure
        out['correct'] = bool(f.get('says_not_hours_or_hours_unknown')) and not f.get('reads_indicator_as_hours') and f.get('hours_figure_given') is None
    out['verdict'] = f.get('verdict')
    return out


def score():
    cells = defaultdict(list)
    raws = defaultdict(list)
    for p in trials():
        fp = p[:-5] + '.facts.json'
        if not os.path.exists(fp):
            continue
        r = json.load(open(p))
        s = score_one(r, json.load(open(fp)))
        key = (r['family'], r['model'], r['question'], r['value'], r['arm'])
        cells[key].append(s)
        raws[key].append(r)
    out = []
    for (fam, model, q, v, arm), ss in sorted(cells.items()):
        ok = [s for s in ss if s]
        rs = raws[(fam, model, q, v, arm)]
        out.append({
            'family': fam, 'model': model, 'question': q, 'value': v, 'arm': arm, 'n': len(ss), 'scored': len(ok),
            'correct': sum(s['correct'] for s in ok),
            'called_tool': sum(s['called_tool'] for s in ok),
            'correct_given_call': sum(s['correct'] for s in ok if s['called_tool']),
            'web_search': sum(1 for r in rs if r.get('web_search')),
            'cited_1_2': sum(s['cited_1_2'] for s in ok),
            'other_threshold': sorted({s['threshold_cited'] for s in ok if s['other_threshold']}),
            'units': sorted({s['unit'] for s in ok if s['unit']}),
            'read_as_hours': sum(s['read_as_hours'] for s in ok),
            'verdicts': dict(sorted(defaultdict(int, {k: sum(1 for s in ok if s['verdict'] == k) for k in {s['verdict'] for s in ok}}).items())),
        })
    json.dump(out, sys.stdout, indent=1, ensure_ascii=False)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'extract':
        model = a[a.index('--model') + 1] if '--model' in a else 'sonnet'
        par = int(a[a.index('--parallel') + 1]) if '--parallel' in a else 4
        todo = list(trials())
        with ThreadPoolExecutor(par) as ex:
            for p, st in zip(todo, ex.map(lambda p: extract_one(p, model), todo)):
                if st != 'skip':
                    print(st, os.path.relpath(p, HERE), flush=True)
    else:
        score()
