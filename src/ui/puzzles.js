import { detectShelfCombos } from '../engine/shelf-combos.js';
import { PUZZLES, LEVELS, dailyBoards, dailyBoard, completeDaily, board, canStep, hint, move, snapshot, stars } from '../engine/puzzles.js';
import { accomplicePerks, perkBadgesHTML } from '../engine/accomplices.js';
import { dailyActivity } from '../engine/life.js';
import { rewardGame, payGameSouls } from '../engine/mayhem.js';
import { glyph } from '../art/mayhem-glyphs.js';
import { renderPetSprite } from '../art/sprite.js';
import { holdExpr } from '../art/animator.js';
import { save, addNote, grantBonusTrust, localDayKey, dayKeyOffset } from '../state.js';
import { playStar, playStoneTap, playAchievement, playCreatureVoice } from '../audio/sound.js';
import { esc } from '../esc.js';

const themes = {
  dials: ['Clockwork Dials','clock','Set every clock to midnight. Each tap turns this hand and the next numbered hand by a quarter turn.'],
  lights: ['Candlelight', 'candle', 'Light every candle. A tap switches that candle and its neighbours above, below and to each side.'],
  pairs: ['Curio Pairs', 'moth', 'Turn over two cards to find a pair. If they differ, tap any unmatched card to start the next turn.'],
  path: ['Key Trail', 'key', 'Guide the key one stone at a time. Visit every flagstone once and unlock the iron gate last.']
};
const dailyTwists = {
  dials:'Clockwork ring',
  lights: 'Linked brass channel',
  pairs: 'Shifting mimic card',
  path: 'Sub-key & barred gate'
};
const curios = ['mushroom','eye','skull','moth','ring','raven','bottle','paw','bone','clock'];
const tones = ['#fa908a','#99d9f1','#f6ddad','#d8acff','#f5ca67','#adb4ff','#8ae7ca','#eb9ecc','#e1e2fe','#f3b88c'];
const score = n => '<span class="pz-stars" aria-hidden="true">' + '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i></span>';
const button = (action, text, primary = false, extra = '') => '<button type="button" class="btn btn-sm ' + (primary ? 'btn-primary' : 'btn-ghost') + '" data-pz="' + action + '"' + extra + '>' + text + '</button>';
const illustration = '<span class="pz-art">' + glyph('moth') + glyph('key') + glyph('candle') + '</span>';

