import { isTester } from '../access.js';
import { safeLook, pieces } from '../art/wardrobe.js';

export const sets = [
  { name:'Midnight usher', hat:'stovepipe', wear:'tails', charm:'bow', room:'attic', furniture:'harp' },
  { name:'Ghost ship', hat:'cap', wear:'sailor', charm:'shell', room:'pier', furniture:'scope' },
  { name:'Night baker', hat:'toque', wear:'apron', charm:'spoon', room:'bakery', furniture:'stove' },
  { name:'Hedge keeper', hat:'petals', wear:'leaves', charm:'beetle', room:'glade', furniture:'basin' },
  { name:'Moth royalty', hat:'coronet', wear:'ermine', charm:'star', room:'royal', furniture:'cabinet' },
  { name:'Plague doctor', hat:'beakmask', wear:'greatcoat', charm:'vial', room:'apothecary', furniture:'alembic' },
  { name:'Bound specimen', hat:'hoodwrap', wear:'straitwrap', charm:'tag', room:'vault', furniture:'jarcase' },
  { name:'Mourning veil', hat:'veilhat', wear:'mourning', charm:'locket', room:'parlour', furniture:'bier' },
];
export const labels = {
  stovepipe:'Top hat', cap:'Sea cap', toque:'Chef’s hat', petals:'Wild rose', coronet:'Coronet',
  beakmask:'Plague hood', hoodwrap:'Gauze wrap', veilhat:'Mourning veil',
  tails:'Tailcoat', sailor:'Sailor suit', apron:'Apron', leaves:'Leaf cape', ermine:'Royal cape',
  greatcoat:'Apothecary coat', straitwrap:'Canvas wraps', mourning:'Lace capelet',
  bow:'Bow tie', shell:'Scallop', spoon:'Spoon pin', beetle:'Beetle', star:'Star clasp',
  vial:'Specimen vial', tag:'Specimen tag', locket:'Cameo locket',
  attic:'Attic', pier:'Lighthouse', bakery:'Bakery', glade:'Forest', royal:'Ballroom',
  apothecary:'Apothecary', vault:'Specimen vault', parlour:'Mourning parlour',
  harp:'Harp', scope:'Telescope', stove:'Stove', basin:'Basin', cabinet:'Curios',
  alembic:'Alembic', jarcase:'Jar vitrine', bier:'Mourning bier',
  freckles:'Gilt freckles', vines:'Fern curls', constellation:'Star map',
  lunar:'Moon dust', fireflies:'Fireflies', monarch:'Moth wings',
};
export const activities = {
  harp:{ verb:'Pluck the harp', token:'A silver string', need:'fuss',
    food:'A funeral march. Every note sounds like a dinner bell.',
    clean:'The high strings are polished to a shine. The low ones are still sulking.',
    fuss:'A duet begins. There is only one of us in here.' },
  scope:{ verb:'Watch the sky', token:'A fallen star', need:'fuss',
    food:'There’s a constellation shaped like a pie. A slice is missing.',
    clean:'The telescope is spotless. The moon, regrettably, is not.',
    fuss:'Something on the moon waves back. It knows our names.' },
  stove:{ verb:'Bake a bun', token:'A tooth in the flour', need:'food',
    food:'Two buns go in. Three come out. We eat the witness.',
    clean:'The oven is scrubbed until a tiny door appears in the back.',
    fuss:'A gingerbread friend. It immediately asks to move out.' },
  basin:{ verb:'Blow bubbles', token:'A pearl of soap', need:'clean',
    food:'The bubbles smell of lemons. One tastes of consequences.',
    clean:'A ring of grime floats away and asks for a forwarding address.',
    fuss:'The reflection stays for a chat after the water drains.' },
  cabinet:{ verb:'Open a drawer', token:'The lost key', need:'clean',
    food:'Three crumbs and a shopping list from a century ago.',
    clean:'A family of dust bunnies has been served notice.',
    fuss:'A toy theatre inside. The audience is waiting for us.' },
  alembic:{ verb:'Distil a tonic', token:'A corked ember', need:'clean',
    food:'The flask boils down to soup. Nobody signed off on that.',
    clean:'A clear drop rolls through the glass and polishes the bench.',
    fuss:'The coils hum a brisk waltz while we watch the bubbles climb.' },
  jarcase:{ verb:'Inspect the jars', token:'A numbered cork', need:'fuss',
    food:'Every shelf smells faintly of pickle and forgotten birthdays.',
    clean:'Wiped the arched glass until the specimens squinted back.',
    fuss:'Tapped twice on the second shelf. Something neat tapped back.' },
  bier:{ verb:'Tend the candles', token:'A ribbon of wax', need:'fuss',
    food:'Left a polite biscuit beside the vase. It vanished politely.',
    clean:'Trimmed the wicks and dusted the black velvet without a sneeze.',
    fuss:'Sat by the silver candelabra for a quiet, dignified sigh.' },
};

