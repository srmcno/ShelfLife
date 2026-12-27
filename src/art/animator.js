import {
  MOOD_BUBBLES, SLEEP_TALK, PLOTTING_BUBBLES, NOTICE_BUBBLES, TRAVEL_BUBBLES,
  CARE_BUBBLES, DUET_BUBBLES, PROP_POKE_BUBBLES
} from '../content/bubbles.js';
import { TRAIT_INNER } from '../content/inner.js';
import { resolveMotion, PART_ORIGIN, limbPhase } from './anatomy.js';

// ---------------------------------------------------------------------------
// Animation director
// ---------------------------------------------------------------------------
// CSS loops alone read as "a picture that wobbles": every pet runs the same
// curve forever, so nothing ever *decides* to do anything. This module owns the
// decisions. It keeps a few personality clocks per pet (blink, glance, act) and
// fires short one-shot animations at randomised intervals weighted by mood and
// traits. It also stages the things that make the shelf read as a room rather
// than a row: two neighbours whispering, one shoving another, a pet poking the
// furniture, somebody glaring across a feud line, a sleeper being woken.
//
// Reactions (the API other modules call)
//   emote(petId, kind, opts?)   Make one resident visibly react to an event.
//     kind: 'happy' | 'startled' | 'proud' | 'grossed' | 'sad' | 'smug'
//     opts: { bubble: 'a line to mutter', burst: false to skip the particles }
//   emoteShelf(petIds, kind)    The same, staggered left to right.
//   From a module that cannot import this one:
//     window.dispatchEvent(new CustomEvent('shelflife:react', { detail: { id, kind } }))
//   Each kind is a clip already in css/style.css or css/animation.css plus a
//   gaze, a held pose class (so the arms and eyes join in), a small burst from
//   css/fx.css and, usually, a muttered line. Nothing happens for a resident
//   who is off screen, asleep (except 'startled'), or when motion is reduced.
//
// Life on the shelf (all of it driven by the one shared timer)
//   * blinks vary: normal, double, slow and heavy-lidded; an Unblinking
//     resident hardly blinks at all;
//   * pupils follow your last touch (one rect read per touch, never per frame),
//     and otherwise drift toward the actual neighbour rather than a random side;
//   * each trait has its own favourite fidgets (TRAIT_FIDGETS);
//   * after dark an awake resident gets drowsy (.sl-drowsy): slower breathing,
//     heavy lids, a slump, yawns. Night owls are the exception.
//
// Design notes:
//   * ONE shared timer for the whole shelf (18 pets max), not one rAF loop per
//     pet. Each pass is a single querySelectorAll over <20 nodes plus a little
//     arithmetic, so cost is flat regardless of shelf size.
//   * ui/render.js preserves shelf sprites. The director scans the active panel
//     and ignores hidden/offscreen portraits. Clocks are keyed by resident id
//     and pruned after absence.
//   * One-shot clips replace their completion handler when interrupted. Class
//     timers extend an existing gesture without forcing a layout read.
//   * Everything a duet needs about a neighbour is read off the DOM (which slot,
//     which side, awake or not, pet or prop), never from engine state, so the
//     director stays independent of the simulation.
//   * prefers-reduced-motion stops the director entirely (and is watched live).

const TICK_MS = 220;
const GONE_MS = 90000;          // drop a clock this long after its pet vanished
const BUBBLE_MAX = 2;           // concurrent solo thought bubbles across the shelf
const BUBBLE_HARD_MAX = 4;      // including duet replies
const BUBBLE_GAP_MS = 8500;     // global cooldown between solo bubbles
const BUBBLE_LIFE_MS = 3600;
const DUET_GAP_MS = 6500;       // global cooldown between neighbour scenes
const DUET_CHANCE = 0.34;       // when an act fires and a neighbour is available
const POKE_CHANCE = 0.42;       // ... and the neighbour is furniture
const POKE_GAP_MS = 2600;       // global cooldown between furniture pokes
const POKE_PET_GAP = [9000, 22000]; // one pet, the same habit: not more often than this
const ROW = 6;                  // slots per shelf row (matches ui/render.js)

// --- behaviour library -----------------------------------------------------
// `w` is the pick weight per mood; `t` adds weight for MOTION_TRAIT_FLAGS the
// pet carries. `kind:'still'` is the odd one out: instead of playing an
// animation it *pauses* the idle loop, which reads as an unsettling dead stare.
// `gaze` sends the pupils somewhere for the clip: 'dir' looks the way the clip
// leans, 'up' at the ceiling, 'you' straight out at the player.
const ACTS = [
  { id: 'saunter', name: 'sl2-saunter', ms: 2400, ease: 'linear', face: true,
    req: 'walk', body: 'sl-sauntering', dir: true, gaze: 'dir',
    w: { content: 6, fine: 5, annoyed: 2, furious: 1, asleep: 0 }, t: { wanderer: 5 } },
  { id: 'look',     name: 'sl2-look',     ms: 1150, ease: 'cubic-bezier(.4,0,.2,1)', gaze: 'dir',
    dir: true,  w: { content: 3, fine: 4, annoyed: 3, furious: 2, asleep: 0 }, t: { thief: 3, wanderer: 1 } },
  { id: 'hop',      name: 'sl2-hop',      ms: 760,  ease: 'cubic-bezier(.3,.75,.4,1)',
    w: { content: 4, fine: 2, annoyed: 0, furious: 0, asleep: 0 }, t: { wanderer: 2 } },
  { id: 'stretch',  name: 'sl2-stretch',  ms: 1500, ease: 'cubic-bezier(.45,0,.3,1)', gaze: 'up', body: 'sl-stretching',
    w: { content: 3, fine: 2, annoyed: 1, furious: 0, asleep: 1 } },
  { id: 'shiver',   name: 'sl2-shiver',   ms: 620,  ease: 'linear',
    w: { content: 0, fine: 1, annoyed: 3, furious: 5, asleep: 0 } },
  { id: 'sigh',     name: 'sl2-sigh',     ms: 1700, ease: 'cubic-bezier(.4,0,.5,1)', gaze: 'down',
    w: { content: 1, fine: 2, annoyed: 4, furious: 2, asleep: 2 } },
  { id: 'perk',     name: 'sl2-perk',     ms: 640,  ease: 'cubic-bezier(.2,1.4,.4,1)', gaze: 'you',
    w: { content: 3, fine: 2, annoyed: 1, furious: 1, asleep: 0 }, t: { nocturnal: 2 } },
  { id: 'sway',     name: 'sl2-sway',     ms: 2100, ease: 'ease-in-out',
    dir: true,  w: { content: 3, fine: 3, annoyed: 1, furious: 0, asleep: 1 }, t: { wanderer: 2 } },
  { id: 'wobble',   name: 'sl2-wobble',   ms: 1000, ease: 'cubic-bezier(.3,1.25,.5,1)',
    w: { content: 2, fine: 2, annoyed: 2, furious: 1, asleep: 0 } },
  { id: 'skitter',  name: 'sl2-skitter',  ms: 900,  ease: 'cubic-bezier(.3,0,.2,1)', face: true, body: 'sl-sauntering',
    dir: true,  w: { content: 1, fine: 1, annoyed: 1, furious: 1, asleep: 0 }, t: { wanderer: 6 } },
  { id: 'snatch',   name: 'sl2-snatch',   ms: 840,  ease: 'cubic-bezier(.2,0,.15,1)', gaze: 'dir', body: 'sl-reaching',
    dir: true,  w: { content: 1, fine: 1, annoyed: 1, furious: 1, asleep: 0 }, t: { thief: 6 } },
  { id: 'leanin',   name: 'sl2-leanin',   ms: 1700, ease: 'cubic-bezier(.4,0,.3,1)', gaze: 'dir', squint: true,
    feud: true, w: { content: 0, fine: 2, annoyed: 4, furious: 6, asleep: 0 } },
  { id: 'leanaway', name: 'sl2-leanaway', ms: 1600, ease: 'cubic-bezier(.4,0,.3,1)', gaze: 'dir',
    dir: true,  w: { content: 2, fine: 2, annoyed: 2, furious: 1, asleep: 0 } },
  { id: 'stare',    kind: 'still',        ms: 2200, gaze: 'you',
    w: { content: 0, fine: 1, annoyed: 2, furious: 3, asleep: 0 }, t: { nocturnal: 4 } },
  { id: 'wave',     name: 'sl2-perk',     ms: 900,  ease: 'cubic-bezier(.2,1.2,.4,1)', gaze: 'you',
    req: 'hang', body: 'sl-waving',
    w: { content: 3, fine: 1, annoyed: 0, furious: 0, asleep: 0 } },
  { id: 'thump',    name: 'sl2-wobble',   ms: 1000, ease: 'cubic-bezier(.3,1.25,.5,1)',
    req: 'walk', body: 'sl-tailthump',
    w: { content: 2, fine: 1, annoyed: 2, furious: 3, asleep: 0 } },

  // Anatomy-gated. `req` names a capability from art/anatomy.js; a pet that
  // hasn't got the body for it is simply never offered the behaviour, so
  // today's freehand blobs degrade to the list above without any special-casing.
  // `body` is a class held on the sprite root for the clip's duration, which is
  // what drives the limbs (arms up while hanging, high-stepping while sneaking).
  { id: 'sneak',    name: 'sl2-sneak',    ms: 2900, ease: 'cubic-bezier(.55,0,.2,1)', face: true,
    req: 'sneak', body: 'sl-sneaking', dir: true, gaze: 'dir',
    w: { content: 2, fine: 3, annoyed: 3, furious: 2, asleep: 0 }, t: { thief: 6, wanderer: 3, nocturnal: 2 } },
  { id: 'hang',     name: 'sl2-hang',     ms: 4200, ease: 'cubic-bezier(.4,0,.3,1)',
    req: 'hang', body: 'sl-hanging', dir: true,
    w: { content: 3, fine: 3, annoyed: 2, furious: 1, asleep: 0 }, t: { thief: 2, wanderer: 2 } },
  { id: 'flutter',  name: 'sl2-flutter',  ms: 1700, ease: 'ease-in-out',
    req: 'flap', body: 'sl-flapping', dir: true,
    w: { content: 4, fine: 3, annoyed: 2, furious: 2, asleep: 0 } },
  { id: 'stomp',    name: 'sl2-stomp',    ms: 1250, ease: 'cubic-bezier(.3,0,.2,1)',
    req: 'walk', body: 'sl-stepping', dir: true,
    w: { content: 1, fine: 1, annoyed: 3, furious: 5, asleep: 0 } },
  { id: 'stir',     name: 'sl2-stir',     ms: 1500, ease: 'ease-in-out',
    w: { content: 0, fine: 0, annoyed: 0, furious: 0, asleep: 5 } },
  { id: 'snore',    name: 'sl2-snore',    ms: 2300, ease: 'ease-in-out',
    w: { content: 0, fine: 0, annoyed: 0, furious: 0, asleep: 4 } }
];

