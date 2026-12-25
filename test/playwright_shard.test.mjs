import test from 'node:test';
import assert from 'node:assert/strict';
import { specsForProject, shardSpecs, shardPlan, specWeight, MEASURED_WEIGHT } from '../scripts/playwright_shard.mjs';

test('playwright_shard covers 100% of browser specs with zero duplicates or omissions across all projects', () => {
  for (const [project, total] of [
    ['desktop-chromium', 6],
    ['mobile-chromium', 6],
    ['mobile-webkit', 5],
    ['desktop-firefox', 2]
  ]) {
    const expected = specsForProject(project).map(f => `test/browser/${f}`);
    assert.ok(expected.length >= (project === 'desktop-firefox' ? 7 : 50), `${project} spec count`);
    const seen = [];
    for (let part = 1; part <= total; part++) {
      const slice = shardSpecs(project, part, total);
      assert.ok(slice.length > 0, `${project} shard ${part}/${total} must not be empty`);
      seen.push(...slice);
    }
    assert.equal(new Set(seen).size, seen.length, `${project} shards must not duplicate any spec`);
    assert.deepEqual([...seen].sort(), [...expected].sort(), `${project} shards must cover every spec`);
  }
});

test('mobile-webkit shards stay weight-balanced using measured WebKit timings', () => {
  for (const [name, expected] of Object.entries(MEASURED_WEIGHT)) {
    assert.equal(specWeight(name), expected, `measured weight for ${name}`);
  }
  assert.ok(specWeight('cloud.spec.mjs') < specWeight('court-replay.spec.mjs') / 10);
  assert.ok(specWeight('discovery.spec.mjs') < specWeight('covens.spec.mjs') / 5);

  const plan = shardPlan('mobile-webkit', 5);
  const weights = plan.map(b => b.weight);
  const ratio = Math.max(...weights) / Math.min(...weights);
  assert.ok(ratio <= 1.25, `mobile-webkit shard weight ratio ${ratio.toFixed(2)} (${weights.join(',')}) > 1.25`);

  const top8 = Object.entries(MEASURED_WEIGHT)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name]) => `test/browser/${name}`);
  for (let i = 0; i < plan.length; i++) {
    const count = top8.filter(s => plan[i].specs.includes(s)).length;
    assert.ok(count <= 2, `mobile-webkit shard ${i + 1}/5 has too many top-8 heavy specs (${count})`);
  }
});
