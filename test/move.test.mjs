// Moving house (src/move.js): the pure parts. test/browser/move.spec.mjs runs
// the real hops between two addresses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseShelf, applyIncoming, encodePayload, decodePayload, partsOf, collectKeys, sha256Hex, fnv, role, gate, arrivalLine,
  SAVE_KEY, SAFETY_KEY, SPARE_KEY, CLOUD_KEY, APPLIED_KEY, NOTE_KEY, DONE_KEY, PART
} from '../src/move.js';
import { SAVE_KEY as GAME_SAVE_KEY } from '../src/state.js';
import { SAFETY_KEY as GAME_SAFETY_KEY } from '../src/cloud/sync.js';
import { CLOUD_KEY as GAME_CLOUD_KEY } from '../src/cloud/client.js';

class Storage {
  constructor(entries = {}, quota = Infinity) { this.map = new Map(Object.entries(entries)); this.quota = quota; }
  get length() { return this.map.size; }
  key(i) { return [...this.map.keys()][i] ?? null; }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) {
    const used = [...this.map].reduce((n, [key, val]) => n + (key === k ? 0 : key.length + val.length), 0);
    if (used + k.length + String(v).length > this.quota) throw new Error('QuotaExceededError');
    this.map.set(k, String(v));
  }
  removeItem(k) { this.map.delete(k); }
}
const shelf = (names, lastTick = 1000, extra = {}) => JSON.stringify({ pets: names.map((name, i) => ({ id: 'p' + i, name })), lastTick, mayhem: { souls: 5 }, ...extra });

test('the move uses the same storage keys as the game', () => {
  assert.equal(SAVE_KEY, GAME_SAVE_KEY);
  assert.equal(SAFETY_KEY, GAME_SAFETY_KEY);
  assert.equal(CLOUD_KEY, GAME_CLOUD_KEY);
});

test('which shelf is played after a move, and which is kept as the spare: nothing is ever dropped', () => {
  const old = shelf(['Mabel', 'Grubbs', 'Pip'], 500);
  assert.deepEqual(chooseShelf(null, old), { take: true, spare: null, reason: 'empty' });
  const fresh = shelf([], 900);
  assert.deepEqual(chooseShelf(fresh, old), { take: true, spare: fresh, reason: 'nobody-here' });
  const startedHere = shelf(['Newbie'], 900);
  assert.deepEqual(chooseShelf(startedHere, old), { take: true, spare: startedHere, reason: 'bigger' }, 'the real household wins, the new one is kept');
  const bigHere = shelf(['A', 'B', 'C', 'D'], 100);
  assert.deepEqual(chooseShelf(bigHere, old), { take: false, spare: old, reason: 'kept-here' });
  assert.equal(chooseShelf(shelf(['A', 'B', 'C'], 600), old).take, false, 'a tie goes to the more recent');
  assert.equal(chooseShelf(shelf(['A', 'B', 'C'], 400), old).take, true);
  assert.equal(chooseShelf(old, old).take, false);
  assert.deepEqual(chooseShelf('not json', old), { take: true, spare: 'not json', reason: 'nobody-here' }, 'an unreadable copy is kept, not overwritten into nothing');
  assert.equal(chooseShelf(startedHere, 'garbage').take, false, 'a broken payload changes nothing');
  // An earlier move left this copy untouched: the old address played on offline, this is its update.
  assert.deepEqual(chooseShelf(bigHere, old, { hash: fnv(bigHere), took: true }), { take: true, spare: null, reason: 'update' });
  assert.equal(chooseShelf(bigHere, old, { hash: fnv(bigHere), took: false }).reason, 'kept-here', 'a shelf that won here is never quietly replaced');
});

