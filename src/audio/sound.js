import { recordError } from '../errors.js';
import { state, save, onNote } from '../state.js';

/* ---------------------------------------------------------------------------
   Shelf Life — procedural sound
   ---------------------------------------------------------------------------
   Every sound here is synthesised at play time: no audio files, no libraries.
   Each one is built from small layers (oscillator stacks, filtered noise,
   saturation) glued together by a shared master chain with a procedurally
   generated room reverb and a short delay, so the whole set sounds like it
   happens in the same room instead of like eight unrelated beeps.

   Shape of the module:
     getCtx()      lazy AudioContext, created/resumed inside a click handler
     graphFor(c)   per-context master chain (master -> compressor -> out,
                   plus a reverb bus and a delay bus), built once and cached
     SFX[name]     the actual sound design; pure scheduling against (ctx, graph,
                   startTime) so the same code can render into an
                   OfflineAudioContext for testing
     playX()       the exported triggers: mute check, context, dispatch
--------------------------------------------------------------------------- */

const MASTER_GAIN = 0.82;

let ctx = null;
let pageEpoch = 0;
const graphs = new WeakMap();

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('pagehide', () => { pageEpoch++; });
  // Release Android audio focus immediately when the native app is backgrounded or locked.
  window.addEventListener('shelflife:pause', () => {
    if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
  });
}

// Browsers refuse to start audio before the player has touched the page, and
// a context created early sits suspended with every scheduled sound piling up
// at t=0 until the first tap releases them all at once. So: no context, and
// no scheduling, until a real gesture has happened; nothing while the tab is
// hidden either, because a paper tick from a background tab is just noise.
let activated = false;
if (typeof document !== 'undefined') {
  const arm = () => { activated = true; };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, arm, { once: true, passive: true, capture: true }));
}
export function audioAllowed() {
  if (typeof document === 'undefined') return false;
  if (document.hidden) return false;
  if (typeof navigator !== 'undefined' && navigator.userActivation) return navigator.userActivation.hasBeenActive;
  return activated;
}

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  // Autoplay policy: the context starts suspended until a gesture resumes it.
  // Every trigger in this game is a click, so resuming here is enough.
  if (ctx.state === 'suspended') {
    // Firefox may leave resume pending until audio is permitted and reject it
    // during navigation. Handle that lifecycle cancellation without hiding
    // failures that occur while the page is still active.
    const epoch = pageEpoch;
    ctx.resume().catch(error => {
      if (epoch !== pageEpoch && error?.name === 'InvalidStateError') return;
      recordError({ message: 'Audio could not resume.', filename: 'src/audio/sound.js' }); console.error('Audio could not resume.', error);
    });
  }
  return ctx;
}

// ---------- node helpers (all node creation goes through these so the debug
// ---------- trace below can count what each sound actually built) ----------

let trace = null;
function T(kind) { if (trace) trace.nodes.push(kind); }

function gain(c, v) { const n = c.createGain(); n.gain.value = v; T('gain'); return n; }

function osc(c, type, freq, t0) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  T('osc:' + type);
  return o;
}

function filter(c, type, freq, t0, q) {
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t0);
  if (q != null) f.Q.value = q;
  T('filter:' + type);
  return f;
}

function noise(c, G, t0, dur, rate) {
  const s = c.createBufferSource();
  s.buffer = G.noise;
  s.loop = true;
  s.playbackRate.value = rate || 1;
  // Start somewhere random in the buffer so repeated bursts aren't identical.
  s.start(t0, Math.random() * (NOISE_SECONDS - 0.4));
  s.stop(t0 + dur);
  T('noise');
  return s;
}

const SHAPER_CURVES = new Map();
function shaperCurve(amount) {
  if (SHAPER_CURVES.has(amount)) return SHAPER_CURVES.get(amount);
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x)); // soft saturation
  }
  SHAPER_CURVES.set(amount, curve);
  return curve;
}

function shaper(c, amount) {
  const w = c.createWaveShaper();
  w.curve = shaperCurve(amount);
  w.oversample = '2x';
  T('shaper');
  return w;
}

// Attack (linear, so transients stay punchy) then exponential decay/release.
// Exponential ramps can never reach 0, hence the 0.0001 floors.
function env(param, t0, o) {
  const peak = Math.max(o.peak, 0.0002);
  const a = o.a == null ? 0.004 : o.a;
  const d = o.d == null ? 0.08 : o.d;
  const sus = o.sus == null ? 0 : o.sus;
  const hold = o.hold || 0;
  const r = o.r || 0;
  const level = Math.max(peak * sus, 0.0001);
  param.setValueAtTime(0.0001, t0);
  param.linearRampToValueAtTime(peak, t0 + a);
  param.exponentialRampToValueAtTime(level, t0 + a + d);
  if (hold > 0) param.setValueAtTime(level, t0 + a + d + hold);
  if (r > 0) param.exponentialRampToValueAtTime(0.0001, t0 + a + d + hold + r);
  return t0 + a + d + hold + r;
}

function sweep(param, t0, from, to, dur) {
  param.setValueAtTime(Math.max(from, 1), t0);
  param.exponentialRampToValueAtTime(Math.max(to, 1), t0 + dur);
}

// dry / reverb-send / delay-send in one call.
function route(c, G, node, dry, verb, dly) {
  if (dry > 0) { const g = gain(c, dry); node.connect(g); g.connect(G.master); }
  if (verb > 0) { const g = gain(c, verb); node.connect(g); g.connect(G.verb); }
  if (dly > 0) { const g = gain(c, dly); node.connect(g); g.connect(G.delay); }
}

function chain(nodes) {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
  return nodes[nodes.length - 1];
}

const rnd = (a, b) => a + Math.random() * (b - a);
const cents = (f, c) => f * Math.pow(2, c / 1200);
const vary = (f, c) => cents(f, rnd(-c, c)); // slight per-play detune: nothing robotic

// ---------- the shared graph ----------

const NOISE_SECONDS = 2;

function makeNoiseBuffer(c) {
  const len = Math.floor(c.sampleRate * NOISE_SECONDS);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

// A small, dark, slightly boxy room — a shelf in a flat, not a cathedral.
function makeImpulse(c, seconds, decay) {
  const len = Math.max(1, Math.floor(c.sampleRate * seconds));
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      lp += 0.4 * (Math.random() * 2 - 1 - lp); // one-pole lowpass darkens the tail
      d[i] = lp * Math.pow(1 - i / len, decay);
    }
    // Discrete early reflections so it reads as walls rather than as a wash.
    [0.009, 0.017, 0.028, 0.043].forEach((t, k) => {
      const i = Math.floor(t * c.sampleRate) + (ch ? 11 : 0);
      if (i < len) d[i] += (0.46 - k * 0.09) * (ch ? -1 : 1);
    });
  }
  return buf;
}

function graphFor(c) {
  let G = graphs.get(c);
  if (G) return G;

  const master = c.createGain();
  master.gain.value = MASTER_GAIN;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -15;
  comp.knee.value = 14;
  comp.ratio.value = 5;
  comp.attack.value = 0.004;
  comp.release.value = 0.18;
  master.connect(comp);
  comp.connect(c.destination);

  const verb = c.createConvolver();
  verb.buffer = makeImpulse(c, 1.0, 2.9);
  const verbTone = c.createBiquadFilter();
  verbTone.type = 'highpass';
  verbTone.frequency.value = 360; // keep the low end out of the tail
  const verbReturn = c.createGain();
  verbReturn.gain.value = 0.85;
  verb.connect(verbTone);
  verbTone.connect(verbReturn);
  verbReturn.connect(master);

  const delay = c.createDelay(0.6);
  delay.delayTime.value = 0.113;
  const dTone = c.createBiquadFilter();
  dTone.type = 'lowpass';
  dTone.frequency.value = 2200;
  const fb = c.createGain();
  fb.gain.value = 0.27;
  const delayReturn = c.createGain();
  delayReturn.gain.value = 0.5;
  delay.connect(dTone);
  dTone.connect(fb);
  fb.connect(delay);
  dTone.connect(delayReturn);
  delayReturn.connect(master);

  G = { master, verb, delay, comp, noise: makeNoiseBuffer(c) };
  graphs.set(c, G);
  return G;
}

/* ---------------------------------------------------------------------------
   The sounds. Each returns its total length in seconds.
--------------------------------------------------------------------------- */

