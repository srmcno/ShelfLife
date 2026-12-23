import { test } from 'node:test';
import assert from 'node:assert/strict';
import { available, freshDatabase, skipReason } from './support/real-pg.mjs';

test('parallel checkout and webhook calls share one reservation and preserve refunds',
  {skip:available()?false:skipReason}, async () => {
    const uid = '11111111-1111-4000-8000-111111111111';
    const db = await freshDatabase([uid]);
    try {
      await db.admin("update auth.users set email='test@example.test'");
      const service = sql => db.admin('set role service_role; select public.'+sql);
      const orders = await Promise.all(Array.from({length:6}, async () =>
        JSON.parse(await service("shelf_start_order('"+uid+"','founder','price_founder',999)")).order));
      assert.equal(new Set(orders).size,1);
      const receipt = status => service("shelf_receipt('"+orders[0]+"','cs_live_test','price_founder',999,'pi_test','"+status+"')");
      await Promise.all(['paid','paid','revoked','paid','processing'].map(receipt));
      assert.equal(await db.admin('select count(*) from private.shelf_orders'), '1');
      assert.equal(await db.admin('select status from private.shelf_orders'), 'revoked');

      const second = JSON.parse(await service("shelf_start_order('"+uid+"','style','price_style',499)"));
      const [bound, deletion] = await Promise.all([
        service("shelf_receipt('"+second.order+"','cs_live_second','price_style',499,null,'open')"),
        db.as(uid,'select public.delete_my_account()')
      ]);
      assert.equal(bound === 't', !deletion.ok, 'a payable session and deletion are mutually exclusive');
      if (!deletion.ok) assert.equal(deletion.error,'checkout_active');
    } finally { await db.drop(); }
  });