// Acts added for the shelf's inner life. They reuse clips that already exist.
// `drowsy` acts are only offered after dark to a resident who is awake; the
// others are ordinary fidgets that traits lean toward (TRAIT_FIDGETS).
ACTS.push(
  { id: 'yawn',       name: 'sl2-stretch', ms: 1600, ease: 'cubic-bezier(.45,0,.3,1)', gaze: 'up', body: 'sl-yawning',
    drowsy: true, w: { content: 0, fine: 0, annoyed: 0, furious: 0, asleep: 0 } },
  { id: 'nod',        name: 'sl2-sigh',    ms: 1900, ease: 'cubic-bezier(.4,0,.5,1)', gaze: 'down', body: 'sl-nodding',
    drowsy: true, w: { content: 0, fine: 0, annoyed: 0, furious: 0, asleep: 0 } },
  { id: 'doubletake', name: 'sl2-startle', ms: 900,  ease: 'cubic-bezier(.3,1.2,.5,1)', gaze: 'you', squint: false,
    w: { content: 0, fine: 0, annoyed: 0, furious: 0, asleep: 0 } },
  { id: 'preen',      name: 'sl2-wiggle',   ms: 950,  ease: 'cubic-bezier(.35,.85,.4,1)', gaze: 'down',
    w: { content: 0, fine: 0, annoyed: 0, furious: 0, asleep: 0 } },
  { id: 'headtilt',   name: 'sl2-headtilt', ms: 1450, ease: 'cubic-bezier(.25,1.2,.4,1)', gaze: 'you', body: 'sl-tilting', dir: true,
    w: { content: 3, fine: 3, annoyed: 2, furious: 2, asleep: 0 }, t: { nocturnal: 3, thief: 2 } },
  { id: 'mutter',     name: 'sl2-mutter',   ms: 1550, ease: 'ease-in-out', gaze: 'dir', body: 'sl-muttering', dir: true,
    w: { content: 1, fine: 2, annoyed: 4, furious: 4, asleep: 0 }, t: { thief: 2, nocturnal: 1 } },
  { id: 'creep',      name: 'sl2-creep',    ms: 1850, ease: 'cubic-bezier(.35,0,.2,1)', gaze: 'you', squint: true,
    w: { content: 1, fine: 2, annoyed: 3, furious: 4, asleep: 0 }, t: { nocturnal: 4, thief: 2 } },
  { id: 'rattle',     name: 'sl2-rattle',   ms: 920,  ease: 'linear', gaze: 'dir', body: 'sl-rattling', dir: true,
    w: { content: 2, fine: 2, annoyed: 3, furious: 4, asleep: 0 }, t: { wanderer: 2 } }
);
// A trained habit competes with birth traits. It never wakes a resident or
// replaces the more urgent signals of anger and exhaustion.
const HABIT_ACTS = {
  food: { id: 'crumbs', name: 'sl2-crumbs', ms: 1550, gaze: 'down', dir: true,
    lines: ['one crumb for me.', 'i counted these yesterday.', 'table for two. possibly three.'] },
  clean: { id: 'polish', name: 'sl2-polish', ms: 1350, gaze: 'down', body: 'sl-reaching', dir: true,
    lines: ['there was a floor under here.', 'the stain moved.', 'i can see my other face.'] },
  fuss: { id: 'curtain', name: 'sl2-curtain', ms: 1750, gaze: 'you', body: 'sl-waving', dir: true,
    lines: ['you missed my entrance.', 'even the dust stood up.', 'i accept your silence.'] }
};
const CONFIDENCE_FIDGETS = {
  guarded: { leanaway: 5, doubletake: 3 },
  curious: { look: 2, perk: 1 },
  generous: { wave: 4, sway: 3, perk: 2 }
};
export function householdFidget(habit, mood, drowsy) {
  if (drowsy || (mood !== 'content' && mood !== 'fine')) return null;
  return Object.hasOwn(HABIT_ACTS, habit) ? HABIT_ACTS[habit] : null;
}
export const ACT_IDS = [...ACTS, ...Object.values(HABIT_ACTS)].map(a => a.id);
// Bonus weight, by trait id, for a resident's favourite fidgets. Only traits
// whose temperament shows are listed; the rest behave as their mood dictates.
export const TRAIT_FIDGETS = {
  theatrical: { perk: 3, sway: 2, sigh: 2, wave: 2, preen: 2, headtilt: 2 },
  terminal:   { sigh: 4, wobble: 3, stir: 0 },
  narcissist: { preen: 5, perk: 2, sway: 2 },
  influencer: { preen: 4, perk: 3, hop: 2 },
  spiteful:   { stare: 3, leanin: 2, thump: 2, mutter: 3, creep: 3 },
  paranoid:   { doubletake: 5, look: 4, shiver: 2, skitter: 1, creep: 3, headtilt: 3, rattle: 2 },
  cryptid:    { stare: 3, sneak: 2, doubletake: 2, headtilt: 3, creep: 4 },
  unblinking: { stare: 8, creep: 3 },
  damp:       { shiver: 3, sigh: 1, rattle: 3 },
  clean:      { preen: 4, wobble: 1 },
  magpie:     { snatch: 4, look: 2 },
  hoarder:    { snatch: 3, look: 2 },
  sugar:      { hop: 4, skitter: 2, wobble: 1 },
  feral:      { skitter: 3, stomp: 2, thump: 2, rattle: 2, creep: 2 },
  haunted:    { look: 2, shiver: 2, stare: 2, doubletake: 3, rattle: 3, headtilt: 2 },
  cult:       { sway: 3, stare: 1 },
  doom:       { sigh: 4, stare: 2 },
  doomscroll: { sigh: 4, stare: 3 },
  clingy:     { sway: 3, look: 2 },
  gossip:     { look: 3, doubletake: 2, wave: 1, mutter: 3 },
  ancient:    { stretch: 3, sigh: 2 },
  napoleon:   { stomp: 3, thump: 2, preen: 1 },
  martyr:     { sigh: 4, wobble: 1, mutter: 2 },
  landlord:   { stomp: 2, stare: 2, thump: 1 },
  witness:    { look: 3, doubletake: 2 },
  critic:     { stare: 2, sigh: 2, leanaway: 2, mutter: 3 },
  management: { look: 3, mutter: 2, thump: 1, stomp: 1 },
  loadbearing:{ stare: 3, sigh: 2, rattle: 1 },
  nocturnal:  { perk: 3, stare: 3, headtilt: 3, creep: 2 },
  complaints: { mutter: 4, stomp: 2, sigh: 3, look: 1 },
  taxidermy:  { stare: 5, headtilt: 3, preen: 1 },
  amnesiac:   { doubletake: 4, headtilt: 4, look: 2, wobble: 1 },
  glitter:    { hop: 3, perk: 3, preen: 3, sway: 1 },
  litigious:  { stare: 3, mutter: 3, stomp: 2, look: 2 },
  revisionist:{ look: 3, mutter: 3, leanaway: 2, headtilt: 2 },
  closer:     { perk: 3, stomp: 2, snatch: 2, stare: 1 },
  freegan:    { snatch: 4, creep: 2, skitter: 2, look: 2 },
  astrology:  { headtilt: 4, sway: 2, stare: 2, doubletake: 2 },
  steward:    { look: 3, stretch: 2, sway: 2, preen: 1 },
  prophet:    { stare: 4, sway: 3, shiver: 2, mutter: 2 },
  cursed:     { shiver: 4, rattle: 3, creep: 2, doubletake: 2 },
  socialite:  { sway: 3, perk: 3, preen: 2, look: 2 },
  minimalist: { stare: 3, leanaway: 3, sigh: 2 },
  timeshare:  { saunter: 3, skitter: 2, look: 2, wobble: 2 },
  nihilist:   { sigh: 5, stare: 3, leanaway: 2 },
  method:     { stare: 3, creep: 3, headtilt: 2, mutter: 2 },
  undertaker: { stare: 3, sigh: 3, creep: 2, stretch: 1 },
  mourner:    { sigh: 5, sway: 2, shiver: 1, wobble: 1 },
  understudy: { perk: 3, look: 3, doubletake: 2, preen: 2 },
  executor:   { stomp: 2, look: 3, mutter: 2, thump: 1 },
  heirloom:   { stretch: 3, sway: 2, stare: 2, rattle: 1 },
  bones:      { rattle: 5, shiver: 2, stretch: 2 },
  swarm:      { skitter: 4, rattle: 3, wobble: 3, shiver: 2 },
  fullname:   { perk: 3, stomp: 2, preen: 2, mutter: 2 },
  auditor:    { look: 4, headtilt: 3, doubletake: 2, mutter: 2 },
  insomniac:  { doubletake: 4, shiver: 3, stare: 3, rattle: 2 },
  reflection: { headtilt: 4, stare: 4, doubletake: 2, leanaway: 1 },
  etiquette:  { preen: 4, sway: 2, stretch: 2, leanaway: 1 },
  hummer:     { sway: 4, wobble: 2, mutter: 3, perk: 1 },
  lifecoach:  { hop: 3, perk: 3, stretch: 3, stomp: 1 },
  sleepwalker:{ sway: 3, creep: 3, saunter: 2, wobble: 2 },
  bitey:      { snatch: 3, rattle: 3, thump: 2, stomp: 2 },
  fungal:     { shiver: 2, sway: 3, wobble: 3, sigh: 2 },
  porcelain:  { preen: 4, headtilt: 3, leanaway: 2, shiver: 1 },
  physician:  { look: 3, headtilt: 3, stretch: 2, mutter: 2 }
};
const fidgetCache = new Map();
export function fidgetBias(traitString) {
  if (!traitString) return null;
  let bias = fidgetCache.get(traitString);
  if (bias === undefined) {
    bias = {};
    for (const id of traitString.split(' ')) {
      const table = TRAIT_FIDGETS[id];
      if (table) for (const act in table) bias[act] = (bias[act] || 0) + table[act];
    }
    bias = Object.keys(bias).length ? bias : null;
    fidgetCache.set(traitString, bias);
  }
  return bias;
}

