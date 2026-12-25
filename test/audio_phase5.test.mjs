import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TRAITS } from '../src/content/traits.js';
import { PROPS } from '../src/content/props.js';
import { ROOMS } from '../src/content/decor.js';
import { BODY_IDS } from '../src/art/creatures.js';
import { state, blankState, setState } from '../src/state.js';

const root = new URL('..', import.meta.url).pathname;
const read = file => readFileSync(root + file, 'utf8');

// Lightweight Web Audio mock that tracks oscillators, looping buffers, and setTargetAtTime calls.
function makeMockAudio() {
  const created = { oscs: [], loopingBuffers: [], targets: [], gains: [], contexts: [] };
  function param(initial = 0) {
    return {
      value: initial,
      setValueAtTime(v) { this.value = v; },
      linearRampToValueAtTime(v) { this.value = v; },
      exponentialRampToValueAtTime(v) { this.value = v; },
      setTargetAtTime(v) { this.value = v; created.targets.push(v); }
    };
  }
  class Node {
    connect(target) { return target; }
    disconnect() {}
  }
  class GainNode extends Node {
    constructor() { super(); this.gain = param(1); created.gains.push(this); }
  }
  class FilterNode extends Node {
    constructor() { super(); this.type = 'lowpass'; this.frequency = param(1000); this.Q = param(1); }
  }
  class OscNode extends Node {
    constructor() { super(); this.type = 'sine'; this.frequency = param(440); this.detune = param(0); created.oscs.push(this); }
    start() {}
    stop() {}
  }
  class BufferSourceNode extends Node {
    constructor() { super(); this.buffer = null; this.loop = false; this.playbackRate = param(1); }
    start() { if (this.loop) created.loopingBuffers.push(this); }
    stop() { this.stopped = true; }
  }
  class ConvolverNode extends Node { constructor() { super(); this.buffer = null; } }
  class DelayNode extends Node { constructor() { super(); this.delayTime = param(0); } }
  class ShaperNode extends Node { constructor() { super(); this.curve = null; this.oversample = 'none'; } }
  class CompNode extends Node {
    constructor() { super(); this.threshold = param(-12); this.knee = param(12); this.ratio = param(4); this.attack = param(0.01); this.release = param(0.2); }
  }
  class MockAudioContext {
    constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = new Node(); created.contexts.push(this); }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    createGain() { return new GainNode(); }
    createBiquadFilter() { return new FilterNode(); }
    createOscillator() { return new OscNode(); }
    createBufferSource() { return new BufferSourceNode(); }
    createConvolver() { return new ConvolverNode(); }
    createDelay() { return new DelayNode(); }
    createWaveShaper() { return new ShaperNode(); }
    createDynamicsCompressor() { return new CompNode(); }
    createBuffer(ch, len) { return { numberOfChannels: ch, length: len, getChannelData: () => new Float32Array(len) }; }
  }
  return { MockAudioContext, created };
}

function withAudioEnv(t) {
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: globalThis.navigator,
    MutationObserver: globalThis.MutationObserver,
    state: state
  };
  const { MockAudioContext, created } = makeMockAudio();
  const win = new EventTarget();
  win.AudioContext = MockAudioContext;
  const openSelectors = new Set();
  const classes = new Set();
  const doc = new EventTarget();
  doc.hidden = false;
  doc.body = {
    dataset: { room: 'aubergine', timePhase: 'night', moon: 'waxing', season: '' },
    classList: {
      contains: c => classes.has(c),
      add: c => classes.add(c),
      remove: c => classes.delete(c),
      toggle: (c, on) => on ? classes.add(c) : classes.delete(c)
    }
  };
  doc.querySelector = sel => openSelectors.has(sel) ? {} : null;
  doc.querySelectorAll = () => [];
  const observers = [];
  class Observer {
    constructor(cb) { this.cb = cb; observers.push(this); }
    observe() {}
    disconnect() {}
  }
  globalThis.window = win;
  globalThis.document = doc;
  Object.defineProperty(globalThis, 'navigator', { value: { userActivation: { hasBeenActive: true } }, configurable: true });
  globalThis.MutationObserver = Observer;
  setState(blankState());
  t.after(() => {
    setState(prev.state);
    globalThis.window = prev.window;
    globalThis.document = prev.document;
    globalThis.MutationObserver = prev.MutationObserver;
    if (prev.navigator === undefined) delete globalThis.navigator;
    else Object.defineProperty(globalThis, 'navigator', { value: prev.navigator, configurable: true });
  });
  return { win, doc, classes, openSelectors, observers, created };
}