const SFX = {
  // A wet chomp: teeth (bright noise crunch), flesh (resonant squelch),
  // jaw (falling sine thud), then a small gulp on the way down.
  feed(c, G, t0) {
    const k = rnd(0.94, 1.07);

    const crunch = noise(c, G, t0, 0.12, rnd(0.9, 1.15));
    const cf = filter(c, 'bandpass', 2600 * k, t0, 1.1);
    sweep(cf.frequency, t0, 2600 * k, 520 * k, 0.085);
    const cg = gain(c, 1);
    env(cg.gain, t0, { peak: 0.34, a: 0.002, d: 0.09 });
    route(c, G, chain([crunch, cf, shaper(c, 5), cg]), 0.9, 0.06, 0);

    const wet = noise(c, G, t0 + 0.006, 0.2, 0.55);
    const wf = filter(c, 'lowpass', 1500 * k, t0, 9);
    sweep(wf.frequency, t0 + 0.006, 1500 * k, 240 * k, 0.17);
    const wg = gain(c, 1);
    env(wg.gain, t0 + 0.006, { peak: 0.19, a: 0.018, d: 0.16 });
    route(c, G, chain([wet, wf, wg]), 0.85, 0.14, 0);

    const jaw = osc(c, 'sine', 138 * k, t0);
    sweep(jaw.frequency, t0, 138 * k, 52, 0.14);
    const jg = gain(c, 1);
    env(jg.gain, t0, { peak: 0.36, a: 0.005, d: 0.13 });
    route(c, G, chain([jaw, jg]), 1, 0.04, 0);
    jaw.start(t0); jaw.stop(t0 + 0.2);

    const tg = t0 + 0.135;
    const gulp = osc(c, 'triangle', 320 * k, tg);
    sweep(gulp.frequency, tg, 320 * k, 104 * k, 0.09);
    const gf = filter(c, 'lowpass', 950, tg, 4);
    const gg = gain(c, 1);
    env(gg.gain, tg, { peak: 0.13, a: 0.006, d: 0.1 });
    route(c, G, chain([gulp, gf, gg]), 0.9, 0.1, 0);
    gulp.start(tg); gulp.stop(tg + 0.16);

    return 0.45;
  },

  // Warm, but something is listening: a rising major-ish pair with a slow purr
  // tremolo, and a semitone-rub drone that swells in underneath at the end.
  fuss(c, G, t0) {
    const k = rnd(0.985, 1.015);
    const root = 196 * k;   // G3
    const fifth = 293.66 * k; // D4

    const trem = gain(c, 1);
    const lfo = osc(c, 'sine', rnd(6.8, 8.2), t0);
    const lfoAmt = gain(c, 0.2);
    lfo.connect(lfoAmt); lfoAmt.connect(trem.gain);
    lfo.start(t0); lfo.stop(t0 + 0.9);

    const tone = filter(c, 'lowpass', 1700, t0, 0.8);
    sweep(tone.frequency, t0, 1700, 2900, 0.3);
    const body = gain(c, 1);
    env(body.gain, t0, { peak: 0.16, a: 0.07, d: 0.14, sus: 0.55, hold: 0.1, r: 0.28 });

    [[root, -7], [root, 6], [fifth, -5], [fifth, 8]].forEach(([f, det], i) => {
      const o = osc(c, 'triangle', cents(f, det), t0);
      // the whole pair lifts a tone: reassurance that never quite settles
      o.frequency.exponentialRampToValueAtTime(cents(f * 1.122, det), t0 + 0.34);
      const g = gain(c, i < 2 ? 0.55 : 0.32);
      o.connect(g); g.connect(tone);
      o.start(t0); o.stop(t0 + 0.75);
    });
    tone.connect(trem); trem.connect(body);
    route(c, G, body, 0.95, 0.2, 0);

    // The wrong note, quiet and late: a semitone above the root, two octaves down.
    const td = t0 + 0.18;
    const drone = osc(c, 'sine', 103.8, td);
    const dg = gain(c, 1);
    env(dg.gain, td, { peak: 0.065, a: 0.22, d: 0.3, sus: 0.2, r: 0.12 });
    route(c, G, chain([drone, dg]), 0.8, 0.35, 0);
    drone.start(td); drone.stop(td + 0.9);

    return 0.95;
  },

  // Sparkle: four pentatonic glints with delay shimmer over a rising noise swish.
  clean(c, G, t0) {
    const scale = [1567.98, 2093, 2349.32, 3135.96, 4186.01];
    const start = Math.floor(rnd(0, 2));
    for (let i = 0; i < 4; i++) {
      const t = t0 + i * rnd(0.05, 0.075);
      const f = vary(scale[Math.min(start + i, scale.length - 1)], 22);
      const o = osc(c, 'sine', f, t);
      const g = gain(c, 1);
      env(g.gain, t, { peak: 0.17 - i * 0.014, a: 0.003, d: 0.13 });
      route(c, G, chain([o, g]), 0.7, 0.26, 0.2);
      o.start(t); o.stop(t + 0.2);

      const o2 = osc(c, 'triangle', f * 2, t);
      const g2 = gain(c, 1);
      env(g2.gain, t, { peak: 0.035, a: 0.003, d: 0.09 });
      route(c, G, chain([o2, g2]), 0.6, 0.2, 0);
      o2.start(t); o2.stop(t + 0.14);
    }

    const swish = noise(c, G, t0, 0.3, 1);
    const sf = filter(c, 'bandpass', 1800, t0, 1.6);
    sweep(sf.frequency, t0, 1800, 7200, 0.26);
    const sg = gain(c, 1);
    env(sg.gain, t0, { peak: 0.09, a: 0.06, d: 0.22 });
    route(c, G, chain([swish, sf, sg]), 0.5, 0.22, 0);

    return 0.62;
  },

  // A note landing on the shelf: paper slip plus a small dry tick. Fires often,
  // so it stays quiet and short, and moves in pitch when several land at once.
  note(c, G, t0, step) {
    const s = step || 0;
    const paper = noise(c, G, t0, 0.08, rnd(0.9, 1.2));
    const pf = filter(c, 'highpass', 1700, t0, 0.7);
    const pg = gain(c, 1);
    env(pg.gain, t0, { peak: 0.14, a: 0.002, d: 0.055 });
    route(c, G, chain([paper, pf, pg]), 0.8, 0.08, 0);

    const f = vary(720 * Math.pow(1.09, s), 60);
    const tick = osc(c, 'triangle', f, t0);
    sweep(tick.frequency, t0, f, f * 0.86, 0.06);
    const tf = filter(c, 'bandpass', f * 1.6, t0, 2.2);
    const tg = gain(c, 1);
    env(tg.gain, t0, { peak: 0.16, a: 0.002, d: 0.075 });
    route(c, G, chain([tick, tf, tg]), 0.85, 0.12, 0);
    tick.start(t0); tick.stop(t0 + 0.12);

    return 0.14;
  },

  // A feud: a minor second in the bass, saturated and swept shut, with a
  // shivering high cluster and a sub that drops out from under it.
  feud(c, G, t0) {
    const k = rnd(0.99, 1.01);
    const lp = filter(c, 'lowpass', 2400, t0, 7);
    sweep(lp.frequency, t0, 2400, 280, 0.5);
    const body = gain(c, 1);
    env(body.gain, t0, { peak: 0.12, a: 0.006, d: 0.45, sus: 0.25, r: 0.14 });
    const grit = shaper(c, 8);

    [146.83 * k, 155.56 * k].forEach((f, i) => { // D3 against D#3
      const o = osc(c, 'sawtooth', cents(f, i ? 5 : -5), t0);
      const g = gain(c, 0.5);
      o.connect(g); g.connect(grit);
      o.start(t0); o.stop(t0 + 0.75);
    });
    grit.connect(lp); lp.connect(body);
    route(c, G, body, 0.95, 0.3, 0.15);

    const shiver = gain(c, 1);
    env(shiver.gain, t0 + 0.06, { peak: 0.035, a: 0.14, d: 0.34, sus: 0.3, r: 0.16 });
    const vib = osc(c, 'sine', 5.2, t0);
    const vibAmt = gain(c, 9);
    vib.connect(vibAmt);
    vib.start(t0); vib.stop(t0 + 0.8);
    [1244.51, 1318.51].forEach(f => { // D#6 against E6
      const o = osc(c, 'sine', f, t0);
      vibAmt.connect(o.detune);
      const g = gain(c, 0.5);
      o.connect(g); g.connect(shiver);
      o.start(t0); o.stop(t0 + 0.8);
    });
    route(c, G, shiver, 0.7, 0.45, 0);

    const sub = osc(c, 'sine', 92, t0);
    sweep(sub.frequency, t0, 92, 44, 0.5);
    const sg = gain(c, 1);
    env(sg.gain, t0, { peak: 0.13, a: 0.01, d: 0.5 });
    route(c, G, chain([sub, sg]), 1, 0, 0);
    sub.start(t0); sub.stop(t0 + 0.6);

    const breath = noise(c, G, t0 + 0.02, 0.45, 0.7);
    const bf = filter(c, 'bandpass', 820, t0, 1);
    sweep(bf.frequency, t0 + 0.02, 820, 300, 0.4);
    const bg = gain(c, 1);
    env(bg.gain, t0 + 0.02, { peak: 0.05, a: 0.1, d: 0.34 });
    route(c, G, chain([breath, bf, bg]), 0.5, 0.4, 0);

    return 0.95;
  },

  // Something new is available: a plucked A-minor arpeggio that opens up as it
  // climbs, the last note left ringing in the delay.
  unlock(c, G, t0) {
    const notes = [220, 261.63, 329.63, 440];
    notes.forEach((f, i) => {
      const t = t0 + i * 0.085;
      const last = i === notes.length - 1;
      const lp = filter(c, 'lowpass', 1200, t, 1.1);
      sweep(lp.frequency, t, 1200, last ? 4200 : 3200, 0.12);
      const g = gain(c, 1);
      env(g.gain, t, { peak: 0.13, a: 0.006, d: last ? 0.42 : 0.22, sus: last ? 0.12 : 0, r: last ? 0.16 : 0 });
      [[-6, 'triangle', 0.6], [7, 'triangle', 0.5], [0, 'sine', 0.35]].forEach(([det, type, lvl], j) => {
        const o = osc(c, type, cents(vary(f, 8), det) * (j === 2 ? 2 : 1), t);
        const og = gain(c, lvl);
        o.connect(og); og.connect(lp);
        o.start(t); o.stop(t + (last ? 0.9 : 0.4));
      });
      lp.connect(g);
      route(c, G, g, 0.9, 0.24, last ? 0.3 : 0.1);
    });
    return 0.95;
  },

  // Triumphant, in the wrong key: a C-minor fanfare that lands on a held chord
  // with a flat ninth sliding in under it about a beat too late.
  achievement(c, G, t0) {
    const arp = [261.63, 311.13, 392, 523.25]; // C4 Eb4 G4 C5
    arp.forEach((f, i) => {
      const t = t0 + i * 0.1;
      const lp = filter(c, 'lowpass', 700, t, 1.2);
      sweep(lp.frequency, t, 700, 4000, 0.1);
      const g = gain(c, 1);
      env(g.gain, t, { peak: 0.1, a: 0.012, d: 0.1, sus: 0.55, hold: 0.05, r: 0.14 });
      const o1 = osc(c, 'sawtooth', vary(f, 6), t);
      const o2 = osc(c, 'square', cents(vary(f, 6), 6), t);
      const g2 = gain(c, 0.32);
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g);
      o1.start(t); o1.stop(t + 0.45);
      o2.start(t); o2.stop(t + 0.45);
      route(c, G, g, 0.85, 0.26, 0.12);
    });

    const tc = t0 + 0.34;
    [[523.25, 0.09], [622.25, 0.075], [783.99, 0.065]].forEach(([f, peak]) => { // C5 Eb5 G5
      const lp = filter(c, 'lowpass', 3200, tc, 0.9);
      const g = gain(c, 1);
      env(g.gain, tc, { peak, a: 0.03, d: 0.12, sus: 0.7, hold: 0.24, r: 0.34 });
      const o = osc(c, 'sawtooth', vary(f, 5), tc);
      const o2 = osc(c, 'triangle', cents(f, -6), tc);
      const og = gain(c, 0.45);
      o.connect(lp); o2.connect(og); og.connect(lp); lp.connect(g);
      o.start(tc); o.stop(tc + 0.85);
      o2.start(tc); o2.stop(tc + 0.85);
      route(c, G, g, 0.85, 0.3, 0.16);
    });

    const tw = tc + 0.16;
    const wrong = osc(c, 'triangle', 554.37, tw); // Db5 against the C: the itch
    const wg = gain(c, 1);
    env(wg.gain, tw, { peak: 0.038, a: 0.18, d: 0.24, sus: 0.4, r: 0.3 });
    route(c, G, chain([wrong, wg]), 0.7, 0.4, 0);
    wrong.start(tw); wrong.stop(tw + 1);

    return 1.45;
  },

  // No. Deadpan, low, slightly buzzing, over before it is interesting.
  error(c, G, t0) {
    const lp = filter(c, 'lowpass', 560, t0, 3.2);
    sweep(lp.frequency, t0, 560, 300, 0.2);
    const g = gain(c, 1);
    env(g.gain, t0, { peak: 0.2, a: 0.005, d: 0.19 });
    const grit = shaper(c, 3);
    [110, 116.54].forEach((f, i) => { // A2 against Bb2
      const o = osc(c, i ? 'square' : 'sawtooth', f, t0);
      o.frequency.exponentialRampToValueAtTime(f * 0.93, t0 + 0.2);
      const og = gain(c, i ? 0.35 : 0.5);
      o.connect(og); og.connect(grit);
      o.start(t0); o.stop(t0 + 0.28);
    });
    grit.connect(lp); lp.connect(g);
    route(c, G, g, 1, 0.12, 0);

    const click = noise(c, G, t0, 0.03, 1);
    const cf = filter(c, 'highpass', 2200, t0, 0.7);
    const cg = gain(c, 1);
    env(cg.gain, t0, { peak: 0.05, a: 0.001, d: 0.025 });
    route(c, G, chain([click, cf, cg]), 0.7, 0, 0);

    return 0.28;
  },

  // A dust bunny going flat: a low thud with a quick pitch drop, a soft puff
  // of dust, and a small squeak on top that gives up almost immediately.
  stomp(c, G, t0) {
    const k = rnd(0.95, 1.06);
    const thud = osc(c, 'sine', 150 * k, t0);
    sweep(thud.frequency, t0, 150 * k, 46, 0.11);
    const tg = gain(c, 1);
    env(tg.gain, t0, { peak: 0.4, a: 0.003, d: 0.14 });
    route(c, G, chain([thud, tg]), 1, 0.05, 0);
    thud.start(t0); thud.stop(t0 + 0.2);

    const puff = noise(c, G, t0 + 0.01, 0.22, rnd(0.6, 0.8));
    const pf = filter(c, 'lowpass', 1900 * k, t0, 1.4);
    sweep(pf.frequency, t0 + 0.01, 1900 * k, 380, 0.2);
    const pg = gain(c, 1);
    env(pg.gain, t0 + 0.01, { peak: 0.2, a: 0.012, d: 0.19 });
    route(c, G, chain([puff, pf, pg]), 0.85, 0.16, 0);

    const ts = t0 + 0.02;
    const squeak = osc(c, 'triangle', 1180 * k, ts);
    sweep(squeak.frequency, ts, 1180 * k, 640 * k, 0.07);
    const sg = gain(c, 1);
    env(sg.gain, ts, { peak: 0.05, a: 0.004, d: 0.06 });
    route(c, G, chain([squeak, sg]), 0.7, 0.1, 0);
    squeak.start(ts); squeak.stop(ts + 0.1);

    return 0.3;
  },

  // Sugar rush: three quick glassy steps up to a note that is slightly too
  // bright, with a fizz of high noise underneath and the top left in the delay.
  powerup(c, G, t0) {
    const notes = [659.25, 783.99, 1108.73]; // E5 G5 C#6
    notes.forEach((f, i) => {
      const t = t0 + i * 0.07, last = i === notes.length - 1, len = last ? 0.7 : 0.2;
      const g = gain(c, 1);
      env(g.gain, t, { peak: 0.14, a: 0.004, d: last ? 0.3 : 0.11, sus: last ? 0.2 : 0, r: last ? 0.2 : 0 });
      const o = osc(c, 'triangle', vary(f, 8), t);
      const o2 = osc(c, 'sine', f * 2, t);
      const g2 = gain(c, 0.3);
      o.connect(g); o2.connect(g2); g2.connect(g);
      o.start(t); o.stop(t + len);
      o2.start(t); o2.stop(t + len);
      route(c, G, g, 0.85, 0.22, last ? 0.32 : 0.08);
    });

    const fizz = noise(c, G, t0, 0.32, 1.3);
    const ff = filter(c, 'highpass', 3200, t0, 0.8);
    sweep(ff.frequency, t0, 3200, 9000, 0.3);
    const fg = gain(c, 1);
    env(fg.gain, t0, { peak: 0.06, a: 0.03, d: 0.26 });
    route(c, G, chain([fizz, ff, fg]), 0.5, 0.25, 0);

    return 0.55;
  },

  // Star sting: one bell strike per star (step 1-3), each a fourth higher,
  // ringing into the room. Three stars earn a short shimmer on top.
  star(c, G, t0, step) {
    const stars = Math.max(1, Math.min(3, Math.round(step) || 1));
    const notes = [880, 1174.66, 1567.98]; // A5 D6 G6
    for (let i = 0; i < stars; i++) {
      const t = t0 + i * 0.16, f = notes[i];
      const g = gain(c, 1);
      env(g.gain, t, { peak: 0.13, a: 0.003, d: 0.28, sus: 0.18, r: 0.3 });
      [[1, 0.7], [2.76, 0.22], [5.4, 0.08]].forEach(([mul, lvl]) => { // bell partials
        const o = osc(c, 'sine', vary(f * mul, 5), t);
        const og = gain(c, lvl);
        o.connect(og); og.connect(g);
        o.start(t); o.stop(t + 0.9);
      });
      route(c, G, g, 0.8, 0.35, 0.16);
    }
    if (stars === 3) {
      const ts = t0 + 0.5;
      const shimmer = noise(c, G, ts, 0.4, 1.4);
      const sf = filter(c, 'bandpass', 6000, ts, 2.5);
      sweep(sf.frequency, ts, 6000, 11000, 0.35);
      const sg = gain(c, 1);
      env(sg.gain, ts, { peak: 0.05, a: 0.05, d: 0.3 });
      route(c, G, chain([shimmer, sf, sg]), 0.5, 0.3, 0);
    }
    return 0.5 + stars * 0.3;
  },

  // A wry, gentle descending muted tuba/woodwind sigh on a 0-skull Arcade run.
  arcadeLoss(c, G, t0) {
    const notes = [[196, 0.14, 0.13], [174.61, 0.14, 0.12], [138.59, 0.28, 0.115]];
    let t = t0;
    notes.forEach(([f, dur, peak], i) => {
      const last = i === notes.length - 1;
      const lp = filter(c, 'lowpass', last ? 460 : 640, t, 2.1);
      if (last) sweep(lp.frequency, t, 480, 240, dur);
      const g = gain(c, 1);
      env(g.gain, t, { peak, a: 0.012, d: dur * 0.65, sus: last ? 0.35 : 0.2, r: dur * 0.35 });
      const o1 = osc(c, 'triangle', vary(f, 8), t);
      const o2 = osc(c, 'sawtooth', vary(f, 8) * 0.5, t);
      const g2 = gain(c, 0.28);
      if (last) {
        o1.frequency.exponentialRampToValueAtTime(f * 0.9, t + dur);
        o2.frequency.exponentialRampToValueAtTime(f * 0.45, t + dur);
      }
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g);
      route(c, G, g, 0.92, 0.22, 0.06);
      o1.start(t); o1.stop(t + dur + 0.06);
      o2.start(t); o2.stop(t + dur + 0.06);
      t += dur - 0.015;
    });
    const sigh = noise(c, G, t0 + 0.22, 0.28, 0.62);
    const sf = filter(c, 'bandpass', 620, t0 + 0.22, 1.8);
    sweep(sf.frequency, t0 + 0.22, 680, 280, 0.25);
    const sg = gain(c, 1);
    env(sg.gain, t0 + 0.22, { peak: 0.04, a: 0.04, d: 0.22 });
    route(c, G, chain([sigh, sf, sg]), 0.5, 0.18, 0);
    return 0.6;
  }
};

