import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeSupabase } from './support/fake-supabase.mjs';
import { createCloud } from '../src/cloud/client.js';
import { createSocial } from '../src/cloud/social.js';
import { createRealtime, readBroadcastEvent, readPresenceMap } from '../src/cloud/realtime.js';
import { createSharedLive, applyVigilReward, applyLobbyReward } from '../src/cloud/shared-shelf.js';
import { blankState } from '../src/state.js';

const mem = () => {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
};
const U1 = '00000000-0000-4000-8000-000000000001';
const U2 = '00000000-0000-4000-8000-000000000002';

test('readBroadcastEvent rejects free text, HTML, unknown enums, and non-members', () => {
  const allowed = new Set([U1]);
  assert.equal(readBroadcastEvent({ type: 'wisp', from: U2, x: 0.5, y: 0.5 }, allowed), null);
  assert.equal(readBroadcastEvent({ type: 'chat', from: U1, text: '<script>alert(1)</script>' }, allowed), null);
  assert.equal(readBroadcastEvent({ type: 'care', from: U1, slot: 0, kind: 'poison' }, allowed), null);
  assert.equal(readBroadcastEvent({ type: 'emote', from: U1, emote: 'unknown', tiles: ['<img src=x>'] }, allowed), null);
  const wisp = readBroadcastEvent({ type: 'wisp', from: U1, x: 1.8, y: -0.4, slot: 3 }, allowed);
  assert.deepEqual(wisp, { type: 'wisp', from: U1, x: 1, y: 0, slot: 3 });
  const mag = readBroadcastEvent({ type: 'emote', from: U1, emote: '', tiles: ['the', 'kettle', 'badtile', 'drips', 'stop'] }, allowed);
  assert.equal(mag.line, 'the kettle drips.');
  const pres = readPresenceMap({ [U1]: { metas: [{ user_id: U1, name: 'Ada\u0007', colorIdx: 9 }] } });
  assert.equal(pres[0].name, 'Ada');
  assert.equal(pres[0].colorIdx, 0);
});

test('realtime joins Phoenix channel, delivers broadcast/presence, and falls back to 10s polling on .test host', async () => {
  const fake = createFakeSupabase();
  const c1 = createCloud({ config: fake.config, fetch: fake.fetch, storage: mem() });
  const c2 = createCloud({ config: fake.config, fetch: fake.fetch, storage: mem() });
  await c1.signInAnonymously();
  await c2.signInAnonymously();
  const rt1 = createRealtime({ cloud: c1, getConfig: () => fake.config, WebSocketImpl: fake.createWebSocketClass() });
  const rt2 = createRealtime({ cloud: c2, getConfig: () => fake.config, WebSocketImpl: fake.createWebSocketClass() });

  const got = [];
  const ch1 = rt1.joinChannel('shelf:test-1', { me: { name: 'Ada', colorIdx: 0 }, onBroadcast: e => got.push(e) });
  const ch2 = rt2.joinChannel('shelf:test-1', { me: { name: 'Bea', colorIdx: 1 } });
  await new Promise(r => setTimeout(r, 30));
  assert.equal(rt1.mode(), 'live');
  ch2.broadcast({ type: 'care', slot: 0, petId: 'p0', kind: 'fuss' });
  await new Promise(r => setTimeout(r, 30));
  assert.equal(got.length, 1);
  assert.equal(got[0].kind, 'fuss');
  ch1.leave(); ch2.leave(); rt1.destroy(); rt2.destroy();

  // Without injected WebSocket on a .test host, it must enter poll mode cleanly without touching global WebSocket.
  let pollScheduled = false;
  const rtPoll = createRealtime({
    cloud: c1, getConfig: () => fake.config,
    schedule: () => { pollScheduled = true; return 1; }, cancel: () => {}
  });
  rtPoll.joinChannel('shelf:poll-1', { onFallbackPoll: () => {} });
  assert.equal(rtPoll.mode(), 'poll');
  assert.equal(pollScheduled, true);
  rtPoll.destroy();
});

test('vigil and lobby reward helpers are idempotent and mint an album photo', () => {
  const s = blankState();
  s.pets.push({ id: 'p0', name: 'Mabel', art: { body: '', stamps: [] } });
  const vigilId = '00000000-0000-4000-8000-000000000099';
  const startSouls = s.mayhem?.souls || 0;
  assert.equal(applyVigilReward(s, vigilId, 8), true);
  assert.equal(applyVigilReward(s, vigilId, 8), false);
  assert.equal(s.mayhem.souls, startSouls + 8);
  assert.equal(s.album.length, 1);
  const lobbyId = '00000000-0000-4000-8000-000000000088';
  assert.equal(applyLobbyReward(s, lobbyId, 10, 0).applied, true);
  assert.equal(applyLobbyReward(s, lobbyId, 10, 0).applied, false);
  assert.equal(s.mayhem.souls, startSouls + 18);
  assert.equal(s.mayhem.curios['music-box'], 1);
});

test('sharedLive stays inert before social.active()', async () => {
  const fake = createFakeSupabase();
  const c = createCloud({ config: fake.config, fetch: fake.fetch, storage: mem() });
  const soc = createSocial({ cloud: c, getState: () => ({ pets: [] }) });
  const sl = createSharedLive({ cloud: c, social: soc });
  assert.equal(sl.ready(), false);
  await assert.rejects(() => sl.loadOverview(), /Open Friends/);
});

test('sharedLive marks server pending on 404/PGRST202 and stops repeat background pings', async () => {
  let calls = 0;
  const mockCloud = {
    configured: true,
    rpc: async () => { calls++; throw Object.assign(new Error('not found'), { code: 'PGRST202', status: 404 }); }
  };
  const mockSocial = { active: () => true };
  const sl = createSharedLive({ cloud: mockCloud, social: mockSocial });
  const first = await sl.ping();
  assert.deepEqual(first, { dnd: false, doorbell: null, windows: [] });
  assert.equal(sl.serverReady(), false);
  assert.equal(calls, 1);
  const second = await sl.ping();
  assert.deepEqual(second, { dnd: false, doorbell: null, windows: [] });
  assert.equal(calls, 1, 'must not repeat 404 ping after schema_pending');
  await assert.rejects(() => sl.createShelf(), /migration 0020/);
});
