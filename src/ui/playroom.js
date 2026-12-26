import { challengeToday } from '../engine/arcade.js';
import { DAILY_SOULS } from '../content/daily.js';
import { initPuzzles } from './puzzles.js';
import { ARCADE_GAMES } from '../content/arcade.js';
import { arcadeState } from '../arcade-state.js';
import { renderPetSprite } from '../art/sprite.js';
import { playCardArt } from '../art/arcade-art.js';
import { escapadeView } from '../engine/escapades.js';
import { courtroomState } from '../court-state.js';
import { COURT_CASES } from '../content/court.js';
import { docketToday, DOCKET_SOULS } from '../engine/court.js';
import { castSvg } from '../art/court-cast.js';
import { playCreatureVoice } from '../audio/sound.js';

/* The Playroom: pick an accomplice, pick a game. Shelf Court, four arcade
   games and the expedition, each one tap from playing. */

import { esc } from '../esc.js';
export function initPlayroom(state, refresh, { social = null, sharedLive = null } = {}) {
  const veil = document.getElementById('playroomVeil');
  const cards = document.getElementById('activityCards');
  const resident = document.getElementById('playroomResident');
  const portrait = document.getElementById('playroomPortrait');
  const company = document.getElementById('playroomCompany');
  const empty = document.getElementById('playroomEmpty');
  const purpose = document.getElementById('playroomPurpose');
  let selected = '';
  const puzzles = initPuzzles(state, refresh, render, () => selected);

  function render() {
    const pet = state.pets.find(p => p.id === selected) || state.pets[0];
    selected = pet?.id || '';
    resident.replaceChildren(...state.pets.map(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; return o; }));
    resident.value = selected;
    puzzles.home(!!pet);
    company.hidden = !pet; empty.hidden = !!pet;
    portrait.replaceChildren();
    if (pet) portrait.appendChild(renderPetSprite(pet));
    const adventure = escapadeView(state).active, forUs = adventure && pet && adventure.petId === pet.id && !adventure.playDone;
    purpose.hidden = !forUs;
    if (forUs) purpose.innerHTML = '<b>' + esc(adventure.episode.title) + '</b> · ' + esc(adventure.approach.label) + '. The marked game moves our adventure on.';
    const best = arcadeState(state).best, wanted = forUs ? adventure.approach.activity : '';
    const daily = challengeToday(state);
    const badge = g => daily?.game===g.id ? (daily.claimed?' · Daily claimed':' · Daily +'+DAILY_SOULS) : '';
    const tables = sharedLive?.state?.()?.lobbies?.filter(l=>l.status==='open').length||0;
    const aired = Object.keys(courtroomState(state).best).length, docket = docketToday(state);
    cards.innerHTML = '<button type="button" class="activity-card play-card court-card' + (wanted === 'court' ? ' for-adventure' : '') + '" data-court style="--ar-accent:#F2C94C" ' + (pet ? '' : 'disabled') + ' aria-label="Shelf Court. ' + esc(pet?.name || 'A resident') + ' sues a shelf-mate on daytime television. ' + aired + ' of ' + COURT_CASES.length + ' episodes aired.' + (docket.done ? '' : ' Today’s docket is open.') + '">' +
        '<span class="court-card-judge" aria-hidden="true">' + castSvg('judge') + '</span><span class="activity-kind">Daytime TV · live' + (wanted === 'court' ? ' · for our adventure' : '') + '</span><strong>Shelf Court</strong><span class="activity-hook">' + esc(pet?.name || 'Your resident') + ' is suing a shelf-mate. You are the judge. The shelf is the jury. The audience is dead.</span>' +
        '<span class="activity-bottom"><span>' + aired + ' of ' + COURT_CASES.length + ' episodes aired' + (docket.done ? '' : ' · docket open, +' + DOCKET_SOULS) + '</span><b class="activity-action" aria-hidden="true">Roll tape</b></span></button>' +
      ARCADE_GAMES.map(g => '<button type="button" class="activity-card play-card' + (wanted === 'arcade:' + g.id ? ' for-adventure' : '') + '" data-game="' + g.id + '" style="--ar-accent:' + g.accent + '" ' + (pet ? '' : 'disabled') + ' aria-label="Play ' + esc(g.title) + badge(g) + '. ' + esc(g.hook) + ' Best ' + (best[g.id] || 0) + '.">' +
        '<span class="play-card-art" aria-hidden="true">' + playCardArt(g.id) + '</span><span class="activity-kind">' + esc(g.kind) + badge(g) + (wanted === 'arcade:' + g.id ? ' · for our adventure' : '') + '</span><strong>' + esc(g.title) + '</strong><span class="activity-hook">' + esc(g.hook) + '</span>' +
        '<span class="activity-bottom"><span>Best ' + (best[g.id] || 0) + '</span><b class="activity-action" aria-hidden="true">Play</b></span></button>').join('') +
      '<button type="button" class="activity-card play-card expedition-card' + (wanted === 'outing' ? ' for-adventure' : '') + '" data-activity="outing" style="--ar-accent:#7FD8C0" ' + (pet ? '' : 'disabled') + ' aria-label="Expeditions. Three stops beyond the shelf to recover parts for household projects.">' +
        '<span class="play-card-art is-wide" aria-hidden="true">' + playCardArt('outing') + '</span><span class="activity-kind">Adventure' + (wanted === 'outing' ? ' · for our adventure' : '') + '</span><strong>Expeditions</strong><span class="activity-hook">Three stops beyond the shelf. Bring back parts. Build something.</span>' +
        '<span class="activity-bottom"><span>' + (state.life?.outing ? 'Trip in progress' : (state.life?.outings || 0) + ' trips') + '</span><b class="activity-action" aria-hidden="true">' + (state.life?.outing ? 'Resume' : 'Go') + '</b></span></button>' +
      (social?.active?.() ? '<button type="button" class="activity-card play-card live-play-card" data-live-play style="--ar-accent:#B79CFF" ' + (pet ? '' : 'disabled') + ' aria-label="Live with friends. Synchronous Séance, Live Shelf Court with Jury Box, or Joint Expedition.">' +
        '<span class="activity-kind">Multiplayer · live</span><strong>Live with friends</strong><span class="activity-hook">Two-medium Séance, Live Shelf Court with a Jury Box, or a Joint Expedition.</span>' +
        '<span class="activity-bottom"><span>' + (tables?tables+' open '+(tables===1?'table':'tables'):'Real-time tables') + '</span><b class="activity-action" aria-hidden="true">Join</b></span></button>' : '');
  }
  function open() {
    if (document.querySelector('.veil.open')) return;
    render(); veil.classList.add('open');
    if (social?.active?.() && sharedLive?.ready?.()) sharedLive.loadOverview().then(()=>{
      const badge=cards.querySelector('[data-live-play] .activity-bottom span');
      const n=sharedLive.state().lobbies?.filter(l=>l.status==='open').length;
      if(badge && n) badge.textContent=n+' open '+(n===1?'table':'tables');
    }).catch(()=>{});
  }
  function close() { veil.classList.remove('open'); puzzles.home(!!state.pets.length); }
  document.getElementById('shelfPuzzles').addEventListener('click', () => {
    if (document.querySelector('.veil.open')) return;
    open();
    if (state.pets.length) puzzles.choose();
  });
  document.getElementById('shelfAdventure').addEventListener('click', () => {
    if (document.querySelector('.veil.open')) return;
    if (!state.pets.length) return open();
    window.dispatchEvent(new CustomEvent('shelflife:escapade'));
  });
  window.addEventListener('shelflife:state-replacing', close);
  document.getElementById('playroomBtn').addEventListener('click', open);
  document.getElementById('playroomClose').addEventListener('click', close);
  resident.addEventListener('change', () => {
    selected = resident.value;
    const picked = state.pets.find(p => p.id === selected);
    if (picked) playCreatureVoice(picked, 'tap', { gainScale: 0.72 });
    render();
  });
  veil.addEventListener('click', e => { if (e.target === veil) close(); });
  document.getElementById('playroomCreate').addEventListener('click', () => { close(); document.getElementById('newPetBtn').click(); });
  cards.addEventListener('click', e => {
    const card = e.target.closest('[data-game],[data-activity],[data-court],[data-live-play]');
    if (!card || card.disabled || !state.pets.some(p => p.id === selected)) return;
    close();
    if ('livePlay' in card.dataset) window.dispatchEvent(new CustomEvent('shelflife:live-play', { detail: { petId: selected } }));
    else if ('court' in card.dataset) window.dispatchEvent(new CustomEvent('shelflife:court', { detail: { petId: selected, caseId: docketToday(state).done ? undefined : docketToday(state).caseId } }));
    else if (card.dataset.game) window.dispatchEvent(new CustomEvent('shelflife:arcade', { detail: { game: card.dataset.game, petId: selected } }));
    else window.dispatchEvent(new CustomEvent('shelflife:activity', { detail: { action: 'outing', petId: selected } }));
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'p' && e.key !== 'P' || e.repeat || e.altKey || e.ctrlKey || e.metaKey ||
        e.target.closest?.('input,select,textarea,button,a,[contenteditable="true"]') ||
        document.querySelector('.veil.open,.tray.open')) return;
    e.preventDefault(); open();
  });
}
