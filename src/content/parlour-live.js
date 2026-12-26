// Curated data and wire enums for Shared Parlour shelves, live doorbells,
// emotes, and synchronous two-player Playroom modes.
// Data only: imports only pure magnet and prop lookups.
import { MAGNET_BY_ID, PUNCTUATION } from './magnets.js';
import { PROPS } from './props.js';

export const PARLOUR_NAMES_A = [
  'velvet', 'candle', 'cobweb', 'amber', 'moth', 'chimney', 'teacup', 'cellar',
  'hearth', 'brass', 'plush', 'silver', 'lantern', 'dusk', 'thistle', 'cedar'
];
export const PARLOUR_NAMES_B = [
  'parlour', 'landing', 'vestry', 'conservatory', 'cabinet', 'hearth', 'alcove', 'attic',
  'mantel', 'sitting-room', 'gallery', 'nook', 'hall', 'gallery-west', 'study', 'porch'
];

const cap = s => String(s || '').split('-').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
export function formatParlourName(a, b) {
  const first = PARLOUR_NAMES_A.includes(a) ? cap(a) : 'Velvet';
  const second = PARLOUR_NAMES_B.includes(b) ? cap(b) : 'Parlour';
  return 'The ' + first + ' ' + second;
}

export const PARLOUR_CARE_KINDS = ['food', 'fuss', 'clean'];
export const WISP_COLOURS = ['#F6C46A', '#8AE6C7', '#F49AC2', '#B79CFF', '#8FD3FF', '#FFB085'];
export const DOORBELL_KINDS = ['ring', 'wave-back', 'fuss', 'treat', 'help'];
export const LIVE_MODES = ['seance_coop', 'seance_vs', 'court_live', 'outing_joint'];
export const LIVE_ACTIONS = ['candle', 'miss', 'clue', 'object', 'jury', 'vote', 'sync', 'verdict', 'advance'];
export const JURY_REACTION_LIST = ['murmur', 'gasp', 'applause', 'gavel'];
export const SHARED_PROP_IDS = Object.keys(PROPS);

