import { initSignIn } from './signin.js';
import { actionText } from './cloud.js';
import { covenState } from '../coven-state.js';
// The Friends sheet: one hub in three places.
//   Home       your postbox, requests, the friends list (portraits, level, a dot
//              for mail), your code and name, Do not disturb, and the sections
//              other features register.
//   A friend   their household, cabinet, guestbook, your history together and
//              every registered friend action, with the unavailable ones saying why.
//   Postbox    one list of everything every registered source sent you.
// Visiting a friend's shelf (read only, waves and papers) and serving papers
// live here too. Only built when cloud save is configured; the tray button
// offers the same sign-in controls to guests as the Cloud save sheet.
//
// Features plug in through src/ui/social-registry.js and never edit this file.
// Everything a friend wrote arrives through the readers in src/cloud/ and is
// printed through esc(). Nothing from the server is ever markup.
import { cleanCode, formatCode, socialText, guestPet } from '../cloud/social.js';
import { emptyState, loadingState } from './fx.js';
import { PLAY_URL } from '../backup.js';
import { isNative, shareText } from '../native.js';
import { TRAIT_BY_ID } from '../content/traits.js';
import { FEUDS, FEUD_LINES, TRUCE_LINES } from '../content/feuds.js';
import { RANKS } from '../content/mayhem.js';
import { COURT_CASES } from '../content/court.js';
import { COURT_BY_ID, docketToday, summonsReward } from '../engine/court.js';
import { CURIO_BY_ID } from '../engine/mayhem.js';
import { MOMENTS } from '../album-state.js';
import { roomScene } from '../art/wardrobe.js';
import { renderPetSprite } from '../art/sprite.js';
import { curioSVG } from '../art/curios.js';
import { save } from '../state.js';
import { timeAgo, cloudTrayLabel } from './cloud.js';
import { toast } from './toast.js';
import { friendActions, friendsSections, postboxSources, postboxCount, socialView, renderSafely, setSocialContext } from './social-registry.js';
import { friendLevel } from '../engine/visits.js';
import { roomLook } from '../cloud/shelf-extras.js';
import { HISTORY_KINDS, DND, WAVE_LINES, POKE_LINES, WAVE_SENT } from '../content/postbox.js';
import { CloudError } from '../cloud/client.js';

// Pasting is never a navigation. Only a single invitation on the exact
// public game path (including the former production URL) is a referral.
export function invitationCode(value) {
  let url;
  try { url = new URL(value); } catch { return null; } // ordinary friend code
  const publicSite = new URL(PLAY_URL);
  const known = url.origin === publicSite.origin && url.pathname === publicSite.pathname ||
    url.origin === 'https://shelflife-game.vercel.app' && url.pathname === '/';
  const codes = url.searchParams.getAll('invite');
  if (!known || url.username || url.password || url.hash || codes.length !== 1 ||
      !/^[a-z0-9]{8}$/i.test(codes[0])) return '';
  return cleanCode(codes[0]);
}

function inviteTerms(state) {
  return 'New accounts can register one referral in their first 14 days. Become friends and play on 3 different days to earn matching portrait frames.' +
    (state.testing?.countDays === false ? ' Play-day counting is off. Your days will not count unless you turn it on in More → Help improve the game.' : '');
}

// The wrappers in src/cloud/ already word their refusals; anything else is the cloud's fault.
const errorText = error => error instanceof CloudError && error.message ? error.message : socialText(error);

