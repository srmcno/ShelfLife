// Leaf grudge tracking shared by achievements.js, stories.js, and mayhem.js to break circular imports.
import { GRUDGE_LINES } from '../content/copy.js';
import { neighborSlots } from './tick.js';
import { pick, addNote, clamp, GRUDGE_LOG_MAX } from '../state.js';
import { remember } from './memory-log.js';

export const GRUDGE_COOLDOWN_MS = 60 * 60 * 1000;
export const GRUDGE_STAGE_AT = [5, 12, 20];

export function grudgeStageFor(grudges) {
  let stage = 0;
  GRUDGE_STAGE_AT.forEach((t, i) => { if (grudges >= t) stage = i + 1; });
  return stage;
}

export function checkGrudgeEscalation(state, pet) {
  const newStage = grudgeStageFor(pet.grudges);
  if (newStage <= pet.grudgeStage) return false;
  pet.grudgeStage = newStage;
  remember(state, 'A thicker file', pet.name + ' has reached grievance stage ' + newStage + ' with ' + pet.grudges + ' complaints on record.', Date.now(), 'grudge');
  const lines = GRUDGE_LINES[newStage] || [];
  if (!lines.length) return false;
  addNote(state, pick(lines).replace(/\{n\}/g, pet.name), pet.name, 'angry');
  if (newStage === 1) {
    pet.bond = clamp(pet.bond - 1, 0, 25);
  } else if (newStage === 2) {
    pet.bond = clamp(pet.bond - 2, 0, 25);
    const i = state.slots.indexOf(pet.id);
    if (i >= 0) {
      const nbrs = neighborSlots(i, state.slots.length).filter(x => state.slots[x]);
      if (nbrs.length) {
        const j = pick(nbrs);
        const tmp = state.slots[i]; state.slots[i] = state.slots[j]; state.slots[j] = tmp;
      }
    }
  } else if (newStage === 3) {
    pet.bond = clamp(pet.bond - 3, 0, 25);
  }
  return true;
}

export function fileGrudge(state, pet, why, now = Date.now(), opts = {}) {
  if (!state || !pet) return false;
  if (!opts.force && now - (pet.lastGrudgeAt || 0) < GRUDGE_COOLDOWN_MS) return false;
  pet.grudges = (pet.grudges || 0) + 1;
  if (!opts.force) pet.lastGrudgeAt = now;
  if (!Array.isArray(pet.grudgeLog)) pet.grudgeLog = [];
  pet.grudgeLog.push({ why: String(why || 'unspecified').slice(0, 80), at: now });
  if (pet.grudgeLog.length > GRUDGE_LOG_MAX) pet.grudgeLog.splice(0, pet.grudgeLog.length - GRUDGE_LOG_MAX);
  checkGrudgeEscalation(state, pet);
  return true;
}
