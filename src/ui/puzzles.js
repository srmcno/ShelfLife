import { PUZZLES, LEVELS, dailyBoards, completeDaily, board, canStep, hint, move, snapshot, stars } from '../engine/puzzles.js';
import { dailyActivity } from '../engine/life.js';
import { rewardGame, payGameSouls } from '../engine/mayhem.js';
import { glyph } from '../art/mayhem-glyphs.js';
import { save, addNote, grantBonusTrust, localDayKey } from '../state.js';
import { playStar, playStoneTap, playAchievement, playCreatureVoice } from '../audio/sound.js';

const themes = {
  lights: ['Candlelight', 'candle', 'Light every candle. A tap switches that candle and its neighbours above, below and to each side.'],
  pairs: ['Curio Pairs', 'moth', 'Turn over two cards to find a pair. If they differ, tap any unmatched card to start the next turn.'],
  path: ['Key Trail', 'key', 'Move the key one space at a time. Visit every stone once and reach the door last. Tap back to undo.']
};
const curios = ['mushroom','eye','skull','moth','ring','raven','bottle','paw','bone','clock'];
const tones = ['#fa908a','#99d9f1','#f6ddad','#d8acff','#f5ca67','#adb4ff','#8ae7ca','#eb9ecc','#e1e2fe','#f3b88c'];
const score = n => '<span class="pz-stars" aria-hidden="true">' + '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i></span>';
const button = (action, text, primary = false) => '<button type="button" class="btn btn-sm ' + (primary ? 'btn-primary' : 'btn-ghost') + '" data-pz="' + action + '">' + text + '</button>';
const illustration = '<span class="pz-art">' + glyph('moth') + glyph('key') + glyph('candle') + '</span>';

function cell(b, i, suggested) {
  let label, art, look = '', inactive = false;
  if (b.kind === 'lights') {
    const dark = b.dark & 1 << i;
    look = dark ? 'unlit' : 'lit';
    label = dark ? 'Unlit candle' : 'Lit candle';
    art = '<span class="pz-wax"><i></i></span>';
  } else if (b.kind === 'pairs') {
    const c = b.cards[i], shown = b.open.includes(i);
    inactive = b.matched.includes(c);
    look = inactive ? 'paired' : shown ? 'flipped' : 'covered';
    label = inactive || shown ? (inactive ? 'Matched ' : '') + curios[c] : 'Face down';
    art = inactive || shown ? '<span style="color:' + tones[c] + '">' + glyph(curios[c]) + '</span>' : '<span aria-hidden="true">✦</span>';
  } else {
    if (!b.route.includes(i)) return '<span class="pz-gap"></span>';
    const step = b.steps.indexOf(i), head = i === b.steps.at(-1), end = i === b.route.at(-1);
    look = head ? 'head' : step >= 0 ? 'visited' : end ? 'door' : '';
    if (canStep(b, i)) look += ' nearby';
    label = head ? 'Key' : end ? 'Door' : step >= 0 ? 'Visited ' + (step + 1) : 'Stone';
    art = head ? glyph('key') : end ? glyph('door') : step >= 0 ? step + 1 : '•';
  }
  const pos = 'Row ' + (Math.floor(i / b.width) + 1) + ', column ' + (i % b.width + 1);
  return '<button type="button" data-cell="' + i + '" aria-label="' + pos + ', ' + label +
    (suggested ? ', hint' : '') + '" class="' + look + (suggested ? ' suggested' : '') + '"' +
    (inactive ? ' disabled' : '') + '>' + art + '</button>';
}

