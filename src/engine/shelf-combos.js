import { areRivals } from './pair-sagas.js';

// Pure leaf module shared by shelf rendering, drawOmen, and stepFeudArc so
// prop placement combos produce real gameplay benefits with zero circular imports.
export const PARLOUR_SHRINE_OMEN_BONUS = 4;

export const COMBOS = {
  shrine:['Parlour Shrine','Candle + board or skull, Mystique 7+','Nightly Omen bonus'],
  truce:['Civilized Truce','Teacup + music box beside rivals','Better odds of a truce'],
  graveyard:['Graveyard Shift','Headstone + lantern, nocturnal resident','Attention lasts longer at night'],
  bathhouse:['Bathing Palace','Tub + fern or mirror','A warm bath adds two more cleanliness points'],
  gossip:['Tea & Gossip','Teacup + phone','Fussing fills a little extra attention'],
  study:['Midnight Study','Hourglass + board or globe','A resident whispers a puzzle tip'],
  playpen:['Feral Playpen','Yarn + mousetrap, a feral or biting resident','The trap has asked for a safer job.'],
  memorial:['Memorial Corner','Urn + candle + bell','The bell rings once for every name we remember.'],
};

export function detectShelfCombos(state) {
  const active=[];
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
    const has=(...kinds)=>kinds.every(k=>nearKinds.has(k));
    const matches={
      shrine:shrineSlots.has(i),truce:truceSlots.has(i),
      graveyard:has('headstone','lantern') && pet.traits?.includes('nocturnal'),
      bathhouse:has('tub') && (has('fern')||has('mirror')),
      gossip:has('teacup','phone'),
      study:has('hourglass') && (has('board')||has('globe')),
      playpen:has('yarn','mousetrap') && ['feral','chaotic','bitey'].some(k=>pet.traits?.includes(k)),
      memorial:has('urn','candle','bell'),
    };
    for(const [id,ok] of Object.entries(matches)) if(ok) {
      const [name,,desc]=COMBOS[id];
      active.push({id,name,desc,slot:i,petId:pet.id,props:[...nearKinds]});
    }
  }
  return { shrineSlots, shrinePetIds, truceSlots, trucePetIds, active };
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
