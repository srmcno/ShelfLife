// First, before anything reads the time or can break: the tester clock and the error buffer.
import './clock.js';
import './errors.js';
import './ui/calm.js';
import { initLife } from './ui/life.js';
import { initCounts } from './ui/device-counts.js';
import { initMysteries } from './ui/mysteries.js';
import { initPost } from './ui/weekly-post.js';
import { initWelcome } from './ui/welcome.js';
import { initEscapades } from './ui/escapades.js';
import { createBackup } from './backup.js';
import { initBackupTransfer } from './ui/backup.js';
import { cloud, sync, social, postbox, realtime, sharedLive, connectCloud } from './cloud/index.js';
import { initStore } from './ui/store.js';
import { initCloudUI } from './ui/cloud.js';
import { initFriends } from './ui/friends.js';
import { initSharedShelf } from './ui/shared-shelf.js';
import { initLiveDoorbell } from './ui/live-doorbell.js';
import { initLivePlay } from './ui/live-play.js';
import { initTrades } from './ui/trades.js';
import { initSocialInbox } from './ui/social-inbox.js';
import { initInstall } from './ui/install.js';
import { createPush } from './cloud/push.js';
import { DEPLOYED_VAPID_PUBLIC_KEY } from './cloud/deployment-config.js';
import { initPush } from './ui/push.js';
import { coven } from './ui/coven.js';
import './ui/kin.js';
import { initMischief } from './ui/mischief.js';
import './ui/coop.js'; // co-op: hired help and arcade duels, through the social registry
import './ui/social-court.js';
import './ui/postbox.js';
import { initGuests } from './ui/guests.js';
import { initPlayroom } from './ui/playroom.js';
import { initTheatreControls } from './ui/shelf-theatre.js';
import { lifeState, welcomeBack } from './engine/life.js';
import { artPersonality } from './engine/personality.js';
import { initStories } from './ui/stories.js';
import { initMayhem } from './ui/mayhem.js';
import { initNextStep } from './ui/nextstep.js';
import './ui/nextstep-extras.js';
import { initHelp } from './ui/glossary.js';
import { initCalm } from './ui/calm.js';
import { initArcade } from './ui/arcade.js';
import { initCourt } from './ui/court.js';
import { accrueMayhem } from './engine/mayhem.js';
import {
  state, save, addNote, pick, defaultNeeds, normalizeState, normalizePetArt, HOUR, Store, RECOVERY_KEY, loadFailed, backupDue
} from './state.js';
import { TRAIT_BY_ID } from './content/traits.js';
import { FALLBACK_NAMES } from './content/copy.js';
import { arrivalDraft } from './content/arrivals.js';
import { resolvePersonality } from './engine/creation.js';
import { tick, isNight, timePhase } from './engine/tick.js';
import { checkShelf, petLine, checkWait } from './engine/loop.js';
import { runBehavior, catchUpBehavior } from './engine/behavior.js';
import { doRounds } from './engine/care.js';
import { checkAchievements, ACHIEVEMENTS, INCIDENT_GROUPS, incidentProgress } from './engine/achievements.js';
import { checkUnlocks, totalBond } from './engine/unlocks.js';
import { advanceSchemes } from './engine/schemes.js';
import { initSchemeUI } from './ui/schemes.js';
import { initDialogs } from './ui/dialogs.js';
import { initPostcard } from './ui/postcard.js';
import { initStudio } from './art/studio.js';
import { starterLook } from './engine/wardrobe.js';
import { initAnimator, reactShelf, reactTo, previewMotion } from './art/animator.js';
import { applyDecor, initDecorUI } from './ui/decorUI.js';
import { initDrag } from './ui/drag.js';
import { renderAll, renderStatus, renderShelf, renderNotes, escapeHtml } from './ui/render.js';
import { toast, dismissToast } from './ui/toast.js';
import { watchArrivals } from './move.js';
import { nudgesAvailable, enableNudges, syncNudges, clearAwayNudges } from './notify.js';
import { initAlmanac } from './ui/almanac.js';
import { initCollections } from './ui/collections.js';
import { initReturns } from './ui/returns.js';
import { initNudgeSettings } from './ui/nudge-settings.js';
import { openCard, closeCard, getOpenPetId } from './ui/card.js';
import { initLamplight } from './art/lamplight.js';
import { setRoomAudioContext } from './audio/lamplight.js';
import { initSoundNoteHook, isMuted, toggleMuted } from './audio/sound.js';
import { initNarrator, initNarratorUI, isNarratorOn, toggleNarrator, stopSpeech } from './audio/narrator.js';
import { isNative, initNative, saveFile, hideSplash, watchAccountLinks } from './native.js';
import { everyMinute } from './scheduler.js';

