// Household decisions extend the existing stories, kin and care ledgers. Keep
// this module independent of state.js, the clock loop and the DOM.
import { areRivals } from './pair-sagas.js';

const HOUR = 3600000, DAY = HOUR * 24;
const NEEDS = ['food', 'fuss', 'clean'];
const NEED = { food: 'meals', fuss: 'attention', clean: 'baths' };
const MATURITY = 3;
const keyFor = (a,b) => [a.id,b.id].sort().join('|');
const cap = (v, max) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
const list = x => Array.isArray(x) ? x : [];
const member = (state, id) => state.pets.find(p => p.id === id);
const record = (h,id) => h?.residents && Object.hasOwn(h.residents,id) ? h.residents[id] : undefined;
const seed = pet => String(pet.id).split('').reduce((n,c) => (Math.imul(n,31) + c.charCodeAt(0)) >>> 0, 0);
const addNeed = (pet,k,n) => { pet.needs[k] = Math.min(100,pet.needs[k]+n); };
const at = (state,id) => state.slots.indexOf(id);
function adjacent(state,a,b) {
  const i = at(state,a.id), j = at(state,b.id);
  return i >= 0 && j >= 0 && Math.floor(i/6) === Math.floor(j/6) && Math.abs(i-j) === 1;
}

function resident(raw,now) {
  return {
    recent: list(raw?.recent).filter(x => NEEDS.includes(x)).slice(-9),
    learned: NEEDS.includes(raw?.learned) ? raw.learned : null,
    worry: NEEDS.includes(raw?.worry) ? raw.worry : null,
    confidence: Number.isFinite(raw?.confidence) ? Math.max(-3,Math.min(3,Math.trunc(raw.confidence))) : 0,
    gifts: cap(raw?.gifts, 10000),
    celebrated: cap(raw?.celebrated, 100000), earned: list(raw?.earned).filter((x,i,a) => NEEDS.includes(x) && a.indexOf(x) === i),
    memories: list(raw?.memories).filter(m => m && typeof m.text === 'string' && m.at > 0 && Number.isFinite(m.at)).slice(0,6)
      .map(m => ({ at: Math.min(now,m.at), text: m.text.slice(0,240) }))
  };
}
export function normalizeHousehold(raw, state, now = Date.now()) {
  const ids = new Set(state.pets.map(p => p.id));
  const residents = Object.fromEntries([...ids].filter(id => record(raw,id)).map(id => [id,resident(record(raw,id),now)]));
  const ties = {};
  for (const a of state.pets) for (const b of state.pets) {
    if (a.id >= b.id) continue;
    const key = keyFor(a,b), r = raw?.ties?.[key];
    if (!r || typeof r !== 'object') continue;
    ties[key] = {
      affinity: Number.isFinite(r.affinity) ? Math.max(-3,Math.min(6,Math.trunc(r.affinity))) : 0,
      history: list(r.history).filter(m => m && typeof m.text === 'string' && m.at > 0 && Number.isFinite(m.at)).slice(0,4)
        .map(m => ({ text:m.text.slice(0,240), at:Math.min(now,m.at) }))
    };
  }
  const g = raw?.gathering, cast = [...new Set(list(g?.cast).slice(0,3).filter(id => ids.has(id)))];
  const gathering = g && cast.length >= 2 && cast.length === g.cast.length &&
    typeof g.kind === 'string' && Object.hasOwn(EVENTS,g.kind) && Number.isFinite(g.at) && g.at > 0
    ? { at: Math.min(g.at,now), kind:g.kind, cast } : null;
  return { residents, ties, gathering, lastMeeting:cap(raw?.lastMeeting,now),
    lastVisit: cap(raw?.lastVisit,now), meetings: cap(raw?.meetings,100000), visits: cap(raw?.visits,100000) };
}

function home(state,now) {
  return state.household ||= normalizeHousehold(null,state,now);
}
function diary(state,pet,now) {
  const h = home(state,now);
  if (!record(h,pet.id)) h.residents[pet.id] = resident(null,now);
  return h.residents[pet.id];
}
function remember(state,pet,text,now) {
  const r = diary(state,pet,now);
  r.memories.unshift({ text, at:now });
  r.memories.length = Math.min(6,r.memories.length);
}
export function personalMemories(state,pet,now = Date.now()) {
  return list(record(state.household,pet.id)?.memories).filter(m => m.at <= now);
}

