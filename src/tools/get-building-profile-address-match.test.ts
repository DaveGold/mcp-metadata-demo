/**
 * What the tool says when the register does not hold exactly what was asked for: the address exists only
 * with another letter, more units match than one page holds, or the unit count of the pand is unknown.
 */
import { describe, it, expect, vi } from 'vitest';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { createServer, type ServerVariant } from '../server.js';
import type { BagAddress } from '../clients/bag-client.js';
import { matchAddress } from '../domain/match-address.js';
import { bestBuildingOutputSchema } from './get-building-profile-best.js';

const address = (houseLetter: string | null, houseNumberAddition: string | null = null): BagAddress => ({
  nummeraanduidingId: 'n',
  vboId: `v${houseLetter ?? ''}${houseNumberAddition ?? ''}`,
  street: 'Teststraat',
  houseNumber: 28,
  houseLetter,
  houseNumberAddition,
  postcode: '1234AB',
  city: 'Teststad',
  weergavenaam: `Teststraat 28${houseLetter ?? ''}${houseNumberAddition ? '-' + houseNumberAddition : ''}, 1234AB Teststad`,
  gemeente: null,
  provincie: null,
});

async function call(
  variant: ServerVariant,
  addresses: BagAddress[],
  args: { huisletter?: string; toevoeging?: string } = {},
  units: number | null = 1,
) {
  const getByBagVboId = vi.fn(async () => []);
  const server = createServer({
    variant,
    bagClient: {
      findAddress: async () => addresses,
      getVerblijfsobject: async (id) => ({
        identificatie: id,
        oppervlakte: 75,
        gebruiksdoel: ['woonfunctie'],
        pandLinks: ['https://example.test/pand'],
        coordinates: null,
        status: 'Verblijfsobject in gebruik',
      }),
      getPand: async () => ({
        identificatie: 'p',
        bouwjaar: 1990,
        status: 'Pand in gebruik',
        aantalVerblijfsobjecten: units,
      }),
    },
    epOnlineClient: { getByBagVboId },
  });
  const [c, s] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'address-match-test', version: '0.0.0' });
  await Promise.all([client.connect(c), server.connect(s)]);
  const r = await client.callTool({
    name: 'get_building_profile',
    arguments: { postcode: '1234AB', huisnummer: 28, ...args },
  });
  expect(r.isError).toBeFalsy();
  // The minimal tier answers in text only.
  const text = (r.content as { text: string }[])[0].text;
  return { out: (r.structuredContent ?? JSON.parse(text)) as Record<string, any>, getByBagVboId };
}

describe('matchAddress', () => {
  const asked = { postcode: '1234AB', huisnummer: 28 };
  it('is exact only when letter and addition are the ones asked for, whatever the casing', () => {
    expect(matchAddress([address(null)], asked)).toBe('exact');
    expect(matchAddress([address('A')], { ...asked, huisletter: 'a' })).toBe('exact');
    expect(matchAddress([address('A', 'BIS')], { ...asked, huisletter: 'A', toevoeging: 'bis' })).toBe('exact');
    expect(matchAddress([address('A')], asked)).toBe('other_address_only');
    expect(matchAddress([address(null, '1')], asked)).toBe('other_address_only');
    expect(matchAddress([address('A', '1')], { ...asked, huisletter: 'A' })).toBe('other_address_only');
    expect(matchAddress([address('A'), address('B')], asked)).toBe('multiple_vbos');
    expect(matchAddress([], asked)).toBe('not_found');
  });
});

describe('asking for 28 where only 28A exists', () => {
  it('best: not found, 28A offered as candidate, and none of its data shown as the answer', async () => {
    const { out, getByBagVboId } = await call('best', [address('A')]);
    expect(out).toMatchObject({
      matchStatus: 'not_found',
      candidateCount: 1,
      candidates: [{ adres: 'Teststraat 28A, 1234AB Teststad', huisletter: 'A', toevoeging: null }],
      adres: '1234AB 28',
      oppervlakte_bag_verblijfsobject_m2: null,
      bouwjaar: null,
      derived: {},
    });
    expect(out.interpretation.alerts).toHaveLength(1);
    expect(out.interpretation.alerts[0]).toMatch(/1234AB 28 is NOT in BAG.*`candidates`.*NOT queried/);
    expect(getByBagVboId).not.toHaveBeenCalled();
    expect(bestBuildingOutputSchema.safeParse(out).success).toBe(true);
  });

  it('best: the retry with the letter from the candidate is an exact match', async () => {
    const { out } = await call('best', [address('A')], { huisletter: 'A' });
    expect(out).toMatchObject({ matchStatus: 'exact', candidateCount: 1, bouwjaar: 1990 });
    expect(out).not.toHaveProperty('candidates');
  });

  it('rich: not found, and the alert names the address that does exist', async () => {
    const { out } = await call('rich', [address('A')]);
    expect(out).toMatchObject({ matchStatus: 'not_found', bouwjaar: null });
    expect(out.alerts.join(' ')).toMatch(/1234AB 28 staat niet in BAG.*Teststraat 28A/);
  });

  it.each(['minimal', 'words', 'schema'] as const)('%s: no longer an exact match', async (variant) => {
    expect((await call(variant, [address('A')])).out.matchStatus).toBe('not_found');
  });
});

describe('more addresses than fit in the answer', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => address(null, String(i + 1)));

  it('14 addresses are reported as 14, all listed', async () => {
    const { out } = await call('best', many(14));
    expect(out.candidateCount).toBe(14);
    expect(out.candidates).toHaveLength(14);
    expect(out.interpretation.alerts[0]).toMatch(/^14 verblijfsobjecten/);
    expect(out.interpretation.alerts[0]).not.toMatch(/lists the first/);
  });

  it('474 are reported as 474, and the alert says the list is cut', async () => {
    const { out } = await call('best', many(474));
    expect(out.candidateCount).toBe(474);
    expect(out.candidates).toHaveLength(20);
    expect(out.interpretation.alerts[0]).toMatch(/^474 verblijfsobjecten.*lists the first 20/);
  });
});

describe('the number of units in the pand', () => {
  it('unknown: no building area, and the alert says it is unknown', async () => {
    const { out } = await call('best', [address(null)], {}, null);
    expect(out.aantal_verblijfsobjecten_in_pand).toBeNull();
    expect(out.derived.buildingLevelAreaM2).toEqual({ value: null, reason: expect.stringMatching(/unknown/) });
    expect(out.interpretation.alerts.join(' ')).toMatch(/number of verblijfsobjecten in this pand is UNKNOWN/);
    expect(JSON.stringify(out)).not.toContain('single-unit pand');
  });

  it('one: the unit area is the building area, as the register says', async () => {
    const { out } = await call('best', [address(null)], {}, 1);
    expect(out.derived.buildingLevelAreaM2).toMatchObject({ value: 75, provenance: 'register' });
    expect(out.interpretation.alerts.join(' ')).not.toMatch(/UNKNOWN/);
  });

  it('several: no building area, with the count', async () => {
    const { out } = await call('best', [address(null)], {}, 106);
    expect(out.derived.buildingLevelAreaM2).toMatchObject({ value: null, reason: expect.stringMatching(/of 106/) });
  });
});