// Two-pet scenes. `a` is the initiator's clip, `b` the neighbour's, played
// `delay` ms later. `bDir` says which way the neighbour's clip should point:
// toward the initiator (a listen, a glare back) or away (being shoved). `w` is
// the pick weight by the initiator's mood; `sleeper` scenes only target a
// neighbour that is asleep, `awake` ones only an awake neighbour.
const DUETS = [
  { id: 'whisper', a: { name: 'sl2-whisper', ms: 1700 }, b: { name: 'sl2-listen', ms: 1500, delay: 340 },
    bDir: 'toward', awake: true, w: { content: 3, fine: 3, annoyed: 2, furious: 1 }, plotting: 8, t: { thief: 2, nocturnal: 1 },
    reply: 0.85, dark: false },
  { id: 'nudge',   a: { name: 'sl2-nudge', ms: 1000 }, b: { name: 'sl2-shoved', ms: 900, delay: 380 },
    bDir: 'away', awake: true, w: { content: 2, fine: 2, annoyed: 3, furious: 3 }, t: { wanderer: 2 }, reply: 0.9 },
  { id: 'glare',   a: { name: 'sl2-glare', ms: 1600 }, b: { name: 'sl2-glare', ms: 1600, delay: 240 },
    bDir: 'toward', awake: true, squint: true, w: { content: 0, fine: 1, annoyed: 3, furious: 4 }, feud: 9, reply: 0.7, dark: true },
  { id: 'poke',    a: { name: 'sl2-poke', ms: 1100 }, b: { name: 'sl2-startle', ms: 900, delay: 520 },
    bDir: 'toward', sleeper: true, w: { content: 3, fine: 3, annoyed: 3, furious: 3 }, t: { thief: 2, nocturnal: 3 }, reply: 0.95 },
  { id: 'sniff',   a: { name: 'sl2-sniff', ms: 1500 }, b: { name: 'sl2-shuffle', ms: 1200, delay: 620 },
    bDir: 'toward', awake: true, w: { content: 2, fine: 2, annoyed: 1, furious: 0 }, reply: 0.8 },
  { id: 'mirror',  a: { name: 'sl2-mirror', ms: 900 }, b: { name: 'sl2-mirror', ms: 900, delay: 150 },
    bDir: 'toward', awake: true, w: { content: 4, fine: 1, annoyed: 0, furious: 0 }, reply: 0.6 }
];
// Both partners move relative to one another, including when the initiator
// is on the right. A slight delay lets the first gesture invite a response.
const TOGETHER = {
  friends: { id: 'salute', a: { name: 'sl2-salute', ms: 1350 }, b: { name: 'sl2-salute', ms: 1150, delay: 310 },
    lines: ['our signal.', 'you kept my spot.', 'you remembered.'] },
  allies: { id: 'huddle', a: { name: 'sl2-huddle', ms: 2100 }, b: { name: 'sl2-huddle', ms: 1860, delay: 210 },
    lines: ['i saved you a seat.', 'you can lean on me.', 'we can split the blame.'] },
  grudge: { id: 'snub', squint: true, avert: true, a: { name: 'sl2-snub', ms: 1650 }, b: { name: 'sl2-snub', ms: 1420, delay: 270 },
    lines: ['we are not speaking.', 'i remember.', 'i prefer the wall.'] }
};
export function householdDuet(tie, mood, otherMood) {
  if (mood === 'asleep' || otherMood === 'asleep') return null;
  return Object.hasOwn(TOGETHER, tie) ? TOGETHER[tie] : null;
}
const DUET_EASE = 'cubic-bezier(.4,0,.25,1)';

// How long a pet waits between idle behaviours, by mood. Furious creatures
// fidget constantly; sleeping ones barely move.
const ACT_GAP = {
  content: [1200, 3000],
  fine:    [1500, 3600],
  annoyed: [1000, 2600],
  furious: [750,  2000],
  asleep:  [3800, 9000]
};
const BLINK_GAP = {
  content: [1600, 4400],
  fine:    [1800, 4800],
  annoyed: [1100, 3200],
  furious: [800,  2400],
  asleep:  [9000, 20000]
};
// Pupils drift on their own between behaviours: a glance at the neighbour, at
// the ceiling, at you. Paused for sleepers.
const GLANCE_GAP = {
  content: [1300, 3400],
  fine:    [1200, 3200],
  annoyed: [900,  2400],
  furious: [650,  1800],
  asleep:  [1e9, 1e9]
};

// Care reactions. `fuss` splits: a content pet wiggles, a fed-up one recoils.
// `notice` is the whole shelf clocking that you have looked at it.
const REACTIONS = {
  food:    { name: 'sl2-chomp',    ms: 1100, ease: 'cubic-bezier(.3,1.15,.4,1)', gaze: 'down', expr: 'chew', exprMs: 1800, motes: 8 },
  fuss:    { name: 'sl2-wiggle',   ms: 950,  ease: 'cubic-bezier(.35,.85,.4,1)', gaze: 'up',   expr: 'glee', exprMs: 1400 },
  fussbad: { name: 'sl2-recoil',   ms: 860,  ease: 'cubic-bezier(.3,0,.2,1)',    dir: true, gaze: 'dir', expr: 'glare', exprMs: 1100 },
  clean:   { name: 'sl2-wetshake', ms: 920,  ease: 'linear',                     expr: 'shock', exprMs: 520, moteKind: 'droplets', motes: 9 },
  rounds:  { name: 'sl2-perk',     ms: 640,  ease: 'cubic-bezier(.2,1.4,.4,1)',  gaze: 'you',  expr: 'glee', exprMs: 1000 },
  notice:  { name: 'sl2-perk',     ms: 640,  ease: 'cubic-bezier(.2,1.4,.4,1)',  gaze: 'you' },
  noticebad: { name: 'sl2-look',   ms: 1000, ease: 'cubic-bezier(.4,0,.2,1)',    dir: true, gaze: 'you', squint: true, expr: 'glare', exprMs: 1000 }
};

const MOODS = ['content', 'fine', 'annoyed', 'furious'];

// --- module state ----------------------------------------------------------

const clocks = new Map();       // petId -> { act, blink, glance, gazeUntil, busy, seen }
const previewClocks = new WeakMap(); // non-shelf portrait el -> clock (avoids card vs wardrobe collisions)
let timer = null;
let started = false;
let getPet = () => null;
let lastBubble = 0;
let lastDuet = 0;
let lastPoke = 0;
const recentBubbles = [];
let reduced = null;
const queuedMotion = new Set();
// Delayed replies belong to the visible scene. Closing the tab or requesting
// reduced motion cancels them instead of letting old reactions spill back in.
function afterMotion(fn, ms) {
  const id = setTimeout(() => {
    queuedMotion.delete(id);
    if (!document.hidden && !reduced?.matches) fn();
  }, ms);
  queuedMotion.add(id);
  return id;
}
function cancelQueuedMotion(id) { clearTimeout(id); queuedMotion.delete(id); }
function visibleSprite(el) {
  return el.isConnected && !el.closest('[hidden],.veil:not(.open)') &&
    !el.closest('[data-sl-theatre="1"]') &&
    !el.classList.contains('sl-offscreen') &&
    !(el.closest('#cabinet') && document.querySelector('.veil.open'));
}

function rand(lo, hi) { return lo + Math.random() * (hi - lo); }
function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }
// A bubble line the shelf has not shown in the last little while.
function pickFresh(a) {
  let line = pickOne(a);
  for (let i = 0; i < 4 && recentBubbles.indexOf(line) !== -1; i++) line = pickOne(a);
  return line;
}
function chance(p) { return Math.random() < p; }

