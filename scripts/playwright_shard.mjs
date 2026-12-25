// Deterministic Longest-Processing-Time (LPT) shard allocator for Playwright.
// Uses measured WebKit seconds for known heavy/fast specs so slow multi-context
// suites do not pile onto a single shard while fast suites finish early.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BROWSER_DIR = path.join(ROOT, 'test', 'browser');
const FIREFOX_MATCH = /(?:production|first-hour|onboarding|cloud|friends|service-worker-update|move)\.spec\.mjs$/;

// Measured WebKit runtimes (seconds) from CI run logs.
export const MEASURED_WEIGHT = Object.freeze({
  'court-replay.spec.mjs': 340,
  'production.spec.mjs': 260,
  'visuals.spec.mjs': 245,
  'arcade-juice.spec.mjs': 230,
  'testers.spec.mjs': 215,
  'covens.spec.mjs': 205,
  'coop.spec.mjs': 180,
  'signin.spec.mjs': 165,
  'stack-startup.spec.mjs': 160,
  'joint-court.spec.mjs': 160,
  'postbox.spec.mjs': 150,
  'almanac.spec.mjs': 110,
  'social-registry.spec.mjs': 105,
  'onboarding.spec.mjs': 100,
  'invitation-links.spec.mjs': 95,
  'first-key.spec.mjs': 95,
  'mischief.spec.mjs': 90,
  'trades.spec.mjs': 85,
  'court.spec.mjs': 76,
  'polish.spec.mjs': 74,
  'sent-cases.spec.mjs': 67,
  'paperwork.spec.mjs': 66,
  'decor.spec.mjs': 57,
  'kin-host.spec.mjs': 57,
  'back-button.spec.mjs': 56,
  'discovery.spec.mjs': 20,
  'cloud.spec.mjs': 15
});

export function specWeight(name) {
  if (Object.hasOwn(MEASURED_WEIGHT, name)) return MEASURED_WEIGHT[name];
  const src = readFileSync(path.join(BROWSER_DIR, name), 'utf8');
  const lines = src.split('\n').length;
  const tests = (src.match(/\btest\s*\(/g) || []).length;
  const longTimeouts = (src.match(/setTimeout\(\s*(?:60|90|120|150|180|300)_?000\s*\)/g) || []).length;
  const describeTimeouts = (src.match(/describe\.configure\(\s*\{[^}]*timeout\s*:/g) || []).length;
  const slows = (src.match(/\btest\.slow\s*\(/g) || []).length;
  const waits = (src.match(/waitForTimeout\(/g) || []).length;
  return Math.max(10, Math.round(lines * 0.14 + tests * 4.5 + longTimeouts * 18 + describeTimeouts * 24 + slows * 20 + waits * 6));
}

export function specsForProject(project) {
  return readdirSync(BROWSER_DIR)
    .filter(f => f.endsWith('.spec.mjs'))
    .filter(f => (project === 'desktop-firefox' ? FIREFOX_MATCH.test(f) : true))
    .sort();
}

export function shardPlan(project, total) {
  if (!Number.isInteger(total) || total < 1) throw new Error(`Invalid shard total ${total}`);
  const files = specsForProject(project).map(name => ({
    name,
    rel: `test/browser/${name}`,
    weight: specWeight(name)
  }));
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
  return buckets.map(b => ({ weight: b.weight, specs: b.specs.sort() }));
}

export function shardSpecs(project, part, total) {
  if (!Number.isInteger(total) || total < 1 || !Number.isInteger(part) || part < 1 || part > total) {
    throw new Error(`Invalid shard ${part}/${total}`);
  }
  return shardPlan(project, total)[part - 1].specs;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , project = 'desktop-chromium', partArg = '1', totalArg = '1'] = process.argv;
  const specs = shardSpecs(project, Number(partArg), Number(totalArg));
  process.stdout.write(specs.join(' ') + '\n');
}
