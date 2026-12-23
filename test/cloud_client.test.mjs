import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCloud, CloudError, CLOUD_KEY } from '../src/cloud/client.js';
import { CLOUD_CONFIG, cloudConfig, cloudConfigured } from '../src/cloud/config.js';
import { createSync } from '../src/cloud/sync.js';
import { createFakeSupabase, FAKE_CODE } from './support/fake-supabase.mjs';

function memory() {
  const items = new Map();
  return { items, getItem: k => items.has(k) ? items.get(k) : null, setItem: (k, v) => { items.set(k, String(v)); }, removeItem: k => { items.delete(k); } };
}
function setup(options = {}) {
  let clock = Date.UTC(2026, 8, 29, 12);
  const fake = createFakeSupabase({ now: () => clock });
  const storage = memory();
  const cloud = createCloud({ config: fake.config, fetch: fake.fetch, storage, now: () => clock, ...options });
  return { fake, storage, cloud, tick: ms => { clock += ms; } };
}
function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

test('a deferred 401 cannot retry a write with a replacement account token', async () => {
  const now = () => Date.UTC(2026, 8, 29, 12), fake = createFakeSupabase({ now });
  const entered = deferred(), response = deferred(); let held = false;
  const cloud = createCloud({ config: fake.config, storage: memory(), now, fetch: (url, options) => {
    if (url.endsWith('/submit_score') && !held) { held = true; entered.resolve(); return response.promise; }
    return fake.fetch(url, options);
  } });
  const original = (await cloud.signInAnonymously()).user.id;
  const pending = cloud.rpc('submit_score', { p_game: 'stack', p_day: '2026-09-29', p_score: 5, p_mod: 'slim' });
  const outcome = pending.then(value => ({ value }), error => ({ error }));
  await entered.promise; await cloud.signOut();
  const replacement = (await cloud.signInAnonymously()).user.id;
  assert.notEqual(replacement, original);
  response.resolve(new Response(JSON.stringify({ message: 'expired' }), { status: 401 }));
  const result = await outcome;
  assert.equal(result.error?.code, 'session_changed');
  assert.equal(cloud.userId(), replacement);
  assert.equal(fake.social.scores.size, 0, 'the old write was never retried under the replacement account');
});

for (const status of [200, 401]) {
  test(`a deferred ${status} refresh cannot replace or sign out a newer account`, async () => {
    let time = Date.UTC(2026, 8, 29, 12); const now = () => time, fake = createFakeSupabase({ now });
    const entered = deferred(), release = deferred();
    const cloud = createCloud({ config: fake.config, storage: memory(), now, fetch: async (url, options) => {
      if (url.includes('/auth/v1/token')) {
        const response = status === 200 ? await fake.fetch(url, options) : new Response(JSON.stringify({ message: 'expired' }), { status });
        entered.resolve(); await release.promise; return response;
      }
      return fake.fetch(url, options);
    } });
    await cloud.signInAnonymously(); time += 3570 * 1000;
    const outcome = cloud.rpc('pull_save').then(value => ({ value }), error => ({ error }));
    await entered.promise; await cloud.signOut();
    const replacement = await cloud.signInAnonymously();
    release.resolve(); const result = await outcome;
    assert.equal(result.error?.code, 'session_changed');
    assert.deepEqual(cloud.session(), replacement);
    assert.equal(fake.calls('/rest/v1/rpc/pull_save').length, 0, 'no authenticated request leaves after the identity changes');
  });
}

test('an old successful authenticated response is not returned after the account changes', async () => {
  const now = () => Date.UTC(2026, 8, 29, 12), fake = createFakeSupabase({ now });
  const entered = deferred(), release = deferred();
  const cloud = createCloud({ config: fake.config, storage: memory(), now, fetch: async (url, options) => {
    const response = await fake.fetch(url, options);
    if (url.endsWith('/pull_save')) { entered.resolve(); await release.promise; }
    return response;
  } });
  await cloud.signInAnonymously();
  const outcome = cloud.rpc('pull_save').then(value => ({ value }), error => ({ error }));
  await entered.promise; await cloud.signOut();
  const replacement = await cloud.signInAnonymously();
  release.resolve();
  assert.equal((await outcome).error?.code, 'session_changed');
  assert.deepEqual(cloud.session(), replacement);
});

