import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const read = name => readFileSync(new URL('../supabase/migrations/' + name, import.meta.url), 'utf8');
const [A, B, C, D] = ['1', '2', '3', '4'].map(n => '00000000-0000-4000-8000-00000000000' + n);
const BOOTSTRAP = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, is_anonymous boolean not null default false, created_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  insert into auth.users(id) values ('${A}'), ('${B}'), ('${C}'), ('${D}');
`;

let db;
const codes = {};
const value = async (sql, args = []) => Object.values((await db.query(sql, args)).rows[0])[0];
async function as(uid, fn, role = 'authenticated') {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid || '']);
  await db.exec('set role ' + role);
  try { return await fn(); } finally { await db.exec('reset role'); }
}
const call = (uid, expr, args = []) => as(uid, () => value('select ' + expr, args));
const pet = (id, name) => ({ id, name, traits: ['damp'], mood: 'fine', bond: 2, art: { body: '', stamps: [] } });

before(async () => {
  db = new PGlite();
  await db.exec(BOOTSTRAP);
  const files = ['0001_accounts_and_saves.sql', '0002_social.sql', '0003_postbox_visits.sql', '0008_covens.sql', '0020_shared_shelves_and_live.sql'];
  for (let i = 0; i < 2; i++) for (const f of files) await db.exec(read(f));
  for (const [id, name] of [[A, 'Ada'], [B, 'Bea'], [C, 'Cat'], [D, 'Dee']]) {
    codes[id] = (await call(id, 'public.ensure_profile($1)', [name])).friend_code;
  }
  await call(A, 'public.add_friend($1)', [codes[B]]);
  await call(B, 'public.add_friend($1)', [codes[A]]);
});
after(async () => db?.close());

test('anon has zero privileges on all 0020 tables and functions', async () => {
  for (const t of ['public.shared_shelves', 'public.shared_shelf_members', 'public.shared_shelf_slots', 'public.shared_shelf_vigils', 'public.live_lobbies', 'public.friend_presence', 'private.live_rate_events']) {
    assert.equal(await value("select has_table_privilege('anon', $1, 'select,insert,update,delete')", [t]), false, t);
  }
  for (const fn of ['public.presence_ping(text,uuid)', 'public.shared_shelf_create(text,text,uuid,text)', 'public.live_lobby_open(text,jsonb,uuid,uuid,integer)', 'public.doorbell_ring(uuid,text,text)']) {
    assert.equal(await value("select has_function_privilege('anon', $1, 'execute')", [fn]), false, fn);
  }
});

test('shared shelf enforces 2-pet limit, rev conflicts, slot swap, and Tandem Vigil single claim', async () => {
  const s1 = await call(A, "public.shared_shelf_create('velvet', 'parlour', null, 'aubergine')");
  assert.ok(s1.invite_code.length === 8);
  await call(A, 'public.shared_shelf_invite_friend($1, $2)', [s1.id, B]);

  // Station 2 pets succeeds; 3rd fails with limit_reached
  const p0 = await call(A, 'public.shared_shelf_place($1, $2, 0, $3, $4, $5::jsonb)', [s1.id, 0, 'pet', 'a0', JSON.stringify(pet('a0', 'Mabel'))]);
  assert.equal(p0.ok, true);
  const p1 = await call(A, 'public.shared_shelf_place($1, $2, 1, $3, $4, $5::jsonb)', [s1.id, p0.shelf.rev, 'pet', 'a1', JSON.stringify(pet('a1', 'Grub'))]);
  assert.equal(p1.ok, true);
  await assert.rejects(call(A, 'public.shared_shelf_place($1, $2, 2, $3, $4, $5::jsonb)', [s1.id, p1.shelf.rev, 'pet', 'a2', JSON.stringify(pet('a2', 'Third'))]), /limit_reached/);

  // Stale base_rev returns conflict cleanly without mutating
  const stale = await call(A, 'public.shared_shelf_place($1, $2, 2, $3, $4, $5::jsonb)', [s1.id, 1, 'prop', 'prop_bowl', JSON.stringify({ id: 'prop_bowl', kind: 'bowl' })]);
  assert.equal(stale.ok, false);
  assert.equal(stale.conflict, true);

  // Bea places in slot 2; cannot overwrite Ada's slot 0
  await assert.rejects(call(B, 'public.shared_shelf_place($1, 0, 0, $2, $3, $4::jsonb)', [s1.id, 'pet', 'b0', JSON.stringify(pet('b0', 'Pip'))]), /slot_taken/);
  const b0 = await call(B, 'public.shared_shelf_place($1, 0, 2, $2, $3, $4::jsonb)', [s1.id, 'pet', 'b0', JSON.stringify(pet('b0', 'Pip'))]);
  assert.equal(b0.ok, true);

  // Swapping slots 0 and 2 keeps check (slot between 0 and 11) intact
  const swapped = await call(A, 'public.shared_shelf_move_or_remove($1, 0, 0, 2)', [s1.id]);
  assert.equal(swapped.ok, true);
  assert.equal(swapped.shelf.slots.find(x => x.slot === 2).item_id, 'a0');
  assert.equal(swapped.shelf.slots.find(x => x.slot === 0).item_id, 'b0');

  // Ada and Bea tending within 45s creates exactly one Tandem Vigil with idempotent claim
  const actA = await call(A, "public.shared_shelf_act($1, 2, 'food')", [s1.id]);
  assert.equal(actA.vigil, null);
  const actB = await call(B, "public.shared_shelf_act($1, 2, 'fuss')", [s1.id]);
  assert.ok(actB.vigil?.id);
  const c1 = await call(A, 'public.shared_shelf_claim_vigil($1)', [actB.vigil.id]);
  assert.equal(c1.claimed, true);
  assert.equal(c1.souls, 8);
  const c2 = await call(A, 'public.shared_shelf_claim_vigil($1)', [actB.vigil.id]);
  assert.equal(c2.claimed, false);
  assert.equal(c2.souls, 0);

  // Code join auto-befriends C and enrolls C
  const joined = await call(C, 'public.shared_shelf_join_by_code($1)', [s1.invite_code]);
  assert.equal(joined.kind, 'shelf');
  assert.ok(joined.shelf.members.some(m => m.user_id === C));

  // DND blocks doorbell_ring
  await call(B, 'public.set_dnd(true)');
  await assert.rejects(call(A, "public.doorbell_ring($1, 'ring', '')", [B]), /dnd/);
  await call(B, 'public.set_dnd(false)');
  const bell = await call(A, "public.doorbell_ring($1, 'fuss', 'b0')", [B]);
  assert.equal(bell.ok, true);
  const ping = await call(B, "public.presence_ping('', null)");
  assert.equal(ping.doorbell.from, A);
  assert.equal(ping.doorbell.kind, 'fuss');

  // Deleting C cleans C's membership cleanly via cascade
  await call(C, 'public.delete_my_account()');
  const after = await call(A, 'public.shared_shelf_get($1)', [s1.id]);
  assert.equal(after.members.some(m => m.user_id === C), false);
});

test('live lobby supports co-op seance completion and single reward claim', async () => {
  const lobby = await call(A, "public.live_lobby_open('seance_coop', $1::jsonb, $2, null, 10)", [JSON.stringify(pet('a0', 'Mabel')), B]);
  const joined = await call(B, "public.live_lobby_join($1, 'guest', $2::jsonb)", [lobby.invite_code, JSON.stringify(pet('b0', 'Pip'))]);
  assert.equal(joined.status, 'active');

  let cur = joined;
  let guard = 0;
  while (cur.status !== 'finished' && guard++ < 25) {
    const note = cur.state.notes[Math.min(cur.state.step, cur.state.notes.length - 1)];
    const actor = cur.state.step % 2 === 0 ? A : B;
    cur = await call(actor, "public.live_lobby_step($1, 'candle', $2, '')", [cur.id, note]);
  }
  assert.equal(cur.status, 'finished');
  assert.equal(cur.state.winner, 'both');
  const r1 = await call(A, 'public.live_lobby_claim($1)', [cur.id]);
  assert.equal(r1.claimed, true);
  assert.equal(r1.souls, 10);
  const r2 = await call(A, 'public.live_lobby_claim($1)', [cur.id]);
  assert.equal(r2.claimed, false);
});