function spritesFor(id) {
  return document.querySelectorAll('.sprite.sl2[data-pet="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
}

function moodOfEl(el) {
  if (el.classList.contains('sl-asleep')) return 'asleep';
  for (let i = 0; i < MOODS.length; i++) {
    if (el.classList.contains('sl-mood-' + MOODS[i])) return MOODS[i];
  }
  return 'fine';
}

function isFeuding(el) {
  return el.classList.contains('sl-feud-left') || el.classList.contains('sl-feud-right');
}

// Which side the feud partner is on: css pins --sl-dir toward them.
function feudDir(el) {
  if (el.classList.contains('sl-feud-left')) return 1;
  if (el.classList.contains('sl-feud-right')) return -1;
  return 0;
}

function newClock(now) {
  // Stagger first behaviours so a freshly-rendered shelf doesn't all fire
  // on the same pass.
  return { act: now + rand(400, 3800), blink: now + rand(200, 4200), glance: now + rand(600, 3000), gazeUntil: 0, busy: 0, poke: 0, seen: now };
}

function clockFor(id, now) {
  let c = clocks.get(id);
  if (!c) {
    c = newClock(now);
    clocks.set(id, c);
  }
  return c;
}

function clockForEl(el, now = Date.now()) {
  if (!el) return null;
  if (el.closest?.('#cabinet')) return clockFor(el.dataset.pet, now);
  let c = previewClocks.get(el);
  if (!c) {
    c = newClock(now);
    previewClocks.set(el, c);
  }
  return c;
}

// --- applying motion -------------------------------------------------------

function setDir(el, dir) {
  el.style.setProperty('--sl-dir', dir < 0 ? '-1' : '1');
}

const activeClipKeys = new WeakMap();
function playAnim(el, name, ms, ease, dir) {
  const act = el.querySelector('.sprite-act');
  if (!act) return;
  // A pet mid-feud has its facing pinned by a CSS class; everyone else picks a
  // side per behaviour so they don't always turn the same way.
  if (dir === true && !isFeuding(el)) setDir(el, Math.random() < 0.5 ? -1 : 1);
  else if (typeof dir === 'number' && dir) setDir(el, dir);
  const animation = name + ' ' + ms + 'ms ' + (ease || DUET_EASE) + ' 1';
  if (act.style.animation && activeClipKeys.get(act) === animation) {
    const active = act.getAnimations?.().find(a => a.animationName === name);
    if (active) active.currentTime = 0;
  } else act.style.animation = animation;
  activeClipKeys.set(act, animation);
  // Replacing one handler also handles interrupted clips. A cancelled clip must
  // not leave a once-listener waiting to cancel a later gesture.
  act.onanimationend = event => { if (event.target === act && event.animationName === name) act.style.animation = ''; };
}

const heldClasses = new WeakMap();
const heldNodes = new Set();
const exprTimers = new WeakMap();
const exprNodes = new Set();
function holdClass(el, cls, ms, onExpire) {
  let timers = heldClasses.get(el);
  if (!timers) { timers = new Map(); heldClasses.set(el, timers); }
  clearTimeout(timers.get(cls));
  el.classList.add(cls);
  heldNodes.add(el);
  timers.set(cls, setTimeout(() => {
    el.classList.remove(cls); timers.delete(cls);
    if (!timers.size) heldNodes.delete(el);
    onExpire?.();
  }, ms));
}
function clearTempExpr(el, onlyExpr = null) {
  if (!el || (onlyExpr && el.dataset.tempExpr !== onlyExpr)) return;
  clearTimeout(exprTimers.get(el));
  exprTimers.delete(el);
  exprNodes.delete(el);
  delete el.dataset.tempExpr;
  if (el.dataset.restExpr) el.dataset.expr = el.dataset.restExpr;
  else delete el.dataset.expr;
}
export function holdExpr(el, expr, ms = 1200) {
  if (!el || !expr || document.hidden || reduced?.matches) return;
  clearTimeout(exprTimers.get(el));
  el.dataset.tempExpr = expr;
  el.dataset.expr = expr;
  exprNodes.add(el);
  exprTimers.set(el, setTimeout(() => clearTempExpr(el, expr), ms));
}

function blink(el, deep) {
  holdClass(el, 'sl-blink', 165);
  if (deep) holdClass(el, 'sl-blink-deep', 240);
}

// Blinks are not all the same blink. Mostly a quick one; sometimes a double,
// sometimes a slow one (a content resident aimed at you is the nearest thing a
// creature has to a smile), and a drowsy resident's lids are heavy and late.
// Returns how long to wait before the next blink is due, as a multiplier.
function blinkLike(el, mood) {
  const traits = el.closest('.piece')?.dataset.traits || '';
  if (traits.indexOf('unblinking') !== -1) {
    // Has not blinked since arriving. Once in a long while, it does it on purpose.
    if (chance(0.05)) { holdClass(el, 'sl-blink-deep', 480); holdClass(el, 'sl-blink', 480); }
    return 5;
  }
  const drowsy = el.classList.contains('sl-drowsy');
  const r = Math.random();
  if (drowsy && r < 0.5) { holdClass(el, 'sl-blink', 340); holdClass(el, 'sl-blink-deep', 340); return 0.8; }
  if (r < 0.12) {
    blink(el, false);
    afterMotion(() => { if (visibleSprite(el)) blink(el, false); }, 230);
    return 1;
  }
  if (r < 0.30) {
    holdClass(el, 'sl-blink-offset', 300);
    blink(el, false);
    return 1;
  }
  if (r < 0.38 && (mood === 'content' || mood === 'fine')) {
    holdClass(el, 'sl-blink', 320); holdClass(el, 'sl-blink-deep', 320); gaze(el, 0, 0.3, 700);
    return 1.3;
  }
  blink(el, r > 0.86);
  return 1;
}

// Pupils. x is -1 (left) .. 1 (right), y is -1 (up) .. 1 (down). Only
// generated creatures have pupils to move; on a drawing this is a harmless
// no-op. The clock's gazeUntil resets it, so a rebuilt element never leaks a
// stale timer.
function gaze(el, x, y, ms) {
  el.style.setProperty('--sl-gaze-x', String(x));
  el.style.setProperty('--sl-gaze-y', String(y));
  const c = clockForEl(el);
  if (c) c.gazeUntil = Date.now() + (ms || 1200);
}

function gazeFor(el, kind, dir) {
  if (!kind) return;
  const d = dir || Number(el.style.getPropertyValue('--sl-dir')) || feudDir(el) || 1;
  if (kind === 'dir') gaze(el, d, 0.1, 1400);
  else if (kind === 'up') gaze(el, rand(-0.4, 0.4), -1, 1300);
  else if (kind === 'down') gaze(el, rand(-0.3, 0.3), 0.9, 1100);
  else if (kind === 'you') gaze(el, 0, 0.35, 1600);
}

// Face the way you are going: the whole figure mirrors. Reset a beat after the
// clip so the pet visibly turns back to the room.
const faceTimers = new Map();
function resetFace(el) {
  clearTimeout(faceTimers.get(el)); faceTimers.delete(el);
  el.style.removeProperty('--sl-face');
}
function face(el, dir, ms) {
  clearTimeout(faceTimers.get(el));
  el.style.setProperty('--sl-face', dir < 0 ? '-1' : '1');
  faceTimers.set(el, setTimeout(() => resetFace(el), ms));
}

function runAct(el, act) {
  if (act.kind === 'still') { holdClass(el, 'sl-still', act.ms); gazeFor(el, act.gaze); return; }
  playAnim(el, act.name, act.ms, act.ease, act.dir);
  if (act.body) holdClass(el, act.body, act.ms);
  if (act.squint) holdClass(el, 'sl-squint', act.ms);
  if (act.id === 'yawn') holdExpr(el, 'yawn', act.ms);
  else if (act.id === 'snore') {
    holdExpr(el, 'snore', act.ms);
    if (!document.body.classList.contains('calm') && document.body.dataset.effects !== 'light') {
      const puff = document.createElement('span');
      puff.className = 'care-motes care-motes-zzz';
      puff.setAttribute('aria-hidden', 'true');
      const m = document.createElement('i');
      m.style.setProperty('--mote-x', '10px');
      m.style.setProperty('--mote-delay', '0ms');
      m.style.setProperty('--mote-rise', '-30px');
      m.style.setProperty('--mote-size', '0.9');
      puff.appendChild(m);
      el.appendChild(puff);
      setTimeout(() => puff.remove(), 1200);
    }
  }
  if (act.face && !isFeuding(el)) face(el, Number(el.style.getPropertyValue('--sl-dir')) || 1, act.ms + 500);
  gazeFor(el, act.gaze);
}

// --- anatomy prep ----------------------------------------------------------
// Runs once per new sprite element; ordinary shelf updates preserve the rig.
// Everything it writes is derived, never authored by hand: capability classes
// the behaviour picker reads, a gait name locomotion CSS keys off, and a phase
// offset per limb so a pair alternates and six legs ripple.

// Lets the resolver work off the DOM alone when no state lookup is available
// (a detached portrait, or a standalone fixture page).
function shimFromDom(el) {
  // Limb elements are the strongest DOM-only evidence: count them and hand the
  // resolver a real anatomy block. This is what makes a generated creature move
  // correctly even with no state lookup wired up at all.
  const n = { leg: 0, arm: 0, wing: 0, tail: 0, tentacle: 0 };
  el.querySelectorAll('[data-part]').forEach(p => {
    if (p.dataset.part in n) n[p.dataset.part]++;
  });
  const legs = n.leg + n.tentacle;
  if (legs || n.arm || n.wing || n.tail) {
    return { anatomy: {
      hasLegs: legs > 0, legCount: legs,
      hasArms: n.arm > 0, armCount: n.arm,
      hasWings: n.wing > 0, wingCount: n.wing,
      hasTail: n.tail > 0, tailCount: n.tail,
      hasTentacles: n.tentacle > 0
    } };
  }
  const stamps = [];
  el.querySelectorAll('.sprite-stamp[data-kind]').forEach(s => stamps.push({ kind: s.dataset.kind }));
  return { art: { stamps } };
}

function prepSprite(el) {
  const pet = getPet(el.dataset.pet);
  const mot = resolveMotion(pet || shimFromDom(el));
  el.dataset.slGait = mot.gait;
  if (mot.canWalk) el.classList.add('sl-can-walk');
  if (mot.canSneak) el.classList.add('sl-can-sneak');
  if (mot.canHang) el.classList.add('sl-can-hang');
  if (mot.canFlap) el.classList.add('sl-can-flap');

  const parts = el.querySelectorAll('[data-part]');
  if (parts.length) {
    const counts = {};
    parts.forEach(p => { const k = p.dataset.part; counts[k] = (counts[k] || 0) + 1; });
    const seen = {};
    parts.forEach(p => {
      const kind = p.dataset.part;
      const i = p.dataset.index != null && p.dataset.index !== ''
        ? Number(p.dataset.index) : (seen[kind] || 0);
      seen[kind] = (seen[kind] || 0) + 1;
      p.classList.add('sl-part');
      const right = p.dataset.side === 'right' || p.dataset.side === 'r';
      const mirrored = p.style.getPropertyValue('--sl-mirror') === '-1';
      p.style.setProperty('--sl-pose', right && !mirrored ? '-1' : '1');
      p.style.setProperty('--sl-ph', String(limbPhase(kind, i, counts[kind])));
      // data-pivot-x/y means the part's own origin already IS the joint (the
      // creature generator's convention); CSS handles those with
      // transform-box:view-box + transform-origin:0 0, so leave them alone.
      if (p.dataset.pivotX != null) {
        /* exact pivot, nothing to compute */
      } else if (p.dataset.pivot) {
        const xy = p.dataset.pivot.split(/[\s,]+/);
        if (xy.length === 2) p.style.transformOrigin = xy[0] + 'px ' + xy[1] + 'px';
      } else if (PART_ORIGIN[kind]) {
        p.style.transformOrigin = PART_ORIGIN[kind];
      }
    });
    el.classList.add('sl-has-limbs');
  }
  el.dataset.slPrep = '1';
}

// --- travel (FLIP) ---------------------------------------------------------
// ui/render.js reuses residents and only captures positions for changed slots.
// Play the difference back as movement: a beat of hesitation, a
// glance, then a characterful crossing that depends on the body doing it. A
// walker plods with a small bob, a hopper bounces the whole way in parabolas, a
// flyer lifts into a high arc and flaps, a scuttler darts flat and twitchy, and
// an ooze stretches forward and hauls the rest of itself after.

const GAIT_PACE = { walk: 8, scuttle: 4, flap: 3.5, hop: 4.5, ooze: 5 };
const activeMoves = new Map();
function cancelMove(el) {
  const move = activeMoves.get(el);
  if (!move) return;
  move.animation.cancel();
  move.finish();
}
function trackMove(el, animation, cleanup) {
  const move = { animation, finish() {
    // A cancelled clip's event can arrive after its replacement has started.
    if (activeMoves.get(el) !== move) return;
    activeMoves.delete(el); cleanup();
  } };
  activeMoves.set(el, move);
  animation.onfinish = move.finish;
  animation.oncancel = move.finish;
}

export function captureShelfPositions(root) {
  const map = new Map();
  if (!root || document.hidden || (reduced && reduced.matches)) return map;
  // Nobody on the shelf yet (the first render at boot): nothing can travel, and
  // measuring would force a layout of the whole page just before the shelf is
  // built and laid out again.
  const pets = root.querySelectorAll('.pet[data-id]');
  if (!pets.length) return map;
  const base = root.getBoundingClientRect();
  pets.forEach(el => {
    const r = el.getBoundingClientRect();
    map.set(el.dataset.id, { x: r.left - base.left, y: r.top - base.top, slot: el.dataset.slot });
  });
  return map;
}

export function playShelfMoves(root, before) {
  if (!root || !before || !before.size || document.hidden || (reduced && reduced.matches)) return;
  const base = root.getBoundingClientRect();
  root.querySelectorAll('.pet[data-id]').forEach(el => {
    const prev = before.get(el.dataset.id);
    if (!prev) return;
    // Only a genuine change of slot counts as travel. Comparing pixels alone
    // would make the whole shelf "walk" whenever a row collapses or expands and
    // shifts everything below it.
    if (prev.slot === el.dataset.slot) return;
    const r = el.getBoundingClientRect();
    const dx = prev.x - (r.left - base.left);
    const dy = prev.y - (r.top - base.top);
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
    travel(el, dx, dy);
  });
}

// Keyframes from the old position (dx,dy) back to rest (0,0), shaped per gait.
// Offsets must be monotonic, so every gait fills the same 0.14 .. 0.9 window.
function travelKeyframes(gait, dx, dy, dist) {
  const kf = [];
  const T0 = 0.14, T1 = 0.9;
  const at = (t, f, lift, scale, easing) => kf.push({
    offset: Math.min(1, Math.max(0, t)),
    transform: 'translate(' + (dx * (1 - f)).toFixed(1) + 'px,' + (dy * (1 - f) - (lift || 0)).toFixed(1) + 'px)' + (scale ? ' scale(' + scale + ')' : ''),
    easing: easing || 'ease-in-out'
  });
  at(0, 0, 0, null, 'ease-out');
  at(T0, 0, 0, null, gait === 'walk' ? 'linear' : 'cubic-bezier(.5,0,.25,1)');
  if (gait === 'hop') {
    const n = Math.max(2, Math.min(5, Math.round(dist / 70)));
    const arc = Math.min(26, 12 + dist * 0.06);
    for (let i = 0; i < n; i++) {
      const a = T0 + (T1 - T0) * i / n, b = T0 + (T1 - T0) * (i + 1) / n, m = (a + b) / 2;
      at(m, (m - T0) / (T1 - T0), arc, '.94,1.06', 'ease-out');
      at(b, (b - T0) / (T1 - T0), 0, i === n - 1 ? null : '1.08,.92', 'ease-in');
    }
  } else if (gait === 'flap') {
    const arc = Math.min(64, 24 + dist * 0.28);
    at(0.3, 0.22, arc * 0.7, null, 'ease-in-out');
    at(0.56, 0.58, arc, null, 'ease-in-out');
    at(0.8, 0.9, arc * 0.3, null, 'ease-in');
    at(T1, 1, -2, '1.04,.96', 'ease-out');
  } else if (gait === 'ooze') {
    at(0.34, 0.3, 0, '1.26,.84', 'cubic-bezier(.6,0,.4,1)');
    at(0.5, 0.42, 0, '.92,1.1', 'ease-in-out');
    at(0.68, 0.74, 0, '1.22,.86', 'cubic-bezier(.6,0,.4,1)');
    at(T1, 1, 0, '.96,1.04', 'ease-out');
  } else if (gait === 'scuttle') {
    at(0.26, 0.38, 2, null, 'linear');
    at(0.34, 0.44, -1, null, 'linear');
    at(0.42, 0.6, 2, null, 'linear');
    at(0.5, 0.64, 0, null, 'ease-out');       // a freeze mid-crossing
    at(0.62, 0.64, 0, null, 'linear');
    at(0.78, 0.96, 1, null, 'linear');
    at(T1, 1, 0, null, 'ease-out');
  } else {
    // Constant travel speed lets the planted foot read as a stance phase.
    // Weight shifts belong to the torso rig, not the whole pair of feet.
    at(T1, 1, 0, null, 'ease-out');
  }
  at(1, 1, 0, null, 'ease-out');
  return kf;
}

function travel(el, dx, dy) {
  if (typeof el.animate !== 'function') return;
  cancelMove(el);
  const sprite = el.querySelector('.sprite.sl2');
  // The director's own pass may not have reached this freshly-built element
  // yet, and travel needs its gait, so prep it now if nobody has.
  if (sprite && !sprite.dataset.slPrep) prepSprite(sprite);
  const dist = Math.hypot(dx, dy);
  const gait = sprite?.classList.contains('sl-can-flap') && (Math.abs(dy) > 20 || dist > 160)
    ? 'flap' : (sprite && sprite.dataset.slGait) || 'hop';
  const dur = Math.min(5500, Math.max(900, 300 + dist * (GAIT_PACE[gait] || 5)));
  const gaitCls = 'sl-gait-' + gait;
  // dx is old-minus-new, so a negative dx means the pet ended up further right.
  const dir = dx < 0 ? 1 : -1;

  if (sprite) {
    setDir(sprite, dir);
    if (Math.abs(dx) > 6) face(sprite, dir, dur + 700);
    const step = Math.min(620, Math.max(380, dur * .76 / Math.max(2, Math.round(dist / 48))));
    sprite.style.setProperty('--sl-gait-dur', Math.round(gait === 'scuttle' ? step * 0.55 : step) + 'ms');
    sprite.style.setProperty('--sl-travel-dur', Math.round(dur) + 'ms');
    const act = sprite.querySelector('.sprite-act');
    if (act) act.style.animation = '';     // let the travel class rule take over
    sprite.classList.add('sl-travel', gaitCls);
    gaze(sprite, dir, 0.2, dur);
  }
  el.style.zIndex = '5';
  el.style.transformOrigin = '50% 100%';

  const anim = el.animate(travelKeyframes(gait, dx, dy, dist), { duration: dur, fill: 'none' });

  const done = () => {
    el.style.zIndex = '';
    el.style.transformOrigin = '';
    if (sprite) {
      sprite.classList.remove('sl-travel', gaitCls);
      const act = sprite.querySelector('.sprite-act');
      if (act) act.style.animation = '';
    }
  };
  trackMove(el, anim, done);

  const c = clocks.get(el.dataset.id);
  if (c) { c.act = Date.now() + dur + rand(500, 1600); c.busy = Date.now() + dur; }
  if (sprite && chance(0.3)) afterMotion(() => { if (visibleSprite(sprite)) solo(sprite, pickFresh(TRAVEL_BUBBLES)); }, Math.round(dur * 0.3));
}

// --- picking what to do ----------------------------------------------------

function chooseAct(el, mood) {
  const feuding = isFeuding(el);
  const drowsy = el.classList.contains('sl-drowsy');
  const data = mood === 'asleep' ? null : el.closest('.piece')?.dataset;
  const bias = fidgetBias(data?.traits);
  const temperament = CONFIDENCE_FIDGETS[data?.temperament];
  const learned = householdFidget(data?.habit, mood, drowsy);
  if (learned && chance(0.25)) return learned;
  let total = 0;
  const pool = [];
  for (let i = 0; i < ACTS.length; i++) {
    const a = ACTS[i];
    if (a.feud && !feuding) continue;
    if (a.drowsy && !drowsy) continue;
    if (a.req && !el.classList.contains('sl-can-' + a.req)) continue;
    let w = a.w[mood] || 0;
    if (a.drowsy) w = mood === 'furious' ? 0 : 6;
    if (bias && bias[a.id]) w += bias[a.id];
    if (temperament && mood !== 'furious') w += temperament[a.id] || 0;
    // Past bedtime the lively ones lose their nerve and the sighs gain weight.
    if (drowsy && !a.drowsy) w = ['hop', 'skitter', 'stomp', 'flutter', 'saunter', 'snatch', 'wave'].includes(a.id) ? w * 0.3 : a.id === 'sigh' ? w + 2 : w;
    if (mood === 'asleep' && !w) continue;
    if (mood !== 'asleep' && el.classList.contains('sl-plotting') && ['sneak', 'snatch', 'look'].includes(a.id)) w += 9;
    const grudge = Number(data?.grudge || 0);
    if (mood !== 'asleep' && grudge >= 2 && ['stomp', 'shiver', 'leanaway', 'look'].includes(a.id)) w += grudge === 3 ? 6 : 3;
    if (a.t) {
      for (const flag in a.t) if (el.classList.contains('sl-t-' + flag)) w += a.t[flag];
    }
    if (w <= 0) continue;
    total += w;
    pool.push([a, total]);
  }
  if (!pool.length) return null;
  const r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) if (r < pool[i][1]) return pool[i][0];
  return pool[pool.length - 1][0];
}

