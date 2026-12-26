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
  { name:'Lamplight detective', hat:'deerstalker', wear:'inverness', charm:'lens', room:'study', furniture:'desk' },
  { name:'Midnight snoozer', hat:'nightcap', wear:'pyjamas', charm:'holder', room:'nursery', furniture:'cradle' },
  { name:'Grand hotel porter', hat:'pillbox', wear:'bellcoat', charm:'roomkey', room:'lobby', furniture:'trolley' },
  { name:'Moonlit botanist', hat:'sunhat', wear:'bibapron', charm:'shears', room:'greenhouse', furniture:'potting' },
  { name:'Parlour witch', hat:'witchhat', wear:'starcloak', charm:'pendulum', room:'observatory', furniture:'orrery' },
  { name:'Moth scholar', hat:'mortarboard', wear:'waistcoat', charm:'pocketwatch', room:'library', furniture:'lectern' },
  { name:'Phantom of the shelf', hat:'masque', wear:'operacape', charm:'blackrose', room:'stagebox', furniture:'gramophone' },
  { name:'King’s counsel', hat:'peruke', wear:'silkrobe', charm:'scroll', room:'chambers', furniture:'gavelstand' },
  { name:'Storm watcher', hat:'southwester', wear:'slicker', charm:'raindrop', room:'squall', furniture:'wellies' },
  { name:'Dawn pilot', hat:'aircap', wear:'flightjacket', charm:'compass', room:'hangar', furniture:'balloon' },
];
export const labels = {
  southwester:'Rain hat', slicker:'Oilskin', raindrop:'Raindrop', squall:'Rain room', wellies:'Wellies',
  aircap:'Flying goggles', flightjacket:'Flight jacket', compass:'Compass', hangar:'Airfield', balloon:'Model balloon',
  stovepipe:'Top hat', cap:'Sea cap', toque:'Chef’s hat', petals:'Wild rose', coronet:'Coronet',
  beakmask:'Plague hood', hoodwrap:'Gauze wrap', veilhat:'Mourning veil',
  deerstalker:'Deerstalker', nightcap:'Nightcap', pillbox:'Porter cap', sunhat:'Straw sunhat',
  witchhat:'Witch hat', mortarboard:'Scholar cap', masque:'Opera mask', peruke:'Barrister wig',
  tails:'Tailcoat', sailor:'Sailor suit', apron:'Apron', leaves:'Leaf cape', ermine:'Royal cape',
  greatcoat:'Apothecary coat', straitwrap:'Canvas wraps', mourning:'Lace capelet',
  inverness:'Inverness cape', pyjamas:'Nightshirt', bellcoat:'Porter jacket', bibapron:'Garden overalls',
  starcloak:'Star cloak', waistcoat:'Waistcoat', operacape:'Opera cape', silkrobe:'Silk gown',
  bow:'Bow tie', shell:'Scallop', spoon:'Spoon pin', beetle:'Beetle', star:'Star clasp',
  vial:'Specimen vial', tag:'Specimen tag', locket:'Cameo locket',
  lens:'Magnifier', holder:'Candleholder', roomkey:'Room 13 key', shears:'Garden shears',
  pendulum:'Pendulum', pocketwatch:'Pocket watch', blackrose:'Opera rose', scroll:'Legal brief',
  attic:'Attic', pier:'Lighthouse', bakery:'Bakery', glade:'Forest', royal:'Ballroom',
  apothecary:'Apothecary', vault:'Specimen vault', parlour:'Mourning parlour',
  study:'Study', nursery:'Moonlit bedroom', lobby:'Hotel foyer', greenhouse:'Conservatory',
  observatory:'Observatory', library:'Library', stagebox:'Theatre box', chambers:'Chambers',
  harp:'Harp', scope:'Telescope', stove:'Stove', basin:'Basin', cabinet:'Curios',
  alembic:'Alembic', jarcase:'Jar vitrine', bier:'Mourning bier',
  desk:'Writing desk', cradle:'Four-poster bed', trolley:'Tea trolley', potting:'Potting bench',
  orrery:'Brass orrery', lectern:'Owl lectern', gramophone:'Gramophone', gavelstand:'Brass scales',
  freckles:'Gilt freckles', vines:'Fern curls', constellation:'Star map',
  stitches:'Patch stitches', teardrops:'Pierrot diamonds', runes:'Gilded sigils',
  lunar:'Moon dust', fireflies:'Fireflies', monarch:'Moth wings',
  embers:'Hearth embers', spectral:'Parlour mist', stardust:'Astral halo',
};
export const activities = {
  wellies:{ verb:'Jump in a puddle', token:'A pocket thunderstorm', need:'clean',
    food:'One boot is full of soup. The other has a spoon.',
    clean:'A perfect splash. The reflection takes a second jump on its own.',
    fuss:'The boots do a little jig. Nobody is wearing them.' },
  balloon:{ verb:'Launch the balloon', token:'A strand of cloud', need:'fuss',
    food:'A basket of muffins descends from a very startled cloud.',
    clean:'We dust the sky. It sneezes out a flock of tiny birds.',
    fuss:'Three circuits of the lampshade and a daring landing in the teacup.' },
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
  desk:{ verb:'Inspect clues', token:'A wax thumbprint', need:'fuss',
    food:'Three suspect crumbs circled in red ink. Case remains delicious.',
    clean:'Dusted the blotting pad. Revealed an earlier apology.',
    fuss:'Magnified a button until it confessed everything.' },
  cradle:{ verb:'Tuck in', token:'A warm feather', need:'fuss',
    food:'Smuggled a buttered toast corner under the quilt.',
    clean:'Fluffed the pillows. Two dust bunnies relocated politely.',
    fuss:'Read one boring footnote aloud and everyone yawned.' },
  trolley:{ verb:'Ring for service', token:'A buttered scone', need:'food',
    food:'Lifted the silver dome. Something inside winked and stayed warm.',
    clean:'Buffed the brass rail until it reflected the whole foyer.',
    fuss:'Pushed the trolley down the hall at a dignified trot.' },
  potting:{ verb:'Mist the ferns', token:'A night seed', need:'clean',
    food:'Fed the pitcher plant a stale cracker. It seemed grateful.',
    clean:'Wiped terracotta pots and watered the sleepy moss.',
    fuss:'Complimented every leaf by name, twice.' },
  orrery:{ verb:'Turn the spheres', token:'A comet gear', need:'fuss',
    food:'Balanced a biscuit on Saturn. The orbit briefly improved.',
    clean:'Polished every brass planet until Jupiter hummed.',
    fuss:'Spun the rings until the moon stopped sulking.' },
  lectern:{ verb:'Read margins', token:'A moth bookmark', need:'food',
    food:'Found a dry raisin tucked at chapter four. Still fine.',
    clean:'Brushed paper dust from the gilded spine.',
    fuss:'Underlined the dramatic bits twice in pencil.' },
  gramophone:{ verb:'Wind the horn', token:'A wax cylinder', need:'fuss',
    food:'The horn smells faintly of cinnamon and applause.',
    clean:'Dusted the velvet turntable and tested the needle.',
    fuss:'Played a crackling waltz for an appreciative chair.' },
  gavelstand:{ verb:'Polish the bench', token:'An acquittal seal', need:'clean',
    food:'Found crumbs under the scales. Balanced the verdict anyway.',
    clean:'Shined the brass pans until justice sparkled.',
    fuss:'Declared the shelf innocent of all pending charges.' },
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
  if (id === 'teardrops') return target(care,10,'Useful care');
  if (id === 'runes') return target(care,24,'Useful care');
  if (id === 'monarch') return target(journal.found.length,5,'Find 5 room keepsakes');
  if (id === 'lunar') return target(journal.days,7,'Use furniture on different days');
  if (id === 'fireflies') return target(care,24,'Useful care');
  if (id === 'embers') return target(journal.found.length,2,'Find 2 room keepsakes');
  if (id === 'spectral') return target(journal.found.length,4,'Find 4 room keepsakes');
  if (id === 'stardust') return target(journal.found.length,6,'Find 6 room keepsakes');
  if (['petals','leaves','beetle','glade'].includes(id)) return target(care,6,'Useful care');
  if (['beakmask','greatcoat','vial','apothecary'].includes(id)) return target(care,10,'Useful care');
  if (['hoodwrap','straitwrap','tag','vault'].includes(id)) return target(care,16,'Useful care');
  if (['veilhat','mourning','locket','parlour'].includes(id)) return target(journal.days,2,'Use furniture on different days');
  if (['coronet','ermine','star','royal'].includes(id)) return target(journal.found.length,3,'Find room keepsakes');
  if (['witchhat','starcloak','pendulum','observatory'].includes(id)) return target(care,4,'Useful care');
  if (['mortarboard','waistcoat','pocketwatch','library'].includes(id)) return target(care,8,'Useful care');
  if (['masque','operacape','blackrose','stagebox'].includes(id)) return target(care,12,'Useful care');
  if (['peruke','silkrobe','scroll','chambers'].includes(id)) return target(care,18,'Useful care');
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
