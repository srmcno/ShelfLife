// Synthetic project names on a throwaway local database. No Supabase or Stripe calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { available, freshDatabase, skipReason } from './support/real-pg.mjs';

const script = fileURLToPath(new URL('../scripts/prepare_store_sandbox.py',import.meta.url));
const target = 'abcdefghijklmnopqrst', production = 'wsddmmsddghqxymwsgwt';
const generate = (...args) => spawnSync('python3',[script,...args],{encoding:'utf8'});
const args = ['--project-ref',target,'--mode','sandbox'];

test('sandbox generator requires an explicit isolated project and mode', () => {
  for (const invalid of [
    ['--project-ref',production,'--mode','sandbox'],['--project-ref',target],
    ['--project-ref',target,'--mode','live'],['--project-ref',target,'--mode','test'],
    ['--project-ref',target+'.supabase.co','--mode','sandbox'],['--project-ref',"unsafe'","--mode","sandbox"]
  ]) {
    const result = generate(...invalid);
    assert.notEqual(result.status,0);
    assert.equal(result.stdout,'');
  }
  const {status,stdout,stderr} = generate(...args);
  assert.equal(status,0,stderr);
  assert.equal((stdout.match(/create or replace function/gi)||[]).length,1);
  assert.match(stdout,/coalesce\(p_session,''\) !~ '\^cs_test_/);
  assert.doesNotMatch(stdout,/coalesce\(p_session,''\) !~ '\^cs_live_/);
});

test('isolated psql setup refuses other projects, testers and orders, then binds only sandbox sessions',
  {skip:available()?false:skipReason},async () => {
    const uid = '11111111-1111-4000-8000-111111111111';
    const db = await freshDatabase([uid]);
    try {
      const {status,stdout:sql,stderr} = generate(...args);
      assert.equal(status,0,stderr);
      // Override only psql display variables on an already-connected test
      // socket. No host from this fixture is passed to a connection command.
      const direct = ref => '\\set HOST db.'+ref+'.supabase.co\n'+sql;
      const pool = ref => '\\set HOST aws-0-us-east-1.pooler.supabase.com\n\\set USER postgres.'+ref+'\n'+sql;
      const rpc = "public.shelf_receipt(uuid,text,text,integer,text,text)";
      const source = () => db.admin("select prosrc from pg_proc where oid='"+rpc+"'::regprocedure");
      const service = expr => db.admin('set role service_role; select public.'+expr);
      const reserve = async () => JSON.parse(await service("shelf_start_order('"+uid+"','style','price_style',499)")).order;
      const deliver = (order,session,state='paid') =>
        service("shelf_receipt('"+order+"','"+session+"','price_style',499,'pi_fixture','"+state+"')");
      const original = await source();
      await assert.rejects(db.admin(sql),/sandbox_project_mismatch/);
      await assert.rejects(db.admin(direct(production)),/sandbox_project_mismatch/);
      await assert.rejects(db.admin(pool(production)),/sandbox_project_mismatch/);
      await assert.rejects(db.admin(direct('anotherprojectabcdef')),/sandbox_project_mismatch/);
      await db.admin("update auth.users set email='player@example.test'; insert into private.shelf_testers(player) values ('"+uid+"')");
      await assert.rejects(db.admin(direct(target)),/sandbox_requires_empty_ledger/);
      await db.admin("delete from private.shelf_testers where player='"+uid+"'");
      const liveOrder = await reserve();
      await assert.rejects(deliver(liveOrder,'cs_test_x'),/receipt_mismatch/);
      assert.equal(await deliver(liveOrder,'cs_live_x'),'t');
      await assert.rejects(db.admin(pool(target)),/sandbox_requires_empty_ledger/);
      assert.equal(await source(),original);
      assert.equal(await db.admin('select status from private.shelf_orders'),'paid');
      // Remove only this synthetic row in the throwaway harness.
      await db.admin("delete from private.shelf_orders where id='"+liveOrder+"'");
      await db.admin(direct(target));
      assert.equal(await source(),original.replace('^cs_live_','^cs_test_'));
      await assert.rejects(db.admin(direct(target)),/sandbox_requires_original_0018/);
      for (const role of ['anon','authenticated']) {
        assert.equal(await db.admin("select has_function_privilege('"+role+"','"+rpc+"','execute')"),'f');
      }
      const order = await reserve();
      for (const bad of ['cs_live_x','cs_test_','xcs_test_x','cs_test_b!']) {
        await assert.rejects(deliver(order,bad),/receipt_mismatch/);
      }
      assert.equal(await deliver(order,'cs_test_example','open'),'t');
      assert.equal(await deliver(order,'cs_test_example'),'t');
      assert.equal((await db.as(uid,'select public.shelf_access()')).value,'paid');
      assert.equal(await deliver(order,'cs_test_example','revoked'),'t');
      assert.equal((await db.as(uid,'select public.shelf_access()')).value,'free');
    } finally { await db.drop(); }
  });
