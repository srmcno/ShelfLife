import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { householdFidget, householdDuet, fidgetBias } from '../src/art/animator.js';
import { householdProfile, learnCare, socialTie } from '../src/engine/household.js';

const styles = readFileSync(new URL('../css/animation.css', import.meta.url), 'utf8');
test('teaching different specialties changes the idle gesture without changing birth traits', () => {
  const pet = { id: 'a', traits: ['clean'] };
  const state = { pets: [pet], slots: ['a'] };
  const clips = new Set();
  for (const need of ['food', 'clean', 'fuss']) {
    for (let i = 0; i < 5; i++) learnCare(state, pet, need, 42);
    const p = householdProfile(state, pet);
    assert.equal(p.learned, true);
    assert.equal(p.favorite, need);
    const act = householdFidget(p.favorite, 'fine', false);
    clips.add(act.name);
    assert.ok(styles.includes('@keyframes ' + act.name + ' {'));
    for (const mood of ['furious', 'asleep', 'annoyed']) assert.equal(householdFidget(need, mood, false), null);
    assert.equal(householdFidget(need, 'content', true), null);
  }
  assert.equal(clips.size, 3);
  assert.equal(householdFidget('', 'fine', false), null);
  assert.equal(fidgetBias(pet.traits.join(' ')).preen, 4);
});

test('idle partners acknowledge friendship, lean together as allies and turn away during a grudge', () => {
  const a = {id:'a'}, b = {id:'b'};
  const tie = { affinity: 0 }, state = {household:{ties:{'a|b':tie}}};
  for (const [affinity, id] of [[2,'salute'], [4,'huddle'], [-1,'snub']]) {
    tie.affinity = affinity;
    const kind = socialTie(state, b, a);
    const duet = householdDuet(kind, 'content', 'fine');
    assert.equal(duet.id, id);
    assert.equal(!!duet.avert, affinity < 0);
    assert.ok(duet.b.delay > 0 && duet.b.delay < duet.a.ms);
    for (const clip of [duet.a, duet.b]) assert.ok(styles.includes('@keyframes ' + clip.name + ' {'));
    assert.equal(householdDuet(kind, 'fine', 'asleep'), null);
    assert.equal(householdDuet(kind, 'asleep', 'content'), null);
  }
  assert.equal(householdDuet('rivals', 'fine', 'content'), null);
  assert.equal(householdDuet(null, 'fine', 'content'), null);
});
