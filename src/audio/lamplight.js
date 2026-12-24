// A wind-up waltz in D minor. The cabinet keeps its own time, in bars of six
// eighth notes. Long silent measures leave room for the residents and narrator.
import { audioAllowed, isMuted, kit, onMuteChange } from './sound.js';

const WALTZ = [
  [50,69,74,77,76,74], [45,64,72,69], [46,65,70,74,72], [41,60,69],
  [43,62,67,70,74], [45,64,73,76,79], [50,69,77,76,74], [],
  [53,72,81,79,77], [48,67,76,74], [46,65,74,77,81], [45,64,73],
  [43,62,70,69,67], [45,64,69,73,76], [38,57,65,69,74], [], [], [], [], [],
];
const BEAT = 0.362;
function music(context, bus) {
  let measure = 0;
  let next = context.currentTime + 0.045;
  function pluck(pitch, time, peak, decay) {
    const note = context.createOscillator();
    const amp = context.createGain();
    note.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(peak, time + 0.011);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    note.connect(amp).connect(bus);
    note.start(time);
    note.stop(time + decay);
  }
  function wind() {
    if (context.state === 'running') {
      // Skip missed beats on a stalled tab instead of building up a backlog.
      next = Math.max(next, context.currentTime + 0.02);
      if (next < context.currentTime + 0.25) {
        WALTZ[measure].forEach((pitch, beat) => {
          const at = next + beat * BEAT;
          pluck(pitch, at, beat === 0 ? 0.061 : 0.038, beat === 0 ? 2.75 : 1.52);
          pluck(pitch + 19, at, 0.008, 0.37);
        });
        next += BEAT * 6;
        measure = (measure + 1) % WALTZ.length;
      }
    }
    timer = setTimeout(wind, context.state === 'running'
      ? Math.max(100, (next - context.currentTime - 0.18) * 1000) : 500);
  }
  let timer;
  wind();
  return () => clearTimeout(timer);
}

// A draught through two window panes. Different playback rates avoid a
// conspicuous loop, with a slow sweep over the low band for a passing gust.
function windAndRain(context, bus) {
  const sources = [];
  for (const [center, rate, volume] of [[300, 0.53, 0.37], [2900, 0.89, 0.047]]) {
    const source = context.createBufferSource();
    source.buffer = kit.graphFor(context).noise;
    source.playbackRate.value = rate;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = center;
    filter.Q.value = 1.8;
    if (center === 300) {
      const gust = context.createOscillator(), swing = context.createGain();
      gust.frequency.value = 0.078;
      swing.gain.value = 116;
      gust.connect(swing).connect(filter.frequency);
      gust.start();
      sources.push(gust);
    }
    const amp = context.createGain();
    amp.gain.value = volume;
    source.connect(filter).connect(amp).connect(bus);
    source.start();
    sources.push(source);
  }
  return () => sources.forEach(node => node.stop(context.currentTime + 0.16));
}

export function initRoomAudio(preferences) {
  const players = { music, ambience: windAndRain };
  const active = new Map();
  function silence(key) {
    const playing = active.get(key);
    if (!playing) return;
    active.delete(key);
    const { bus, stop } = playing;
    bus.gain.setTargetAtTime(0, bus.context.currentTime, 0.023);
    stop();
    setTimeout(() => bus.disconnect(), 180);
  }
  function sync() {
    const allowed = !isMuted() && audioAllowed() && !document.querySelector('#arcadeVeil.open, #courtVeil.open');
    for (const [key, start] of Object.entries(players)) {
      if (!allowed || !preferences[key]) { silence(key); continue; }
      if (active.has(key)) continue;
      try {
        const context = kit.getCtx();
        if (!context) return;
        const bus = context.createGain();
        bus.gain.value = 0;
        bus.gain.setTargetAtTime(1, context.currentTime, 0.11);
        bus.connect(kit.graphFor(context).master);
        active.set(key, { bus, stop: start(context, bus) });
      } catch { /* Gameplay must still work when browser audio is unavailable. */ }
    }
  }
  onMuteChange(sync);
  window.addEventListener('pagehide', () => active.forEach((_, key) => silence(key)));
  window.addEventListener('pageshow', sync);
  window.addEventListener('shelflife:pause', () => active.forEach((_, key) => silence(key)));
  window.addEventListener('shelflife:resume', sync);
  window.addEventListener('shelflife:state-replaced', sync);
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('click', sync, { once: true });
  document.addEventListener('keydown', sync, { once: true });
  const observer = new MutationObserver(sync);
  document.querySelectorAll('#arcadeVeil, #courtVeil').forEach(el =>
    observer.observe(el, { attributes: true, attributeFilter: ['class'] }));
  sync();
  return sync;
}