test('the payload survives compression, base64url and splitting into URL-sized parts', async () => {
  const big = { keys: { [SAVE_KEY]: shelf(Array.from({ length: 30 }, (_, i) => 'Resident ' + i)), 'shelflife.cloud': '{"x":1}', art: 'data:image/png;base64,' + 'iVBOR'.repeat(200000) } };
  const text = await encodePayload(big);
  assert.match(text, /^[gr][A-Za-z0-9_-]*$/, 'only URL-safe characters');
  const parts = partsOf(text);
  assert.ok(parts.every(p => p.length <= PART));
  assert.deepEqual(await decodePayload(parts.join('')), big);
  assert.match(await sha256Hex(text), /^[0-9a-f]{64}$/);
  assert.deepEqual(partsOf(''), ['']);
});

test('the handoff allows saves and selected preferences only', () => {
  const s = new Storage({ 'shelflife.v4': 'save', 'shelflife.v4.recovery': 'rec', 'shelflife.cloud': 'c', 'shelflife.tab': 'court', 'shelflife-move.done': 'x', other: 'y' });
  assert.deepEqual(Object.keys(collectKeys(s)), ['shelflife.v4', 'shelflife.v4.recovery', 'shelflife.tab']);
});

test('applying a move: a fresh address takes the shelf and the extras', () => {
  const s = new Storage();
  const keys = { [SAVE_KEY]: shelf(['Mabel']), 'shelflife.v4.recovery': 'rec', 'shelflife.tab': 'court' };
  const r = applyIncoming(s, keys, { from: 'https://old/', sha: 'a'.repeat(64), now: 7 });
  assert.deepEqual(r, { ok: true, took: true, spare: false, reason: 'empty' });
  assert.equal(s.getItem(SAVE_KEY), keys[SAVE_KEY]);
  assert.equal(s.getItem('shelflife.v4.recovery'), 'rec');
  assert.deepEqual(JSON.parse(s.getItem(APPLIED_KEY)), { from: 'https://old/', sha: 'a'.repeat(64), at: 7, hash: fnv(keys[SAVE_KEY]), took: true });
  assert.match(arrivalLine(JSON.parse(s.getItem(NOTE_KEY))), /Everyone made it/);
  // The same payload again (a lost "done") changes nothing.
  s.setItem(SAVE_KEY, shelf(['Mabel', 'Played here since']));
  assert.equal(applyIncoming(s, keys, { sha: 'a'.repeat(64) }).reason, 'already');
  assert.match(s.getItem(SAVE_KEY), /Played here since/);
});

test('a different account at the destination blocks migration and keeps both recovery slots', () => {
  const startedHere = shelf(['Newbie'], 900);
  const s = new Storage({ [SAVE_KEY]: startedHere, [CLOUD_KEY]: JSON.stringify({ syncUser: 'u1', baseRev: 3 }), [SAFETY_KEY]: 'cloud copy', [SPARE_KEY]: 'local spare', 'shelflife.tab': 'shelf' });
  const before = [...s.map];
  const r = applyIncoming(s, { [SAVE_KEY]: shelf(['Mabel', 'Grubbs']), 'shelflife.tab': 'court', [CLOUD_KEY]: '{"syncUser":"other"}' }, { sha: 'b'.repeat(64), now: 42 });
  assert.deepEqual(r, { ok: false, took: false, spare: false, reason: 'account' });
  assert.deepEqual([...s.map], before);
});

test('an earlier migration spare never gets replaced and guest saves stay out of cloud undo', () => {
  const startedHere = shelf(['Newbie'], 900);
  const s = new Storage({ [SAVE_KEY]: startedHere, [SAFETY_KEY]: 'untouched' });
  const old = shelf(['Mabel', 'Grubbs'], 500);
  assert.equal(applyIncoming(s, { [SAVE_KEY]: old }).took, true);
  assert.equal(s.getItem(SAVE_KEY), old);
  assert.equal(s.getItem(SPARE_KEY), startedHere);
  assert.equal(s.getItem(SAFETY_KEY), 'untouched');
  assert.equal(s.getItem(CLOUD_KEY), null);
  assert.match(arrivalLine(JSON.parse(s.getItem(NOTE_KEY))), /Migration backup/);
  assert.equal(applyIncoming(s, { [SAVE_KEY]: shelf(['A', 'B', 'C']) }, {from:'https://different/'}).reason, 'spare-in-use');
  assert.equal(s.getItem(SAVE_KEY), old);
  assert.equal(s.getItem(SPARE_KEY), startedHere);
});