// ---------- studio (pet creation) ----------

const dialogs = initDialogs({ onOpen: dismissToast });
initInstall();
document.getElementById('genMotion').addEventListener('click', () => previewMotion(document.getElementById('genMount')));
const studio = initStudio({
  // `art` arrives in one of the studio's two shapes — `{ creature }` from the
  // Grow tab, `{ body, stamps }` from the Draw tab. normalizePetArt reconciles
  // them into the one stored shape (see the art-model note in state.js), so
  // everything downstream of here is identical for both kinds of pet.
  onSave: (art, name, editingId, personalityDraft, outfitId) => {
    if(editingId){
      const existing=state.pets.find(p=>p.id===editingId);if(!existing)return;
      existing.art=normalizePetArt(art);
      // The newly approved artwork owns its anatomy, including drawn stamps.
      delete existing.anatomy;
      // Renaming has its own history-aware flow in the resident card.
      document.getElementById('lifeHub').dataset.key='';
      addNote(state,existing.name+' has updated its appearance. Same unresolved issues, improved packaging.','the dressing room','note');
      renderAll(state);return;
    }
    const slot = state.slots.indexOf(null);
    if (slot === -1) { toast('The shelf is full. Rehome someone first.'); return; }
    const finalName = (name || '').trim() || pick(FALLBACK_NAMES);
    const personality = resolvePersonality(personalityDraft);
    const traits = personality.traits;
    const pet = {
      id: 'p' + (state.seq++) + '_' + Date.now().toString(36),
      name: finalName,
      art: normalizePetArt(art),
      ...personality,
      born: Date.now(),
      needs: { food: 58, fuss: 54, clean: 66 },
      bond: 0, cared: 0, grudges: 0, grudgeStage: 0
    };
    if (!state.pets.length) {
      lifeState(state).introStarted = true;
      if (!state.firstKey && !lifeState(state).introDone) state.firstKey = 'waiting';
    }
    const look = starterLook(state, outfitId);
    if (look) pet.look = look;
    state.pets.push(pet);
    state.slots[slot] = pet.id;
    addNote(state, finalName + ' has moved in. ' + TRAIT_BY_ID[traits[0]].blurb + ' ' + pick([
      'It has inspected the edge. It will be staying.',
      'It brought nothing but a very small shovel. It will not say why.',
      'It introduced itself to everyone, then to the thing under the floorboards.',
      'It has unpacked. Mostly teeth. None of them its own.',
      'It has measured the shelf for a coffin. Its own, it says. Probably.'
    ]), 'the shelf', 'arrival');
    const anatomy = artPersonality(pet);
    if (anatomy.horns || anatomy.halo || anatomy.motion.canFlap) addNote(state, finalName + ': ' + anatomy.features[0].text, 'made this way', 'note');
    checkAchievements(state);
    advanceSchemes(state);
    // The guide can reach its emergency immediately, before a shelf tick.
    accrueMayhem(state);
    renderAll(state);
    requestAnimationFrame(()=>{reactTo(pet.id,'notice');toast(finalName+': '+TRAIT_BY_ID[traits[0]].blurb);});
  }
});

document.getElementById('newPetBtn').addEventListener('click', () => {
  if (state.slots.every(s => s !== null)) { toast('The shelf is full. Rehome someone first.'); return; }
  studio.open(totalBond(state));
});

window.addEventListener('shelflife:create', event => {
  if (document.querySelector('.veil.open') || state.slots.every(Boolean)) return;
  const draft = arrivalDraft(event.detail?.arrival);
  if (draft) studio.open(totalBond(state), null, draft);
});

// ---------- toolbar ----------
document.getElementById('shelfFocus')?.addEventListener('click',e=>{
  state.life ||= {};state.life.focusShelf=state.life.focusShelf!==true;
  document.body.classList.toggle('focus-shelf',state.life.focusShelf);
  e.currentTarget.setAttribute('aria-pressed',String(state.life.focusShelf));
  e.currentTarget.textContent=state.life.focusShelf?'Show all shelves':'Focus occupied shelves';save();
});

