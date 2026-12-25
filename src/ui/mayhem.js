import {
  accrueMayhem, nextEmergencyIn, describeEmergency, resolveEmergency, openCoffin, coffinCost, drawOmen,
  omenPending, todaysOmen, ensureChores, choreInfo, rankInfo, curioCount, onMayhem, CURIO_BY_ID, RARITY_BY_ID,
  queueCap, pokeDrawer, POKE_COST, commissionCost, commissionCurio, pityActive
} from '../engine/mayhem.js';
import { isTester } from '../access.js';
import { mayhemState } from '../mayhem-state.js';
import { CURIOS, RARITIES, RANKS, QUIET_LINES, OMENS } from '../content/mayhem.js';
import { SEASONS } from '../content/seasons.js';
import { COURT_BY_ID, docketToday, DOCKET_SOULS } from '../engine/court.js';
import { challengeToday } from '../engine/arcade.js';
import { ARCADE_BY_ID } from '../content/arcade.js';
import { DAILY_SOULS } from '../content/daily.js';
import { activeSeason, seasonProgress } from '../engine/seasons.js';
import { deskReveal } from '../engine/guide.js';
import { renderPetSprite } from '../art/sprite.js';
import { glyph } from '../art/mayhem-glyphs.js';
import { reactTo } from '../art/animator.js';
import { playAchievement, playPowerUp, playStar, playStomp, playFeud, playUnlock, playCreatureVoice } from '../audio/sound.js';
import { save } from '../state.js';
import { toast } from './toast.js';
import { nudgesAvailable, enableNudges, nudgePromptDue, notePrompted } from '../notify.js';
import { almanacTileHTML } from './almanac.js';
import { returnCardHTML } from './returns.js';
import { cabinetExtrasHTML, cabinetFrameClass } from './collections.js';
import { chapterAt, chapterHook } from '../engine/almanac.js';
import { activeTitle } from '../engine/collections.js';
import { titleText } from '../content/collections.js';
import { emptyState } from './fx.js';
import { esc } from '../esc.js';
import { everySecond } from '../scheduler.js';

/* The mayhem loop's surfaces: a souls counter in the top bar, an alarm strip
   over the cabinet, a small desk under the actions, and one sheet that shows an
   emergency, a coffin, the omen or the Cabinet of Curiosities. */

const byId = id => document.getElementById(id);
const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);
const clock = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const quiet = () => QUIET_LINES[Math.floor(Date.now() / 60000) % QUIET_LINES.length];

let S = null, refresh = () => {};
let view = null;           // what the sheet is showing
const veil = byId('mayhemVeil');
const sheet = byId('mayhemSheet');
const hud = byId('soulsHud');
const alertEl = byId('mayhemAlert');
const deskEl = byId('mayhemDesk');
const rankEl = byId('mayhemRankUp');
const marks = new WeakMap();

function setHTML(node, html) {
  if (!node || marks.get(node) === html) return;
  node.innerHTML = html;
  marks.set(node, html);
}

/* ---------------- top bar ---------------- */
function renderHud(state) {
  if (!hud) return;
  const m = mayhemState(state);
  hud.hidden = !state.pets.length && !m.lifetime;
  // Souls only. The household rank and its progress sit in the Cabinet's header.
  setHTML(hud, '<span class="souls-icon">' + glyph('soul') + '</span>' +
    '<span class="souls-count"><b>' + m.souls + '</b> <small>souls</small></span>');
  hud.setAttribute('aria-label', m.souls + ' souls. Open the Cabinet of Curiosities.');
}

/* ---------------- the alarm strip ---------------- */
function renderAlert(state, now = Date.now()) {
  if (!alertEl) return;
  const m = mayhemState(state);
  if (!state.pets.length) { alertEl.hidden = true; return; }
  alertEl.hidden = false;
  if (omenPending(state, now)) {
    setHTML(alertEl, '<button class="mh-alert omen" type="button" data-mh="omen"><span class="mh-siren">' + glyph('eye') + '</span>' +
      '<span class="mh-alert-text"><b>Tonight’s omen is face down</b><span>Turn it over. The house has been waiting all day to tell you something.</span></span><span class="mh-alert-go">Reveal</span></button>');
    return;
  }
  const first = m.queue.map(entry => describeEmergency(state, entry)).find(Boolean);
  if (first) {
    const n = m.queue.length;
    setHTML(alertEl, '<button class="mh-alert hot" type="button" data-mh="emergency"><span class="mh-siren">' + glyph(first.template.art) + '</span>' +
      '<span class="mh-alert-text"><b>' + (n > 1 ? n + ' emergencies' : 'Emergency') + '</b><span>' + esc(first.title) + '</span></span><span class="mh-alert-go">Deal with it</span></button>');
    return;
  }
  const wait = nextEmergencyIn(state, now);
  setHTML(alertEl, '<button class="mh-alert calm" type="button" data-mh="quiet"><span class="mh-siren">' + glyph('candle') + '</span><span class="mh-alert-text"><b>' + esc(quiet()) + '</b>' +
    '<span>Next disaster in <b data-countdown>' + clock(wait) + '</b></span></span><span class="mh-alert-go">Poke the drawer</span></button>');
}

