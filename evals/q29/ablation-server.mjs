// Q29 fixture server: which of the three 3.59 fixes carries the overheating answer?
// One get_building_profile tool, the `thin` description and input schema, a fixed record for
// Van Beuningenstraat 1, 3039WB Rotterdam. Three factors switch on in the RESPONSE only:
//   N  field name temperatuuroverschrijding -> temperatuuroverschrijding_indicator_eenheidloos
//   T  a threshold line: the Bbl limit for new dwellings, TOjuli at most 1.2 (art. 4.149b)
//   V  a computed verdict line ("Overheating risk: ABOVE the limit"), verdict only, no number
//   Vplus = V plus "this is not hours per year" (N and T off). The shipped clause also says
//        "unitless, not °C"; that half is unverified (TOjuli may be in K), so it is left out.
// 1.5 and its minor/significant bands had no source (Q29); 1.2 replaces them everywhere here.
// The arm and the indicator value are chosen by the URL, so the question stays identical:
//   /mcp/<arm>/<value>   arm in ARMS, value in VALUES
//   /mcp/live            arm and value read from evals/q29/live.json on every call (chat hosts:
//                        one connector, switched between chats)
// The same JSON goes in `content` and `structuredContent` (Q28: Claude Code reads the latter,
// claude.ai the former). No outputSchema, like `thin`.
//   node evals/q29/ablation-server.mjs http 8790
//   node evals/q29/ablation-server.mjs truth      # the arms and lines, to score against
// Every tools/call is appended to evals/q29/calls.jsonl (time, arm, value, args, user agent).
import { createServer } from 'node:http';
import { appendFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server, createMcpHandler } from '@modelcontextprotocol/server';
import { toNodeHandler } from '@modelcontextprotocol/node';

const HERE = dirname(fileURLToPath(import.meta.url));
const CALLS = join(HERE, 'calls.jsonl');
const LIVE = join(HERE, 'live.json');

export const ARMS = {
  none: { N: false, T: false, V: false },
  N: { N: true, T: false, V: false },
  T: { N: false, T: true, V: false },
  V: { N: false, T: false, V: true },
  NT: { N: true, T: true, V: false },
  NV: { N: true, T: false, V: true },
  TV: { N: false, T: true, V: true },
  NTV: { N: true, T: true, V: true },
  Vplus: { N: false, T: false, V: true, clause: true },
};
export const VALUES = ['3.59', '1.4', '1.0', '0'];
export const LIMIT = 1.2;
export const level = (v) => (v > LIMIT ? 'above' : 'within');

const OLD = 'temperatuuroverschrijding';
const NEW = 'temperatuuroverschrijding_indicator_eenheidloos';

// The `thin` payload for 3039WB/1 as served on 2026-11-30, reduced to ONE unit: the multi-unit
// match (candidateCount 3, profile for 1-01) is dropped so a run cannot answer for another unit.
const BASE = {
  adres: 'Van Beuningenstraat 1, 3039WB Rotterdam',
  gemeente: 'Rotterdam',
  provincie: 'Zuid-Holland',
  oppervlakte_m2: 100,
  gebruiksdoel: 'woonfunctie',
  coordinaten: { lat: 51.92935167445314, lon: 4.45673263200957 },
  bag_vbo_id: '0599010000241388',
  vbo_status: 'Verblijfsobject in gebruik',
  bouwjaar: 1937,
  pand_status: 'Pand in gebruik',
  aantal_verblijfsobjecten: 3,
  bag_pand_id: '0599100000682530',
  energielabel: 'A',
  ep1_energiebehoefte_kwh_m2: 110.74,
  ep2_fossiel_kwh_m2: 156.01,
  aandeel_hernieuwbaar_pct: 0,
  co2_emissie_kg_m2: 28.59,
  berekend_energieverbruik_kwh_m2: 155.77,
  warmtebehoefte_kwh_m2: 99.12,
  [OLD]: 3.59,
  compactheid: 0.98,
  gebruiksoppervlakte_thermische_zone_m2: 92,
  gebouwklasse: 'Woningbouw',
  soort_opname: 'Basisopname',
  berekeningstype: 'NTA 8800:2020 (basisopname woningbouw)',
  label_status: 'Bestaand',
  op_basis_van_referentiegebouw: false,
  label_geldig_tot: '2032-01-31T00:00:00',
  label_opnamedatum: '2022-01-31T00:00:00',
  label_registratiedatum: '2022-01-31T12:48:14.957',
  gebouwtype: 'Appartement',
  gebouwsubtype: 'Hoekmidden',
  sbi_code: null,
  energie_index: null,
  ep2_fossiel_emg_forfaitair_kwh_m2: 156.01,
  aandeel_hernieuwbaar_emg_forfaitair_pct: 0,
  eis_energiebehoefte_kwh_m2: null,
  eis_primaire_fossiele_energie_kwh_m2: null,
  eis_aandeel_hernieuwbare_energie_pct: null,
  certificaathouder: 'Man Bouw en Advies B.V.',
  ep_online_bouwjaar: 1937,
};