document.getElementById('roundsBtn').addEventListener('click', () => {
  const result = doRounds(state);
  toast(result ? result.message : 'There is nobody to do rounds for.');
  if (result?.cooling) return;
  checkUnlocks(state);
  checkAchievements(state);
  renderAll(state);
  // Staggered left to right, so doing the rounds reads as you going down the
  // line rather than the whole shelf twitching at once.
  reactShelf(state.slots.filter(Boolean), 'rounds');
});

document.getElementById('checkBtn').addEventListener('click', () => {
  const wait = checkWait(state);
  if (wait > 0) { toast('Still listening. Give them ' + Math.ceil(wait / 1000) + ' seconds.'); return; }
  const before = state.noteCount || 0;
  checkShelf(state); // already calls checkUnlocks internally
  checkAchievements(state);
  renderAll(state);
  // The shelf reacts before the notes are read: everyone glances up at once,
  // staggered, the way a room does when the door opens.
  reactShelf(state.slots.filter(Boolean), 'notice');
  window.dispatchEvent(new CustomEvent('shelflife:checked', { detail: { added: (state.noteCount || 0) - before } }));
});

let clearedNotes = null;
document.getElementById('clearNotes').addEventListener('click', () => {
  const button = document.getElementById('clearNotes');
  if (clearedNotes) {
    state.notes = [...state.notes, ...clearedNotes].slice(0, 40);
    clearedNotes = null;
    button.dataset.undo = '';
    button.textContent = 'Clear notes';
    toast('Notes restored. They kept copies.');
  } else {
    clearedNotes = state.notes.slice();
    state.notes = [];
    button.dataset.undo = 'true';
    button.textContent = 'Undo clear';
  }
  save();
  renderNotes(state);
});

// Object URLs for downloads are kept until the page goes away: iOS asks the
// player to confirm a download, and revoking after half a second handed the
// confirmation an empty file.
const downloadUrls = [];
function offerDownload(text, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  downloadUrls.push(a.href);
  setTimeout(() => a.remove(), 1000);
}
window.addEventListener('pagehide', () => { downloadUrls.splice(0).forEach(u => URL.revokeObjectURL(u)); });
// In the app a WebView cannot download, so a file goes to the share sheet
// instead. Resolves true once it has been handed over.
const SAVE_RESULTS = { cancelled: 'No copy made. The residents noticed.', failed: 'The copy could not be made. Try Move to another device.' };
async function offerSave(text, name) {
  const result = await saveFile({ name, data: text, title: 'My Shelf Life backup' });
  if (SAVE_RESULTS[result]) toast(SAVE_RESULTS[result]);
  return result === 'shared';
}

// "1 pets and 1 pieces of furniture" is the kind of sentence that makes a player
// trust the rest of the screen slightly less. Counts get their own noun.
function countOf(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }

// The reminder itself (when a shelf is worth nagging about) lives in state.js so
// it can be tested without a DOM; this end only paints it.
const backupBanner = document.getElementById('backupBanner');
let cloudUI = null;
function syncBackupBanner() {
  if (!backupBanner) return;
  const due = backupDue(state) && !cloudUI?.covers();
  backupBanner.hidden = !due;
  cloudUI?.nudge();
  if (!due) return;
  const text = document.getElementById('backupBannerText');
  if (text) {
    text.textContent = state.lastBackup
      ? 'It has been a while since you took a copy of this shelf. They cannot be re-drawn.'
      : countOf(state.pets.length, 'resident') + (isNative() ? ' live only on this phone. Uninstalling the app ends them.' : ' live only in this browser. Clearing site data ends them.');
  }
}
document.getElementById('backupNow')?.addEventListener('click', () => {
  document.getElementById('exportBtn').click();
  backupBanner.hidden = true;
});
document.getElementById('backupLater')?.addEventListener('click', () => {
  state.backupSnooze = Date.now();
  save();
  backupBanner.hidden = true;
  toast('Noted. They will bring it up again.');
});