// --- neighbours ------------------------------------------------------------
// Everything about who is next door is read off the cabinet DOM: the slot
// index on the wrapper, whether the occupant is a pet or a prop, whether it is
// asleep. Same-row only; a pet does not whisper through a plank.

function neighboursOf(el) {
  const slot = el.closest('.slot');
  if (!slot) return [];
  const i = Number(slot.dataset.slot);
  if (!Number.isFinite(i)) return [];
  const row = slot.parentElement;
  if (!row) return [];
  const out = [];
  [[i - 1, -1], [i + 1, 1]].forEach(([j, dir]) => {
    if (j < 0 || Math.floor(j / ROW) !== Math.floor(i / ROW)) return;
    const s = row.querySelector('.slot[data-slot="' + j + '"]');
    if (!s) return;
    const pet = s.querySelector('.pet .sprite.sl2[data-pet]');
    if (pet) {
      if (!pet.dataset.slReserved && !pet.classList.contains('sl-offscreen')) {
        const leftPiece = (dir > 0 ? el : pet).closest('.piece');
        const tie = leftPiece?.dataset.tieRight;
        const kin = leftPiece?.dataset.kinRight || '';
        out.push({ kind: 'pet', el: pet, slot: s, dir, tie, kin });
      }
      return;
    }
    const prop = s.querySelector('.prop[data-prop]');
    if (prop) out.push({ kind: 'prop', el: prop, slot: s, dir });
  });
  return out;
}

function chooseDuet(el, mood, nb, now) {
  const bMood = moodOfEl(nb.el);
  const bAsleep = bMood === 'asleep';
  const bc = clocks.get(nb.el.dataset.pet);
  if (bc && bc.busy > now) return null;
  // A grudge means avoiding contact. Close companions and kin let sleepers rest.
  // Keep their older whispers and mirror games in rotation when awake.
  const close = nb.tie === 'friends' || nb.tie === 'allies' || !!nb.kin;
  if (nb.tie === 'grudge' || (close && nb.tie !== 'rivals' && (bAsleep || chance(0.62)))) {
    return householdDuet(nb.tie || (nb.kin ? 'friends' : ''), mood, bMood);
  }
  // A resident between two neighbours can feud with only one of them.
  const partner = nb.tie === 'rivals' || (nb.tie === undefined && feudDir(el) === nb.dir);
  let total = 0;
  const pool = [];
  for (let i = 0; i < DUETS.length; i++) {
    const d = DUETS[i];
    if (close && (d.id === 'nudge' || d.id === 'glare')) continue;
    if (d.sleeper && !bAsleep) continue;
    if (d.awake && bAsleep) continue;
    let w = d.w[mood] || 0;
    if (partner && d.feud) w += d.feud;
    if (!partner && d.id === 'glare' && mood !== 'furious') w = Math.max(0, w - 1);
    if (d.plotting && el.classList.contains('sl-plotting')) w += d.plotting;
    if (d.t) for (const flag in d.t) if (el.classList.contains('sl-t-' + flag)) w += d.t[flag];
    if (w <= 0) continue;
    total += w;
    pool.push([d, total]);
  }
  if (!pool.length) return null;
  const r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) if (r < pool[i][1]) return pool[i][0];
  return pool[pool.length - 1][0];
}

function runDuet(el, id, mood, nb, duet, now) {
  const b = nb.el;
  const bId = b.dataset.pet;
  const dirA = nb.dir;
  const dirB = duet.bDir === 'away' ? dirA : -dirA;
  const pinnedA = isFeuding(el), pinnedB = isFeuding(b);
  const slotA = el.closest('.slot');
  // The player may move a resident or change a relationship mid-exchange.
  const stillTogether = () => visibleSprite(el) && visibleSprite(b) &&
    el.closest('.slot') === slotA && b.closest('.slot') === nb.slot &&
    (dirA > 0 ? el : b).closest('.piece')?.dataset.tieRight === nb.tie;

  playAnim(el, duet.a.name, duet.a.ms, DUET_EASE, dirA);
  gaze(el, duet.avert ? -dirA : dirA, 0.15, duet.a.ms + 300);
  if (duet.squint) holdClass(el, 'sl-squint', duet.a.ms);
  if (duet.id === 'glare' || duet.id === 'snub') holdExpr(el, 'glare', duet.a.ms);
  if (duet.id === 'nudge' || duet.id === 'poke') holdClass(el, 'sl-reaching', Math.min(900, duet.a.ms));
  if (pinnedA) setTimeout(() => el.style.removeProperty('--sl-dir'), duet.a.ms + 50);

  afterMotion(() => {
    if (!stillTogether()) return;
    if (!duet.sleeper && moodOfEl(b) === 'asleep') return;
    playAnim(b, duet.b.name, duet.b.ms, DUET_EASE, dirB);
    if (moodOfEl(b) !== 'asleep') gaze(b, duet.avert ? dirA : -dirA, 0.1, duet.b.ms + 400);
    if (duet.squint) holdClass(b, 'sl-squint', duet.b.ms);
    if (duet.id === 'glare' || duet.id === 'snub') holdExpr(b, 'glare', duet.b.ms);
    if (pinnedB) setTimeout(() => b.style.removeProperty('--sl-dir'), duet.b.ms + 50);
  }, duet.b.delay);

  // One short shared thought leaves the gap between the two faces clear.
  if (duet.lines && chance(0.65)) solo(el, pickFresh(duet.lines), false, duet.avert ? 'bubble-dark' : '');
  // In a two-line exchange the reply is the joke, so it is the half
  // that almost always shows; the opener only sometimes.
  const lines = DUET_BUBBLES[duet.id];
  if (lines && document.querySelectorAll('.sl-bubble').length < BUBBLE_HARD_MAX - 1) {
    const opened = chance(0.62);
    if (opened) bubble(slotA, pickFresh(lines.a), duet.dark ? 'bubble-dark' : '');
    if (chance(opened ? duet.reply : duet.reply * 0.7)) {
      afterMotion(() => { if (stillTogether()) bubble(nb.slot, pickFresh(lines.b), 'bubble-reply' + (duet.dark ? ' bubble-dark' : '')); }, duet.b.delay + 420);
    }
    lastBubble = now;
  }

  const ca = clockFor(id, now), cb = clockFor(bId, now);
  ca.act = now + duet.a.ms + rand(1400, 3200); ca.busy = now + duet.a.ms;
  cb.act = Math.max(cb.act, now + duet.b.delay + duet.b.ms + rand(900, 2600)); cb.busy = now + duet.b.delay + duet.b.ms;
  lastDuet = now;
}

