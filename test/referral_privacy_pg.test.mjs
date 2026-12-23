import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { available, freshDatabase, skipReason } from './support/real-pg.mjs';

const options = { skip: available() ? false : skipReason };
const ids = Array.from({length: 24}, (_, i) => '00000000-0000-4000-8000-' + String(i + 1).padStart(12, '0'));
const [ada, bea, cy] = ids;
async function call(db, user, rpc) {
  const answer = await db.as(user, 'select public.' + rpc);
  assert.equal(answer.ok, true, answer.error);
  return answer.value;
}
const status = (db, user) => call(db, user, 'referral_status()');
const claim = id => "claim_referral('" + id + "')";
async function refused(db, who, other, error) {
  assert.deepEqual(await db.as(who, 'select public.' + claim(other)), { ok: false, error });
}

test('referral progress requires friendship, stops at three and disappears on removal or block', options, async () => {
  const db = await freshDatabase([ada, bea, cy]);
  try {
    for (const fn of ['register_referral(text)', 'referral_status()', 'claim_referral(uuid)']) {
      assert.equal(await db.admin(`select has_function_privilege('anon','public.${fn}','execute'),
        has_function_privilege('authenticated','public.${fn}','execute')`), 'f|t');
    }
    for (const table of ['referrals', 'active_days']) {
      assert.equal(await db.admin(`select has_table_privilege('authenticated','public.${table}','select,insert,update,delete')`), 'f');
    }
    const a = await call(db, ada, "ensure_profile('Ada')");
    const b = await call(db, bea, "ensure_profile('Bea')");
    assert.equal((await call(db, bea, `register_referral('${a.friend_code}')`)).inviter, ada);
    await db.admin(`
      update public.referrals set created_at = current_date - 4 where invitee = '${bea}';
      insert into public.active_days(user_id, day) select '${bea}', current_date - n from unnest(array[8,5,4,3]) n;
    `);
    assert.equal((await call(db, bea, `add_friend('${a.friend_code}')`)).status, 'pending');
    const pending = { name:'', friends:false, days:0, claimed:false };
    assert.deepEqual((await status(db, ada)).invited, [{user_id:bea, ...pending}]);
    assert.deepEqual((await status(db, bea)).invited_by, {user_id:ada, ...pending});
    assert.deepEqual(await status(db, cy), {invited_by:null, invited:[], rewarded:0, can_register:true});
    await refused(db, ada, bea, 'not_friends');
    await refused(db, bea, ada, 'not_friends');

    assert.equal((await call(db, ada, `add_friend('${b.friend_code}')`)).status, 'accepted');
    assert.equal((await status(db, ada)).invited[0].days, 2, 'days before referral do not qualify');
    await refused(db, ada, bea, 'not_ready');
    await db.admin(`insert into public.active_days(user_id, day) select '${bea}', current_date - n from generate_series(0,2) n`);
    assert.deepEqual((await status(db, ada)).invited, [{user_id:bea, name:'Bea', friends:true, days:3, claimed:false}]);
    assert.deepEqual((await status(db, bea)).invited_by, {user_id:ada, name:'Ada', friends:true, days:3, claimed:false});
    for (const [who, other, side] of [[ada, bea, 'inviter'], [bea, ada, 'invitee']]) {
      assert.deepEqual(await call(db, who, claim(other)), {ok:true, fresh:true, side});
      assert.deepEqual(await call(db, who, claim(other)), {ok:true, fresh:false, side});
    }

    const ledger = 'select to_jsonb(r) from public.referrals r';
    const before = await db.admin(ledger);
    await db.admin(readFileSync(new URL('../supabase/migrations/0019_referral_privacy.sql', import.meta.url), 'utf8'));
    await call(db, ada, `remove_friend('${bea}')`);
    assert.deepEqual((await status(db, ada)).invited, [{user_id:bea, ...pending, claimed:true}]);
    assert.deepEqual((await status(db, bea)).invited_by, {user_id:ada, ...pending, claimed:true});
    await call(db, bea, `block_user('${ada}')`);
    assert.deepEqual(await status(db, ada), {invited_by:null, invited:[], rewarded:1, can_register:true});
    assert.deepEqual(await status(db, bea), {invited_by:null, invited:[], rewarded:0, can_register:false});
    await refused(db, ada, bea, 'not_friends');
    assert.equal(await db.admin(ledger), before);
  } finally { await db.drop(); }
});