// The arcade keeps its own sound design in audio/arcade-audio.js. It builds on
// the same helpers and the same master chain, so everything shares one room.
export function registerSfx(table) { Object.assign(SFX, table); }
export const kit = { osc, gain, filter, noise, env, sweep, route, chain, shaper, rnd, vary, cents, graphFor, getCtx };

// ---------- triggers ----------

let lastSound = null;

// A busy game can ask for dozens of sounds a second. Past this many still
// ringing, ordinary sounds are dropped rather than stacked into mush; anything
// marked priority 'high' (a skull, a new best, the fatal hit) always plays.
const MAX_VOICES = 10;
const voices = [];
function voiceFree(c, priority) {
  const now = c.currentTime;
  for (let i = voices.length - 1; i >= 0; i--) if (voices[i] <= now) voices.splice(i, 1);
  return priority === 'high' || voices.length < MAX_VOICES;
}

function play(name, opts) {
  if (state.settings.muted) return null;
  if (!audioAllowed()) return null;
  const c = getCtx();
  if (!c) return null;
  const o = opts || {};
  if (!SFX[name] || !voiceFree(c, o.priority)) return null;
  const G = graphFor(c);
  const t0 = c.currentTime + 0.004 + (o.delay || 0);
  trace = { name, nodes: [] };
  let duration = 0;
  try {
    duration = SFX[name](c, G, t0, o.step, o) || 0;
  } finally {
    lastSound = { name, at: t0, duration, nodes: trace.nodes, nodeCount: trace.nodes.length, ctxState: c.state };
    trace = null;
  }
  voices.push(t0 + duration);
  return lastSound;
}
export function playSfx(name, opts) { return play(name, opts); }

export function playFeed(opts) { return play('feed', opts); }
export function playFuss(opts) { return play('fuss', opts); }
export function playClean(opts) { return play('clean', opts); }
export function playNoteArrive(opts) { return play('note', opts); }
export function playFeud(opts) { return play('feud', opts); }
export function playUnlock(opts) { return play('unlock', opts); }
export function playAchievement(opts) { return play('achievement', opts); }
export function playError(opts) { return play('error', opts); }
export function playStomp(opts) { return play('stomp', opts); }
export function playPowerUp(opts) { return play('powerup', opts); }
export function playStar(opts) { return play('star', opts); }
export function playArcadeLoss(opts) { return play('arcadeLoss', opts); }

// What the last trigger actually built — used by the audio checks, since the
// only other way to know a sound is wired correctly is to hear it.
export function getLastSound() { return lastSound; }
export function soundNames() { return Object.keys(SFX); }

// Renders one sound offline and reports peak/RMS, so a headless check can prove
// a sound is audible, the right length, and not clipping.
export function renderSoundOffline(name, seconds) {
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OC || !SFX[name]) return Promise.resolve(null);
  const secs = seconds || 2;
  const c = new OC(2, Math.ceil(44100 * secs), 44100);
  const G = graphFor(c);
  trace = { name, nodes: [] };
  const duration = SFX[name](c, G, 0.01) || 0;
  const nodes = trace.nodes;
  trace = null;
  return c.startRendering().then(buf => {
    let peak = 0, sum = 0, n = 0, lastAudible = 0;
    for (let ch = 0; ch < buf.numberOfChannels; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < d.length; i++) {
        const v = Math.abs(d[i]);
        if (v > peak) peak = v;
        if (v > 0.002) lastAudible = Math.max(lastAudible, i);
        sum += d[i] * d[i]; n++;
      }
    }
    return {
      name, declaredDuration: duration, nodeCount: nodes.length, nodes,
      peak: +peak.toFixed(4), rms: +Math.sqrt(sum / n).toFixed(4),
      audibleSeconds: +(lastAudible / buf.sampleRate).toFixed(3),
      clipped: peak > 0.999
    };
  });
}

export function isMuted() { return !!state.settings.muted; }
const muteListeners = new Set();
export function onMuteChange(fn) { muteListeners.add(fn); return () => muteListeners.delete(fn); }
export function setMuted(v) { state.settings.muted = !!v; save(); muteListeners.forEach(fn => { try { fn(!!v); } catch { /* a listener must never break the toggle */ } }); }
export function toggleMuted() { setMuted(!isMuted()); return isMuted(); }

// Self-registers so every note gets a cue without note-producing code
// (engine/loop.js, engine/care.js, etc.) needing to know audio exists.
// One click can add several notes at once, so a burst is spread out into a
// little run of rising ticks instead of one mushy stack.
const BURST_WINDOW = 700;
const BURST_MAX = 4;
let burstAt = 0;
let burstCount = 0;

export function initSoundNoteHook() {
  onNote(note => {
    const now = Date.now();
    if (now - burstAt > BURST_WINDOW) burstCount = 0;
    burstAt = now;
    const i = burstCount++;
    if (i >= BURST_MAX) return;
    // 'arrival' is what checkUnlocks and checkAchievements use for their notes,
    // and it's how the unlock/achievement stings get played at all — they were
    // written, exported, and then never called by anything. Routing them through
    // the note hook keeps every caller of those engine functions ignorant of
    // audio, which is the point of this hook existing.
    if (note.kind === 'feud') playFeud({ delay: i * 0.09 });
    else if (note.kind === 'arrival') playAchievement({ delay: i * 0.085 });
    else playNoteArrive({ delay: i * 0.085, step: i });
  });
}

// A plain pitched blip with a soft tail, for anything that wants one note. It
// goes through the master chain like every other sound (compressor, room), and
// counts against the voice cap. The seance candles each own a note, so the
// sequence can be remembered by ear as well.
export function playTone(freq = 440, { duration = 0.22, type = 'triangle', gain: peak = 0.12, priority } = {}) {
  if (state.settings.muted || !audioAllowed()) return null;
  const c = getCtx();
  if (!c || !voiceFree(c, priority)) return null;
  const G = graphFor(c);
  const t0 = c.currentTime + 0.004;
  const o = osc(c, type, freq, t0), amp = gain(c, 1);
  env(amp.gain, t0, { peak, a: 0.015, d: Math.max(0.05, duration - 0.015) });
  route(c, G, chain([o, amp]), 0.9, 0.12, 0);
  o.start(t0); o.stop(t0 + duration + 0.02);
  voices.push(t0 + duration);
  return { freq, at: t0 };
}

// ---------- procedural creature voices & material foley ----------