test('all 65 traits map 1:1 to voice modifiers and vary voiceProfile meaningfully', async () => {
  const { TRAIT_VOICE_MAP, TRAIT_VOICE_FAMILIES, voiceProfile } = await import('../src/audio/sound.js?traits-test');
  const traitIds = TRAITS.map(t => t.id).sort();
  const mappedIds = Object.keys(TRAIT_VOICE_MAP).sort();
  assert.equal(traitIds.length, 65);
  assert.deepEqual(mappedIds, traitIds, 'every trait must have a voice family with no stale keys');
  for (const [tid, fam] of Object.entries(TRAIT_VOICE_MAP)) {
    assert.ok(Object.hasOwn(TRAIT_VOICE_FAMILIES, fam), `${tid} references unknown family ${fam}`);
  }

  const base = { id: 'p-same', art: { creature: { body: 'pear', parts: {} } }, grudges: 0, grudgeStage: 0 };
  const grand = voiceProfile({ ...base, traits: ['theatrical'] }, 'tap');
  const whisper = voiceProfile({ ...base, traits: ['haunted'] }, 'tap');
  const jitter = voiceProfile({ ...base, traits: ['sugar'] }, 'tap');
  const prick = voiceProfile({ ...base, traits: ['feral'] }, 'tap');
  assert.equal(grand.traitFamily, 'grand');
  assert.equal(whisper.traitFamily, 'whispery');
  assert.ok(grand.f0 > whisper.f0);
  assert.ok(grand.sweepMul > whisper.sweepMul);
  assert.ok(whisper.breath > 0);
  assert.ok(jitter.cadenceMul < grand.cadenceMul);
  assert.equal(prick.rough, true);

  // Mood modulation
  const happy = voiceProfile({ ...base, traits: ['clean'] }, 'happy');
  const asleep = voiceProfile({ ...base, traits: ['clean'] }, 'asleep');
  const furious = voiceProfile({ ...base, traits: ['clean'] }, 'furious');
  assert.ok(happy.f0 > asleep.f0);
  assert.ok(happy.f0 > furious.f0);
  assert.equal(furious.rough, true);

  // Grudge stage 0-3 modulation
  const g0 = voiceProfile({ ...base, traits: ['clean'], grudges: 0, grudgeStage: 0 }, 'purr');
  const g1 = voiceProfile({ ...base, traits: ['clean'], grudges: 5, grudgeStage: 1 }, 'purr');
  const g2 = voiceProfile({ ...base, traits: ['clean'], grudges: 12, grudgeStage: 2 }, 'purr');
  const g3 = voiceProfile({ ...base, traits: ['clean'], grudges: 20, grudgeStage: 3 }, 'purr');
  assert.ok(g0.f0 > g1.f0 && g1.f0 > g2.f0 && g2.f0 > g3.f0, 'pitch drops monotonically across grudge stages');
  assert.equal(g2.rough, true);
  assert.equal(g3.rough, true);
  assert.equal(g3.count, 2, 'stage 3 clips purr into 2 curt grumbles');
  assert.equal(g3.wave, 'sawtooth');
});

test('all 16 BODY_IDS and hand-drawn creatures have distinct material foley without throwing', async t => {
  const env = withAudioEnv(t);
  const { voiceProfile, playCreatureVoice } = await import('../src/audio/sound.js?bodies-' + Date.now());
  assert.equal(BODY_IDS.length, 16);
  for (const body of BODY_IDS) {
    env.created.contexts.forEach(ctx => { ctx.currentTime += 1; });
    const pet = { id: 'body-' + body, traits: ['clean'], art: { creature: { body, parts: {} } } };
    const vp = voiceProfile(pet, 'tap');
    assert.ok(vp.material, `body ${body} must resolve a material foley`);
    const played = playCreatureVoice(pet, 'tap', { cooldownMs: 0 });
    assert.ok(played, `playCreatureVoice should succeed for body ${body}`);
    assert.equal(played.material, vp.material);
  }
  for (const [label, art] of [
    ['raster', { body: 'data:image/png;base64,AAAA', stamps: [] }],
    ['drawn-flag', { drawn: true }],
    ['drawn-kind', { kind: 'drawn' }],
    ['drawn-strokes', { strokes: [{ x: 1, y: 2 }] }]
  ]) {
    env.created.contexts.forEach(ctx => { ctx.currentTime += 1; });
    const pet = { id: 'hand-' + label, traits: ['haunted'], art };
    assert.equal(voiceProfile(pet, 'tap').material, 'graphite', `${label} must detect graphite material`);
    assert.equal(playCreatureVoice(pet, 'tap', { cooldownMs: 0 }).material, 'graphite');
  }
});