test('local sign-out is immediate and a delayed logout cannot forget a new sign-in', async () => {
  const now = () => Date.UTC(2026, 8, 29, 12), fake = createFakeSupabase({ now });
  const entered = deferred(), release = deferred();
  const cloud = createCloud({ config: fake.config, storage: memory(), now, fetch: async (url, options) => {
    if (url.includes('/auth/v1/logout')) { entered.resolve(); await release.promise; }
    return fake.fetch(url, options);
  } });
  const original = await cloud.signInAnonymously();
  const logout = cloud.signOut(); await entered.promise;
  const locallySignedOut = !cloud.signedIn();
  const replacement = await cloud.signInAnonymously();
  release.resolve(); await logout;
  assert.equal(locallySignedOut, true);
  assert.notEqual(replacement.user.id, original.user.id);
  assert.deepEqual(cloud.session(), replacement);
});

test('sign-out cancels an anonymous sign-in that has not returned yet', async () => {
  const now = () => Date.UTC(2026, 8, 29, 12), fake = createFakeSupabase({ now });
  const entered = deferred(), release = deferred();
  const cloud = createCloud({ config: fake.config, storage: memory(), now, fetch: async (url, options) => {
    const response = await fake.fetch(url, options);
    if (url.endsWith('/signup')) { entered.resolve(); await release.promise; }
    return response;
  } });
  const outcome = cloud.signInAnonymously().then(value => ({ value }), error => ({ error }));
  await entered.promise; await cloud.signOut(); release.resolve();
  assert.equal((await outcome).error?.code, 'session_changed');
  assert.equal(cloud.signedIn(), false);
});

test('sign-out in another tab cancels a pending signup even when neither tab has a session yet', async () => {
  const now = () => Date.UTC(2026, 8, 29, 12), fake = createFakeSupabase({ now }), storage = memory();
  const entered = deferred(), release = deferred();
  const cloud = createCloud({ config: fake.config, storage, now, fetch: async (url, options) => {
    const response = await fake.fetch(url, options);
    if (url.endsWith('/signup')) { entered.resolve(); await release.promise; }
    return response;
  } });
  const outcome = cloud.signInAnonymously().then(value => ({ value }), error => ({ error }));
  await entered.promise;
  const otherTab = createCloud({ config: fake.config, storage, fetch: fake.fetch, now });
  await otherTab.signOut(); release.resolve();
  assert.equal((await outcome).error?.code, 'session_changed');
  assert.equal(cloud.signedIn(), false);
  assert.equal(otherTab.signedIn(), false);
});

for (const grant of ['signup', 'verify']) {
  test(`a delayed ${grant} cannot replace an account chosen in another tab`, async () => {
    const now = () => Date.UTC(2026, 8, 29, 12), fake = createFakeSupabase({ now }), storage = memory();
    const entered = deferred(), release = deferred();
    const cloud = createCloud({ config: fake.config, storage, now, fetch: async (url, options) => {
      const response = await fake.fetch(url, options);
      if (url.endsWith('/' + grant)) { entered.resolve(); await release.promise; }
      return response;
    } });
    if (grant === 'verify') {
      await cloud.signInAnonymously();
      await cloud.requestEmailCode('other@example.com', { mode: 'signin' });
    }
    const outcome = (grant === 'signup' ? cloud.signInAnonymously() : cloud.verifyEmailCode('other@example.com', FAKE_CODE)).then(value => ({ value }), error => ({ error }));
    await entered.promise;
    const otherTab = createCloud({ config: fake.config, storage, fetch: fake.fetch, now });
    await otherTab.signOut(); const replacement = await otherTab.signInAnonymously();
    release.resolve();
    assert.equal((await outcome).error?.code, 'session_changed');
    assert.deepEqual(cloud.session(), replacement);
  });
}