const VOICE_COOLDOWN_MS = 220;
const DEEP_BODIES = new Set(['urn', 'carapace', 'tower', 'lump']);
const HIGH_BODIES = new Set(['tuft', 'owlet', 'sprout', 'shard']);
const BELL_BODIES = new Set(['urn', 'shard']);
const SQUELCH_BODIES = new Set(['slug', 'grub']);
const CLICK_BODIES = new Set(['carapace', 'spindle']);
const CLICK_MOUTHS = new Set(['chatter', 'grin']);
const PLUSH_BODIES = new Set(['teddy', 'hare', 'pear', 'tuft', 'lump', 'bean', 'stack']);

export const TRAIT_VOICE_FAMILIES = Object.freeze({
  grand: Object.freeze({ pitchMul: 1.04, f1Mul: 1.08, f2Mul: 1.12, sweepMul: 1.24, cadenceMul: 1.12, countDelta: 1, gainMul: 1.04, inflect: 0.08, breath: 0, wobble: 0.4, roughBias: false }),
  whispery: Object.freeze({ pitchMul: 0.88, f1Mul: 0.84, f2Mul: 0.86, sweepMul: 0.88, cadenceMul: 1.18, countDelta: 0, gainMul: 0.84, inflect: -0.04, breath: 0.045, wobble: 0, roughBias: false, wavePref: 'triangle' }),
  jittery: Object.freeze({ pitchMul: 1.12, f1Mul: 1.12, f2Mul: 1.18, sweepMul: 1.16, cadenceMul: 0.78, countDelta: 0, gainMul: 1.0, inflect: 0.16, breath: 0, wobble: 0, roughBias: false }),
  prim: Object.freeze({ pitchMul: 1.06, f1Mul: 1.06, f2Mul: 1.15, sweepMul: 0.82, cadenceMul: 0.88, countDelta: 0, gainMul: 0.96, inflect: 0.04, breath: 0, wobble: 0, roughBias: false }),
  prickly: Object.freeze({ pitchMul: 0.86, f1Mul: 0.88, f2Mul: 0.85, sweepMul: 0.92, cadenceMul: 1.05, countDelta: 0, gainMul: 1.02, inflect: -0.14, breath: 0, wobble: 0, roughBias: true }),
  damp_mystic: Object.freeze({ pitchMul: 0.94, f1Mul: 0.92, f2Mul: 0.95, sweepMul: 1.02, cadenceMul: 1.08, countDelta: 0, gainMul: 0.94, inflect: -0.02, breath: 0.03, wobble: 1, roughBias: false, wavePref: 'triangle' })
});

export const TRAIT_VOICE_MAP = Object.freeze({
  // grand (12)
  theatrical: 'grand', terminal: 'grand', narcissist: 'grand', prophet: 'grand',
  socialite: 'grand', method: 'grand', mourner: 'grand', influencer: 'grand',
  napoleon: 'grand', lifecoach: 'grand', closer: 'grand', timeshare: 'grand',
  // whispery (14)
  haunted: 'whispery', unblinking: 'whispery', doom: 'whispery', cryptid: 'whispery',
  doomscroll: 'whispery', nihilist: 'whispery', undertaker: 'whispery', ancient: 'whispery',
  reflection: 'whispery', insomniac: 'whispery', sleepwalker: 'whispery', hummer: 'whispery',
  amnesiac: 'whispery', cursed: 'whispery',
  // jittery (9)
  nocturnal: 'jittery', magpie: 'jittery', sugar: 'jittery', gossip: 'jittery',
  glitter: 'jittery', paranoid: 'jittery', swarm: 'jittery', clingy: 'jittery',
  freegan: 'jittery',
  // prim (19)
  management: 'prim', complaints: 'prim', clean: 'prim', litigious: 'prim',
  landlord: 'prim', revisionist: 'prim', astrology: 'prim', witness: 'prim',
  steward: 'prim', critic: 'prim', minimalist: 'prim', understudy: 'prim',
  executor: 'prim', heirloom: 'prim', fullname: 'prim', auditor: 'prim',
  etiquette: 'prim', porcelain: 'prim', physician: 'prim',
  // prickly (7)
  spiteful: 'prickly', feral: 'prickly', bitey: 'prickly', loadbearing: 'prickly',
  martyr: 'prickly', bones: 'prickly', taxidermy: 'prickly',
  // damp_mystic (4)
  damp: 'damp_mystic', cult: 'damp_mystic', hoarder: 'damp_mystic', fungal: 'damp_mystic'
});

const BODY_MATERIAL = {
  urn: 'bell', shard: 'bell',
  slug: 'squelch', grub: 'squelch',
  carapace: 'click', spindle: 'click',
  teddy: 'plush', hare: 'plush', pear: 'plush', tuft: 'plush', lump: 'plush', bean: 'plush', stack: 'plush',
  bulb: 'glass', gown: 'silk', tower: 'stone', sprout: 'leaf', owlet: 'feather'
};

const MOOD_VOICE = {
  happy: { pitch: 1.08, f1: 1.06, f2: 1.08, cadence: 0.94, inflect: 0.08, rough: false },
  purr: { pitch: 1.05, f1: 1.04, f2: 1.06, cadence: 0.98, inflect: 0.06, rough: false },
  content: { pitch: 1.04, f1: 1.03, f2: 1.05, cadence: 1.0, inflect: 0.04, rough: false },
  fine: { pitch: 1.0, f1: 1.0, f2: 1.0, cadence: 1.0, inflect: 0, rough: false },
  tap: { pitch: 1.0, f1: 1.0, f2: 1.0, cadence: 1.0, inflect: 0, rough: false },
  fuss: { pitch: 0.98, f1: 0.96, f2: 0.95, cadence: 1.08, inflect: -0.04, rough: false },
  annoyed: { pitch: 0.9, f1: 0.88, f2: 0.86, cadence: 1.04, inflect: -0.1, rough: true },
  furious: { pitch: 0.8, f1: 0.8, f2: 0.78, cadence: 0.9, inflect: -0.18, rough: true },
  asleep: { pitch: 0.76, f1: 0.76, f2: 0.74, cadence: 1.3, inflect: -0.06, rough: false },
  food: { pitch: 0.96, f1: 0.9, f2: 0.88, cadence: 1.0, inflect: 0.02, rough: false },
  clean: { pitch: 1.14, f1: 1.1, f2: 1.12, cadence: 0.92, inflect: 0.1, rough: false }
};

const GRUDGE_THRESHOLDS = [5, 12, 20];
function deriveGrudgeStage(pet, override) {
  if (Number.isFinite(override)) return Math.max(0, Math.min(3, Math.floor(override)));
  const count = Number(pet?.grudges) || 0;
  let fromCount = 0;
  for (let i = 0; i < GRUDGE_THRESHOLDS.length; i++) if (count >= GRUDGE_THRESHOLDS[i]) fromCount = i + 1;
  return Math.max(0, Math.min(3, Math.max(Math.floor(Number(pet?.grudgeStage) || 0), fromCount)));
}

function inferMoodKind(pet) {
  if (typeof pet?.mood === 'string' && MOOD_VOICE[pet.mood]) return pet.mood;
  if (pet?.needs) {
    const min = Math.min(Number(pet.needs.food ?? 70), Number(pet.needs.fuss ?? 70), Number(pet.needs.clean ?? 70));
    if (min < 25) return 'furious';
    if (min < 45) return 'annoyed';
    if (min >= 72) return 'content';
  }
  return 'tap';
}

const lastVoiceAt = new Map();

