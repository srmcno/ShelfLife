import { test } from 'node:test';
import assert from 'node:assert/strict';
import { friendRow, requestRow, residentCard, friendName, traitNames, collectVerdicts, pairChemistry, MOOD_LINES, REPORT_REASONS } from '../src/ui/friends.js';
import { blankState, normalizeState, localDayKey } from '../src/state.js';
import { SUMMONS_DAILY_CAP } from '../src/engine/court.js';
import { readResident, readFriends } from '../src/cloud/social.js';

const ID = '00000000-0000-4000-8000-000000000001';
const dashes = text => text.includes(String.fromCharCode(0x2013)) || text.includes(String.fromCharCode(0x2014));

test('friend rows, requests and resident cards print server text as text', () => {
  const [friend] = readFriends([{ user_id: ID, display_name: '<img src=x onerror=y>', friend_code: 'ABCDEFGH', status: 'accepted', direction: 'incoming' }]);
  for (const html of [friendRow(friend), friendRow(friend, { menu: true, confirm: 'report' }), friendRow(friend, { confirm: 'block' }), friendRow(friend, { confirm: 'remove' }),
    requestRow({ ...friend, status: 'pending' }, { confirm: 'report' })]) {
    assert.doesNotMatch(html, /<img/);
    assert.match(html, /&lt;img src=x onerror=y&gt;/);
    assert.ok(!dashes(html));
  }
  const resident = readResident({ id: 'r1', name: '"><script>x</script>', traits: ['damp'], mood: 'annoyed' });
  const card = residentCard(resident);
  assert.doesNotMatch(card, /<script/);
  assert.match(card, /Annoyed at someone\./);
  assert.match(card, /Perpetually Damp/);
});

test('a request we sent shows the code, never a name', () => {
  const html = requestRow({ userId: ID, name: 'Secret', code: 'ABCDEFGH', status: 'pending', direction: 'outgoing' });
  assert.match(html, /Code ABCD EFGH/);
  assert.doesNotMatch(html, /Secret/);
  assert.equal(friendName({ name: '', code: 'ABCDEFGH' }), 'Code ABCD EFGH');
  assert.equal(traitNames(['damp', 'nope']), 'Perpetually Damp');
});

test('the copy is short and free of em dashes', () => {
  for (const line of [...Object.values(MOOD_LINES), ...REPORT_REASONS]) {
    assert.ok(line.length <= 40, line);
    assert.ok(!dashes(line), line);
  }
});

test('friend rows show mail state and chevron, and resident cards show mood dots and live reactions', () => {
  const [friend] = readFriends([{ user_id: ID, display_name: 'Bea', friend_code: 'ABCDEFGH', status: 'accepted', direction: 'incoming' }]);
  const row = friendRow(friend, { level: { name: 'Confidants' }, count: 2, mail: true });
  assert.match(row, /Confidants · 2 residents/);
  assert.match(row, /fr-friend-mail/);
  assert.match(row, /fr-chevron/);
  assert.ok(!dashes(row));

  const resident = readResident({ id: 'r1', name: 'Gladys', traits: ['damp'], mood: 'furious' });
  const card = residentCard(resident, { reaction: { resId: 'r1', kind: 'poke', line: 'Rattled the plank in protest.' } });
  assert.match(card, /data-mood="furious"/);
  assert.match(card, /fr-react-pop/);
  assert.match(card, /Rattled the plank in protest\./);
  assert.ok(!dashes(card));
});

test('pairChemistry spots natural feuds, shared traits and uneasy watchfulness without straight quotes or dashes', () => {
  const damp = { id: 'a1', name: 'Agnes', traits: ['damp'] };
  const clean = { id: 'b1', name: 'Gladys', traits: ['clean'] };
  const alsoDamp = { id: 'b2', name: 'Snag', traits: ['damp', 'nocturnal'] };
  const other = { id: 'b3', name: 'Barnaby', traits: ['ancient'] };

  const feud = pairChemistry(damp, clean);
  assert.equal(feud.kind, 'feud');
  assert.equal(feud.badge, 'Natural feud');
  assert.ok(feud.line.includes('Agnes') && feud.line.includes('Gladys'));
  assert.ok(!feud.line.includes("'"));
  assert.ok(!dashes(feud.line));

  const kin = pairChemistry(damp, alsoDamp);
  assert.equal(kin.kind, 'kin');
  assert.equal(kin.badge, 'Thick as thieves');
  assert.ok(!kin.line.includes("'"));
  assert.ok(!dashes(kin.line));

  const watch = pairChemistry(damp, other);
  assert.equal(watch.kind, 'watch');
  assert.equal(watch.badge, 'Watching each other');
  assert.ok(!watch.line.includes("'"));
  assert.ok(!dashes(watch.line));
});

test('verdicts over the daily cap are saved as owed before the server is told they were seen', async () => {
  const state = blankState();
  state.pets = [{ id: 'p1', name: 'Pip' }];
  const now = new Date(2026, 8, 12, 12).getTime();
  state.courtroom.summonsDay = localDayKey(now);
  state.courtroom.summonsVerdicts = SUMMONS_DAILY_CAP;   // today's verdicts are already paid
  const order = [];
  const social = { seen: id => { order.push('seen:' + id); return Promise.resolve(); } };
  const out = collectVerdicts(state, social, [{ id: 'v-late' }], now, () => order.push('saved'));
  assert.equal(out[0].souls, 0, 'nothing to pay today');
  assert.ok(state.courtroom.summonsOwed.some(x => x.id === 'v-late'), 'but it is written down as owed');
  assert.deepEqual(order, ['saved', 'seen:v-late'], 'and saved before the server forgets it');
  assert.deepEqual(collectVerdicts(state, social, [], now, () => order.push('again')), []);
  assert.ok(!order.includes('again'), 'an empty batch saves nothing');
});

test('repeated inbox batches retain every acknowledged unpaid verdict through reload', () => {
  let state = blankState(), persisted;
  const now = new Date(2026, 8, 12, 12).getTime(), acknowledged = [];
  state.courtroom.summonsDay = localDayKey(now);
  state.courtroom.summonsVerdicts = SUMMONS_DAILY_CAP;
  const social = { seen: id => {
    assert.ok(persisted.courtroom.summonsOwed.some(item => item.id === id), 'owed before acknowledgement');
    acknowledged.push(id);
    return Promise.resolve();
  } };
  const persist = () => { persisted = JSON.parse(JSON.stringify(state)); };
  for (let batch = 0; batch < 3; batch++) {
    const results = Array.from({ length: 10 }, (_, i) => ({ id: ID.slice(0, -12) + String(batch * 10 + i + 1).padStart(12, '0') }));
    collectVerdicts(state, social, results, now, persist);
    collectVerdicts(state, social, results, now, persist); // a retried fetch adds no duplicate debt
    state = normalizeState(persisted);
    assert.deepEqual(state.courtroom.summonsOwed.map(item => item.id), [...new Set(acknowledged)]);
  }
  assert.equal(state.courtroom.summonsOwed.length, 30);
});