test('a move that cannot fit changes nothing that matters, so the old address tries again later', () => {
  const here = shelf(['Newbie']);
  const s = new Storage({ [SAVE_KEY]: here }, here.length + 40);
  const r = applyIncoming(s, { [SAVE_KEY]: shelf(['Mabel', 'Grubbs', 'Pip']) }, { sha: 'c'.repeat(64) });
  assert.equal(r.ok, false);
  assert.equal(s.getItem(SAVE_KEY), here);
  assert.equal(s.getItem(APPLIED_KEY), null);
});

const fakeWin = (href, { online = true, entries = {}, native = false } = {}) => {
  const listeners = {};
  const win = {
    location: Object.assign(new URL(href), { replace(url) { win.went = String(url); } }),
    localStorage: new Storage(entries), sessionStorage: new Storage(),
    navigator: { onLine: online }, went: null,
    addEventListener: (t, fn) => { listeners[t] = fn; }, fire: t => listeners[t]?.(),
    Capacitor: native ? { isNativePlatform: () => true } : undefined
  };
  return win;
};

test('the gate: the old address hands over, then redirects, keeping invite links; never in the app or offline', () => {
  const to = 'https://shelf-life.vercel.app/';
  assert.equal(role({ to, from: [], origin: 'https://srmcno.github.io' }), 'old');
  assert.equal(role({ to, from: [], origin: 'https://shelf-life.vercel.app' }), 'none');
  assert.equal(role({ to: '', from: ['https://srmcno.github.io/ShelfLife/'], origin: 'https://shelf-life.vercel.app' }), 'new');
  assert.equal(role({ to: '', from: [], origin: 'https://x' }), 'none');

  const first = fakeWin('https://srmcno.github.io/ShelfLife/?invite=ABC#court', { entries: { [SAVE_KEY]: shelf(['Mabel']) } });
  assert.equal(gate(first, { to }), true);
  assert.equal(first.went, 'https://srmcno.github.io/ShelfLife/move.html');
  assert.equal(first.sessionStorage.getItem('shelflife-move.return'), '?invite=ABC#court');

  const moved = fakeWin('https://srmcno.github.io/ShelfLife/?invite=ABC', { entries: { [DONE_KEY]: JSON.stringify({ to, sha: 'x' }) } });
  assert.equal(gate(moved, { to }), true);
  assert.equal(moved.went, 'https://shelf-life.vercel.app/?invite=ABC');

  const offline = fakeWin('https://srmcno.github.io/ShelfLife/', { online: false, entries: { [DONE_KEY]: JSON.stringify({ to, sha: 'x' }) } });
  assert.equal(gate(offline, { to }), false, 'offline, the old address still plays');
  offline.fire('shelflife:storage');
  assert.equal(JSON.parse(offline.localStorage.getItem(DONE_KEY)).stale, true, 'and hands the newer shelf over next time');

  assert.equal(gate(fakeWin('https://srmcno.github.io/ShelfLife/', { native: true }), { to }), false);
  assert.equal(gate(fakeWin('https://shelf-life.vercel.app/'), { to }), false, 'the new address never redirects to itself');
  const stay = fakeWin('https://srmcno.github.io/ShelfLife/?stay=1');
  assert.equal(gate(stay, { to }), false);
  assert.equal(gate(stay, { to }), false, 'a failed move lets this tab play where it is');
});

