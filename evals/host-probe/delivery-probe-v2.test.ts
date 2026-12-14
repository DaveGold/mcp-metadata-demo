/**
 * The v2 delivery probe must measure the same thing as the v1 probe HD and HD2 ran on: identical labels and
 * codes (`truth`), and identical tools/list and instructions on the wire, in both protocol eras. It must
 * also serve 2026-07-28 for real, log the era of every request, and refuse 2025-era clients under
 * --modern-only, so a host that still connects shows it cannot speak the new revision.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { join, resolve } from 'node:path';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

const DIR = resolve(import.meta.dirname);
const V1 = join(DIR, 'delivery-probe-server.mjs');
const V2 = join(DIR, 'delivery-probe-server-v2.mjs');
type Mode = 'legacy' | { pin: string };

async function surface(transport: StdioClientTransport | StreamableHTTPClientTransport, mode: Mode) {
  const client = new Client({ name: 'probe-test', version: '0' }, { versionNegotiation: { mode } });
  await client.connect(transport);
  const out = {
    era: client.getProtocolEra(),
    version: client.getNegotiatedProtocolVersion(),
    instructions: client.getInstructions() ?? '',
    tools: (await client.listTools()).tools,
  };
  await client.close();
  return out;
}
const stdio = (file: string) => new StdioClientTransport({ command: 'node', args: [file], stderr: 'ignore' });

describe('delivery probe v2', () => {
  it('produces the identical truth table as the v1 probe', () => {
    const run = (f: string) => execFileSync('node', [f, 'truth'], { encoding: 'utf8' });
    expect(run(V2)).toBe(run(V1));
  });

  it('gives fresh, repeatable codes under --seed, and refuses a seed that is not hex', () => {
    const truth = (...a: string[]) => JSON.parse(execFileSync('node', [V2, 'truth', ...a], { encoding: 'utf8' }));
    const base = truth();
    const seeded = truth('--seed', '4d2a91c3');
    expect(seeded.seed).toBe('4d2a91c3');
    expect(truth('--seed', '4d2a91c3')).toEqual(seeded);
    expect(seeded.truth.I.labels).toHaveLength(base.truth.I.labels.length);
    expect(seeded.truth.I.labels.filter((l: string) => base.truth.I.labels.includes(l))).toEqual([]);
    expect(seeded.instructionsChars).toBe(base.instructionsChars);
    expect(() => execFileSync('node', [V2, 'truth', '--seed', 'zz'], { stdio: 'pipe' })).toThrow();
  });

  it('scores an answer by its codes: valid, recalled from the default seed, or made up', () => {
    const seeded = JSON.parse(execFileSync('node', [V2, 'truth', '--seed', '4d2a91c3'], { encoding: 'utf8' })).truth;
    const old = JSON.parse(execFileSync('node', [V2, 'truth'], { encoding: 'utf8' })).truth;
    const score = (answer: string) => {
      try {
        return { code: 0, out: execFileSync('node', [join(DIR, 'score-delivery.mjs'), '-', '--seed', '4d2a91c3'], { input: answer, encoding: 'utf8' }) };
      } catch (e) {
        const err = e as { status: number; stdout: string };
        return { code: err.status, out: err.stdout };
      }
    };
    const clean = score(`${seeded.I.first} … ${seeded.I.labels[15]} … [truncated]; ${seeded.D8.last}`);
    expect(clean.code).toBe(0);
    expect(clean.out).toContain(`server instructions: 2 valid, furthest ${seeded.I.labels[15]} (true end`);
    expect(clean.out).toContain('(the true end: whole)');
    const recalled = score(`${old.I.labels[15]} and [I-00256 abc]`);
    expect(recalled.code).toBe(1);
    expect(recalled.out).toContain(`RECALLED ${old.I.labels[15]}`);
    expect(recalled.out).toContain('INVALID [I-00256 abc]');
  });

  it('serves the v1 tools/list and instructions, byte for byte, in both eras over stdio', async () => {
    const v1 = await surface(stdio(V1), 'legacy');
    const legacy = await surface(stdio(V2), 'legacy');
    const modern = await surface(stdio(V2), { pin: '2026-07-28' });
    expect([legacy.era, modern.era, modern.version]).toEqual(['legacy', 'modern', '2026-07-28']);
    for (const s of [legacy, modern]) {
      expect(JSON.stringify(s.tools)).toBe(JSON.stringify(v1.tools));
      expect(s.instructions).toBe(v1.instructions);
    }
  }, 30_000);

  describe('over HTTP', () => {
    const procs: ChildProcess[] = [];
    const logs: string[] = [];
    afterAll(() => procs.forEach((p) => p.kill()));

    async function start(...flags: string[]): Promise<string> {
      const port = 40000 + Math.floor(Math.random() * 20000);
      const p = spawn('node', [V2, 'http', String(port), ...flags], { stdio: ['ignore', 'ignore', 'pipe'] });
      procs.push(p);
      await new Promise<void>((ok, fail) => {
        p.stderr!.on('data', (d: Buffer) => {
          logs.push(...d.toString().split('\n').filter(Boolean));
          if (d.toString().includes('deliveryprobe (SDK v2')) ok();
        });
        p.once('exit', () => fail(new Error('probe exited before listening')));
      });
      return `http://127.0.0.1:${port}/mcp`;
    }

    it('serves both eras and logs the era, protocol version and client of each request', async () => {
      const url = await start();
      const modern = await surface(new StreamableHTTPClientTransport(new URL(url)), { pin: '2026-07-28' });
      const legacy = await surface(new StreamableHTTPClientTransport(new URL(url)), 'legacy');
      expect([modern.era, legacy.era]).toEqual(['modern', 'legacy']);
      expect(JSON.stringify(modern.tools)).toBe(JSON.stringify(legacy.tools));
      expect(logs.some((l) => /POST server\/discover pv=2026-07-28 client=probe-test\/0/.test(l))).toBe(true);
      expect(logs.some((l) => / modern tools\/list ua=/.test(l))).toBe(true);
      expect(logs.some((l) => /POST initialize pv=2025-11-25 client=probe-test\/0/.test(l))).toBe(true);
      expect(logs.some((l) => / legacy tools\/list ua=/.test(l))).toBe(true);
    }, 30_000);

    it('refuses a 2025-era client under --modern-only, and still serves 2026-07-28', async () => {
      const url = await start('--modern-only');
      await expect(surface(new StreamableHTTPClientTransport(new URL(url)), 'legacy')).rejects.toThrow();
      const modern = await surface(new StreamableHTTPClientTransport(new URL(url)), { pin: '2026-07-28' });
      expect(modern.era).toBe('modern');
    }, 30_000);
  });
});
