import test from 'node:test';
import assert from 'node:assert/strict';
import { accomplicePerks } from '../src/engine/accomplices.js';
import { dailyBoard, dailyBoards, completeDaily, normalizePuzzles, snapshot, move, hint, board } from '../src/engine/puzzles.js';
import {
  seededRandom, frenzyStart, frenzyStep, frenzyLunge, stackStart, stackDrop,
  seanceStart, seanceShown, seanceInput, whackStart, whackHit, whackStep
} from '../src/engine/arcade.js';

const starPet = {
  id: 'p1', name: 'Mothra', traits: ['thief'],
  stats: { cute: 8, menace: 8, damp: 8, mystique: 8 },
  art: { anatomy: { hasWings: true, hasArms: true, hasTentacles: true }, creature: { eye: 'third' } }
};

test('accomplice perks activate in free play and disable in ranked modes', () => {
  const f = accomplicePerks(starPet, 'frenzy');
  assert.equal(f.active, true);
  assert.equal(f.flutterLunge, true);
  assert.equal(f.reachMult, 1.15);
  assert.equal(f.dampShield, true);
  assert.equal(accomplicePerks(starPet, 'frenzy', { ranked: true }).active, false);
  assert.equal(accomplicePerks(starPet, 'stack').nudgeEvery, 5);
  assert.equal(accomplicePerks(starPet, 'seance').windowMult, 1.15);
  assert.equal(accomplicePerks(starPet, 'seance').glintOpening, true);
  assert.equal(accomplicePerks(starPet, 'whack').lifeMult, 1.15);
  assert.equal(accomplicePerks(starPet, 'whack').widowSparkle, true);
  assert.equal(accomplicePerks(starPet, 'pairs').freeNudge, 'pairs');
  assert.equal(accomplicePerks(starPet, 'path').freeNudge, 'path');
  assert.equal(accomplicePerks(starPet, 'lights').freeNudge, 'lights');
});

test('procedural daily puzzle boards are deterministic per day and vary across days', () => {
  const a1 = dailyBoard('lights', '2026-12-25');
  const a2 = dailyBoard('lights', '2026-12-25');
  const b1 = dailyBoard('lights', '2026-12-26');
  assert.equal(a1.dark, a2.dark);
  assert.deepEqual(a1.links, a2.links);
  assert.notEqual(a1.dark, b1.dark);
  const p = dailyBoard('pairs', '2026-12-25');
  assert.equal(p.size, 16);
  assert.ok(p.mimicPair >= 0 && p.mimicPair < 8);
  const t = dailyBoard('path', '2026-12-25');
  assert.ok(t.route.length >= 12);
  assert.ok(t.subkey != null && t.cracked.length >= 1);
  // Existing 36 boards remain untouched
  assert.equal(board('lights', 0).width, 3);
});

test('Feeding Frenzy supports damp shield, lunge/chomp, and cursed treats', () => {
  const perks = accomplicePerks(starPet, 'frenzy');
  const g = frenzyStart(seededRandom(5), null, perks);
  assert.equal(g.dampShield, true);
  g.items.push({ id: 1, kind: 'soap', x: g.x, y: 0.85, vy: 0 });
  const ev = frenzyStep(g, 0.01);
  assert.ok(ev.some(e => e.type === 'shield'));
  assert.equal(g.lives, 3);
  assert.equal(g.dampShield, false);
  const startX = g.x;
  assert.equal(frenzyLunge(g), true);
  assert.notEqual(g.x, startX);
  assert.equal(frenzyLunge(g), false); // on cooldown
});

test('Coffin Stack specialty coffins and Grave Whack wisp/double burial work', () => {
  const s = stackStart(seededRandom(1), null, accomplicePerks(starPet, 'stack'));
  for (let i = 0; i < 5; i++) {
    s.mover.x = s.stack.at(-1).x;
    stackDrop(s);
  }
  assert.equal(s.mover.kind, 'lead');
  s.mover.x = s.stack.at(-1).x;
  stackDrop(s);
  assert.equal(s.stack.at(-1).kind, 'lead');
  const w = whackStart(seededRandom(2), null, accomplicePerks(starPet, 'whack'));
  w.fogActive = true;
  w.holes[0] = { id: 1, kind: 'hand', age: 0, life: 2 };
  w.holes[1] = { id: 2, kind: 'hand', age: 0, life: 2 };
  w.holes[2] = { id: 3, kind: 'wisp', age: 0, life: 2 };
  whackHit(w, 0);
  whackStep(w, 0.1);
  const dbl = whackHit(w, 1);
  assert.equal(dbl.doubleBurial, true);
  const wf = whackHit(w, 2);
  assert.equal(wf.clearedFog, true);
  assert.equal(w.fogActive, false);
});

test('The Séance accepts phantom skip when a phantom note is active', () => {
  const g = seanceStart(seededRandom(4), null, accomplicePerks(starPet, 'seance'));
  seanceShown(g);
  g.phantom = g.seq.map((_, i) => i === 0);
  const res = seanceInput(g, 'skip');
  assert.equal(res.ok, true);
  assert.equal(g.pos, 1);
});

test('daily trio stars and mid-run saves stay separate from campaign best and cracked stones collapse behind you', () => {
  const day = '2026-12-25';
  const ids = dailyBoards(day);
  const t = dailyBoard('path', day);
  const crackedIdx = t.cracked[0];
  const crackedPos = t.route.indexOf(crackedIdx);
  // Follow the authored route up to and one stone past the cracked flagstone.
  for (let i = 1; i <= crackedPos + 1; i++) {
    assert.equal(move(t, t.route[i]), true, 'step ' + i);
  }
  assert.deepEqual(t.collapsed, [crackedIdx]);
  // Backtracking onto the collapsed cracked stone is now refused.
  assert.equal(move(t, crackedIdx), false);
  assert.equal(t.blockedByCollapse, true);
  // Continue forward to finish for 3 stars.
  for (let i = crackedPos + 2; i < t.route.length; i++) {
    assert.equal(move(t, t.route[i]), true, 'forward step ' + i);
  }
  assert.equal(t.won, true);

  // Mid-run save and daily star survive normalizePuzzles without writing campaign best.
  const mid = dailyBoard('path', day);
  move(mid, mid.route[1]);
  const puzzles = normalizePuzzles({
    best: {},
    runs: {},
    daily: { day, solved: [ids[0]], stars: { lights: 3 }, runs: { path: snapshot(mid) } }
  });
  assert.deepEqual(puzzles.best, {});
  assert.deepEqual(puzzles.daily.solved, [ids[0]]);
  assert.equal(puzzles.daily.stars.lights, 3);
  assert.deepEqual(puzzles.daily.runs.path.steps, [mid.route[0], mid.route[1]]);
  // completeDaily still reports completion cleanly on the third daily solve.
  puzzles.daily.stars.pairs = 2;
  assert.equal(completeDaily(puzzles, ids[1], day), false);
  puzzles.daily.stars.path = 3;
  assert.equal(completeDaily(puzzles, ids[2], day), true);
});