const HABITS = {
  food: { title:'Pantry keeper', habit:'Sets out a second plate for the thing under the shelf.', fear:'an empty bowl',
    dream:'Open a midnight kitchen', thanks:'I kept the best bit. You can have it when you shrink.',
    worried:'I counted the crumbs twice. The number was still zero.', gift:'I have laid a place for the sender. Do they eat string?' },
  fuss: { title:'Ringmaster', habit:'Rehearses an entrance whenever somebody leaves.', fear:'being forgotten',
    dream:'Start a theatre company', thanks:'My public. All one of you.',
    worried:'I started a search party for myself.', gift:'I read the tag aloud. They remembered us.' },
  clean: { title:'Restorer', habit:'Polishes the family silver. It is one tooth.', fear:'growing a second skin',
    dream:'Restore the family heirlooms', thanks:'I can see my reflection. It has recovered too.',
    worried:'The dirt gave me a name and tried to keep me.', gift:'The paper is much too good to throw away. I pressed it flat.' }
};
function natural(pet) {
  const traits = pet.traits || [];
  if (traits.some(t => ['clean','porcelain','minimalist','etiquette'].includes(t))) return 'clean';
  if (traits.some(t => ['clingy','theatrical','socialite','influencer'].includes(t))) return 'fuss';
  if (traits.some(t => ['freegan','bitey','sugar','feral'].includes(t))) return 'food';
  return NEEDS[seed(pet)%3];
}
function leader(recent) {
  return NEEDS.find(k => recent.filter(x => x === k).length >= MATURITY &&
    NEEDS.every(other => other === k || recent.filter(x => x === other).length < recent.filter(x => x === k).length));
}
export function householdProfile(state,pet) {
  const r = record(state.household,pet.id);
  const favorite = r?.learned || natural(pet), fear = r?.worry || NEEDS[Math.floor(seed(pet)/3)%3];
  const count = list(r?.recent).filter(k => k === favorite).length;
  const earned = list(r?.earned);
  const history = earned.map(k => HABITS[k].dream);
  const temperament = r?.confidence >= 2 ? 'generous' : r?.confidence < 0 ? 'guarded' : 'curious';
  return { favorite, fear, temperament, title:HABITS[favorite].title, habit:HABITS[favorite].habit,
    loves: NEED[favorite], afraid:HABITS[fear].fear, learned: !!r?.learned,
    worried: !!r?.worry, count, dream:HABITS[favorite].dream, fulfilled:earned.includes(favorite), history };
}

// High-value individual care changes habits. The last nine actions let the
// player teach a different specialty without erasing a previous achievement.
export function learnCare(state,pet,need,before,now = Date.now()) {
  if (!(before < 72) || !NEEDS.includes(need) || !state.pets.includes(pet)) return null;
  const r = diary(state,pet,now), was = householdProfile(state,pet);
  r.recent.push(need);
  if (r.recent.length > 9) r.recent.shift();
  const next = leader(r.recent);
  const change = next && next !== r.learned;
  if (next) r.learned = next;
  const p = householdProfile(state,pet);
  let line = '', title = '', key = '';
  if (r.worry === need || before < 15 && was.fear === need) {
    r.worry = null;
    r.confidence = Math.min(3,r.confidence+1);
    line = HABITS[need].worried + ' You came back.';
  } else if (before >= 18 && before < 60 && need === was.favorite) {
    r.confidence = Math.min(3,r.confidence+1);
  }
  if (p.count >= 5 && !p.fulfilled) {
    r.earned.push(p.favorite);
    key = 'ambition'; title = p.dream;
    line = { food:'The kitchen is open. My first customer was a mouse with a reservation for twelve.',
      fuss:'The first show sold out. Two seats and a standing ovation from a leg.',
      clean:'I found a crest under the tarnish. We appear to be descended from a spoon.' }[p.favorite];
    for (const other of state.pets) if (other !== pet && adjacent(state,pet,other)) addNeed(other,p.favorite,10);
  } else if (change) {
    key = 'habit'; title = p.title;
    line = 'I have taken up a trade. ' + HABITS[p.favorite].thanks;
  }
  if (line) remember(state,pet,line,now);
  return { line: line || (need === was.favorite && r.recent.length === 1 ? HABITS[need].thanks : ''), key, title };
}

export function householdGift(state,pet,now = Date.now()) {
  if (!pet || !state.pets.includes(pet)) return '';
  const r = diary(state,pet,now), p = householdProfile(state,pet);
  r.gifts++;
  const line = p.worried || p.temperament === 'guarded' ? 'I saved the wrapping. A little proof somebody thought of me.' : HABITS[p.favorite].gift;
  remember(state,pet,line,now);
  return pet.name + ' · ' + line;
}

