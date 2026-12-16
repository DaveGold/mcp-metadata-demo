/**
 * The rich-domain-mcp-server and mcp-compat-check skills ship in three places: `.claude/skills`
 * (Claude Code), `.codex/skills` (canonical for Codex) and a pointer in `.agents/skills`. They are
 * kept in sync by hand; this test is the drift guard, and it checks that every relative link in
 * the rich-domain skill (evidence files, reference implementation) still resolves.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const CLAUDE = join(ROOT, '.claude/skills/rich-domain-mcp-server');
const CODEX = join(ROOT, '.codex/skills/rich-domain-mcp-server');
const AGENTS = join(ROOT, '.agents/skills/rich-domain-mcp-server/SKILL.md');

function files(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name).slice(dir.length + 1))
    .sort();
}

const frontmatter = (s: string) => s.match(/^---\n([\s\S]*?)\n---\n/)?.[1];

describe('rich-domain-mcp-server skill copies', () => {
  it('.claude and .codex are byte-identical', () => {
    expect(files(CODEX)).toEqual(files(CLAUDE));
    for (const f of files(CLAUDE))
      expect(readFileSync(join(CODEX, f), 'utf8'), f).toBe(readFileSync(join(CLAUDE, f), 'utf8'));
  });

  it('the .agents pointer carries the same frontmatter and points at an existing file', () => {
    const pointer = readFileSync(AGENTS, 'utf8');
    expect(frontmatter(pointer)).toBe(frontmatter(readFileSync(join(CLAUDE, 'SKILL.md'), 'utf8')));
    const target = pointer.match(/\]\(([^)]+SKILL\.md)\)/)?.[1];
    expect(target && existsSync(resolve(dirname(AGENTS), target))).toBe(true);
  });

  it('every evidence tag in the skill resolves to a row in references/evidence.md', () => {
    const evidence = readFileSync(join(CLAUDE, 'references/evidence.md'), 'utf8');
    const ids = new Set([...evidence.matchAll(/^\| ([A-Z][A-Za-z0-9-]*) \|/gm)].map((m) => m[1]));
    for (const f of files(CLAUDE).filter((x) => x.endsWith('.md') && !x.startsWith('local-template/')))
      for (const [, tag] of readFileSync(join(CLAUDE, f), 'utf8').matchAll(/\[([A-Z][A-Z]?\d*[a-z]?)\]/g))
        expect(ids.has(tag), `${f} → [${tag}]`).toBe(true);
  });

  it('links are portable: relative links stay inside the skill, repo links are GitHub URLs to files that exist', () => {
    // The skill is meant to be copied into OTHER repos (e.g. a production MCP monorepo), so a
    // relative link into this repo's evals/ or src/ would break there. Evidence and reference
    // implementations are linked by absolute GitHub URL; this checks each one against the tree.
    const GITHUB = 'https://github.com/DaveGold/mcp-metadata-demo/blob/main/';
    for (const f of files(CLAUDE).filter((x) => x.endsWith('.md'))) {
      const path = join(CLAUDE, f);
      const links = [...readFileSync(path, 'utf8').matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map((m) => m[1]);
      for (const link of links) {
        if (link.startsWith(GITHUB)) {
          expect(existsSync(join(ROOT, link.slice(GITHUB.length))), `${f} → ${link}`).toBe(true);
        } else if (!/^https?:/.test(link)) {
          const target = resolve(dirname(path), link);
          expect(target.startsWith(CLAUDE), `${f} → ${link} leaves the skill`).toBe(true);
          expect(existsSync(target), `${f} → ${link}`).toBe(true);
        }
      }
    }
  });

  it('carries a semantic version with a CHANGELOG entry for it', () => {
    const version = readFileSync(join(CLAUDE, 'SKILL.md'), 'utf8').match(
      /^metadata:\n\s+version:\s*(\d+\.\d+\.\d+)\s*$/m,
    )?.[1];
    expect(version).toBeDefined();
    const changelog = readFileSync(join(CLAUDE, 'CHANGELOG.md'), 'utf8');
    expect(changelog.match(/^## (\d+\.\d+\.\d+) /m)?.[1], 'the newest CHANGELOG entry').toBe(version);
  });
});

describe('mcp-compat-check skill copies', () => {
  const claude = join(ROOT, '.claude/skills/mcp-compat-check');
  const codex = join(ROOT, '.codex/skills/mcp-compat-check');
  const agents = join(ROOT, '.agents/skills/mcp-compat-check/SKILL.md');

  it('.claude and .codex are byte-identical', () => {
    expect(files(codex)).toEqual(files(claude));
    for (const f of files(claude))
      expect(readFileSync(join(codex, f), 'utf8'), f).toBe(readFileSync(join(claude, f), 'utf8'));
  });

  it('the .agents pointer carries the same frontmatter and points at an existing file', () => {
    const pointer = readFileSync(agents, 'utf8');
    expect(frontmatter(pointer)).toBe(frontmatter(readFileSync(join(claude, 'SKILL.md'), 'utf8')));
    const target = pointer.match(/\]\(([^)]+SKILL\.md)\)/)?.[1];
    expect(target && existsSync(resolve(dirname(agents), target))).toBe(true);
  });
});

describe('skill frontmatter follows the Agent Skills specification', () => {
  // https://agentskills.io/specification: `name` 1-64 characters, lowercase letters, digits and
  // single hyphens, equal to the folder name; `description` 1-1024 characters. Agent Plugin clients
  // skip a skill that breaks either rule, and the folded YAML below is easy to grow past the limit.
  const SKILLS = join(ROOT, '.claude/skills');

  /** The `description` value: a plain scalar, or a `>-` folded block joined with single spaces. */
  const description = (fm: string) => {
    const m = fm.match(/^description:[ \t]*(.*)$/m);
    if (!m) return undefined;
    if (m[1] !== '>-') return /^[|>]/.test(m[1]) ? undefined : m[1].trim();
    const lines: string[] = [];
    for (const line of fm.slice(m.index! + m[0].length + 1).split('\n')) {
      if (!/^\s+\S/.test(line)) break;
      lines.push(line.trim());
    }
    return lines.join(' ');
  };

  it.each(readdirSync(SKILLS))('%s', (skill) => {
    const fm = frontmatter(readFileSync(join(SKILLS, skill, 'SKILL.md'), 'utf8')) ?? '';
    const name = fm.match(/^name:[ \t]*(\S+)[ \t]*$/m)?.[1];
    expect(name).toBe(skill);
    expect(name!.length).toBeLessThanOrEqual(64);
    expect(name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    const text = description(fm);
    expect(text, 'description must be a plain scalar or a >- folded block').toBeDefined();
    expect(text!.length).toBeGreaterThan(0);
    expect(text!.length, `${skill} description length`).toBeLessThanOrEqual(1024);
  });
});