// Poking the furniture: the pet reaches toward the prop, the prop rocks (or,
// for a thief or a furious pet, gets properly knocked), and the pet thinks
// something short about it.
function runPoke(el, id, mood, nb, now) {
  const prop = nb.el;
  const kind = prop.dataset.prop;
  playAnim(el, 'sl2-poke', 1100, DUET_EASE, nb.dir);
  holdClass(el, 'sl-reaching', 900);
  gaze(el, nb.dir, 0.3, 1500);
  if (isFeuding(el)) setTimeout(() => el.style.removeProperty('--sl-dir'), 1150);
  const hard = (el.classList.contains('sl-t-thief') && chance(0.45)) || (mood === 'furious' && chance(0.55));
  afterMotion(() => {
    if (!visibleSprite(el) || !prop.isConnected) return;
    holdClass(prop, hard ? 'sl-knocked' : 'sl-jostle', hard ? 1100 : 750);
  }, 480);
  if (chance(0.75)) {
    const pool = PROP_POKE_BUBBLES[kind] || PROP_POKE_BUBBLES._default;
    afterMotion(() => { if (visibleSprite(el)) solo(el, pickFresh(pool), true); }, 700);
  }
  const c = clockFor(id, now);
  c.act = now + 1100 + rand(1200, 3000); c.busy = now + 1100;
  c.poke = now + rand(POKE_PET_GAP[0], POKE_PET_GAP[1]);
  lastPoke = now;
}

// --- thought bubbles -------------------------------------------------------
// The pets already have a great deal of written personality; a bubble borrows a
// short fragment of it, or one of the purpose-written thoughts in
// content/bubbles.js. Deliberately rationed: at most two solo bubbles on
// screen, a global cooldown, and only ever a short clause.

function bubble(slot, text, cls) {
  if (!slot || !text) return null;
  const b = document.createElement('div');
  b.className = 'sl-bubble' + (cls ? ' ' + cls : '');
  b.setAttribute('aria-hidden', 'true');
  b.textContent = text;
  recentBubbles.push(text);
  if (recentBubbles.length > 14) recentBubbles.shift();
  slot.appendChild(b);
  setTimeout(() => { b.classList.add('out'); }, BUBBLE_LIFE_MS - 400);
  setTimeout(() => { b.remove(); }, BUBBLE_LIFE_MS);
  return b;
}

// A solo bubble over one pet, subject to the ration. `force` skips the global
// cooldown (a reply to being cared for should not be lost to it) but never the
// hard cap or the card-portrait rule.
function solo(el, text, force, cls) {
  const now = Date.now();
  if (!force && now - lastBubble < BUBBLE_GAP_MS) return false;
  const open = document.querySelectorAll('.sl-bubble').length;
  if (open >= (force ? BUBBLE_HARD_MAX : BUBBLE_MAX)) return false;
  const slot = el.closest('.slot');
  if (!slot) return false;                    // card portrait: never bubbles
  if (slot.querySelector('.sl-bubble')) return false;
  lastBubble = now;
  bubble(slot, text, cls);
  return true;
}

// A bubble is a clause, so an inner line only qualifies if one of its sentences
// is short enough to be muttered under one's breath. Lowercased whole, because
// that is the register every bubble in content/bubbles.js is written in.
const BUBBLE_FRAGMENT_MAX = 44;
function innerFragment(el) {
  const piece = el.closest('.piece');
  const ids = (piece && piece.dataset.traits ? piece.dataset.traits.split(' ') : []).filter(id => TRAIT_INNER[id]);
  if (!ids.length) return null;
  const bits = TRAIT_INNER[pickOne(ids)]
    .reduce((out, line) => out.concat(line.split(/(?<=[.!?])\s+/)), [])
    .filter(s => s.length <= BUBBLE_FRAGMENT_MAX);
  return bits.length ? pickFresh(bits).toLowerCase() : null;
}

// Past bedtime, awake. Same register as content/bubbles.js: first person,
// lowercase, a clause, and not quite owning up to it.
const DROWSY_BUBBLES = [
  'i am awake. i am also horizontal in spirit.', 'five more minutes. of the whole night.',
  'i was not asleep. i was resting my opinions.', 'the dark is very persuasive tonight.',
  'ask me again in the morning. i will say no more slowly.', 'i am simply closing my eyes for emphasis.',
  'who turned the evening down.', 'tomorrow\u2019s problems can queue.', 'my bed is a rumour.', 'nobody blink. i need a witness.'
];

// A thought is always first person and always short: a bubble is what the
// creature is thinking, not the shelf's report about it (that is the notes).
function thought(el, mood) {
  if (mood !== 'asleep' && el.classList.contains('sl-drowsy') && chance(0.6)) return pickFresh(DROWSY_BUBBLES);
  if (el.classList.contains('sl-plotting') && mood !== 'asleep') return pickFresh(PLOTTING_BUBBLES);
  if (mood === 'asleep') return pickFresh(SLEEP_TALK);
  // A third of the time it mutters a piece of its own written inner monologue
  // rather than the shared mood pool, so two creatures in the same mood on the
  // same day are still saying different things under their breath.
  if (chance(0.34)) {
    const own = innerFragment(el);
    if (own) return own;
  }
  return pickFresh(MOOD_BUBBLES[mood] || MOOD_BUBBLES.fine);
}

function zzz(el) {
  const slot = el.closest('.slot');
  if (!slot || slot.querySelector('.sl-zzz')) return;
  const z = document.createElement('span');
  z.className = 'sl-zzz';
  z.setAttribute('aria-hidden', 'true');
  z.textContent = pickOne(['z', 'zz', 'zzz', 'z z']);
  slot.appendChild(z);
  setTimeout(() => z.remove(), 2700);
}

// --- the shared loop -------------------------------------------------------

function pass() {
  if (document.hidden || reduced?.matches) return;
  const now = Date.now();
  const panel = document.getElementById(document.body.dataset.activeDialog);
  const els = (panel || document).querySelectorAll('.sprite.sl2[data-pet]');
  // With a sheet up, css/style.css pauses the shelf's loops; the director
  // leaves those residents alone too and only drives the sprite in the sheet.
  const shelfResting = !!document.querySelector('.veil.open');
  const night = document.body.classList.contains('night');

  for (let i = 0; i < els.length; i++) {
    const el = els[i];
    const id = el.dataset.pet;
    if (el.closest('[hidden]') || el.closest('.veil:not(.open)') || el.classList.contains('sl-offscreen')) continue;
    if (shelfResting && el.closest('#cabinet')) continue;
    // Prepare newly created portraits once. Routine shelf updates reuse them.
    if (!el.dataset.slPrep) prepSprite(el);
    if (el.dataset.slControlled === '1' || el.closest('[data-sl-theatre="1"]')) continue;
    const mood = moodOfEl(el);
    const c = clockForEl(el, now);
    c.seen = now;
    // After dark an awake resident who is not a night owl gets sleepy.
    if (el.closest('#cabinet')) {
      const drowsy = night && mood !== 'asleep' && mood !== 'furious' && !el.classList.contains('sl-t-nocturnal');
      if (el.classList.contains('sl-drowsy') !== drowsy) el.classList.toggle('sl-drowsy', drowsy);
    }
    const sleepy = el.classList.contains('sl-drowsy');

    if (c.gazeUntil && now >= c.gazeUntil) {
      c.gazeUntil = 0;
      el.style.removeProperty('--sl-gaze-x');
      el.style.removeProperty('--sl-gaze-y');
    }

    if (now >= c.blink) {
      const g = BLINK_GAP[mood] || BLINK_GAP.fine;
      let wait = 1;
      if (mood !== 'asleep' || Math.random() < 0.4) wait = blinkLike(el, mood);
      c.blink = now + rand(g[0], g[1]) * wait * (sleepy ? 0.7 : 1);
    }

    if (now >= c.glance && mood !== 'asleep' && !c.gazeUntil) {
      const g = GLANCE_GAP[mood] || GLANCE_GAP.fine;
      c.glance = now + rand(g[0], g[1]);
      // Mostly sideways (at a neighbour), sometimes up, occasionally straight
      // out at whoever is holding the phone.
      const r = Math.random();
      const pieceData = el.closest('.piece')?.dataset;
      const covetDir = pieceData?.covetDir === 'right' ? 1 : pieceData?.covetDir === 'left' ? -1 : 0;
      const rivalDir = pieceData?.rivalDir === 'right' ? 1 : pieceData?.rivalDir === 'left' ? -1 : 0;
      const friends = r < 0.55 ? neighboursOf(el).filter(n => n.kind === 'pet') : [];
      // Mostly at whoever is actually next door, rather than a random side.
      if (covetDir && chance(0.38)) {
        gaze(el, covetDir * rand(0.75, 1), rand(-0.1, 0.2), rand(1000, 2100));
      } else if (rivalDir && chance(0.35)) {
        gaze(el, rivalDir * rand(0.8, 1), 0.12, rand(900, 1800));
      } else if (friends.length) {
        const other = pickOne(friends);
        gaze(el, other.dir * (other.tie === 'grudge' ? -1 : 1) * rand(0.7, 1), rand(-0.1, 0.35), rand(900, 2200));
      } else if (r < 0.55) gaze(el, pickOne([-1, -0.6, 0.6, 1]), rand(-0.2, 0.4), rand(900, 2200));
      else if (r < 0.8) gaze(el, rand(-0.5, 0.5), -0.9, rand(700, 1600));
      else gaze(el, 0, 0.3, rand(1200, 2600));
    }

    if (mood !== 'asleep' && el.closest('.piece')?.dataset.grudge === '3' && !document.body.classList.contains('calm') && document.body.dataset.effects !== 'light' && chance(0.03) && !el.querySelector('.care-motes')) {
      const spark = document.createElement('span');
      spark.className = 'care-motes care-motes-spark';
      spark.setAttribute('aria-hidden', 'true');
      const m = document.createElement('i');
      m.style.setProperty('--mote-x', Math.round(rand(-16, 16)) + 'px');
      m.style.setProperty('--mote-delay', '0ms');
      m.style.setProperty('--mote-rise', '-36px');
      m.style.setProperty('--mote-size', '0.78');
      spark.appendChild(m);
      el.appendChild(spark);
      setTimeout(() => spark.remove(), 900);
    }

    if (now >= c.act && c.busy <= now) {
      const g = ACT_GAP[mood] || ACT_GAP.fine;
      c.act = now + rand(g[0], g[1]) * (sleepy ? 1.5 : 1);

      // Prefer a scene with the neighbour when one is on offer and the shelf
      // has been quiet for a moment.
      if (mood !== 'asleep') {
        const nbs = neighboursOf(el);
        if (nbs.length) {
          const nb = pickOne(nbs);
          if (nb.kind === 'pet' && now - lastDuet >= DUET_GAP_MS && chance(DUET_CHANCE)) {
            const duet = chooseDuet(el, mood, nb, now);
            if (duet) { runDuet(el, id, mood, nb, duet, now); continue; }
          } else if (nb.kind === 'prop' && now - lastPoke >= POKE_GAP_MS && now >= c.poke &&
                     chance(POKE_CHANCE + (el.classList.contains('sl-t-thief') ? 0.25 : 0))) {
            runPoke(el, id, mood, nb, now);
            continue;
          }
        }
      }

      const choice = chooseAct(el, mood);
      if (choice) {
        runAct(el, choice);
        c.act += choice.ms;
        c.busy = now + Math.min(choice.ms, 1600);
        if (mood === 'asleep') {
          if (chance(0.6)) zzz(el);
          else if (chance(0.15)) solo(el, thought(el, mood), false, 'bubble-dark');
        } else if (Math.random() < 0.3) {
          solo(el, choice.lines ? pickFresh(choice.lines) : thought(el, mood));
        }
      }
    }
  }

  // Prune clocks for pets that are gone (rehomed, or simply not rendered).
  // The Map only ever holds one small record per pet, and anything unseen for
  // GONE_MS is dropped, so repeated renderShelf calls cannot grow it.
  clocks.forEach((c, id) => { if (now - c.seen > GONE_MS) clocks.delete(id); });
}