test('a successful delayed refresh preserves a newer same-account token from another tab', async () => {
  let time = Date.UTC(2026, 8, 29, 12); const now = () => time, fake = createFakeSupabase({ now });
  const entered = deferred(), release = deferred(); let rotated;
  const cloud = createCloud({ config: fake.config, storage: memory(), now, fetch: async (url, options) => {
    const response = await fake.fetch(url, options);
    if (url.includes('/auth/v1/token')) { rotated = await response.clone().json(); entered.resolve(); await release.promise; }
    return response;
  } });
  const owner = (await cloud.signInAnonymously()).user.id; time += 3570 * 1000;
  const pending = cloud.rpc('pull_save'); await entered.promise;
  const response = await fake.fetch(fake.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: fake.config.anonKey }, body: JSON.stringify({ refresh_token: rotated.refresh_token }) });
  const latest = await response.json(); cloud.setMeta({ session: latest });
  release.resolve(); assert.equal(await pending, null);
  assert.equal(cloud.userId(), owner);
  assert.equal(cloud.session().access_token, latest.access_token);
  assert.equal(fake.calls('/rest/v1/rpc/pull_save').at(-1).auth, 'Bearer ' + latest.access_token);
});

test('an unconfigured client never calls fetch and refuses every network method', async () => {
  let calls = 0;
  const storage = memory();
  const cloud = createCloud({ config: { url: '', anonKey: '' }, fetch: () => { calls++; throw new Error('network'); }, storage });
  assert.equal(cloud.configured, false);
  assert.equal(cloud.signedIn(), false);
  for (const attempt of [() => cloud.signInAnonymously(), () => cloud.requestEmailCode('a@b.co', { mode: 'signin' }), () => cloud.verifyEmailCode('a@b.co', '123456'),
    () => cloud.rpc('pull_save'), () => cloud.select('profiles'), () => cloud.deleteAccount()]) {
    await assert.rejects(attempt(), err => err instanceof CloudError);
  }
  await cloud.signOut();
  // The sync engine does not even listen when there is nothing to talk to.
  const events = new EventTarget();
  const sync = createSync({ cloud, getState: () => ({ pets: [] }), applyRemote: () => true, events, storage, timers: { setTimeout: () => { calls++; }, clearTimeout() {} } });
  sync.start();
  for (const type of ['shelflife:storage', 'visibilitychange', 'pagehide', 'online', 'pointerdown']) events.dispatchEvent(new Event(type));
  assert.equal(calls, 0);
  assert.equal(sync.status(), 'off');
  assert.equal(storage.items.size, 0, 'nothing is written to storage either');
});

test('the shipped config points at the Shelf Life project with a public key only, and tests can inject one', () => {
  assert.match(CLOUD_CONFIG.url, /^https:\/\/[a-z0-9]{20}\.supabase\.co$/);
  // Publishable keys, and the legacy JWT anon key, are safe to ship. Anything
  // else (sb_secret_..., a service_role JWT) must never reach a public repo.
  const key = CLOUD_CONFIG.anonKey;
  const jwtRole = /^eyJ/.test(key) ? JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role : '';
  assert.ok(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key) || jwtRole === 'anon', 'only a publishable or anon key may ship');
  assert.equal(cloudConfigured(), true);
  const previous = globalThis.SHELFLIFE_CLOUD_CONFIG;
  globalThis.SHELFLIFE_CLOUD_CONFIG = { url: 'https://x.supabase.co', anonKey: 'k' };
  try {
    assert.equal(cloudConfig().url, 'https://x.supabase.co');
    assert.equal(cloudConfigured(), true);
    globalThis.SHELFLIFE_CLOUD_CONFIG = { url: '', anonKey: '' };
    assert.equal(cloudConfigured(), false);
  } finally {
    if (previous === undefined) delete globalThis.SHELFLIFE_CLOUD_CONFIG; else globalThis.SHELFLIFE_CLOUD_CONFIG = previous;
  }
  assert.equal(cloudConfigured({ url: 'not a url', anonKey: 'k' }), false);
});