function hashId(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function voiceProfile(pet, kindOrOpts) {
  const opts = typeof kindOrOpts === 'string' ? { kind: kindOrOpts } : (kindOrOpts || {});
  const id = String(pet?.id ?? pet?.name ?? 'creature');
  const h = hashId(id);
  const body = String(pet?.art?.creature?.body || '').toLowerCase();
  const mouth = String(pet?.art?.creature?.parts?.mouth || '').toLowerCase();
  const isDrawn = !body && Boolean(
    pet?.art?.drawn ||
    pet?.art?.strokes?.length ||
    pet?.art?.kind === 'drawn' ||
    (typeof pet?.art?.body === 'string' && pet.art.body.length > 0)
  );
  const material = BODY_MATERIAL[body] || (isDrawn ? 'graphite' : (CLICK_MOUTHS.has(mouth) ? 'click' : ''));

  let f0 = 175 + (h % 115);
  if (DEEP_BODIES.has(body)) f0 *= 0.8;
  else if (HIGH_BODIES.has(body)) f0 *= 1.18;
  let wave = (h & 1) ? 'sawtooth' : 'triangle';
  let f1 = 350 + ((h >>> 4) % 401);   // 350-750 Hz
  let f2 = 900 + ((h >>> 12) % 1001); // 900-1900 Hz
  let count = 2 + ((h >>> 20) % 3);   // 2-4 syllables
  let sweepMul = 1, cadenceMul = 1, gainMul = 1, inflect = 0, breath = 0, wobble = 0, rough = false, rasp = 3.5;

  // Trait modulation: 65% primary trait, 35% averaged secondary traits.
  const traitIds = Array.isArray(pet?.traits) ? pet.traits.filter(t => typeof t === 'string' && Object.hasOwn(TRAIT_VOICE_MAP, t)) : [];
  const primaryFamily = traitIds.length ? TRAIT_VOICE_MAP[traitIds[0]] : null;
  if (traitIds.length) {
    const sample = tid => {
      const fam = TRAIT_VOICE_FAMILIES[TRAIT_VOICE_MAP[tid]];
      const th = hashId(tid);
      const nudge = ((th % 61) - 30) / 1000; // +-3%
      return {
        pitchMul: fam.pitchMul + nudge,
        f1Mul: fam.f1Mul + nudge * 0.8,
        f2Mul: fam.f2Mul + nudge * 0.8,
        sweepMul: fam.sweepMul,
        cadenceMul: fam.cadenceMul,
        countDelta: fam.countDelta,
        gainMul: fam.gainMul,
        inflect: fam.inflect,
        breath: fam.breath,
        wobble: fam.wobble,
        roughBias: fam.roughBias,
        wavePref: fam.wavePref
      };
    };
    const p = sample(traitIds[0]);
    let mod = p;
    if (traitIds.length > 1) {
      const rest = traitIds.slice(1).map(sample);
      const avg = key => rest.reduce((s, x) => s + x[key], 0) / rest.length;
      const blend = key => p[key] * 0.65 + avg(key) * 0.35;
      mod = {
        pitchMul: blend('pitchMul'),
        f1Mul: blend('f1Mul'),
        f2Mul: blend('f2Mul'),
        sweepMul: blend('sweepMul'),
        cadenceMul: blend('cadenceMul'),
        countDelta: p.countDelta,
        gainMul: blend('gainMul'),
        inflect: blend('inflect'),
        breath: blend('breath'),
        wobble: blend('wobble'),
        roughBias: p.roughBias || rest.some(x => x.roughBias),
        wavePref: p.wavePref
      };
    }
    f0 *= mod.pitchMul;
    f1 *= mod.f1Mul;
    f2 *= mod.f2Mul;
    sweepMul = mod.sweepMul;
    cadenceMul = mod.cadenceMul;
    gainMul = mod.gainMul;
    inflect = mod.inflect;
    breath = mod.breath;
    wobble = mod.wobble;
    count = Math.min(5, Math.max(2, count + mod.countDelta));
    if (mod.roughBias) rough = true;
    if (mod.wavePref) wave = mod.wavePref;
  }

  // Mood modulation.
  const moodKey = String(opts.kind || opts.mood || inferMoodKind(pet)).toLowerCase();
  const moodMod = MOOD_VOICE[moodKey] || MOOD_VOICE.tap;
  f0 *= moodMod.pitch;
  f1 *= moodMod.f1;
  f2 *= moodMod.f2;
  cadenceMul *= moodMod.cadence;
  inflect += moodMod.inflect;
  if (moodMod.rough) rough = true;

  // Grudge stage 0-3 modulation.
  const grudgeStage = deriveGrudgeStage(pet, opts.grudgeStage);
  if (grudgeStage === 1) {
    f0 *= 0.96;
    f2 *= 0.95;
    inflect -= 0.04;
  } else if (grudgeStage === 2) {
    f0 *= 0.91;
    f1 *= 0.92;
    f2 *= 0.89;
    rough = true;
    rasp = 4.2;
    inflect -= 0.1;
    if (moodKey === 'purr' || moodKey === 'tap' || moodKey === 'happy' || moodKey === 'content') count = Math.max(2, count - 1);
  } else if (grudgeStage >= 3) {
    f0 *= 0.84;
    f1 *= 0.86;
    f2 *= 0.82;
    rough = true;
    rasp = 5.2;
    inflect -= 0.18;
    wave = 'sawtooth';
    if (moodKey === 'purr' || moodKey === 'tap' || moodKey === 'happy' || moodKey === 'content') count = 2;
  }

  f0 = Math.max(110, Math.min(390, f0));
  f1 = Math.max(280, Math.min(920, f1));
  f2 = Math.max(720, Math.min(2400, f2));
  cadenceMul = Math.max(0.68, Math.min(1.45, cadenceMul));

  return {
    id, h, body, mouth, isDrawn, material,
    traits: traitIds, traitFamily: primaryFamily, mood: moodKey, grudgeStage,
    f0, wave, f1, f2, count, sweepMul, cadenceMul, gainMul, inflect, breath, wobble, rough, rasp
  };
}

function addSyllable(c, G, t, dur, fStart, fEnd, f1Freq, f2Freq, wave, peak, rough, extras) {
  const ex = extras || {};
  const o = osc(c, wave, fStart, t);
  sweep(o.frequency, t, fStart, fEnd, dur);
  let vib = null;
  if (ex.wobble > 0) {
    vib = osc(c, 'sine', rnd(5.5, 7.0), t);
    const vibAmt = gain(c, 12 * ex.wobble);
    vib.connect(vibAmt);
    vibAmt.connect(o.detune);
    vib.start(t);
    vib.stop(t + dur + 0.03);
  }
  const bp1 = filter(c, 'bandpass', f1Freq, t, rough ? 2.4 : 4.2);
  const bp2 = filter(c, 'bandpass', f2Freq, t, rough ? 2.8 : 5.0);
  const g1 = gain(c, 0.72);
  const g2 = gain(c, 0.42);
  const mix = gain(c, 1);
  env(mix.gain, t, { peak, a: 0.008, d: Math.max(0.03, dur - 0.008) });
  if (rough) {
    const grit = shaper(c, ex.rasp || 3.5);
    o.connect(grit);
    grit.connect(bp1);
    grit.connect(bp2);
  } else {
    o.connect(bp1);
    o.connect(bp2);
  }
  bp1.connect(g1); g1.connect(mix);
  bp2.connect(g2); g2.connect(mix);
  route(c, G, mix, 0.85, 0.14, 0.04);
  if (ex.breath > 0) {
    const bn = noise(c, G, t, dur + 0.02, rnd(0.85, 1.1));
    const bf = filter(c, 'bandpass', Math.max(300, f1Freq * 1.4), t, 2.0);
    const bg = gain(c, 1);
    env(bg.gain, t, { peak: Math.min(0.12, peak * ex.breath * 3.5), a: 0.01, d: Math.max(0.025, dur - 0.005) });
    route(c, G, chain([bn, bf, bg]), 0.65, 0.2, 0);
  }
  o.start(t);
  o.stop(t + dur + 0.03);
}

function addMaterialFoley(c, G, t0, profile, gainScale = 1) {
  const { body, mouth, h, isDrawn } = profile;
  const gs = Math.max(0.2, Math.min(1.5, gainScale));
  if (BELL_BODIES.has(body)) {
    const bellFreq = 1100 + (h % 551); // 1100-1650 Hz
    const ping = osc(c, 'sine', vary(bellFreq, 18), t0);
    const pg = gain(c, 1);
    env(pg.gain, t0, { peak: 0.045 * gs, a: 0.002, d: 0.14 });
    route(c, G, chain([ping, pg]), 0.55, 0.25, 0);
    ping.start(t0); ping.stop(t0 + 0.18);
  } else if (SQUELCH_BODIES.has(body)) {
    const sq = noise(c, G, t0, 0.12, 0.65);
    const sf = filter(c, 'lowpass', 1200, t0, 8.5);
    sweep(sf.frequency, t0, 1200, 260, 0.1);
    const sg = gain(c, 1);
    env(sg.gain, t0, { peak: 0.08 * gs, a: 0.01, d: 0.095 });
    route(c, G, chain([sq, sf, sg]), 0.65, 0.08, 0);
  } else if (CLICK_BODIES.has(body) || CLICK_MOUTHS.has(mouth)) {
    const click = noise(c, G, t0, 0.028, rnd(1.0, 1.3));
    const cf = filter(c, 'bandpass', vary(2100, 120), t0, 4.5);
    const cg = gain(c, 1);
    env(cg.gain, t0, { peak: 0.09 * gs, a: 0.001, d: 0.022 });
    route(c, G, chain([click, cf, cg]), 0.7, 0.06, 0);
  } else if (PLUSH_BODIES.has(body)) {
    const brush = noise(c, G, t0, 0.11, rnd(0.85, 1.1));
    const bf = filter(c, 'bandpass', 1400, t0, 1.2);
    sweep(bf.frequency, t0, 1100, 2200, 0.09);
    const bg = gain(c, 1);
    env(bg.gain, t0, { peak: 0.045 * gs, a: 0.018, d: 0.08 });
    route(c, G, chain([brush, bf, bg]), 0.55, 0.12, 0);
  } else if (body === 'bulb') {
    // Delicate glass-filament ping.
    const gf = 2400 + (h % 501);
    const o1 = osc(c, 'sine', vary(gf, 12), t0);
    const o2 = osc(c, 'sine', 4100 + (h % 240), t0);
    const g1 = gain(c, 1), g2 = gain(c, 1);
    env(g1.gain, t0, { peak: 0.036 * gs, a: 0.002, d: 0.11 });
    env(g2.gain, t0, { peak: 0.014 * gs, a: 0.002, d: 0.08 });
    route(c, G, chain([o1, g1]), 0.6, 0.28, 0.06);
    route(c, G, chain([o2, g2]), 0.5, 0.22, 0);
    o1.start(t0); o1.stop(t0 + 0.15);
    o2.start(t0); o2.stop(t0 + 0.11);
  } else if (body === 'gown') {
    // Soft silk/linen fabric rustle.
    const silk = noise(c, G, t0, 0.13, rnd(0.92, 1.08));
    const sf = filter(c, 'bandpass', 2800, t0, 1.6);
    sweep(sf.frequency, t0, 2800, 4200, 0.11);
    const sg = gain(c, 1);
    env(sg.gain, t0, { peak: 0.042 * gs, a: 0.022, d: 0.098 });
    route(c, G, chain([silk, sf, sg]), 0.55, 0.16, 0);
  } else if (body === 'tower') {
    // Hollow stone/timber tap.
    const th = osc(c, 'triangle', vary(210, 10), t0);
    sweep(th.frequency, t0, 210, 135, 0.075);
    const tg = gain(c, 1);
    env(tg.gain, t0, { peak: 0.085 * gs, a: 0.003, d: 0.08 });
    route(c, G, chain([th, tg]), 0.8, 0.2, 0);
    th.start(t0); th.stop(t0 + 0.11);
    const kn = noise(c, G, t0, 0.045, 0.9);
    const kf = filter(c, 'bandpass', 680, t0, 3.2);
    const kg = gain(c, 1);
    env(kg.gain, t0, { peak: 0.06 * gs, a: 0.002, d: 0.038 });
    route(c, G, chain([kn, kf, kg]), 0.72, 0.18, 0);
  } else if (body === 'sprout') {
    // Crisp botanical leaf rustle (twin flicks).
    for (const [dt, dur, peak] of [[0, 0.07, 0.044], [0.045, 0.05, 0.032]]) {
      const lf = noise(c, G, t0 + dt, dur, rnd(1.05, 1.25));
      const lff = filter(c, 'bandpass', 3200, t0 + dt, 2.2);
      sweep(lff.frequency, t0 + dt, 3200, 5100, dur - 0.01);
      const lg = gain(c, 1);
      env(lg.gain, t0 + dt, { peak: peak * gs, a: 0.006, d: dur - 0.01 });
      route(c, G, chain([lf, lff, lg]), 0.65, 0.14, 0);
    }
  } else if (body === 'owlet') {
    // Soft feathered wing-flutter plus airy hoot harmonic.
    const fl = noise(c, G, t0, 0.1, 0.85);
    const ff = filter(c, 'lowpass', 900, t0, 1.2);
    sweep(ff.frequency, t0, 900, 1600, 0.085);
    const fg = gain(c, 1);
    env(fg.gain, t0, { peak: 0.048 * gs, a: 0.014, d: 0.08 });
    route(c, G, chain([fl, ff, fg]), 0.6, 0.18, 0);
    const hoot = osc(c, 'sine', vary(660, 10), t0 + 0.018);
    sweep(hoot.frequency, t0 + 0.018, 660, 590, 0.11);
    const hg = gain(c, 1);
    env(hg.gain, t0 + 0.018, { peak: 0.032 * gs, a: 0.015, d: 0.1 });
    route(c, G, chain([hoot, hg]), 0.55, 0.25, 0);
    hoot.start(t0 + 0.018); hoot.stop(t0 + 0.15);
  } else if (isDrawn) {
    // Hand-drawn creatures: crisp graphite-on-paper pencil scratch + paper rustle.
    for (const [dt, dur, peak] of [[0, 0.048, 0.05], [0.055, 0.042, 0.04]]) {
      const gr = noise(c, G, t0 + dt, dur, rnd(1.05, 1.28));
      const gf = filter(c, 'bandpass', 2600, t0 + dt, 3.2);
      sweep(gf.frequency, t0 + dt, 2600, 3900, dur - 0.008);
      const gg = gain(c, 1);
      env(gg.gain, t0 + dt, { peak: peak * gs, a: 0.004, d: dur - 0.008 });
      route(c, G, chain([gr, gf, gg]), 0.72, 0.1, 0);
    }
    const pap = noise(c, G, t0 + 0.01, 0.09, 0.9);
    const pf = filter(c, 'bandpass', 1900, t0 + 0.01, 1.4);
    const pg = gain(c, 1);
    env(pg.gain, t0 + 0.01, { peak: 0.028 * gs, a: 0.012, d: 0.07 });
    route(c, G, chain([pap, pf, pg]), 0.55, 0.12, 0);
  }
}

export function playCreatureVoice(pet, kind = 'tap', opts = {}) {
  if (!pet || state?.settings?.muted || !audioAllowed()) return null;
  const k = String(kind || 'tap').toLowerCase();
  const profile = voiceProfile(pet, { kind: k, grudgeStage: opts.grudgeStage });
  const cooldown = Number.isFinite(opts.cooldownMs) ? opts.cooldownMs : VOICE_COOLDOWN_MS;
  const now = Date.now();
  if (now - (lastVoiceAt.get(profile.id) || 0) < cooldown) return null;
  const c = getCtx();
  if (!c || !voiceFree(c, opts.priority)) return null;
  lastVoiceAt.set(profile.id, now);
  if (lastVoiceAt.size > 128) {
    for (const [key, t] of lastVoiceAt) if (now - t > 10000) lastVoiceAt.delete(key);
  }

  const G = graphFor(c);
  const t0 = c.currentTime + 0.004;
  const gs = Number.isFinite(opts.gainScale) ? Math.max(0.15, Math.min(1.4, opts.gainScale)) : 1;
  trace = { name: 'voice:' + k, nodes: [] };
  let totalDur = 0;

  try {
    const { f0, f1, f2, wave, count, sweepMul, cadenceMul, gainMul, inflect, breath, wobble, rough, rasp, grudgeStage } = profile;
    const ex = { breath, wobble, rasp };
    const amp = gs * gainMul;
    const step = base => base * cadenceMul;
    if (k === 'food') {
      const chomp = noise(c, G, t0, 0.1, rnd(0.9, 1.15));
      const cf = filter(c, 'bandpass', 2200, t0, 1.3);
      sweep(cf.frequency, t0, 2200, 560, 0.08);
      const cg = gain(c, 1);
      env(cg.gain, t0, { peak: 0.16 * amp, a: 0.003, d: 0.08 });
      route(c, G, chain([chomp, cf, shaper(c, 3), cg]), 0.8, 0.06, 0);
      addSyllable(c, G, t0 + step(0.07), step(0.085), f0 * 0.92, f0 * 0.78, Math.max(280, f1 * 0.82), Math.max(720, f2 * 0.78), 'triangle', 0.11 * amp, rough, ex);
      addSyllable(c, G, t0 + step(0.17), step(0.075), f0 * 0.86, f0 * (0.95 + inflect * 0.4), Math.max(280, f1 * 0.88), Math.max(720, f2 * 0.85), wave, 0.09 * amp, rough, ex);
      totalDur = step(0.28);
    } else if (k === 'clean') {
      const scrub = noise(c, G, t0, 0.16, 1.05);
      const sf = filter(c, 'bandpass', 1500, t0, 2.2);
      sweep(sf.frequency, t0, 1500, 4800, 0.14);
      const sg = gain(c, 1);
      env(sg.gain, t0, { peak: 0.07 * amp, a: 0.012, d: 0.13 });
      route(c, G, chain([scrub, sf, sg]), 0.65, 0.18, 0.06);
      const lift = 1 + (0.37 + Math.max(0, inflect) * 0.5) * sweepMul;
      addSyllable(c, G, t0 + step(0.05), step(0.065), f0 * 1.15, f0 * Math.min(1.8, 1.15 * lift), Math.min(920, f1 * 1.14), Math.min(2400, f2 * 1.16), 'triangle', 0.1 * amp, rough, ex);
      addSyllable(c, G, t0 + step(0.135), step(0.075), f0 * 1.38, f0 * (1.05 + inflect * 0.3), Math.min(920, f1 * 1.06), Math.min(2400, f2 * 1.08), wave, 0.09 * amp, rough, ex);
      totalDur = step(0.26);
    } else if (k === 'fuss') {
      const n = Math.min(3, count);
      for (let i = 0; i < n; i++) {
        const t = t0 + i * step(0.08);
        const dur = step(0.07 + (i === 1 ? 0.015 : 0));
        const start = f0 * (1.06 - i * 0.09);
        const end = start * (i === 0 ? (1 + 0.08 * sweepMul) : Math.max(0.68, 0.84 + inflect * 0.2));
        addSyllable(c, G, t, dur, start, end, f1, f2, 'triangle', (0.085 - i * 0.01) * amp, rough, ex);
      }
      const sigh = noise(c, G, t0 + 0.03, 0.2, 0.8);
      const bf = filter(c, 'bandpass', 920, t0 + 0.03, 1.4);
      sweep(bf.frequency, t0 + 0.03, 1100, 560, 0.18);
      const bg = gain(c, 1);
      env(bg.gain, t0 + 0.03, { peak: 0.04 * amp, a: 0.025, d: 0.16 });
      route(c, G, chain([sigh, bf, bg]), 0.55, 0.18, 0);
      totalDur = n * step(0.085) + 0.06;
    } else if (k === 'annoyed' || k === 'furious') {
      const n = k === 'furious' ? Math.max(3, count) : Math.min(3, count);
      const mult = k === 'furious' ? 0.9 : 0.96;
      for (let i = 0; i < n; i++) {
        const t = t0 + i * step(0.082);
        const dur = step(0.07 + (i % 2) * 0.015);
        const start = f0 * mult * (i % 2 ? 0.94 : 1.02);
        const end = start * Math.max(0.62, (k === 'furious' ? 0.76 : 0.84) + inflect * 0.15);
        addSyllable(c, G, t, dur, start, end, f1, f2, 'sawtooth', (k === 'furious' ? 0.115 : 0.095) * amp, true, ex);
      }
      totalDur = n * step(0.085) + 0.06;
    } else if (k === 'asleep') {
      const breathN = noise(c, G, t0, 0.22, 0.55);
      const bf = filter(c, 'bandpass', 760, t0, 3.0);
      sweep(bf.frequency, t0, 620, 960, 0.18);
      const bg = gain(c, 1);
      env(bg.gain, t0, { peak: 0.04 * amp, a: 0.04, d: 0.16 });
      route(c, G, chain([breathN, bf, bg]), 0.6, 0.2, 0);
      addSyllable(c, G, t0 + 0.02, step(0.09), f0 * 0.88, f0 * 0.98, f1, f2, 'triangle', 0.048 * amp, false, ex);
      addSyllable(c, G, t0 + step(0.13), step(0.085), f0 * 0.94, f0 * 0.78, f1, f2, 'triangle', 0.036 * amp, false, ex);
      totalDur = step(0.26);
    } else {
      // 'tap' | 'fine' | 'happy' | 'content' | 'purr'
      const grumble = grudgeStage >= 3;
      const purr = !grumble && (k === 'purr' || k === 'happy' || k === 'content');
      const n = grumble ? 2 : (k === 'purr' ? Math.max(3, count) : count);
      const gap = step(grumble ? 0.09 : (k === 'purr' ? 0.062 : 0.074));
      for (let i = 0; i < n; i++) {
        const t = t0 + i * gap;
        const dur = step(grumble ? 0.072 : (k === 'purr' ? 0.056 : 0.062 + (i === n - 1 ? 0.022 : 0)));
        let start = f0, end = f0;
        if (grumble) {
          start = f0 * (1 - i * 0.05);
          end = start * 0.78;
        } else if (i === 0) {
          start = f0 * 0.94;
          end = f0 * (1 + ((purr ? 0.18 : 0.14) + inflect * 0.35) * sweepMul);
        } else if (i === n - 1) {
          start = f0 * 1.1;
          end = f0 * Math.max(0.76, (purr ? 1.02 : 0.96) + inflect * 0.45);
        } else {
          start = f0 * (1.02 + (i % 2) * 0.08);
          end = f0 * (purr ? 1.1 : 1.0 + inflect * 0.25);
        }
        addSyllable(c, G, t, dur, Math.max(95, start), Math.max(90, end), f1, f2, grumble ? 'sawtooth' : (k === 'purr' ? 'triangle' : wave), (k === 'purr' ? 0.085 : 0.1) * amp, rough, ex);
      }
      totalDur = n * gap + 0.05;
    }

    addMaterialFoley(c, G, t0, profile, gs);
  } finally {
    lastSound = { name: 'voice:' + k, at: t0, duration: totalDur, nodes: trace.nodes, nodeCount: trace.nodes.length, ctxState: c.state, material: profile.material, grudgeStage: profile.grudgeStage, traitFamily: profile.traitFamily };
    trace = null;
  }

  voices.push(t0 + totalDur);
  return lastSound;
}

// ---------- bespoke foley for all 28 shelf props ----------

const PROP_FOLEY_COOLDOWN_MS = 90;
const lastPropAt = new Map();

function propKnock(c, G, t0, fStart, fEnd, dur, peak, verb = 0.14) {
  const o = osc(c, 'triangle', vary(fStart, 12), t0);
  sweep(o.frequency, t0, fStart, fEnd, dur);
  const g = gain(c, 1);
  env(g.gain, t0, { peak, a: 0.003, d: dur });
  route(c, G, chain([o, g]), 0.85, verb, 0);
  o.start(t0); o.stop(t0 + dur + 0.03);
}

function propPing(c, G, t0, f, dur, peak, partial = 2.0, verb = 0.24) {
  const o1 = osc(c, 'sine', vary(f, 8), t0);
  const o2 = osc(c, 'sine', vary(f * partial, 8), t0);
  const g1 = gain(c, 1), g2 = gain(c, 1);
  env(g1.gain, t0, { peak, a: 0.002, d: dur });
  env(g2.gain, t0, { peak: peak * 0.34, a: 0.002, d: dur * 0.65 });
  route(c, G, chain([o1, g1]), 0.72, verb, 0.08);
  route(c, G, chain([o2, g2]), 0.6, verb, 0);
  o1.start(t0); o1.stop(t0 + dur + 0.04);
  o2.start(t0); o2.stop(t0 + dur * 0.7 + 0.03);
}

function propNoise(c, G, t0, type, fFrom, fTo, q, dur, peak, rate = 1, verb = 0.14) {
  const n = noise(c, G, t0, dur + 0.02, rate);
  const nf = filter(c, type, fFrom, t0, q);
  if (fTo !== fFrom) sweep(nf.frequency, t0, fFrom, fTo, dur);
  const ng = gain(c, 1);
  env(ng.gain, t0, { peak, a: 0.005, d: dur });
  route(c, G, chain([n, nf, ng]), 0.7, verb, 0);
}

const PROP_FOLEY = {
  bowl(c, G, t0, gs) { propPing(c, G, t0, 680, 0.16, 0.065 * gs, 2.42, 0.2); propKnock(c, G, t0, 320, 260, 0.06, 0.03 * gs); return 0.2; },
  tub(c, G, t0, gs) { propKnock(c, G, t0, 520, 340, 0.08, 0.055 * gs, 0.2); propKnock(c, G, t0 + 0.055, 290, 620, 0.09, 0.05 * gs, 0.28); return 0.22; },
  lamp(c, G, t0, gs) { propNoise(c, G, t0, 'highpass', 2400, 1800, 1.4, 0.025, 0.075 * gs, 1.2, 0.06); propPing(c, G, t0 + 0.015, 360, 0.09, 0.032 * gs, 1.5, 0.12); return 0.12; },
  yarn(c, G, t0, gs) { propNoise(c, G, t0, 'bandpass', 620, 1250, 1.1, 0.12, 0.055 * gs, 0.75, 0.1); return 0.15; },
  mat(c, G, t0, gs) { propNoise(c, G, t0, 'lowpass', 950, 420, 0.9, 0.11, 0.068 * gs, 0.65, 0.08); propKnock(c, G, t0, 140, 72, 0.08, 0.06 * gs); return 0.15; },
  musicbox(c, G, t0, gs) {
    [440, 587.33, 698.46, 880].forEach((f, i) => propPing(c, G, t0 + i * 0.105, f, 0.34, 0.058 * gs, 3.0, 0.28));
    return 0.72;
  },
  candle(c, G, t0, gs) { propNoise(c, G, t0, 'bandpass', 1400, 640, 1.2, 0.14, 0.055 * gs, 0.85, 0.16); propPing(c, G, t0, 310, 0.06, 0.02 * gs, 1.8, 0.1); return 0.18; },
  fern(c, G, t0, gs) { propNoise(c, G, t0, 'bandpass', 2400, 4200, 1.8, 0.11, 0.05 * gs, 1.05, 0.14); return 0.14; },
  mirror(c, G, t0, gs) { propPing(c, G, t0, 1480, 0.36, 0.055 * gs, 2.75, 0.34); return 0.42; },
  clock(c, G, t0, gs) {
    propKnock(c, G, t0, 920, 420, 0.032, 0.065 * gs, 0.12);
    propKnock(c, G, t0 + 0.13, 760, 360, 0.032, 0.055 * gs, 0.12);
    return 0.2;
  },
  skull(c, G, t0, gs) { propKnock(c, G, t0, 310, 195, 0.075, 0.078 * gs, 0.24); propNoise(c, G, t0, 'bandpass', 1050, 720, 3.8, 0.03, 0.05 * gs, 1.0, 0.15); return 0.14; },
  coffinbed(c, G, t0, gs) {
    propKnock(c, G, t0, 165, 92, 0.09, 0.075 * gs, 0.2);
    const creak = osc(c, 'sawtooth', 260, t0 + 0.04);
    sweep(creak.frequency, t0 + 0.04, 260, 180, 0.14);
    const cf = filter(c, 'bandpass', 580, t0 + 0.04, 6);
    const cg = gain(c, 1);
    env(cg.gain, t0 + 0.04, { peak: 0.032 * gs, a: 0.02, d: 0.12 });
    route(c, G, chain([creak, cf, cg]), 0.65, 0.22, 0);
    creak.start(t0 + 0.04); creak.stop(t0 + 0.2);
    return 0.24;
  },
  phone(c, G, t0, gs) {
    propPing(c, G, t0, 1280, 0.14, 0.052 * gs, 2.1, 0.2);
    propPing(c, G, t0 + 0.055, 1340, 0.14, 0.048 * gs, 2.1, 0.2);
    propNoise(c, G, t0 + 0.01, 'bandpass', 1800, 1200, 3.5, 0.04, 0.04 * gs, 1.2, 0.08);
    return 0.24;
  },
  bell(c, G, t0, gs) { propPing(c, G, t0, 880, 0.42, 0.068 * gs, 2.76, 0.36); return 0.46; },
  globe(c, G, t0, gs) { propPing(c, G, t0, 1680, 0.28, 0.05 * gs, 2.4, 0.3); propNoise(c, G, t0 + 0.02, 'highpass', 3600, 5200, 1.5, 0.12, 0.025 * gs, 1.2, 0.2); return 0.34; },
  birdcage(c, G, t0, gs) {
    propPing(c, G, t0, 1920, 0.16, 0.04 * gs, 1.9, 0.24);
    const ch = osc(c, 'sine', 1650, t0 + 0.04);
    sweep(ch.frequency, t0 + 0.04, 1650, 2320, 0.075);
    const cg = gain(c, 1);
    env(cg.gain, t0 + 0.04, { peak: 0.036 * gs, a: 0.008, d: 0.07 });
    route(c, G, chain([ch, cg]), 0.6, 0.26, 0.06);
    ch.start(t0 + 0.04); ch.stop(t0 + 0.14);
    return 0.22;
  },
  trophy(c, G, t0, gs) { propPing(c, G, t0, 740, 0.3, 0.06 * gs, 2.02, 0.3); propKnock(c, G, t0, 240, 160, 0.07, 0.035 * gs); return 0.34; },
  board(c, G, t0, gs) { propNoise(c, G, t0, 'bandpass', 1700, 2400, 2.8, 0.06, 0.05 * gs, 1.0, 0.12); propKnock(c, G, t0 + 0.02, 340, 250, 0.06, 0.05 * gs, 0.16); return 0.14; },
  urn(c, G, t0, gs) { propPing(c, G, t0, 420, 0.34, 0.062 * gs, 2.58, 0.34); return 0.38; },
  box(c, G, t0, gs) { propKnock(c, G, t0, 220, 118, 0.08, 0.07 * gs, 0.18); propNoise(c, G, t0 + 0.02, 'bandpass', 1100, 1650, 2.0, 0.07, 0.038 * gs, 0.9, 0.1); return 0.16; },
  plant(c, G, t0, gs) { propNoise(c, G, t0, 'bandpass', 2100, 3600, 1.6, 0.13, 0.052 * gs, 0.95, 0.14); return 0.16; },
  lantern(c, G, t0, gs) { propNoise(c, G, t0, 'bandpass', 1600, 820, 1.4, 0.11, 0.048 * gs, 0.9, 0.14); propPing(c, G, t0, 1120, 0.16, 0.038 * gs, 2.2, 0.22); return 0.2; },
  cauldron(c, G, t0, gs) {
    propKnock(c, G, t0, 220, 480, 0.08, 0.055 * gs, 0.2);
    propKnock(c, G, t0 + 0.075, 280, 610, 0.09, 0.048 * gs, 0.24);
    propNoise(c, G, t0 + 0.02, 'bandpass', 680, 980, 2.2, 0.16, 0.036 * gs, 0.7, 0.18);
    return 0.24;
  },
  jar(c, G, t0, gs) { propPing(c, G, t0, 1320, 0.26, 0.058 * gs, 2.62, 0.3); return 0.3; },
  hourglass(c, G, t0, gs) { propNoise(c, G, t0, 'highpass', 3400, 4800, 1.0, 0.22, 0.042 * gs, 1.15, 0.16); propKnock(c, G, t0, 460, 320, 0.04, 0.028 * gs); return 0.26; },
  headstone(c, G, t0, gs) { propKnock(c, G, t0, 180, 96, 0.095, 0.082 * gs, 0.26); propNoise(c, G, t0, 'bandpass', 620, 380, 3.0, 0.04, 0.048 * gs, 0.75, 0.16); return 0.16; },
  mousetrap(c, G, t0, gs) {
    propNoise(c, G, t0, 'highpass', 2200, 900, 1.8, 0.035, 0.09 * gs, 1.25, 0.08);
    propPing(c, G, t0 + 0.008, 620, 0.12, 0.045 * gs, 3.2, 0.14);
    propKnock(c, G, t0, 240, 110, 0.06, 0.075 * gs);
    return 0.16;
  },
  teacup(c, G, t0, gs) { propPing(c, G, t0, 1860, 0.2, 0.055 * gs, 2.48, 0.26); propPing(c, G, t0 + 0.07, 1980, 0.14, 0.028 * gs, 2.4, 0.2); return 0.25; }
};

export const PROP_FOLEY_KEYS = Object.freeze(Object.keys(PROP_FOLEY));

export function playPropFoley(kind, opts = {}) {
  if (state?.settings?.muted || !audioAllowed()) return null;
  const k = String(kind || '');
  const now = Date.now();
  const cooldown = Number.isFinite(opts.cooldownMs) ? opts.cooldownMs : PROP_FOLEY_COOLDOWN_MS;
  if (now - (lastPropAt.get(k) || 0) < cooldown) return null;
  const c = getCtx();
  if (!c || !voiceFree(c, opts.priority)) return null;
  lastPropAt.set(k, now);
  if (lastPropAt.size > 64) for (const [key, t] of lastPropAt) if (now - t > 10000) lastPropAt.delete(key);
  const G = graphFor(c);
  const t0 = c.currentTime + 0.004;
  const gs = Number.isFinite(opts.gainScale) ? Math.max(0.15, Math.min(1.4, opts.gainScale)) : 1;
  trace = { name: 'prop:' + (k || 'unknown'), nodes: [] };
  let duration = 0;
  try {
    const fn = Object.hasOwn(PROP_FOLEY, k) ? PROP_FOLEY[k] : null;
    if (fn) duration = fn(c, G, t0, gs) || 0.2;
    else { propKnock(c, G, t0, 260, 165, 0.08, 0.058 * gs, 0.18); duration = 0.14; }
  } finally {
    lastSound = { name: 'prop:' + (k || 'unknown'), at: t0, duration, nodes: trace.nodes, nodeCount: trace.nodes.length, ctxState: c.state };
    trace = null;
  }
  voices.push(t0 + duration);
  return lastSound;
}

// ---------- courtroom voices, gavel & cues ----------

const COURT_ROLE_VOICE = {
  judge: { f0: 112, f1: 360, f2: 880, wave: 'triangle', gain: 0.036 },
  bailiff: { f0: 410, f1: 720, f2: 1850, wave: 'triangle', gain: 0.028 },
  announcer: { f0: 165, f1: 480, f2: 1120, wave: 'triangle', gain: 0.032 },
  reporter: { f0: 360, f1: 680, f2: 1620, wave: 'triangle', gain: 0.026 },
  audience: { f0: 215, f1: 520, f2: 1200, wave: 'sine', gain: 0.024 },
  jury: { f0: 270, f1: 560, f2: 1320, wave: 'sine', gain: 0.024 },
  p: { f0: 320, f1: 640, f2: 1480, wave: 'triangle', gain: 0.026 },
  d: { f0: 260, f1: 540, f2: 1280, wave: 'triangle', gain: 0.026 },
  w: { f0: 295, f1: 600, f2: 1400, wave: 'triangle', gain: 0.026 },
  woodlouse: { f0: 330, f1: 690, f2: 1700, wave: 'triangle', gain: 0.026 },
  geoffrey2: { f0: 355, f1: 740, f2: 1780, wave: 'triangle', gain: 0.026 },
  moth: { f0: 440, f1: 800, f2: 1920, wave: 'sine', gain: 0.024 },
  lamp: { f0: 210, f1: 460, f2: 1080, wave: 'sine', gain: 0.026 },
  cat: { f0: 185, f1: 480, f2: 1180, wave: 'triangle', gain: 0.028 },
  ghost: { f0: 295, f1: 620, f2: 1420, wave: 'sine', gain: 0.024 },
  uncle: { f0: 138, f1: 390, f2: 940, wave: 'triangle', gain: 0.032 },
  raven: { f0: 220, f1: 520, f2: 1380, wave: 'triangle', gain: 0.028 },
  widow: { f0: 310, f1: 610, f2: 1460, wave: 'sine', gain: 0.026 },
  susan: { f0: 420, f1: 780, f2: 1860, wave: 'triangle', gain: 0.025 }
};

let lastCourtBlipAt = 0;
export function playCourtBlip(role, opts = {}) {
  if (state?.settings?.muted || !audioAllowed()) return null;
  const now = Date.now();
  if (now - lastCourtBlipAt < 80) return null;
  const c = getCtx();
  if (!c || !voiceFree(c)) return null;
  lastCourtBlipAt = now;
  const G = graphFor(c);
  const t0 = c.currentTime + 0.004;
  let spec = COURT_ROLE_VOICE[role] || COURT_ROLE_VOICE.p;
  if (opts.pet) {
    const vp = voiceProfile(opts.pet, { kind: opts.kind || 'tap' });
    spec = { f0: vp.f0, f1: vp.f1, f2: vp.f2, wave: vp.wave === 'sawtooth' ? 'triangle' : vp.wave, gain: 0.026 };
  }
  const f = vary(spec.f0 * rnd(0.93, 1.08), 18);
  addSyllable(c, G, t0, 0.048, f, f * rnd(0.95, 1.06), spec.f1, spec.f2, spec.wave, spec.gain, false);
  voices.push(t0 + 0.06);
  lastSound = { name: 'court:blip:' + String(role || 'p'), at: t0, duration: 0.06, nodes: ['osc:' + spec.wave], nodeCount: 1, ctxState: c.state };
  return lastSound;
}

export function playCourtGavel() {
  if (state?.settings?.muted || !audioAllowed()) return null;
  const c = getCtx();
  if (!c || !voiceFree(c, 'high')) return null;
  const G = graphFor(c);
  const t0 = c.currentTime + 0.004;
  trace = { name: 'court:gavel', nodes: [] };
  try {
    const body = osc(c, 'sine', 140, t0);
    sweep(body.frequency, t0, 140, 58, 0.14);
    const bg = gain(c, 1);
    env(bg.gain, t0, { peak: 0.28, a: 0.003, d: 0.15 });
    route(c, G, chain([body, bg]), 1, 0.22, 0);
    body.start(t0); body.stop(t0 + 0.19);
    propNoise(c, G, t0, 'bandpass', 520, 310, 2.2, 0.06, 0.16, 0.9, 0.2);
    // Subtle brass sound-block ring.
    propPing(c, G, t0 + 0.006, 1380, 0.14, 0.028, 2120 / 1380, 0.24);
  } finally {
    lastSound = { name: 'court:gavel', at: t0, duration: 0.24, nodes: trace.nodes, nodeCount: trace.nodes.length, ctxState: c.state };
    trace = null;
  }
  voices.push(t0 + 0.24);
  return lastSound;
}

export function playCourtCue(kind) {
  if (state?.settings?.muted || !audioAllowed()) return null;
  const c = getCtx();
  if (!c || !voiceFree(c)) return null;
  const G = graphFor(c);
  const t0 = c.currentTime + 0.004;
  const k = String(kind || 'witness');
  trace = { name: 'court:' + k, nodes: [] };
  let dur = 0.28;
  try {
    if (k === 'witness') {
      propPing(c, G, t0, 392, 0.26, 0.055, 2.0, 0.26);
      propPing(c, G, t0 + 0.09, 523.25, 0.34, 0.062, 2.0, 0.3);
      dur = 0.45;
    } else if (k === 'ad') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => propPing(c, G, t0 + i * 0.105, f, 0.22, 0.045, 2.0, 0.22));
      dur = 0.62;
    } else if (k === 'vote-agree') {
      propPing(c, G, t0, 659.25, 0.22, 0.055, 2.0, 0.28);
      dur = 0.26;
    } else if (k === 'vote-disagree') {
      propKnock(c, G, t0, 196, 138, 0.16, 0.075, 0.18);
      dur = 0.2;
    } else if (k === 'vote-absent') {
      const sigh = osc(c, 'sine', 240, t0);
      sweep(sigh.frequency, t0, 240, 150, 0.18);
      const sg = gain(c, 1);
      env(sg.gain, t0, { peak: 0.04, a: 0.02, d: 0.16 });
      route(c, G, chain([sigh, sg]), 0.65, 0.22, 0);
      sigh.start(t0); sigh.stop(t0 + 0.22);
      dur = 0.24;
    } else if (k === 'static') {
      propNoise(c, G, t0, 'bandpass', 1800, 3200, 0.8, 0.22, 0.06, 1.3, 0.12);
      propNoise(c, G, t0, 'highpass', 3600, 2200, 0.7, 0.18, 0.032, 1.1, 0.08);
      dur = 0.26;
    } else if (k === 'outburst') {
      propNoise(c, G, t0, 'bandpass', 720, 1380, 1.2, 0.26, 0.075, 0.85, 0.24);
      const st = osc(c, 'triangle', 185, t0);
      sweep(st.frequency, t0, 185, 110, 0.28);
      const sg = gain(c, 1);
      env(sg.gain, t0, { peak: 0.09, a: 0.008, d: 0.27 });
      route(c, G, chain([st, sg]), 0.85, 0.22, 0);
      st.start(t0); st.stop(t0 + 0.32);
      dur = 0.34;
    } else if (k === 'dark') {
      propNoise(c, G, t0, 'highpass', 2200, 1100, 1.5, 0.03, 0.07, 1.0, 0.1);
      const hum = osc(c, 'triangle', 150, t0 + 0.02);
      sweep(hum.frequency, t0 + 0.02, 150, 48, 0.42);
      const hg = gain(c, 1);
      env(hg.gain, t0 + 0.02, { peak: 0.08, a: 0.015, d: 0.38 });
      route(c, G, chain([hum, hg]), 0.9, 0.2, 0);
      hum.start(t0 + 0.02); hum.stop(t0 + 0.46);
      dur = 0.48;
    } else if (k === 'verdict') {
      // Warm gothic organ/brass chord.
      [146.83, 220, 261.63, 349.23].forEach((f, i) => {
        const lp = filter(c, 'lowpass', 1400, t0, 0.9);
        const o = osc(c, i < 2 ? 'triangle' : 'sine', vary(f, 4), t0);
        const g = gain(c, 1);
        env(g.gain, t0, { peak: i === 0 ? 0.07 : 0.048, a: 0.035, d: 0.55, sus: 0.25, r: 0.3 });
        route(c, G, chain([o, lp, g]), 0.78, 0.32, 0.08);
        o.start(t0); o.stop(t0 + 0.92);
      });
      dur = 0.9;
    } else if (k === 'gallery-gavel') {
      propKnock(c, G, t0, 190, 92, 0.08, 0.065, 0.18);
      dur = 0.14;
    } else if (k === 'gallery-gasp') {
      propNoise(c, G, t0, 'bandpass', 920, 1680, 1.8, 0.14, 0.042, 0.9, 0.18);
      dur = 0.18;
    } else if (k === 'gallery-laugh') {
      [420, 510].forEach((f, i) => propPing(c, G, t0 + i * 0.065, f, 0.12, 0.036, 1.5, 0.18));
      dur = 0.22;
    } else if (k === 'gallery-boo') {
      propKnock(c, G, t0, 165, 118, 0.16, 0.052, 0.18);
      dur = 0.2;
    } else {
      propPing(c, G, t0, 340, 0.14, 0.038, 1.5, 0.18);
      dur = 0.18;
    }
  } finally {
    lastSound = { name: 'court:' + k, at: t0, duration: dur, nodes: trace.nodes, nodeCount: trace.nodes.length, ctxState: c.state };
    trace = null;
  }
  voices.push(t0 + dur);
  return lastSound;
}

