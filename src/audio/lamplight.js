// A wind-up waltz in D minor that adapts its colour to the room, hour, moon,
// season, and household unrest. Long silent measures leave room for the
// residents and narrator; open sheets gently duck the room behind them.
import { audioAllowed, isMuted, kit, onMuteChange } from './sound.js';

const WALTZ = [
  [50,69,74,77,76,74], [45,64,72,69], [46,65,70,74,72], [41,60,69],
  [43,62,67,70,74], [45,64,73,76,79], [50,69,77,76,74], [],
  [53,72,81,79,77], [48,67,76,74], [46,65,74,77,81], [45,64,73],
  [43,62,70,69,67], [45,64,69,73,76], [38,57,65,69,74], [], [], [], [], [],
];
const BASE_BEAT = 0.362;

export const ROOM_ACOUSTIC_FAMILIES = Object.freeze({
  parlour: Object.freeze({
    transpose: 0, overtoneOffset: 19, overtoneGain: 0.008, decayMul: 1.0,
    cutoff: 4200, tempoMul: 1.0, windCenter: 300, windGain: 0.34,
    rainCenter: 2900, rainGain: 0.044, gustHz: 0.078, gustDepth: 116, dripChance: 0
  }),
  crypt: Object.freeze({
    transpose: -5, overtoneOffset: 12, overtoneGain: 0.006, decayMul: 1.18,
    cutoff: 2200, tempoMul: 1.08, windCenter: 210, windGain: 0.38,
    rainCenter: 2100, rainGain: 0.036, gustHz: 0.056, gustDepth: 78, dripChance: 0.24
  }),
  nursery: Object.freeze({
    transpose: 5, overtoneOffset: 24, overtoneGain: 0.011, decayMul: 0.92,
    cutoff: 5400, tempoMul: 0.94, windCenter: 380, windGain: 0.26,
    rainCenter: 3300, rainGain: 0.032, gustHz: 0.068, gustDepth: 88, dripChance: 0
  }),
  greenhouse: Object.freeze({
    transpose: 2, overtoneOffset: 19, overtoneGain: 0.007, decayMul: 1.04,
    cutoff: 4600, tempoMul: 1.03, windCenter: 340, windGain: 0.32,
    rainCenter: 3150, rainGain: 0.064, gustHz: 0.095, gustDepth: 132, dripChance: 0.08
  }),
  midnight: Object.freeze({
    transpose: -2, overtoneOffset: 24, overtoneGain: 0.012, decayMul: 1.24,
    cutoff: 3200, tempoMul: 1.14, windCenter: 260, windGain: 0.36,
    rainCenter: 2700, rainGain: 0.04, gustHz: 0.062, gustDepth: 108, dripChance: 0
  })
});

export const ROOM_ACOUSTIC_MAP = Object.freeze({
  // parlour (7)
  parlor: 'parlour', 'midwinter-parlour': 'parlour', 'rose-cellar': 'parlour',
  'dinner-gong': 'parlour', 'tallow-dark': 'parlour', aubergine: 'parlour', 'bruise-violet': 'parlour',
  // crypt (8)
  mortuary: 'crypt', basement: 'crypt', 'candlelit-crypt': 'crypt', 'midwinter-vault': 'crypt',
  'catacomb-chic': 'crypt', 'embalmer-teal': 'crypt', 'reliquary-black': 'crypt', 'detention-hall': 'crypt',
  // nursery (4)
  nursery: 'nursery', 'dry-january': 'nursery', greasepaint: 'nursery', 'long-dusk': 'nursery',
  // greenhouse (6)
  'greenhouse-night': 'greenhouse', 'sea-fret': 'greenhouse', 'mud-season': 'greenhouse',
  'stubble-field': 'greenhouse', heatwave: 'greenhouse', 'pumpkin-hollow': 'greenhouse',
  // midnight (1)
  midnight: 'midnight'
});

const TIME_MODS = {
  day: { cutoffMul: 1.12, tempoMul: 0.96, windMul: 0.92, rainMul: 0.9 },
  dusk: { cutoffMul: 1.0, tempoMul: 1.0, windMul: 1.0, rainMul: 1.0 },
  night: { cutoffMul: 0.82, tempoMul: 1.05, windMul: 1.08, rainMul: 1.06 },
  witching: { cutoffMul: 0.72, tempoMul: 1.12, windMul: 1.15, rainMul: 1.1 }
};

export function roomAcousticProfile(roomId) {
  const family = ROOM_ACOUSTIC_MAP[roomId] || 'parlour';
  return { room: Object.hasOwn(ROOM_ACOUSTIC_MAP, roomId) ? roomId : 'aubergine', family, ...ROOM_ACOUSTIC_FAMILIES[family] };
}