test('the app singleton stays inert without config: no fetch, no storage, no listeners', async () => {
  const previous = globalThis.fetch;
  const previousConfig = globalThis.SHELFLIFE_CLOUD_CONFIG;
  let calls = 0;
  globalThis.fetch = () => { calls++; return Promise.reject(new Error('no')); };
  globalThis.SHELFLIFE_CLOUD_CONFIG = { url: '', anonKey: '' };
  try {
    const { cloud, sync, connectCloud } = await import('../src/cloud/index.js');
    assert.equal(cloud.configured, false);
    connectCloud({ applyRemote: () => true });
    await sync.check();
    await sync.push();
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = previous;
    if (previousConfig === undefined) delete globalThis.SHELFLIFE_CLOUD_CONFIG; else globalThis.SHELFLIFE_CLOUD_CONFIG = previousConfig;
  }
});

test('anonymous sign-in keeps its session in its own key and sends apikey and bearer', async () => {
  const { fake, storage, cloud } = setup();
  const session = await cloud.signInAnonymously();
  assert.equal(cloud.signedIn(), true);
  assert.equal(cloud.isAnonymous(), true);
  assert.equal(JSON.parse(storage.getItem(CLOUD_KEY)).session.user.id, session.user.id);
  assert.equal(storage.getItem('shelflife.v4'), null);
  assert.deepEqual(fake.requests[0], { method: 'POST', path: '/auth/v1/signup', search: '', auth: '', body: '{}' });
  assert.equal(await cloud.rpc('pull_save'), null);
  assert.equal(fake.requests.at(-1).auth, 'Bearer ' + session.access_token);
  // A second tap does not make a second account.
  await cloud.signInAnonymously();
  assert.equal(fake.users.size, 1);
});

test('a token close to expiry is refreshed before the request, once, even for parallel calls', async () => {
  const { fake, cloud, tick } = setup();
  const first = await cloud.signInAnonymously();
  tick((3600 - 30) * 1000);
  await Promise.all([cloud.rpc('pull_save'), cloud.rpc('pull_save'), cloud.select('saves')]);
  assert.equal(fake.calls('/auth/v1/token').length, 1);
  assert.notEqual(cloud.session().access_token, first.access_token);
  assert.ok(fake.requests.filter(r => r.path.startsWith('/rest/')).every(r => r.auth === 'Bearer ' + cloud.session().access_token));
});

test('a 401 refreshes and retries exactly once', async () => {
  const { fake, cloud } = setup();
  await cloud.signInAnonymously();
  fake.expireTokens();
  assert.equal(await cloud.rpc('pull_save'), null);
  assert.deepEqual(fake.requests.slice(-3).map(r => r.path), ['/rest/v1/rpc/pull_save', '/auth/v1/token', '/rest/v1/rpc/pull_save']);
  // A dead refresh token signs this device out instead of looping.
  fake.expireTokens();
  fake.revokeRefreshTokens();
  const before = fake.requests.length;
  await assert.rejects(cloud.rpc('pull_save'), err => err.code === 'session_expired' && err.status === 401);
  assert.equal(fake.requests.length - before, 2);
  assert.equal(cloud.signedIn(), false);
});