function markBackup(created) {
  state.lastBackup = created;
  save();
  syncBackupBanner();
}
if (isNative()) document.querySelector('#exportBtn small').textContent = 'Save or send a copy';
document.getElementById('exportBtn').addEventListener('click', async () => {
  const backup = createBackup(state);
  if (isNative()) { if (await offerSave(backup.text, backup.name)) markBackup(backup.created); return; }
  offerDownload(backup.text, backup.name);
  markBackup(backup.created);
});
initBackupTransfer({ state, download: offerDownload, markBackup });

let pendingRestore = null;
const restoreVeil = document.getElementById('restoreVeil');
function cancelRestore() { pendingRestore = null; restoreVeil.classList.remove('open'); }
document.getElementById('restoreCancel').addEventListener('click', cancelRestore);
restoreVeil.addEventListener('click', e => { if (e.target === restoreVeil) cancelRestore(); });
document.getElementById('restoreBackup').addEventListener('click', () => document.getElementById('exportBtn').click());
// Replaces the live shelf with one that has already been through normalizeState.
// A restored backup and a chosen cloud copy both arrive this way.
function applyRestoredState(normalized) {
  stopSpeech();
  closeCard();
  clearedNotes = null;
  document.getElementById('clearNotes').dataset.undo = '';
  document.getElementById('clearNotes').textContent = 'Clear notes';
  Object.keys(state).forEach(k => delete state[k]);
  Object.assign(state, normalized);
  // Account-bound views must establish their context before this copy renders.
  window.dispatchEvent(new CustomEvent('shelflife:state-replacing'));
  tick(state);
  catchUpBehavior(state);
  advanceSchemes(state);
  welcomeBack(state);
  applyDecor(state);
  syncNight();
  renderAll(state);
  syncAudioButtons();
  // Controls that paint themselves from settings (Calm, nudges, haptics) repaint here.
  window.dispatchEvent(new CustomEvent('shelflife:state-replaced'));
  // Trading settles anything this copy of the shelf predates (src/ui/trades.js).
  window.dispatchEvent(new CustomEvent('shelflife:restored'));
}
document.getElementById('restoreConfirm').addEventListener('click', () => {
  if (!pendingRestore) return;
  applyRestoredState(pendingRestore);
  cancelRestore();
  toast('Shelf restored. Everyone has an opinion about the journey.');
});