export function resolveSoundscape(ctx = {}) {
  const room = String(ctx.room || 'aubergine');
  const timePhase = TIME_MODS[ctx.timePhase] ? ctx.timePhase : 'night';
  const moon = String(ctx.moon || '');
  const season = String(ctx.season || '');
  const unrest = Math.max(0, Number(ctx.unrest) || 0);

  const base = roomAcousticProfile(room);
  const tm = TIME_MODS[timePhase];
  const spectral = room === 'midnight' || timePhase === 'witching' || moon === 'full' || season === 'thin-season';
  const tension = Math.min(1, unrest / 4);

  return {
    room: base.room,
    family: base.family,
    timePhase,
    moon,
    season,
    spectral,
    tension,
    transpose: base.transpose,
    overtoneOffset: spectral ? 24 : base.overtoneOffset,
    overtoneGain: spectral ? Math.max(base.overtoneGain, 0.012) : base.overtoneGain,
    decayMul: base.decayMul * (spectral ? 1.12 : 1),
    cutoff: Math.max(1200, Math.min(7200, base.cutoff * tm.cutoffMul * (spectral ? 0.94 : 1))),
    tempoMul: Math.max(0.84, Math.min(1.32, base.tempoMul * tm.tempoMul * (spectral ? 1.04 : 1))),
    windCenter: base.windCenter,
    windGain: Math.min(0.46, base.windGain * tm.windMul),
    rainCenter: base.rainCenter,
    rainGain: Math.min(0.085, base.rainGain * tm.rainMul),
    gustHz: base.gustHz,
    gustDepth: base.gustDepth,
    dripChance: base.dripChance
  };
}

let roomCtx = { room: 'aubergine', timePhase: 'night', moon: '', season: '', unrest: 0 };
let syncRef = () => {};
let lastState = { active: [], ducked: false, silenced: false, profile: resolveSoundscape(roomCtx) };

export function setRoomAudioContext(partial) {
  let changed = false;
  if (partial && typeof partial === 'object') {
    if (typeof partial.room === 'string' && partial.room && partial.room !== roomCtx.room) { roomCtx.room = partial.room; changed = true; }
    if (typeof partial.timePhase === 'string' && partial.timePhase && partial.timePhase !== roomCtx.timePhase) { roomCtx.timePhase = partial.timePhase; changed = true; }
    if (typeof partial.moon === 'string' && partial.moon !== roomCtx.moon) { roomCtx.moon = partial.moon; changed = true; }
    if (typeof partial.season === 'string' && partial.season !== roomCtx.season) { roomCtx.season = partial.season; changed = true; }
    if (Number.isFinite(partial.unrest)) {
      const nextUnrest = Math.max(0, partial.unrest);
      if (nextUnrest !== roomCtx.unrest) { roomCtx.unrest = nextUnrest; changed = true; }
    }
  }
  if (changed) syncRef();
  return lastState.profile;
}

export function syncRoomAudio() { syncRef(); }
export function getRoomAudioState() { return { ...lastState, active: lastState.active.slice(), profile: { ...lastState.profile } }; }

function readDomContext() {
  const ds = typeof document !== 'undefined' ? document.body?.dataset : null;
  if (!ds) return roomCtx;
  return {
    room: ds.room || roomCtx.room,
    timePhase: ds.timePhase || roomCtx.timePhase,
    moon: ds.moon ?? roomCtx.moon,
    season: ds.season ?? roomCtx.season,
    unrest: roomCtx.unrest
  };
}