test('network failures are CloudErrors marked offline, including timeouts', async () => {
  const { fake, cloud } = setup({ timeoutMs: 40 });
  await cloud.signInAnonymously();
  fake.setOffline(true);
  await assert.rejects(cloud.rpc('pull_save'), err => err instanceof CloudError && err.offline === true && err.status === 0 && err.code === 'offline');
  fake.setOffline(false);
  fake.hangNext();
  await assert.rejects(cloud.rpc('pull_save'), err => err.offline === true && err.code === 'timeout');
  fake.failNext(1, 500);
  await assert.rejects(cloud.rpc('pull_save'), err => err.offline === false && err.status === 500 && err.code === 'fake_failure');
  assert.equal(cloud.signedIn(), true, 'server trouble never signs anyone out');
});

test('an anonymous account links an email with an email_change code and keeps its id', async () => {
  const { fake, cloud } = setup();
  const { user } = await cloud.signInAnonymously();
  const sent = await cloud.requestEmailCode('  Mabel@Example.com ');
  assert.deepEqual(sent, { email: 'mabel@example.com', mode: 'link' });
  assert.equal(fake.requests.at(-1).method, 'PUT');
  assert.equal(fake.requests.at(-1).path, '/auth/v1/user');
  await assert.rejects(cloud.verifyEmailCode('mabel@example.com', '999999'), err => err.status === 403 && err.code === 'otp_expired');
  const result = await cloud.verifyEmailCode('mabel@example.com', FAKE_CODE);
  assert.equal(JSON.parse(fake.requests.at(-1).body).type, 'email_change');
  assert.deepEqual(result, { userId: user.id, email: 'mabel@example.com', switched: false });
  assert.equal(cloud.isAnonymous(), false);
  assert.equal(cloud.email(), 'mabel@example.com');
  assert.equal(cloud.pendingEmail(), null);
});

test('a stale guest session requests a sign-in code when its email is already attached', async () => {
  const { fake, cloud } = setup();
  const { user } = await cloud.signInAnonymously();
  Object.assign(fake.users.get(user.id), { email: 'mabel@example.com', is_anonymous: false });
  assert.equal(cloud.isAnonymous(), true, 'this browser still has the old guest session');
  const sent = await cloud.requestEmailCode('mabel@example.com');
  assert.deepEqual(sent, { email: 'mabel@example.com', mode: 'signin' });
  assert.deepEqual(fake.sent.map(item => item.type), ['email']);
  assert.equal(JSON.parse(fake.calls('/auth/v1/otp')[0].body).create_user, false);
  const result = await cloud.verifyEmailCode(sent.email, FAKE_CODE);
  assert.equal(result.userId, user.id);
  assert.equal(result.switched, false);
  assert.equal(cloud.isAnonymous(), false);
  assert.equal(fake.users.size, 1);
});

test('automatic email confirmation refuses linking before changing the account or promising a code', async () => {
  const fake = createFakeSupabase({ emailAutoconfirm: true });
  const cloud = createCloud({ config: fake.config, fetch: fake.fetch, storage: memory() });
  const original = await cloud.signInAnonymously();
  await assert.rejects(cloud.requestEmailCode('mabel@example.com'), err => err.code === 'email_confirmation_disabled');
  assert.equal(fake.calls('/auth/v1/user').length, 0, 'no identity update');
  assert.equal(fake.sent.length, 0);
  assert.equal(cloud.pendingEmail(), null);
  assert.deepEqual(cloud.session(), original);
});

test('a failed configuration check preserves the anonymous account without requesting a code', async () => {
  const { fake, cloud } = setup();
  const original = await cloud.signInAnonymously();
  fake.setOffline();
  await assert.rejects(cloud.requestEmailCode('mabel@example.com'), err => err.offline);
  assert.equal(fake.calls('/auth/v1/user').length, 0);
  assert.equal(cloud.pendingEmail(), null);
  assert.deepEqual(cloud.session(), original);
});

test('linking an email that already has an account says so', async () => {
  const { fake, cloud } = setup();
  await cloud.requestEmailCode('taken@example.com', { mode: 'signin' });
  await cloud.verifyEmailCode('taken@example.com', FAKE_CODE);
  await cloud.signOut();
  await cloud.signInAnonymously();
  await assert.rejects(cloud.requestEmailCode('taken@example.com'), err => err.code === 'email_exists' && err.status === 422);
  assert.equal(fake.users.size, 2);
});

