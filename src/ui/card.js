import { detectShelfCombos } from '../engine/shelf-combos.js';
import { wardrobeButton, wireWardrobe, refreshWardrobe } from './wardrobe.js';
import { householdHTML, wireHousehold } from './household.js';
import { residentLifeHTML } from './life.js';
import { residentStory } from './stories.js';
import { storyState, remember } from '../engine/stories.js';
import { moodOf, isAsleep, worstNeed, MOOD_WORD } from '../engine/tick.js';
import { careFor, previewCare, careCraving } from '../engine/care.js';
import { escapadeView } from '../engine/escapades.js';
import { checkUnlocks } from '../engine/unlocks.js';
import { checkAchievements, grudgeStageFor, GRUDGE_STAGE_AT } from '../engine/achievements.js';
import { notePlayerMove, behaviorProfile, residentIntention } from '../engine/behavior.js';
import { residentMemories } from '../engine/resident-memory.js';
import { artPersonality } from '../engine/personality.js';
import { TRAIT_BY_ID } from '../content/traits.js';
import { PROPS, PROP_ART } from '../content/props.js';
import { renderPetSprite, moodMotionClasses } from '../art/sprite.js';
import { reactTo, previewMotion } from '../art/animator.js';
import { renderAll, escapeHtml, noteAbout, setPetFilter } from './render.js';
import { toast } from './toast.js';
import { tradeCardNote, rehomeBlock } from './trades.js';
import { buildDecor } from './decorUI.js';
import { playFeed, playFuss, playClean } from '../audio/sound.js';
import { openPostcard } from './postcard.js';
import { petById, propById, pick, addNote, save, clamp } from '../state.js';
import { SHELF_SCENES } from '../content/shelf-theatre.js';
import { lampIsOn, toggleLamp, sceneAvailability, availableShelfScenes } from '../engine/shelf-theatre.js';
import { kinCardHTML } from './kin-card.js';
import { helpLineFor, displayHelpNote } from '../engine/mischief.js';
import { haptic, classifyPetRub, spawnRubMotes } from './fx.js';

const cardVeil = document.getElementById('cardVeil');
const cardSheet = document.getElementById('cardSheet');

let openPetId = null;
let lastPurrAt = 0;

function slotName(i) {
  return String.fromCharCode(65 + Math.floor(i / 6)) + (i % 6 + 1);
}

function positionControl(state, id) {
  return '<div class="position-control"><label for="residentPosition">Place on shelf</label><select id="residentPosition">' +
    state.slots.map((occupant, i) => '<option value="' + i + '"' + (occupant === id ? ' selected' : '') + '>' +
      slotName(i) +
      (occupant && occupant !== id ? ' · swap with ' + escapeHtml((petById(state, occupant) || {}).name || (PROPS[(propById(state, occupant) || {}).kind] || {}).name || 'furniture') : occupant === id ? ' · here' : ' · empty') + '</option>').join('') +
    '</select><button class="btn btn-sm" id="moveResident">Move</button></div>';
}
// `reopen` keeps you where you were. Moving somebody used to close the whole card
// and drop you back on the shelf, so feeding the resident you had just rearranged
// meant finding it again and opening it again. The move is rarely the last thing
// you wanted to do with that creature.
function wirePosition(state, id, reopen) {
  document.getElementById('moveResident').addEventListener('click', () => {
    const from = state.slots.indexOf(id), to = Number(document.getElementById('residentPosition').value);
    if (from < 0 || from === to) { toast('Already there. It appreciates the certainty.'); return; }
    const displaced = state.slots[to];
    [state.slots[from], state.slots[to]] = [state.slots[to], state.slots[from]];
    notePlayerMove(state, id, from, to);
    if (displaced) notePlayerMove(state, displaced, to, from);
    renderAll(state);
    if (reopen) reopen();
    else closeCard();
    toast('Moved. The neighbours are reassessing.');
  });
}

// Thresholds mirror engine/achievements.js's GRUDGE_STAGE_AT (5/12/20).
function grievanceLine(pet) {
  const g = pet.grudges || 0;
  if (g === 0) return 'No grievances on file. Yet.';
  if (g < GRUDGE_STAGE_AT[0]) return 'Grievances filed: ' + g + '.';
  if (g < GRUDGE_STAGE_AT[1]) return 'Grievances filed: ' + g + '. It has started numbering them.';
  if (g < GRUDGE_STAGE_AT[2]) return 'Grievances filed: ' + g + '. There is a folder now.';
  return 'Grievances filed: ' + g + '. It has stopped filing and started planning.';
}

function needRow(pet, key, label) {
  const v = Math.round(pet.needs[key]);
  return '<div class="need ' + key + (v < 30 ? ' low' : '') + '"><span>' + label + '</span>' +
    '<span class="bar"><span style="width:' + v + '%"></span></span><span class="num">' + v + '</span></div>';
}

function statRow(label, key, val) {
  return '<div class="stat ' + key + '"><span>' + label + '</span>' +
    '<span class="bar"><span style="width:' + (val * 10) + '%"></span></span><span class="num">' + val + '</span></div>';
}

