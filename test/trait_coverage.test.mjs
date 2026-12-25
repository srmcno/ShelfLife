import test from 'node:test';
import assert from 'node:assert/strict';
import { TRAITS } from '../src/content/traits.js';
import { TRAIT_CARE } from '../src/content/care.js';
import { TRAIT_FIDGETS, ACT_IDS } from '../src/art/animator.js';
import { PARTY_ROLES, JUROR_ROLES, roleTraits } from '../src/engine/court-traits.js';
import { residentVoice } from '../src/engine/resident-memory.js';
import { favoriteFor } from '../src/engine/life.js';

const DASH_RE = /[\u2013\u2014]/;

test('all 65 traits have valid TRAIT_FIDGETS coverage', () => {
  const actSet = new Set(ACT_IDS);
  for (const trait of TRAITS) {
    assert.ok(Object.hasOwn(TRAIT_FIDGETS, trait.id), `Missing TRAIT_FIDGETS entry for ${trait.id}`);
    const weights = TRAIT_FIDGETS[trait.id];
    assert.ok(Object.keys(weights).length > 0, `Empty TRAIT_FIDGETS entry for ${trait.id}`);
    for (const actId of Object.keys(weights)) {
      assert.ok(actSet.has(actId), `Invalid act ${actId} for trait ${trait.id}`);
    }
  }
});

test('all non-neutral traits (64/65) map to Shelf Court roles while damp stays neutral', () => {
  const party = new Set(PARTY_ROLES.flatMap(r => roleTraits(r)));
  const juror = new Set(JUROR_ROLES.flatMap(r => roleTraits(r)));
  assert.ok(!party.has('damp') && !juror.has('damp'), 'damp must remain neutral');
  for (const trait of TRAITS) {
    if (trait.id === 'damp') continue;
    assert.ok(party.has(trait.id) || juror.has(trait.id), `Trait ${trait.id} missing from court-traits.js`);
  }
});

test('all 65 traits have short TRAIT_CARE entries without dashes or placeholders', () => {
  for (const trait of TRAITS) {
    const entry = TRAIT_CARE[trait.id];
    assert.ok(entry, `Missing TRAIT_CARE entry for ${trait.id}`);
    assert.deepEqual(Object.keys(entry).sort(), ['clean', 'food', 'fuss'], `Wrong keys for ${trait.id}`);
    for (const [need, lines] of Object.entries(entry)) {
      assert.ok(Array.isArray(lines) && lines.length >= 1, `No ${need} lines for ${trait.id}`);
      for (const line of lines) {
        assert.ok(line.length <= 100, `Line too long (${line.length}) for ${trait.id}.${need}: ${line}`);
        assert.doesNotMatch(line, /[{}]/, `Unresolved placeholder in ${trait.id}.${need}`);
        assert.doesNotMatch(line, DASH_RE, `Disallowed dash in ${trait.id}.${need}: ${line}`);
      }
    }
  }
});

test('all 65 traits map to a distinct non-plain residentVoice and valid favoriteFor snack', () => {
  const voices = new Set();
  const snacks = new Set();
  for (const trait of TRAITS) {
    const v = residentVoice({ traits: [trait.id] });
    assert.notEqual(v, 'plain', `Trait ${trait.id} fell back to plain voice`);
    voices.add(v);
    const fav = favoriteFor({ traits: [trait.id] });
    assert.ok(fav && fav.name && fav.kind && fav.line, `Invalid snack for ${trait.id}`);
    assert.doesNotMatch(fav.name, DASH_RE, `Disallowed dash in snack name for ${trait.id}`);
    assert.doesNotMatch(fav.line, DASH_RE, `Disallowed dash in snack line for ${trait.id}`);
    snacks.add(fav.name);
  }
  assert.equal(residentVoice({ traits: [] }), 'plain', 'traitless resident keeps plain voice');
  assert.equal(voices.size, 5, 'all 5 resident voices are used');
  assert.ok(snacks.size >= 10, `expected varied snacks, got ${snacks.size}`);
});