/* ---------------- pets in trouble ---------------- */
function markTrouble(state) {
  const trouble = new Set(mayhemState(state).queue.flatMap(q => [q.a, q.b]).filter(Boolean));
  document.querySelectorAll('#cabinet .pet[data-id]').forEach(el => el.classList.toggle('mh-trouble', trouble.has(el.dataset.id)));
}

/* ---------------- the desk ---------------- */
function renderDesk(state, now = Date.now()) {
  if (!deskEl) return;
  if (!state.pets.length) { deskEl.hidden = true; return; }
  deskEl.hidden = false;
  const m = mayhemState(state);
  const omen = todaysOmen(state, now);
  const chores = ensureChores(state, now);
  const cost = coffinCost(state, now);
  const owned = isTester(state) ? CURIOS.length : curioCount(state);
  const done = chores.list.filter(c => c.done).length;
  const omenTile = omen
    ? '<button class="mh-tile mh-omen-tile" type="button" data-mh="omen-view"><span class="mh-tile-kicker">Tonight’s omen · night ' + m.omen.streak + '</span><b>' + esc(omen.name) + '</b><small>' + esc(omen.line.split('.')[0]) + '.</small></button>'
    : '<button class="mh-tile mh-omen-tile pending" type="button" data-mh="omen"><span class="mh-tile-kicker">Tonight’s omen</span><b>Face down</b><small>Turn it over for free souls.</small></button>';
  const choreRows = chores.list.map(entry => {
    const c = choreInfo(entry); if (!c) return '';
    return '<li class="' + (c.done ? 'done' : '') + '"><span class="mh-check" aria-hidden="true">' + (c.done ? '✓' : '') + '</span><span>' + esc(c.label) + '<small>' + esc(c.line) + '</small></span><em>' + c.have + '/' + c.need + '</em></li>';
  }).join('');
  const choresTile = '<div class="mh-tile mh-chores"><span class="mh-tile-kicker">Unholy chores · ' + done + '/3' + (chores.bonus ? ' · coffin claimed' : ' · all 3 = free curio') + '</span><ul>' + choreRows + '</ul></div>';
  const short = Math.max(0, cost - m.souls);
  const coffinTile = '<button class="mh-tile mh-coffin-tile" type="button" data-mh="coffin"' + (short ? ' aria-disabled="true"' : '') + '><span class="mh-coffin-art">' + glyph('coffin') + '</span><span><span class="mh-tile-kicker">Open a coffin</span><b>' + cost + ' souls</b><small>' + (short ? short + ' more souls needed' : 'Something inside is knocking') + '</small></span></button>';
  const cabinetTile = '<button class="mh-tile mh-cabinet-tile" type="button" data-mh="cabinet"><span class="mh-tile-kicker">Cabinet of Curiosities</span><b>' + owned + ' / ' + CURIOS.length + '</b><span class="mh-meter"><i style="width:' + Math.round(owned / CURIOS.length * 100) + '%"></i></span><small>' + esc(rankInfo(state).rank.title) + '</small></button>';
  const season = activeSeason(now);
  const seasonStrip = season ? (p => '<div class="mh-season"><b>' + esc(season.name) + '</b><span>' + esc(season.blurb) + ' Some coffins hold something seasonal (' + p.owned + '/' + p.total + '). Until ' + season.to[1] + ' ' + MONTHS[season.to[0]] + '.</span></div>')(seasonProgress(m, season)) : '';
  const docket = docketToday(state, now), ch = challengeToday(state, now), docketCase = COURT_BY_ID[docket.caseId];
  const todayRow = (kind, done, title, detail, extra = '') => '<button type="button" class="mh-today-row' + (done ? ' done' : '') + '" data-mh-today="' + kind + '"' + extra + '><span class="mh-check" aria-hidden="true">' + (done ? '✓' : '') + '</span><span><b>' + esc(title) + '</b><small>' + esc(detail) + '</small></span></button>';
  const todayTile = docketCase && ch
    ? '<div class="mh-tile mh-today"><span class="mh-tile-kicker">Today in the Playroom</span>' +
      todayRow('court', docket.done, 'Shelf Court docket', docketCase.title + (docket.done ? ' · filed' : ' · +' + DOCKET_SOULS + ' souls')) +
      todayRow('arcade', ch.claimed, 'Arcade challenge', ARCADE_BY_ID[ch.game].title + ': ' + ch.mod.title + (ch.claimed ? ' · done' : ' · +' + DAILY_SOULS + ' souls'), ' data-mh-game="' + ch.game + '"') + '</div>'
    : '';
  // A new household sees the desk grow over its first days (engine/guide.js).
  // Established ones see all of it.
  const reveal = deskReveal(state, now);
  const teaser = reveal.teaser ? '<p class="mh-tile mh-teaser">' + esc(reveal.teaser) + '</p>' : '';
  setHTML(deskEl, returnCardHTML(state) + (reveal.today ? almanacTileHTML(state, now) : '') + (reveal.season ? seasonStrip : '') + (reveal.omen ? omenTile : '') + (reveal.chores ? choresTile : '') + (reveal.coffin ? coffinTile : '') + (reveal.today ? todayTile : '') + (reveal.cabinet ? cabinetTile : '') + teaser);
}

