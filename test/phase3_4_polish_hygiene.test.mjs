import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blankState, defaultNeeds } from '../src/state.js';
import { careCraving, careFor } from '../src/engine/care.js';
import { describeEmergency, resolveEmergency, accrueMayhem, drawOmen, omenGift } from '../src/engine/mayhem.js';
import { detectShelfCombos, hasParlourShrine, hasCivilizedTruce, PARLOUR_SHRINE_OMEN_BONUS } from '../src/engine/shelf-combos.js';
import { stepFeudArc, feudPairKey } from '../src/engine/achievements.js';
import { mayhemState } from '../src/mayhem-state.js';
import { CURIOS } from '../src/content/mayhem.js';
import { esc, escapeHtml } from '../src/esc.js';

const ROOT = fileURLToPath(new URL('../src/', import.meta.url));

function makePet(id, overrides = {}) {
  return {
    id,
    name: 'Resident ' + id,
    traits: [],
    stats: { cute: 5, menace: 5, damp: 5, mystique: 5 },
    needs: defaultNeeds(),
    bond: 0,
    cared: 0,
    grudges: 0,
    grudgeStage: 0,
    ...overrides
  };
}

test('careCraving rotates deterministically every 4 hours and careFor grants double bond credit', () => {
  const now = new Date(2026, 9, 31, 12, 0, 0).getTime();
  const s = blankState();
  const pet = makePet('crave1', { needs: { food: 10, fuss: 10, clean: 10 } });
  s.pets.push(pet);
  s.slots[0] = pet.id;
  s.lastTick = now;

  const first = careCraving(pet, now);
  const sameBucket = careCraving(pet, now + 60 * 60 * 1000);
  assert.deepEqual(first, sameBucket);
  assert.ok(['food', 'fuss', 'clean'].includes(first.need));

  const res = careFor(s, pet, first.need, now);
  assert.equal(res.cravingMet, true);
  assert.equal(pet.cared, 2);

  pet.needs[first.need] = 10;
  const second = careFor(s, pet, first.need, now);
  assert.equal(second.cravingMet, true);
  assert.equal(second.bondGained, true);
  assert.equal(pet.bond, 1);
  assert.equal(pet.cared, 4);
});

test('describeEmergency attaches curio/specialist intervention and choice C pays bonus souls', () => {
  const now = new Date(2026, 9, 31, 18, 0, 0).getTime();
  const s = blankState();
  const a = makePet('p1', { name: 'Mabel' });
  const b = makePet('p2', { name: 'Barnaby', stats: { cute: 4, menace: 5, damp: 4, mystique: 8 } });
  s.pets.push(a, b);
  s.slots[0] = a.id;
  s.slots[1] = b.id;
  accrueMayhem(s, now, () => 0.1);
  const m = mayhemState(s);
  assert.ok(m.queue.length >= 1, 'emergency queued');

  // With a curio owned, intervention prefers curio deployment.
  const curioId = CURIOS[0].id;
  m.curios[curioId] = 1;
  const withCurio = describeEmergency(s, m.queue[0]);
  assert.equal(withCurio.intervention?.kind, 'curio');
  assert.equal(withCurio.intervention?.bonus, 6);

  // Without curios, a high-mystique/menace neighbor acts as specialist.
  delete m.curios[curioId];
  const withSpec = describeEmergency(s, m.queue[0]);
  if (withSpec.a.id !== b.id && withSpec.b?.id !== b.id) {
    assert.equal(withSpec.intervention?.kind, 'specialist');
  } else {
    // Re-add a third specialist so neither emergency actor is excluded.
    const c = makePet('p3', { name: 'Judge', stats: { cute: 2, menace: 9, damp: 2, mystique: 8 } });
    s.pets.push(c);
    s.slots[2] = c.id;
    const withThird = describeEmergency(s, m.queue[0]);
    assert.equal(withThird.intervention?.kind, 'specialist');
  }

  // Choice C resolves deterministically with +6 bonus souls.
  m.curios[curioId] = 1;
  const targetUid = m.queue[0].uid;
  const beforeSouls = m.souls;
  const result = resolveEmergency(s, targetUid, 2, now, () => 0.5);
  assert.ok(result);
  assert.equal(result.stamp, 'CURIO FILED');
  assert.equal(result.tone, 'weird');
  assert.ok(result.souls >= 16);
  const choreSouls = (result.chores || []).reduce((sum, c) => sum + (c.souls || 0), 0);
  assert.equal(m.souls, beforeSouls + result.souls + choreSouls);

  // Standard choices 0/1 still resolve normally if another emergency is queued.
  if (m.queue.length) {
    const std = resolveEmergency(s, m.queue[0].uid, 0, now, () => 0.5);
    assert.ok(std && std.stamp && std.tone);
  }
});

