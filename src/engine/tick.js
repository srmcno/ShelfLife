import { detectShelfCombos } from '../engine/shelf-combos.js';
import { socialTie } from './household.js';
import { artPersonality } from './personality.js';
import { TRAIT_BY_ID } from '../content/traits.js';
import { PROPS } from '../content/props.js';
import { DECAY } from '../content/copy.js';
import { propById, petById, clamp, HOUR, MAX_OFFLINE_HOURS, NIGHT_DECAY_FACTOR } from '../state.js';

export const MOOD_WORD = { content: 'Content', fine: 'Fine', annoyed: 'Annoyed', furious: 'Furious' };

export function hasTrait(pet, key) {
  return pet.traits.some(id => TRAIT_BY_ID[id] && TRAIT_BY_ID[id][key]);
}

export function isNight(date = new Date()) {
  const h = date.getHours();
  return h >= 20 || h < 7;
}

export function timePhase(date = new Date()) {
  const h = date.getHours();
  if (h >= 2 && h < 4) return 'witching';
  if (h >= 20 || h < 7) return 'night';
  if (h >= 17 && h < 20) return 'dusk';
  return 'day';
}

export function isAsleep(pet, date = new Date()) {
  return hasTrait(pet, 'nocturnal') && !isNight(date);
}

export function neighborSlots(index, slotCount) {
  const out = [];
  if (index % 6 > 0) out.push(index - 1);
  if (index % 6 < 5) out.push(index + 1);
  return out.filter(x => x >= 0 && x < slotCount);
}

export function neighborProps(state, index) {
  return neighborSlots(index, state.slots.length)
    .map(x => state.slots[x])
    .filter(Boolean)
    .map(id => propById(state, id))
    .filter(Boolean);
}

export function neighborPets(state, index) {
  return neighborSlots(index, state.slots.length)
    .map(x => state.slots[x])
    .filter(Boolean)
    .map(id => petById(state, id))
    .filter(Boolean);
}

export function decayRate(pet, need, state) {
  let r = DECAY[need];
  pet.traits.forEach(id => {
    const c = (TRAIT_BY_ID[id] && TRAIT_BY_ID[id].care) || {};
    if (c[need]) r *= c[need];
  });
  const i = state.slots.indexOf(pet.id);
  if (i >= 0) {
    if (need === 'fuss') {
      const neighbors = neighborPets(state,i);
      if (neighbors.some(p => artPersonality(p).halo)) r *= .9;
      if (neighbors.some(p => socialTie(state,pet,p) === 'allies')) r *= .85;
    }
    const nbrs = neighborProps(state, i);
    nbrs.forEach(pr => {
      if (pr.kind === 'lamp' && state.theatre?.lamps?.[pr.id] === false) return;
      const a = (PROPS[pr.kind] && PROPS[pr.kind].aura) || {};
      if (a[need]) r *= a[need];
    });
    if (hasTrait(pet, 'nocturnal') && nbrs.some(pr => pr.kind === 'lamp' && state.theatre?.lamps?.[pr.id] !== false) && need === 'fuss') r *= 1.5;
  }
  // Particulars, finally doing something: a damp resident attracts grime.
  const damp = pet.stats && typeof pet.stats.damp === 'number' ? pet.stats.damp : null;
  if (need === 'clean' && damp !== null) r *= 1 + (damp - 5) * 0.04;
  return r;
}

// Elapsed hours between two instants, with the night hours counted at
// NIGHT_DECAY_FACTOR. Split at actual local day/night boundaries: an absence
// from 19:30 to 20:30 contains half an hour of each, however often tick runs.
// Local calendar boundaries also account for daylight-saving changes.
export function effectiveHours(from, to) {
  if (!Number.isFinite(from) || !Number.isFinite(to) || !Number.isFinite(new Date(to).getTime())) return 0;
  let hours = (to - from) / HOUR;
  if (hours <= 0) return 0;
  hours = Math.min(hours, MAX_OFFLINE_HOURS);
  let out = 0;
  let cursor = to - hours * HOUR;
  while (cursor < to) {
    const date = new Date(cursor);
    const boundary = new Date(cursor);
    const hour = date.getHours();
    if (hour < 7) boundary.setHours(7, 0, 0, 0);
    else if (hour < 20) boundary.setHours(20, 0, 0, 0);
    else { boundary.setDate(boundary.getDate() + 1); boundary.setHours(7, 0, 0, 0); }
    const end = Math.min(to, boundary.getTime());
    if (!(end > cursor)) break;
    out += ((end - cursor) / HOUR) * (isNight(date) ? NIGHT_DECAY_FACTOR : 1);
    cursor = end;
  }
  return out;
}

export function tick(state, now = Date.now()) {
  if (!Number.isFinite(now) || !Number.isFinite(new Date(now).getTime())) return false;
  if (!Number.isFinite(state.lastTick)) { state.lastTick = now; return false; }
  // A clock correction must not charge the same elapsed time twice.
  if (now <= state.lastTick) return false;
  const hours = effectiveHours(state.lastTick, now);
  const combos=detectShelfCombos(state).active;
  const nightHours=Math.max(0,(Math.min(MAX_OFFLINE_HOURS,(now-state.lastTick)/HOUR)-hours)*NIGHT_DECAY_FACTOR/(1-NIGHT_DECAY_FACTOR));
  state.pets.forEach(pet => {
    ['food', 'fuss', 'clean'].forEach(k => {
      pet.needs[k] = clamp(pet.needs[k] - decayRate(pet, k, state) * (k==='fuss' && combos.some(x=>x.petId===pet.id&&x.id==='graveyard') ? hours-.15*Math.min(hours,nightHours):hours), 0, 100);
    });
  });
  state.lastTick = now;
  return true;
}

export function moodOf(pet) {
  const avg = (pet.needs.food + pet.needs.fuss + pet.needs.clean) / 3;
  if (avg >= 76) return 'content';
  if (avg >= 50) return 'fine';
  if (avg >= 26) return 'annoyed';
  return 'furious';
}

export function worstNeed(pet) {
  let k = 'food';
  ['fuss', 'clean'].forEach(n => { if (pet.needs[n] < pet.needs[k]) k = n; });
  return k;
}
