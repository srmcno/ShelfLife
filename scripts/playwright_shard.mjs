// Deterministic Longest-Processing-Time (LPT) shard allocator for Playwright.
// Distributes spec files across N shards by measured weight instead of
// alphabetical contiguous slicing, preventing heavy 'a..c' specs (arcade-juice,
// cloud, coop, court-replay, covens) from piling onto a single shard.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BROWSER_DIR = path.join(ROOT, 'test', 'browser');
const FIREFOX_MATCH = /(?:production|first-hour|onboarding|cloud|friends|service-worker-update|move)\.spec\.mjs$/;

export function specsForProject(project) {
  return readdirSync(BROWSER_DIR)
    .filter(f => f.endsWith('.spec.mjs'))
    .filter(f => (project === 'desktop-firefox' ? FIREFOX_MATCH.test(f) : true))
    .sort();
}

export function shardSpecs(project, part, total) {
  if (!Number.isInteger(total) || total < 1 || !Number.isInteger(part) || part < 1 || part > total) {
    throw new Error(`Invalid shard ${part}/${total}`);
  }
  const files = specsForProject(project).map(name => {
    const rel = `test/browser/${name}`;
    const src = readFileSync(path.join(BROWSER_DIR, name), 'utf8');
    const lines = src.split('\n').length;
    const tests = (src.match(/\btest\s*\(/g) || []).length;
    const longTimeouts = (src.match(/setTimeout\(\s*(?:60|90|120|150|180|300)_?000\s*\)/g) || []).length;
    const waits = (src.match(/waitForTimeout\(/g) || []).length;
    const weight = lines + tests * 18 + longTimeouts * 90 + waits * 25;
    return { rel, weight };
  });
  files.sort((a, b) => b.weight - a.weight || a.rel.localeCompare(b.rel));
  const buckets = Array.from({ length: total }, () => ({ weight: 0, specs: [] }));
  for (const item of files) {
    let best = 0;
    for (let i = 1; i < total; i++) {
      if (buckets[i].weight < buckets[best].weight) best = i;
    }
    buckets[best].weight += item.weight;
    buckets[best].specs.push(item.rel);
  }
  return buckets[part - 1].specs.sort();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , project = 'desktop-chromium', partArg = '1', totalArg = '1'] = process.argv;
  const specs = shardSpecs(project, Number(partArg), Number(totalArg));
  process.stdout.write(specs.join(' ') + '\n');
}