// ---------- cloud save (inert unless src/cloud/config.js is filled in) ----------
const CLOUD_ARRIVALS = {
  arrived: 'Your shelf has arrived from the cloud. Everyone is accounted for.',
  newer: 'Caught up with your other device. Nobody noticed you were gone.',
  chosen: 'The cloud copy is on the shelf now.',
  undo: 'Swapped back. Everyone is pretending nothing happened.'
};
const push = createPush({ cloud, publicKey: DEPLOYED_VAPID_PUBLIC_KEY });
initPush(push);
void push.start();
sync.setBeforeAccountExit(() => push.unsubscribe());
cloud.setBeforeAccountSwitch(() => push.unsubscribe());
cloudUI = initCloudUI({ cloud, sync, getState: () => state, onChange: () => syncBackupBanner() });
const friendsUI = initFriends({ state, cloud, sync, social, sharedLive, coven, postbox, openCloud: () => cloudUI?.open(), onRefresh: () => renderAll(state) });
initSharedShelf({ state, cloud, social, realtime, sharedLive, coven, save, renderAll });
initLiveDoorbell({ state, cloud, social, postbox, realtime, sharedLive, refreshFriends: () => friendsUI?.refresh?.() });
initLivePlay({ state, cloud, social, realtime, sharedLive, save, renderAll });
initGuests({ state, postbox, social, save });
initTrades({ state, cloud, social, save, renderAll: () => renderAll(state), toast });
initMischief({ state, cloud, social, refresh: () => renderAll(state) });
// A shelf that just moved here from the old address says so, once.
watchArrivals(window, line => setTimeout(() => toast(line), 1200));
connectCloud({
  applyRemote: (next, { reason } = {}) => {
    applyRestoredState(next);
    toast(CLOUD_ARRIVALS[reason] || CLOUD_ARRIVALS.chosen);
    return true;
  },
  // Never swap the shelf out from under a game or a resident's card.
  canApply: () => !document.querySelector('.veil.open:not(#cloudVeil):not(#friendsVeil)') &&
    (!document.querySelector('#friendsVeil.open') || !!document.querySelector('#friendsVeil.open .fr-guest:not([hidden])'))
});
if (cloud.configured) {
  async function finishProvider(callback) {
    try {
      let friends = false;
      const session = await cloud.completeProviderSignIn(callback, result => { friends = result.fromFriends; });
      if (!session) return;
      const info = await sync.afterSignIn();
      if (cloud.userId() !== session.user.id) return;
      if (friends && !info.conflict && !info.repairable && info.status === 'idle') {
        await friendsUI.open();
      } else {
        friendsUI?.close();
        cloudUI.open();
      }
    } catch (error) { friendsUI?.close(); cloudUI?.showError(error); }
  }
  if (isNative()) watchAccountLinks(finishProvider);
  else void finishProvider();
}
const recoveryBtn = document.getElementById('recoveryBtn');
recoveryBtn.hidden = !Store.get(RECOVERY_KEY);
document.getElementById('recoveryWarn').hidden = !loadFailed;
recoveryBtn.addEventListener('click', () => (isNative() ? offerSave : offerDownload)(Store.get(RECOVERY_KEY), 'shelf-life-recovery.json'));
const importFile = document.getElementById('importFile');
// Android's file picker filters by the type another app recorded, and a backup
// saved from an email is often just "a file". Restore checks the contents anyway.
if (isNative()) importFile.removeAttribute('accept');
document.getElementById('importBtn').addEventListener('click', () => importFile.click());
importFile.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 12 * 1024 * 1024) { toast('That backup is too large. Choose a Shelf Life JSON or text backup under 12 MB.'); e.target.value = ''; return; }
  const fr = new FileReader();
  fr.onerror = () => { toast('That file could not be read. Try choosing it again.'); e.target.value = ''; };
  fr.onload = () => {
    try {
      const normalized = normalizeState(JSON.parse(fr.result));
      if (!normalized) throw new Error('bad save file');
      pendingRestore = normalized;
      document.getElementById('restoreSummary').textContent =
        'This backup contains ' + countOf(normalized.pets.length, 'resident') + ' and ' +
        countOf(normalized.props.length, 'piece of furniture', 'pieces of furniture') + '. ' +
        (state.pets.length
          ? 'It will replace the ' + countOf(state.pets.length, 'resident') + ' on your current shelf.'
          : 'Your shelf is empty, so nothing here will be lost.');
      document.getElementById('restoreVeil').classList.add('open');
    } catch (err) {
      toast('That file did not load.');
    }
    e.target.value = '';
  };
  fr.readAsText(file);
});

// ---------- audio toggles ----------

const muteBtn = document.getElementById('muteBtn');
const narratorBtn = document.getElementById('narratorBtn');

// No emoji. A full-colour OS glyph is the most saturated thing on the page and
// these sit in a dark menu next to hand-drawn creatures that are supposed to be
// the only saturated things in the frame. The aria-pressed state already says
// which way each toggle is set; the word says the rest.
function setTrayLabel(btn, label, sub) {
  const span = btn.querySelector('span') || btn.appendChild(document.createElement('span'));
  span.textContent = label;
  const small = btn.querySelector('small') || btn.appendChild(document.createElement('small'));
  if (sub) small.textContent = sub;
}
function syncAudioButtons() {
  muteBtn.setAttribute('aria-pressed', String(isMuted()));
  setTrayLabel(muteBtn, isMuted() ? 'Muted' : 'Sound', isMuted() ? 'Small noises, off' : 'Small noises');
  narratorBtn.setAttribute('aria-pressed', String(isNarratorOn()));
  setTrayLabel(narratorBtn, isNarratorOn() ? 'Narrator' : 'Narrator off', isNarratorOn() ? 'Reads the notes aloud' : 'The notes stay on paper');
}
// Nudges: local notifications, only in the installed app where the plugin exists.
const nudgeBtn = document.getElementById('nudgeBtn');
function syncNudgeButton() {
  nudgeBtn.hidden = !nudgesAvailable();
  nudgeBtn.setAttribute('aria-pressed', String(!!state.settings.nudges));
  setTrayLabel(nudgeBtn, state.settings.nudges ? 'Nudges on' : 'Nudges off', state.settings.nudges ? 'A buzz when something goes wrong' : 'Silence, until something goes wrong');
}
nudgeBtn.addEventListener('click', async () => {
  if (!state.settings.nudges) {
    const answer = await enableNudges();
    if (answer !== 'granted') { toast('The phone said no. You can change that in its settings.'); return; }
    state.settings.nudges = true;
  } else state.settings.nudges = false;
  state.settings.nudgeAsked = true;
  // The listener below updates the button and the schedule, and the per-kind switches listen too.
  save(); window.dispatchEvent(new CustomEvent('shelflife:nudges'));
});
window.addEventListener('shelflife:nudges', () => { syncNudgeButton(); syncNudges(state); });
syncNudgeButton();
muteBtn.addEventListener('click', () => { if (toggleMuted()) stopSpeech(); syncAudioButtons(); });
narratorBtn.addEventListener('click', () => { toggleNarrator(); syncAudioButtons(); });