const tie = (state,a,b) => state.household?.ties?.[keyFor(a,b)];
export function pairHistory(state,a,b) { return list(tie(state,a,b)?.history); }
function turn(state,a,b,delta,text,now) {
  const t = home(state,now).ties[keyFor(a,b)] ||= { affinity:0,history:[] };
  t.affinity = Math.max(-3,Math.min(6,t.affinity+delta));
  t.history.unshift({text,at:now});
  t.history.length = Math.min(4,t.history.length);
}
export function socialTie(state,a,b) {
  const key = keyFor(a,b), n = tie(state,a,b)?.affinity || 0;
  if (state.feudArcs?.[key]?.truce) return 'allies';
  if (areRivals(a,b)) return 'rivals';
  if (n < 0) return 'grudge';
  if (n >= 4) return 'allies';
  const old = state.stories?.relationships?.[key];
  if (n >= 2 || old?.plots >= 2 || old?.time >= 900000 && Math.min(a.bond,b.bond) >= 1) return 'friends';
  return null;
}
export function pairEffect(state,a,b) {
  const t = tie(state,a,b);
  if (!t?.affinity) return null;
  const kind = socialTie(state,a,b);
  if (kind === 'grudge') return { label:'Holding a grudge', detail:'They avoid each other. Try a comforting pair scene or share their next decision.', appeal:-1.5,avoid:true };
  if (kind === 'allies') return { label:'Allies', detail:'Together, attention fades 15% slower. They look after each other between visits.', appeal:2.5 };
  if (kind === 'friends' && t.affinity >= 2) return { label:'Friends', detail:'Close neighbours who look after one another. Share another decision to become allies.', appeal:1.75 };
  return null;
}
export function publicPair(state) {
  let result = null, top = -1;
  for (const a of state.pets) for (const b of state.pets) {
    if (a.id >= b.id) continue;
    const kind = socialTie(state,a,b);
    if (!kind) continue;
    const at = pairHistory(state,a,b)[0]?.at || 0;
    if (at > top) { result = {left:a.id,right:b.id,kind}; top = at; }
  }
  return result;
}

// One saved decision is shared by every participant's card. There is no
// deadline. After long absences only one neighbour visit can be simulated.
const EVENTS = {
  kitchen: ['The last supper', 'A has baked a single funeral biscuit. B has arrived with a will.',
    'Split it', 'A and B ate half each. The will was delicious.', 'Let A inherit', 'A inherited the biscuit. B inherited a lifelong suspicion of bakers.', 'food'],
  theatre: ['The understudy', 'A is staging a murder. B wants a speaking part after the death.',
    'Two ghosts', 'A and B haunted the audience in harmony.', 'Give A the lead', 'A took six bows. B has begun rehearsing a real intervention.', 'fuss'],
  heirloom: ['Family silver', 'A found a little bell inside a tooth. B says it belongs to the dead.',
    'Polish it together', 'A and B took turns ringing it. Someone underneath rang back.', 'Give it to A', 'A wears the bell proudly. B now sleeps with one eye open.', 'clean'],
  peace: ['The apology', 'A and B are arguing over whose turn it is to be sorry.',
    'Swap apologies', 'A read the apology written by B. It was an excellent start.', 'Back A', 'A accepted a public apology. B has appealed to the mice.', 'fuss'],
  watch: ['A noise below', 'A heard a soft knocking. B has brought a pin and a list of next of kin.',
    'Keep watch in shifts', 'A and B guarded the shelf until the knocking admitted it was lonely.', 'Decorate A for bravery', 'A received a tin star. B did the night shift alone.', 'fuss'],
  picnic: ['A ghost at tea', 'A poured tea for an empty chair. B wants to charge it rent.',
    'Set another place', 'A and B watched the tea vanish. There was a tip under the saucer.', 'Let A keep the tip', 'A bought a new saucer. B charged it rent.', 'food'],
  wedding: ['A marriage of convenience', 'A wants to marry the dustpan for its money. B has a better offer.',
    'Throw a joint party', 'A and B danced until the dustpan eloped with the brush.', 'Bless A alone', 'A caught the bouquet. B caught a terrible case of jealousy.', 'clean']
};
function phrase(line,a,b) {
  return line.replace(/\b[AB]\b/g,k => k === 'A' ? a.name : b.name);
}
const guestList = (state,g) => g ? g.cast.map(id => member(state,id)) : [];
export function gatheringView(state,pet) {
  const g = state.household?.gathering;
  if (!g?.cast.includes(pet.id)) return null;
  const cast = guestList(state,g);
  if (!cast.every(Boolean)) return null;
  const [a,b,c] = cast, [title,prompt,share,,side,,need] = EVENTS[g.kind];
  const label = {food:'food',clean:'cleanliness',fuss:'attention'}[need];
  return { id:g.at, title, cast, prompt:phrase(prompt,a,b) + (c ? ' ' + c.name + ' has agreed to be a witness.' : ''),
    choices:[{ id:'share', label:share, effect:'Closer ties · everyone here gets up to +8 ' + label },
      {id:'side', label:phrase(side,a,b), effect:a.name + ' gets up to +22 ' + label + ' · ' + b.name + ' resents it'}] };
}