// ---------- tactile cabinet, wardrobe & puzzle audio ----------

let lastThudAt = 0;
export function playShelfThud(opts = {}) {
  if (state?.settings?.muted || !audioAllowed()) return null;
  const now = Date.now();
  if (now - lastThudAt < 120) return null;
  const c = getCtx();
  if (!c || !voiceFree(c)) return null;
  lastThudAt = now;
  const G = graphFor(c);
  const t0 = c.currentTime + 0.004;
  const swapped = !!opts.swapped;
  propKnock(c, G, t0, swapped ? 168 : 135, 68, 0.095, swapped ? 0.08 : 0.105, 0.14);
  propNoise(c, G, t0, 'bandpass', 360, 220, 2.0, 0.045, 0.05, 0.85, 0.1);
  if (swapped) propKnock(c, G, t0 + 0.055, 200, 110, 0.07, 0.055, 0.12);
  voices.push(t0 + 0.15);
  lastSound = { name: 'shelf:thud', at: t0, duration: 0.15, nodes: ['osc:triangle', 'noise'], nodeCount: 2, ctxState: c.state };
  return lastSound;
}

let lastLatchAt = 0;
export function playDrawerLatch(opening = true) {
  if (state?.settings?.muted || !audioAllowed()) return null;
  const now = Date.now();
  if (now - lastLatchAt < 180) return null;
  const c = getCtx();
  if (!c || !voiceFree(c)) return null;
  lastLatchAt = now;
  const G = graphFor(c);
  const t0 = c.currentTime + 0.004;
  if (opening) {
    propPing(c, G, t0, 1240, 0.075, 0.026, 1.8, 0.12);
    propNoise(c, G, t0 + 0.012, 'bandpass', 1600, 2500, 1.6, 0.075, 0.032, 1.05, 0.1);
  } else {
    propNoise(c, G, t0, 'bandpass', 2200, 1200, 1.6, 0.065, 0.028, 0.9, 0.08);
    propKnock(c, G, t0 + 0.02, 260, 150, 0.05, 0.034, 0.1);
  }
  voices.push(t0 + 0.12);
  lastSound = { name: opening ? 'drawer:open' : 'drawer:close', at: t0, duration: 0.12, nodes: ['noise'], nodeCount: 1, ctxState: c.state };
  return lastSound;
}