// ---------- incidents (achievements log) ----------

const incidentsVeil = document.getElementById('incidentsVeil');
const incidentsSheet = document.getElementById('incidentsSheet');

function closeIncidents() {
  incidentsVeil.classList.remove('open');
  document.body.style.overflow = '';
}

function renderIncidents() {
  const unlocked = new Set(state.achievements);
  // The check-in streak used to be a ninth pill on the status rail. It is a log
  // entry, not a vital sign, so it lives here now — next to the other things
  // that have happened.
  const streak = state.streak.count || 0;
  let html = '<div class="sheet-head"><div><h2>Incidents</h2><div class="card-meta">' +
    unlocked.size + ' of ' + ACHIEVEMENTS.length + ' on record' +
    (streak ? ' &middot; checked in ' + streak + (streak === 1 ? ' day' : ' days') + ' running' : '') +
    '</div></div>' +
    '<button class="btn btn-ghost btn-sm" id="incidentsClose">Close</button></div>';
  html += '<p class="incident-explainer">Your household milestones live here. Care for residents, play together and watch relationships develop. Each unfinished card tells you what to try; completed incidents stay on record.</p>';
  // In chapters, so the parts of the shelf a player has never touched are visible
  // as gaps rather than buried in one long list.
  const when = state.achievementAt || {};
  const dated = ts => Number.isFinite(ts)
    ? new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : null;
  INCIDENT_GROUPS.forEach(group => {
    const entries = group.ids.map(id => ACHIEVEMENTS.find(a => a.id === id)).filter(Boolean);
    if (!entries.length) return;
    const done = entries.filter(a => unlocked.has(a.id)).length;
    html += '<div class="incident-group"><h3>' + escapeHtml(group.title) +
      '<span>' + done + '/' + entries.length + '</span></h3>';
    entries.forEach(a => {
      const has = unlocked.has(a.id);
      const on = has ? dated(when[a.id]) : null;
      const progress = has ? null : incidentProgress(state, a.id);
      html += '<div class="incident' + (has ? '' : ' locked') + '"><div><b>' +
        escapeHtml(a.label) + '</b><p>' +
        escapeHtml(has ? a.desc : a.hint || 'Something has not happened here yet.') + '</p>' +
        (progress
          ? '<span class="incident-progress"><i style="width:' +
            Math.round(progress.have / progress.need * 100) + '%"></i></span>' +
            '<small>' + progress.have + ' of ' + progress.need + '</small>'
          : '') +
        '</div>' + (on ? '<time>' + escapeHtml(on) + '</time>' : '') + '</div>';
    });
    html += '</div>';
  });
  incidentsSheet.innerHTML = html;
  document.getElementById('incidentsClose').addEventListener('click', closeIncidents);
}

document.getElementById('incidentsBtn').addEventListener('click', () => {
  renderIncidents();
  incidentsVeil.classList.add('open');
  document.body.style.overflow = 'hidden';
});
incidentsVeil.addEventListener('click', e => { if (e.target === incidentsVeil) closeIncidents(); });

// ---------- wire the remaining self-contained widgets ----------

