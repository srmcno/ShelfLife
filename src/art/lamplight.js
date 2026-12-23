import { initRoomAudio } from '../audio/lamplight.js';
import { isMuted, onMuteChange, playTone } from '../audio/sound.js';
import { glyph } from './mayhem-glyphs.js';

const DEVICE = 'shelflife.lamplight';
const controls = {
  music: ['musicBoxBtn', 'Music box waltz'],
  ambience: ['windowRainBtn', 'Wind and rain'],
  contrast: ['contrastBtn', 'Higher contrast'],
};
const trayIcons = {
  playroomBtn: 'door', shelfPuzzles: 'key', shelfAdventure: 'raven',
  helpBtn: 'book', almanacBtn: 'scroll', collectionsBtn: 'brooch', storeBtn: 'box',
  exchangeBtn: 'soul', decorBtn: 'lamp', incidentsBtn: 'ink', museumBtn: 'jar',
  postcardBtn: 'photo', cloudBtn: 'ghost', exportBtn: 'scroll', importBtn: 'book',
};

function windFurniture(event) {
  const piece = event.target.closest?.('button.piece');
  if (!piece || piece.disabled) return;
  const kind = piece.dataset.prop;
  if (kind && event.type === 'click') {
    const strike = { bell: 880, clock: 440, tub: 740, yarn: 165, bowl: 523, lamp: 330, candle: 293 };
    if (kind === 'musicbox') {
      for (const [index, pitch] of [440, 587, 698, 880].entries())
        setTimeout(() => playTone(pitch, { gain: 0.053, duration: 0.43 }), index * 115);
    } else playTone(strike[kind] || 246, { gain: 0.047, duration: 0.21, type: 'sine' });
  }
  if (event.type !== 'pointerdown' || !event.isPrimary || event.button !== 0 ||
      document.body.matches('.calm, [data-effects="light"]') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const art = piece.querySelector(kind ? 'svg' : '.sprite');
  if (!art?.animate) return;
  const rotation = kind === 'yarn' ? 25 : (kind ? 10 : 4);
  // Individual rotation leaves drag, position and idle transforms alone.
  art.animate([
    { rotate: '0deg' }, { rotate: -rotation + 'deg', offset: 0.22 },
    { rotate: rotation * 0.6 + 'deg', offset: 0.53 }, { rotate: '0deg' },
  ], { duration: 380, easing: 'ease-out' });
}

export function initLamplight() {
  const preferences = {};
  try {
    const saved = JSON.parse(localStorage.getItem(DEVICE));
    for (const key of Object.keys(controls)) preferences[key] = saved?.[key] === true;
  } catch { /* Blocked storage uses session defaults. */ }
  const syncAudio = initRoomAudio(preferences);
  function renderSettings() {
    document.body.classList.toggle('ink-contrast', Boolean(preferences.contrast));
    for (const [key, [id, name]] of Object.entries(controls)) {
      const button = document.getElementById(id);
      if (!button) continue;
      button.setAttribute('aria-pressed', String(!!preferences[key]));
      button.querySelector('small').textContent = !preferences[key] ? 'Off' :
        key !== 'contrast' && isMuted() ? 'On · Sound muted' : 'On';
      button.querySelector('span').textContent = name;
    }
  }
  for (const [key, [id]] of Object.entries(controls)) {
    document.getElementById(id)?.addEventListener('click', () => {
      preferences[key] = !preferences[key];
      try { localStorage.setItem(DEVICE, JSON.stringify(preferences)); } catch { /* session only */ }
      renderSettings();
      syncAudio();
    });
  }
  renderSettings();
  onMuteChange(renderSettings);
  window.addEventListener('shelflife:state-replaced', renderSettings);
  for (const button of document.querySelectorAll('#moreTray .tray-item')) {
    const icon = trayIcons[button.id || button.dataset.proxy];
    if (icon) button.querySelector('span')?.insertAdjacentHTML('afterbegin', glyph(icon, 'tray-emblem'));
  }
  const cabinet = document.getElementById('cabinet');
  cabinet.addEventListener('pointerdown', windFurniture, { passive: true });
  cabinet.addEventListener('click', windFurniture, true);
}