function personalityDetails(pet) {
  const profile = behaviorProfile(pet), body = artPersonality(pet);
  const names = items => items.map(item => escapeHtml(item.name)).join(', ');
  return '<details class="resident-personality" id="residentPersonality"><summary id="residentPersonalitySummary">Personality &amp; shelf habits</summary>' +
    '<p><strong>' + escapeHtml(profile.social.label) + '.</strong> ' + escapeHtml(profile.social.text) + '</p>' +
    (profile.favorites.length ? '<p><strong>Drawn to:</strong> ' + names(profile.favorites) + '.</p>' : '') +
    (profile.dislikes.length ? '<p><strong>Avoids:</strong> ' + names(profile.dislikes) + '.</p>' : '') +
    (profile.routines.length ? '<ul>' + profile.routines.map(routine => '<li><strong>' + escapeHtml(routine.label) + '.</strong> ' + escapeHtml(routine.text) + '</li>').join('') + '</ul>' : '') +
    '<p><strong>Made this way</strong></p><ul>' + body.features.map(feature => '<li>' + escapeHtml(feature.text) + '</li>').join('') + '</ul></details>';
}

// The last few things the board has said about this creature, in its own hand.
function onFile(state, pet) {
  const all = (state.notes || []).map(displayHelpNote).filter(n => noteAbout(n, pet.name));
  const mine = all.slice(0, 3);
  if (!mine.length) return '<p class="on-file-empty">No recent notes about this resident. Check the shelf to collect their words; care and play create memories below. Filed reports stay in Notes → Paperwork.</p>';
  return '<ul class="on-file">' + mine.map(n => {
    const text = n.text.length > 150 ? n.text.slice(0, 147).trimEnd() + '…' : n.text;
    return '<li class="' + escapeHtml(n.kind || 'note') + '">' + escapeHtml(text) + '</li>';
  }).join('') + '</ul>' + (all.length > 3 ? '<button type="button" class="on-file-more" id="onFileMore">All ' + all.length + ' notes about ' + escapeHtml(pet.name) + '</button>' : '');
}

function ago(ts, now = Date.now()) {
  const m = Math.max(0, Math.round((now - ts) / 60000));
  if (m < 2) return 'just now';
  if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60);
  if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
  const d = Math.round(h / 24);
  return d + (d === 1 ? ' day ago' : ' days ago');
}

// The last few reasons, so a falling trust number is never a mystery.
function grievanceReasons(pet) {
  const log = Array.isArray(pet.grudgeLog) ? pet.grudgeLog.slice(-3).reverse() : [];
  if (!log.length) return '';
  return '<ul class="grievance-list">' + log.map(g => '<li>' + escapeHtml(g.why) + ', ' + ago(g.at) + '</li>').join('') + '</ul>';
}

const CARE_NAMES = { food: 'Feed it', fuss: 'Fuss over it', clean: 'Clean it up' };
const MOOD_MOTION_PREFIXES = ['motion-', 'sl-mood-', 'sl-asleep', 'sl-feud-'];

function escapadeNoteHTML(ourAdventure) {
  if (!ourAdventure) return '';
  return '<div class="escapade-care-note"><p><b>' + escapeHtml(ourAdventure.episode.title) + '</b>' +
    escapeHtml(ourAdventure.ready ? 'Our story is ready for its ending.' : ourAdventure.careDone ? 'Our personal moment is saved. Next, a game together.' : ourAdventure.episode.care.label + ': a personal moment for our adventure.') +
    '</p><button type="button" class="btn btn-ghost" data-escapade="open">' + (ourAdventure.ready ? 'Choose the ending' : 'Our adventure') + ' ↗</button></div>';
}

function nextCareCandidate(state, id) {
  return state.pets.filter(p => p.id !== id && p.needs[worstNeed(p)] < 72)
    .sort((a, b) => a.needs[worstNeed(a)] - b.needs[worstNeed(b)])[0] || null;
}

function nextCareLabelHTML(next) {
  const need = worstNeed(next), label = { food: 'Food', clean: 'Cleanliness', fuss: 'Attention' }[need];
  return '<span>Next · ' + escapeHtml(next.name) + '</span><span>' + label + ' ' + Math.round(next.needs[need]) + '/100 ›</span>';
}

function bindNextCare(btn, state) {
  btn.addEventListener('click', () => {
    const next = petById(state, btn.dataset.nextPetId);
    if (!next) return;
    openCard(state, next.id);
    const target = cardSheet.querySelector('[data-care="' + worstNeed(next) + '"]');
    target?.setAttribute('aria-label', next.name + ' · ' + target.textContent);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest' });
  });
}

function bindOnFileMore(state, pet) {
  document.getElementById('onFileMore')?.addEventListener('click', () => {
    closeCard();
    setPetFilter(state, pet.name);
    window.dispatchEvent(new CustomEvent('shelflife:goto', { detail: { tab: 'notes', target: '#noteFilters' } }));
  });
}

function careExplainerText(pet, asleep) {
  return (pet.bond >= 25 ? 'Bond is full. The attachment is permanent.' : (3 - (pet.cared % 3)) + ' useful care action' + (pet.cared % 3 === 2 ? '' : 's') + ' until +1 bond. Care below 72 counts.') + (asleep ? ' Asleep: care has half effect.' : '');
}

function careButtonState(pet, need, ourAdventure, asleep, state) {
  const preview = previewCare(pet, need, Date.now(), state);
  const storyMoment = !!(ourAdventure && !ourAdventure.careDone && ourAdventure.episode.care.need === need);
  return {
    storyMoment,
    disabled: preview.gain <= .01 && !storyMoment,
    small: storyMoment && preview.gain <= .01 ? 'A moment together' : '+' + Math.round(preview.gain) + ' · ' + (preview.useful ? 'trust care' : asleep ? 'sleepy' : 'top-up')
  };
}

function helpedLineHTML(state, pet) {
  const helpedLine = helpLineFor(state, pet); // a friend's help while you were out (engine/mischief.js)
  return helpedLine ? '<p class="care-helped">' + escapeHtml(helpedLine) + '</p>' : '';
}