// The count of waiting disasters follows you: onto the Shelf tab, into the
// browser tab title and, for an installed app, onto its icon.
const baseTitle = document.title;
function renderBadges(state) {
  const n = state.pets.length ? mayhemState(state).queue.length : 0;
  const badge = byId('shelfBadge');
  if (badge) { badge.hidden = !n; badge.textContent = n ? String(n) : ''; }
  // The badge itself is decoration. The tab keeps its plain name ("Shelf") and describes what the badge counts.
  const note = byId('shelfBadgeSr');
  const words = n ? n + (n === 1 ? ' emergency waiting' : ' emergencies waiting') : '';
  if (note && note.textContent !== words) note.textContent = words;
  const title = n ? '(' + n + ') ' + baseTitle : baseTitle;
  if (document.title !== title) document.title = title;
  try { if (n) navigator.setAppBadge?.(n)?.catch?.(() => {}); else navigator.clearAppBadge?.()?.catch?.(() => {}); } catch { /* badges are optional */ }
}

export function renderMayhem(state) {
  if (!state) return;
  S = state;
  renderBadges(state);
  renderHud(state);
  renderAlert(state);
  renderDesk(state);
  markTrouble(state);
}

/* ---------------- the sheet ---------------- */
let pendingAudioTimers = [];
function queueAudio(fn, ms) {
  const id = setTimeout(() => {
    pendingAudioTimers = pendingAudioTimers.filter(t => t !== id);
    if (!veil.classList.contains('open')) return;
    fn();
  }, ms);
  pendingAudioTimers.push(id);
}
function clearPendingAudio() {
  pendingAudioTimers.forEach(clearTimeout);
  pendingAudioTimers = [];
}
function open() { if (!veil.classList.contains('open')) veil.classList.add('open'); }
function close() { clearPendingAudio(); veil.classList.remove('open'); view = null; sheet.className = 'sheet mh-sheet'; refresh(); }
function head(kicker, title, closeLabel = 'Close') {
  return '<div class="sheet-head"><div><span class="eyebrow">' + esc(kicker) + '</span><h2>' + esc(title) + '</h2></div><button class="btn btn-ghost btn-sm" type="button" data-mh="close">' + esc(closeLabel) + '</button></div>';
}
function sprite(pet, cls) {
  const holder = document.createElement('div');
  holder.className = 'mh-actor ' + cls;
  const s = renderPetSprite(pet);
  s.classList.add('sl-mood-content');
  holder.appendChild(s);
  return holder;
}

function showEmergency(state) {
  const m = mayhemState(state);
  const info = m.queue.map(entry => describeEmergency(state, entry)).find(Boolean);
  if (!info) { showQuiet(state); return; }
  view = { mode: 'emergency', uid: info.entry.uid };
  const index = m.queue.indexOf(info.entry) + 1;
  sheet.className = 'sheet mh-sheet mh-emergency';
  sheet.innerHTML = head('Emergency ' + index + ' of ' + m.queue.length, 'Something has happened', 'Later') +
    '<div class="mh-card"><div class="mh-scene"><div class="mh-prop">' + glyph(info.template.art) + '</div></div>' +
    '<h3 class="mh-title">' + esc(info.title) + '</h3>' +
    '<div class="mh-choices">' + info.choices.map((label, i) => '<button class="mh-choice" type="button" data-choice="' + i + '" aria-describedby="mhOdds' + i + '"><span>' + (i ? 'B' : 'A') + '</span><span class="mh-choice-text">' + esc(label) + '</span><em class="mh-odds-tag odds-' + info.odds[i].level + '" id="mhOdds' + i + '">' + esc(info.odds[i].label) + '</em></button>').join('') +
    (info.intervention ? '<button class="mh-choice mh-choice-curio" type="button" data-choice="2" aria-describedby="mhOdds2"><span>C</span><span class="mh-choice-text">' + esc(info.intervention.label) + '</span><em class="mh-odds-tag odds-0" id="mhOdds2">+' + info.intervention.bonus + ' bonus</em></button>' : '') + '</div>' +
    '<p class="mh-fineprint">Every choice pays souls. Who is involved changes the odds: menace makes things worse, a strong bond turns them aside.</p></div>';
  const scene = sheet.querySelector('.mh-scene');
  scene.prepend(sprite(info.a, 'mh-actor-a'));
  if (info.b) scene.appendChild(sprite(info.b, 'mh-actor-b'));
  scene.classList.toggle('pair', !!info.b);
  window.dispatchEvent(new CustomEvent('shelflife:emergency', { detail: { info, sheet } })); // a friend's hex adds its extras (ui/mischief.js)
  playCreatureVoice(info.a, 'fuss', { gainScale: 0.7 });
  open();
  sheet.querySelector('.mh-choice')?.focus({ preventScroll: true });
}

function showQuiet(state) {
  view = { mode: 'quiet' };
  sheet.className = 'sheet mh-sheet';
  const souls = mayhemState(state).souls;
  sheet.innerHTML = head('All clear', 'Nothing is on fire') + '<p class="mh-quiet">' + esc(quiet()) + '</p><p class="mh-quiet">Next disaster in <b data-countdown>' + clock(nextEmergencyIn(state)) + '</b>. Up to ' + queueCap(state) + ' can pile up while you are away.</p>' +
    '<div class="mh-next"><button class="btn btn-primary" type="button" data-mh="poke"' + (souls < POKE_COST ? ' disabled' : '') + '>Poke the drawer · ' + POKE_COST + ' souls</button><button class="btn btn-ghost" type="button" data-mh="cabinet">Cabinet</button></div>' +
    '<p class="mh-coffin-note">Something in there is always willing to start trouble. It charges.</p>';
  open();
}