const ROOM_FURNITURE_KEYS = ['harp', 'scope', 'stove', 'basin', 'cabinet', 'alembic', 'jarcase', 'bier'];
export function playRoomFurniture(key) {
  if (state?.settings?.muted || !audioAllowed()) return null;
  const c = getCtx();
  if (!c || !voiceFree(c)) return null;
  const G = graphFor(c);
  const t0 = c.currentTime + 0.004;
  const k = String(key || '');
  trace = { name: 'furniture:' + k, nodes: [] };
  let dur = 0.42;
  try {
    if (k === 'harp') {
      [440, 554.37, 659.25, 880].forEach((f, i) => propPing(c, G, t0 + i * 0.075, f, 0.44, 0.06, 2.0, 0.34));
      dur = 0.7;
    } else if (k === 'scope') {
      propNoise(c, G, t0, 'bandpass', 900, 1500, 2.5, 0.12, 0.045, 0.9, 0.12);
      propPing(c, G, t0 + 0.06, 622.25, 0.24, 0.05, 2.5, 0.26);
      dur = 0.35;
    } else if (k === 'stove') {
      propKnock(c, G, t0, 160, 74, 0.1, 0.085, 0.2);
      propNoise(c, G, t0 + 0.015, 'lowpass', 760, 340, 1.0, 0.26, 0.06, 0.68, 0.18);
      dur = 0.32;
    } else if (k === 'basin') {
      propPing(c, G, t0, 880, 0.22, 0.05, 2.4, 0.28);
      propKnock(c, G, t0 + 0.05, 340, 680, 0.09, 0.048, 0.24);
      dur = 0.3;
    } else if (k === 'cabinet') {
      propKnock(c, G, t0, 220, 128, 0.08, 0.075, 0.18);
      propPing(c, G, t0 + 0.04, 440, 0.18, 0.036, 2.8, 0.22);
      dur = 0.26;
    } else if (k === 'alembic') {
      propPing(c, G, t0, 1260, 0.28, 0.046, 2.6, 0.3);
      propKnock(c, G, t0 + 0.06, 280, 560, 0.09, 0.05, 0.22);
      dur = 0.34;
    } else if (k === 'jarcase') {
      [1180, 1440, 1720].forEach((f, i) => propPing(c, G, t0 + i * 0.05, f, 0.2, 0.04, 2.4, 0.26));
      dur = 0.34;
    } else if (k === 'bier') {
      propKnock(c, G, t0, 130, 64, 0.16, 0.088, 0.28);
      propPing(c, G, t0 + 0.01, 293.66, 0.42, 0.046, 2.0, 0.34);
      dur = 0.48;
    } else {
      propKnock(c, G, t0, 260, 140, 0.1, 0.065, 0.18);
      dur = 0.18;
    }
  } finally {
    lastSound = { name: 'furniture:' + (ROOM_FURNITURE_KEYS.includes(k) ? k : 'other'), at: t0, duration: dur, nodes: trace.nodes, nodeCount: trace.nodes.length, ctxState: c.state };
    trace = null;
  }
  voices.push(t0 + dur);
  return lastSound;
}