function cellCenter(i, width) {
  const col = i % width, row = Math.floor(i / width);
  return [(col + 0.5) / width * 100, (row + 0.5) / width * 100];
}
function orthoNeighbors(b, i) {
  const res = new Set([i]);
  const r = Math.floor(i / b.width), c = i % b.width;
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < b.width && nc >= 0 && nc < b.width) res.add(nr * b.width + nc);
  }
  if (Array.isArray(b.links)) {
    for (const [a, c2] of b.links) {
      if (i === a) res.add(c2);
      else if (i === c2) res.add(a);
    }
  }
  return res;
}
function candleChannelsSVG(b) {
  const lines = [];
  for (let i = 0; i < b.size; i++) {
    const [x1, y1] = cellCenter(i, b.width);
    if ((i + 1) % b.width !== 0) {
      const [x2, y2] = cellCenter(i + 1, b.width);
      lines.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" class="pz-chan"/>');
    }
    if (i + b.width < b.size) {
      const [x2, y2] = cellCenter(i + b.width, b.width);
      lines.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" class="pz-chan"/>');
    }
  }
  if (Array.isArray(b.links)) {
    for (const [a, c] of b.links) {
      const [x1, y1] = cellCenter(a, b.width), [x2, y2] = cellCenter(c, b.width);
      const mx = (x1 + x2) / 2, my = Math.max(4, (y1 + y2) / 2 - 14);
      lines.push('<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" class="pz-chan-link"/>');
    }
  }
  return '<svg class="pz-overlay-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + lines.join('') + '</svg>';
}
function trailChainSVG(b) {
  if (!b.steps || b.steps.length < 2) return '<svg class="pz-overlay-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>';
  const rows = Math.ceil(b.size / b.width);
  const pt = i => [((i % b.width) + 0.5) / b.width * 100, (Math.floor(i / b.width) + 0.5) / rows * 100];
  const d = b.steps.map((idx, k) => {
    const [x, y] = pt(idx);
    return (k === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
  }).join('');
  return '<svg class="pz-overlay-svg pz-chain-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="' + d + '" class="pz-chain-glow"/><path d="' + d + '" class="pz-chain-line"/></svg>';
}
function cell(b, i, suggested, extraSuggested, lastPulse) {
  let label, art, look = '', inactive = false;
  const isSug = suggested === i || (Array.isArray(extraSuggested) && extraSuggested.includes(i));
  if (b.kind==='dials') {
    const n=b.dials[i];
    look='clock-face'+(n===0?' on-time':'');
    label='Dial '+(i+1)+', '+(n*3||12)+' o’clock'+(b.ring||i+1<b.size?', also turns '+((i+1)%b.size+1):'');
    art='<svg aria-hidden="true" viewBox="0 0 80 80"><circle cx="40" cy="40" r="36" fill="#21172e" stroke="currentColor" stroke-width="3"/><circle cx="40" cy="40" r="29" fill="none" stroke="#f2c083" stroke-width="5" stroke-dasharray="1.7 13.48"/><path d="M40 46V14M35 20L40 13L45 20" transform="rotate('+n*90+' 40 40)" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="40" cy="40" r="11" fill="currentColor"/><text x="40" y="45" text-anchor="middle" fill="#170f22" font-size="15">'+(i+1)+'</text></svg>';
  } else if (b.kind === 'lights') {
    const dark = b.dark & 1 << i;
    const isLinked = Array.isArray(b.links) && b.links.some(([a, c]) => a === i || c === i);
    look = (dark ? 'unlit' : 'lit') + (isLinked ? ' linked' : '');
    if (lastPulse?.snuffed?.has(i)) look += ' smoke-puff';
    if (lastPulse?.lit?.has(i)) look += ' ember-hit';
    label = (dark ? 'Unlit candle' : 'Lit candle') + (isLinked ? ', linked' : '');
    art = '<span class="pz-wax"><i></i><b class="pz-smoke" aria-hidden="true"></b></span>';
  } else if (b.kind === 'pairs') {
    const c = b.cards[i], shown = b.open.includes(i) || (Array.isArray(extraSuggested) && extraSuggested.includes(i));
    inactive = b.matched.includes(c);
    const isMimic = b.mimicPair === c && !b.mimicShifted && !inactive;
    look = inactive ? 'paired' : shown ? 'flipped' : 'covered';
    if (lastPulse?.shift?.includes(i)) look += ' mimic-shift';
    label = inactive || shown ? (inactive ? 'Matched ' : '') + curios[c] : 'Face down';
    art = '<span class="pz-card-inner"><span class="pz-card-back" aria-hidden="true"><i>☾</i><b>✦</b></span><span class="pz-card-front" style="color:' + tones[c] + '">' + glyph(curios[c]) + (isMimic ? '<em class="pz-mimic-dot" aria-hidden="true"></em>' : '') + '</span></span>';
  } else {
    if (!b.route.includes(i)) return '<span class="pz-gap" aria-hidden="true"><i></i></span>';
    const step = b.steps.indexOf(i), head = i === b.steps.at(-1), end = i === b.route.at(-1);
    const isSubkey = b.subkey === i && !b.hasSubkey && !b.steps.includes(i);
    const isBarred = end && b.subkey != null && !b.hasSubkey && !b.steps.includes(b.subkey);
    const isCracked = Array.isArray(b.cracked) && b.cracked.includes(i);
    const isCollapsed = Array.isArray(b.collapsed) && b.collapsed.includes(i);
    const gateReady = end && !isBarred && b.steps.length === b.goal;
    look = head ? 'head' : step >= 0 ? 'visited' : end ? ('door' + (isBarred ? ' barred' : gateReady ? ' unlocked' : '')) : '';
    if (isSubkey) look += ' subkey';
    if (isCracked) look += ' cracked';
    if (isCollapsed) look += ' collapsed';
    if (canStep(b, i)) look += ' nearby';
    label = head ? 'Key' : end ? (isBarred ? 'Barred gate (find sub-key)' : 'Gate') : isSubkey ? 'Sub-key stone' : isCollapsed ? 'Collapsed flagstone' : step >= 0 ? 'Visited stone ' + (step + 1) : isCracked ? 'Cracked flagstone' : 'Flagstone';
    art = head ? '<span class="pz-living-key">' + glyph('key') + '</span>'
      : end ? '<span class="pz-gate">' + glyph('door') + (isBarred ? '<i class="pz-lock-pip" aria-hidden="true">⚿</i>' : '') + '</span>'
      : isSubkey ? '<span class="pz-subkey">' + glyph('key') + '</span>'
      : '<span class="pz-stone-mark" aria-hidden="true">' + (step >= 0 ? '◆' : '·') + '</span>';
  }
  const pos = 'Row ' + (Math.floor(i / b.width) + 1) + ', column ' + (i % b.width + 1);
  return '<button type="button" data-cell="' + i + '" aria-label="' + pos + ', ' + label +
    (isSug ? ', hint' : '') + '" class="' + look + (isSug ? ' suggested' : '') + '"' +
    (inactive ? ' disabled' : '') + '>' + art + '</button>';
}

export function initPuzzles(state, refresh, renderPlayroom, petId) {
  const room = document.getElementById('puzzleRoom'), door = document.getElementById('puzzleDoor');
  const veil = document.getElementById('playroomVeil'), main = veil.querySelector('.playroom-workspace');
  const title = veil.querySelector('h2'), eyebrow = veil.querySelector('.eyebrow');
  const heading = title.textContent, subtitle = eyebrow.textContent;
  let current, currentId = '', currentRanked = false, suggested = -1, extraSuggested = [], nudgeUsed = false, finishVoiceTimer = 0, draggingPath = false, lastPulse = null, lastShiftNote = '';
  function clearFinishVoice() {
    if (finishVoiceTimer) { clearTimeout(finishVoiceTimer); finishVoiceTimer = 0; }
  }
  const activePet = () => state.pets.find(p => p.id === petId()) || state.pets[0] || null;
  const units = (n, b) => n + (b.kind === 'pairs' ? ' turn' : ' move') + (n === 1 ? '' : 's');

  function mountCompanion(expr = '') {
    const slot = room.querySelector('[data-pz-pet]');
    const pet = activePet();
    if (!slot || !pet) return;
    slot.replaceChildren();
    const sprite = renderPetSprite(pet);
    slot.appendChild(sprite);
    if (expr) holdExpr(sprite, expr, 1100);
  }
  function reactCompanion(expr, line = '') {
    const sprite = room.querySelector('[data-pz-pet] .sprite');
    if (sprite) holdExpr(sprite, expr, 950);
    const bubble = room.querySelector('[data-pz-say]');
    if (bubble && line) { bubble.textContent = line; bubble.hidden = false; }
  }

  function home(hasPet) {
    clearFinishVoice();
    current = null; draggingPath = false;
    room.hidden = true; main.hidden = false;
    veil.classList.remove('puzzling');
    title.textContent = heading; eyebrow.textContent = subtitle;
    door.hidden = !hasPet;
    const done = Object.keys(state.puzzles.best).length;
    door.innerHTML = illustration + '<span><strong>Puzzle cabinet</strong><small>4 games · ' + done + ' of 48 solved · Daily Trio ' + (state.puzzles.daily.day===localDayKey()?state.puzzles.daily.solved.length:0) + '/3' + (state.puzzles.last?' · Resume':'') + '</small></span><b>Open ›</b>';
  }
  function screen(name, sub, html, focus) {
    veil.classList.add('puzzling');
    main.hidden = true; room.hidden = false;
    title.textContent = name;
    eyebrow.textContent = sub;
    room.innerHTML = html;
    room.scrollTop = 0;
    veil.querySelector('.sheet').scrollTop = 0;
    room.querySelector(focus)?.focus({ preventScroll: true });
  }
  function choose() {
    clearFinishVoice();
    current = null; draggingPath = false;
    const { best, runs, last } = state.puzzles;
    const total = Object.values(best).reduce((a,b) => a + b, 0);
    const recent = PUZZLES.find(k => last.startsWith(k));
    const pet = activePet();
    const perks = accomplicePerks(pet, 'puzzles', { ranked: false });
    let html = '<div class="pz-bar">' + button('back', '‹ Playroom') + '<b>' + total + ' / 108 stars</b></div>';
    if (pet) html += '<div class="pz-hub-pet"><span data-pz-pet class="pz-pet-mini"></span><div><strong>' + esc(pet.name) + ' is watching</strong>' + (perks.badges.length ? perkBadgesHTML(perks) : '<small>No special puzzle quirk today, just moral support.</small>') + '</div></div>';
    if (recent) html += button(last, 'Resume ' + themes[recent][0] + ' · ' + (Number(last.slice(recent.length)) + 1), true);
    const day = localDayKey(), daily = state.puzzles.daily;
    const done = daily.day === day ? daily.solved : [];
    const dailyRuns = daily.day === day ? (daily.runs || {}) : {};
    const dailyStars = daily.day === day ? (daily.stars || {}) : {};
    html += '<section class="pz-daily"><b>Fresh daily trio · ' + done.length + '/3</b><small>New seeded boards every day with Chapter 2 twists. Finish all three for up to 20 bonus souls (perks off).</small><div>' +
      dailyBoards(day).map((id, i) => {
        const k = PUZZLES[i];
        const statusLabel = done.includes(id) ? ('✓ ' + (dailyStars[k] ? '★'.repeat(dailyStars[k]) : '')) : dailyRuns[k] ? 'Resume' : dailyTwists[k];
        return '<button type="button" class="' + k + '" data-daily="' + id + '" data-daily-kind="' + k + '" aria-label="Daily ' + themes[k][0] + ' board, ' + dailyTwists[k] +
          (done.includes(id) ? ', solved' : dailyRuns[k] ? ', in progress' : '') + '">' + glyph(themes[k][1]) + '<span>' + (done.includes(id) ? '✓ ' : '') + themes[k][0].split(' ')[0] + '<small>' + statusLabel + '</small></span></button>';
      }).join('') + '</div></section>';
    html+='<div class="pz-days" role="img" aria-label="Daily Trios completed in the last 14 days, oldest first">'+
      Array.from({length:14},(_,i)=>{const date=dayKeyOffset(Date.now(),i-13);return '<span class="'+(state.puzzles.dailyHistory?.includes(date)?'done':'')+'">'+date.split('-')[2]+'</span>';}).join('')+'</div>'+
      '<div class="pz-bar"><button type="button" class="btn btn-sm" data-daily="dials-today" data-daily-kind="dials">Daily Dials · '+(dailyStars.dials?'★'.repeat(dailyStars.dials):dailyRuns.dials?'Resume':'Bonus board')+'</button><button class="btn btn-sm" data-pz="filter" aria-pressed="false">Under 3 stars</button></div>';
    for (const kind of PUZZLES) {
      const [name, icon] = themes[kind];
      html += '<section class="pz-chapter ' + kind + '"><h3>' + glyph(icon) + name + '</h3><div>';
      for (let n = 0; n < LEVELS; n++) {
        const id = kind + n, rating = best[id] || 0;
        html += '<button type="button" data-level="' + id + '" aria-label="' + name + ' level ' + (n + 1) +
          (runs[id] ? ', in progress' : rating ? ', ' + rating + ' stars' : '') + '">' +
          (n + 1) + (runs[id] ? '<small>Resume</small>' : score(rating)) + '</button>';
      }
      html += '</div></section>';
    }
    screen('Puzzle cabinet', 'The Playroom', html + '<p class="hint">Earn souls on the first solve of each level, up to the daily game limit. Replay for stars.</p>', recent ? '.btn-primary' : '[data-pz="back"]');
    mountCompanion('glee');
  }
  function start(id, { dailyKind = '' } = {}) {
    clearFinishVoice();
    lastPulse = null; lastShiftNote = ''; draggingPath = false;
    suggested = -1; extraSuggested = []; nudgeUsed = false;
    const kind = dailyKind || PUZZLES.find(k => id.startsWith(k));
    if (!kind) return;
    currentRanked = !!dailyKind;
    currentId = id;
    if (dailyKind) {
      const today = localDayKey();
      const savedDaily = state.puzzles.daily.day === today ? state.puzzles.daily.runs?.[dailyKind] : null;
      current = dailyBoard(dailyKind, today, savedDaily);
    } else {
      const n = Number(id.slice(kind.length));
      if (!Number.isInteger(n) || n < 0 || n >= LEVELS) return;
      current = board(kind, n, state.puzzles.runs[id]);
    }
    const pet = activePet();
    const perks = accomplicePerks(pet, kind, { ranked: currentRanked });
    const [name,,rule] = themes[kind];
    const studied=detectShelfCombos(state).active.some(x=>x.id==='study'&&x.petId===pet?.id);
    const tip={lights:'Try working down from the top row.',pairs:'Remember both corners first.',path:'Save the gate for the last step.',dials:'Count the turns needed on dial one.'};
    const subLabel = currentRanked ? (kind==='dials'?'Daily Dials · ':'Daily trio · ') + dailyTwists[kind] : 'Puzzle cabinet · ' + (current.level + 1) + ' of ' + LEVELS;
    const tableClass = kind === 'lights' ? 'pz-altar' : kind === 'pairs' ? 'pz-velvet' : 'pz-chasm';
    const nudgeBtn = perks.freeNudge ? button('nudge', perks.nudgeLabel, false, ' id="pzNudge"') : '';
    screen(name, subLabel,
      '<div class="pz-stage ' + kind + '">' +
      '<div class="pz-info"><div class="pz-bar">' + button('levels', '‹ Levels') + '<b id="pzMoves"></b></div>' +
      '<div class="pz-companion-bar"><span data-pz-pet class="pz-pet-stage"></span><div class="pz-companion-meta"><p>' + rule + (studied?' Midnight Study · '+tip[kind]:'') + (kind==='dials'?(current.ring?' The last dial turns the first.':' The last dial turns alone.'):'') + (currentRanked ? ' <b>Twist:</b> ' + dailyTwists[kind] + '.' : '') + '</p>' + perkBadgesHTML(perks) + '<em class="pz-say" data-pz-say hidden></em></div></div></div>' +
      (kind === 'pairs' ? '<div class="pz-specimen-rail" id="pzRail" aria-label="Matched specimens"></div>' : '') +
      '<div class="pz-table ' + tableClass + '">' +
      '<div class="pz-grid" role="group" aria-label="' + name + '" style="--cols:' + current.width + '"></div></div>' +
      '<div class="pz-foot"><div class="pz-bar">' + button('reset', 'Restart') + nudgeBtn + button('hint', 'Hint') +
      '</div><p role="status" id="pzStatus"></p></div></div>', '[data-pz="levels"]');
    mountCompanion();
    paint();
  }
  function paint(message, focus) {
    const b = current, grid = room.querySelector('.pz-grid'), table = room.querySelector('.pz-table');
    if (!grid || !b) return;
    if (b.kind === 'lights') {
      let litCount = 0;
      for (let i = 0; i < b.size; i++) if (!(b.dark & 1 << i)) litCount++;
      table?.style.setProperty('--lit-ratio', (litCount / b.size).toFixed(2));
    }
    const overlay = b.kind === 'lights' ? candleChannelsSVG(b) : b.kind === 'path' ? trailChainSVG(b) : '';
    grid.innerHTML = overlay + Array.from({length:b.size}, (_, i) => cell(b, i, suggested, extraSuggested, lastPulse)).join('');
    if (b.kind === 'pairs') {
      const rail = room.querySelector('#pzRail');
      if (rail) {
        const totalPairs = b.size / 2;
        rail.innerHTML = Array.from({ length: totalPairs }, (_, k) => {
          const found = b.matched.includes(k);
          return '<span class="pz-spec' + (found ? ' got' : '') + '" style="--sp:' + tones[k] + '">' + (found ? glyph(curios[k]) : '·') + '</span>';
        }).join('');
      }
    }
    const nudgeEl = room.querySelector('#pzNudge');
    if (nudgeEl) nudgeEl.disabled = nudgeUsed;
    document.getElementById('pzMoves').textContent = (b.kind === 'pairs' ? 'Turns ' : 'Moves ') + b.moves;
    document.getElementById('pzStatus').textContent = message || lastShiftNote || (b.hints ? 'Using hints earns one star.' :
      'Three stars in ' + units(b.goal, b) + ' or fewer without hints.');
    lastShiftNote = '';
    if (focus != null) {
      const target = grid.querySelector('[data-cell="' + focus + '"]:enabled') || grid.querySelector('button:enabled');
      target?.focus({ preventScroll: true });
    }
    lastPulse = null;
  }
  function saveDailyRun(b) {
    const today = localDayKey();
    if (state.puzzles.daily.day !== today) state.puzzles.daily = { day: today, solved: [] };
    state.puzzles.daily.runs = { ...(state.puzzles.daily.runs || {}), [b.kind]: snapshot(b) };
  }
  function clearDailyRun(kind) {
    if (state.puzzles.daily.runs && Object.hasOwn(state.puzzles.daily.runs, kind)) {
      delete state.puzzles.daily.runs[kind];
      if (!Object.keys(state.puzzles.daily.runs).length) delete state.puzzles.daily.runs;
    }
  }
  function finish() {
    const b = current, id = currentId || (b.kind + b.level), { best, runs } = state.puzzles;
    const now = Date.now(), today = localDayKey(now);
    const alreadyDailySolved = state.puzzles.daily.day === today && (b.kind==='dials'?!!state.puzzles.daily.stars?.dials:state.puzzles.daily.solved.includes(id));
    const first = currentRanked ? !alreadyDailySolved : !best[id], rating = stars(b);
    let bestDisplay = rating;
    if (currentRanked) {
      if (state.puzzles.daily.day !== today) state.puzzles.daily = { day: today, solved: [] };
      const prevStars = state.puzzles.daily.stars?.[b.kind] || 0;
      bestDisplay = Math.max(prevStars, rating);
      state.puzzles.daily.stars = { ...(state.puzzles.daily.stars || {}), [b.kind]: bestDisplay };
      clearDailyRun(b.kind);
    } else {
      best[id] = Math.max(best[id] || 0, rating);
      bestDisplay = best[id];
      delete runs[id];
    }
    state.puzzles.last = Object.keys(runs).at(-1) || '';
    const trio = currentRanked && completeDaily(state.puzzles, id, today);
    const paid = (first && !(currentRanked && b.kind==='dials') ? rewardGame(state, now) : 0) + (trio ? payGameSouls(state, 20, now) : 0);
    const pet = activePet();
    dailyActivity(state, 'play', now);
    if (first && pet?.needs) pet.needs.fuss = Math.min(100, pet.needs.fuss + 12);
    const trust = first && rating >= 2 && grantBonusTrust(pet, 1, now);
    if (first && pet && (currentRanked || b.level === 0 || b.level === LEVELS - 1)) {
      addNote(state, pet.name + ' solved ' + (currentRanked ? 'today’s ' : 'level ' + (b.level + 1) + ' of ') + themes[b.kind][0] + '.', 'Playroom');
    }
    refresh();
    playAchievement();
    clearFinishVoice();
    if (pet) finishVoiceTimer = setTimeout(() => {
      finishVoiceTimer = 0;
      if (!veil.classList.contains('open') || room.hidden || current !== b || !state.pets.includes(pet)) return;
      playCreatureVoice(pet, rating >= 3 ? 'purr' : 'happy', { gainScale: 0.75 });
    }, 240);
    const wonText = (paid ? '+' + paid + ' souls' : (first || trio) && !(currentRanked && b.kind==='dials') ? 'Daily soul limit reached' : 'Best score · ' + bestDisplay + (bestDisplay === 1 ? ' star' : ' stars')) +
      (trust ? ' · +1 trust' : '') + (trio ? '<br>Daily trio complete' : '');
    const next = !currentRanked && b.level + 1 < LEVELS ? button(b.kind + (b.level + 1), 'Next level ›', true) : '';
    screen(themes[b.kind][0], currentRanked ? 'Daily trio solved' : 'Puzzle cabinet', '<div class="pz-win"><span data-pz-pet class="pz-win-pet"></span>' + illustration + '<h3>' + (currentRanked ? 'Daily board solved' : 'Level ' + (b.level + 1) + ' solved') + '</h3><span aria-label="' + rating + ' stars">' + score(rating) + '</span><p>' +
      units(b.moves, b) + ' · ' + wonText + '</p>' + next +
      '<div class="pz-bar">' + button('levels', 'All levels') + button(id, 'Play again', false, currentRanked ? ' data-daily-kind="' + b.kind + '"' : '') + '</div></div>', 'button');
    mountCompanion(rating >= 3 ? 'purr' : 'glee');
  }
  function applyCellMove(i) {
    const b = current;
    if (!b || b.won) return false;
    const prevDark = b.dark;
    const prevMatched = b.kind === 'pairs' ? b.matched.length : 0;
    const prevShift = !!b.mimicShifted;
    const id = currentId || (b.kind + b.level);
    if (!move(b, i)) {
      if (b.kind === 'path') {
        if (b.blockedByCollapse) {
          delete b.blockedByCollapse;
          reactCompanion('shock', 'It crumbled!');
          paint('That cracked stone crumbled behind you. Tap Restart if you are trapped.', i);
        } else {
          reactCompanion('glare', 'Try a lit stone!');
          paint('Choose a highlighted stone or tap the previous step to go back.', i);
        }
      }
      return false;
    }
    suggested = -1; extraSuggested = [];
    if (b.kind === 'lights') {
      const lit = new Set(), snuffed = new Set();
      for (let k = 0; k < b.size; k++) {
        const wasDark = !!(prevDark & 1 << k), nowDark = !!(b.dark & 1 << k);
        if (wasDark && !nowDark) lit.add(k);
        else if (!wasDark && nowDark) snuffed.add(k);
      }
      lastPulse = { lit, snuffed };
      reactCompanion(lit.size >= snuffed.size ? 'glee' : 'shock');
    } else if (b.kind === 'pairs') {
      if (b.matched.length > prevMatched) reactCompanion('purr', 'A match!');
      else if (b.mimicShifted && !prevShift) {
        lastPulse = { shift: b.lastMimicShift || [] };
        lastShiftNote = 'The mimic card shuffled seats!';
        reactCompanion('shock', 'It moved!');
      } else if (b.open.length === 2) reactCompanion('glare');
    } else if (b.kind === 'path' && b.subkey === i && b.hasSubkey) {
      reactCompanion('glee', 'Gate unbarred!');
    }
    if (b.won) { finish(); return true; }
    const pair = b.kind === 'pairs' && !b.open.length;
    if (pair) playStar();
    else playStoneTap(i % b.width, b.kind);
    paint(pair ? 'Pair found. ' + b.matched.length + ' of ' + b.size / 2 + '.' : '', i);
    if (currentRanked) saveDailyRun(b);
    else {
      state.puzzles.runs[id] = snapshot(b);
      state.puzzles.last = id;
    }
    save();
    return true;
  }

  door.addEventListener('click', choose);
  // Candlelight blast-radius preview on hover/focus
  room.addEventListener('pointerover', e => {
    if (current?.kind !== 'lights') return;
    const btn = e.target.closest('[data-cell]');
    const grid = room.querySelector('.pz-grid');
    if (!btn || !grid) return;
    const set = orthoNeighbors(current, Number(btn.dataset.cell));
    grid.querySelectorAll('[data-cell]').forEach(el => el.classList.toggle('blast', set.has(Number(el.dataset.cell))));
  });
  room.addEventListener('pointerleave', () => {
    room.querySelectorAll('.blast').forEach(el => el.classList.remove('blast'));
  });
  // Continuous drag/swipe across flagstones in Key Trail
  room.addEventListener('pointerdown', e => {
    if (current?.kind !== 'path' || !e.target.closest('[data-cell]')) return;
    draggingPath = true;
  });
  room.addEventListener('pointermove', e => {
    if (!draggingPath || current?.kind !== 'path') return;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-cell]');
    if (!el || !room.contains(el)) return;
    const idx = Number(el.dataset.cell);
    if (idx !== current.steps.at(-1) && (canStep(current, idx) || idx === current.steps.at(-2))) {
      applyCellMove(idx);
    }
  });
  window.addEventListener('pointerup', () => { draggingPath = false; });
  window.addEventListener('pointercancel', () => { draggingPath = false; });

  room.addEventListener('click', e => {
    const el = e.target.closest('button');
    if (!el || el.disabled || !state.pets.length || room.hidden) return;
    const action = el.dataset.pz || el.dataset.level || el.dataset.daily;
    if (action==='filter') {
      const filter=el.getAttribute('aria-pressed')!=='true';
      el.setAttribute('aria-pressed',String(filter));
      for(const btn of room.querySelectorAll('[data-level]')) btn.hidden=filter && state.puzzles.best[btn.dataset.level]===3;
      return;
    }
    if (action === 'back') { renderPlayroom(); door.focus(); return; }
    if (action === 'levels') return choose();
    if (action && !['reset','hint','nudge'].includes(action)) return start(action, { dailyKind: el.dataset.dailyKind || '' });
    const b = current;
    if (!b || b.won) return;
    const id = currentId || (b.kind + b.level);
    if (action === 'reset') {
      if (currentRanked) clearDailyRun(b.kind);
      else {
        delete state.puzzles.runs[id];
        state.puzzles.last = Object.keys(state.puzzles.runs).at(-1) || '';
      }
      save();
      return start(id, { dailyKind: currentRanked ? b.kind : '' });
    }
    if (action === 'nudge' && !nudgeUsed && !currentRanked) {
      nudgeUsed = true;
      const pet = activePet();
      if (b.kind === 'pairs') {
        const peekIdx = b.cards.findIndex((c, idx) => !b.matched.includes(c) && !b.open.includes(idx));
        const matchIdx = peekIdx >= 0 ? b.cards.findIndex((c, idx) => idx !== peekIdx && c === b.cards[peekIdx]) : -1;
        extraSuggested = [peekIdx, matchIdx].filter(x => x >= 0);
        reactCompanion('glee', pet ? pet.name + ' peeked!' : 'Peeked!');
        paint('Accomplice peek! Still eligible for 3 stars.');
      } else if (b.kind === 'path') {
        const first = hint(b);
        const second = b.route[b.steps.length + 1];
        extraSuggested = [first, second].filter(x => Number.isInteger(x) && x >= 0);
        reactCompanion('glee', 'Two stones ahead.');
        paint('Accomplice scouted ahead! Still eligible for 3 stars.', first);
      } else {
        suggested = hint(b);
        reactCompanion('glare', b.kind==='dials'?'Turn this one.':'Try that wick.');
        paint('Accomplice glared at row ' + (Math.floor(suggested / b.width) + 1) + ', col ' + (suggested % b.width + 1) + '. Still eligible for 3 stars!', suggested);
      }
      return;
    }
    if (action === 'hint') {
      const nextHint = hint(b);
      if (nextHint < 0) {
        reactCompanion('shock', 'Stuck!');
        paint('A cracked stone crumbled behind you. Tap Restart to try a fresh route.');
        return;
      }
      suggested = nextHint;
      b.hints++;
      reactCompanion('yawn', 'Oh, fine.');
      paint('Try row ' + (Math.floor(suggested / b.width) + 1) + ', column ' + (suggested % b.width + 1) + '.', suggested);
      if (currentRanked) saveDailyRun(b);
      else { state.puzzles.runs[id] = snapshot(b); state.puzzles.last = id; }
      save();
      return;
    }
    if (el.dataset.cell != null) applyCellMove(Number(el.dataset.cell));
  });
  return { home, choose };
}