function intentionHTML(intention) {
  return intention ? '<div class="resident-intention"><strong>' + escapeHtml(intention.label) + '</strong>' + escapeHtml(intention.text) + '</div>' : '';
}

function memoriesHTML(memories) {
  return memories.length ? '<details class="resident-memories" id="residentMemories"><summary>What it remembers about you</summary><ul>' + memories.slice(0, 6).map(memory => '<li>' + escapeHtml(memory.text) + '<small>' + escapeHtml(memory.evidence) + '</small></li>').join('') + '</ul></details>' : '';
}

function updateCardCareInPlace(state, pet) {
  const mood = moodOf(pet);
  const asleep = isAsleep(pet);
  const stage = grudgeStageFor(pet.grudges);
  const slot = state.slots.indexOf(pet.id);
  const dateStr = new Date(pet.born).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const focusedCare = cardSheet.contains(document.activeElement) ? document.activeElement.dataset.care : null;

  const meta = cardSheet.querySelector('.card-meta');
  if (meta) meta.textContent = 'Moved in ' + dateStr + (slot >= 0 ? ' · slot ' + slotName(slot) : '') + (asleep ? ' · asleep right now' : '');
  const moodTag = cardSheet.querySelector('.mood-tag');
  if (moodTag) { moodTag.className = 'mood-tag mood-' + mood; moodTag.textContent = MOOD_WORD[mood]; }

  for (const key of ['food', 'fuss', 'clean']) {
    const row = cardSheet.querySelector('.need.' + key);
    if (!row) continue;
    const v = Math.round(pet.needs[key]);
    row.classList.toggle('low', v < 30);
    const fill = row.querySelector('.bar span');
    if (fill) fill.style.width = v + '%';
    const num = row.querySelector('.num');
    if (num) num.textContent = String(v);
  }

  const bondline = cardSheet.querySelector('.bondline');
  if (bondline) {
    const bold = bondline.querySelector('b');
    const bar = bondline.querySelector('.bond-bar');
    const barFill = bar?.querySelector('span');
    if (bold && bar && barFill) {
      bold.textContent = 'Bond ' + pet.bond + ' of 25.';
      const grievanceText = ' ' + grievanceLine(pet) + (stage ? ' Grudge stage ' + stage + ' of ' + GRUDGE_STAGE_AT.length + '.' : '');
      const textNode = bold.nextSibling;
      if (textNode && textNode.nodeType === Node.TEXT_NODE) textNode.nodeValue = grievanceText;
      else bondline.insertBefore(document.createTextNode(grievanceText), bar);
      barFill.style.width = (pet.bond / 25 * 100) + '%';
      bondline.querySelectorAll('.grievance-list').forEach(el => el.remove());
      const reasons = grievanceReasons(pet);
      if (reasons) bar.insertAdjacentHTML('afterend', reasons);
    }
  }

  const adventure = escapadeView(state).active;
  const ourAdventure = adventure?.petId === pet.id ? adventure : null;
  const existingNote = cardSheet.querySelector('.escapade-care-note');
  const noteHTML = escapadeNoteHTML(ourAdventure);
  if (noteHTML) {
    if (existingNote) {
      const tpl = document.createElement('div');
      tpl.innerHTML = noteHTML;
      existingNote.replaceWith(tpl.firstElementChild);
    } else {
      cardSheet.querySelector('.care-row')?.insertAdjacentHTML('beforebegin', noteHTML);
    }
  } else if (existingNote) {
    existingNote.remove();
  }

  const craving = careCraving(pet);
  Object.keys(CARE_NAMES).forEach(need => {
    const btn = cardSheet.querySelector('[data-care="' + need + '"]');
    if (!btn) return;
    const nextState = careButtonState(pet, need, ourAdventure, asleep, state);
    const isCrave = craving?.need === need;
    btn.classList.toggle('escapade-care-action', nextState.storyMoment);
    btn.classList.toggle('is-craving', isCrave);
    btn.disabled = nextState.disabled;
    const small = btn.querySelector('small');
    if (small) small.textContent = nextState.small;
    let badge = btn.querySelector('.craving-badge');
    if (isCrave) {
      const text = craving.label + ' · 2× bond';
      if (!badge) { badge = document.createElement('em'); badge.className = 'craving-badge'; btn.appendChild(badge); }
      badge.textContent = text;
    } else badge?.remove();
  });

  if (focusedCare) {
    const careButton = cardSheet.querySelector('[data-care="' + focusedCare + '"]');
    if (careButton?.disabled) {
      (cardSheet.querySelector('.escapade-care-note button') || document.getElementById('playPet'))?.focus({ preventScroll: true });
    }
  }

  const helpedNext = helpedLineHTML(state, pet);
  const existingHelped = cardSheet.querySelector('.care-helped');
  if (helpedNext) {
    if (existingHelped) {
      const tpl = document.createElement('div');
      tpl.innerHTML = helpedNext;
      existingHelped.replaceWith(tpl.firstElementChild);
    } else {
      cardSheet.querySelector('.care-row')?.insertAdjacentHTML('afterend', helpedNext);
    }
  } else if (existingHelped) {
    existingHelped.remove();
  }

  const explainer = cardSheet.querySelector('.care-explainer');
  if (explainer) explainer.textContent = careExplainerText(pet, asleep);

  const next = nextCareCandidate(state, pet.id);
  const nextBtn = document.getElementById('nextCare');
  if (next) {
    if (nextBtn) {
      nextBtn.dataset.nextPetId = next.id;
      nextBtn.innerHTML = nextCareLabelHTML(next);
    } else if (explainer) {
      explainer.insertAdjacentHTML('afterend', '<button type="button" id="nextCare" class="btn btn-ghost" data-next-pet-id="' + escapeHtml(next.id) + '">' + nextCareLabelHTML(next) + '</button>');
      const added = document.getElementById('nextCare');
      if (added) bindNextCare(added, state);
    }
  } else if (nextBtn) {
    nextBtn.remove();
  }

  const wdPanel = document.getElementById('wdPanel');
  const freshWd = wardrobeButton(state, pet);
  if (wdPanel) {
    const tpl = document.createElement('div');
    tpl.innerHTML = freshWd;
    if (wdPanel.open) {
      const freshSummary = tpl.querySelector('#wdSummary');
      const liveSummary = wdPanel.querySelector('#wdSummary');
      if (freshSummary && liveSummary) liveSummary.innerHTML = freshSummary.innerHTML;
      refreshWardrobe(state, pet);
    } else {
      wdPanel.replaceWith(tpl.firstElementChild);
      wireWardrobe(state, pet, () => openCard(state, pet.id, true));
    }
  }

  const houseEl = cardSheet.querySelector('.household-page');
  const freshHouse = householdHTML(state, pet);
  if (houseEl) {
    const openHouseDetails = new Set(Array.from(houseEl.querySelectorAll('details[id]')).filter(d => d.open).map(d => d.id));
    if (freshHouse) {
      const tpl = document.createElement('div');
      tpl.innerHTML = freshHouse;
      const nextHouse = tpl.firstElementChild;
      houseEl.replaceWith(nextHouse);
      nextHouse.querySelectorAll('details[id]').forEach(d => {
        if (openHouseDetails.has(d.id)) d.open = true;
      });
      wireHousehold(cardSheet, state, pet, () => {
        renderAll(state);
        if (openPetId === pet.id && cardVeil.classList.contains('open')) openCard(state, pet.id, true);
      });
    } else {
      houseEl.remove();
    }
  } else if (freshHouse) {
    const anchor = document.getElementById('wdPanel') || document.getElementById('playPet');
    if (anchor) {
      anchor.insertAdjacentHTML('afterend', freshHouse);
      const nextHouse = cardSheet.querySelector('.household-page');
      if (nextHouse) wireHousehold(cardSheet, state, pet, () => {
        renderAll(state);
        if (openPetId === pet.id && cardVeil.classList.contains('open')) openCard(state, pet.id, true);
      });
    }
  }

  const careRecord = document.getElementById('careRecord');
  if (careRecord) {
    const ps = careRecord.querySelectorAll('p');
    if (ps[0]) ps[0].textContent = 'Fed ' + (pet.careLog?.food || 0) + ' · Fussed ' + (pet.careLog?.fuss || 0) + ' · Cleaned ' + (pet.careLog?.clean || 0);
    if (ps[1]) ps[1].textContent = 'Arcade runs together: ' + (pet.arcadeRuns || 0) + ' · Court appearances: ' + (pet.courtCases || 0) + '.';
  }

  const posAnchor = cardSheet.querySelector('.position-control');
  const existingMemories = document.getElementById('residentMemories');
  const memoriesOpen = Boolean(existingMemories?.open);
  cardSheet.querySelectorAll('.resident-intention').forEach(el => el.remove());
  existingMemories?.remove();
  if (posAnchor) {
    const block = intentionHTML(residentIntention(state, pet)) + memoriesHTML(residentMemories(state, pet));
    if (block) posAnchor.insertAdjacentHTML('afterend', block);
    const rebuiltMemories = document.getElementById('residentMemories');
    if (rebuiltMemories && memoriesOpen) rebuiltMemories.open = true;
  }

  const portraitHost = document.getElementById('cardPortraitHost');
  const liveSprite = portraitHost?.querySelector('.sprite');
  if (liveSprite) {
    [...liveSprite.classList].forEach(cls => {
      if (MOOD_MOTION_PREFIXES.some(prefix => cls.startsWith(prefix))) liveSprite.classList.remove(cls);
    });
    liveSprite.classList.add(...moodMotionClasses(pet, { mood, asleep }));
  }
  const petMotion = document.getElementById('petMotion');
  if (petMotion) petMotion.disabled = asleep;

  const onFileHost = document.getElementById('cardOnFile');
  if (onFileHost) {
    onFileHost.innerHTML = onFile(state, pet);
    bindOnFileMore(state, pet);
  }
}