export function safeTailor(raw) {
  return {
    found: [...new Set((Array.isArray(raw?.found) ? raw.found : []).filter(key =>
      typeof key === 'string' && Object.hasOwn(pieces.furniture, key)))],
    day: Number.isSafeInteger(raw?.day) && raw.day > 0 ? Math.min(99991231,raw.day) : 0,
    days: Number.isSafeInteger(raw?.days) && raw.days > 0 ? Math.min(50000,raw.days) : 0,
  };
}

// These goals use lifetime counters only. No loss of inventory from a broken
// streak, time away or changing a room, and no need to repurchase a piece.
export function goal(state,pet,id) {
  if (isTester(state)) return '';
  const journal = safeTailor(pet.tailor);
  const care = Number.isFinite(pet.cared) ? Math.max(0,Math.floor(pet.cared)) : 0;
  const target = (have, total, task) => have < total ? task+' · '+have+'/'+total : '';
  if (id === 'freckles') return target(care,3,'Useful care');
  if (id === 'vines') return target(journal.days,3,'Use furniture on different days');
  if (id === 'constellation') return target(care,36,'Useful care');
  if (id === 'monarch') return target(journal.found.length,5,'Find all room keepsakes');
  if (id === 'lunar') return target(journal.days,7,'Use furniture on different days');
  if (id === 'fireflies') return target(care,24,'Useful care');
  if (['petals','leaves','beetle','glade'].includes(id)) return target(care,6,'Useful care');
  if (['beakmask','greatcoat','vial','apothecary'].includes(id)) return target(care,10,'Useful care');
  if (['hoodwrap','straitwrap','tag','vault'].includes(id)) return target(care,16,'Useful care');
  if (['veilhat','mourning','locket','parlour'].includes(id)) return target(journal.days,2,'Use furniture on different days');
  if (['coronet','ermine','star','royal'].includes(id)) return target(journal.found.length,3,'Find room keepsakes');
  return '';
}
export function lockedGoal(state,pet,raw) {
  return Object.values(safeLook(raw)).map(id=>goal(state,pet,id)).find(Boolean) || '';
}
// The studio can only adopt a named, complete starter outfit. Recheck when
// saving in case the account or tester status changed during the fitting.
export function starterLook(state,outfitId) {
  const set = sets.find(item=>item.hat===outfitId);
  if (!set) return null;
  const look = safeLook({hat:set.hat,wear:set.wear,charm:set.charm});
  return lockedGoal(state,{},look) ? null : look;
}

// Applying an outfit normally keeps the player’s own furniture and room.
// Matching the room is an explicit choice. Neither operation removes earned
// markings or effects, and both share the ordinary equip check when saved.
export function trySet(raw,outfitId,matchRoom=false) {
  const current=safeLook(raw), set=sets.find(item=>item.hat===outfitId);
  return safeLook({
    ...current,hat:set?.hat,wear:set?.wear,charm:set?.charm,
    ...(matchRoom && set ? {room:set.room,furniture:set.furniture} : {}),
  });
}

export function equip(state,pet,raw) {
  if (!state.pets.includes(pet) || !raw || typeof raw!=='object') return false;
  const look = safeLook(raw);
  if (Object.keys(look).some(slot=>raw[slot] && raw[slot]!==look[slot]) || lockedGoal(state,pet,look)) return false;
  pet.look = look;
  // Shelf sprites cache the art object by identity. Only the changed
  // resident needs to rebuild. Leave body, bounds, stamps and creature alone.
  pet.art = { ...pet.art };
  return true;
}
function dayNumber(now) {
  const d = new Date(now);
  return d.getFullYear()*10000 + (d.getMonth()+1)*100 + d.getDate();
}
export function useFurniture(state,pet,profile,now=Date.now()) {
  if (!state.pets.includes(pet) || !Number.isFinite(now)) return null;
  const key = safeLook(pet.look).furniture;
  const activity = activities[key];
  if (!activity) return null;
  const t = safeTailor(pet.tailor);
  const day = dayNumber(now);
  const firstToday = day > t.day;
  // One room bonus per resident each calendar day, regardless of equipment.
  // A keepsake is permanent. A different piece tomorrow uncovers a new one.
  const discovered = firstToday && !t.found.includes(key);
  if (discovered) t.found.push(key);
  const need = activity.need;
  let gain = 0;
  if (firstToday) {
    t.day = day;
    t.days++;
    gain = Math.max(0,Math.min(100-pet.needs[need],profile.favorite === need ? 10 : 6));
    pet.needs[need] += gain;
    pet.tailor = t;
  }
  const line = activity[profile.favorite] || activity.fuss;
  return { key, line, firstToday, gain, need, found: discovered ? activity.token : '' };
}