import { esc } from '../esc.js';
export { esc };
export const MOOD_LINES = { content: 'Content. Suspiciously so.', fine: 'Fine, it says.', annoyed: 'Annoyed at someone.', furious: 'Furious. Do not knock.' };
export const REPORT_REASONS = ['A rude name', 'A rude drawing', 'Bothering me', 'Something else'];
const ACTION_ICONS = {
  house: '<path d="M3 11 12 3l9 8M5 10v10h14V10M9 20v-6h6v6"/>',
  gavel: '<path d="m5 5 6 6m-4-8 6 6m-2 2 7 7M4 20h12"/>',
  scales: '<path d="M12 3v17M5 7h14M7 7l-4 7h8L7 7Zm10 0-4 7h8l-4-7ZM8 20h8"/>',
  bed: '<path d="M3 19V8m0 7h18v4M7 15v-4h5a3 3 0 0 1 3 3v1M18 15v-3h3v3"/>',
  swap: '<path d="M4 8h15l-3-3m4 11H5l3 3"/>',
  swords: '<path d="m4 3 11 11m-3 1 4-4m-3 5-3 3M20 3 9 14m3 1-4-4m3 5 3 3"/>',
  candle: '<path d="M8 10h8v10H8zM12 3c-3 3-2 5 0 5s3-2 0-5ZM6 20h12"/>',
  gift: '<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C5 7 6 2 9 4l3 3Zm0 0c7 0 6-5 3-3l-3 3Z"/>',
  quill: '<path d="M4 20c3-9 7-14 16-17-2 9-7 14-16 17Zm5-5 6-5"/>',
  door: '<path d="M5 21V4l12-1v18M3 21h18M13 12h.1"/>',
  eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/>',
  heart: '<path d="M12 20 4 12C0 7 6 3 9 6l3 3 3-3c3-3 9 1 5 6l-8 8Z"/>',
  basket: '<path d="M3 10h18l-2 10H5L3 10Zm4 0 5-7 5 7M9 13v4m6-4v4"/>'
};
const ACTION_ICON_BY_ID = { 'visit-shelf': 'house', serve: 'gavel', 'serve-sealed': 'gavel', 'hear-together': 'scales', invite: 'bed', trade: 'swap', 'coop-duel': 'swords', 'coven-invite': 'candle', treat: 'gift', sign: 'quill', 'mischief-knock': 'door', 'mischief-hex': 'eye', 'mischief-help': 'heart', 'kin-basket': 'basket' };
function actionIcon(action) {
  if (typeof action.icon === 'string' && /^<svg(?:\s|>)/i.test(action.icon.trim())) return action.icon;
  const name = Object.hasOwn(ACTION_ICONS, action.icon) ? action.icon : ACTION_ICON_BY_ID[action.id];
  const icon = Object.hasOwn(ACTION_ICONS, name) ? ACTION_ICONS[name] : '';
  return icon ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icon + '</svg>' : '';
}
const ACTION_GROUPS = [
  { id: 'visit', label: 'Visit & play', ids: ['visit-shelf', 'coop-duel', 'parlour'] },
  { id: 'court', label: 'Shelf Court', ids: ['serve-sealed', 'hear-together', 'serve'] },
  { id: 'gifts', label: 'Visits, gifts & trades', ids: ['treat', 'invite', 'trade', 'sign', 'mischief-help', 'kin-basket'] },
  { id: 'mischief', label: 'Mischief & coven', ids: ['mischief-hex', 'mischief-knock', 'coven-invite'] }
];
const MAIL_FILTERS = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'unread', label: 'Unread', match: x => !!x.item.unread },
  { id: 'court', label: 'Court', match: x => ['summons', 'verdicts', 'joint-bench'].includes(x.source.id) },
  { id: 'gifts', label: 'Visits & gifts', match: x => ['visits', 'gifts', 'signatures', 'waves', 'trades'].includes(x.source.id) || x.source.id.startsWith('kin') },
  { id: 'play', label: 'Games & mischief', match: x => x.source.id === 'parlour' || x.source.id.startsWith('coop') || x.source.id.startsWith('mischief') || x.source.id.startsWith('coven') }
];
const WATCH_LINES = [
  '{a} and {b} would sit on opposite ends of the plank and pretend the middle was lava.',
  '{a} has already drafted a polite note about {b}’s posture. {b} would frame it.',
  '{a} would offer {b} half a biscuit, then measure both halves with a ruler.',
  '{b} would watch {a} from behind the lamp until somebody blinked first.',
  '{a} and {b} would form a committee of two and immediately deadlock.'
];
const curly = s => String(s ?? '').replace(/'/g, '’').replace(/"([^"]*)"/g, '“$1”');
const hashSeed = s => [...String(s)].reduce((h, c) => ((h << 5) - h + c.charCodeAt(0)) | 0, 0);
export function pairChemistry(mine, theirs) {
  const myTraits = mine?.traits || [], theirTraits = theirs?.traits || [];
  const seed = Math.abs(hashSeed((mine?.id || mine?.name || 'a') + ':' + (theirs?.id || theirs?.name || 'b')));
  const fillPair = line => curly(line).replaceAll('{a}', mine?.name || 'Yours').replaceAll('{b}', theirs?.name || 'Theirs');
  for (const t1 of myTraits) for (const t2 of theirTraits) {
    if (FEUDS.some(([x, y]) => (x === t1 && y === t2) || (x === t2 && y === t1))) {
      const n1 = TRAIT_BY_ID[t1]?.name || t1, n2 = TRAIT_BY_ID[t2]?.name || t2;
      return { kind: 'feud', rank: 0, badge: 'Natural feud', detail: n1 + ' vs ' + n2, line: fillPair(FEUD_LINES[seed % FEUD_LINES.length]) };
    }
  }
  const shared = myTraits.find(t => theirTraits.includes(t));
  if (shared) {
    return { kind: 'kin', rank: 1, badge: 'Thick as thieves', detail: 'Both ' + (TRAIT_BY_ID[shared]?.name || shared), line: fillPair(TRUCE_LINES[seed % TRUCE_LINES.length]) };
  }
  const detail = [TRAIT_BY_ID[myTraits[0]]?.name, TRAIT_BY_ID[theirTraits[0]]?.name].filter(Boolean).join(' meets ') || 'Quietly sizing each other up';
  return { kind: 'watch', rank: 2, badge: 'Watching each other', detail, line: fillPair(WATCH_LINES[seed % WATCH_LINES.length]) };
}
const WAVE_REACTIONS = {
  wave: {
    content: ['Blinked once. That counts as warmth.', 'Offered a small, dignified nod.', 'Pretended not to notice, then waved back.'],
    fine: ['Acknowledged you from the plank.', 'Tilted its head and took notes.', 'Gave a polite, suspicious wave.'],
    annoyed: ['Narrowed its eyes and stayed put.', 'Waved back with visible reluctance.', 'Filed your greeting under “unsolicited”.'],
    furious: ['Hissed softly at the ceiling.', 'Refused to look, which took effort.', 'Noted your name on a small list.']
  },
  poke: {
    content: ['Jumped slightly, then acted like it meant to.', 'Wobbled, then straightened its posture.', 'Gave an indignant little squeak.'],
    fine: ['Shifted half an inch away.', 'Stared at the poking finger in silence.', 'Muttered something about boundaries.'],
    annoyed: ['Bristled and turned sideways.', 'Looked ready to call the bailiff.', 'Took that personally.'],
    furious: ['Rattled the plank in protest.', 'Swore a tiny, unprintable oath.', 'Will remember this in Shelf Court.']
  }
};
function reactionFor(resident, kind) {
  const bank = WAVE_REACTIONS[kind] || WAVE_REACTIONS.wave;
  const lines = bank[resident?.mood] || bank.fine;
  return lines[Math.floor(Math.random() * lines.length)];
}
const MISSING_ART = '<svg class="fr-missing" viewBox="0 0 60 60" aria-hidden="true"><path d="M14 52V27a16 16 0 0 1 32 0v25l-5-4-5 4-5-4-5 4-5-4z" fill="currentColor" opacity=".3"/><circle cx="24" cy="27" r="3" fill="currentColor" opacity=".7"/><circle cx="36" cy="27" r="3" fill="currentColor" opacity=".7"/></svg>';
export const HOME_FRIENDS = 12, MAIL_PAGE = 20;

export const friendName = f => f?.name || (f?.code ? 'Code ' + formatCode(f.code) : 'A friend');
export const traitNames = traits => (traits || []).map(t => TRAIT_BY_ID[t]?.name).filter(Boolean).join(', ');
// A friend's resident as an element: its sprite, or a polite blank when its
// drawing was too large to send.
export function guestSprite(resident) {
  const pet = resident?.guest ? resident : guestPet(resident);
  const holder = document.createElement('span');
  if (!pet || pet.artMissing) holder.innerHTML = MISSING_ART;
  else holder.appendChild(renderPetSprite(pet));
  return holder;
}

export const guestPortrait = pet => guestSprite(pet).innerHTML;

// What became of papers we served, as one plain sentence. Callers escape it.
export function verdictLine(r) {
  const title = COURT_BY_ID[r.caseId]?.title || 'a case this edition does not know';
  const judge = r.toName || 'Your friend', p = r.plaintiff.name, d = r.defendant.name;
  const found = r.verdict === 'both' ? judge + ' declared ' + p + ' and ' + d + ' both idiots in ' + title + '.'
    : judge + ' found for ' + (r.verdict === 'plaintiff' ? p : d) + ' in ' + title + '.';
  return found + ' ' + r.stars + (r.stars === 1 ? ' star' : ' stars') + ', ratings ' + r.ratings + '.' + (r.souls ? ' +' + r.souls + ' souls for the news.' : '');
}
// Pays for each verdict once (engine/court.js keeps count) and tells the
// server it has been seen. Friends and the Court both show them this way.
export function collectVerdicts(state, social, results, now = Date.now(), persist = save) {
  const out = results.map(r => ({ ...r, souls: summonsReward(state, r.id, 'verdict', now) }));
  // A reward over the daily cap is written down as owed, not paid, and the server stops sending the
  // verdict once it is seen. So whatever was paid or owed is saved first, whether or not it paid today.
  if (out.length) persist();
  for (const r of results) social.seen(r.id).catch(() => { /* shown again next time, never paid twice */ });
  return out;
}
// A trait's blurb is the closest thing to a line about a friend's resident.
export const residentLine = r => TRAIT_BY_ID[r?.traits?.[0]]?.blurb || 'Keeps itself to itself. Mostly.';

/* ---------------- markup (pure, so it can be checked without a page) ---------------- */
// A friend in the list: the whole row opens their profile.
export function friendRow(f, { confirm = '', level = null, count = 0, mail = false, strip = '' } = {}) {
  const who = esc(friendName(f)), id = esc(f.userId);
  const when = f.shelfAt ? 'Shelf updated ' + timeAgo(f.shelfAt) : 'No shelf on show yet';
  const sub = [level?.name, count ? count + (count === 1 ? ' resident' : ' residents') : '', when].filter(Boolean).join(' · ');
  return '<li class="fr-friend' + (mail ? ' fr-friend-mail' : '') + '" data-user="' + id + '"><button class="fr-row-open" type="button" data-fr="profile" data-user="' + id + '">' +
    '<span class="fr-who"><b>' + who + (mail ? '<i class="fr-dot" title="Mail from ' + who + '"></i>' : '') + '</b>' + (mail ? '<span class="sr-only">Has sent you something.</span>' : '') +
    '<small>' + esc(sub) + '</small></span><span class="fr-strip" data-fr-strip="' + id + '" aria-hidden="true">' + strip + '</span>' +
    '<span class="fr-chevron" aria-hidden="true">›</span></button>' +
    (confirm ? confirmBox(confirm, f) : '') + '</li>';
}
export function requestRow(f, { confirm = '' } = {}) {
  const id = esc(f.userId);
  if (f.direction === 'outgoing') {
    return '<li class="fr-friend fr-pending" data-user="' + id + '"><div class="fr-line"><div class="fr-who"><b>' + esc(f.directory ? (f.name || 'Player from directory') : 'Code ' + formatCode(f.code)) + '</b><small>Waiting for them to add you back.</small></div>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-fr="withdraw" data-user="' + id + '">Withdraw</button></div></li>';
  }
  return '<li class="fr-friend fr-pending" data-user="' + id + '"><div class="fr-line"><div class="fr-who"><b>' + esc(friendName(f)) + '</b><small>Wants to be friends.</small></div></div>' +
    '<div class="fr-menu"><button class="btn btn-sm btn-primary" type="button" data-fr="accept" data-user="' + id + '">Accept</button><button class="btn btn-sm" type="button" data-fr="decline" data-user="' + id + '">Decline</button>' +
    '<button class="btn btn-sm fr-warn" type="button" data-fr="block" data-user="' + id + '">Block</button><button class="btn btn-sm fr-warn" type="button" data-fr="report" data-user="' + id + '">Report</button></div>' +
    (confirm ? confirmBox(confirm, f) : '') + '</li>';
}
export function confirmBox(kind, f) {
  const who = esc(friendName(f)), id = esc(f.userId);
  const yes = (act, label) => '<div class="fr-actions"><button class="btn fr-warn" type="button" data-fr="' + act + '" data-user="' + id + '">' + label + '</button><button class="btn btn-ghost" type="button" data-fr="cancel">Cancel</button></div>';
  if (kind === 'remove') return '<div class="fr-confirm" role="group" aria-label="Remove ' + who + '"><p><b>Remove ' + who + '?</b> You stop seeing each other’s shelves. Guests go home and waiting mail is withdrawn. Either of you can ask again later.</p>' + yes('remove-yes', 'Remove') + '</div>';
  if (kind === 'block') return '<div class="fr-confirm" role="group" aria-label="Block ' + who + '"><p><b>Block ' + who + '?</b> They are removed, everything between you is torn up, and your code stops working for them. They are not told.</p>' + yes('block-yes', 'Block') + '</div>';
  return '<div class="fr-confirm" role="group" aria-label="Report ' + who + '"><p><b>Report ' + who + '?</b> A person reads every report. They are not told who sent it.</p>' +
    '<fieldset class="fr-reasons"><legend class="sr-only">What is wrong</legend>' + REPORT_REASONS.map((r, i) => '<label><input type="radio" name="frReason" value="' + esc(r) + '"' + (i ? '' : ' checked') + '> ' + esc(r) + '</label>').join('') + '</fieldset>' +
    '<label class="fr-label" for="frReportMore">Anything to add (optional)</label><input class="fr-input" id="frReportMore" maxlength="150" autocomplete="off">' + yes('report-yes', 'Send report') + '</div>';
}
// A resident on a friend's shelf you are visiting: wave, poke or serve papers.
export function visitMoment(shelf) {
  const moment=shelf?.moment;
  if (!moment || !Object.hasOwn(MOMENTS,moment.kind))return '';
  const cast=moment.cast.map(id=>shelf.residents.find(r=>r.id===id));
  if (!cast.length || cast.some(x=>!x))return '';
  const relation={friends:'are friends',allies:'are allies',grudge:'still have a score to settle',rivals:'are rivals'}[moment.tie];
  const bond=cast.length>1 && relation ? '<br>'+esc(cast[0].name)+' and '+esc(cast[1].name)+' '+relation+'.' : '';
  return '<aside class="fr-souvenir"><small>From the family album</small><h3>'+MOMENTS[moment.kind]+'</h3>'+cast.map(p=>esc(p.name)).join(' · ')+bond+'</aside>';
}
export function residentCard(r, { waves = true, reaction = null } = {}) {
  const name = esc(r.name), mood = MOOD_LINES[r.mood] ? r.mood : 'fine';
  const reacting = reaction && reaction.resId === r.id;
  const furnished = r.look?.room || r.look?.furniture;
  return '<article class="fr-res' + (reacting ? ' is-reacting' : '') + '" data-res="' + esc(r.id) + '">' +
    '<span class="fr-res-art' + (furnished ? ' dressed' : '') + (reacting ? ' fr-react-pop' : '') + '" data-res-art="' + esc(r.id) + '">' + (furnished ? roomScene(r.look) : '') + '</span><h4>' + name + '</h4>' +
    '<p class="fr-mood"><i class="fr-mood-dot" data-mood="' + esc(mood) + '" aria-hidden="true"></i>' + esc(MOOD_LINES[mood]) + '</p>' +
    (r.traits.length ? '<p class="fr-traits">' + esc(traitNames(r.traits)) + '</p>' : '') +
    (reacting ? '<p class="fr-reaction" role="status">' + esc(reaction.line) + '</p>' : '') +
    (waves ? '<div class="fr-res-acts"><button class="btn btn-sm" type="button" data-fr="wave" data-res="' + esc(r.id) + '">Wave<span class="sr-only"> at ' + name + '</span></button>' +
      '<button class="btn btn-sm" type="button" data-fr="poke" data-res="' + esc(r.id) + '">Poke<span class="sr-only"> ' + name + '</span></button></div>' : '') +
    '<button class="btn btn-sm" type="button" data-fr="papers" data-res="' + esc(r.id) + '">Serve papers<span class="sr-only"> on ' + name + '</span></button></article>';
}
// The history together, from the server's counts, as one sentence.
export function historyLine(kinds = {}) {
  const parts = HISTORY_KINDS.filter(k => kinds[k.id] > 0).map(k => kinds[k.id] + ' ' + (kinds[k.id] === 1 ? k.one : k.many));
  return parts.length ? parts.join(', ') + '.' : 'Nothing yet. Every friendship starts with a small, regrettable gesture.';
}
export function levelMarkup(level) {
  const pct = Math.round(level.progress * 100);
  return '<div class="fr-level" data-fr-level><div class="fr-level-head"><b>' + esc(level.name) + '</b><small>' +
    (level.next === null ? 'As close as it gets.' : (level.next - level.total) + ' more to ' + esc(level.nextName)) + '</small></div>' +
    '<div class="fr-level-bar" role="progressbar" aria-label="Friendship" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
    '<p>' + esc(level.line) + '</p></div>';
}

/* ---------------- the sheet ---------------- */
export function initFriends({ state, cloud, sync, social, sharedLive = null, coven = null, postbox = null, openCloud = () => {}, onRefresh = () => {} }) {
  if (!cloud?.configured || !social) return null;
  const $ = id => document.getElementById(id);
  const veil = $('friendsVeil'), sheet = $('friendsSheet');
  const tray = $('cloudBtn');
  // The tray button only exists when there is a cloud to talk to.
  const button = document.createElement('button');
  button.className = 'btn tray-item fr-tray';
  button.id = 'friendsBtn';
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML = '<span>Friends <i class="fr-badge" id="friendsBadge" hidden></i></span><small id="friendsBtnSub"></small>';
  tray.after(button);
  const tab = $('tabFriends');
  tab.hidden = false;
  const arrivalCode = covenState(state).invite.code;
  const pendingArrival = cloud.meta().inviteArrival;
  // Older saves kept invite codes on the shelf itself. Only offer them for
  // review, never replay a saved code as consent or overwrite a new link.
  if (arrivalCode && !pendingArrival) {
    const user = cloud.userId();
    cloud.setMeta({ inviteArrival: user ? { code: arrivalCode, owner: user, needsConsent: true } : { code: arrivalCode } });
  }

  let guestInvitation = '';
  let view = 'main', message = '', busy = false, confirm = null, gazetteUnread = 0;
  let me = { code: '', name: '' }, friends = [], loaded = false, showAll = false, friendFilter = '';
  let visiting = null, serving = null, profile = null, custom = null, title = ['Friends', ''], drafts = {};
  let mail = new Map(), mailLoading = false, mailLoaded = false, mailShown = MAIL_PAGE, mailSafety = '', mailFilter = 'all', strips = new Map(), shelves = new Map();
  let lastReaction = null, playWith = '', mailOwner = '';
  // Personal shortcuts belong to this account on this device, never to a
  // shared household snapshot or another player who opens it.
  function pinned() {
    const saved = cloud.meta().friendPins;
    return new Set(saved?.owner === cloud.userId() && Array.isArray(saved.ids) ? saved.ids : []);
  }
  function savePins(ids) {
    cloud.setMeta({ friendPins: { owner: cloud.userId(), ids: [...ids] } });
  }
  function roster() {
    const pins = pinned();
    return accepted().sort((a, b) => Number(pins.has(b.userId)) - Number(pins.has(a.userId)));
  }
  let sent = [], sentNext = null, sentLoaded = false, sentLoading = false, sentError = '', sentRetryOlder = false, sentUser = cloud.userId(), sentToken = 0, accountEpoch = 0, justServed = false;
  const sprites = new Map(), buttonStates = new WeakMap();
  let renderedCustom = null, customFocus = null;
  let mailErrors = new Map();
  // Built once: the head stays a direct child of the sheet (it sticks on
  // phones) and the status line stays put, so screen readers hear each change.
  sheet.innerHTML = '<div class="sheet-head"><div><span class="eyebrow" data-fr-kicker></span><h2 data-fr-title tabindex="-1">Friends</h2></div><button class="btn btn-ghost btn-sm" type="button" data-fr="close">Close</button></div>' +
    '<p class="fr-status" role="status" aria-live="polite"></p><div class="fr-guest" hidden><div class="fr-confirm" data-fr-invite hidden><h3>A friend invited you</h3><p data-fr-invite-info></p><div class="fr-actions"><button class="btn" type="button" data-fr="invite-skip">Decline and keep playing</button></div></div><p data-fr-general>Visit shelves, sue each other in Shelf Court, trade curios and join covens. Sign in to save your shelf automatically. Guest accounts work only on this device.</p><div class="fr-signin"></div></div><div class="fr-body"></div>';
  const guest = sheet.querySelector('.fr-guest');
  const signin = initSignIn({ root: sheet.querySelector('.fr-signin'), prefix: 'friends', cloud, sync, actionText,
    anonymousLabel: 'Start without email', onMessage: text => { status.textContent = text; },
    beforeAction: guestReviewCurrent,
    onSuccess: async result => {
      if (!isOpen() || view !== 'guest') return;
      // Only a sign-in completed in this invitation sheet accepts it. A
      // separate account login must still review the pending invitation.
      const arrival = cloud.meta().inviteArrival;
      if (guestInvitation) {
        if (arrival?.owner || arrival?.code !== guestInvitation || !cloud.userId()) {
          reviewInvitation(true);
          return;
        }
        cloud.setMeta({inviteArrival:{code:guestInvitation,owner:cloud.userId(),confirmedByUser:true}});
      }
      if (result.info.status !== 'idle' || result.info.conflict || result.info.repairable) { close(); openCloud(); return; }
      await open();
      if (result.anonymous && isOpen() && !message) { message = 'Add an email later so you do not lose your friends.'; render(); }
    } });
  const body = sheet.querySelector('.fr-body'), status = sheet.querySelector('.fr-status');
  const isOpen = () => veil.classList.contains('open');
  const accepted = () => friends.filter(f => f.status === 'accepted');
  const byId = id => friends.find(f => f.userId === id) || null;
  const online = () => typeof navigator === 'undefined' || navigator.onLine !== false;
  const levelOf = userId => friendLevel(postbox?.state().levels.find(l => l.userId === userId)?.total || 0);

  /* ---- the ctx every registered feature gets ---- */
  function epochCtx(fence = () => true) {
    const epoch = accountEpoch, user = cloud.userId();
    const current = () => !!user && epoch === accountEpoch && user === cloud.userId() && social.active() && fence();
    const requireCurrent = () => { if (!current()) throw new CloudError('This Friends session has ended.', { code: 'signed_out' }); };
    // A callback may retain its context across awaits. Do not let it use a new
    // account's clients or game state when the original session has ended.
    const bound = client => client && new Proxy(client, { get(target, key) {
      const value = Reflect.get(target, key);
      return typeof value === 'function' ? (...args) => {
        requireCurrent();
        const result = value.apply(target, args);
        return result?.then ? Promise.resolve(result).then(data => { requireCurrent(); return data; }) : result;
      } : value;
    } });
    const local = {
      get state() { requireCurrent(); return state; },
      social: bound(social), cloud: bound(cloud), postbox: bound(postbox),
      get me() { requireCurrent(); return { userId: user, code: me.code, name: me.name }; },
      friends: () => current() ? accepted() : [],
      friend: id => current() ? accepted().find(f => f.userId === id) || null : null,
      show(v) {
        if (!current() || !v?.id) return;
        custom = { back: 'main', ...v }; view = 'custom'; message = v.message || '';
        render(v.focus || '[data-fr="custom-back"]');
      },
      back: () => { if (current()) goBack(custom?.back || 'main'); },
      refresh: () => { if (current()) render(); },
      async refreshFriends() { requireCurrent(); await reload(); requireCurrent(); render(); },
      say(text) { if (current()) { message = String(text || ''); render(); } },
      toast: (...args) => { if (current()) toast(...args); },
      save: () => { if (current()) save(); },
      renderAll: () => { if (current()) onRefresh(); },
      act: (work, focus) => current() ? act(() => work(current), focus) : Promise.resolve(),
      current, isCurrent: current,
      openFriend: userId => { const f = local.friend(userId); if (f) openProfile(f); },
      openPostbox: () => { if (current()) return openPostbox(); },
      close: () => { if (current()) close(); },
      visitShelf: (friend, options) => { if (current()) return visit(friend, options); },
      online,
      level: userId => { requireCurrent(); return levelOf(userId); },
      reloadMail: options => { if (current()) return loadMail(options); }
    };
    return local;
  }
  let ctx = epochCtx();
  setSocialContext(ctx);

  // Existing features use ctx.act themselves; simple hooks may return a promise
  // directly. Give both one busy/error boundary without nesting ctx.act calls.
  function runExtension(work) {
    if (busy) return;
    const local = epochCtx();
    if (!local.current()) return;
    if (!online()) { message = 'Go online to use this Friends action.'; render(); return; }
    // Hooks may disable their own submit button immediately. Capture the
    // pre-action state before they do so, rather than locking Retry disabled.
    const buttons = [...body.querySelectorAll('button')];
    buttons.forEach(b => { if (!buttonStates.has(b)) buttonStates.set(b, b.disabled); });
    try {
      const pending = work(local);
      if (pending?.then) {
        if (!busy) return act(() => pending);
        return Promise.resolve(pending).catch(error => { if (local.current()) { message = errorText(error); render(); } });
      }
    } catch (error) { if (local.current()) { message = errorText(error); render(); } }
    finally { if (!busy) buttons.forEach(b => buttonStates.delete(b)); }
  }

  function goBack(where) {
    message = '';
    if (where.startsWith('friend:')) { const f = byId(where.slice(7)); if (f) { openProfile(f, { reload: false }); return; } }
    if (where === 'postbox') { view = 'postbox'; custom = null; render('[data-fr="back"]'); return; }
    view = 'main'; custom = null; visiting = null; profile = null; render('#frAdd');
  }

  /* ---- cases you've sent (unchanged behaviour, now on the home view) ---- */
  function sentMarkup() {
    const rows = sent.map(c => {
      const p = c.plaintiff.name || 'Your resident', d = c.defendant.name || 'Their resident';
      const from = c.side === 'd' ? d : p, against = c.side === 'd' ? p : d;
      const friend = accepted().find(f => f.userId === c.toUser);
      const who = friend ? friendName(friend) : 'A friend';
      const outcome = c.status === 'open' ? 'Waiting for a hearing in Shelf Court.' : c.status === 'declined' ? 'Declined. No verdict was issued.'
        : c.status === 'expired' ? 'Expired after 30 days without a hearing.'
        : (c.verdict === 'both' ? 'Declared both residents idiots.' : 'Found for ' + (c.verdict === 'plaintiff' ? p : d) + '.') +
          ' ' + c.stars + (c.stars === 1 ? ' star' : ' stars') + ', ratings ' + c.ratings + '.';
      return '<li class="fr-sent-case" data-fr-sent-case="' + esc(c.id) + '"><p><b>' + esc(from + ' is suing ' + against) + '</b> over ' +
        esc(COURT_BY_ID[c.caseId]?.title || 'a Shelf Court case') + '.</p><p class="fr-sent-meta">' + esc(who + '’s shelf. Sent ' + timeAgo(c.createdAt) + '.') +
        '</p><p class="fr-sent-outcome" data-status="' + esc(c.status) + '">' + esc(outcome) + '</p></li>';
    }).join('');
    return '<section class="fr-sent" data-fr-sent aria-labelledby="frSentTitle" aria-busy="' + sentLoading + '"><div class="fr-sent-head"><h3 id="frSentTitle">Cases you’ve sent</h3>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-fr="sent-refresh">Refresh</button></div>' +
      (sentError ? '<p class="fr-sent-error" role="status">Could not update your cases. ' + esc(sentError) + ' <button class="btn btn-sm" type="button" data-fr="sent-retry">Try again</button></p>' : '') +
      (rows ? '<ul class="fr-sent-list">' + rows + '</ul>' : sentLoading ? loadingState('Fetching the cases you sent.') : sentLoaded && !sentError ? '<p class="fr-sent-empty">No cases sent yet. Visit a friend’s shelf and choose Serve papers.</p>' : '') +
      (sentNext ? '<div class="fr-actions"><button class="btn" type="button" data-fr="sent-older">Show older cases</button></div>' : '') +
      (sentLoading && rows ? '<p class="hint" role="status">Updating your cases.</p>' : '') + '</section>';
  }
  // Updating only this section leaves players' drafts, caret and form focus alone.
  function renderSent() {
    if (!isOpen() || view !== 'main') return;
    const slot = body.querySelector('[data-fr-sent]');
    if (!slot) return;
    const focused = slot.contains(document.activeElement) ? focusKey(document.activeElement) : null;
    const scroll = sheet.scrollTop;
    slot.outerHTML = sentMarkup();
    if (focused) body.querySelector(focused)?.focus({ preventScroll: true });
    sheet.scrollTop = scroll;
  }
  function scopeSent() {
    const user = social.signedIn() ? cloud.userId() : null;
    if (user === sentUser) return false;
    gazetteUnread = 0; playWith = mailOwner = '';
    sentUser = user; sentToken++; sent = []; sentNext = null; sentLoaded = sentLoading = false; sentError = ''; justServed = false;
    accountEpoch++; busy = false;
    ctx = epochCtx(); setSocialContext(ctx);
    friends = []; loaded = false; me = { code: '', name: '' }; drafts = {}; message = ''; friendFilter = ''; mailFilter = 'all'; lastReaction = null;
    mail = new Map(); mailLoaded = false; mailLoading = false; strips = new Map(); shelves = new Map(); sprites.clear(); profile = custom = null; mailErrors = new Map();
    return true;
  }
  async function loadSent({ older = false } = {}) {
    scopeSent();
    if (!social.active() || sentLoading || (older && !sentNext)) return;
    const user = sentUser, token = ++sentToken, cursor = older ? sentNext : null;
    sentLoading = true; sentError = ''; sentRetryOlder = older; renderSent();
    try {
      const page = await social.sentCases({ before: cursor });
      if (user !== cloud.userId() || token !== sentToken) return;
      sent = older ? [...sent, ...page.cases.filter(c => !sent.some(old => old.id === c.id))]
        : page.cases;
      sentNext = page.next;
      sentLoaded = true;
    } catch (error) {
      if (user === cloud.userId() && token === sentToken) sentError = socialText(error);
    } finally {
      if (user === cloud.userId() && token === sentToken) { sentLoading = false; renderSent(); }
    }
  }

  /* ---- the tray badge counts everything in the postbox ---- */
  function syncTray() {
    const signedIn = social.signedIn(), count = signedIn && social.active() ? postboxCount(ctx) : 0;
    $('friendsBtnSub').textContent = !signedIn ? 'Visit, trade and join covens' : count ? count + ' waiting for you' : 'Shelves, papers and scores';
    const badge = $('friendsBadge');
    badge.hidden = !count;
    badge.textContent = count > 9 ? '9+' : String(count);
    button.setAttribute('aria-label', count ? 'Friends, ' + count + ' waiting' : 'Friends');
    const tabCount = count + (signedIn && social.active() ? gazetteUnread : 0);
    const tabBadge = $('tabFriendsBadge'); tabBadge.hidden = !tabCount; tabBadge.textContent = tabCount > 9 ? '9+' : String(tabCount);
    tab.setAttribute('aria-label', tabCount ? 'Friends, ' + tabCount + ' new items' : 'Friends');
  }

  /* ---- sections and actions from the registry ---- */
  function sectionsMarkup(where, friend = null) {
    return friendsSections(where).map(s => {
      const html = renderSafely(() => s.render(ctx, friend), '<p class="hint">This Friends section is unavailable.</p>');
      return html ? '<section class="fr-section" data-fr-section="' + esc(s.id) + '">' + html + '</section>' : '';
    }).join('');
  }
  function actionsMarkup(friend) {
    const list = friendActions(friend, ctx);
    if (!list.length) return '';
    const renderAction = a => {
      const why = !online() ? 'Go online to use this Friends action.' : typeof a.state === 'string' ? a.state : '';
      const reason = why ? ' aria-describedby="frWhy-' + esc(a.id) + '"' : '';
      const cls = a.id === 'visit-shelf' ? ' btn-primary' : a.id === 'serve-sealed' ? ' fr-btn-court' : a.primary ? ' btn-primary' : '';
      return '<div class="fr-big' + (why ? ' fr-big-muted' : '') + '"><button class="btn' + cls + '" type="button" data-fr-action="' + esc(a.id) + '" data-user="' + esc(friend.userId) + '"' + (why ? ' disabled' : '') + reason + '>' +
        (actionIcon(a) ? '<span class="fr-big-icon" aria-hidden="true">' + actionIcon(a) + '</span>' : '') + '<span>' + esc(a.label) + '</span></button>' +
        (why ? '<small id="frWhy-' + esc(a.id) + '">' + esc(why) + '</small>' : '') + '</div>';
    };
    const placed = new Set();
    const groups = ACTION_GROUPS.map(g => {
      const items = g.ids.map(id => list.find(a => a.id === id)).filter(Boolean);
      items.forEach(a => placed.add(a.id));
      return { id: g.id, label: g.label, items };
    }).filter(g => g.items.length);
    const extras = list.filter(a => !placed.has(a.id));
    if (extras.length) groups.push({ id: 'other', label: groups.length ? 'More' : '', items: extras });
    const useHeaders = groups.length > 1;
    return '<div class="fr-big-actions" role="group" aria-label="Things to do with ' + esc(friendName(friend)) + '">' +
      groups.map(g => '<div class="fr-action-group" data-fr-group="' + esc(g.id) + '">' +
        (useHeaders && g.label ? '<p class="fr-group-label">' + esc(g.label) + '</p>' : '') +
        '<div class="fr-group-grid">' + g.items.map(renderAction).join('') + '</div></div>').join('') + '</div>';
  }

  /* ---- home ---- */
  function mailFrom() {
    const out = new Set();
    for (const items of mail.values()) for (const item of items) if (item.from && item.unread) out.add(item.from);
    return out;
  }
  function stripMarkup(userId) {
    const strip = strips.get(userId);
    if (!strip) return '';
    return strip.residents.map(r => '<span class="fr-mini" data-mini="' + esc(userId + '/' + r.id) + '"></span>').join('');
  }
  function playMarkup(list) {
    if (!list.length) return '';
    const friend = list.find(f => f.userId === playWith) || list[0];
    playWith = friend.userId;
    const id = esc(playWith), pins = pinned(), isPinned = pins.has(playWith);
    const actions = friendActions(friend, ctx);
    const options = [['parlour', 'Predictions'], ['coop-duel', 'Arcade duel'], ['hear-together', 'Joint case'], ['treat', 'Send a treat']];
    const shortcuts = options.map(([key, label]) => {
      const action = actions.find(a => a.id === key);
      if (!action) return '';
      const why = !online() ? 'Connect to play' : action.state === true ? '' : action.state;
      return '<button class="btn" type="button" data-fr-action="' + key + '" data-user="' + id + '"' + (why ? ' disabled' : '') + '>' +
        actionIcon(action) + '<span>' + label + (why ? '<small>' + esc(why) + '</small>' : '') + '</span></button>';
    }).join('');
    const letters = allMail().filter(x => x.item.from === playWith);
    const unread = letters.filter(x => x.item.unread).length;
    return '<section class="fr-play" aria-labelledby="frPlayTitle"><h3 id="frPlayTitle">Play together</h3>' +
      '<div class="fr-partner"><label for="frPartner" class="sr-only">Choose a friend</label><select id="frPartner" class="fr-input">' +
      list.map(f => '<option value="' + esc(f.userId) + '"' + (f === friend ? ' selected' : '') + '>' + (pins.has(f.userId) ? '★ ' : '') + esc(friendName(f)) + '</option>').join('') +
      '</select><button type="button" class="btn" data-fr="pin" data-user="' + id + '" aria-label="Pin ' + esc(friendName(friend)) + ' on this device" aria-pressed="' + isPinned + '">' + (isPinned ? '★' : '☆') + '</button></div>' +
      '<div class="fr-shortcuts">' + shortcuts + '</div>' +
      '<button class="btn btn-ghost" type="button" data-fr="their-mail" data-user="' + id + '">Post from ' + esc(friendName(friend)) + (unread ? ' · ' + unread + ' unread' : ' (' + letters.length + ')') + '</button></section>';
  }
  function invitationMarkup() {
    const arrival = cloud.meta().inviteArrival;
    if (!arrival?.needsConsent || !arrival.owner || arrival.owner !== cloud.userId() || !formatCode(arrival.code)) return '';
    // Bind both actions to the invitation actually shown. A different tab can
    // replace either the invitation or the whole session before the click.
    return '<section class="fr-confirm" aria-labelledby="frInviteTitle" data-invite-code="' + esc(arrival.code) + '" data-invite-owner="' + esc(arrival.owner) + '">' +
      '<h3 id="frInviteTitle">A friend invited you</h3><p>Code ' + esc(formatCode(arrival.code)) + '. Accepting turns on Friends, shares your shelf with friends, sends or confirms a friend request and registers the referral if eligible. ' + esc(inviteTerms(state)) + '</p>' +
      '<div class="fr-actions"><button class="btn btn-primary" type="button" data-fr="invite-accept">Accept invitation</button><button class="btn" type="button" data-fr="invite-dismiss">Decline</button></div></section>';
  }
  function mainMarkup() {
    const incoming = friends.filter(f => f.status === 'pending');
    const list = roster();
    const share = isNative() || (typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    const count = postboxCount(ctx), dots = mailFrom(), dnd = !!postbox?.state().dnd;
    const query = friendFilter.trim().toLowerCase();
    const filtered = query ? list.filter(f => friendName(f).toLowerCase().includes(query)) : list;
    const shown = query || showAll ? filtered : filtered.slice(0, HOME_FRIENDS);
    title = ['Friends', 'Your shelf is for friends.'];
    const invite = invitationMarkup();
    const jumpTargets = list.length ? [
      ['#frListTitle', 'Friends'],
      ['[data-fr-section="coven"]', 'Coven'],
      ['[data-fr-section="gazette"]', 'Gazette'],
      ['[data-fr-section="trade-mine"], [data-fr-section="coop-hire"]', 'Trade & co-op'],
      ['#frCodeTitle', 'Your code']
    ] : [];
    const jumpBar = jumpTargets.length ? '<nav class="fr-jump" aria-label="Jump to section">' +
      jumpTargets.map(([sel, label]) => '<button class="fr-jump-pill" type="button" data-fr="jump" data-jump="' + esc(sel) + '">' + esc(label) + '</button>').join('') + '</nav>' : '';
    const info = sync.info();
    const account = '<button type="button" class="fr-account" data-fr="account"><b>' + esc(me.name || (info.anonymous ? 'Guest account' : 'Your account')) +
      '</b><span>' + esc(info.anonymous ? 'Add email' : cloudTrayLabel(info)) + ' ›</span></button>';
    return invite + account + '<button class="fr-postbox-entry' + (count ? ' has-mail' : '') + '" type="button" data-fr="postbox"><span class="fr-pb-icon" aria-hidden="true">' + POSTBOX_ICON + '</span>' +
      '<span class="fr-pb-text"><b>Postbox</b><small>' + (count ? count + ' waiting for you' : 'Nothing waiting. Suspicious.') + '</small></span>' +
      (count ? '<i class="fr-badge" aria-hidden="true">' + (count > 99 ? '99+' : count) + '</i>' : '<span class="fr-chevron" aria-hidden="true">›</span>') + '</button>' +
      jumpBar +
      (incoming.length ? '<section aria-labelledby="frRequestsTitle"><h3 id="frRequestsTitle">Requests</h3><ul class="fr-list">' + incoming.map(f => requestRow(f, { confirm: confirm?.userId === f.userId ? confirm.kind : '' })).join('') + '</ul></section>' : '') +
      playMarkup(list) +
      '<section aria-labelledby="frListTitle"><h3 id="frListTitle">Friends' + (list.length ? ' <small>' + list.length + '</small>' : '') + '</h3>' +
      (list.length > 5 ? '<div class="fr-filter-wrap"><label class="sr-only" for="frFilter">Filter friends by name</label><input class="fr-input fr-filter-input" id="frFilter" type="search" maxlength="24" autocomplete="off" placeholder="Filter friends by name" value="' + esc(friendFilter) + '"></div>' : '') +
      (list.length ? (shown.length ? '<ul class="fr-list">' + shown.map(f => friendRow(f, { confirm: confirm?.userId === f.userId ? confirm.kind : '', level: levelOf(f.userId),
          count: strips.get(f.userId)?.count || 0, mail: dots.has(f.userId), strip: stripMarkup(f.userId) })).join('') + '</ul>' +
          (!query && list.length > shown.length ? '<div class="fr-actions"><button class="btn" type="button" data-fr="show-all">Show all ' + list.length + ' friends</button></div>' : '')
        : '<p class="fr-empty">No friends match “' + esc(friendFilter.trim()) + '”.</p>')
        : loaded ? emptyState({ kind: 'friends', compact: true, line: 'Nobody yet. Swap codes with someone you know.', lineClass: 'fr-empty' }) : loadingState('Knocking on doors.')) + '</section>' +
      '<section class="fr-me" aria-labelledby="frCodeTitle"><h3 id="frCodeTitle">Your friend code</h3>' +
      '<p class="fr-code" data-fr-code' + (me.code ? ' title="Tap to copy your friend code"' : '') + '>' + (me.code ? esc(formatCode(me.code)) : '<span class="fr-wait">Fetching</span>') + '</p>' +
      '<div class="fr-actions"><button class="btn" type="button" data-fr="invite-friend"' + (me.code ? '' : ' disabled') + '>Invite a friend</button><button class="btn" type="button" data-fr="copy"' + (me.code ? '' : ' disabled') + '>Copy code</button>' +
      (share ? '<button class="btn" type="button" data-fr="share"' + (me.code ? '' : ' disabled') + '>Share</button>' : '') + '</div>' +
      sectionsMarkup('invite') +
      '<form class="fr-form fr-add" data-fr-form="add"><label class="fr-label" for="frAdd">Add a friend by code or invitation link</label><div class="fr-row"><input class="fr-input fr-code-input" id="frAdd" aria-describedby="frAddHint" maxlength="512" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD EFGH" value="' + esc(drafts.frAdd || '') + '"><button class="btn' + ((drafts.frAdd || '').trim() ? ' btn-primary' : ' fr-btn-add') + '" type="submit">Add</button></div><p class="hint fr-small" id="frAddHint">A link also registers the referral if eligible. A code only adds a friend.</p></form>' +
      '<form class="fr-form" data-fr-form="name"><label class="fr-label" for="frName">Your name, as friends see it</label><div class="fr-row"><input class="fr-input" id="frName" maxlength="24" autocomplete="nickname" value="' + esc(drafts.frName ?? me.name) + '" placeholder="Leave blank to go by your code"><button class="btn" type="submit">Save name</button></div></form></section>' +
      sectionsMarkup('home') +
      sentMarkup() +
      (postbox ? '<section class="fr-dnd" aria-labelledby="frDndTitle"><div class="fr-dnd-row"><div><h3 id="frDndTitle">' + esc(DND.label) + '</h3><p id="frDndLine">' + esc(dnd ? DND.on : DND.off) + '</p></div>' +
        '<button class="fr-switch" type="button" role="switch" data-fr="dnd" aria-checked="' + dnd + '" aria-labelledby="frDndTitle" aria-describedby="frDndLine"><i></i></button></div></section>' : '') +
      '<p class="hint fr-small">Your residents and drawings are shown to accepted friends only. Your name appears in the player directory only if you choose to list it. Daily scores reach everyone else as a percentage, never a name.</p>';
  }

  /* ---- a friend's profile ---- */
  function matchupMarkup(friend, shelf) {
    if (!state.pets.length || !shelf?.residents?.length) { if (profile) profile.match = null; return ''; }
    const pairs = [];
    for (const mine of state.pets) for (const theirs of shelf.residents) {
      pairs.push({ mine, theirs, chem: pairChemistry(mine, theirs) });
    }
    pairs.sort((a, b) => a.chem.rank - b.chem.rank);
    const idx = ((profile.pairIndex || 0) % pairs.length + pairs.length) % pairs.length;
    const pick = pairs[idx];
    profile.match = pick;
    const inviteAct = friendActions(friend, ctx).find(a => a.id === 'invite');
    const canVisit = online() && inviteAct?.state === true && !(postbox?.state().away || []).some(a => a.residentId === pick.mine.id);
    return '<section class="fr-match fr-match-' + esc(pick.chem.kind) + '" data-fr-match aria-labelledby="frMatchTitle">' +
      '<div class="fr-match-head"><div><span class="eyebrow">Across the shelves</span><h3 id="frMatchTitle">How they would get on</h3></div>' +
      (pairs.length > 1 ? '<button class="btn btn-ghost btn-sm" type="button" data-fr="match-next">Another pair</button>' : '') + '</div>' +
      '<div class="fr-match-stage"><div class="fr-match-side"><span class="fr-match-art" data-match-mine></span><b>' + esc(pick.mine.name) + '</b><small>Yours</small></div>' +
      '<div class="fr-match-vs"><span class="fr-match-badge">' + esc(pick.chem.badge) + '</span><small>' + esc(pick.chem.detail) + '</small></div>' +
      '<div class="fr-match-side is-theirs"><span class="fr-match-art" data-match-theirs></span><b>' + esc(pick.theirs.name) + '</b><small>' + esc(friendName(friend)) + '’s</small></div></div>' +
      '<p class="fr-match-line">' + esc(pick.chem.line) + '</p>' +
      (online() ? '<div class="fr-match-acts">' +
        '<button class="btn btn-sm" type="button" data-fr="match-papers">' + (pick.chem.kind === 'feud' ? 'Settle it in Court' : 'Take them to Court') + '</button>' +
        (canVisit ? '<button class="btn btn-sm" type="button" data-fr="match-visit">Send ' + esc(pick.mine.name) + ' to stay</button>' : '') +
      '</div>' : '') + '</section>';
  }
  function profileMarkup() {
    const f = profile.friend, s = profile.shelf, who = friendName(f);
    title = [who, profile.loading ? 'Knocking' : 'A friend'];
    const level = levelOf(f.userId), kinds = postbox?.state().levels.find(l => l.userId === f.userId)?.kinds || {};
    const facts = s ? [RANKS[s.rank]?.title, s.title ? 'wears “' + s.title + '”' : '', s.curios + (s.curios === 1 ? ' curio' : ' curios'),
      f.shelfAt ? 'updated ' + timeAgo(f.shelfAt) : ''].filter(Boolean).join(' · ') : '';
    const selected = s?.residents.find(r => r.id === profile.resident) || null;
    const historyChips = HISTORY_KINDS.filter(k => kinds[k.id] > 0).map(k => '<li class="fr-stat-chip"><b>' + kinds[k.id] + '</b><span>' + esc(kinds[k.id] === 1 ? k.one : k.many) + '</span></li>').join('');
    return '<div class="fr-actions fr-back"><button class="btn btn-ghost" type="button" data-fr="back">Back to friends</button></div>' +
      (facts ? '<p class="fr-facts">' + esc(facts) + '</p>' : '') +
      levelMarkup(level) +
      '<section aria-labelledby="frRosterTitle"><h3 id="frRosterTitle">Their household' + (s ? ' <small>' + s.residents.length + '</small>' : '') + '</h3>' +
      (profile.loading ? loadingState('Counting heads.') : !s || !s.residents.length ? '<p class="fr-empty">Nothing on show yet. Their shelf appears once they open Friends.</p>'
        : '<div class="fr-roster">' + s.residents.map(r => '<button class="fr-portrait" type="button" data-fr="resident" data-res="' + esc(r.id) + '" aria-pressed="' + (r.id === profile.resident) + '">' +
            '<span class="fr-portrait-art" data-res-art="' + esc(r.id) + '"></span><span>' + esc(r.name) + '</span></button>').join('') + '</div>' +
          (selected ? '<article class="fr-res-card" data-fr-res-card="' + esc(selected.id) + '" tabindex="-1"><h4>' + esc(selected.name) + '</h4>' +
            '<p class="fr-mood"><i class="fr-mood-dot" data-mood="' + esc(MOOD_LINES[selected.mood] ? selected.mood : 'fine') + '" aria-hidden="true"></i>' + esc(MOOD_LINES[selected.mood] || MOOD_LINES.fine) + '</p>' + (selected.traits.length ? '<p class="fr-traits">' + esc(traitNames(selected.traits)) + '</p>' : '') +
            '<p class="fr-res-line">' + esc(residentLine(selected)) + '</p>' +
            (lastReaction && lastReaction.resId === selected.id ? '<p class="fr-reaction" role="status">' + esc(lastReaction.line) + '</p>' : '') +
            (online() ? '<div class="fr-res-card-acts">' +
              (postbox ? '<button class="btn btn-sm" type="button" data-fr="profile-wave" data-res="' + esc(selected.id) + '">Wave<span class="sr-only"> at ' + esc(selected.name) + '</span></button>' +
                '<button class="btn btn-sm" type="button" data-fr="profile-poke" data-res="' + esc(selected.id) + '">Poke<span class="sr-only"> ' + esc(selected.name) + '</span></button>' : '') +
              (state.pets.length ? '<button class="btn btn-sm" type="button" data-fr="profile-papers" data-res="' + esc(selected.id) + '">Serve papers<span class="sr-only"> on ' + esc(selected.name) + '</span></button>' : '') + '</div>' : '') +
            '</article>' : '')) + '</section>' +
      matchupMarkup(f, s) +
      actionsMarkup(f) +
      (s?.highlights?.length ? '<section aria-labelledby="frCabTitle"><h3 id="frCabTitle">From their cabinet</h3><ul class="fr-cabinet">' + s.highlights.map(id =>
        '<li><span class="fr-curio">' + curioSVG(CURIO_BY_ID[id]?.glyph || id) + '</span><span>' + esc(CURIO_BY_ID[id]?.name || '') + '</span></li>').join('') + '</ul></section>' : '') +
      '<section class="fr-history-card" aria-labelledby="frHistoryTitle"><h3 id="frHistoryTitle">Your history together</h3>' +
      (historyChips ? '<ul class="fr-stat-chips">' + historyChips + '</ul>' : '') +
      '<p class="fr-history">' + esc(historyLine(kinds)) + '</p></section>' +
      sectionsMarkup('friend', f) +
      '<section class="fr-options" aria-labelledby="frOptionsTitle"><h3 id="frOptionsTitle">If it has come to this</h3><div class="fr-menu">' +
      [['remove', 'Remove'], ['block', 'Block'], ['report', 'Report']].map(([act, label]) => '<button class="btn btn-sm' + (act === 'remove' ? '' : ' fr-warn') + '" type="button" data-fr="' + act + '" data-user="' + esc(f.userId) + '">' + label + '</button>').join('') +
      '</div>' + (confirm?.userId === f.userId ? confirmBox(confirm.kind, f) : '') + '</section>';
  }

  /* ---- visiting their shelf ---- */
  function sceneMarkup(s) {
    const look = roomLook(s.decor), slots = s.slots || {};
    // Their own arrangement where the snapshot says; anyone unplaced fills the gaps.
    const cells = new Map(), taken = new Set(Object.values(slots));
    let next = 0;
    for (const r of s.residents) {
      let i = slots[r.id];
      if (!Number.isInteger(i)) { while (taken.has(next)) next++; i = next; taken.add(i); }
      cells.set(i, r);
    }
    const rows = Math.max(1, Math.ceil((Math.max(...cells.keys(), 0) + 1) / 6));
    const plank = look.plank || { ink: '#F2E9DC', shadow: 'none' };
    const style = '--fs-a:' + look.a + ';--fs-b:' + look.b + ';--fs-wood:' + look.wood + ';--fs-lip:' + look.lip + ';--fs-ink:' + look.ink +
      ';--wall-ink:' + look.wallInk + ';--fs-plank-ink:' + plank.ink + ';--fs-plank-shadow:' + plank.shadow;
    let html = '<div class="fr-scene wall-' + esc(look.wall) + '" data-room-tone="' + esc(look.tone || 'dark') + '" style="' + style + '" data-fr-scene>';
    for (let row = 0; row < rows; row++) {
      html += '<div class="fr-scene-row">';
      for (let c = 0; c < 6; c++) {
        const r = cells.get(row * 6 + c);
        html += r ? '<button class="fr-scene-pet" type="button" data-fr="scene-pet" data-res="' + esc(r.id) + '" aria-label="' + esc(r.name) + '"><span data-scene-art="' + esc(r.id) + '"></span><i>' + esc(r.name) + '</i></button>' : '<span class="fr-scene-gap"></span>';
      }
      html += '</div><div class="fr-scene-plank"></div>';
    }
    return html + '</div>';
  }
  function shelfMarkup() {
    const v = visiting, f = v.friend, s = v.shelf;
    const facts = s ? [RANKS[s.rank]?.title, s.curios + (s.curios === 1 ? ' curio' : ' curios'), v.updatedAt ? 'Updated ' + timeAgo(v.updatedAt) : ''].filter(Boolean).join(' · ') : '';
    title = [friendName(f) + '’s shelf', 'Visiting · look, do not touch'];
    return '<div class="fr-actions fr-back"><button class="btn btn-ghost" type="button" data-fr="back">Back to ' + esc(v.from === 'profile' ? friendName(f) : 'friends') + '</button>' + (justServed ? '<button class="btn" type="button" data-fr="sent-view">View my cases</button>' : '') + '</div>' +
      (v.loading ? loadingState('Wiping their doormat.')
        : !s || !s.residents.length ? emptyState({ kind: 'friends', compact: true, line: 'Nothing on show yet. Their shelf appears here once they open Friends.', lineClass: 'fr-empty' })
        : '<p class="fr-facts">' + esc(facts) + '</p><div class="lv-visit-slot" data-lv-host="' + esc(f.userId) + '" data-lv-pet="' + esc(s.residents[0]?.id || '') + '"></div>' + sceneMarkup(s) + visitMoment(s) +
          (friendActions(f,ctx).some(a=>a.id==='treat' && a.state===true) ? '<button class="btn btn-sm" type="button" data-fr-action="treat" data-user="'+esc(f.userId)+'">Send a treat</button> ' : '') +
          (s.decor ? '<button class="btn btn-sm" type="button" data-fr="try-design">Try this room on my shelf</button>' : '') + '<p class="hint fr-small">Wave or poke and they hear about it in their postbox. Three a day each, so make them count.</p>' +
          '<div class="fr-shelf">' + s.residents.map(r => residentCard(r, { waves: !!postbox, reaction: lastReaction })).join('') + '</div>');
  }
  function serveMarkup() {
    const v = serving, docket = docketToday(state);
    const caseId = COURT_BY_ID[v.caseId] ? v.caseId : docket.caseId;
    title = ['Serve papers', 'Shelf Court'];
    const backText = v.from === 'profile' ? 'Back to ' + friendName(v.friend) : 'Back to ' + friendName(v.friend) + '’s shelf';
    return '<div class="fr-actions fr-back"><button class="btn btn-ghost" type="button" data-fr="back-shelf">' + esc(backText) + '</button></div>' +
      '<div class="fr-serve"><span class="fr-res-art" data-serve-art></span><p>On <b>' + esc(v.resident.name) + '</b>, of ' + esc(friendName(v.friend)) + '’s shelf. They hear it in Shelf Court, and you hear the verdict.</p></div>' +
      '<form class="fr-form" data-fr-form="serve"><label class="fr-label" for="frCase">The case</label><select class="fr-input" id="frCase">' +
      COURT_CASES.map(k => '<option value="' + k.id + '"' + (k.id === caseId ? ' selected' : '') + '>' + esc(k.title) + (k.id === docket.caseId ? ' (today’s docket)' : '') + '</option>').join('') + '</select>' +
      '<label class="fr-label" for="frPlaintiff">Your resident</label><select class="fr-input" id="frPlaintiff">' +
      state.pets.map(p => '<option value="' + esc(p.id) + '"' + (p.id === v.plaintiffId ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select>' +
      '<label class="fr-label" for="frSide">Takes the side of</label><select class="fr-input" id="frSide"><option value="p"' + (v.side === 'd' ? '' : ' selected') + '>The plaintiff (suing ' + esc(v.resident.name) + ')</option>' +
      '<option value="d"' + (v.side === 'd' ? ' selected' : '') + '>The defendant (being sued by ' + esc(v.resident.name) + ')</option></select>' +
      '<div class="fr-actions"><button class="btn btn-primary" type="submit"' + (state.pets.length ? '' : ' disabled') + '>Serve the papers</button></div></form>';
  }

  /* ---- the postbox ---- */
  function allMail() {
    const out = [];
    for (const source of postboxSources()) for (const item of mail.get(source.id) || []) out.push({ source, item });
    return out.sort((a, b) => (b.item.at || 0) - (a.item.at || 0));
  }
  function mailMarkup() {
    const sender = mailOwner && byId(mailOwner);
    const items = allMail().filter(x => !mailOwner || x.item.from === mailOwner), read = items.filter(x => x.item.read).length;
    const availableFilters = MAIL_FILTERS.map(f => ({ ...f, count: items.filter(f.match).length }))
      .filter(f => f.id === 'all' || (f.count > 0 && f.count < items.length));
    if (!availableFilters.some(f => f.id === mailFilter)) mailFilter = 'all';
    const activeFilter = availableFilters.find(f => f.id === mailFilter) || MAIL_FILTERS[0];
    const filtered = items.filter(activeFilter.match);
    const shown = filtered.slice(0, mailShown);
    title = ['Postbox', sender ? 'From ' + friendName(sender) : 'Everything friends sent'];
    const rows = shown.map(({ source, item }) => {
      const key = source.id + ':' + item.id, from = item.from ? byId(item.from) : null;
      const inner = source.render ? renderSafely(() => source.render(item, ctx), '') : '';
      const safety = from && mailSafety === key;
      return '<li class="pb-item' + (item.unread ? ' pb-unread' : '') + (item.read ? ' pb-read' : '') + '" data-fr-mail="' + esc(source.id) + '" data-fr-item="' + esc(item.id) + '">' +
        (inner || '<p class="pb-title"><b>' + esc(item.title || source.label || 'Post') + '</b></p>' + (item.line ? '<p class="pb-line">' + esc(item.line) + '</p>' : '')) +
        '<div class="pb-foot"><small>' + (item.at ? esc(timeAgo(item.at)) : '') + (item.fromName || from ? ' · from ' + esc(item.fromName || friendName(from)) : '') + '</small>' +
        (from ? '<button class="btn btn-ghost btn-sm pb-safety" type="button" data-fr="mail-safety" data-key="' + esc(key) + '" aria-expanded="' + safety + '">Block or report<span class="sr-only"> ' + esc(friendName(from)) + '</span></button>' : '') + '</div>' +
        (safety ? '<div class="fr-menu"><button class="btn btn-sm fr-warn" type="button" data-fr="block" data-user="' + esc(from.userId) + '">Block ' + esc(friendName(from)) + '</button><button class="btn btn-sm fr-warn" type="button" data-fr="report" data-user="' + esc(from.userId) + '">Report</button></div>' +
          (confirm?.userId === from.userId ? confirmBox(confirm.kind, from) : '') : '') + '</li>';
    }).join('');
    const filterBar = availableFilters.length > 1 ? '<div class="pb-filters" role="group" aria-label="Filter postbox">' +
      availableFilters.map(f => '<button class="pb-filter" type="button" data-fr="mail-filter" data-filter="' + esc(f.id) + '" aria-pressed="' + (f.id === mailFilter) + '">' + esc(f.label) + ' <span>' + f.count + '</span></button>').join('') + '</div>' : '';
    return '<div class="fr-actions fr-back"><button class="btn btn-ghost" type="button" data-fr="back">Back to friends</button>' +
      '<button class="btn" type="button" data-fr="postbox-refresh">Refresh</button>' +
      (mailOwner ? '<button class="btn" type="button" data-fr="postbox">All post</button>' :
        '<button class="btn" type="button" data-fr="clear-read"' + (read ? '' : ' disabled') + '>Clear read' + (read ? ' (' + read + ')' : '') + '</button>') + '</div>' +
      filterBar +
      [...mailErrors].map(([id, line]) => '<p class="hint" role="status">Could not load ' + esc(postboxSources().find(s => s.id === id)?.label || id) + '. ' + esc(line) + '</p>').join('') +
      (mailLoading && !items.length ? loadingState('Shaking the postbox.') : !items.length
        ? emptyState({ kind: 'friends', compact: true, line: sender ? 'No post from ' + friendName(sender) + ' yet.' : 'Empty. Not even a bill. Friends’ visitors, treats, waves and papers land here.', lineClass: 'fr-empty' })
        : '<ul class="pb-list" aria-label="Postbox, newest first">' + rows + '</ul>' +
          (filtered.length > shown.length ? '<div class="fr-actions"><button class="btn" type="button" data-fr="mail-more">Show ' + Math.min(MAIL_PAGE, filtered.length - shown.length) + ' older</button></div>' : '')) +
      (mailLoading && items.length ? '<p class="hint" role="status">Checking for more.</p>' : '');
  }
  function customMarkup() {
    const v = custom;
    title = [v.title || 'Friends', v.kicker || ''];
    const backLabel = v.back === 'postbox' ? 'Back to the postbox' : v.back?.startsWith('friend:') ? 'Back to ' + friendName(byId(v.back.slice(7))) : 'Back to friends';
    return '<div class="fr-actions fr-back"><button class="btn btn-ghost" type="button" data-fr="custom-back">' + esc(backLabel) + '</button></div>' +
      '<div class="fr-custom" data-fr-view="' + esc(v.id) + '">' + (v.html || '') + '</div>';
  }

  // Redraws keep the focus on the same control where it still exists.
  let lastRenderedView = '';
  function render(focus = null) {
    if (!isOpen()) { syncTray(); return; }
    const active = document.activeElement, key = focus || (active && body.contains(active) ? focusKey(active) : null);
    const selection = active && key && key === focusKey(active) && Number.isInteger(active.selectionStart)
      ? { value: active.value, start: active.selectionStart, end: active.selectionEnd, direction: active.selectionDirection } : null;
    const retained = view === 'custom' && custom === renderedCustom;
    if (busy && view === 'custom' && !customFocus && body.contains(active)) customFocus = active;
    guest.hidden = view !== 'guest'; body.hidden = view === 'guest';
    if (!retained && view !== 'guest') body.innerHTML = view === 'invitation' ? invitationMarkup()
      : view === 'shelf' && visiting ? shelfMarkup() : view === 'serve' ? serveMarkup() : view === 'friend' && profile ? profileMarkup()
      : view === 'postbox' ? mailMarkup() : view === 'custom' && custom ? customMarkup() : mainMarkup();
    const nextViewKey = view + ':' + (view === 'custom' ? (custom?.id || '') : view === 'friend' ? (profile?.id || '') : view === 'shelf' ? (visiting?.id || '') : '');
    if (nextViewKey !== lastRenderedView) {
      lastRenderedView = nextViewKey;
      sheet.scrollTop = 0; veil.scrollTop = 0;
      if (view !== 'shelf') window.dispatchEvent(new CustomEvent('shelflife:visiting-shelf', { detail: { hostId: '' } }));
    }
    if (view === 'shelf' && visiting?.friend && !visiting.loading) {
      window.dispatchEvent(new CustomEvent('shelflife:visiting-shelf', {
        detail: { hostId: visiting.friend.userId, hostName: friendName(visiting.friend), petId: visiting.shelf?.residents?.[0]?.id || '' }
      }));
    }
    if (!retained) { renderedCustom = view === 'custom' ? custom : null; customFocus = null; }
    sheet.querySelector('[data-fr-title]').textContent = title[0];
    sheet.querySelector('[data-fr-kicker]').textContent = title[1];
    if (status.textContent !== message) status.textContent = message;
    if (!retained) paintSprites();
    body.querySelectorAll('button').forEach(b => {
      if (busy) { if (!buttonStates.has(b)) buttonStates.set(b, b.disabled); b.disabled = true; }
      else if (buttonStates.has(b)) { b.disabled = buttonStates.get(b); buttonStates.delete(b); }
    });
    const target = !busy && retained && body.contains(customFocus) ? customFocus : key && sheet.querySelector(key);
    if (!busy) customFocus = null;
    if (target && !target.disabled) {
      target.focus({ preventScroll: true });
      // Background Postbox updates redraw ordinary forms. Restore the caret
      // only for the same unchanged field, never after an intentional new value.
      if (selection && target.value === selection.value && Number.isInteger(target.selectionStart))
        target.setSelectionRange(selection.start, selection.end, selection.direction);
    }
    else if (key) sheet.querySelector('h2')?.focus({ preventScroll: true });
    syncTray();
  }
  // Sprites are drawn once per resident and moved into each fresh render.
  function sprite(key, resident) {
    let el = sprites.get(key);
    const signature=JSON.stringify(resident.look || {});
    if (!el || el.dataset.look!==signature) {
      el = guestSprite(resident); el.dataset.look=signature; sprites.set(key, el);
    }
    return el;
  }
  function paintSprites() {
    if (view === 'shelf' && visiting?.shelf) for (const r of visiting.shelf.residents) {
      const k = visiting.friend.userId + '/' + r.id;
      body.querySelector('[data-res-art="' + CSS.escape(r.id) + '"]')?.appendChild(sprite('card:' + k, r));
      body.querySelector('[data-scene-art="' + CSS.escape(r.id) + '"]')?.appendChild(sprite('scene:' + k, r));
    }
    if (view === 'friend' && profile?.shelf) {
      for (const r of profile.shelf.residents) {
        body.querySelector('[data-res-art="' + CSS.escape(r.id) + '"]')?.appendChild(sprite('portrait:' + profile.friend.userId + '/' + r.id, r));
      }
      if (profile.match) {
        const mineEl = document.createElement('span');
        try { mineEl.appendChild(renderPetSprite({ ...profile.match.mine, id: 'fr-match-' + profile.match.mine.id })); } catch { mineEl.innerHTML = MISSING_ART; }
        body.querySelector('[data-match-mine]')?.appendChild(mineEl);
        body.querySelector('[data-match-theirs]')?.appendChild(guestSprite(profile.match.theirs));
      }
    }
    if (view === 'serve') body.querySelector('[data-serve-art]')?.appendChild(guestSprite(serving.resident));
    if (view === 'main') for (const slot of body.querySelectorAll('[data-mini]')) {
      const [userId, id] = slot.dataset.mini.split('/'), r = strips.get(userId)?.residents.find(x => x.id === id);
      if (r) slot.appendChild(sprite('mini:' + slot.dataset.mini, r));
    }
    // Custom views and postbox rows name residents as <span data-fr-pet="key"> and hand
    // them over as { pets: { key: resident } }; they are drawn fresh each time.
    const pets = view === 'custom' ? custom?.pets : view === 'postbox' ? Object.assign({}, ...allMail().map(x => x.item.pets || {})) : null;
    if (pets) body.querySelectorAll('[data-fr-pet]').forEach(slot => { const r = pets[slot.dataset.frPet]; if (r) slot.appendChild(guestSprite(r)); });
  }
  function focusKey(el) {
    if (el.id) return '#' + CSS.escape(el.id);
    if (el.dataset.frAction) return '[data-fr-action="' + CSS.escape(el.dataset.frAction) + '"]';
    if (el.dataset.sx) return '[data-sx="' + CSS.escape(el.dataset.sx) + '"]' + (el.dataset.sxId ? '[data-sx-id="' + CSS.escape(el.dataset.sxId) + '"]' : '');
    if (el.dataset.fr) return '[data-fr="' + el.dataset.fr + '"]' + (el.dataset.user ? '[data-user="' + CSS.escape(el.dataset.user) + '"]' : '') + (el.dataset.res ? '[data-res="' + CSS.escape(el.dataset.res) + '"]' : '') + (el.dataset.key ? '[data-key="' + CSS.escape(el.dataset.key) + '"]' : '') + (el.dataset.filter ? '[data-filter="' + CSS.escape(el.dataset.filter) + '"]' : '') + (el.dataset.jump ? '[data-jump="' + CSS.escape(el.dataset.jump) + '"]' : '');
    return null;
  }

  async function act(work, focus = null) {
    if (busy) return;
    const epoch = accountEpoch, user = cloud.userId();
    const current = () => epoch === accountEpoch && user === cloud.userId();
    busy = true; message = ''; render();
    try { await work(current); }
    catch (error) { if (current()) message = errorText(error); }
    finally { if (current()) { busy = false; render(focus); } }
  }
  async function reload() {
    const epoch = accountEpoch, user = cloud.userId();
    const list = await social.friends();
    if (epoch !== accountEpoch || user !== cloud.userId()) return null;
    friends = list; loaded = true;
    await Promise.all([loadMail({ quiet: true }), loadStrips()]);
    return true;
  }
  async function loadStrips() {
    if (!postbox) return;
    const epoch = accountEpoch;
    try {
      const next = await postbox.strips();
      if (epoch === accountEpoch) strips = next;
    } catch { /* portraits are a nicety */ }
  }
  // Every source, fresh. A source that fails keeps what it had.
  async function loadMail({ quiet = false, current = () => true } = {}) {
    const local = epochCtx(current);
    mailLoading = true;
    if (!quiet && view === 'postbox') render();
    const sources = postboxSources();
    const results = await Promise.allSettled(sources.map(async source => [source.id, await source.load(local)]));
    if (!local.current()) return;
    results.forEach((r, i) => {
      const id = sources[i].id;
      if (r.status === 'fulfilled' && Array.isArray(r.value[1])) { mail.set(id, r.value[1].filter(item => item && item.id).slice(0, 50)); mailErrors.delete(id); }
      else mailErrors.set(id, errorText(r.status === 'rejected' ? r.reason : new Error('Invalid mail response')));
    });
    mailLoading = false; mailLoaded = true;
    render();
  }

  // A URL is not consent to activate Friends, create a profile, count a
  // play day or publish a shelf. Show only the invitation until a decision.
  function reviewInvitation(changed = false) {
    const pending = cloud.meta().inviteArrival;
    if (!pending?.code) { close(); return; }
    if (!pending.owner && !social.signedIn()) {
      void open();
    } else if (pending.needsConsent && pending.owner && pending.owner === cloud.userId()) {
      scopeSent();
      signin.suspend();
      guestInvitation = '';
      view = 'invitation'; title = ['Friend invitation', '']; message = '';
      veil.classList.add('open');
    } else { close(); return; }
    if (changed) message = 'The invitation or account changed. Review it before continuing.';
    render('[data-fr-title]');
  }
  function guestReviewCurrent() {
    if (view !== 'guest' || !isOpen()) return false;
    const pending = cloud.meta().inviteArrival;
    if (!social.signedIn() && guestInvitation === (pending && !pending.owner ? pending.code : '')) return true;
    reviewInvitation(true);
    return false;
  }
  async function open() {
    if (!social.signedIn()) {
      view = 'guest'; title = ['Friends', '']; message = ''; veil.classList.add('open');
      const pending = cloud.meta().inviteArrival;
      guestInvitation = pending && !pending.owner ? cleanCode(pending.code) : '';
      guest.querySelector('[data-fr-invite]').hidden = !guestInvitation;
      guest.querySelector('[data-fr-general]').hidden = !!guestInvitation;
      guest.querySelector('[data-fr-invite-info]').textContent = guestInvitation ?
        'Signing in here turns on Friends, shares your shelf with friends, sends or confirms a friend request for ' + formatCode(guestInvitation) +
        ' and registers the referral if eligible. ' + inviteTerms(state) : '';
      signin.resume({invitation:!!guestInvitation}); render(); return;
    }
    signin.suspend();
    guestInvitation = '';
    const pending = cloud.meta().inviteArrival;
    if (pending?.code && !pending.owner) {
      cloud.setMeta({inviteArrival:{code:pending.code,owner:cloud.userId(),needsConsent:true}});
    }
    scopeSent();
    social.optIn();
    const account = cloud.userId();
    sharedLive?.loadOverview().then(()=>{
      if(isOpen() && view==='main' && cloud.userId()===account) render();
    }).catch(()=>{ /* normal Friends remains available offline */ });
    view = 'main'; message = ''; confirm = null; visiting = serving = profile = custom = null; showAll = false; mailSafety = '';
    veil.classList.add('open');
    render();
    const epoch = accountEpoch, user = cloud.userId();
    await act(async current => {
      const me_ = await social.profile();
      if (!current()) return;
      me = me_;
      await reload();
      if (!current()) return;
      await loadSent();
    });
    if (epoch !== accountEpoch || user !== cloud.userId()) return;
    // Friends see the shelf as it is now. Quietly: a failure here changes nothing.
    if (!sync.info().conflict && !sync.info().repairable) {
      social.publish({ force: true }).catch(() => {});
    }
    await finishArrival();
    if ((cloud.meta().openPostbox || wantPostbox) && isOpen() && !cloud.meta().inviteArrival?.needsConsent) await openPostbox();
  }
  let arrivalTask = null;
  function finishArrival() {
    const owner = cloud.userId(), code = cloud.meta().inviteArrival?.code;
    if (!owner || !code) return;
    if (arrivalTask?.owner === owner && arrivalTask.epoch === accountEpoch && arrivalTask.code === code) return arrivalTask.promise;
    const task = {owner,code,epoch:accountEpoch};
    arrivalTask = task;
    task.promise = finishArrivalOnce().finally(() => { if (arrivalTask === task) arrivalTask = null; });
    return task.promise;
  }
  async function finishArrivalOnce() {
    let arrival = cloud.meta().inviteArrival;
    const user = cloud.userId(), epoch = accountEpoch;
    const sessionCurrent = () => cloud.userId() === user && accountEpoch === epoch;
    const current = () => {
      const active = cloud.meta().inviteArrival;
      return sessionCurrent() && active?.code === arrival.code && active.owner === user && !active.needsConsent;
    };
    if (!coven || !arrival?.code || !user || arrival.needsConsent || arrival.owner !== user) return;
    try {
      if (!arrival.requestDone) {
        let requestStatus = 'pending';
        try { requestStatus = (await social.addFriend(arrival.code)).status; }
        catch (error) {
          // A link to yourself, a deleted or blocking player, or a mangled code will never work: stop asking.
          if (['self', 'not_found', 'blocked', 'bad_code'].includes(error.code)) {
            if (current()) {
              cloud.setMeta({ inviteArrival: undefined });
              if (covenState(state).invite.code === arrival.code) { covenState(state).invite.code = ''; save(); }
              message = error.code === 'self' ? 'That invitation was your own. Send it to someone else.' : 'That invitation no longer works. Ask your friend for a new one.';
              render();
            }
            return;
          }
          if (!['already_friends', 'already_asked'].includes(error.code)) throw error;
          if (error.code === 'already_friends') requestStatus = 'accepted';
        }
        if (!current()) return; arrival = { ...arrival, requestDone: true, requestStatus }; cloud.setMeta({ inviteArrival: arrival });
      }
      if (!arrival.referralDone) {
        try { await coven.registerReferral(arrival.code); }
        catch (error) { if (!['already_referred', 'not_new', 'too_many', 'self', 'not_found', 'blocked', 'bad_code', 'cap_reached'].includes(error.code)) throw error; }
        if (!current()) return; arrival = { ...arrival, referralDone: true }; cloud.setMeta({ inviteArrival: arrival });
      }
      if (current()) {
        cloud.setMeta({ inviteArrival: undefined });
        if (covenState(state).invite.code === arrival.code) { covenState(state).invite.code = ''; save(); }
        const result = arrival.requestStatus === 'accepted' ? 'You are now friends.' : 'Friend request sent.';
        try { await reload(); }
        catch { if (sessionCurrent()) { message = result + ' Refresh Friends to check progress.'; render(); } return; }
        if (sessionCurrent() && !cloud.meta().inviteArrival) { if (arrival.confirmedByUser) message = result; render(); }
      }
    } catch (error) {
      if (current()) {
        if (arrival.confirmedByUser && !arrival.requestDone) { arrival = { ...arrival, needsConsent: true }; cloud.setMeta({ inviteArrival: arrival }); }
        message = arrival.requestDone ? (arrival.requestStatus === 'accepted' ? 'You are now friends. ' : 'Friend request sent. ') + 'Open Friends to retry the referral.' : 'The invitation could not be completed. Try again.';
        render();
      }
    }
  }
  function close() { signin.suspend(); mailOwner = ''; veil.classList.remove('open'); view = 'main'; visiting = serving = profile = custom = null; confirm = null; drafts = {}; friendFilter = ''; mailSafety = ''; mailFilter = 'all'; lastReaction = null; syncTray(); }

  let wantPostbox = false;
  async function openPostbox(sender = '') {
    // Signed out: remember the wish for this visit only, so it cannot reopen Friends on every launch.
    if (!social.signedIn()) { cloud.setMeta({ openPostbox: undefined }); wantPostbox = true; await open(); return; }
    cloud.setMeta({ openPostbox: undefined }); wantPostbox = false;
    if (!isOpen()) { await open(); if (!isOpen()) return; }
    mailOwner = sender;
    view = 'postbox'; custom = null; confirm = null; mailSafety = ''; mailFilter = 'all'; mailShown = MAIL_PAGE; message = ''; lastReaction = null;
    render('[data-fr="back"]');
    const local = epochCtx();
    await loadMail();
    // Source-wide seen/clear operations must never affect other people's
    // letters while viewing just one friend.
    if (!local.current() || view !== 'postbox' || sender || mailOwner) return;
    for (const source of postboxSources()) if (source.seen) Promise.resolve().then(() => { if (local.current()) return source.seen(local); }).then(() => { if (local.current()) syncTray(); }, () => {});
  }
  async function openProfile(friend, { reload: fetch = true } = {}) {
    view = 'friend'; custom = null; confirm = null; message = ''; lastReaction = null;
    profile = { friend, shelf: shelves.get(friend.userId)?.shelf || null, loading: !shelves.has(friend.userId), resident: profile?.friend.userId === friend.userId ? profile.resident : '' };
    render('[data-fr="back"]');
    if (!fetch && shelves.has(friend.userId)) return;
    const epoch = accountEpoch;
    try {
      const r = await social.shelf(friend.userId);
      if (epoch !== accountEpoch) return;
      shelves.set(friend.userId, { shelf: r?.shelf || null, updatedAt: r?.updatedAt || 0 });
      if (profile?.friend.userId === friend.userId) { profile.shelf = r?.shelf || null; profile.loading = false; render(); }
    } catch (error) {
      if (epoch === accountEpoch && profile?.friend.userId === friend.userId) { profile.loading = false; message = socialText(error); render(); }
    }
  }

  async function visit(friend, { serve = false } = {}) {
    const from = view === 'friend' ? 'profile' : 'main';
    const cached = shelves.get(friend.userId);
    view = 'shelf'; visiting = { friend, shelf: cached?.shelf || null, loading: !cached, updatedAt: cached?.updatedAt || 0, from }; confirm = null; message = ''; lastReaction = null;
    render('[data-fr="back"]');
    await act(async current => {
      try {
        const r = await social.shelf(friend.userId);
        if (!current()) return;
        shelves.set(friend.userId, { shelf: r?.shelf || null, updatedAt: r?.updatedAt || 0 });
        visiting = { friend, shelf: r?.shelf || null, loading: false, updatedAt: r?.updatedAt || 0, from };
        if (serve && visiting.shelf?.residents.length) message = 'Choose whom to sue.';
      } catch (error) { if (current() && visiting) visiting.loading = false; throw error; }
    }, serve ? '[data-fr="papers"]' : '[data-fr="back"]');
  }
  function papers(resident, { from = 'shelf', plaintiffId = '' } = {}) {
    const friend = from === 'profile' ? profile?.friend : visiting?.friend;
    if (!friend) return;
    view = 'serve';
    serving = { friend, resident, from, caseId: '', plaintiffId: plaintiffId || serving?.plaintiffId || state.pets[0]?.id || '', side: serving?.side || 'p' };
    message = '';
    render('#frCase');
  }
  function wave(resident, kind, { from = 'shelf' } = {}) {
    const friend = from === 'profile' ? profile?.friend : visiting?.friend;
    if (!friend || !postbox) return;
    const lines = kind === 'poke' ? POKE_LINES : WAVE_LINES;
    const line = Math.floor(Math.random() * lines.length) + (kind === 'poke' ? 8 : 0);
    const focusSel = from === 'profile'
      ? '[data-fr="profile-' + kind + '"][data-res="' + CSS.escape(resident.id) + '"]'
      : '[data-fr="' + kind + '"][data-res="' + CSS.escape(resident.id) + '"]';
    act(async current => {
      await postbox.wave({ to: friend.userId, residentId: resident.id, kind, line: line % 16 });
      if (current()) {
        lastReaction = { resId: resident.id, kind, line: reactionFor(resident, kind) };
        message = WAVE_SENT[kind].replaceAll('{pet}', resident.name);
      }
    }, focusSel);
  }

  sheet.addEventListener('change', e => {
    if (e.target.id !== 'frPartner' || byId(e.target.value)?.status !== 'accepted') return;
    playWith = e.target.value;
    render('#frPartner');
  });
  sheet.addEventListener('input', e => {
    if (['frAdd', 'frName'].includes(e.target.id)) drafts[e.target.id] = e.target.value;
    else if (e.target.id === 'frFilter') { friendFilter = e.target.value; render('#frFilter'); }
  });
  button.addEventListener('click', open);
  veil.addEventListener('click', e => { if (e.target === veil) close(); });
  window.addEventListener('shelflife:postbox', () => openPostbox());
  // A tapped notification asks the open game to show the post (service-worker.js).
  navigator.serviceWorker?.addEventListener?.('message', event => { if (event.data?.type === 'shelflife-open-postbox') openPostbox(); });
  window.addEventListener('shelflife:gazette-unread', event => { gazetteUnread = Math.max(0, Math.floor(Number(event.detail) || 0)); syncTray(); });
  // The form belongs to the account that opened it, even if a different
  // tab replaces the session before our storage event is delivered.
  function dismissStaleSheet() {
    if (!isOpen() || view === 'guest' || view === 'invitation' || sentUser === cloud.userId()) return false;
    scopeSent();
    close();
    return true;
  }
  window.addEventListener('storage', dismissStaleSheet);
  sheet.addEventListener('submit', e => {
    e.preventDefault();
    if (dismissStaleSheet() || !isOpen()) return;
    const form = e.target.dataset.frForm;
    if (view === 'custom' && custom && e.target.closest('[data-fr-view]')) {
      const owner = socialView(custom.id);
      if (owner?.onSubmit) runExtension(local => owner.onSubmit(e.target, local));
      return;
    }
    if (form === 'add') {
      const input = $('frAdd');
      act(async current => {
        const value = input.value.trim(), linked = invitationCode(value);
        if (linked === '') { message = 'Use a Shelf Life invitation link or an eight-character friend code.'; return; }
        if (linked && coven) {
          const owner = cloud.userId(), pending = cloud.meta().inviteArrival;
          if (!owner || !current()) return;
          if (pending?.owner === owner && pending.code !== linked) {
            message = pending.needsConsent ? 'Accept or decline the waiting invitation first.' : 'Reopen Friends to finish the previous invitation first.';
            return;
          }
          const same = pending?.owner === owner && pending.code === linked;
          // Submission is the consent gesture. Preserve completed steps on
          // retry, but never inherit another account's progress.
          drafts.frAdd = '';
          cloud.setMeta({ inviteArrival: { ...(same ? pending : {}), code:linked, owner, needsConsent:false, confirmedByUser:true } });
          await finishArrival();
          return;
        }
        const code = linked || value;
        const r = await social.addFriend(code);
        if (!current()) return;
        drafts.frAdd = '';
        await reload();
        if (!current()) return;
        message = r.status !== 'accepted' ? 'Asked. They appear here once they add you back.'
          : (r.name ? 'You and ' + r.name + ' are friends now.' : 'Friends now.') + ' They had already asked.';
      }, '#frAdd');
    } else if (form === 'name') {
      const name = $('frName').value;
      act(async current => { const p = await social.setName(name); if (!current()) return; me = p; drafts.frName = undefined; message = me.name ? 'Friends now see you as ' + me.name + '.' : 'Friends now see your code instead of a name.'; if (!sync.info().conflict && !sync.info().repairable) social.publish({ force: true }).catch(() => {}); }, '#frName');
    } else if (form === 'serve') {
      const caseId = $('frCase').value, plaintiff = state.pets.find(p => p.id === $('frPlaintiff').value), side = $('frSide').value === 'd' ? 'd' : 'p';
      serving.caseId = caseId; serving.plaintiffId = plaintiff?.id || ''; serving.side = side;
      act(async current => {
        await social.serve({ to: serving.friend.userId, caseId, plaintiff, defendant: serving.resident, side });
        if (!current()) return;
        const who = friendName(serving.friend);
        view = serving.from === 'profile' ? 'friend' : 'shelf';
        message = 'Papers served. ' + who + ' will find them in Shelf Court.';
        justServed = true;
        // A request started before the papers were served cannot contain them.
        sentToken++; sentLoading = false;
        await loadSent();
      }, '[data-fr="back"]');
    }
  });
  sheet.addEventListener('click', e => {
    if (dismissStaleSheet() || !isOpen()) return;
    const codeEl = e.target.closest('[data-fr-code]');
    if (codeEl && me.code && !busy) { copy(); return; }
    const sx = e.target.closest('[data-sx]');
    if (sx && !sx.disabled && body.contains(sx)) { routeSx(sx); return; }
    const action = e.target.closest('[data-fr-action]');
    if (action && !action.disabled) {
      const friend = byId(action.dataset.user), a = friend && friendActions(friend, ctx).find(x => x.id === action.dataset.frAction);
      if (a && a.state === true) runExtension(local => a.run(friend, local));
      return;
    }
    const b = e.target.closest('[data-fr]');
    if (!b || b.disabled) return;
    const act_ = b.dataset.fr, user = b.dataset.user, friend = user ? byId(user) : null;
    switch (act_) {
      case 'close': close(); break;
      case 'account': close(); openCloud(); break;
      case 'pin': {
        if (friend?.status !== 'accepted') break;
        const ids = pinned();
        if (ids.has(user)) ids.delete(user); else ids.add(user);
        savePins(ids);
        render(focusKey(b));
        break;
      }
      case 'their-mail': if (friend?.status === 'accepted') openPostbox(user); break;
      case 'copy': copy(); break;
      case 'share': shareCode(); break;
      case 'invite-friend': shareInvite(); break;
      case 'invite-accept':
      case 'invite-dismiss': {
        const shown = b.closest('[data-invite-code]')?.dataset;
        const arrival = cloud.meta().inviteArrival;
        if (!arrival?.needsConsent || !arrival.owner || arrival.owner !== cloud.userId() ||
            arrival.owner !== shown?.inviteOwner || arrival.code !== shown.inviteCode) {
          reviewInvitation(true);
          break;
        }
        if (act_ === 'invite-accept') {
          cloud.setMeta({ inviteArrival: { ...arrival, needsConsent: false, confirmedByUser: true } });
          if (view === 'invitation') void open();
          else { message = ''; render(); void finishArrival(); }
        } else {
          cloud.setMeta({ inviteArrival: undefined });
          if (covenState(state).invite.code === arrival.code) { covenState(state).invite.code = ''; save(); }
          if (view === 'invitation') { body.replaceChildren(); close(); }
          else { message = 'Invitation declined.'; render(); }
        }
        break;
      }
      case 'invite-skip': {
        if (guestInvitation && guestReviewCurrent()) {
          cloud.setMeta({ inviteArrival: undefined });
          if (covenState(state).invite.code === guestInvitation) { covenState(state).invite.code = ''; save(); }
          guestInvitation = ''; close();
        }
        break;
      }
      case 'court': close(); window.dispatchEvent(new CustomEvent('shelflife:court')); break;
      case 'postbox': openPostbox(); break;
      case 'postbox-refresh': loadMail(); break;
      case 'show-all': { showAll = true; const next = roster()[HOME_FRIENDS]; render(next ? '[data-fr="profile"][data-user="' + CSS.escape(next.userId) + '"]' : null); break; }
      case 'profile': if (friend) openProfile(friend); break;
      case 'resident': if (profile) { profile.resident = profile.resident === b.dataset.res ? '' : b.dataset.res; render('[data-fr="resident"][data-res="' + CSS.escape(b.dataset.res) + '"]'); } break;
      case 'sent-view': view = 'main'; visiting = null; message = ''; render('[data-fr="sent-refresh"]'); break;
      case 'sent-refresh': loadSent(); break;
      case 'sent-retry': loadSent({ older: sentRetryOlder }); break;
      case 'sent-older': loadSent({ older: true }); break;
      case 'back':
        if (view === 'shelf' && visiting?.from === 'profile' && byId(visiting.friend.userId)) { const f = visiting.friend; visiting = null; openProfile(f, { reload: false }); break; }
        view = 'main'; visiting = null; profile = null; message = ''; render('#frAdd'); break;
      case 'back-shelf':
        if (serving?.from === 'profile' && byId(serving.friend.userId)) { openProfile(serving.friend, { reload: false }); break; }
        view = 'shelf'; message = ''; render('[data-fr="back"]'); break;
      case 'custom-back': goBack(custom?.back || 'main'); break;
      case 'papers': { const r = visiting?.shelf?.residents.find(x => x.id === b.dataset.res); if (r) papers(r, { from: 'shelf' }); break; }
      case 'profile-papers': { const r = profile?.shelf?.residents.find(x => x.id === b.dataset.res); if (r) papers(r, { from: 'profile' }); break; }
      case 'profile-wave': case 'profile-poke': { const r = profile?.shelf?.residents.find(x => x.id === b.dataset.res); if (r) wave(r, act_ === 'profile-poke' ? 'poke' : 'wave', { from: 'profile' }); break; }
      case 'match-next': if (profile) { profile.pairIndex = (profile.pairIndex || 0) + 1; render('[data-fr="match-next"]'); } break;
      case 'match-papers': if (profile?.match) papers(profile.match.theirs, { from: 'profile', plaintiffId: profile.match.mine.id }); break;
      case 'match-visit': if (profile?.match) {
        const a = friendActions(profile.friend, ctx).find(x => x.id === 'invite');
        if (a && a.state === true) runExtension(local => a.run(profile.friend, local, { pet: profile.match.mine.id }));
      } break;
      case 'jump': {
        const target = b.dataset.jump && body.querySelector(b.dataset.jump);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }
      case 'try-design': {
        const decor = visiting?.shelf?.decor;
        if (!decor || byId(visiting.friend.userId)?.status !== 'accepted') break;
        close();
        window.dispatchEvent(new CustomEvent('shelflife:try-look', { detail: { decor } }));
        break;
      }
      case 'scene-pet': {
        const card = body.querySelector('.fr-res[data-res="' + CSS.escape(b.dataset.res) + '"]');
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          card.classList.remove('fr-res-ping');
          void card.offsetWidth;
          card.classList.add('fr-res-ping');
          card.querySelector('[data-fr="wave"], [data-fr="papers"]')?.focus({ preventScroll: true });
        }
        break;
      }
      case 'wave': case 'poke': { const r = visiting?.shelf?.residents.find(x => x.id === b.dataset.res); if (r) wave(r, act_, { from: 'shelf' }); break; }
      case 'mail-filter': {
        mailFilter = b.dataset.filter || 'all';
        mailShown = MAIL_PAGE;
        render('[data-fr="mail-filter"][data-filter="' + CSS.escape(mailFilter) + '"]');
        break;
      }
      case 'mail-safety': mailSafety = mailSafety === b.dataset.key ? '' : b.dataset.key; confirm = null; render('[data-fr="mail-safety"][data-key="' + CSS.escape(b.dataset.key) + '"]'); break;
      case 'mail-more': mailShown += MAIL_PAGE; render('[data-fr="mail-more"]'); break;
      case 'clear-read': act(async current => {
        const local = epochCtx();
        for (const source of postboxSources()) if (source.clear && local.current()) await source.clear(local);
        if (!current()) return;
        await loadMail({ quiet: true });
        if (current()) message = 'Read post cleared. The rest is still glaring at you.';
      }, '[data-fr="back"]'); break;
      case 'dnd': {
        const on = b.getAttribute('aria-checked') !== 'true';
        act(async current => { await postbox.setDnd(on); if (current()) message = on ? 'Do not disturb is on. The doormat now says “Go away”.' : 'Do not disturb is off. The doormat is back to “Welcome”, reluctantly.'; }, '[data-fr="dnd"]');
        break;
      }
      case 'remove': case 'block': case 'report': confirm = { kind: act_, userId: user }; render(act_ === 'report' ? '#frReportMore' : '[data-fr="' + act_ + '-yes"]'); break;
      case 'cancel': confirm = null; render(); break;
      case 'accept': act(async current => { await social.respond(user, true); if (!current()) return; await reload(); if (current()) message = 'Friends now. Their shelf is open to you, and yours to them.'; }, '#frAdd'); break;
      case 'decline': act(async current => { await social.respond(user, false); if (!current()) return; await reload(); if (current()) message = 'Declined. They are not told.'; }, '#frAdd'); break;
      case 'withdraw': act(async current => { await social.remove(user); if (!current()) return; await reload(); if (current()) message = 'Request withdrawn.'; }, '#frAdd'); break;
      case 'remove-yes': act(async current => { await social.remove(user); if (!current()) return; confirm = null; leaveFriend(user); await reload(); if (current()) message = 'Removed.'; }, '#frAdd'); break;
      case 'block-yes': act(async current => { await social.block(user); if (!current()) return; confirm = null; leaveFriend(user); await reload(); if (current()) message = 'Blocked. They will not find you again.'; }, view === 'postbox' ? '[data-fr="back"]' : '#frAdd'); break;
      case 'report-yes': {
        const reason = [sheet.querySelector('input[name="frReason"]:checked')?.value, $('frReportMore')?.value].filter(Boolean).join(': ');
        act(async current => { await social.report(user, reason); if (!current()) return; confirm = null; mailSafety = ''; message = 'Reported. Block them too if you would rather not hear from them.'; }, view === 'postbox' ? '[data-fr="back"]' : '#frAdd');
        break;
      }
    }
  });
  // After a remove or block, nothing of theirs stays on screen.
  function leaveFriend(userId) {
    if (mailOwner === userId) mailOwner = '';
    const ids = pinned();
    if (ids.delete(userId)) savePins(ids);
    shelves.delete(userId); strips.delete(userId); mailSafety = '';
    for (const [id, items] of mail) mail.set(id, items.filter(i => i.from !== userId));
    if (profile?.friend.userId === userId || visiting?.friend.userId === userId) { view = 'main'; profile = null; visiting = null; }
  }
  // A [data-sx] button belongs to a postbox row, a section or a custom view.
  function routeSx(el) {
    const action = el.dataset.sx, row = el.closest('[data-fr-mail]'), section = el.closest('[data-fr-section]'), owned = el.closest('[data-fr-view]');
    if (row) {
      const source = postboxSources().find(s => s.id === row.dataset.frMail);
      if (source?.onClick) runExtension(local => source.onClick(action, el.dataset.sxId || row.dataset.frItem, local));
    } else if (section) {
      const s = [...friendsSections('home'), ...friendsSections('friend'), ...friendsSections('invite')].find(x => x.id === section.dataset.frSection);
      if (s?.onClick) runExtension(local => s.onClick(action, el, local, profile?.friend || null));
    } else if (owned && custom) {
      const owner = socialView(custom.id);
      if (owner?.onClick) runExtension(local => owner.onClick(action, el, local));
    }
  }

  async function copy() {
    const text = me.code;
    try { await navigator.clipboard.writeText(text); message = 'Copied. Send it to someone you know.'; }
    catch { message = 'Your code is ' + formatCode(text) + '. Copying was not allowed here.'; }
    render('[data-fr="copy"]');
  }
  async function shareInvite() {
    if (!me.code) return;
    const url = PLAY_URL + '?invite=' + encodeURIComponent(me.code);
    const note = { title: 'Shelf Life', text: 'Join me on Shelf Life. Use my invite link within your first 14 days. Become friends and play on 3 different days to earn matching portrait frames.', url };
    try {
      if (isNative()) await shareText({ ...note, dialogTitle: 'Send an invitation' });
      else if (typeof navigator.share === 'function') await navigator.share(note);
      else { await navigator.clipboard.writeText(url); message = 'Invitation copied.'; render('[data-fr="invite-friend"]'); }
    } catch (error) { if (error?.name === 'AbortError') return; message = 'Could not share the invitation. Try copying your friend code.'; render(); }
  }
  async function shareCode() {
    const note = { title: 'Shelf Life', text: 'Add me on Shelf Life. My friend code is ' + formatCode(me.code) + '.', url: PLAY_URL };
    // The app's WebView has no Web Share; the Android share sheet does the same job.
    if (isNative()) { await shareText({ ...note, dialogTitle: 'Send your friend code' }); return; }
    try {
      await navigator.share(note);
    } catch { /* the player changed their mind */ }
  }

  social.subscribe(() => {
    const changed = scopeSent();
    syncTray();
    if (changed && isOpen() && view !== 'guest') { close(); return; }
    if (isOpen() && view === 'main') loadSent();
  });
  postbox?.subscribe(() => { syncTray(); if (isOpen() && (view === 'main' || view === 'friend')) render(); });
  // The sign-in handler waits for the initial cloud check before entering
  // Friends. Opening here as well would publish the device shelf too early.
  cloud.subscribe(() => { if (scopeSent() && isOpen() && view !== 'guest') close(); });
  sync.subscribe(() => { syncTray(); if (isOpen() && !social.signedIn() && view !== 'guest') close(); });
  syncTray();
  tab.addEventListener('click', open);
  const arrivalUrl = new URL(window.location.href);
  if (arrivalUrl.searchParams.get('open') === 'postbox') {
    arrivalUrl.searchParams.delete('open');
    window.history.replaceState(window.history.state, '', arrivalUrl.pathname + arrivalUrl.search + arrivalUrl.hash);
    cloud.setMeta({ openPostbox: true });
  }
  const invitation = cloud.meta().inviteArrival;
  if (invitation?.needsConsent && invitation.owner === cloud.userId()) setTimeout(reviewInvitation, 0);
  else if (cloud.meta().openPostbox) setTimeout(openPostbox, 0);
  else if (invitation && !invitation.owner && !social.signedIn()) setTimeout(reviewInvitation, 0);
  return { open, close, refresh: render, openPostbox, get ctx() { return ctx; } };
}

const POSTBOX_ICON = '<svg viewBox="0 0 40 40"><path d="M9 34V18a11 11 0 0 1 22 0v16Z" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14 20h12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M20 34v4" stroke="currentColor" stroke-width="2"/><path d="M27 10h7v5h-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