export function openCard(state, id, keepScroll) {
  const pet = petById(state, id);
  if (!pet) return;
  const preserve = keepScroll && openPetId === id && cardVeil.classList.contains('open');
  const detailStates = new Map(preserve ? Array.from(cardSheet.querySelectorAll('details[id]'), detail => [detail.id, detail.open]) : []);
  openPetId = id;
  const focused = preserve && cardSheet.contains(document.activeElement) ? { id: document.activeElement.id, care: document.activeElement.dataset.care } : null;
  const pendingPosition = preserve ? document.getElementById('residentPosition')?.value : null;
  const y = preserve ? (cardSheet.scrollTop || cardVeil.scrollTop) : 0;
  const mood = moodOf(pet);
  const asleep = isAsleep(pet);
  const dateStr = new Date(pet.born).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const stage = grudgeStageFor(pet.grudges);
  const slot = state.slots.indexOf(pet.id);

  let html = '';
  html += '<div class="sheet-head"><div><h2>' + escapeHtml(pet.name) + '</h2>' +
    '<div class="card-meta">Moved in ' + dateStr + (slot >= 0 ? ' · slot ' + slotName(slot) : '') + (asleep ? ' · asleep right now' : '') + '</div>' +
    '<span class="mood-tag mood-' + mood + '">' + MOOD_WORD[mood] + '</span></div>' +
    '<button class="btn btn-ghost btn-sm" id="cardClose">Close</button></div>';
  html += '<div class="card-hero"><div class="portrait-stage"><div class="card-portrait" id="cardPortraitHost"></div><div class="portrait-fx" id="cardPortraitFx" aria-hidden="true"></div><button class="btn btn-ghost btn-sm motion-preview" id="petMotion" aria-label="See this resident move">See it move</button></div><div class="needs">' +
    needRow(pet, 'food', 'Fed') + needRow(pet, 'fuss', 'Fussed') + needRow(pet, 'clean', 'Clean') +
    '<div class="bondline"><b>Bond ' + pet.bond + ' of 25.</b> ' + grievanceLine(pet) +
    (stage ? ' Grudge stage ' + stage + ' of ' + GRUDGE_STAGE_AT.length + '.' : '') +
    '<span class="bond-bar"><span style="width:' + (pet.bond / 25 * 100) + '%"></span></span>' + grievanceReasons(pet) + '</div>' +
    '</div></div>';
  const adventure = escapadeView(state).active;
  const ourAdventure = adventure?.petId === pet.id ? adventure : null;
  html += tradeCardNote(state, pet);
  html += escapadeNoteHTML(ourAdventure);
  const craving = careCraving(pet);
  html += '<div class="care-row">' + Object.keys(CARE_NAMES).map(need => {
    const s = careButtonState(pet, need, ourAdventure, asleep, state);
    const isCrave = craving && craving.need === need && !asleep;
    return '<button class="btn care-' + need + (s.storyMoment ? ' escapade-care-action' : '') + (isCrave ? ' is-craving' : '') + '" data-care="' + need + '"' + (s.disabled ? ' disabled' : '') + '>' + CARE_NAMES[need] + '<small>' + s.small + '</small>' + (isCrave ? '<em class="craving-badge">' + escapeHtml(craving.label) + ' · 2× bond</em>' : '') + '</button>';
  }).join('') + '</div>';
  html += helpedLineHTML(state, pet);
  html += '<p class="care-explainer">' + careExplainerText(pet, asleep) + '</p>';
  // Recalculate after each action. Don't spend care on a comfortable
  // resident or grant any rewards for navigating to another card.
  const next = nextCareCandidate(state, id);
  if (next) {
    html += '<button type="button" id="nextCare" class="btn btn-ghost" data-next-pet-id="' + escapeHtml(next.id) + '">' + nextCareLabelHTML(next) + '</button>';
  }
  html += '<button class="play-invite" id="playPet"><span><b>Play together</b><small>Feeding Frenzy, Coffin Stack, the Séance or Grave Whack</small></span><span aria-hidden="true">↗</span></button>';
  for(const x of detectShelfCombos(state).active.filter(x=>x.petId===pet.id))
    html+='<p class="hint"><b>'+x.name+'</b> · '+x.desc+'</p>';
  html += wardrobeButton(state,pet) + householdHTML(state,pet);
  html += '<details class="care-record" id="careRecord"><summary id="careRecordSummary">Care & games together</summary><p>Fed ' + (pet.careLog?.food || 0) + ' · Fussed ' + (pet.careLog?.fuss || 0) + ' · Cleaned ' + (pet.careLog?.clean || 0) + '</p><p>Arcade runs together: ' + (pet.arcadeRuns || 0) + ' · Court appearances: ' + (pet.courtCases || 0) + '.</p></details>';
  html += positionControl(state, pet.id);
  html += intentionHTML(residentIntention(state, pet)) + memoriesHTML(residentMemories(state, pet));
  html += residentLifeHTML(pet) + residentStory(state, pet) + kinCardHTML(state, pet);
  html += '<p class="bio">' + escapeHtml(pet.bio) + '</p>';
  html += '<div class="card-section-title">On file</div><div id="cardOnFile">' + onFile(state, pet) + '</div>';
  html += '<div class="card-section-title">Particulars</div>';
  html += statRow('Cute', 'cute', pet.stats.cute) + statRow('Menace', 'menace', pet.stats.menace) +
    statRow('Damp', 'damp', pet.stats.damp) + statRow('Mystique', 'mystique', pet.stats.mystique);
  html += '<p class="hint particulars-hint">Cute sweetens fussing. Menace wins arguments over furniture. Damp attracts grime. Mystique attracts case files.</p>';
  html += '<ul class="traits">';
  pet.traits.forEach(tid => {
    const t = TRAIT_BY_ID[tid];
    if (!t) return;
    html += '<li><strong>' + escapeHtml(t.name) + '</strong><em>' + escapeHtml(t.blurb) + '</em></li>';
  });
  html += '</ul>';
  html += personalityDetails(pet);
  html += '<div class="resident-stage-actions"><button class="btn" id="residentScene">Make a scene together</button>' +
    '<button class="btn" id="residentMugshot">Mugshot &amp; clip</button></div>';
  html += '<div class="card-actions"><button class="btn btn-danger btn-sm" id="rehomeBtn">Rehome</button>' +
    '<button class="btn btn-sm" id="renameBtn">Rename</button><button class="btn btn-sm" id="appearanceBtn">Edit appearance</button></div>';

  cardSheet.innerHTML = html;
  wireWardrobe(state,pet,() => openCard(state,pet.id,true));
  wireHousehold(cardSheet,state,pet,() => {
    renderAll(state);
    if (openPetId === pet.id && cardVeil.classList.contains('open')) openCard(state,pet.id,true);
  });
  // Restore disclosures before scroll and focus, so a quiet refresh keeps the
  // passage the player is reading in place.
  cardSheet.querySelectorAll('details[id]').forEach(detail => {
    if (detailStates.has(detail.id)) detail.open = detailStates.get(detail.id);
  });
  // The portrait is a live animated sprite (a real DOM element), appended into
  // the empty host the string left behind.
  const portrait = renderPetSprite(pet);
  portrait.classList.add(...moodMotionClasses(pet, { mood, asleep }));
  const portraitHost = document.getElementById('cardPortraitHost');
  const portraitFx = document.getElementById('cardPortraitFx');
  portraitHost.appendChild(portrait);

  // Tactile petting rub: dragging back-and-forth over the portrait elicits a
  // mood-, trait-, and grudge-aware reaction without interfering with taps or vertical scroll.
  let rubActive = false, rubPointerId = null, rubCaptured = false;
  let rubStartX = 0, rubStartY = 0, rubLastX = 0, rubDir = 0, rubReversals = 0, rubDist = 0, rubStart = 0;
  function releaseRubCapture(pointerId) {
    if (rubCaptured && pointerId != null) {
      try { if (portraitHost.hasPointerCapture?.(pointerId)) portraitHost.releasePointerCapture(pointerId); } catch {}
    }
    rubCaptured = false;
  }
  function triggerPetRub() {
    const now = Date.now();
    if (now - lastPurrAt < 2200) return;
    lastPurrAt = now;
    const pid = rubPointerId;
    rubActive = false;
    rubReversals = 0;
    rubDist = 0;
    portraitHost.classList.remove('is-rubbing');
    releaseRubCapture(pid);
    rubPointerId = null;
    const liveMood = moodOf(pet);
    const liveAsleep = isAsleep(pet);
    const liveGrudge = grudgeStageFor(pet.grudges || 0);
    const rx = classifyPetRub(pet, { mood: liveMood, asleep: liveAsleep, grudgeStage: liveGrudge, now });
    haptic(rx.haptic);
    const liveSprite = portraitHost.querySelector('.sprite');
    if (liveSprite) {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reduced && !document.body.classList.contains('calm')) {
        liveSprite.classList.add(rx.cls);
        setTimeout(() => liveSprite.classList.remove(rx.cls), rx.ms);
        const act = liveSprite.querySelector('.sprite-act');
        if (act) {
          act.style.animation = 'none';
          void act.offsetWidth;
          act.style.animation = `${rx.anim} ${rx.ms}ms cubic-bezier(.25,.8,.3,1) 1`;
          setTimeout(() => { if (act.style.animation.startsWith(rx.anim)) act.style.animation = ''; }, rx.ms + 40);
        }
      }
      spawnRubMotes(portraitFx || liveSprite, rx.motes);
    }
    window.dispatchEvent(new CustomEvent('shelflife:voice', { detail: { pet, kind: rx.voice } }));
  }
  portraitHost.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    rubActive = true;
    rubPointerId = e.pointerId;
    rubCaptured = false;
    rubStartX = e.clientX;
    rubStartY = e.clientY;
    rubLastX = e.clientX;
    rubDir = 0;
    rubReversals = 0;
    rubDist = 0;
    rubStart = Date.now();
    portraitHost.classList.add('is-rubbing');
    if (e.pointerType !== 'touch') {
      try { portraitHost.setPointerCapture(e.pointerId); rubCaptured = true; } catch {}
    }
  });
  portraitHost.addEventListener('pointermove', e => {
    if (!rubActive || (rubPointerId != null && e.pointerId !== rubPointerId)) return;
    const dxTotal = Math.abs(e.clientX - rubStartX);
    const dyTotal = Math.abs(e.clientY - rubStartY);
    if (e.pointerType === 'touch' && dyTotal > 14 && dyTotal > dxTotal) {
      stopRub(e);
      return;
    }
    if (e.pointerType === 'touch' && !rubCaptured && dxTotal > 10 && dxTotal > dyTotal * 1.25) {
      try { portraitHost.setPointerCapture(e.pointerId); rubCaptured = true; } catch {}
    }
    const now = Date.now();
    if (now - rubStart > 1000) {
      rubStart = now;
      rubReversals = 0;
      rubDist = 0;
      rubDir = 0;
      rubLastX = e.clientX;
      return;
    }
    const dx = e.clientX - rubLastX;
    if (Math.abs(dx) < 4) return;
    rubDist += Math.abs(dx);
    const dir = dx > 0 ? 1 : -1;
    if (rubDir && dir !== rubDir) rubReversals++;
    rubDir = dir;
    rubLastX = e.clientX;
    if (rubReversals >= 2 || rubDist > 58) triggerPetRub();
  });
  const stopRub = e => {
    rubActive = false;
    portraitHost.classList.remove('is-rubbing');
    releaseRubCapture(e?.pointerId ?? rubPointerId);
    rubPointerId = null;
  };
  portraitHost.addEventListener('pointerup', stopRub);
  portraitHost.addEventListener('pointercancel', stopRub);
  portraitHost.addEventListener('lostpointercapture', stopRub);
  portraitHost.addEventListener('pointerleave', e => {
    if (!rubCaptured && (rubPointerId == null || e.pointerId === rubPointerId)) stopRub(e);
  });

  cardVeil.classList.add('open');
  document.body.style.overflow = 'hidden';
  cardSheet.scrollTop = y;
  cardVeil.scrollTop = y;
  if (focused?.care) {
    const careButton = cardSheet.querySelector('[data-care="' + focused.care + '"]');
    (careButton?.disabled ? cardSheet.querySelector('.escapade-care-note button') || document.getElementById('playPet') : careButton)?.focus({ preventScroll: true });
  }
  else if (focused?.id) document.getElementById(focused.id)?.focus({ preventScroll: true });

  const nextCareBtn = document.getElementById('nextCare');
  if (nextCareBtn) bindNextCare(nextCareBtn, state);
  document.getElementById('petMotion').disabled = asleep;
  document.getElementById('residentScene').addEventListener('click',()=>{closeCard();window.dispatchEvent(new CustomEvent('shelflife:scene',{detail:{petId:pet.id}}));});
  document.getElementById('residentMugshot')?.addEventListener('click', () => {
    closeCard();
    const petIdx = Math.max(0, state.pets.findIndex(p => p.id === pet.id));
    openPostcard('mugshot', null, petIdx);
  });
  cardSheet.querySelectorAll('[data-pair-scene]').forEach(button => button.addEventListener('click', () => {
    const otherId = button.dataset.pairScene;
    const pair = availableShelfScenes(state, Date.now(), { petId: pet.id })
      .find(candidate => candidate.kind === 'pair' && candidate.actorIds.includes(otherId));
    if (!pair) {
      toast('Place both awake residents within two spaces on the same row, then try their scene.');
      return;
    }
    if (document.getElementById('theatreStop')?.hidden === false) {
      toast('Their stage is busy. Let the current scene finish first.');
      return;
    }
    const unavailable = sceneAvailability(state, { kind: 'pair', actorIds: pair.actorIds, manual: true });
    if (unavailable) { toast(unavailable); return; }
    closeCard();
    window.dispatchEvent(new CustomEvent('shelflife:scene',
      { detail: { kind: 'pair', actorIds: pair.actorIds } }));
  }));
  document.getElementById('petMotion').addEventListener('click', () => previewMotion(document.getElementById('cardPortraitHost')));
  wirePosition(state, pet.id, () => openCard(state, pet.id, true));
  if (pendingPosition != null) document.getElementById('residentPosition').value = pendingPosition;
  cardSheet.querySelectorAll('[data-care]').forEach(btn => {
    btn.addEventListener('click', () => {
      const need = btn.dataset.care;
      const result = careFor(state, pet, need);
      haptic(need === 'clean' ? 'success' : 'tap');
      toast(result.message);
      if (need === 'food') playFeed();
      else if (need === 'fuss') playFuss();
      else if (need === 'clean') playClean();
      window.dispatchEvent(new CustomEvent('shelflife:voice', { detail: { pet, kind: need } }));
      checkUnlocks(state);
      checkAchievements(state);
      // Update the open card in place before renderAll so bar transitions play
      // smoothly, the portrait sprite keeps breathing, and nextstep sees fresh
      // button disabled states.
      if (cardVeil.classList.contains('open') && openPetId === pet.id) {
        updateCardCareInPlace(state, pet);
      }
      renderAll(state);
      // After the update: resolve the portrait or shelf element the reaction
      // has to play on. reactTo finds the pet again by id, on the shelf and in
      // the portrait at once.
      reactTo(pet.id, need);
      const feedback = document.createElement('span');
      feedback.className = 'care-float ' + need;
      feedback.textContent = '+' + Math.round(result.gain) + (result.bondGained ? ' · +1 bond' : '') + (result.souls ? ' · +' + result.souls + ' souls' : '');
      (document.getElementById('cardPortraitFx') || document.getElementById('cardPortraitHost'))?.appendChild(feedback);
      setTimeout(() => feedback.remove(), 1400);
    });
  });
  document.getElementById('playPet')?.addEventListener('click', () => { closeCard(); window.dispatchEvent(new CustomEvent('shelflife:play', { detail: { petId: pet.id } })); });
  bindOnFileMore(state, pet);
  document.getElementById('cardClose').addEventListener('click', closeCard);
  // Rename and Rehome deliberately do NOT use the native prompt()/confirm():
  // Chrome silently suppresses them after "Prevent this page from creating
  // additional dialogs", and they are unreliable inside installed PWAs.
  document.getElementById('renameBtn').addEventListener('click', () => {
    const actions = document.querySelector('#cardSheet .card-actions');
    if (!actions || document.getElementById('renameField')) return;
    const row = document.createElement('div');
    row.className = 'inline-prompt';
    row.innerHTML =
      '<label for="renameField">New name</label>' +
      '<input type="text" id="renameField" maxlength="22" value="' + escapeHtml(pet.name) + '">' +
      '<button class="btn btn-primary btn-sm" id="renameSave">Save</button>' +
      '<button class="btn btn-ghost btn-sm" id="renameCancel">Cancel</button>';
    actions.insertAdjacentElement('afterend', row);
    const field = document.getElementById('renameField');
    field.focus();
    field.select();

    function commit() {
      const next = (field.value || '').trim();
      if (!next) { row.remove(); return; }
      pet.name = next.slice(0, 22);
      save();
      openCard(state, pet.id, true);
      renderAll(state);
    }
    document.getElementById('renameSave').addEventListener('click', commit);
    document.getElementById('renameCancel').addEventListener('click', () => row.remove());
    field.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); commit(); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); row.remove(); }
    });
  });
  document.getElementById('rehomeBtn').addEventListener('click', () => {
    const btn = document.getElementById('rehomeBtn');
    const promised = rehomeBlock(state, pet);
    if (promised) { toast(promised); return; }
    // Two-step confirm in-page: the first click arms it, the second commits.
    if (btn.dataset.armed !== '1') {
      btn.dataset.armed = '1';
      btn.textContent = 'Really rehome? It does not come back.';
      setTimeout(() => {
        if (btn.isConnected && btn.dataset.armed === '1') {
          btn.dataset.armed = '';
          btn.textContent = 'Rehome';
        }
      }, 4000);
      return;
    }
    const memories = storyState(state);
    memories.residents.unshift({ id: pet.id, name: pet.name, at: Date.now(), names: pet.names || [], grudges: pet.grudges, bond: pet.bond });
    memories.residents = memories.residents.slice(0, 36);
    remember(state, 'An empty space', pet.name + ' was rehomed. Its ' + pet.grudges + ' grievances remain in the museum.', Date.now(), 'resident');
    state.pets = state.pets.filter(x => x.id !== pet.id);
    state.slots = state.slots.map(s => s === pet.id ? null : s);
    state.pets.forEach(o => { o.needs.fuss = clamp(o.needs.fuss - 9, 0, 100); });
    addNote(state, pet.name + ' is gone. The others noticed immediately and said nothing.', 'the shelf', 'feud');
    if (state.pets.length) {
      addNote(state, pick([
        'They have counted themselves twice since.',
        'Nobody has taken the empty space. Nobody will.',
        'One of them asked whether there is a list, and whether it is on it.',
        'Somebody has put a crumb in the empty slot. Nobody will say whether it is an offering.'
      ]), 'the shelf', 'angry');
    }
    save();
    closeCard();
    renderAll(state);
  });
}