function music(context, bus, getProfile) {
  let measure = 0;
  let next = context.currentTime + 0.045;
  let timer = null;
  let drone = null, droneGain = null;

  const lp = context.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = getProfile().cutoff;
  lp.Q.value = 0.7;
  lp.connect(bus);

  // Subtle low-mid tension bed driven strictly by an oscillator (never a noise loop).
  if (typeof context.createOscillator === 'function') {
    try {
      drone = context.createOscillator();
      drone.type = 'sine';
      drone.frequency.value = 110;
      droneGain = context.createGain();
      droneGain.gain.value = 0;
      drone.connect(droneGain).connect(lp);
      drone.start();
    } catch { drone = null; droneGain = null; }
  }

  const initProfile = getProfile();
  let lastCutoff = initProfile.cutoff;
  let lastDrone = 0;

  function apply(profile) {
    const now = context.currentTime;
    if (profile.cutoff !== lastCutoff) {
      lastCutoff = profile.cutoff;
      lp.frequency.setTargetAtTime?.(profile.cutoff, now, 0.25);
    }
    if (droneGain) {
      const target = profile.tension > 0 ? Math.min(0.018, 0.018 * profile.tension) : 0;
      if (target !== lastDrone) {
        lastDrone = target;
        droneGain.gain.setTargetAtTime?.(target, now, 0.35);
      }
    }
  }

  function pluck(pitch, time, peak, decay) {
    const note = context.createOscillator();
    const amp = context.createGain();
    note.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(peak, time + 0.011);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    note.connect(amp).connect(lp);
    note.start(time);
    note.stop(time + decay);
  }

  function wind() {
    const p = getProfile();
    if (context.state === 'running') {
      // Skip missed beats on a stalled tab instead of building up a backlog.
      next = Math.max(next, context.currentTime + 0.02);
      if (next < context.currentTime + 0.25) {
        const beatSec = BASE_BEAT * p.tempoMul;
        const bar = WALTZ[measure];
        bar.forEach((pitch, beat) => {
          const at = next + beat * beatSec;
          const voiced = pitch + p.transpose;
          pluck(voiced, at, beat === 0 ? 0.061 : 0.038, (beat === 0 ? 2.75 : 1.52) * p.decayMul);
          pluck(voiced + p.overtoneOffset, at, p.overtoneGain, 0.37 * p.decayMul);
        });
        next += beatSec * 6;
        measure = (measure + 1) % WALTZ.length;
      }
    }
    timer = setTimeout(wind, context.state === 'running'
      ? Math.max(100, (next - context.currentTime - 0.18) * 1000) : 500);
  }

  apply(getProfile());
  wind();
  return {
    apply,
    stop() {
      clearTimeout(timer);
      if (drone) { try { drone.stop(context.currentTime + 0.16); } catch { /* already stopped */ } }
    }
  };
}

// A draught through two window panes: strictly TWO looping AudioBufferSourceNodes
// (low wind band + high rain/air band) so the room stays light and matches
// test/browser/lamplight.spec.mjs. Distant crypt water drips use a one-shot
// oscillator plink, never an extra noise loop.
function windAndRain(context, bus, getProfile) {
  const sources = [];
  const initP = getProfile();

  const windSrc = context.createBufferSource();
  windSrc.buffer = kit.graphFor(context).noise;
  windSrc.playbackRate.value = 0.53;
  windSrc.loop = true;
  const windFilter = context.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = initP.windCenter;
  windFilter.Q.value = 1.8;
  const gust = context.createOscillator(), swing = context.createGain();
  gust.frequency.value = initP.gustHz;
  swing.gain.value = initP.gustDepth;
  gust.connect(swing).connect(windFilter.frequency);
  gust.start();
  const windAmp = context.createGain();
  windAmp.gain.value = initP.windGain;
  windSrc.connect(windFilter).connect(windAmp).connect(bus);
  windSrc.start();
  sources.push(gust, windSrc);

  const rainSrc = context.createBufferSource();
  rainSrc.buffer = kit.graphFor(context).noise;
  rainSrc.playbackRate.value = 0.89;
  rainSrc.loop = true;
  const rainFilter = context.createBiquadFilter();
  rainFilter.type = 'bandpass';
  rainFilter.frequency.value = initP.rainCenter;
  rainFilter.Q.value = 1.8;
  const rainAmp = context.createGain();
  rainAmp.gain.value = initP.rainGain;
  rainSrc.connect(rainFilter).connect(rainAmp).connect(bus);
  rainSrc.start();
  sources.push(rainSrc);

  let dripTimer = null;
  let stopped = false;
  function scheduleDrip() {
    if (stopped) return;
    dripTimer = setTimeout(() => {
      if (stopped) return;
      const p = getProfile();
      if (p.dripChance > 0 && context.state === 'running' && Math.random() < p.dripChance) {
        try {
          const t = context.currentTime + 0.02;
          const o = context.createOscillator();
          const a = context.createGain();
          const f = 920 + Math.random() * 520;
          o.type = 'sine';
          o.frequency.setValueAtTime(f, t);
          o.frequency.exponentialRampToValueAtTime(f * 1.48, t + 0.09);
          a.gain.setValueAtTime(0.0001, t);
          a.gain.linearRampToValueAtTime(0.028, t + 0.005);
          a.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
          o.connect(a).connect(bus);
          o.start(t);
          o.stop(t + 0.16);
        } catch { /* ignore */ }
      }
      scheduleDrip();
    }, 2800 + Math.random() * 2400);
  }
  scheduleDrip();

  let lastWindCenter = initP.windCenter;
  let lastWindGain = initP.windGain;
  let lastRainCenter = initP.rainCenter;
  let lastRainGain = initP.rainGain;
  let lastGustHz = initP.gustHz;
  let lastGustDepth = initP.gustDepth;

  function apply(profile) {
    const now = context.currentTime;
    if (profile.windCenter !== lastWindCenter) { lastWindCenter = profile.windCenter; windFilter.frequency.setTargetAtTime?.(profile.windCenter, now, 0.3); }
    if (profile.windGain !== lastWindGain) { lastWindGain = profile.windGain; windAmp.gain.setTargetAtTime?.(profile.windGain, now, 0.3); }
    if (profile.rainCenter !== lastRainCenter) { lastRainCenter = profile.rainCenter; rainFilter.frequency.setTargetAtTime?.(profile.rainCenter, now, 0.3); }
    if (profile.rainGain !== lastRainGain) { lastRainGain = profile.rainGain; rainAmp.gain.setTargetAtTime?.(profile.rainGain, now, 0.3); }
    if (profile.gustHz !== lastGustHz) { lastGustHz = profile.gustHz; gust.frequency.setTargetAtTime?.(profile.gustHz, now, 0.3); }
    if (profile.gustDepth !== lastGustDepth) { lastGustDepth = profile.gustDepth; swing.gain.setTargetAtTime?.(profile.gustDepth, now, 0.3); }
  }

  return {
    apply,
    stop() {
      stopped = true;
      clearTimeout(dripTimer);
      sources.forEach(node => { try { node.stop(context.currentTime + 0.16); } catch { /* already stopped */ } });
    }
  };
}

