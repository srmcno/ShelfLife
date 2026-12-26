import { detectShelfCombos } from './shelf-combos.js';
import { learnCare } from './household.js';
import { rememberEcho } from '../household-echoes.js';
import { dailyActivity, recordScene } from './life.js';
import { contextualCare } from './observations.js';
import { TRAIT_CARE } from '../content/care.js';
import { tick, isAsleep } from './tick.js';
import { ASLEEP_LINES, OVERFED, CARE_LINES, ROUNDS_NOTES, ROUNDS_NAMED, ROUNDS_TOASTS } from '../content/copy.js';
import { clamp, pick, addNote, recordCare } from '../state.js';
import { recordEscapadeEvent } from '../escapade-state.js';
import { rewardCare, rewardRounds } from './mayhem.js';

export const CARE_GAIN = { food: 34, fuss: 38, clean: 42 };
const CRAVING_NEEDS = ['food', 'fuss', 'clean'];
const CRAVING_LABELS = {
  food: ['Craves crumbs', 'Wants a midnight nibble', 'Wants fermented plums'],
  fuss: ['Craves applause', 'Wants chin scratches', 'Wants a witness'],
  clean: ['Craves a damp sponge', 'Wants a dust-off', 'Wants warm suds']
};

export function careCraving(pet, now = Date.now()) {
  if (!pet) return null;
  const bucket = Math.floor(now / (4 * 3600 * 1000));
  const id = String(pet.id || '');
  let h = 2166136261 ^ bucket;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  const idx = (h >>> 0) % 3;
  const need = CRAVING_NEEDS[idx];
  const labels = CRAVING_LABELS[need];
  const label = labels[((h >>> 4) % labels.length + labels.length) % labels.length];
  return { need, label };
}

export const ROUNDS_COOLDOWN = 60000;
export function roundsWait(state, now = Date.now()) {
  return Number.isFinite(state.lastRounds) && state.lastRounds > 0 ? Math.max(0, state.lastRounds + ROUNDS_COOLDOWN - now) : 0;
}
// Shared by the UI and execution so the preview includes sleep, saturation,
// and the 100-point cap rather than promising the nominal base gain.
export function previewCare(pet, need, now = Date.now(), state = null) {
  const before = pet.needs[need];
  const asleep = isAsleep(pet, new Date(now));
  const factor = asleep ? .5 : before > 78 ? .25 : 1;
  // A cute resident gets a little more out of being fussed over. Particulars
  // are shown on every card; this is one of the four places they act.
  const cute = pet.stats && typeof pet.stats.cute === 'number' ? pet.stats.cute : 5;
  const charm = need === 'fuss' ? 1 + (cute - 5) * 0.03 : 1;
  const tea=need==='fuss' && state && detectShelfCombos(state).active.some(x=>x.id==='gossip'&&x.petId===pet.id);
  return { gain: Math.min(100 - before, Math.round(CARE_GAIN[need] * factor * charm)+(tea?2:0)), useful: before < 72,
    reason: asleep ? 'Sleepy · half effect' : before >= 72 ? 'Already comfortable' : pet.bond >= 25 ? 'Trust is full' : 'Builds trust' };
}

export function careFor(state, pet, need, now = Date.now()) {
  tick(state, now);
  const before = pet.needs[need];
  const preview = previewCare(pet, need, now, state);
  const gain = preview.gain;
  let line;
  if (isAsleep(pet, new Date(now))) {
    line = pick(ASLEEP_LINES);
  } else if (before > 78) {
    line = pick(OVERFED[need]);
  } else {
    const contextual = contextualCare(state, pet, need, now);
    const specific = (pet.traits || []).flatMap(t => TRAIT_CARE[t]?.[need] || []);
    line = pick(contextual.length && Math.random() < .6 ? contextual : specific.length && Math.random() < .5 ? specific : CARE_LINES[need]);
  }
  pet.needs[need] = clamp(before + gain, 0, 100);
  // The only choke point where the game learns who you went to, in what order,
  // and how long you kept fussing. Read back by the state-aware notes in loop.js.
  recordCare(state, pet, need, now);
  recordEscapadeEvent(state, { kind: 'care', petIds: [pet.id], need }, now);
  const learning = learnCare(state,pet,need,before,now);
  if (learning?.line && !isAsleep(pet,new Date(now))) line = learning.line;
  if (gain > 0 && need === 'food' && !state.householdEchoes?.openingDone && rememberEcho(state,'opening',pet.id,'opening:'+pet.id,now)) line += ' It buries one crumb in a matchbox. A woodlouse immediately begins taking measurements for the next coffin. “I am still chewing, you little optimist.”';
  else if (gain > 0 && need === 'clean') rememberEcho(state,'bath',pet.id,'bath:'+pet.id+':'+now,now);
  if(gain>0 && dailyActivity(state,'care',now)) recordScene(state,'care','A small kindness',pet.name+': '+line,[pet.id],now);
  let bondGained = false;
  const craving = careCraving(pet, now);
  const cravingMet = !!(craving && craving.need === need && before < 72 && !isAsleep(pet, new Date(now)));
  if (before < 72) {
    const beforeCared = pet.cared;
    pet.cared += cravingMet ? 2 : 1;
    if (state.stories) state.stories.careActions = (Number(state.stories.careActions) || 0) + 1;
    if ((beforeCared % 3) + (cravingMet ? 2 : 1) >= 3) {
      const previousBond = pet.bond;
      pet.bond = clamp(pet.bond + 1, 0, 25);
      bondGained = pet.bond > previousBond;
    }
  }
  if (cravingMet) line += ' (Exactly what it was craving: double bond credit!)';
  if (learning?.key) recordScene(state,'household',learning.title,pet.name + ' · ' + learning.line,[pet.id],now,{key:learning.key});
  const souls = rewardCare(state, need, pet.needs[need] - before, now);
  return { message: pet.name + ': ' + line, bondGained, gain: pet.needs[need] - before, souls, cravingMet };
}

export function doRounds(state, now = Date.now()) {
  tick(state, now);
  if (!state.pets.length) return null;
  const remaining = roundsWait(state, now);
  if (remaining) return { cooling: true, message: 'The trolley is being restocked. Try again in ' + Math.ceil(remaining / 1000) + ' seconds.' };
  state.lastRounds = now;
  state.pets.forEach(pet => {
    ['food', 'fuss', 'clean'].forEach(k => { pet.needs[k] = clamp(pet.needs[k] + 13, 0, 100); });
  });
  // Who was first and who was last is read off the shelf order, so the note can
  // hold it against you by name.
  const inOrder = state.slots.map(id => state.pets.find(p => p.id === id)).filter(Boolean);
  const first = inOrder[0], last = inOrder[inOrder.length - 1];
  const named = inOrder.length >= 2 && first !== last && Math.random() < 0.4;
  const text = named
    ? pick(ROUNDS_NAMED).replace(/\{first\}/g, first.name).replace(/\{last\}/g, last.name).replace(/\{n\}/g, String(inOrder.length))
    : pick(ROUNDS_NOTES);
  addNote(state, text, 'the shelf', 'note');
  const souls = rewardRounds(state, now);
  return { message: pick(ROUNDS_TOASTS), souls };
}