export function playStoneTap(col = 0, kind = 'path') {
  if (state?.settings?.muted || !audioAllowed()) return null;
  const c = getCtx();
  if (!c || !voiceFree(c)) return null;
  const G = graphFor(c);
  const t0 = c.currentTime + 0.004;
  const base = kind === 'lights' ? 420 : kind === 'pairs' ? 370 : 320;
  const freq = base + Math.max(0, Math.min(8, Number(col) || 0)) * 68;
  propNoise(c, G, t0, 'highpass', 1800, 1200, 1.8, 0.022, 0.052, 1.1, 0.08);
  propKnock(c, G, t0, freq * 1.12, freq * 0.92, 0.075, 0.058, 0.16);
  propPing(c, G, t0, freq, 0.1, 0.026, kind === 'lights' ? 2.5 : 2.1, 0.18);
  voices.push(t0 + 0.13);
  lastSound = { name: 'puzzle:tap:' + kind, at: t0, duration: 0.13, nodes: ['noise', 'osc:triangle', 'osc:sine'], nodeCount: 3, ctxState: c.state };
  return lastSound;
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('shelflife:voice', e => {
    const opts = e?.detail?.opts && typeof e.detail.opts === 'object' ? e.detail.opts : undefined;
    playCreatureVoice(e?.detail?.pet, e?.detail?.kind, opts);
  });
}