initMayhem(state, () => renderAll(state));
initAlmanac(state, () => renderAll(state));
initCollections(state, () => renderAll(state));
initReturns(state, () => renderAll(state));
initNudgeSettings(state);
initNextStep(state, () => renderAll(state), { getOpenPetId });
initCalm(state, { save, onChange: () => renderAll(state) });
initArcade(state, () => renderAll(state), { social });
initCourt(state, () => renderAll(state), { social, cloud });
initSocialInbox({ cloud, social, postbox });
// Non-boot secondary UI sheets load after first paint (or immediately on interaction).
let secondaryPromise = null;
function loadSecondary() {
  if (secondaryPromise) return secondaryPromise;
  secondaryPromise = Promise.all([
    import('./ui/testers.js').then(m => m.initTesters({ state, cloud, save, refresh: () => renderAll(state) })),
    import('./ui/album.js').then(m => m.initAlbum(state, cloud, social, sync)),
    import('./ui/gazette.js'),
    import('./ui/discovery.js'),
    import('./ui/parlour.js')
  ]).catch(() => { secondaryPromise = null; });
  return secondaryPromise;
}
for (const id of ['tabMore', 'tabFriends', 'museumBtn', 'helpBtn', 'quickHelp']) {
  document.getElementById(id)?.addEventListener('pointerdown', () => { void loadSecondary(); }, { once: true });
}
requestAnimationFrame(() => { setTimeout(() => { void loadSecondary(); }, 0); });
initSchemeUI(state, () => renderAll(state));
initLife(state, () => renderAll(state));
initWelcome(state, () => renderAll(state));
initPost(state, () => renderAll(state));
initMysteries(state, () => renderAll(state));
initEscapades(state, () => renderAll(state));
initPlayroom(state, () => renderAll(state), { social, sharedLive });
initStories(state, () => renderAll(state), id => openCard(state, id, true));
window.addEventListener('shelflife:care', e => {
  openCard(state, e.detail?.petId);
  const focus=e.detail?.focus;
  if (focus!=='meeting' && focus!=='milestone')return;
  requestAnimationFrame(()=>{
    const item=document.getElementById(focus==='meeting'?'houseEventOpen':'houseBirthday');
    if(!item)return;
    const details=item.closest('details');
    if(details)details.open=true;
    item.focus({preventScroll:true});
    (details || item).scrollIntoView({block:'center',behavior:'instant'});
  });
});
window.addEventListener('shelflife:edit', e => {const pet=state.pets.find(p=>p.id===e.detail?.petId);if(pet){closeCard();studio.open(totalBond(state),pet);}});
initDecorUI(state);
window.addEventListener('shelflife:key-room',()=>applyDecor(state));
initStore({ cloud, state, sync });
initDrag(state);
// One shared director for every pet on the shelf. getPet lets it read a pet's
// traits for thought-bubble copy without art/ importing state.js.
// Night on the shelf: css/style.css dims the case and lets the eyes catch the
// light. Checked once a minute so the room changes while the game sits open.
initPostcard();
initCounts();

function syncNight() {
  document.body.classList.toggle('night', isNight());
  const phase = timePhase();
  if (document.body.dataset.timePhase !== phase) document.body.dataset.timePhase = phase;
  setRoomAudioContext({ timePhase: phase });
  const now = new Date();
  const cab = document.getElementById('cabinet');
  if (cab) {
    const mins = now.getMinutes();
    const hrs = now.getHours() % 12;
    cab.style.setProperty('--clock-hr', (hrs * 30 + mins * 0.5).toFixed(1) + 'deg');
    cab.style.setProperty('--clock-min', (mins * 6).toFixed(1) + 'deg');
    cab.dataset.witching = (now.getHours() === 3 || phase === 'witching') ? '1' : '';
  }
}
syncNight();
everyMinute(syncNight);
initAnimator({ getPet: id => state.pets.find(p => p.id === id) || null });
const shelfTheatre = initTheatreControls({ getState: () => state, refresh: () => renderAll(state) });
initNarrator();
initNarratorUI();
initSoundNoteHook();
initLamplight();

// ---------- boot ----------

function syncStorageWarning() { document.getElementById('storageWarn').hidden = Store.persistent; }
window.addEventListener('shelflife:storage', syncStorageWarning);
syncStorageWarning();
// Help: the labelled button, the More entry and every "what is this?" link open
// the same sheet (ui/glossary.js) and focus comes back to whichever asked.
initHelp(state);

// Coming back to a pile of disasters is the point; say so once, briefly.
function announceMayhem(added) {
  if (!added || !state.pets.length) return;
  const n = state.mayhem.queue.length;
  toast(n === 1 ? 'While you were out, something went wrong. It is waiting above the shelf.' : 'While you were out, ' + n + ' things went wrong. They are waiting above the shelf.');
}