function rewardList(result) {
  const items = [];
  if (result.souls) items.push('<li class="souls">' + glyph('soul') + '+' + result.souls + ' souls</li>');
  if (result.trust) items.push('<li class="good">' + esc(result.a.name) + ' trusts you a little more</li>');
  if (result.grudge) items.push('<li class="bad">' + esc(result.grudge) + ' is holding a grudge</li>');
  if (result.fallout) items.push('<li class="bad">' + esc(result.fallout.name) + ' ' + ({ food: 'needs feeding now', fuss: 'needs some attention now', clean: 'needs a wash now' })[result.fallout.need] + '</li>');
  (result.chores || []).forEach(c => { if (c.chore) items.push('<li class="souls">Chore done: ' + esc(c.chore.label) + ' · +' + c.souls + '</li>'); else if (c.bonus) items.push('<li class="good">All chores done. A free curio.</li>'); });
  return items.length ? '<ul class="mh-rewards">' + items.join('') + '</ul>' : '';
}

// A line of the running chapter's flavour under the result: always in a flagship chapter, now and then in the rest.
function chapterHookHTML(uid, result) {
  const line = chapterHook(chapterAt(Date.now()), uid, result.a && result.a.name, result.b && result.b.name);
  return line ? '<p class="alm-hook">' + esc(line) + '</p>' : '';
}

function curioCard(roll, extra = '') {
  const rarity = roll.rarity || RARITY_BY_ID[roll.curio.rarity];
  return '<div class="mh-curio-card rarity-' + rarity.id + (roll.duplicate ? ' duplicate' : ' fresh') + '">' +
    '<span class="mh-curio-flag">' + (roll.duplicate ? 'Duplicate · +' + roll.refund + ' souls' : 'New curio') + '</span>' +
    '<span class="mh-curio-art">' + glyph(roll.curio.glyph) + '</span>' +
    '<span class="mh-rarity">' + esc(rarity.label) + '</span><b>' + esc(roll.curio.name) + '</b><p>' + esc(roll.curio.text) + '</p>' +
    (roll.quip ? '<small>' + esc(roll.quip) + '</small>' : '') + extra + '</div>';
}

function choose(state, index) {
  if (!view || view.mode !== 'emergency') return;
  const uid = view.uid;
  const result = resolveEmergency(state, uid, index);
  if (!result) { showEmergency(state); return; }
  save();
  view = { mode: 'result' };
  const left = mayhemState(state).queue.length;
  const card = sheet.querySelector('.mh-card');
  sheet.querySelector('.sheet-head .eyebrow').textContent = 'You chose: ' + result.choice;
  sheet.querySelector('.sheet-head [data-mh="close"]').textContent = 'Close';
  card.classList.add('resolved', 'tone-' + result.tone);
  card.querySelector('.mh-choices').outerHTML = '<div class="mh-outcome"><div class="mh-stamp tone-' + result.tone + '">' + esc(result.stamp) + '</div>' +
    '<p class="mh-text">' + esc(result.text) + '</p>' + chapterHookHTML(uid, result) + rewardList(result) +
    (result.curio ? '<div class="mh-drop"><span class="mh-drop-kicker">Something was left behind</span>' + curioCard(result.curio) + '</div>' : '') +
    (nudgePromptDue(state) ? (notePrompted(), '<p class="mh-nudge"><span>Want a nudge when something goes wrong on the shelf?</span><button class="btn btn-sm" type="button" data-mh="nudge">Yes, nudge me</button><button class="btn btn-ghost btn-sm" type="button" data-mh="nudge-no">Not now</button></p>') : '') +
    '<div class="mh-next">' + (left ? '<button class="btn btn-primary" type="button" data-mh="emergency">Next emergency <small>(' + left + ' left)</small></button>' : mayhemState(state).souls >= POKE_COST ? '<button class="btn btn-primary" type="button" data-mh="poke">Poke the drawer · ' + POKE_COST + '</button><button class="btn" type="button" data-mh="close">Back to the shelf</button>' : '<button class="btn btn-primary" type="button" data-mh="close">Back to the shelf</button>') +
    '<button class="btn btn-ghost" type="button" data-mh="cabinet">Cabinet</button></div></div>';
  card.querySelector('.mh-fineprint')?.remove();
  window.dispatchEvent(new CustomEvent('shelflife:emergency-result', { detail: { result, card } }));
  (result.tone === 'bad' ? playFeud : result.tone === 'good' ? playStar : playStomp)();
  if (result.a) queueAudio(() => { if (S === state) playCreatureVoice(result.a, result.tone === 'bad' ? (result.grudge ? 'furious' : 'annoyed') : result.tone === 'good' ? (result.trust ? 'purr' : 'happy') : 'fuss', { gainScale: 0.78 }); }, 220);
  if (result.curio && !result.curio.duplicate) queueAudio(() => { if (S === state) playUnlock(); }, 450);
  card.querySelectorAll('.mh-actor').forEach(el => el.classList.add(result.tone === 'bad' ? 'recoil' : 'bounce'));
  reactTo(result.a.id, result.tone === 'bad' ? 'food' : 'fuss');
  sheet.querySelector('.mh-next .btn')?.focus({ preventScroll: true });
  refresh();
}

