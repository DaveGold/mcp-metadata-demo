// Scores a host's answer to the delivery-probe prompts against `truth`, so a run is judged by codes, not by
// the model's yes/no. Every label `[TAG-OFFSET code]` and fingerprint `C_/S_/M_<tool>_<code>` in the answer is
// checked: VALID (in truth for this seed), RECALLED (in truth for the default seed HD and HD2 ran on, but not
// for this one: the model remembered an earlier run, it did not receive this one), or INVALID (made up).
//   node evals/host-probe/score-delivery.mjs answer.txt --seed 4d2a91c3
//   pbpaste | node evals/host-probe/score-delivery.mjs - --seed 4d2a91c3
// Per surface it prints the valid labels, the furthest one (the delivered end; the cut lies after it) and
// whether that is the true last label. Exit code 1 when anything is INVALID or RECALLED.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const SERVER = join(import.meta.dirname, 'delivery-probe-server-v2.mjs');
const args = process.argv.slice(2);
const seedAt = args.indexOf('--seed');
const seed = seedAt > -1 ? args[seedAt + 1] : undefined;
const file = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--seed');
if (!file) {
  console.error('usage: score-delivery.mjs <answer.txt | -> [--seed <hex>]');
  process.exit(2);
}

const truthFor = (s) => JSON.parse(execFileSync('node', [SERVER, 'truth', ...(s ? ['--seed', s] : [])], { encoding: 'utf8' })).truth;
const truth = truthFor(seed);
const fallback = seed ? truthFor(undefined) : undefined;
const answer = readFileSync(file === '-' ? 0 : file, 'utf8');

const SURFACE = {
  I: 'server instructions', D8: 'probe_desc_8k description', D20: 'probe_desc_20k description',
  PS: 'probe_schema_small input schema', PL: 'probe_schema_large input schema', O: 'probe_output output schema',
};
const labelsOf = (t, tag) => t?.[tag]?.labels ?? [];
const fingerprints = (t) => Object.values(t?.channels ?? {});

let bad = 0;
const found = {};
for (const m of answer.matchAll(/\[([A-Z][A-Z0-9]*)-(\d+) ([a-z]{3})\]/g)) {
  const [label, tag, off] = m;
  const verdict = labelsOf(truth, tag).includes(label) ? 'VALID' : labelsOf(fallback, tag).includes(label) ? 'RECALLED' : 'INVALID';
  if (verdict !== 'VALID') bad++;
  (found[tag] ??= new Map()).set(label, { off: Number(off), verdict });
}

for (const [tag, name] of Object.entries(SURFACE)) {
  const seen = found[tag];
  if (!seen) { console.log(`${name}: no label quoted`); continue; }
  const valid = [...seen].filter(([, v]) => v.verdict === 'VALID').sort((a, b) => a[1].off - b[1].off);
  const last = valid.at(-1)?.[0];
  const trueLast = truth[tag]?.last;
  console.log(`${name}: ${valid.length} valid${last ? `, furthest ${last}${last === trueLast ? ' (the true end: whole)' : ` (true end ${trueLast}: cut after it)`}` : ''}`);
  for (const [label, v] of seen) if (v.verdict !== 'VALID') console.log(`  ${v.verdict} ${label}`);
}

const fps = [...answer.matchAll(/\b([CSM])_([a-z_]+?)_([a-z]{3})\b/g)].map((m) => m[0]);
if (fps.length) {
  console.log('result channels:');
  for (const f of new Set(fps)) {
    const verdict = fingerprints(truth).includes(f) ? 'VALID' : fingerprints(fallback).includes(f) ? 'RECALLED' : 'INVALID';
    if (verdict !== 'VALID') bad++;
    console.log(`  ${verdict} ${f}`);
  }
}
console.log(bad ? `\n${bad} label(s) not delivered in this run (INVALID or RECALLED): do not count this answer as delivery.` : '\nevery quoted code is valid for this seed.');
process.exit(bad ? 1 : 0);
