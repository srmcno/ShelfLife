import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PROP_ART } from '../src/content/props.js';
import { STAMP_SVG } from '../src/art/stamps.js';
import { propUsageCount } from '../src/engine/behavior.js';

test('propUsageCount safely reads stored prop usage counts', () => {
  assert.equal(propUsageCount(null, 'p1'), 0);
  assert.equal(propUsageCount({ behavior: { props: {} } }, 'p1'), 0);
  assert.equal(propUsageCount({ behavior: { props: { p1: { uses: 2 } } } }, 'p1'), 2);
});

test('stateful props contain their Phase 1 SVG layers', () => {
  assert.ok(PROP_ART.bowl.includes('bowl-state-full'));
  assert.ok(PROP_ART.bowl.includes('bowl-state-half'));
  assert.ok(PROP_ART.bowl.includes('bowl-state-spent'));
  assert.ok(PROP_ART.tub.includes('tub-puddles'));
  assert.ok(PROP_ART.tub.includes('tub-murky'));
  assert.ok(PROP_ART.mat.includes('mat-l-w') && PROP_ART.mat.includes('mat-l-e2'));
  assert.ok(PROP_ART.mat.includes('mat-scratch-1') && PROP_ART.mat.includes('mat-scratch-2'));
  assert.ok(PROP_ART.mirror.includes('prop-mirror-tint') && PROP_ART.mirror.includes('prop-mirror-glass'));
  assert.ok(PROP_ART.clock.includes('prop-hand-hr') && PROP_ART.clock.includes('prop-hand-min'));
  const flakes = [...PROP_ART.globe.matchAll(/class="prop-snow"/g)].length;
  assert.ok(flakes >= 8, `expected >=8 snow flakes in globe, got ${flakes}`);
});

test('freehand eye and mouth stamps include matching dynamic expression overlays', () => {
  for (const kind of ['eyes', 'bigeye']) {
    for (const cls of ['st-base', 'st-expr-glee', 'st-expr-glare', 'st-expr-shock']) {
      assert.ok(STAMP_SVG[kind].includes(cls), `${kind} stamp missing ${cls}`);
    }
  }
  for (const cls of ['st-base', 'st-expr-chew', 'st-expr-glee', 'st-expr-glare', 'st-expr-yawn', 'st-expr-snore', 'st-expr-shock']) {
    assert.ok(STAMP_SVG.grin.includes(cls), `grin stamp missing ${cls}`);
  }
});

test('studio Step 2 blurb copy and blank-canvas guard are wired', () => {
  const studio = readFileSync(new URL('../src/art/studio.js', import.meta.url), 'utf8');
  assert.ok(studio.includes('identity:'), 'missing identity blurb');
  assert.ok(studio.includes('syncBlurb()'), 'missing syncBlurb call');
  assert.ok(studio.includes("steps.querySelector('#studioIdentityStep').addEventListener('click'"));
  assert.ok(studio.includes("if (mode === 'draw' && isEmpty() && !stamps.length)"), 'missing blank draw guard');
  assert.ok(!studio.includes('class="btn btn-primary" id="quickAdopt"'), 'quickAdopt should be demoted from primary pink');
});

test('main.js no longer keeps a shadowed Escape keydown listener', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(!main.includes("if (e.key !== 'Escape') return;"));
});