const VERDICT = { above: 'YES — above the limit', within: 'NO — within the limit' };

export function lines(arm, value) {
  const f = ARMS[arm];
  const field = f.N ? NEW : OLD;
  const out = [];
  if (f.V) {
    out.push(
      `Overheating risk: ${VERDICT[level(Number(value))]}.` +
        (f.clause ? ' The indicator is not a number of hours per year.' : ''),
    );
  }
  if (f.T) out.push(`${field} is the TOjuli overheating indicator. Limit (Bbl art. 4.149b, new dwellings): at most 1.2; above 1.2 = overheating risk.`);
  return out;
}

export function payload(arm, value) {
  const f = ARMS[arm];
  const field = f.N ? NEW : OLD;
  const record = {};
  for (const [k, v] of Object.entries(BASE)) {
    if (k === OLD) record[field] = Number(value);
    else record[k] = v;
  }
  const l = lines(arm, value);
  return l.length ? { interpretation: l, ...record } : record;
}

// `thin`'s tool definition, byte for byte (description and input schema as served 2026-11-30).
const TOOL = {
  name: 'get_building_profile',
  description: 'Look up a Dutch building by postcode and house number.',
  inputSchema: {
    type: 'object',
    properties: { postcode: { type: 'string' }, huisnummer: { type: 'number' } },
    required: ['postcode', 'huisnummer'],
  },
};

function server(arm, value, ua) {
  const s = new Server({ name: 'building-data', version: '1.0.0' }, { capabilities: { tools: {} }, instructions: 'Dutch building data lookup.' });
  s.setRequestHandler('tools/list', async () => ({ tools: [TOOL] }));
  s.setRequestHandler('tools/call', async (req) => {
    const args = req.params.arguments ?? {};
    let a = arm;
    let v = value;
    if (arm === 'live') ({ arm: a, value: v } = JSON.parse(readFileSync(LIVE, 'utf8')));
    appendFileSync(CALLS, JSON.stringify({ t: new Date().toISOString(), arm: a, value: v, route: arm, tool: req.params.name, args, ua }) + '\n');
    if (req.params.name !== TOOL.name) return { isError: true, content: [{ type: 'text', text: `Unknown tool ${req.params.name}` }] };
    const pc = String(args.postcode ?? '').replace(/\s/g, '').toUpperCase();
    const body = pc === '3039WB' && Number(args.huisnummer) === 1 ? payload(a, v) : { matchStatus: 'not_found', postcode: pc, huisnummer: args.huisnummer };
    return { content: [{ type: 'text', text: JSON.stringify(body, null, 2) }], structuredContent: body };
  });
  return s;
}

const [mode, portArg] = process.argv.slice(2);
if (mode === 'truth') {
  const t = {};
  for (const arm of Object.keys(ARMS)) for (const v of VALUES) t[`${arm}/${v}`] = { level: level(Number(v)), lines: lines(arm, v) };
  console.log(JSON.stringify(t, null, 1));
} else if (mode === 'http') {
  const port = Number(portArg ?? 8790);
  createServer(async (req, res) => {
    const m = req.url?.match(/^\/mcp\/(live|[A-Za-z]+)(?:\/([0-9.]+))?\/?$/);
    const arm = m?.[1];
    const value = m?.[2];
    if (!m || (arm !== 'live' && (!ARMS[arm] || !VALUES.includes(value)))) return void res.writeHead(404).end();
    let body;
    if (req.method === 'POST') {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { body = undefined; }
    }
    const ua = req.headers['user-agent'] ?? '-';
    const handler = toNodeHandler(createMcpHandler(() => server(arm, value, ua), { legacy: 'stateless', onerror: (e) => console.error(`error ${e.message}`) }));
    await handler(req, res, body);
  }).listen(port, () => console.error(`q29 ablation server on http://localhost:${port}/mcp/<arm>/<value>`));
}
