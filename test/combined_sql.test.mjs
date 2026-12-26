// All migrations together, as the live project will run them: loaded in
// order, twice, against a real Postgres (PGlite). The per-feature tests load
// their own file alone; this one checks what only shows up in combination.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const DIR = new URL('../supabase/migrations/', import.meta.url);
const MIGRATIONS = readdirSync(DIR).filter(name => /^\d{4}_.*\.sql$/.test(name)).sort();
const [A, B, C] = ['a', 'b', 'c'].map(x => '00000000-0000-4000-8000-00000000000' + x);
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
  insert into auth.users (id) values ('${A}'), ('${B}'), ('${C}');
`;

let db;
const code = {};
before(async () => {
  db = new PGlite();
  await db.exec(BOOTSTRAP);
  for (let i = 0; i < 2; i++) for (const name of MIGRATIONS) await db.exec(readFileSync(new URL(name, DIR), 'utf8'));
  for (const [id, name] of [[A, 'Ada'], [B, 'Bea'], [C, 'Cat']]) code[id] = (await as(id, () => value('select public.ensure_profile($1)', [name]))).friend_code;
  await call(A, 'public.add_friend($1)', [code[B]]);
  await call(B, 'public.add_friend($1)', [code[A]]);
});

async function as(sub, work, role = 'authenticated') {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [sub || '']);
  await db.exec('set role ' + role);
  try { return await work(); }
  finally {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
  }
}
const one = async (sql, params) => (await db.query(sql, params)).rows[0];
const value = async (sql, params) => Object.values(await one(sql, params))[0];
const call = (who, sql, params) => as(who, () => value('select ' + sql, params));
const attempt = async promise => { try { return { ok: true, value: await promise }; } catch (error) { return { ok: false, message: error.message }; } };
const resident = (id, name) => ({ id, name, traits: ['spiteful', 'damp'], mood: 'fine', bond: 3, art: { creature: { body: 'pear', palette: 'mint', parts: {} } } });
const CAST = { v: 1, p: { kind: 'pet', id: 'a0', name: 'Mabel', owner: 'from' }, d: { kind: 'pet', id: 'b0', name: 'Grubbs', owner: 'to' },
  jury: [{ kind: 'stock', id: 'j1', name: 'A Juror' }], witnesses: [] };
const SEALED = { ruling: 'defendant', truth: 'plaintiff', stars: 2, ratings: 87, agree: 4, dissent: 1 };

const tryTrade = () => attempt(call(A, 'public.propose_trade($1, $2::jsonb, $3::jsonb, $4, $5::jsonb)', [B, JSON.stringify({ curios: [{ id: 'moth-wing', n: 1 }] }), '{}', 'fair',
  JSON.stringify({ seq: 0, curios: { 'moth-wing': 2 } })]));
const tryBasket = () => attempt(call(A, 'public.kin_leave_basket($1, $2::jsonb, $3)', [B, JSON.stringify(resident('a0', 'Mabel')), 'b0']));
const tryHearing = () => attempt(call(A, 'public.open_hearing($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8::jsonb)',
  [B, 'served', 'borrowed-coffin', '', 4242, JSON.stringify(CAST), JSON.stringify(SEALED), '[]']));
const QUIET = /\bdnd\b|do_not_disturb/;

test('every migration loads twice in order on top of the others', () => {
  assert.equal(MIGRATIONS.length, 21, MIGRATIONS.join(', '));
  assert.equal(MIGRATIONS[0], '0001_accounts_and_saves.sql');
  assert.deepEqual(MIGRATIONS.slice(-8), ['0014_parlour.sql', '0015_hardening.sql', '0016_weekly_case.sql', '0017_store.sql', '0018_founder_store.sql', '0019_referral_privacy.sql', '0020_shared_shelves_and_live.sql', '0021_private_doorbells.sql']);
});

test('store grants are private, single-use and cannot be restored after a refund', async () => {
  await db.query('insert into private.shelf_testers(player) values($1)', [A]);
  assert.equal(await call(A, 'public.shelf_access()'), 'tester');
  assert.equal(await call(B, 'public.shelf_access()'), 'free');
  for (const role of ['authenticated','anon']) {
    for (const fn of ['public.shelf_start_order(uuid,text,text,integer)','public.shelf_store_state(uuid)','public.shelf_checkout(uuid,text,integer)','public.shelf_receipt(uuid,text,text,integer,text,text)']) {
      assert.equal(await value('select has_function_privilege($1,$2,$3)', [role,fn,'execute']), false);
    }
    for (const table of ['private.shelf_testers','private.shelf_orders']) {
      assert.equal(await value("select has_table_privilege($1,$2,'select,insert,update,delete')", [role,table]),false);
    }
  }
  await db.query("update auth.users set email='example@example.test' where id in ($1,$2)", [A,B]);
  const order = who => as(null, () => value("select public.shelf_checkout($1,'price_a',499)",[who]),'service_role');
  await assert.rejects(order(A), /already_owned/);
  const {order:id} = await order(B);
  assert.equal((await order(B)).order,id);
  const receipt = (status,cents=499) => as(null, () => value("select public.shelf_receipt($1,'cs_live_a','price_a',$2,'pi_a',$3)",[id,cents,status]),'service_role');
  await assert.rejects(receipt('paid',99),/receipt_mismatch/);
  await receipt('processing');
  assert.equal(await call(B,'public.shelf_access()'),'processing');
  await receipt('paid'); await receipt('paid');
  assert.equal(await call(B,'public.shelf_access()'),'paid');
  await assert.rejects(order(B), /already_owned/);
  await receipt('revoked'); await receipt('paid');
  assert.equal(await call(B,'public.shelf_access()'),'free');
});

test('Do not disturb from the postbox stops trades, baskets and new hearings, and lifts when switched off', async () => {
  await call(A, 'public.publish_shelf($1::jsonb)', [JSON.stringify({ v: 1, name: '', rank: 0, curios: 0, residents: [resident('a0', 'Mabel')] })]);
  await call(B, 'public.publish_shelf($1::jsonb)', [JSON.stringify({ v: 1, name: '', rank: 0, curios: 0, residents: [resident('b0', 'Grubbs')] })]);
  // A hearing between the two residents is the history a basket needs.
  await call(A, `public.send_summons($1, 'borrowed-coffin', $2::jsonb, $3::jsonb)`, [B, JSON.stringify({ id: 'a0', name: 'Mabel' }), JSON.stringify({ id: 'b0', name: 'Grubbs' })]);

  await call(B, 'public.set_dnd($1)', [true]);
  assert.equal(await value('select private.dnd_on($1)', [B]), true);
  assert.equal(await value('select private.trade_dnd($1)', [B]), true, 'trades read the postbox switch');
  assert.equal(await value('select private.kin_dnd($1)', [B]), true, 'kin reads the postbox switch');
  assert.equal(await value('select private.hearing_dnd($1)', [B]), true, 'the Joint Bench reads the postbox switch');
  for (const [what, run] of [['trade', tryTrade], ['basket', tryBasket], ['hearing', tryHearing]]) {
    const r = await run();
    assert.equal(r.ok, false, what + ' got through Do not disturb');
    assert.match(r.message, QUIET, what + ': ' + r.message);
  }

  await call(B, 'public.set_dnd($1)', [false]);
  assert.equal(await value('select private.trade_dnd($1)', [B]), false);
  assert.equal(await value('select private.kin_dnd($1)', [B]), false);
  assert.equal(await value('select private.hearing_dnd($1)', [B]), false);
  for (const [what, run] of [['trade', tryTrade], ['basket', tryBasket], ['hearing', tryHearing]]) {
    const r = await run();
    assert.equal(r.ok, true, what + ' still refused after Do not disturb was switched off: ' + r.message);
  }
});

test('the private helpers cannot be called by players or by anonymous callers', async () => {
  for (const fn of ['private.dnd_on(uuid)', 'private.trade_dnd(uuid)', 'private.kin_dnd(uuid)', 'private.hearing_dnd(uuid)', 'private.lock_account(uuid)', 'private.lock_accounts(uuid,uuid)']) {
    for (const role of ['anon', 'authenticated']) {
      assert.equal(await value('select has_function_privilege($1, $2, $3)', [role, fn, 'execute']), false, role + ' can execute ' + fn);
    }
  }
});

test('no public table is open to direct reads or writes by players after all migrations', async () => {
  const tables = (await db.query(`select c.relname, c.relrowsecurity from pg_class c
    where c.relkind = 'r' and c.relnamespace = 'public'::regnamespace order by c.relname`)).rows;
  assert.ok(tables.length > 10);
  for (const { relname, relrowsecurity } of tables) {
    assert.equal(relrowsecurity, true, relname + ' has row level security off');
    for (const privilege of ['insert', 'update', 'delete']) {
      for (const role of ['anon', 'authenticated']) {
        assert.equal(await value('select has_table_privilege($1, $2, $3)', [role, 'public.' + relname, privilege]), false, role + ' can ' + privilege + ' ' + relname);
      }
    }
    assert.equal(await value('select has_table_privilege($1, $2, $3)', ['anon', 'public.' + relname, 'select']), false, 'anon can read ' + relname);
  }
});

test('switching the day count off erases both histories, passive marks never reverse it, and only an explicit resume does', async () => {
  const today = await value("select to_char(current_date, 'YYYY-MM-DD')");
  await call(C, 'public.mark_play_day($1)', [today]);
  await call(C, 'public.mark_active_day()');
  assert.equal(Number(await value('select count(*) from public.play_days where user_id = $1', [C])), 1);
  assert.equal(Number(await value('select count(*) from public.active_days where user_id = $1', [C])), 1);
  const forgot = await call(C, 'public.forget_play_days()');
  assert.equal(forgot.ok, true);
  assert.equal(Number(await value('select count(*) from public.play_days where user_id = $1', [C])), 0);
  assert.equal(Number(await value('select count(*) from public.active_days where user_id = $1', [C])), 0, 'coven active days are erased too');
  // A stale second device, or a mark already in flight, still thinks the switch is on.
  const stale = await call(C, 'public.mark_play_day($1)', [today]);
  assert.deepEqual([stale.ok, stale.counted, stale.opted_out], [true, false, true], 'a passive mark is refused');
  const quiet = await call(C, 'public.mark_active_day()');
  assert.equal(quiet.opted_out, true);
  assert.equal(Number(await value('select count(*) from public.play_days where user_id = $1', [C])), 0, 'the stale mark counted nothing');
  assert.equal(Number(await value('select count(*) from public.active_days where user_id = $1', [C])), 0);
  assert.equal(await value('select exists (select 1 from private.play_day_optouts where user_id = $1)', [C]), true, 'and the opt-out still stands');
  const back = await call(C, 'public.resume_play_days()');
  assert.deepEqual([back.ok, back.opted_out], [true, false]);
  const counted = await call(C, 'public.mark_play_day($1)', [today]);
  assert.equal(counted.counted, true);
  await call(C, 'public.mark_active_day()');
  assert.equal(Number(await value('select count(*) from public.active_days where user_id = $1', [C])), 1);
  assert.equal(await value('select has_table_privilege($1, $2, $3)', ['authenticated', 'private.play_day_optouts', 'select']), false);
  assert.equal(await value('select has_function_privilege($1, $2, $3)', ['anon', 'public.resume_play_days()', 'execute']), false);
  assert.equal(await value('select has_function_privilege($1, $2, $3)', ['authenticated', 'public.resume_play_days()', 'execute']), true);
});

test('Founders, partial refunds and delayed payments never charge for the same component twice', async () => {
  const uid = '00000000-0000-4000-8000-000000009999';
  await db.query("insert into auth.users(id,email) values($1,'founder@example.test')",[uid]);
  const service = (fn,...args) => as(null, () => value('select public.'+fn+'('+args.map((_,i)=>'$'+(i+1)).join(',')+')',args),'service_role');
  const access = () => call(uid,'public.shelf_access()');
  const state = () => service('shelf_store_state',uid);
  const buy = (sku,cents) => service('shelf_start_order',uid,sku,'price_'+sku,cents);
  const pay = (o,status='paid',payment) => service('shelf_receipt',o.order,'cs_live_'+o.order.replaceAll('-',''),
    o.price,o.cents,payment===undefined?'pi_'+o.order.replaceAll('-',''):payment,status);
  await assert.rejects(buy('upgrade',500),/already_owned/);
  await assert.rejects(buy('founder',499),/invalid_offer/);
  const base = await buy('style',499);
  await pay(base,'open',null);
  assert.equal((await buy('founder',999)).order,base.order,'bound session must expire before another can be sold');
  await pay(base);
  assert.equal(await access(),'paid');
  assert.deepEqual((await state()).eligible,['upgrade']);
  await assert.rejects(buy('founder',999),/already_owned/);
  await assert.rejects(buy('style',499),/already_owned/);
  const upgrade = await buy('upgrade',500);
  await pay(upgrade,'processing');
  assert.equal(await access(),'paid');
  assert.equal((await state()).processing,true);
  await assert.rejects(buy('upgrade',500),/already_owned/);
  await pay(upgrade);
  await pay(upgrade,'processing');
  assert.equal(await access(),'founder');
  assert.equal(await call(A,'public.shelf_access()'),'tester');
  assert.deepEqual((await state()).eligible,[]);
  await assert.rejects(pay(upgrade,'revoked','pi_unrelated'),/receipt_mismatch/);
  await pay(base,'revoked');
  await pay(base);
  assert.equal(await access(),'free');
  assert.deepEqual((await state()).eligible,['style']);
  await assert.rejects(buy('founder',999),/already_owned/);
  const replacement = await buy('style',499);
  await pay(replacement);
  assert.equal(await access(),'founder');
  await pay(upgrade,'revoked');
  assert.equal(await access(),'paid');
  await pay(replacement,'revoked');
  const full = await buy('founder',999);
  await pay(full); await pay(full);
  assert.equal(await access(),'founder');
  await pay(full,'revoked');
  await pay(full);
  assert.equal(await access(),'free');
  const reversed = await buy('founder',999);
  await pay(reversed,'revoked');
  await pay(reversed);
  assert.equal(await access(),'free');
  const abandoned = await buy('founder',999);
  const switched = await buy('style',499);
  assert.equal(await pay(abandoned,'open',null),false,'never deliver abandoned sessions');
  await pay(switched,'open',null);
  await db.query("update private.shelf_orders set created_at=now()-interval '2 days' where id=$1",[switched.order]);
  assert.equal((await buy('founder',999)).order,switched.order,'bound session stays locked even if webhooks are late');
  await pay(switched,'failed',null);
  assert.notEqual((await buy('founder',999)).order,switched.order);
  await db.query('delete from auth.users where id=$1',[uid]);
  assert.equal(await pay(switched),false);
});

test('deletion waits for confirmed Stripe expiry or settlement, never just a redirect or elapsed time', async () => {
  const uid = '00000000-0000-4000-8000-000000009998';
  const remove = () => call(uid,'public.delete_my_account()');
  for (const end of ['expired', 'paid', 'unbound']) {
    await db.query("insert into auth.users(id,email) values($1,'delete@example.test')",[uid]);
    const {order} = await as(null, () => value("select public.shelf_checkout($1,'price_style',499)", [uid]), 'service_role');
    const receipt = status => as(null, () => value(
      "select public.shelf_receipt($1,'cs_live_delete','price_style',499,$2,$3)",
      [order,['paid','processing'].includes(status) ? 'pi_delete' : null,status]),'service_role');
    if (end !== 'unbound') {
      assert.equal(await receipt('open'),true);
      await db.query("update private.shelf_orders set created_at=now()-interval '2 days' where id=$1",[order]);
      await assert.rejects(remove(),{code:'SL001'});
      if (end === 'paid') {
        await receipt('processing');
        await assert.rejects(remove(),{code:'SL002'});
        await receipt('paid');
        assert.equal(await call(uid,'public.shelf_access()'),'paid');
      } else await receipt('failed');
    }
    await remove();
    assert.equal(await value('select exists(select from auth.users where id=$1)',[uid]),false);
    assert.equal(await receipt('open'),false);
  }
});