// Give the existing pair theatre a way to repair a slight. Only the actual
// actors can make up and their scene must have taken place after the split.
function reconcile(state,h,now) {
  for (const [key,scene] of Object.entries(state.theatre?.pairs || {})) {
    const t = h.ties[key];
    if (!(t?.affinity < 0) || !['comfort','makeup'].includes(scene?.last) ||
      !(scene.at > (t.history[0]?.at || 0) && scene.at <= now)) continue;
    const [a,b] = list(scene.actorIds).map(id => member(state,id));
    if (!a || !b || a === b || keyFor(a,b) !== key) continue;
    const text = a.name + ' and ' + b.name + ' left their grudge in the dressing room. Nobody has claimed it.';
    turn(state,a,b,-t.affinity,text,scene.at);
    remember(state,a,text,scene.at);
    remember(state,b,text,scene.at);
    return {title:'A quiet reconciliation', text, cast:[a.id,b.id], key:'neighbors'};
  }
  return null;
}

export function advanceHousehold(state,now = Date.now(), awake = () => true) {
  const h = home(state,now);
  const peace = reconcile(state,h,now);
  if (peace) return peace;
  if (h.gathering && !guestList(state,h.gathering).every(Boolean)) h.gathering = null;
  if (h.lastVisit && now - h.lastVisit < 2*HOUR && (h.gathering || now - h.lastMeeting < 6*HOUR)) return null;
  const available = state.pets.filter(awake);
  if (!h.gathering && available.length >= 2 && (!h.lastMeeting || now - h.lastMeeting >= 6*HOUR)) {
    const a = available[h.meetings % available.length], others = available.filter(p => p !== a);
    const b = others[Math.floor(h.meetings/available.length)%others.length];
    const c = others.find(p => p !== b);
    const relationship = socialTie(state,a,b), favorite = householdProfile(state,a).favorite;
    const subject = {food:'kitchen',fuss:'theatre',clean:'heirloom'}[favorite];
    const kind = ['rivals','grudge'].includes(relationship) && h.meetings % 2 === 0 ? 'peace'
      : [subject,'watch','picnic','wedding'][h.meetings%4];
    h.gathering = { at:now, cast:[a,b,c].filter(Boolean).map(p => p.id), kind };
  }
  if (h.lastVisit && now - h.lastVisit < 2*HOUR) return null;
  const first = !h.lastVisit;
  h.lastVisit = now;
  for (const pet of state.pets) {
    const low = NEEDS.filter(k => pet.needs[k] < 18).sort((a,b) => pet.needs[a]-pet.needs[b])[0];
    const old = record(h,pet.id);
    if (old?.worry && pet.needs[old.worry] >= 72) old.worry = null;
    if (low && !old?.worry) {
      const r = diary(state,pet,now);
      r.worry = low;
      r.confidence = Math.max(-3,r.confidence-1);
    }
  }
  if (first) return null;
  const neighbours = [];
  for (const a of available) for (const b of available) {
    if (a.id < b.id && adjacent(state,a,b)) neighbours.push([a,b]);
  }
  if (!neighbours.length) return null;
  const pair = neighbours[h.visits % neighbours.length];
  if (Math.floor(h.visits/neighbours.length) % 2) pair.reverse();
  const [a,b] = pair, kind = socialTie(state,a,b);
  h.visits++;
  let text, title;
  if (kind === 'grudge' || kind === 'rivals') {
    title = 'The cold shoulder';
    text = a.name + ' made a chalk border. ' + b.name + ' drew a door in it.';
  } else {
    const {favorite,temperament} = householdProfile(state,a);
    const relief = record(h,b.id)?.worry || favorite;
    title = {food:'A spare plate',fuss:'Company',clean:'A careful polish'}[relief];
    text = a.name + {food:' put aside a hot crumb for ',fuss:' kept a tiny vigil beside ',clean:' picked the lint out of '}[relief] + b.name + '.';
    const generosity = temperament === 'generous' ? 3 : 0;
    addNeed(b,relief,generosity + (kind === 'allies' ? 10 : kind === 'friends' ? 6 : 3));
  }
  turn(state,a,b,0,text,now);
  return { title,text,cast:pair.map(p => p.id),key:'neighbors' };
}