export function initPuzzles(state, refresh, renderPlayroom, petId) {
  const room = document.getElementById('puzzleRoom'), door = document.getElementById('puzzleDoor');
  const veil = document.getElementById('playroomVeil'), main = veil.querySelector('.playroom-workspace');
  const title = veil.querySelector('h2'), eyebrow = veil.querySelector('.eyebrow');
  const heading = title.textContent, subtitle = eyebrow.textContent;
  let current, suggested, finishVoiceTimer = 0;
  function clearFinishVoice() {
    if (finishVoiceTimer) { clearTimeout(finishVoiceTimer); finishVoiceTimer = 0; }
  }
  const units = (n, b) => n + (b.kind === 'pairs' ? ' turn' : ' move') + (n === 1 ? '' : 's');

  function home(hasPet) {
    clearFinishVoice();
    current = null;
    room.hidden = true; main.hidden = false;
    veil.classList.remove('puzzling');
    title.textContent = heading; eyebrow.textContent = subtitle;
    door.hidden = !hasPet;
    const done = Object.keys(state.puzzles.best).length;
    door.innerHTML = illustration + '<span><strong>Puzzle cabinet</strong><small>3 games · ' + done + ' of 36 solved</small></span><b>Open ›</b>';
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
    current = null;
    const { best, runs, last } = state.puzzles;
    const total = Object.values(best).reduce((a,b) => a + b, 0);
    const recent = PUZZLES.find(k => last.startsWith(k));
    let html = '<div class="pz-bar">' + button('back', '‹ Playroom') + '<b>' + total + ' / 108 stars</b></div>';
    if (recent) html += button(last, 'Resume ' + themes[recent][0] + ' · ' + (Number(last.slice(recent.length)) + 1), true);
    const day = localDayKey(), daily = state.puzzles.daily;
    const done = daily.day === day ? daily.solved : [];
    html += '<section class="pz-daily"><b>Daily trio · ' + done.length + '/3</b><small>Finish all three for up to 20 bonus souls.</small><div>' +
      dailyBoards(day).map((id, i) => {
        const k = PUZZLES[i], n = Number(id.slice(k.length)) + 1;
        return '<button type="button" class="' + k + '" data-daily="' + id + '" aria-label="Daily ' + themes[k][0] + ' level ' + n +
          (done.includes(id) ? ', solved' : '') + '">' + glyph(themes[k][1]) + (done.includes(id) ? '✓ ' : '') + n + '</button>';
      }).join('') + '</div></section>';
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
  }
  function start(id) {
    clearFinishVoice();
    const kind = PUZZLES.find(k => id.startsWith(k));
    if (!kind) return;
    const n = Number(id.slice(kind.length));
    if (!Number.isInteger(n) || n < 0 || n >= LEVELS) return;
    current = board(kind, n, state.puzzles.runs[id]);
    suggested = -1;
    const [name,,rule] = themes[kind];
    screen(name, 'Puzzle cabinet · ' + (n + 1) + ' of ' + LEVELS,
      '<div class="pz-stage ' + kind + '"><div class="pz-info"><div class="pz-bar">' +
      button('levels', '‹ Levels') + '<b id="pzMoves"></b></div><p>' + rule + '</p></div>' +
      '<div class="pz-grid" role="group" aria-label="' + name + '" style="--cols:' + current.width + '"></div>' +
      '<div class="pz-foot"><div class="pz-bar">' + button('reset', 'Restart') + button('hint', 'Hint') +
      '</div><p role="status" id="pzStatus"></p></div></div>', '[data-pz="levels"]');
    paint();
  }
  function paint(message, focus) {
    const b = current, grid = room.querySelector('.pz-grid');
    grid.innerHTML = Array.from({length:b.size}, (_, i) => cell(b, i, suggested === i)).join('');
    document.getElementById('pzMoves').textContent = (b.kind === 'pairs' ? 'Turns ' : 'Moves ') + b.moves;
    document.getElementById('pzStatus').textContent = message || (b.hints ? 'Using hints earns one star.' :
      'Three stars in ' + units(b.goal, b) + ' or fewer without hints.');
    if (focus != null) {
      const target = grid.querySelector('[data-cell="' + focus + '"]:enabled') || grid.querySelector('button:enabled');
      target?.focus({ preventScroll: true });
    }
  }
  function finish() {
    const b = current, id = b.kind + b.level, { best, runs } = state.puzzles;
    const first = !best[id], rating = stars(b);
    best[id] = Math.max(best[id] || 0, rating);
    delete runs[id];
    state.puzzles.last = Object.keys(runs).at(-1) || '';
    const now = Date.now(), trio = completeDaily(state.puzzles, id, localDayKey(now));
    const paid = (first ? rewardGame(state, now) : 0) + (trio ? payGameSouls(state, 20, now) : 0);
    const pet = state.pets.find(p => p.id === petId());
    dailyActivity(state, 'play', now);
    if (first && pet?.needs) pet.needs.fuss = Math.min(100, pet.needs.fuss + 12);
    const trust = first && rating >= 2 && grantBonusTrust(pet, 1, now);
    if (first && pet && (b.level === 0 || b.level === LEVELS - 1)) {
      addNote(state, pet.name + ' solved level ' + (b.level + 1) + ' of ' + themes[b.kind][0] + '.', 'Playroom');
    }
    refresh();
    playAchievement();
    clearFinishVoice();
    if (pet) finishVoiceTimer = setTimeout(() => {
      finishVoiceTimer = 0;
      if (!veil.classList.contains('open') || room.hidden || current !== b || !state.pets.includes(pet)) return;
      playCreatureVoice(pet, rating >= 3 ? 'purr' : 'happy', { gainScale: 0.75 });
    }, 240);
    const wonText = (paid ? '+' + paid + ' souls' : first || trio ? 'Daily soul limit reached' : 'Best score · ' + best[id] + (best[id] === 1 ? ' star' : ' stars')) +
      (trust ? ' · +1 trust' : '') + (trio ? '<br>Daily trio complete' : '');
    const next = b.level + 1 < LEVELS ? button(b.kind + (b.level + 1), 'Next level ›', true) : '';
    screen(themes[b.kind][0], 'Puzzle cabinet', '<div class="pz-win">' + illustration + '<h3>Level ' +
      (b.level + 1) + ' solved</h3><span aria-label="' + rating + ' stars">' + score(rating) + '</span><p>' +
      units(b.moves, b) + ' · ' + wonText + '</p>' + next +
      '<div class="pz-bar">' + button('levels', 'All levels') + button(id, 'Play again') + '</div></div>', 'button');
  }
  door.addEventListener('click', choose);
  room.addEventListener('click', e => {
    const el = e.target.closest('button');
    if (!el || el.disabled || !state.pets.length || room.hidden) return;
    const action = el.dataset.pz || el.dataset.level || el.dataset.daily;
    if (action === 'back') { renderPlayroom(); door.focus(); return; }
    if (action === 'levels') return choose();
    if (action && !['reset','hint'].includes(action)) return start(action);
    const b = current;
    if (!b || b.won) return;
    const id = b.kind + b.level;
    if (action === 'reset') {
      delete state.puzzles.runs[id];
      state.puzzles.last = Object.keys(state.puzzles.runs).at(-1) || '';
      save();
      return start(id);
    }
    if (action === 'hint') {
      suggested = hint(b);
      b.hints++;
      paint('Try row ' + (Math.floor(suggested / b.width) + 1) + ', column ' + (suggested % b.width + 1) + '.', suggested);
    } else {
      const i = Number(el.dataset.cell);
      if (!move(b, i)) {
        if (b.kind === 'path') paint('Choose a highlighted stone or tap the previous step to go back.', i);
        return;
      }
      suggested = -1;
      if (b.won) return finish();
      const pair = b.kind === 'pairs' && !b.open.length;
      if (pair) playStar();
      else playStoneTap(i % b.width, b.kind);
      paint(pair ? 'Pair found. ' + b.matched.length + ' of ' + b.size / 2 + '.' : '', i);
    }
    state.puzzles.runs[id] = snapshot(b);
    state.puzzles.last = id;
    save();
  });
  return { home, choose };
}