export const PARLOUR_EMOTES = [
  { id: 'teacup', label: 'Clink cup', line: 'clinked a teacup', svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 8h9v4a4 4 0 0 1-8 0zm9 1h2a2 2 0 0 1 0 4h-2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M3 16h12M7 5c0-1 1-1.5 1-2.5M10 5c0-1 1-1.5 1-2.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>' },
  { id: 'candle', label: 'Light wick', line: 'lit a candle', svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3c2 2.6 2.5 4 0 5.5C7.5 7 8 5.6 10 3z" fill="currentColor"/><rect x="7.5" y="9" width="5" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5 17h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>' },
  { id: 'applause', label: 'Applaud', line: 'gave polite applause', svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 15l-2-5 2-2 4 4m4 3l2-5-2-2-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 3v2M6.5 4.5l1.2 1.2M13.5 4.5l-1.2 1.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>' },
  { id: 'gasp', label: 'Gasp', line: 'gasped audibly', svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="7.5" cy="8.3" r="1" fill="currentColor"/><circle cx="12.5" cy="8.3" r="1" fill="currentColor"/><ellipse cx="10" cy="13" rx="1.8" ry="2.2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>' },
  { id: 'cobweb', label: 'Dust off', line: 'swept a cobweb', svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h14M3 3v14M3 3l12 12M6 3a7 7 0 0 1 7 7M10 3a11 11 0 0 1 7 7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>' },
  { id: 'gavel', label: 'Object', line: 'tapped a tiny gavel', svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 5l4 4M11 4l5 5-2 2-5-5zm-2 5l-5 5 2 2 5-5M4 17h12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: 'heart', label: 'Fondness', line: 'left a warm thought', svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16.5l-5.8-5.4a3.6 3.6 0 0 1 5.1-5.1L10 6.7l.7-.7a3.6 3.6 0 0 1 5.1 5.1z" fill="currentColor"/></svg>' },
  { id: 'bell', label: 'Chime', line: 'rang the parlour bell', svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v1.5M5.5 13a4.5 4.5 0 0 1 9 0v1.5h-9zM4 15.5h12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="17" r="1" fill="currentColor"/></svg>' },
  { id: 'toast', label: 'Toast', line: 'raised a biscuit', svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="7.5" cy="9" r=".9" fill="currentColor"/><circle cx="12" cy="8.2" r=".9" fill="currentColor"/><circle cx="11" cy="12.5" r=".9" fill="currentColor"/><circle cx="8" cy="12" r=".7" fill="currentColor"/></svg>' },
  { id: 'wisp', label: 'Wave', line: 'waved a lantern', svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 6h6l1.5 7.5h-9zM8.5 6a1.5 1.5 0 0 1 3 0M6 16h8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="10" cy="10" r="1.4" fill="currentColor"/></svg>' }
];
export const PARLOUR_EMOTE_BY_ID = Object.fromEntries(PARLOUR_EMOTES.map(e => [e.id, e]));

const PUNCT_IDS = new Set(PUNCTUATION.map(([id]) => id));
export function formatMagnetLine(ids) {
  if (!Array.isArray(ids)) return '';
  let out = '';
  for (const id of ids.slice(0, 12)) {
    const tile = typeof id === 'string' && Object.hasOwn(MAGNET_BY_ID, id) ? MAGNET_BY_ID[id] : null;
    if (!tile) continue;
    out += out && !PUNCT_IDS.has(tile.id) ? ' ' + tile.text : tile.text;
  }
  return out.trim();
}

// Plaintiff and defence each choose two of three arguments.
// Ordered to agree with the server's rotating hearsay, corroboration and direct proof.
export const LIVE_CASES = [
  { title:'The People v. A Very Small Hat', charge:'Did the defendant steal the plaintiff’s best hat before the family portrait?',
    exhibits:[
      ['The gossip','A moth heard someone say the hat was stolen.'],
      ['A loose thread','Matching velvet caught in the defendant’s drawer.'],
      ['The portrait','The defendant is wearing it. The price tag still says “MINE.”'],
      ['Character witness','A cousin insists the defendant has never suited velvet.'],
      ['Two receipts','The milliner sold two identical hats that morning.'],
      ['Signed loan slip','“Borrow until Tuesday.” Today is Monday.']
    ] },
  { title:'Midnight at the Biscuit Tin', charge:'Did the defendant empty the emergency biscuit supply?',
    exhibits:[
      ['The trail','Crumbs lead straight to the defendant’s bed.'],
      ['Kitchen camera','The defendant tips the tin into a pillowcase at midnight.'],
      ['Neighbour report','A neighbour claims the defendant sounded unusually crunchy.'],
      ['Tiny footprints','A second trail continues into the mouse hole.'],
      ['The inventory','The signed checkout sheet authorizes a midnight evacuation drill.'],
      ['The cook','Someone said the cook was looking peckish.']
    ] },
  { title:'Quiet Hours', charge:'Was the defendant playing the funeral organ after curfew?',
    exhibits:[
      ['The recording','A time-stamped film shows both hands on the keys at 2 a.m.'],
      ['An anonymous note','“Probably them again.” It is signed by a curtain.'],
      ['Bench dust','Fresh footprints match the defendant’s slippers.'],
      ['The repair bill','The organ was rewired yesterday to play itself every hour.'],
      ['Rumour','The neighbour’s aunt swears the house is musical.'],
      ['Sheet music','The same tune was queued on the automatic player.']
    ] }
];
export const LIVE_COURT_CLUES = LIVE_CASES[0].exhibits.map(([title,line],id)=>({id,title,line}));

export const JURY_REACTIONS = {
  murmur: { id: 'murmur', label: 'Murmur', line: 'The jury murmurs ominously.', delta: 2 },
  gasp: { id: 'gasp', label: 'Gasp', line: 'A chorus of dusty gasps.', delta: 4 },
  applause: { id: 'applause', label: 'Applause', line: 'Polite spectral applause.', delta: 5 },
  gavel: { id: 'gavel', label: 'Order', line: 'A stern gavel tap cools the room.', delta: -3 }
};

export const DUO_CURIO_IDS = ['music-box', 'planchette', 'other-key', 'waving-hand'];

export const JOINT_TRAIL_STOPS = [
  {
    id: 'hall-landing',
    title: 'The Draughty Landing',
    blurb: 'Two doors creak in time. Only one leads toward biscuits.',
    choices: [
      { label: 'Listen at the brass keyhole', stat: 'mystique', win: 'You hear a very quiet argument about forks and slip past unseen.', lose: 'The keyhole whispers back a mild insult. You proceed anyway.' },
      { label: 'Stare the staircase down', stat: 'menace', win: 'The bottom step stops squeaking out of sheer respect.', lose: 'The squeak echoes twice. Someone in the cellar takes notes.' },
      { label: 'Leave a polite bow', stat: 'cute', win: 'A tiny brass button rolls out as toll money.', lose: 'A moth lands on the bow and claims diplomatic immunity.' }
    ]
  },
  {
    id: 'linen-vault',
    title: 'The Damp Linen Vault',
    blurb: 'Warm mist pools across folded sheets and humming jars.',
    choices: [
      { label: 'Follow the mossy seam', stat: 'damp', win: 'The damp welcomes your boots like old cousins.', lose: 'One sock stays damp on principle.' },
      { label: 'Read the laundry labels', stat: 'mystique', win: 'You find a map scribbled behind “Do Not Iron”.', lose: 'It is just someone’s grocery list from 1904.' },
      { label: 'Wave at the jar lid', stat: 'cute', win: 'The lid tips itself open and lends you a lantern spark.', lose: 'The jar sighs, then fogs over politely.' }
    ]
  },
  {
    id: 'parlour-hearth',
    title: 'The Cold Hearth',
    blurb: 'A velvet mantel holds one curious keepsake for a pair who agree.',
    choices: [
      { label: 'Take the humming box', stat: 'mystique', win: 'It plays two bars of harmony meant for four hands.', lose: 'It plays one flat note, then consents to come along.' },
      { label: 'Claim it by committee', stat: 'menace', win: 'The chimney submits immediately without a single cough.', lose: 'A puff of soot approves your minutes.' },
      { label: 'Swap it for a biscuit', stat: 'cute', win: 'Fair trade, notarised by a passing cricket.', lose: 'The cricket demands a second crumb, then signs.' }
    ]
  }
];

// Only a small numeric seed crosses the wire. The final ternary digit rotates
// the three strengths exactly as the live judge does in live_lobby_step.
export const LAWSUIT = [
  ['Claim',['borrowed without asking','held a funeral for','auctioned off','hid in the walls']],
  ['Exhibit',['the good spoon','a damp raisin','the spare key','a velvet slipper','the emergency umbrella']],
  ['Alibi',['was asleep in a biscuit tin','was acting on advice from a woodlouse','was rehearsing for a play','blamed a loose floorboard']],
  ['Twist',['A clock ran backwards','An identical twin appeared','The witness was a mirror']]
];
const CUSTOM=300000;
export function lawsuitSeed(values) {
  return CUSTOM+LAWSUIT.reduce((n,[,options],i)=>{
    const v=values[i];
    return n*options.length+(Number.isInteger(v)&&v>=0&&v<options.length?v:0);
  },0);
}
export function caseForSeed(seed) {
  if (!Number.isInteger(seed)||seed<0) return LIVE_CASES[0];
  if (seed<CUSTOM||seed>=CUSTOM+240) return LIVE_CASES[seed%LIVE_CASES.length];
  let n=seed-CUSTOM;
  const [claim,item,alibi,twist]=LAWSUIT.slice().reverse().map(([,options])=>{
    const v=options[n%options.length];n=Math.floor(n/options.length);return v;
  }).reverse();
  const row=seed%3;
  const proof=[
    ['Kitchen gossip','A fork says it heard a cousin name the accused.'],
    ['A snagged cuff','A fibre from the defendant’s coat was stuck to '+item+'.'],
    ['Signed confession','“I did it. I would do it again.” The signature matches the defendant’s library card.'],
    ['The neighbour','A neighbour says the defendant '+alibi+'. Nobody knows which neighbour.'],
    ['An odd shadow','The shadow in the picture wears a different hat.'],
    ['The second camera',[
      'A clock repair log places the accused on a different shelf at the time.',
      'A second angle shows a twin wearing the defendant’s stolen coat.',
      'The original film shows the witness pointing at its own reflection.'
    ][row]]
  ];
  const claims=['borrowed '+item+' without asking','held a funeral for '+item,'auctioned off '+item,'hid '+item+' in the walls'];
  return {title:'In the matter of '+item,charge:'The plaintiff says the accused '+claims[LAWSUIT[0][1].indexOf(claim)]+'. The defendant '+alibi+'. '+twist+'.',
    exhibits:Array.from({length:6},(_,i)=>proof[3*Math.floor(i/3)+(i+row)%3])};
}