test('the deletion page asks for a code without ever creating an account', async () => {
  const { fake, cloud } = setup();
  await assert.rejects(cloud.requestEmailCode('nobody@example.com', { mode: 'signin', create: false }), err => err.status === 422);
  assert.deepEqual(JSON.parse(fake.requests.at(-1).body), { email: 'nobody@example.com', create_user: false });
  assert.equal(fake.users.size, 0);
  assert.equal(cloud.pendingEmail(), null);
});

test('signing in by code uses otp with create_user and reports a switched account', async () => {
  const { fake, cloud } = setup();
  const anon = await cloud.signInAnonymously();
  await cloud.requestEmailCode('pip@example.com', { mode: 'signin' });
  assert.deepEqual(JSON.parse(fake.requests.at(-1).body), { email: 'pip@example.com', create_user: true });
  assert.equal(fake.requests.at(-1).auth, '', 'otp is not tied to the old session');
  const changes = [];
  cloud.subscribe(change => changes.push(change));
  const result = await cloud.verifyEmailCode('pip@example.com', FAKE_CODE);
  assert.equal(JSON.parse(fake.requests.at(-1).body).type, 'email');
  assert.equal(result.switched, true);
  assert.notEqual(result.userId, anon.user.id);
  assert.deepEqual(changes, [{ type: 'session', userChanged: true }]);
  await assert.rejects(cloud.verifyEmailCode('pip@example.com', 'abc'), err => err.code === 'invalid_code');
  await assert.rejects(cloud.requestEmailCode('not an email'), err => err.code === 'invalid_email');
});

test('sign out posts logout and clears the session even when offline', async () => {
  const { fake, cloud } = setup();
  await cloud.signInAnonymously();
  await cloud.signOut();
  assert.equal(fake.requests.at(-1).path, '/auth/v1/logout');
  assert.equal(fake.requests.at(-1).search, '?scope=local');
  assert.equal(cloud.signedIn(), false);
  await cloud.signInAnonymously();
  fake.setOffline(true);
  await cloud.signOut();
  assert.equal(cloud.signedIn(), false);
});

test('select reads only the caller rows, and delete_my_account ends the account', async () => {
  const { fake, cloud } = setup();
  await cloud.signInAnonymously();
  const profile = await cloud.rpc('ensure_profile', { p_name: '  Judge Mortis the Very Long Named Skeleton  ' });
  assert.match(profile.friend_code, /^[A-HJKMNP-Z2-9]{8}$/);
  assert.equal(profile.display_name, 'Judge Mortis the Very Lo');
  const rows = await cloud.select('profiles', 'select=friend_code,display_name&user_id=eq.' + cloud.userId());
  assert.deepEqual(rows, [profile]);
  await assert.rejects(cloud.select('Robert\'); drop table'), err => err.code === 'bad_name');
  const id = cloud.userId();
  await cloud.deleteAccount();
  assert.equal(cloud.signedIn(), false);
  assert.equal(fake.users.has(id), false);
  assert.equal(fake.profiles.has(id), false);
});