test('production aliases begin the storage handover and keep invite links', () => {
  for (const host of ['shelf-life-five-ebon.vercel.app', 'shelf-life-srmcnos-projects.vercel.app', 'shelf-life-git-main-srmcnos-projects.vercel.app']) {
    const win = fakeWin('https://' + host + '/?invite=ABC', { entries: { [SAVE_KEY]: shelf(['Mabel']) } });
    assert.equal(gate(win), true);
    assert.equal(win.went, 'https://' + host + '/move.html');
    assert.equal(win.sessionStorage.getItem('shelflife-move.return'), '?invite=ABC');
    assert.equal(gate(fakeWin('https://' + host + '/', { online: false })), false);
    assert.equal(gate(fakeWin('https://' + host + '/', { native: true })), false);
  }
  assert.equal(gate(fakeWin('https://shelflife-game.vercel.app/')), true);
  assert.equal(gate(fakeWin('https://shelflife-game.vercel.app/?code=private')), false);
  assert.equal(gate(fakeWin('https://shelflife-game.netlify.app/'), {to:'https://shelflife-game.vercel.app/'}), false);
});

test('a shelf that won at the new address survives a later move from the old one', () => {
  const winner = shelf(['A', 'B', 'C', 'D'], 900);
  const s = new Storage({ [SAVE_KEY]: winner });
  const first = applyIncoming(s, { [SAVE_KEY]: shelf(['Mabel'], 100) }, { sha: 'd'.repeat(64) });
  assert.equal(first.reason, 'kept-here');
  assert.equal(JSON.parse(s.getItem(APPLIED_KEY)).took, false);
  // The old address was played offline and hands its newer shelf over again.
  const again = applyIncoming(s, { [SAVE_KEY]: shelf(['Mabel', 'Pip'], 950) }, { sha: 'e'.repeat(64) });
  assert.notEqual(again.reason, 'update', 'never the quiet update path for a shelf that won here');
  assert.ok(s.getItem(SAVE_KEY) === winner || s.getItem(SPARE_KEY) === winner, 'the winner is still playing or kept as the spare');
  assert.equal(s.getItem(SAVE_KEY), winner, 'four residents still beat two');
});

test('a move that does not fit leaves no sign-in or extras behind', () => {
  const here = shelf(['Newbie']);
  const s = new Storage({ [SAVE_KEY]: here }, here.length + 40);
  const r = applyIncoming(s, { [SAVE_KEY]: shelf(['Mabel', 'Grubbs', 'Pip']), [CLOUD_KEY]: '{"syncUser":"src"}', 'shelflife.v4.recovery': 'r' }, { sha: 'f'.repeat(64) });
  assert.equal(r.ok, false);
  assert.equal(s.getItem(CLOUD_KEY), null);
  assert.equal(s.getItem('shelflife.v4.recovery'), null);
});

test('legacy payloads cannot import credentials, safety data, or unrelated storage entries', () => {
  const entries = { [SAVE_KEY]: shelf(['Mabel']), [CLOUD_KEY]: '{"syncUser":"src","session":{}}',
    [SAFETY_KEY]: 'private', 'shelflife.oauth.pkce': 'private', other: 'value' };
  const s = new Storage();
  assert.deepEqual(collectKeys(new Storage(entries)), { [SAVE_KEY]: entries[SAVE_KEY] });
  assert.equal(applyIncoming(s, entries).took, true);
  for (const key of Object.keys(entries).filter(k => k !== SAVE_KEY)) assert.equal(s.getItem(key), null);
  assert.equal(collectKeys(new Storage({ 'shelflife.v3': 'legacy' }))[SAVE_KEY], 'legacy');
});

test('a move to another path on the same site just redirects', () => {
  const to = 'https://example.com/new/';
  const old = fakeWin('https://example.com/old/?invite=Z');
  assert.equal(gate(old, { to }), true);
  assert.equal(old.went, 'https://example.com/new/?invite=Z');
  assert.equal(gate(fakeWin('https://example.com/new/'), { to }), false);
  // A move to the root of the same site redirects too.
  const toRoot = fakeWin('https://example.com/old/index.html');
  assert.equal(gate(toRoot, { to: 'https://example.com/' }), true);
  assert.equal(toRoot.went, 'https://example.com/');
  assert.equal(gate(fakeWin('https://example.com/'), { to: 'https://example.com/' }), false);
});