export function openPropCard(state, id) {
  const pr = propById(state, id);
  if (!pr) return;
  const def = PROPS[pr.kind] || { name: 'Unfamiliar furniture', desc: 'This belongs to a newer shelf.', ambient: ['It has not introduced itself.'], aura: {} };
  openPetId = null;
  const AURA_WORD = { food: 'hunger', fuss: 'boredom', clean: 'grime' };
  const auras = Object.entries(def.aura || {}).map(([k, v]) => AURA_WORD[k] + (v < 1 ? ' slows' : ' speeds up') + ' for neighbours');
  const scene = SHELF_SCENES.find(s=>s.propKind===pr.kind);
  const lit = pr.kind==='lamp' && lampIsOn(state,pr.id);
  cardSheet.innerHTML =
    '<div class="sheet-head"><div><h2>' + escapeHtml(def.name) + '</h2>' +
    '<div class="card-meta">' + escapeHtml(def.desc) + '</div></div>' +
    '<button class="btn btn-ghost btn-sm" id="cardClose">Close</button></div>' +
    '<div class="card-hero"><div class="card-portrait" data-prop="'+pr.kind+'" data-lit="'+lit+'">' + (PROP_ART[pr.kind] || '') + '</div><div>' +
    '<p class="bio">' + escapeHtml(pick(def.ambient)) + '</p>' +
    (pr.kind==='lamp'&&!lit?'<p class="hint">Switched off. No light, no calming glow, and nothing for the nocturnal residents to complain about.</p>':auras.length ? '<p class="hint">' + escapeHtml(auras.join('; ')) + '.</p>' : '<p class="hint">No practical effect. They like it anyway.</p>') +
    '</div></div>' +
    (scene?'<div class="prop-scene-actions"><strong>'+escapeHtml(scene.title)+'</strong><p>'+escapeHtml(scene.requirements)+'</p><button class="btn btn-primary" id="propScene">Invite a resident over</button>'+(pr.kind==='lamp'?'<button class="btn" id="lampSwitch" aria-pressed="'+lit+'">Switch '+(lit?'off':'on')+'</button>':'')+'<p>'+escapeHtml(sceneAvailability(state,{propId:pr.id,manual:true},Date.now()))+'</p></div>':'')+
    positionControl(state, pr.id) + '<div class="card-actions"><button class="btn btn-danger btn-sm" id="removeProp">Put it away</button></div>';
  cardVeil.classList.add('open');
  document.body.style.overflow = 'hidden';
  document.getElementById('cardClose').addEventListener('click', closeCard);
  document.getElementById('propScene')?.addEventListener('click',()=>{closeCard();window.dispatchEvent(new CustomEvent('shelflife:scene',{detail:{propId:pr.id}}));});
  document.getElementById('lampSwitch')?.addEventListener('click',()=>{toggleLamp(state,pr.id);renderAll(state);openPropCard(state,pr.id);document.getElementById('lampSwitch')?.focus({preventScroll:true});});
  wirePosition(state, pr.id, () => openPropCard(state, pr.id));
  document.getElementById('removeProp').addEventListener('click', () => {
    state.props = state.props.filter(x => x.id !== pr.id);
    state.slots = state.slots.map(x => x === pr.id ? null : x);
    addNote(state, def.name + ' has been put away. Somebody has noticed.', 'the shelf', 'note');
    save();
    closeCard();
    buildDecor(state);
    renderAll(state);
  });
}

// Lets main.js's periodic tick know which pet's card (if any) to silently
// refresh, without needing its own copy of this module's open-card state.
export function getOpenPetId() {
  return openPetId;
}

export function closeCard() {
  openPetId = null;
  cardVeil.classList.remove('open');
  document.body.style.overflow = '';
}

cardVeil.addEventListener('click', e => { if (e.target === cardVeil) closeCard(); });

document.addEventListener('click',e=>{if(e.target.closest('#appearanceBtn'))window.dispatchEvent(new CustomEvent('shelflife:edit',{detail:{petId:getOpenPetId()}}));});
