#!/usr/bin/env python3
"""Top a cell up until it has `want` trials that CALLED the tool (max `cap` trials in all).
A run that never calls the tool never saw the payload, so it says nothing about N/T/V; it is
kept on disk (call rate is reported) and a new trial index is added.
  python3 topup.py <family> <model> <arms> <values> <questions> <want> <cap> [--parallel K]"""
import glob, json, os, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run import trial, HERE
from judge import saw_payload
a = sys.argv[1:]
par = int(a[a.index('--parallel') + 1]) if '--parallel' in a else 3
fam, model, arms, values, qs, want, cap = a[:7]
want, cap = int(want), int(cap)
def cell(arm, v, q):
    while True:
        fs = [f for f in glob.glob(os.path.join(HERE, 'results', f'{fam}-{model}', f'{arm}-{v}-{q}-*.json')) if not f.endswith('facts.json')]
        called = sum(1 for f in fs if saw_payload(json.load(open(f))))
        if called >= want or len(fs) >= cap:
            return f'{arm}/{v}/{q}: {called} called of {len(fs)}'
        trial(fam, model, arm, v, q, len(fs) + 1)
cells = [(x, v, q) for x in arms.split(',') for v in values.split(',') for q in qs.split(',')]
with ThreadPoolExecutor(par) as ex:
    for s in ex.map(lambda c: cell(*c), cells):
        print(model, s, flush=True)