function showCoffin(state) {
  const cost = coffinCost(state), m = mayhemState(state);
  view = { mode: 'coffin' };
  sheet.className = 'sheet mh-sheet mh-coffin';
  const short = cost - m.souls;
  sheet.innerHTML = head('The undertaker’s back room', 'Open a coffin') +
    '<div class="mh-coffin-stage"><button class="mh-coffin-box" type="button" data-mh="pry"' + (short > 0 ? ' disabled' : '') + ' aria-label="Pry the coffin open for ' + cost + ' souls">' + glyph('coffin') + '</button></div>' +
    '<p class="mh-coffin-note">' + (short > 0 ? 'You need ' + short + ' more souls. Deal with a few emergencies. Someone always digs something up.' : 'Tap the coffin to pry it open. <b>' + cost + ' souls.</b> You have ' + m.souls + '.') + '</p>' +
    (pityActive(state) ? '<p class="mh-coffin-note mh-heavy">This one is heavier than the others. Something old is in there, and it has waited long enough.</p>' : '') +
    '<p class="mh-odds">' + RARITIES.map(r => '<span class="rarity-' + r.id + '">' + esc(r.label) + '</span>').join(' · ') + (activeSeason() ? ' · <span class="rarity-season">Seasonal</span>' : '') + '</p>';
  open();
  sheet.querySelector('.mh-coffin-box:not([disabled])')?.focus({ preventScroll: true });
}

function pry(state) {
  const box = sheet.querySelector('.mh-coffin-box');
  if (!box || box.dataset.opening) return;
  const result = openCoffin(state);
  if (!result) { showCoffin(state); return; }
  save();
  box.dataset.opening = '1';
  box.dataset.leak = result.rarity?.id || 'common';
  box.classList.add('shaking');
  playStomp();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => {
    const m = mayhemState(state), cost = coffinCost(state);
    const again = m.souls >= cost;
    sheet.querySelector('.mh-coffin-stage').innerHTML = curioCard(result);
    sheet.querySelector('.mh-coffin-note').innerHTML = '<span class="mh-next"><button class="btn btn-primary" type="button" data-mh="coffin"' + (again ? '' : ' disabled') + '>' + (again ? 'Open another · ' + cost : 'Need ' + (cost - m.souls) + ' more souls') + '</button><button class="btn btn-ghost" type="button" data-mh="cabinet">See the cabinet</button></span>';
    (['cursed', 'unholy', 'rare'].includes(result.rarity.id) ? playAchievement : result.duplicate ? playStar : playUnlock)();
    if (state.pets.length) queueAudio(() => { if (S === state && state.pets[0]) playCreatureVoice(state.pets[0], ['cursed', 'unholy', 'rare'].includes(result.rarity.id) ? 'happy' : 'tap', { gainScale: 0.68 }); }, 240);
    sheet.querySelector('.mh-next .btn')?.focus({ preventScroll: true });
    refresh();
  }, reduce ? 60 : 900);
}

function showOmen(state, revealed = null) {
  view = { mode: 'omen' };
  sheet.className = 'sheet mh-sheet mh-omen';
  const omen = revealed?.omen || todaysOmen(state);
  if (!omen) {
    sheet.innerHTML = head('Once a night', 'Tonight’s omen') +
      '<div class="mh-tarot-stage"><button class="mh-tarot" type="button" data-mh="flip" aria-label="Turn the omen over"><span class="mh-tarot-back">' + glyph('eye') + '</span></button></div>' +
      '<p class="mh-coffin-note">Turn it over. Come back tomorrow night for another. Nights in a row pay more.</p>' +
      '<button class="mh-gloss-link" type="button" data-gloss="omen">What is an omen?</button>';
    open();
    sheet.querySelector('.mh-tarot')?.focus({ preventScroll: true });
    return;
  }
  const m = mayhemState(state);
  sheet.innerHTML = head('Night ' + m.omen.streak + (m.omen.streak > 1 ? ' in a row' : ''), 'Tonight’s omen') +
    '<div class="mh-tarot-stage"><div class="mh-tarot face' + (revealed ? ' flipping' : '') + '"><span class="mh-tarot-face"><span class="mh-tarot-art">' + glyph(omenGlyph(omen.id)) + '</span><b>' + esc(omen.name) + '</b></span></div></div>' +
    '<p class="mh-omen-line">' + esc(omen.line) + '</p>' +
    (revealed ? '<ul class="mh-rewards"><li class="souls">' + glyph('soul') + '+' + revealed.gift + ' souls for showing up</li>' + (revealed.shrineBonus > 0 ? '<li class="good">Parlour Shrine bonus: +' + revealed.shrineBonus + ' mystic souls from your candlelit shrine.</li>' : '') + (revealed.graceUsed ? '<li class="good">The candle guttered while you were away. It held. One missed night is forgiven, and you get another after the next seventh night.</li>' : '') + (revealed.freezeUsed ? '<li class="good">A freeze saved your streak. You missed a night, and the candle was held for you.</li>' : '') + (m.omen.streak < 7 ? '<li>Night ' + m.omen.streak + ' of 7. The seventh night leaves something rare on the step.</li>' : '') + '</ul>' : '') +
    (revealed?.bonus ? '<div class="mh-drop"><span class="mh-drop-kicker">Seven nights. Something was left on the step.</span>' + curioCard(revealed.bonus) + '</div>' : '') +
    '<div class="mh-next"><button class="btn btn-primary" type="button" data-mh="' + (mayhemState(state).queue.length ? 'emergency' : 'close') + '">' + (mayhemState(state).queue.length ? 'See what went wrong' : 'Back to the shelf') + '</button></div>' +
    '<button class="mh-gloss-link" type="button" data-gloss="omen">What is an omen?</button>';
  open();
  sheet.querySelector('.mh-next .btn')?.focus({ preventScroll: true });
}
function omenGlyph(id) {
  return ({ 'wet-hand': 'hand', 'hanged-spoon': 'spoon', 'open-coffin': 'coffin', 'many-eyes': 'eye', 'crowded-grave': 'grave', 'patient-worm': 'bug', 'smiling-moon': 'glow', 'second-shadow': 'shadow', 'tolling-bell': 'clock', 'hungry-house': 'door' })[id] || OMENS.find(o => o.id === id)?.glyph || 'skull';
}
function flip(state) {
  const result = drawOmen(state);
  if (!result) { showOmen(state); return; }
  save();
  playPowerUp();
  showOmen(state, result);
  refresh();
}