(function boot() {
  applyDecor(state);
  syncNight();
  const away = (Date.now() - state.lastTick) / HOUR;
  tick(state);
  catchUpBehavior(state);
  advanceSchemes(state);
  const newTrouble = accrueMayhem(state);
  welcomeBack(state);
  renderAll(state);
  announceMayhem(newTrouble);
  if (state.pets.length && away > 6) {
    const worst = state.pets.slice().sort((a, b) =>
      (a.needs.food + a.needs.fuss + a.needs.clean) - (b.needs.food + b.needs.fuss + b.needs.clean)
    )[0];
    const line = petLine(state, worst);
    addNote(state, line.text, worst.name, line.kind);
    save();
    renderNotes(state);
  }
  syncAudioButtons();
  syncBackupBanner();
  clearAwayNudges(); // opened: the way-back notes are for someone who is not here
  // The static page shows the room and a candle while the modules load; the
  // controls that only work once the game is running wait for this (css/polish.css).
  document.body.classList.add('booted');
})();

setInterval(() => {
  if (document.hidden || shelfTheatre.isPlaying() || document.getElementById('livePlayVeil').classList.contains('open') || document.getElementById('arcadeVeil').classList.contains('open') || document.getElementById('courtVeil').classList.contains('open') || document.getElementById('studioVeil').classList.contains('open')) return;
  if (tick(state)) {
    advanceSchemes(state);
    accrueMayhem(state);
    const behavior = runBehavior(state); // self-rate-limited to PASS_INTERVAL_MS
    renderAll(state);
    const openId = getOpenPetId();
    if (openId && !document.getElementById('renameField') && !document.querySelector('#rehomeBtn[data-armed="1"]')) openCard(state, openId, true);
    const routine = behavior?.mischief;
    if (routine && ['preen', 'company'].includes(routine.act)) {
      reactTo(routine.target, routine.need);
      if (routine.pet !== routine.target) reactTo(routine.pet, 'fuss', 120);
    }
  }
}, 30000);

// Catch up immediately after waking a sleeping phone or returning to the tab.
function goingAway() { lifeState(state).lastSeen = Date.now(); save(); stopSpeech(); syncNudges(state); }
function comingBack() {
  tick(state);
  catchUpBehavior(state);
  advanceSchemes(state);
  const newTrouble = accrueMayhem(state);
  welcomeBack(state);
  renderAll(state);
  clearAwayNudges();
  if (!document.querySelector('.veil.open')) announceMayhem(newTrouble);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { goingAway(); return; }
  comingBack();
});
window.addEventListener('pagehide', () => { lifeState(state).lastSeen = Date.now(); save(); syncNudges(state); });
// The installed app's own pause and resume (src/native.js); never fired on the web.
window.addEventListener('shelflife:pause', goingAway);
window.addEventListener('shelflife:resume', comingBack);
initNative({ closeSheet: dialogs.closeActive, save: () => { lifeState(state).lastSeen = Date.now(); save(); } });
hideSplash();

// ---------- service worker ----------
// Without this the manifest still makes the game "installable", but there is no
// offline support and no caching at all — service-worker.js was dead code.
// Registered last so a failure here can never block the game from booting.
// The installed app ships its own files and updates through the store, so it
// has no worker and never offers "Save & refresh".
if ('serviceWorker' in navigator && !isNative()) {
  // Listen from the first moment: a fresh worker can finish installing before
  // this page's own load event, and a controllerchange with nobody listening
  // is an update the player is never told about.
  let wasControlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!navigator.serviceWorker.controller) return;
    if (wasControlled) document.getElementById('updateBanner').hidden = false;
    // First installation is silent, but this tab is now eligible for later
    // update notices even if the player has never reloaded it.
    wasControlled = true;
  });
  const registerWorker = () => {
    // Registration already checks for updates. A second request can race an immediate reload in WebKit.
    navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' }).catch(() => {
      // Offline first visits may not have an update available.
    });
  };
  if (document.readyState === 'complete') registerWorker();
  else window.addEventListener('load', registerWorker, { once: true });
}

document.getElementById('refreshGame').addEventListener('click', () => {
  if (document.querySelector('.veil.open')) { toast('Finish this little interaction first, then refresh.'); return; }
  if (!save()) { toast('Back up your shelf before refreshing: this browser could not save.'); return; }
  window.location.reload();
});