// --- public API ------------------------------------------------------------

function stop() {
  if (timer !== null) { clearInterval(timer); timer = null; }
  queuedMotion.forEach(clearTimeout); queuedMotion.clear();
  activeMoves.forEach((move, el) => cancelMove(el));
  faceTimers.forEach((id, el) => resetFace(el));
  heldNodes.forEach(el => {
    const classes = heldClasses.get(el);
    classes.forEach((id, cls) => { clearTimeout(id); el.classList.remove(cls); });
    classes.clear();
  });
  heldNodes.clear();
  exprNodes.forEach(el => {
    clearTimeout(exprTimers.get(el));
    exprTimers.delete(el);
    delete el.dataset.tempExpr;
    if (el.dataset.restExpr) el.dataset.expr = el.dataset.restExpr;
    else delete el.dataset.expr;
  });
  exprNodes.clear();
  document.querySelectorAll('.sl-bubble,.sl-zzz,.care-motes').forEach(b => b.remove());
  document.querySelectorAll('.sprite .sprite-act').forEach(el => { el.style.animation = ''; });
  document.querySelectorAll('.sprite.sl2').forEach(el => {
    el.style.removeProperty('--sl-gaze-x'); el.style.removeProperty('--sl-gaze-y');
  });
  clocks.forEach(c => { c.gazeUntil = 0; c.busy = 0; });
}

function start() {
  if (timer !== null || document.hidden || (reduced && reduced.matches)) return;
  timer = setInterval(pass, TICK_MS);
}

// Call once at boot. `getPet(id)` lets the director resolve a pet's anatomy
// (gait, limbs) without animator.js importing state.js: the caller owns where
// state lives.
export function initAnimator(opts) {
  if (started) return;
  started = true;
  if (opts && typeof opts.getPet === 'function') getPet = opts.getPet;
  reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (reduced) {
    const onChange = () => { if (reduced.matches) stop(); else start(); };
    if (reduced.addEventListener) reduced.addEventListener('change', onChange);
    else if (reduced.addListener) reduced.addListener(onChange);
  }
  // Pupils follow the last touch; other modules ask for reactions by event.
  document.addEventListener('pointerdown', onTouch, { passive: true, capture: true });
  window.addEventListener?.('shelflife:react', event => { const d = event.detail || {}; emote(d.id, d.kind, d); });
  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('app-hidden', document.hidden);
    if (document.hidden) stop();
    else { start(); pass(); }
  });
  start();
}

// The same anatomy and gait used on the shelf, available in the studio/card.
// Translation, limb cycles, torso weight and facing remain separate layers.
// A shelf scene owns the room briefly. Cancel current clips as well as blocking
// future/delayed idle reactions; merely hiding an actor left old duets running.
// The theatre owns its clones separately through createPuppet.
export function reserveShelfAnimation(root) {
  if (!root) return () => {};
  root.dataset.slTheatre = '1';
  const sprites = [...root.querySelectorAll('.sprite.sl2')];
  root.querySelectorAll('.pet').forEach(el => cancelMove(el));
  sprites.forEach(el => {
    cancelMove(el);
    el.dataset.slReserved = '1';
    const timers = heldClasses.get(el);
    timers?.forEach((id, cls) => { clearTimeout(id); el.classList.remove(cls); });
    timers?.clear(); heldNodes.delete(el);
    clearTimeout(exprTimers.get(el)); exprTimers.delete(el); exprNodes.delete(el);
    delete el.dataset.tempExpr;
    if (el.dataset.restExpr) el.dataset.expr = el.dataset.restExpr;
    else delete el.dataset.expr;
    resetFace(el);
    const act = el.querySelector('.sprite-act');
    if (act) { act.style.animation = ''; act.onanimationend = null; activeClipKeys.delete(act); }
  });
  root.querySelectorAll('.sl-bubble,.sl-zzz,.care-motes').forEach(el => el.remove());
  let released = false;
  return () => {
    if (released) return;
    released = true;
    delete root.dataset.slTheatre;
    sprites.forEach(el => {
      delete el.dataset.slReserved;
      const c = clocks.get(el.dataset.pet);
      if (c) { c.act = Date.now() + rand(1600, 3200); c.busy = 0; }
    });
  };
}

export function createPuppet(el) {
  prepSprite(el);
  el.dataset.slControlled = '1'; el.classList.add('sl-controlled');
  el.style.setProperty('--sl-gait-dur', '440ms');
  let lastPose = '', released = false;
  const gestureClasses = new Set();
  const gestureExprs = new Set();
  const holdGesture = (name, duration, expr = null) => {
    gestureClasses.add(name);
    if (expr) {
      gestureExprs.add(expr);
      clearTimeout(exprTimers.get(el));
      exprTimers.delete(el);
      el.dataset.tempExpr = expr;
      el.dataset.expr = expr;
      exprNodes.add(el);
    }
    holdClass(el, name, duration, expr ? () => { gestureExprs.delete(expr); clearTempExpr(el, expr); } : null);
  };
  return {
    move(moving, direction = 1, airborne = false) {
      if (released) return;
      const gait = airborne && el.classList.contains('sl-can-flap') ? 'flap' : el.dataset.slGait;
      const pose = `${moving}:${direction}:${airborne}:${gait}`;
      if (pose === lastPose) return;
      lastPose = pose;
      el.classList.toggle('sl-travel', moving || airborne);
      el.classList.toggle('sl-airborne', airborne);
      for (const name of ['walk','scuttle','flap','hop','ooze']) el.classList.toggle('sl-gait-' + name, gait === name && (moving || airborne));
      el.style.setProperty('--sl-face', direction < 0 ? '-1' : '1');
    },
    gesture(kind) {
      // Light effects simplify ambient/limb loops, not the feedback for a
      // player's action. In Auto this is the normal mode on a touch device.
      if (released || document.hidden || reduced?.matches) return;
      if (kind === 'blink') { holdGesture('sl-blink', 340); return; }
      const clips = {
        knock: ['sl2-poke', 620, 'sl-reaching'], wiggle: ['sl2-wiggle', 680, 'sl-care-fuss'],
        boop: ['sl2-perk', 480, 'sl-waving'], catch: ['sl2-nibble', 360, 'sl-catching'],
        land: ['sl2-land', 240, 'sl-landing'], jump: ['sl2-pushoff', 230, 'sl-pushing-off'], bump: ['sl2-recoil', 360, 'sl-care-clean'],
        shield: ['sl2-stomp', 420, 'sl-parry'], win: ['sl2-celebrate', 1000, 'sl-celebrating'],
        celebrate: ['sl2-celebrate', 1000, 'sl-celebrating'],
        testify: ['sl2-testify', 900, 'sl-testifying'], deny: ['sl2-deny', 780, 'sl-denying'],
        confess: ['sl2-confess', 1100, 'sl-confessing'], inspect: ['sl2-inspect', 950, 'sl-inspecting'],
        think: ['sl2-inspect', 950, 'sl-inspecting']
      };
      const clip = clips[kind];
      if (clip) {
        const expr = (kind === 'bump' || kind === 'deny') ? 'shock' : (kind === 'win' || kind === 'celebrate') ? 'glee' : null;
        playAnim(el, clip[0], clip[1], 'cubic-bezier(.2,.75,.25,1)');
        holdGesture(clip[2], clip[1], expr);
      }
    },
    release() {
      if (released) return;
      released = true;
      const timers = heldClasses.get(el);
      for (const cls of gestureClasses) { clearTimeout(timers?.get(cls)); timers?.delete(cls); el.classList.remove(cls); }
      if (!timers?.size) heldNodes.delete(el);
      for (const expr of gestureExprs) clearTempExpr(el, expr);
      gestureExprs.clear();
      const act = el.querySelector('.sprite-act');
      if (act) { act.style.animation = ''; act.onanimationend = null; activeClipKeys.delete(act); }
      delete el.dataset.slControlled;
      el.classList.remove('sl-controlled','sl-travel','sl-airborne',...['walk','scuttle','flap','hop','ooze'].map(g=>'sl-gait-'+g));
      resetFace(el);
    }
  };
}

function impKnock(el) {
  // Listen, flinch, jump, then try very hard to look unimpressed.
  const clock = clockForEl(el, Date.now());
  if (el.classList.contains('sl-knock')) return false;
  clock.busy = Date.now() + 2400;
  clock.act = clock.busy + 1800;
  clearTempExpr(el);
  holdClass(el, 'sl-knock', 2400);
  afterMotion(() => {
    if (el.isConnected && el.classList.contains('sl-knock')) holdExpr(el,'shock',580);
  }, 910);
  return true;
}