test('Google PKCE rejects hostile callbacks and exchanges a code bound to this browser', async () => {
  const fake = createFakeSupabase(), storage = memory(), oauthStorage = memory();
  const location = { href: 'https://shelflife-game.netlify.app/?invite=ABCDEFGH', pathname: '/', search: '?invite=ABCDEFGH', hash: '', assign(value) { this.authorize = value; } };
  const history = { state: null, replaceState(_state, _title, url) { location.stripped = url; const next = new URL(url, location.href); location.search = next.search; location.hash = next.hash; } };
  const cloud = createCloud({ config: fake.config, fetch: fake.fetch, storage, location, history, oauthStorage });
  const other = createCloud({ config: fake.config, fetch: fake.fetch, storage: memory() });
  const session = await other.signInAnonymously();
  await cloud.signInWithProvider('google');
  const auth = new URL(location.authorize);
  assert.equal(auth.searchParams.get('provider'), 'google');
  assert.equal(auth.searchParams.get('redirect_to'), location.href);
  assert.equal(auth.searchParams.get('code_challenge_method'), 's256');
  const challenge = auth.searchParams.get('code_challenge');
  location.hash = '#access_token=' + session.access_token + '&refresh_token=' + session.refresh_token;
  await assert.rejects(cloud.completeProviderSignIn(), { code: 'provider_failed' });
  assert.equal(cloud.signedIn(), false);
  assert.equal(location.stripped, '/?invite=ABCDEFGH');
  const hostileCode = fake.issueProviderCode(session.user.id, 'attacker-challenge');
  location.search = '?invite=ABCDEFGH&code=' + hostileCode;
  await assert.rejects(cloud.completeProviderSignIn(), { code: 'bad_code_verifier' });
  assert.equal(cloud.signedIn(), false);
  await cloud.signInWithProvider('google');
  const correctChallenge = new URL(location.authorize).searchParams.get('code_challenge');
  assert.notEqual(correctChallenge, challenge);
  const code = fake.issueProviderCode(session.user.id, correctChallenge);
  location.search = '?invite=ABCDEFGH&code=' + code;
  await cloud.completeProviderSignIn();
  assert.equal(cloud.userId(), session.user.id);
  assert.equal(location.stripped, '/?invite=ABCDEFGH');
  location.search = '?code=' + code;
  await assert.rejects(cloud.completeProviderSignIn(), { code: 'session_changed' });
});

test('account-switch cleanup completes under the old identity and cannot overwrite a later sign-out', async () => {
  const fake = createFakeSupabase(), old = createCloud({ config: fake.config, fetch: fake.fetch, storage: memory() });
  const existing = createCloud({ config: fake.config, fetch: fake.fetch, storage: memory() });
  await existing.requestEmailCode('existing@example.com', { mode: 'signin' });
  await existing.verifyEmailCode('existing@example.com', FAKE_CODE);
  const guestId = (await old.signInAnonymously()).user.id;
  await old.requestEmailCode('existing@example.com', { mode: 'signin' });
  const entered = deferred(), release = deferred();
  old.setBeforeAccountSwitch(async (previous, next) => {
    assert.equal(previous, guestId); assert.equal(next, existing.userId()); assert.equal(old.userId(), guestId);
    entered.resolve(); await release.promise;
  });
  const pending = old.verifyEmailCode('existing@example.com', FAKE_CODE);
  const outcome = pending.then(() => null, error => error);
  await entered.promise;
  await old.signOut(); release.resolve();
  assert.equal((await outcome).code, 'session_changed');
  assert.equal(old.signedIn(), false);
});

test('Google PKCE account replacement runs cleanup under the previous account', async () => {
  const fake = createFakeSupabase(), oauthStorage = memory();
  const location = { href: 'https://shelflife-game.netlify.app/', pathname: '/', search: '', hash: '', assign(value) { this.authorize = value; } };
  const history = { state: null, replaceState(_state, _title, url) { const next = new URL(url, location.href); location.search = next.search; location.hash = next.hash; } };
  const cloud = createCloud({ config: fake.config, fetch: fake.fetch, storage: memory(), location, history, oauthStorage });
  const old = await cloud.signInAnonymously();
  const other = createCloud({ config: fake.config, fetch: fake.fetch, storage: memory() });
  const replacement = await other.signInAnonymously();
  let cleaned = false;
  cloud.setBeforeAccountSwitch(async (previous, next) => { assert.equal(previous, old.user.id); assert.equal(next, replacement.user.id); assert.equal(cloud.userId(), previous); cleaned = true; });
  await cloud.signInWithProvider('google');
  const code = fake.issueProviderCode(replacement.user.id, new URL(location.authorize).searchParams.get('code_challenge'));
  location.search = '?code=' + code;
  await cloud.completeProviderSignIn();
  assert.equal(cleaned, true);
  assert.equal(cloud.userId(), replacement.user.id);
});


