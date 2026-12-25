import { areRivals } from './pair-sagas.js';

// Pure leaf module shared by shelf rendering, drawOmen, and stepFeudArc so
// prop placement combos produce real gameplay benefits with zero circular imports.
export const PARLOUR_SHRINE_OMEN_BONUS = 4;

export function detectShelfCombos(state) {
  const slots = Array.isArray(state?.slots) ? state.slots : [];
  const pets = new Map((Array.isArray(state?.pets) ? state.pets : []).map(p => [p.id, p]));
  const props = new Map((Array.isArray(state?.props) ? state.props : []).map(p => [p.id, p]));
  const shrineSlots = new Set();
  const shrinePetIds = new Set();
  const truceSlots = new Set();
  const trucePetIds = new Set();
  const feudArcs = state?.feudArcs || {};
  const hasActiveFeud = pet => {
    for (let j = 0; j < slots.length; j++) {
      const other = pets.get(slots[j]);
      if (!other || other.id === pet.id) continue;
      const sameRowAdj = Math.floor(j / 6) === Math.floor(slots.indexOf(pet.id) / 6) && Math.abs(j - slots.indexOf(pet.id)) === 1;
      const key = [pet.id, other.id].sort().join('|');
      if (sameRowAdj && areRivals(pet, other) && !feudArcs[key]?.truce) return true;
    }
    return false;
  };
  for (let i = 0; i < slots.length; i++) {
    const pet = pets.get(slots[i]);
    if (!pet) continue;
    const r = Math.floor(i / 6);
    const nearKinds = new Set();
    for (let j = r * 6; j < r * 6 + 6 && j < slots.length; j++) {
      const prop = props.get(slots[j]);
      if (prop && Math.abs(j - i) <= 2) nearKinds.add(prop.kind);
    }
    if (nearKinds.has('candle') && (nearKinds.has('board') || nearKinds.has('skull')) && (pet.stats?.mystique ?? 0) >= 7) {
      shrineSlots.add(i);
      shrinePetIds.add(pet.id);
    }
    if (nearKinds.has('teacup') && nearKinds.has('musicbox')) {
      const prev = i % 6 > 0 ? pets.get(slots[i - 1]) : null;
      const next = i % 6 < 5 ? pets.get(slots[i + 1]) : null;
      if (hasActiveFeud(pet) || (prev && areRivals(pet, prev)) || (next && areRivals(pet, next))) {
        truceSlots.add(i);
        trucePetIds.add(pet.id);
      }
    }
  }
  return { shrineSlots, shrinePetIds, truceSlots, trucePetIds };
}

export function hasParlourShrine(state) {
  return detectShelfCombos(state).shrinePetIds.size > 0;
}

export function hasCivilizedTruce(state, petA, petB) {
  const { trucePetIds } = detectShelfCombos(state);
  if ((petA?.id && trucePetIds.has(petA.id)) || (petB?.id && trucePetIds.has(petB.id))) return true;
  const slots = Array.isArray(state?.slots) ? state.slots : [];
  const props = new Map((Array.isArray(state?.props) ? state.props : []).map(p => [p.id, p]));
  for (const pet of [petA, petB]) {
    if (!pet?.id) continue;
    const i = slots.indexOf(pet.id);
    if (i < 0) continue;
    const r = Math.floor(i / 6);
    const nearKinds = new Set();
    for (let j = r * 6; j < r * 6 + 6 && j < slots.length; j++) {
      const prop = props.get(slots[j]);
      if (prop && Math.abs(j - i) <= 2) nearKinds.add(prop.kind);
    }
    if (nearKinds.has('teacup') && nearKinds.has('musicbox')) return true;
  }
  return false;
}