test('all 28 props, 8 furniture pieces, tactile foley, court cues, and arcadeLoss work and respect mute', async t => {
  const env = withAudioEnv(t);
  let fakeNow = Date.now();
  const realNow = Date.now;
  Date.now = () => fakeNow;
  t.after(() => { Date.now = realNow; });
  const tick = () => { fakeNow += 250; env.created.contexts.forEach(ctx => { ctx.currentTime += 1; }); };
  const sound = await import('../src/audio/sound.js?props-' + Date.now());
  assert.deepEqual([...sound.PROP_FOLEY_KEYS].sort(), Object.keys(PROPS).sort(), 'PROP_FOLEY_KEYS must match PROPS 1:1');

  for (const key of Object.keys(PROPS)) {
    tick();
    const r = sound.playPropFoley(key, { cooldownMs: 0 });
    assert.ok(r && r.nodeCount > 0, `playPropFoley(${key}) should schedule nodes`);
  }
  tick();
  assert.ok(sound.playPropFoley('nonexistent-prop', { cooldownMs: 0 }), 'unknown prop falls back cleanly');

  for (const key of ['harp', 'scope', 'stove', 'basin', 'cabinet', 'alembic', 'jarcase', 'bier', 'unknown']) {
    tick();
    assert.ok(sound.playRoomFurniture(key), `playRoomFurniture(${key}) should succeed`);
  }
  tick(); assert.ok(sound.playShelfThud({ swapped: false }));
  tick(); assert.ok(sound.playDrawerLatch(true));
  tick(); assert.ok(sound.playStoneTap(2, 'path'));
  tick(); assert.ok(sound.playCourtGavel());
  tick(); assert.ok(sound.playCourtBlip('judge'));
  tick(); assert.ok(sound.playCourtBlip('woodlouse'));
  for (const cue of ['witness', 'ad', 'vote-agree', 'vote-disagree', 'vote-absent', 'static', 'outburst', 'dark', 'verdict', 'gallery-gavel', 'gallery-gasp']) {
    tick();
    assert.ok(sound.playCourtCue(cue), `playCourtCue(${cue}) should succeed`);
  }
  tick();
  const loss = sound.playArcadeLoss();
  assert.ok(loss && loss.name === 'arcadeLoss' && loss.nodeCount > 0);

  // Respect mute everywhere
  state.settings.muted = true;
  assert.equal(sound.playPropFoley('bell', { cooldownMs: 0 }), null);
  assert.equal(sound.playArcadeLoss(), null);
  assert.equal(sound.playRoomFurniture('harp'), null);
  assert.equal(sound.playCourtGavel(), null);
  assert.equal(sound.playDrawerLatch(false), null);
});

test('all 26 ROOMS map to acoustic profiles and soundscape adapts to context', async () => {
  const { ROOM_ACOUSTIC_MAP, ROOM_ACOUSTIC_FAMILIES, resolveSoundscape } = await import('../src/audio/lamplight.js?map-test');
  const roomIds = Object.keys(ROOMS).sort();
  const mappedIds = Object.keys(ROOM_ACOUSTIC_MAP).sort();
  assert.equal(roomIds.length, 26);
  assert.deepEqual(mappedIds, roomIds, 'every ROOM must have an acoustic family mapping');
  for (const [rid, fam] of Object.entries(ROOM_ACOUSTIC_MAP)) {
    assert.ok(Object.hasOwn(ROOM_ACOUSTIC_FAMILIES, fam), `${rid} references unknown family ${fam}`);
  }
  const parlourDay = resolveSoundscape({ room: 'parlor', timePhase: 'day', moon: 'waxing', season: '', unrest: 0 });
  const cryptNight = resolveSoundscape({ room: 'mortuary', timePhase: 'night', moon: 'waxing', season: '', unrest: 0 });
  const fullMoon = resolveSoundscape({ room: 'parlor', timePhase: 'night', moon: 'full', season: '', unrest: 0 });
  const thinSeason = resolveSoundscape({ room: 'nursery', timePhase: 'dusk', moon: 'new', season: 'thin-season', unrest: 0 });
  const tense = resolveSoundscape({ room: 'aubergine', timePhase: 'night', moon: 'waxing', season: '', unrest: 4 });
  assert.ok(parlourDay.cutoff > cryptNight.cutoff);
  assert.ok(cryptNight.dripChance > 0);
  assert.equal(fullMoon.spectral, true);
  assert.equal(thinSeason.spectral, true);
  assert.ok(tense.tension > 0);
  assert.equal(parlourDay.tension, 0);
});