test('blocked session storage leaves cloud boot usable and refuses Google sign-in safely', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new Error('storage blocked'); } });
  try {
    const fake = createFakeSupabase();
    const cloud = createCloud({ config: fake.config, fetch: fake.fetch, storage: memory() });
    assert.equal(cloud.signedIn(), false);
    await assert.rejects(cloud.signInWithProvider('google'), { code: 'provider_unavailable' });
    assert.equal(fake.requests.length, 0);
    await cloud.signInAnonymously();
    assert.equal(cloud.signedIn(), true);
    const offline = createCloud({ config: {}, fetch() { throw new Error('unexpected request'); }, storage: memory() });
    assert.equal(offline.signedIn(), false);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'sessionStorage', descriptor);
    else delete globalThis.sessionStorage;
  }
});

test('Apple native return accepts only the registered URI and consumes its local PKCE intent once', async t => {
  const fake = createFakeSupabase(), storage = memory(), oauthStorage = memory();
  const user = createCloud({ config: fake.config, fetch: fake.fetch, storage: memory() });
  await user.requestEmailCode('apple@example.com');
  await user.verifyEmailCode('apple@example.com', FAKE_CODE);
  let authorize;
  const original = globalThis.Capacitor;
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { Browser: { async open({ url }) { authorize = new URL(url); } } } };
  t.after(() => { globalThis.Capacitor = original; });
  const options = { config: fake.config, fetch: fake.fetch, storage, oauthStorage, location: new URL('capacitor://localhost/') };
  await createCloud(options).signInWithProvider('apple', { fromFriends: true });
  assert.equal(authorize.searchParams.get('provider'), 'apple');
  const redirect = authorize.searchParams.get('redirect_to');
  assert.equal(redirect, 'io.github.srmcno.shelflife://auth/callback');
  const code = fake.issueProviderCode(user.userId(), authorize.searchParams.get('code_challenge'));
  const fresh = createCloud(options);
  assert.equal(await fresh.completeProviderSignIn(new URL(redirect + '/wrong?code=' + code)), null);
  const callback = new URL(redirect + '?code=' + code);
  let fromFriends;
  await fresh.completeProviderSignIn(callback, details => { fromFriends = details.fromFriends; });
  assert.equal(fresh.userId(), user.userId());
  assert.equal(fromFriends, true);
  await assert.rejects(fresh.completeProviderSignIn(callback), { code: 'session_changed' });
});

test('a deletion response cannot sign out a replacement account', async () => {
  const now=()=>Date.UTC(2026,8,29,12), fake=createFakeSupabase({now}), storage=memory();
  const arrived=deferred(), resume=deferred();
  const a=createCloud({config:fake.config,storage,now,fetch:async (url,opts)=>{
    const response=await fake.fetch(url,opts);
    if(url.endsWith('/delete_my_account')){arrived.resolve();await resume.promise;}
    return response;
  }});
  const b=createCloud({config:fake.config,storage:memory(),now,fetch:fake.fetch});
  const first=(await a.signInAnonymously()).user.id;
  const second=await b.signInAnonymously();
  const request=a.deleteAccount(first);
  await arrived.promise;
  a.setMeta({session:second});
  resume.resolve();
  await assert.rejects(request,{code:'session_changed'});
  assert.equal(a.userId(),second.user.id);
  assert.equal(fake.users.has(first),false);
  assert.equal(fake.users.has(second.user.id),true);
  await assert.rejects(a.deleteAccount(first),{code:'session_changed'});
  assert.equal(fake.calls('/rest/v1/rpc/delete_my_account').length,1);
});
