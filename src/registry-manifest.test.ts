/**
 * server.json is the MCP Registry entry for the best tier (nl.davidgolverdingen/metadata-demo-best).
 * The registry keeps whatever was last published, so these checks stop the entry drifting from the
 * server it describes before the next `mcp-publisher publish`.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '..');
const read = (rel: string) => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));

describe('server.json (MCP Registry entry)', () => {
  const entry = read('server.json');
  const [namespace, serverName] = entry.name.split('/');

  it('is published under the domain namespace', () => {
    expect(namespace).toBe('nl.davidgolverdingen');
  });

  it('is named as the server reports itself', () => {
    const server = readFileSync(join(ROOT, 'src/server.ts'), 'utf8');
    expect(server).toContain(`name: '${serverName}'`);
  });

  it('carries the version the server reports', () => {
    expect(entry.version).toBe(read('package.json').version);
  });

  it('points at the same endpoint as mcp.json', () => {
    expect(entry.remotes).toEqual([{ type: 'streamable-http', url: read('mcp.json').mcpServers[serverName].url }]);
  });

  it('keeps the description inside the registry limit of 100 characters', () => {
    expect(entry.description.length).toBeLessThanOrEqual(100);
  });
});