test('src/esc.js escapes HTML special characters and handles null/undefined', () => {
  assert.equal(esc, escapeHtml);
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
  assert.equal(esc(`<b class="x">'&'</b>`), '&lt;b class=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/b&gt;');
});

test('src/ ES module graph has zero circular imports', () => {
  const graph = new Map();
  const stripComments = code => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (full.endsWith('.js')) {
        const code = stripComments(fs.readFileSync(full, 'utf8'));
        const deps = [];
        for (const m of code.matchAll(/(?:import|export)\s+(?:[^'"`]*?\s+from\s+)?['"](\.\.?\/[^'"]+)['"]/g)) {
          const target = path.resolve(path.dirname(full), m[1]);
          if (fs.existsSync(target)) deps.push(path.relative(ROOT, target));
        }
        graph.set(path.relative(ROOT, full), [...new Set(deps)]);
      }
    }
  }
  walk(ROOT);

  const state = new Map();
  const stack = [];
  const cycles = [];
  function dfs(u) {
    state.set(u, 1);
    stack.push(u);
    for (const v of graph.get(u) || []) {
      const s = state.get(v) || 0;
      if (s === 0) dfs(v);
      else if (s === 1) cycles.push(stack.slice(stack.indexOf(v)).concat(v).join(' -> '));
    }
    stack.pop();
    state.set(u, 2);
  }
  for (const u of graph.keys()) if (!state.get(u)) dfs(u);
  assert.deepEqual(cycles, [], 'unexpected circular imports: ' + cycles.join('; '));
});

test('Parlour Shrine adds +4 Omen souls and Civilized Truce doubles truce odds', () => {
  const now = new Date(2026, 9, 31, 20, 0, 0).getTime();
  const s = blankState();
  const mystic = makePet('m1', { traits: ['nocturnal'], stats: { cute: 3, menace: 3, damp: 3, mystique: 8 } });
  const rival = makePet('r1', { traits: ['vain'], stats: { cute: 6, menace: 4, damp: 2, mystique: 4 } });
  s.pets.push(mystic, rival);
  s.props = [
    { id: 'pr1', kind: 'candle' },
    { id: 'pr2', kind: 'board' },
    { id: 'pr3', kind: 'teacup' },
    { id: 'pr4', kind: 'musicbox' }
  ];
  s.slots[0] = 'pr1'; s.slots[1] = 'm1'; s.slots[2] = 'pr2';
  s.slots[6] = 'pr3'; s.slots[7] = 'r1'; s.slots[8] = 'pr4';

  const combos = detectShelfCombos(s);
  assert.equal(combos.shrineSlots.has(1), true);
  assert.equal(hasParlourShrine(s), true);
  const omen = drawOmen(s, now, () => 0.1);
  assert.equal(omen.shrineBonus, PARLOUR_SHRINE_OMEN_BONUS);
  assert.equal(omen.gift, omenGift(1) + PARLOUR_SHRINE_OMEN_BONUS);

  assert.equal(hasCivilizedTruce(s, mystic, rival), true);
  const key = feudPairKey(mystic.id, rival.id);
  s.feudArcs[key] = { level: 2, truce: false, steppedAt: 0 };
  const oldRandom = Math.random;
  Math.random = () => 0.18; // Between 0.12 (normal) and 0.24 (Civilized Truce)
  try {
    assert.equal(stepFeudArc(s, key, mystic, rival, now), 'truce');
  } finally { Math.random = oldRandom; }
});