test('anonymous Friends players stay at their original address until email is linked', () => {
  const win = fakeWin('https://shelflife-game.vercel.app/', { entries: {
    [CLOUD_KEY]: JSON.stringify({session:{user:{id:'a',email:'',is_anonymous:true}}})
  } });
  assert.equal(gate(win), false);
  assert.equal(win.went, null);
  win.localStorage.setItem(CLOUD_KEY, JSON.stringify({session:{user:{id:'a',email:'player@example.com'}}}));
  assert.equal(gate(win), true);
  assert.equal(win.went, 'https://shelflife-game.vercel.app/move.html');
});

test('GitHub Pages and Vercel preview hosts forward directly to Netlify while local hosts stay untouched', async () => {
  const { runMovePage } = await import('../src/move.js');
  const pagesStale = fakeWin('https://srmcno.github.io/ShelfLife/?invite=XYZ', {
    entries: { [DONE_KEY]: JSON.stringify({ to: 'https://shelflife-game.netlify.app/', sha: 'x' }) }
  });
  assert.equal(gate(pagesStale, { to: 'https://shelflife-game.vercel.app/' }), true);
  assert.equal(pagesStale.went, 'https://shelflife-game.netlify.app/?invite=XYZ');

  const pagesDefault = fakeWin('https://srmcno.github.io/ShelfLife/');
  assert.equal(gate(pagesDefault), true);
  assert.equal(pagesDefault.went, 'https://srmcno.github.io/ShelfLife/move.html');

  const preview = fakeWin('https://shelf-life-abc123-srmcnos-projects.vercel.app/?invite=PRV', { entries: { [SAVE_KEY]: shelf(['Mabel']) } });
  assert.equal(gate(preview), true);
  assert.equal(preview.went, 'https://shelf-life-abc123-srmcnos-projects.vercel.app/move.html');
  const previewDone = fakeWin('https://shelf-life-abc123-srmcnos-projects.vercel.app/?invite=PRV', {
    entries: { [DONE_KEY]: JSON.stringify({ to: 'https://shelflife-game.netlify.app/', sha: 'x' }) }
  });
  assert.equal(gate(previewDone), true);
  assert.equal(previewDone.went, 'https://shelflife-game.netlify.app/?invite=PRV');

  assert.equal(gate(fakeWin('http://localhost:4173/'), { to: '' }), false);
  assert.equal(gate(fakeWin('http://127.0.0.1:4302/'), { to: '' }), false);

  const payload = await encodePayload({ v: 1, keys: { [SAVE_KEY]: shelf(['Mabel']) } });
  const sha = await sha256Hex(payload);
  const hash = '#m=1&sha=' + sha + '&i=0&n=1&d=' + encodeURIComponent(payload);
  const fromPreview = Object.assign(fakeWin('https://shelflife-game.netlify.app/move.html' + hash), {
    document: { referrer: 'https://shelf-life-abc123-srmcnos-projects.vercel.app/move.html' }
  });
  await runMovePage(fromPreview, { to: '', from: ['https://shelflife-game.vercel.app/'] });
  assert.equal(fromPreview.went, 'https://shelf-life-abc123-srmcnos-projects.vercel.app/move.html#done=1&sha=' + sha);

  const fromEvil = Object.assign(fakeWin('https://shelflife-game.netlify.app/move.html' + hash), {
    document: { referrer: 'https://evil.vercel.app/move.html' }
  });
  await runMovePage(fromEvil, { to: '', from: ['https://shelflife-game.vercel.app/'] });
  assert.equal(fromEvil.went, './');

  const fromPrefixEvil = Object.assign(fakeWin('https://shelflife-game.netlify.app/move.html' + hash), {
    document: { referrer: 'https://shelf-life-evil.vercel.app/move.html' }
  });
  await runMovePage(fromPrefixEvil, { to: '', from: ['https://shelflife-game.vercel.app/'] });
  assert.equal(fromPrefixEvil.went, './');

  assert.equal(gate(fakeWin('https://shelf-life-evil.vercel.app/'), { to: '' }), false);
  assert.equal(gate(fakeWin('https://unrelated-staging.vercel.app/'), { to: '' }), false);
});
