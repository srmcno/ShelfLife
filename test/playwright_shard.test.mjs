import test from 'node:test';
import assert from 'node:assert/strict';
import { specsForProject, shardSpecs } from '../scripts/playwright_shard.mjs';

test('playwright_shard covers 100% of browser specs with zero duplicates or omissions across all projects', () => {
  for (const [project, total] of [
    ['desktop-chromium', 5],
    ['mobile-chromium', 5],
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

  // Heavy 'a..c' specs must be spread across distinct shards rather than piling onto shard 1
  const heavy = ['test/browser/arcade-juice.spec.mjs', 'test/browser/court-replay.spec.mjs', 'test/browser/covens.spec.mjs', 'test/browser/coop.spec.mjs'];
  for (let part = 1; part <= 5; part++) {
    const slice = shardSpecs('mobile-webkit', part, 5);
    const count = heavy.filter(h => slice.includes(h)).length;
    assert.ok(count <= 2, `mobile-webkit shard ${part}/5 has too many heavy a..c specs (${count})`);
  }
});