export function initRoomAudio(preferences, getContext) {
  const players = { music, ambience: windAndRain };
  const active = new Map();
  const readContext = () => {
    const dom = readDomContext();
    const extra = typeof getContext === 'function' ? (getContext() || {}) : {};
    return { ...dom, ...extra };
  };
  const currentProfile = () => resolveSoundscape(readContext());

  function silence(key) {
    const playing = active.get(key);
    if (!playing) return;
    active.delete(key);
    const { context, bus, duckFilter, handle } = playing;
    try { bus.gain.setTargetAtTime(0, (context || bus.context).currentTime, 0.023); } catch { /* context closing */ }
    handle.stop();
    setTimeout(() => {
      try { duckFilter?.disconnect?.(); } catch {}
      try { bus?.disconnect?.(); } catch {}
    }, 180);
  }

  function sync() {
    const profile = currentProfile();
    const silenced = isMuted() || !audioAllowed() || !!document.querySelector?.('#arcadeVeil.open, #courtVeil.open');
    const ducked = !silenced && (
      !!document.body?.classList?.contains?.('dialog-open') ||
      !!document.querySelector?.('.veil.open:not(#arcadeVeil):not(#courtVeil)')
    );
    const targetGain = ducked ? 0.35 : 1;
    const targetCutoff = ducked ? 1400 : 16000;

    for (const [key, start] of Object.entries(players)) {
      if (silenced || !preferences[key]) { silence(key); continue; }
      const existing = active.get(key);
      if (existing) {
        const now = (existing.context || existing.bus.context).currentTime;
        try {
          if (existing.targetGain !== targetGain) {
            existing.targetGain = targetGain;
            existing.bus.gain.setTargetAtTime?.(targetGain, now, 0.14);
          }
          if (existing.targetCutoff !== targetCutoff) {
            existing.targetCutoff = targetCutoff;
            existing.duckFilter.frequency.setTargetAtTime?.(targetCutoff, now, 0.14);
          }
        } catch { /* ignore */ }
        existing.handle.apply(profile);
        continue;
      }
      try {
        const context = kit.getCtx();
        if (!context) return;
        const bus = context.createGain();
        bus.gain.value = 0;
        bus.gain.setTargetAtTime(targetGain, context.currentTime, 0.11);
        const duckFilter = context.createBiquadFilter();
        duckFilter.type = 'lowpass';
        duckFilter.frequency.value = targetCutoff;
        duckFilter.Q.value = 0.5;
        duckFilter.connect(bus);
        bus.connect(kit.graphFor(context).master);
        const handle = start(context, duckFilter, currentProfile);
        active.set(key, { context, bus, duckFilter, handle, targetGain, targetCutoff });
      } catch { /* Gameplay must still work when browser audio is unavailable. */ }
    }
    lastState = { active: [...active.keys()], ducked, silenced, profile };
  }

  syncRef = sync;
  onMuteChange(sync);
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', () => { [...active.keys()].forEach(silence); lastState = { ...lastState, active: [] }; });
    window.addEventListener('pageshow', sync);
    window.addEventListener('shelflife:pause', () => { [...active.keys()].forEach(silence); lastState = { ...lastState, active: [] }; });
    window.addEventListener('shelflife:resume', sync);
    window.addEventListener('shelflife:state-replaced', sync);
  }
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('click', sync, { once: true });
    document.addEventListener('keydown', sync, { once: true });
  }
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
    const observer = new MutationObserver(sync);
    if (document.body) {
      observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-room', 'data-time-phase', 'data-moon', 'data-season'] });
    }
    document.querySelectorAll?.('.veil')?.forEach(el =>
      observer.observe(el, { attributes: true, attributeFilter: ['class'] }));
  }
  sync();
  return sync;
}