test('lamplight keeps strictly 2 looping ambience buffers, ducks on dialogs, silences on Court/Arcade, and dedupes unchanged targets', async t => {
  const env = withAudioEnv(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { initRoomAudio, getRoomAudioState, setRoomAudioContext } = await import('../src/audio/lamplight.js?duck-' + Date.now());
  const sync = initRoomAudio({ music: true, ambience: true });
  assert.equal(env.created.loopingBuffers.length, 2, 'windAndRain uses exactly 2 looping buffers and music uses 0');
  assert.equal(getRoomAudioState().ducked, false);
  assert.equal(getRoomAudioState().silenced, false);

  // Repeated identical sync() and setRoomAudioContext() schedule zero new AudioParam targets.
  const afterInit = env.created.targets.length;
  assert.ok(afterInit >= 2);
  sync();
  sync();
  setRoomAudioContext({ room: 'aubergine', timePhase: 'night', moon: 'waxing', season: '', unrest: 0 });
  setRoomAudioContext({ room: 'aubergine', timePhase: 'night', moon: 'waxing', season: '', unrest: 0 });
  assert.equal(env.created.targets.length, afterInit, 'unchanged sync/context must not schedule extra setTargetAtTime calls');

  // Changing room DOES schedule new target transitions, then repeating it schedules none.
  env.doc.body.dataset.room = 'mortuary';
  setRoomAudioContext({ room: 'mortuary' });
  assert.ok(env.created.targets.length > afterInit, 'changing room should schedule new transitions');
  const afterMortuary = env.created.targets.length;
  setRoomAudioContext({ room: 'mortuary' });
  sync();
  assert.equal(env.created.targets.length, afterMortuary, 'repeating the new room must schedule zero extra targets');

  // Changing unrest schedules tension drone transition once, then dedupes.
  setRoomAudioContext({ unrest: 2 });
  assert.ok(env.created.targets.length > afterMortuary, 'changing unrest should schedule drone transition');
  const afterUnrest = env.created.targets.length;
  setRoomAudioContext({ unrest: 2 });
  assert.equal(env.created.targets.length, afterUnrest, 'repeating unrest must schedule zero extra targets');

  // Open a normal modal sheet (e.g. Wardrobe / #moreTray): duck to 0.35, keep 2 loops running.
  env.classes.add('dialog-open');
  sync();
  assert.equal(getRoomAudioState().ducked, true);
  assert.equal(getRoomAudioState().silenced, false);
  assert.ok(env.created.targets.includes(0.35), 'bus gain ducks smoothly to 0.35');
  assert.equal(getRoomAudioState().active.length, 2);
  const afterDuck = env.created.targets.length;
  sync();
  assert.equal(env.created.targets.length, afterDuck, 'repeating ducked sync schedules zero extra targets');

  // Close dialog: restore to 1.0.
  env.classes.delete('dialog-open');
  sync();
  assert.equal(getRoomAudioState().ducked, false);
  assert.ok(env.created.targets.includes(1), 'bus gain restores smoothly to 1.0');

  // Open Shelf Court: silence both channels.
  env.openSelectors.add('#arcadeVeil.open, #courtVeil.open');
  sync();
  assert.equal(getRoomAudioState().silenced, true);
  assert.equal(getRoomAudioState().active.length, 0);
});

test('static regression locks for Phase 4 carry-overs and Phase 5 audio boundaries', () => {
  const arcade = read('src/ui/arcade.js');
  assert.doesNotMatch(arcade, /\bplayFeed\s*\(/, '0-skull loss must not call playFeed()');
  assert.match(arcade, /\bplayArcadeLoss\s*\(/, '0-skull loss must call playArcadeLoss()');

  const court = read('src/ui/court.js');
  assert.doesNotMatch(court, /type:\s*'square'/, 'court.js must not use harsh raw square blips');

  const household = read('src/art/household-scene.js');
  assert.doesNotMatch(household, /M22 18q6-4 14-4/, 'floating universal highlight arc must be removed');

  const courtCss = read('css/court.css');
  const moteRule = courtCss.match(/body:is\([^)]+\)\s*\.sc-set::after/);
  assert.ok(moteRule, 'sc-set::after pause rule should exist');
  assert.doesNotMatch(moteRule[0], /\.dialog-open/, 'sc-set::after must not be unconditionally paused by body.dialog-open');
  assert.match(courtCss, /body\.dialog-open:not\(\[data-active-dialog="courtVeil"\]\)\s*\.sc-set::after/,
    'sc-set::after should pause only when another dialog is active over Court');

  const theatreArt = read('src/art/shelf-theatre.js');
  assert.doesNotMatch(theatreArt, /from\s+['"][^'"]*(state|engine|audio)/, 'src/art/shelf-theatre.js must stay pure');

  const lampArt = read('src/art/lamplight.js');
  assert.doesNotMatch(lampArt, /from\s+['"][^'"]*(state|engine)/, 'src/art/lamplight.js must not import state or engine');
});