export function decideGathering(state,pet,eventId,choice,now = Date.now()) {
  const view = gatheringView(state,pet), h = state.household;
  if (!view || view.id !== eventId || now < eventId || !['share','side'].includes(choice)) return null;
  const [a,b,c] = view.cast, item = EVENTS[h.gathering.kind], need = item[6], share = choice === 'share';
  const text = phrase(item[share ? 3 : 5],a,b);
  turn(state,a,b,share ? 2 : -3,text,now);
  if (c) {
    turn(state,c,a,share ? 1 : 0,text,now);
    turn(state,c,b,1,c.name + (share ? ' joined the party.' : ' stayed behind to console ' + b.name + '.'),now);
  }
  for (const p of view.cast) {
    if (share || p === a) addNeed(p,need,share ? 8 : 22);
    remember(state,p,p === c && !share ? 'I went to sit with ' + b.name + '. A little company helps.' : text,now);
  }
  h.gathering = null;
  h.lastMeeting = now;
  h.meetings++;
  return {title:view.title,text,cast:view.cast.map(p => p.id),key:'gathering'};
}

// Observe local calendar anniversaries, including Feb 29 in short years.
// A returning player catches up with one current occasion, never a backlog.
export function occasion(state,pet,now = Date.now()) {
  if (!(pet.born > 0) || pet.born > now) return null;
  const today = new Date(now), born = new Date(pet.born);
  const year = today.getFullYear(), month = born.getMonth();
  const birthday = y => new Date(y,month,Math.min(born.getDate(),new Date(y,month+1,0).getDate())).getTime();
  const anniversary = birthday(year) > now ? year-1 : year;
  const years = anniversary - born.getFullYear();
  const days = Math.floor((now-pet.born)/DAY);
  const marker = years > 0 ? 365*years : days >= 30 ? Math.min(360,30*Math.floor(days/30)) : days >= 7 ? 7 : 0;
  if (!marker || marker <= (record(state.household,pet.id)?.celebrated || 0)) return null;
  return { marker, title:years > 0 ? 'Birthday · ' + years + (years === 1 ? ' year' : ' years') :
    marker === 7 ? 'One week together' : marker + ' days together' };
}
export function celebrate(state,pet,marker,now = Date.now()) {
  const due = occasion(state,pet,now);
  if (!due || due.marker !== marker || !state.pets.includes(pet)) return null;
  diary(state,pet,now).celebrated = marker;
  const nearby = state.pets.filter(p => p !== pet && adjacent(state,pet,p));
  const cast = [pet,...nearby];
  const text = pet.name + (nearby.length ? ' shared a cake with ' + nearby.map(p => p.name).join(' and ') + '. The candles survived.' :
    ' blew out a candle. The little flame waved goodbye.');
  for (const other of cast) {
    if (other !== pet) turn(state,pet,other,1,text,now);
    addNeed(other,'fuss',12);
    remember(state,other,text,now);
  }
  return {title:due.title,text,cast:cast.map(p => p.id),key:'celebration'};
}
export function householdHint(state,pet,now = Date.now()) {
  const due = occasion(state,pet,now);
  if (due) return due.title;
  if (state.household?.gathering?.cast.includes(pet.id)) return EVENTS[state.household.gathering.kind][0];
  const r = record(state.household,pet.id);
  if (r?.worry) return 'Needs ' + NEED[r.worry];
  return r?.learned ? HABITS[r.learned].title : '';
}

// Follow local parent links only. Names on a remote parent are the original
// Kin keepsake. A coincident local ID cannot disclose the wrong ancestry.
export function familyTree(state,pet) {
  const foundlings = list(state.kin?.foundlings);
  const byId = id => foundlings.find(f => f.pet === id);
  const displayed = new Set();
  const relatives = (id,up,seen) => {
    const branch = (up ? 'up-' : 'down-') + id;
    if (seen.has(id) || seen.size >= 5 || displayed.has(branch)) return [];
    displayed.add(branch);
    const path = new Set([...seen,id]);
    const relations = up ? byId(id)?.parents || [] : foundlings.filter(f => f.parents.some(p => p.home && p.id === id))
      .map(f => ({id:f.pet,home:true,name:f.name}));
    return relations.filter(p => !p.home || !path.has(p.id)).map(p => ({
      name:(p.home && member(state,p.id)?.name) || p.name,
      elsewhere:!p.home, relatives:p.home ? relatives(p.id,up,path) : []
    }));
  };
  return { parents:relatives(pet.id,true,new Set()), children:relatives(pet.id,false,new Set()) };
}