test('blocked referrals never occupy a visible slot or reopen the final reward under simultaneous claims', options, async () => {
  const db = await freshDatabase(ids);
  try {
    const invitees = ids.slice(1);
    await db.admin(`
      insert into public.referrals(inviter, invitee, created_at, inviter_claimed_at)
        select '${ada}', id, current_date - 4 - row_number() over (order by id)::int,
          case when row_number() over (order by id) <= 9 then now() end
        from auth.users where id <> '${ada}';
      insert into public.friendships(requester, addressee, status)
        select '${ada}', invitee, 'accepted' from public.referrals;
      insert into public.active_days(user_id, day)
        select invitee, current_date - n from public.referrals cross join generate_series(0,3) n;
    `);
    await call(db, ada, `block_user('${bea}')`);
    // A stale accepted row must never defeat a block.
    await db.admin(`insert into public.friendships(requester, addressee, status) values ('${ada}', '${bea}', 'accepted')`);
    const report = await status(db, ada);
    assert.equal(report.rewarded, 9);
    assert.deepEqual(report.invited.map(row => row.user_id), invitees.slice(1,21));
    assert.equal((await status(db, bea)).invited_by, null);
    await refused(db, bea, ada, 'not_friends');
    const results = await db.race(invitees.slice(9,11).map(id => [ada, 'select public.' + claim(id)]));
    assert.equal(results.filter(r => r.value?.fresh).length, 1);
    assert.equal(results.filter(r => r.error === 'cap_reached').length, 1);
    assert.equal((await status(db, ada)).rewarded, 10);
  } finally { await db.drop(); }
});

test('simultaneous reciprocal registrations keep exactly one invitation and count both attempts', options, async () => {
  const db = await freshDatabase([ada, bea, cy]);
  try {
    const a = await call(db, ada, "ensure_profile('Ada')");
    const b = await call(db, bea, "ensure_profile('Bea')");
    const c = await call(db, cy, "ensure_profile('Cy')");
    const results = await db.race([
      [ada, `select public.register_referral('${b.friend_code}')`],
      [bea, `select public.register_referral('${a.friend_code}')`]
    ]);
    assert.ok(results.every(result => result.ok));
    assert.equal(results.filter(result => result.value.ok).length, 1);
    assert.deepEqual(results.find(result => !result.value.ok).value, {ok:false, error:'already_referred'});
    const inviter = results.find(result => result.value.ok).value.inviter;
    const invitee = inviter === ada ? bea : ada;
    assert.equal(await db.admin('select count(*) from public.referrals'), '1');
    assert.equal(await db.admin("select count(*) from private.coven_actions where kind='referral'"), '2');
    assert.equal((await status(db, invitee)).invited_by.user_id, inviter);
    assert.deepEqual((await status(db, inviter)).invited.map(row => row.user_id), [invitee]);
    // A distinct third player may have invited that inviter.
    assert.equal((await call(db, inviter, `register_referral('${c.friend_code}')`)).inviter, cy);
  } finally { await db.drop(); }
});

test('legacy reciprocal invitations use one stable direction and preserve previous claims', options, async () => {
  const db = await freshDatabase([ada, bea]);
  try {
    await db.admin(`
      insert into public.friendships(requester,addressee,status) values ('${ada}','${bea}','accepted');
      insert into public.referrals(invitee,inviter,created_at,invitee_claimed_at) values
        ('${ada}','${bea}',current_date - 4,now()),
        ('${bea}','${ada}',current_date - 5,null);
      insert into public.active_days(user_id,day) select '${bea}',current_date - i from generate_series(0,2) i;
    `);
    const a = await status(db, ada), b = await status(db, bea);
    assert.equal(a.invited_by, null);
    assert.equal(a.invited.length, 1);
    assert.equal(a.invited[0].claimed, true);
    assert.equal(a.can_register, false);
    assert.deepEqual(b.invited, []);
    assert.equal(b.invited_by.user_id, ada);
    assert.equal(b.invited_by.claimed, false);
    assert.deepEqual(await call(db, ada, claim(bea)), {ok:true, side:'inviter', fresh:false});
    assert.deepEqual(await call(db, bea, claim(ada)), {ok:true, side:'invitee', fresh:true});
    assert.equal(await db.admin('select count(*) from public.referrals where invitee_claimed_at is not null and inviter_claimed_at is null'), '2');
    assert.equal((await status(db, bea)).invited_by.claimed, true);
  } finally { await db.drop(); }
});