export function previewMotion(host) {
  if (!host || document.hidden || reduced?.matches) return false;
  const el = host.querySelector('.sprite.sl2');
  if (!el || typeof el.animate !== 'function' || el.classList.contains('sl-travel') || el.classList.contains('sl-asleep')) return false;
  cancelMove(el);
  prepSprite(el);
  if (document.body.classList.contains('calm')) return false;
  if (el.dataset.build === 'urn') return impKnock(el);
  const gait = el.classList.contains('sl-can-flap') ? 'flap' : el.dataset.slGait || 'hop';
  const cls = 'sl-gait-' + gait;
  const ms = 3200, clock = clockForEl(el, Date.now());
  clock.busy = Date.now() + ms; clock.act = clock.busy + 1200;
  const act = el.querySelector('.sprite-act');
  if (act) act.style.animation = '';
  el.style.setProperty('--sl-gait-dur', gait === 'scuttle' ? '280ms' : '560ms');
  el.style.setProperty('--sl-travel-dur', ms + 'ms');
  el.classList.add('sl-travel', 'sl-sample', cls);
  face(el, 1, ms);
  const turn = afterMotion(() => {
    if (!visibleSprite(el)) return;
    blink(el);
    face(el, -1, ms / 2);
  }, ms / 2);
  const animation = el.animate([
    { translate: '0px 0px', offset: 0 },
    { translate: '20px 0px', offset: .46 },
    { translate: '20px 0px', offset: .54 },
    { translate: '0px 0px', offset: 1 }
  ], { duration: ms, easing: 'linear' });
  const done = () => { cancelQueuedMotion(turn); el.classList.remove('sl-travel', 'sl-sample', cls); resetFace(el); };
  trackMove(el, animation, done);
  return true;
}

// Make one specific pet visibly react to being cared for. `need` is
// 'food' | 'fuss' | 'clean' | 'rounds' | 'notice'. Safe to call before the
// shelf has re-rendered: it simply finds nothing and does nothing.
export function reactTo(id, need, delay) {
  if (!id || document.hidden || (reduced && reduced.matches)) return;
  const fire = () => {
    const els = spritesFor(id);
    if (!els.length) return;
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      if (!visibleSprite(el)) continue;
      const mood = moodOfEl(el);
      let r = REACTIONS[need];
      let key = need;
      if (need === 'fuss' && (mood === 'annoyed' || mood === 'furious')) { r = REACTIONS.fussbad; key = 'fussbad'; }
      if (need === 'notice') {
        if (mood === 'asleep') { if (chance(0.3)) { holdClass(el, 'sl-blink-deep', 240); zzz(el); } continue; }
        if (mood === 'annoyed' || mood === 'furious') r = REACTIONS.noticebad;
      }
      if (!r) return;
      playAnim(el, r.name, r.ms, r.ease, r.dir);
      if (r.squint) holdClass(el, 'sl-squint', r.ms);
      if (r.expr) holdExpr(el, r.expr, r.exprMs || r.ms);
      gazeFor(el, r.gaze);
      holdClass(el, 'sl-care-' + need, r.ms);
      if (need !== 'rounds' && need !== 'notice') {
        const moteHost = el.closest('.portrait-stage')?.querySelector('.portrait-fx') || el;
        moteHost.querySelectorAll('.care-motes').forEach(node => node.remove());
        const motes = document.createElement('span');
        motes.className = 'care-motes care-motes-' + (r.moteKind || need);
        motes.setAttribute('aria-hidden', 'true');
        const count = r.motes || 5;
        for (let j = 0; j < count; j++) {
          const mote = document.createElement('i');
          mote.style.setProperty('--mote-x', ((j - (count - 1) / 2) * (count > 6 ? 15 : 19)) + 'px');
          mote.style.setProperty('--mote-delay', (j * 45) + 'ms');
          mote.style.setProperty('--mote-rise', (-48 - (j % 3) * 14) + 'px');
          mote.style.setProperty('--mote-size', (.7 + (j % 3) * .25));
          motes.appendChild(mote);
        }
        moteHost.appendChild(motes);
        setTimeout(() => motes.remove(), 1450);
      }
      const c = clocks.get(id);
      if (c) { c.act = Date.now() + r.ms + rand(600, 1800); c.busy = Date.now() + r.ms; }
      // Something short about it. Individual care nearly always earns a word;
      // the rounds and a glance at the shelf only from one or two of them.
      const pool = need === 'notice' ? NOTICE_BUBBLES : CARE_BUBBLES[key];
      const odds = need === 'notice' ? 0.22 : need === 'rounds' ? 0.18 : 0.7;
      if (pool && chance(odds)) afterMotion(() => { if (visibleSprite(el)) solo(el, pickFresh(pool), need !== 'notice' && need !== 'rounds', key === 'fussbad' ? 'bubble-dark' : ''); }, Math.round(r.ms * 0.45));
    }
  };
  if (delay) afterMotion(fire, delay);
  else fire();
}

// A whole-shelf ripple, used by "Do the rounds" and by checking the shelf,
// staggered left to right so it reads as you going down the line rather than
// everyone twitching at once.
export function reactShelf(ids, need) {
  if (reduced && reduced.matches) return;
  (ids || []).forEach((id, i) => reactTo(id, need, i * 110));
}

// --- following your finger -------------------------------------------------
// A tap on the room makes the nearest residents glance at where it landed, the
// way a household does when something is dropped. One batch of rect reads per
// tap (reads first, writes after), nothing per frame, and never while a sheet
// is open or for a resident who is asleep, on stage or being driven by a game.
function onTouch(event) {
  if (document.hidden || reduced?.matches || event.isPrimary === false) return;
  if (document.querySelector('.veil.open') || !event.target.closest?.('#paneShelf,.tabbar')) return;
  lookAtPoint(event.clientX, event.clientY);
}
const clampUnit = n => Math.max(-1, Math.min(1, n));
export function lookAtPoint(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
  const reads = [];
  document.querySelectorAll('#cabinet .sprite.sl2[data-pet]').forEach(el => {
    if (el.classList.contains('sl-asleep') || el.classList.contains('sl-offscreen') || el.dataset.slControlled === '1' || el.dataset.slReserved === '1') return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.4;
    reads.push({ el, dx: x - cx, dy: y - cy, d: Math.hypot(x - cx, y - cy), w: r.width });
  });
  reads.sort((a, b) => a.d - b.d);
  let looked = 0;
  reads.slice(0, 5).forEach((r, i) => {
    if (r.d < r.w * 0.4) return;               // it is the one being touched: its own reaction looks at you
    if (i > 1 && !chance(0.65)) return;
    gaze(r.el, clampUnit(r.dx / (r.w * 1.3)), clampUnit(r.dy / (r.w * 1.3)), rand(1500, 2600));
    looked++;
  });
  return looked;
}

// --- reactions: one call for "something happened to this resident" -----------
const EMOTES = {
  happy:    { clip: 'sl2-hop',      ms: 760,  ease: 'cubic-bezier(.3,.75,.4,1)',  gaze: 'you',  hold: ['sl-waving'],     burst: 'hearts',
              lines: ['oh. well. that is alright, then.', 'i am not smiling. my face is.', 'noted. fondly.', 'do that again, but less obviously.'] },
  startled: { clip: 'sl2-startle',  ms: 900,  ease: 'cubic-bezier(.3,1.2,.5,1)',  gaze: 'you',  hold: [],                mark: '!',
              lines: ['that was not on the schedule.', 'who said that?', 'i am fine. everyone saw that. i am fine.', 'no. absolutely not. what.'] },
  proud:    { clip: 'sl2-celebrate', ms: 1000, ease: 'cubic-bezier(.2,.75,.25,1)', gaze: 'you', hold: ['sl-celebrating'], burst: 'sparkles',
              lines: ['i did that. put it in writing.', 'somebody fetch the plaque.', 'frame it. no, bigger.', 'naturally.'] },
  grossed:  { clip: 'sl2-recoil',   ms: 860,  ease: 'cubic-bezier(.3,0,.2,1)',    gaze: 'down', hold: ['sl-care-clean'], squint: true, dir: true, burst: 'puff',
              lines: ['i can taste the colour.', 'that is not food, it is evidence.', 'this will be in my testimony.', 'wash it. wash everything.'] },
  sad:      { clip: 'sl2-sigh',     ms: 1700, ease: 'cubic-bezier(.4,0,.5,1)',    gaze: 'down', hold: ['sl-nodding'],
              lines: ['it is fine. it is on record that it is fine.', 'i will be over here. composing.', 'of course.', 'just weather. indoors.'] },
  smug:     { clip: 'sl2-perk',     ms: 640,  ease: 'cubic-bezier(.2,1.4,.4,1)',  gaze: 'you',  hold: [],                squint: true,
              lines: ['told you.', 'i said that. on tuesday.', 'write that down. no, with a pen.'] }
};
export const EMOTE_KINDS = Object.keys(EMOTES);

// Make one resident react. Returns true if anyone on screen played it.
export function emote(id, kind, opts = {}) {
  const r = EMOTES[kind];
  if (!r || !id || document.hidden || (reduced && reduced.matches)) return false;
  let played = false;
  spritesFor(id).forEach(el => {
    if (!visibleSprite(el) || el.dataset.slControlled === '1' || el.closest('[data-sl-theatre="1"]')) return;
    if (moodOfEl(el) === 'asleep' && kind !== 'startled') return;
    if (!el.dataset.slPrep) prepSprite(el);
    const startled = kind === 'startled' && el.dataset.build === 'urn' &&
      !document.body.classList.contains('calm') && !el.classList.contains('sl-asleep') && !el.classList.contains('sl-travel');
    if (startled) impKnock(el);
    else playAnim(el, r.clip, r.ms, r.ease, r.dir);
    if (!startled) (r.hold || []).forEach(cls => holdClass(el, cls, r.ms));
    if (r.squint) holdClass(el, 'sl-squint', r.ms);
    if (kind === 'happy' || kind === 'proud') holdExpr(el, 'glee', 1400);
    else if (!startled && kind === 'startled') holdExpr(el, 'shock', 950);
    else if (kind === 'grossed') holdExpr(el, 'glare', 1100);
    gazeFor(el, r.gaze);
    const c = clocks.get(id);
    if (c && !startled) { c.act = Date.now() + r.ms + rand(700, 1800); c.busy = Date.now() + r.ms; }
    if (opts.burst !== false) {
      const rect = el.getBoundingClientRect();
      const at = { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.32 };
      if (r.burst) window.shelfFx?.burst?.(at, r.burst);
      if (r.mark) mark(el, r.mark);
    }
    const line = opts.bubble || (chance(0.55) ? pickFresh(r.lines) : null);
    if (line) afterMotion(() => { if (visibleSprite(el)) solo(el, line, true, kind === 'grossed' || kind === 'sad' ? 'bubble-dark' : ''); }, Math.round(r.ms * 0.4));
    played = true;
  });
  return played;
}

// A small mark that pops over a head ("!") and is gone.
function mark(el, text) {
  el.querySelectorAll('.react-mark').forEach(node => node.remove());
  const node = document.createElement('span');
  node.className = 'react-mark';
  node.setAttribute('aria-hidden', 'true');
  node.textContent = text;
  el.appendChild(node);
  setTimeout(() => node.remove(), 1100);
}

export function triggerTryOn(el) {
  if (!el || document.hidden || reduced?.matches) return false;
  if (!el.dataset.slPrep) prepSprite(el);
  playAnim(el, 'sl2-strut', 820, 'cubic-bezier(.25,1.25,.4,1)', true);
  holdClass(el, 'sl-waving', 820);
  gaze(el, 0, 0.25, 1100);
  return true;
}

export function emoteShelf(ids, kind) {
  if (reduced && reduced.matches) return;
  (ids || []).forEach((id, i) => afterMotion(() => emote(id, kind), i * 120));
}