function showCabinet(state) {
  view = { mode: 'cabinet' };
  const m = mayhemState(state), info = rankInfo(state);
  // Display copies never become currency, rewards or trade stock.
  const itemsOwned = isTester(state) ? Object.fromEntries([...CURIOS,...SEASONS.flatMap(s => s.curios)].map(c => [c.id,m.curios[c.id] || 1])) : m.curios;
  sheet.className = 'sheet mh-sheet mh-cabinet ' + cabinetFrameClass(state);
  const ladder = RANKS.slice(0, Math.max(12, info.index + 2)).map((rank, i) => '<li class="' + (i < info.index ? 'past' : i === info.index ? 'now' : 'future') + '"><b>' + (i <= info.index + 1 ? esc(rank.title) : '???') + '</b><small>' + rank.at + '</small></li>').join('');
  const groups = RARITIES.map(r => {
    const items = CURIOS.filter(c => c.rarity === r.id).map(c => {
      const n = itemsOwned[c.id] || 0;
      return n
        ? '<button class="mh-shelf-item rarity-' + r.id + '" type="button" data-curio="' + c.id + '"><span class="mh-curio-art">' + glyph(c.glyph) + '</span><b>' + esc(c.name) + '</b>' + (n > 1 ? '<em>×' + n + '</em>' : '') + '</button>'
        : '<button class="mh-shelf-item missing rarity-' + r.id + '" type="button" data-order="' + c.id + '" aria-label="A missing ' + esc(r.label.toLowerCase()) + ' curio. Special order for ' + commissionCost(c.id) + ' souls."><span class="mh-curio-art">' + glyph(c.glyph) + '</span><b>???</b></button>';
    }).join('');
    const have = CURIOS.filter(c => c.rarity === r.id && itemsOwned[c.id]).length, total = CURIOS.filter(c => c.rarity === r.id).length;
    return '<section class="mh-shelf-group"><h3 class="rarity-' + r.id + '">' + esc(r.label) + ' <small>' + have + '/' + total + '</small></h3><div class="mh-shelf-grid">' + items + '</div></section>';
  }).join('');
  const nowSeason = activeSeason();
  const seasonGroups = SEASONS.map(season => {
    const live = nowSeason === season, p = seasonProgress({curios:itemsOwned}, season);
    if (!live && !p.owned) return '';
    const items = season.curios.map(c => itemsOwned[c.id]
      ? '<button class="mh-shelf-item rarity-season" type="button" data-curio="' + c.id + '"><span class="mh-curio-art">' + glyph(c.glyph) + '</span><b>' + esc(c.name) + '</b>' + (itemsOwned[c.id] > 1 ? '<em>×' + itemsOwned[c.id] + '</em>' : '') + '</button>'
      : '<span class="mh-shelf-item missing rarity-season"><span class="mh-curio-art">' + glyph(c.glyph) + '</span><b>???</b></span>').join('');
    return '<section class="mh-shelf-group"><h3 class="rarity-season">' + esc(season.name) + ' <small>' + p.owned + '/' + p.total + '</small></h3>' +
      '<p class="mh-season-note">' + (live ? 'In season now. Some coffins hold these.' : 'Out of season. They return every year.') + '</p><div class="mh-shelf-grid">' + items + '</div></section>';
  }).join('');
  const log = m.log.slice(0, 6).map(entry => '<li class="tone-' + entry.tone + '"><span class="mh-mini-stamp">' + esc(entry.stamp) + '</span><span><b>' + esc(entry.title) + '</b> ' + esc(entry.text) + '</span></li>').join('');
  const climb = info.next ? info.rank.title + '. ' + info.toNext + ' souls to ' + info.next.title + '.' : info.rank.title + '. Nowhere left to climb.';
  sheet.innerHTML = head(climb, 'Cabinet of Curiosities') +
    '<section class="mh-rank-card"><span class="mh-tile-kicker">The neighbours call this house</span><h3>' + esc(info.rank.title) + '</h3><p>' + esc(info.rank.line) + '</p>' + (activeTitle(state) ? '<p class="mh-wears">Wearing the title: ' + esc(titleText(activeTitle(state))) + '</p>' : '') +
    '<span class="mh-meter big"><i style="width:' + Math.round(info.progress * 100) + '%"></i></span>' +
    '<small>' + (info.next ? info.toNext + ' more souls until the neighbours start saying “' + esc(info.next.title) + '”' : 'There is nothing worse they can call you. Well done.') + '</small>' +
    '<ol class="mh-ladder">' + ladder + '</ol>' +
    '<p class="mh-stats">' + plural(m.resolved, 'emergency', 'emergencies') + ' survived · ' + plural(m.coffins, 'coffin') + ' opened · ' + m.souls + ' souls in hand · ' + m.lifetime + ' earned in this house</p>' +
    '<button class="mh-gloss-link" type="button" data-gloss="souls">What are souls?</button></section>' +
    '<div class="mh-cabinet-actions"><button class="btn btn-primary" type="button" data-mh="coffin">Open a coffin · ' + coffinCost(state) + '</button>' + (m.queue.length ? '<button class="btn" type="button" data-mh="emergency">' + plural(m.queue.length, 'emergency', 'emergencies') + ' waiting</button>' : '') + '</div>' +
    '<div class="mh-curio-detail" id="mhCurioDetail" hidden></div>' +
    (Object.values(itemsOwned).some(count => count > 0) ? '' : emptyState({ kind: 'cabinet', compact: true, title: 'Not one curio.', line: 'Every coffin holds something. The undertaker calls this a feature.' })) +
    groups + seasonGroups + cabinetExtrasHTML(state) +
    (log ? '<section class="mh-log"><h3>The incident reports</h3><ul>' + log + '</ul></section>' : '');
  open();
}
function showOrder(id) {
  const curio = CURIO_BY_ID[id], box = byId('mhCurioDetail');
  if (!curio || !box || !S) return;
  const m = mayhemState(S), rarity = RARITY_BY_ID[curio.rarity], cost = commissionCost(id), short = Math.max(0, cost - m.souls);
  box.hidden = false;
  box.innerHTML = '<div class="mh-curio-card rarity-' + rarity.id + ' fresh"><span class="mh-curio-flag">Special order</span><span class="mh-curio-art">' + glyph(curio.glyph) + '</span>' +
    '<span class="mh-rarity">' + esc(rarity.label) + '</span><b>???</b><p>The undertaker can find this one for you. He will not say what it is until it is on the counter.</p>' +
    '<button class="btn btn-primary" type="button" data-order-buy="' + esc(id) + '"' + (short ? ' disabled' : '') + '>' + (short ? 'Need ' + short + ' more souls' : 'Order it · ' + cost + ' souls') + '</button></div>';
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function buyOrder(state, id) {
  const result = commissionCurio(state, id);
  if (!result) { showOrder(id); return; }
  save();
  playAchievement();
  showCabinet(state);
  const box = byId('mhCurioDetail');
  if (box) { box.hidden = false; box.innerHTML = curioCard({ curio: result.curio, rarity: result.rarity, duplicate: false, refund: 0 }).replace('New curio', 'Delivered · ' + result.cost + ' souls'); box.scrollIntoView({ block: 'nearest' }); }
  refresh();
}
function showCurio(id) {
  const curio = CURIO_BY_ID[id], box = byId('mhCurioDetail');
  if (!curio || !box || !S) return;
  const n = mayhemState(S).curios[id] || (isTester(S) ? 1 : 0);
  box.hidden = false;
  box.innerHTML = curioCard({ curio, rarity: RARITY_BY_ID[curio.rarity], duplicate: false, refund: 0 }).replace('New curio', n > 1 ? 'Owned ×' + n : 'Owned');
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/* ---------------- celebrations ---------------- */
let rankTimer = null, rankAfterGame = null;
function celebrateRank(rank) {
  if (!rankEl) return;
  if (document.querySelector('#playroomVeil.open')) {
    rankAfterGame = rank;
    return;
  }
  rankEl.innerHTML = '<div class="mh-rankup-card"><span class="mh-tile-kicker">The neighbours have a new word for you</span><b>' + esc(rank.title) + '</b><p>' + esc(rank.line) + '</p>' + (rank.legacy ? '<small>A Legacy Token and a title are waiting in the Collector’s Exchange.</small>' : '') + '</div>';
  rankEl.hidden = false;
  rankEl.classList.remove('show'); void rankEl.offsetWidth; rankEl.classList.add('show');
  playAchievement();
  clearTimeout(rankTimer);
  rankTimer = setTimeout(() => { rankEl.classList.remove('show'); rankEl.hidden = true; }, 5200);
}
function floatSouls(amount) {
  if (!hud || hud.hidden || !amount) return;
  const f = document.createElement('span');
  f.className = 'souls-float';
  f.textContent = '+' + amount;
  hud.appendChild(f);
  hud.classList.remove('pulse'); void hud.offsetWidth; hud.classList.add('pulse');
  setTimeout(() => f.remove(), 1400);
}

/* ---------------- wiring ---------------- */
const pendingNews = [];
let newsTimer = null;
function later(message) {
  pendingNews.push(message);
  if (newsTimer) return;
  const next = () => {
    const m = pendingNews.shift();
    if (!m) { newsTimer = null; return; }
    // Never drop news over a game or another sheet; the desk already shows it.
    if (!document.querySelector('.veil.open:not(#mayhemVeil)')) toast(m);
    newsTimer = setTimeout(next, 3400);
  };
  newsTimer = setTimeout(next, 3400);
}

export function initMayhem(state, onRefresh) {
  S = state;
  refresh = onRefresh || refresh;
  // A rank notice used to cover the board and the result for five seconds.
  const playroom = byId('playroomVeil');
  if (playroom) new MutationObserver(() => {
    if (rankAfterGame && !playroom.classList.contains('open')) {
      const rank = rankAfterGame;
      rankAfterGame = null;
      celebrateRank(rank);
    }
  }).observe(playroom, { attributes:true, attributeFilter:['class'] });
  window.addEventListener('shelflife:state-replacing', () => { rankAfterGame = null; });
  onMayhem(event => {
    if (event.type === 'rank') celebrateRank(event.rank);
    else if (event.type === 'souls') floatSouls(event.amount);
    // Chore news waits for the joke that earned it to finish landing.
    else if (event.type === 'chore') { floatSouls(event.souls); later('Chore done: ' + event.chore.label + '. +' + event.souls + ' souls.'); }
    else if (event.type === 'chores-complete') later('All three chores done. A free curio: ' + event.prize.curio.name + (event.prize.duplicate ? ' (duplicate, +' + event.prize.refund + ' souls)' : '') + '.');
  });
  document.addEventListener('click', event => {
    const control = event.target.closest?.('[data-mh],[data-choice],[data-curio],[data-order],[data-order-buy],[data-mh-today]');
    if (!control || !S) return;
    if (control.closest('#mayhemVeil') === null && !control.closest('#mayhemAlert,#mayhemDesk')) return;
    if (control.getAttribute('aria-disabled') === 'true' && control.dataset.mh === 'coffin') { showCoffin(S); return; }
    if (control.dataset.choice != null) { choose(S, Number(control.dataset.choice)); return; }
    if (control.dataset.curio) { showCurio(control.dataset.curio); return; }
    if (control.dataset.mhToday) {
      if (control.dataset.mhToday === 'court') window.dispatchEvent(new CustomEvent('shelflife:court', { detail: docketToday(S).done ? {} : { caseId: docketToday(S).caseId } }));
      else window.dispatchEvent(new CustomEvent('shelflife:arcade', { detail: { game: control.dataset.mhGame } }));
      return;
    }
    if (control.dataset.order) { showOrder(control.dataset.order); return; }
    if (control.dataset.orderBuy) { buyOrder(S, control.dataset.orderBuy); return; }
    const action = control.dataset.mh;
    if (action === 'close') close();
    else if (action === 'emergency') showEmergency(S);
    else if (action === 'quiet') showQuiet(S);
    else if (action === 'coffin') showCoffin(S);
    else if (action === 'pry') pry(S);
    else if (action === 'cabinet') showCabinet(S);
    else if (action === 'omen') showOmen(S);
    else if (action === 'omen-view') showOmen(S);
    else if (action === 'flip') flip(S);
    else if (action === 'nudge-no') { S.settings.nudgeAsked = true; save(); control.closest('.mh-nudge')?.remove(); }
    else if (action === 'nudge') {
      enableNudges().then(answer => {
        S.settings.nudgeAsked = true;
        if (answer === 'granted') { S.settings.nudges = true; toast('Nudges on. The shelf will buzz when it needs you.'); }
        else toast('The phone said no. You can change that in its settings.');
        save(); control.closest('.mh-nudge')?.remove(); window.dispatchEvent(new CustomEvent('shelflife:nudges'));
      });
    }
    else if (action === 'poke') { if (pokeDrawer(S)) { save(); playFeud(); showEmergency(S); refresh(); } else showQuiet(S); }
  });
  hud?.addEventListener('click', () => showCabinet(S));
  // The next-step card and the glossary open these without knowing the sheet's buttons.
  window.addEventListener('shelflife:mayhem', event => {
    const show = ({ emergency: showEmergency, omen: showOmen, coffin: showCoffin, cabinet: showCabinet, quiet: showQuiet })[event.detail?.open];
    if (show && S) show(S);
  });
  veil?.addEventListener('click', event => { if (event.target === veil) close(); });
  rankEl?.addEventListener('click', () => { rankEl.classList.remove('show'); rankEl.hidden = true; });
  // A one-second clock for the countdown. It only redraws the shelf when a new
  // emergency actually lands and nothing else is open.
  everySecond(() => {
    if (!S) return;
    const counter = document.querySelector('#mayhemAlert [data-countdown]');
    const sheetCounter = veil.classList.contains('open') ? sheet.querySelector('[data-countdown]') : null;
    const wait = nextEmergencyIn(S);
    if (counter) counter.textContent = clock(wait);
    if (sheetCounter) sheetCounter.textContent = clock(wait);
    if (wait === 0 && S.pets.length && !document.querySelector('.veil.open') && accrueMayhem(S)) { playFeud(); refresh(); }
  });
  accrueMayhem(state);
  return { render: renderMayhem, isOpen: () => veil.classList.contains('open') };
}

