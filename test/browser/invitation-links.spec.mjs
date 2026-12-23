import { test, expect } from 'playwright/test';
import { createFakeSupabase } from '../support/fake-supabase.mjs';
import { socialPlayer } from '../support/social-world.mjs';
import { householdFixture } from '../household-fixtures.mjs';

test.use({serviceWorkers:'block'});
const progress = '[data-fr-section="invite-rewards"]';

async function boot(page,fake,session,{countDays=true,path='/'}={}) {
  const shelf = householdFixture('established');
  shelf.settings.theatreOn = false;
  shelf.testing.countDays = countDays;
  await page.addInitScript(({config,session,shelf}) => {
    globalThis.SHELFLIFE_CLOUD_CONFIG=config;
    if (!sessionStorage.getItem('invite.first')) {
      sessionStorage.setItem('invite.first','1');
      localStorage.setItem('shelflife.v4',JSON.stringify(shelf));
      if (session) localStorage.setItem('shelflife.cloud',JSON.stringify({session}));
    }
  },{config:fake.config,session,shelf});
  await page.route(fake.url+'/**',route => fake.route(route));
  await page.goto(path);
  await expect(page.locator('#cabinet .piece.pet')).toHaveCount(shelf.pets.length);
  if (session && path === '/') await page.locator('#tabFriends').click();
}
async function add(page,value) {
  await page.locator('#frAdd').fill(value);
  await page.locator('.fr-add button[type="submit"]').click();
}

test('pasting a link only registers on submission, respects disabled counting and does not repeat on reload',async ({page}) => {
  const fake=createFakeSupabase(), a=await socialPlayer(fake,'Ada'), b=await socialPlayer(fake,'Bea');
  await boot(page,fake,b.session,{countDays:false});
  await expect(page.locator(progress)).toContainText('first 14 days');
  await page.locator('#frAdd').fill('https://shelflife-game.netlify.app/?invite='+a.code);
  expect(fake.calls('add_friend')).toHaveLength(0);
  expect(fake.calls('register_referral')).toHaveLength(0);
  await page.locator('.fr-add button[type="submit"]').click();
  await expect(page.locator(progress)).toContainText('0 of 3 days');
  await expect(page.locator(progress)).toContainText('counting is off');
  expect(fake.social.coven.referrals.get(b.id).inviter).toBe(a.id);
  expect(fake.calls('mark_active_day')).toHaveLength(0);
  await page.locator('[data-sx="invite-progress"]').click();
  await expect(page.locator('.cv-recruit')).toContainText('counting is off');
  await expect(page.locator('#friendsSheet')).toContainText('Who brought you');
  await page.reload();
  await page.locator('#tabFriends').click();
  await expect(page.locator(progress)).toContainText('0 of 3 days');
  expect(fake.calls('add_friend')).toHaveLength(1);
  expect(fake.calls('register_referral')).toHaveLength(1);
});

test('a plain code sends a request only and the legacy link can register after friendship',async ({page}) => {
  const fake=createFakeSupabase(), a=await socialPlayer(fake,'Ada'), b=await socialPlayer(fake,'Bea');
  await boot(page,fake,b.session);
  await add(page,'https://shelflife-game.vercel.app.example.org/?invite='+a.code);
  await expect(page.locator('.fr-status')).toContainText('eight-character');
  expect(fake.calls('add_friend')).toHaveLength(0);
  await add(page,a.code);
  await expect(page.locator('.fr-status')).toContainText('Asked.');
  expect(fake.calls('register_referral')).toHaveLength(0);
  await a.social.respond(b.id,true);
  await add(page,'https://shelflife-game.vercel.app/?invite='+a.code);
  await expect(page.locator(progress)).toContainText('1 of 3 days');
  expect(fake.calls('register_referral')).toHaveLength(1);
  expect(fake.social.coven.referrals.get(b.id).inviter).toBe(a.id);
});

test('a guest sees the invitation terms before login and can decline without an account',async ({page}) => {
  const fake=createFakeSupabase(), a=await socialPlayer(fake,'Ada');
  await boot(page,fake,null,{path:'/?invite='+a.code});
  const invite=page.locator('[data-fr-invite]');
  await expect(invite).toContainText('friend request');
  await expect(invite).toContainText('referral');
  await expect(invite).toContainText('3 different days');
  await page.locator('[data-fr="invite-skip"]').click();
  await expect(page.locator('#friendsVeil')).toBeHidden();
  await page.reload();
  await page.locator('#tabFriends').click();
  await expect(invite).toBeHidden();
  await expect(page.locator('#friendsEnable')).toHaveText('Start without email');
  expect(fake.users.size).toBe(1);
  expect(fake.calls('add_friend')).toHaveLength(0);
  expect(fake.calls('register_referral')).toHaveLength(0);
});

test('closing an invitation then signing in from Cloud Save still requires explicit acceptance',async ({page}) => {
  const fake=createFakeSupabase(), a=await socialPlayer(fake,'Ada');
  await boot(page,fake,null,{path:'/?invite='+a.code});
  await page.locator('#friendsSheet [data-fr="close"]').click();
  await page.locator('#tabMore').click();
  await page.locator('#cloudBtn').click();
  await page.locator('#cloudEnable').click();
  await expect(page.locator('#cloudAnon')).toBeVisible();
  await page.locator('#cloudClose').click();
  await page.locator('#tabFriends').click();
  await expect(page.locator('#frInviteTitle')).toBeVisible();
  await expect(page.locator('[data-fr="invite-dismiss"]')).toBeEnabled();
  expect(fake.calls('add_friend')).toHaveLength(0);
  expect(fake.calls('register_referral')).toHaveLength(0);
});

const seen = code => code.slice(0,4)+' '+code.slice(4);
const pending = page => page.evaluate(() => JSON.parse(localStorage.getItem('shelflife.cloud')).inviteArrival);
async function otherTab(context,fake,path) {
  const other = await context.newPage();
  await other.addInitScript(config => { globalThis.SHELFLIFE_CLOUD_CONFIG=config; },fake.config);
  await other.route(fake.url+'/**',route => fake.route(route));
  await other.goto(path);
  return other;
}

test('a signed-in invitation can be declined without opting in, creating a profile or publishing',async ({page}) => {
  const fake=createFakeSupabase(), a=await socialPlayer(fake,'Ada'), b=await socialPlayer(fake,'Bea',{}, {social:false});
  const profiles = fake.calls('ensure_profile').length;
  await boot(page,fake,b.session,{path:'/?invite='+a.code});
  await expect(page.locator('#frInviteTitle')).toBeVisible();
  await expect(page.locator('#frAdd')).toHaveCount(0);
  await page.locator('[data-fr="invite-dismiss"]').click();
  await expect(page.locator('#friendsVeil')).toBeHidden();
  expect(await pending(page)).toBeUndefined();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('shelflife.cloud')).socialUser)).toBeUndefined();
  expect(fake.calls('ensure_profile')).toHaveLength(profiles);
  for (const rpc of ['publish_shelf','list_friends','add_friend','register_referral','mark_active_day']) {
    expect(fake.calls(rpc),rpc).toHaveLength(0);
  }
  await page.locator('#tabFriends').click();
  await expect(page.locator('#frAdd')).toBeVisible();
  await expect.poll(() => fake.calls('publish_shelf').length).toBeGreaterThan(0);
  expect(fake.calls('ensure_profile')).toHaveLength(profiles+1);
  expect(fake.calls('add_friend')).toHaveLength(0);
});

for (const action of ['accept','dismiss']) {
  test('stale '+action+' in another tab reviews the replacement code before any action', async ({page,context}) => {
    const fake=createFakeSupabase(), a=await socialPlayer(fake,'Ada'), b=await socialPlayer(fake,'Bea'), c=await socialPlayer(fake,'Cam');
    await boot(page,fake,b.session,{path:'/?invite='+a.code});
    const review = page.locator('.fr-confirm[aria-labelledby="frInviteTitle"]');
    await expect(review).toContainText(seen(a.code));
    const second = await otherTab(context,fake,'/?invite='+c.code);
    await expect(second.locator('#frInviteTitle')).toBeVisible();
    await expect(review).toContainText(seen(a.code));
    await page.locator('[data-fr="invite-'+action+'"]').click();
    await expect(review).toContainText(seen(c.code));
    await expect(page.locator('.fr-status')).toContainText('changed');
    expect(await pending(second)).toMatchObject({code:c.code,owner:b.id,needsConsent:true});
    for (const rpc of ['publish_shelf','list_friends','add_friend','register_referral']) expect(fake.calls(rpc),rpc).toHaveLength(0);
    await page.locator('[data-fr="invite-accept"]').click();
    await expect(page.locator('.fr-status')).toContainText('Friend request sent.');
    expect(fake.calls('add_friend')).toHaveLength(1);
    expect(fake.calls('register_referral')).toHaveLength(1);
    expect(fake.social.coven.referrals.get(b.id).inviter).toBe(c.id);
    expect(await pending(second)).toBeUndefined();
  });
}

test('the same code on another account cannot be accepted or declined by the previous account', async ({page,context}) => {
  const fake=createFakeSupabase(), a=await socialPlayer(fake,'Ada'), b=await socialPlayer(fake,'Bea'), c=await socialPlayer(fake,'Cam');
  await boot(page,fake,b.session,{path:'/?invite='+a.code});
  await expect(page.locator('#frInviteTitle')).toBeVisible();
  const second = await otherTab(context,fake,'/?invite='+a.code);
  await expect(second.locator('#frInviteTitle')).toBeVisible();
  await second.evaluate(session => {
    const meta = JSON.parse(localStorage.getItem('shelflife.cloud'));
    meta.session=session;
    meta.inviteArrival.owner=session.user.id;
    localStorage.setItem('shelflife.cloud',JSON.stringify(meta));
  },c.session);
  await page.locator('[data-fr="invite-accept"]').click();
  await second.locator('[data-fr="invite-dismiss"]').click();
  expect(await pending(page)).toMatchObject({code:a.code,owner:c.id,needsConsent:true});
  for (const rpc of ['publish_shelf','add_friend','register_referral']) expect(fake.calls(rpc),rpc).toHaveLength(0);
});

test('a guest reviews a replacement link before signing in or declining from a stale tab',async ({page,context}) => {
  const fake=createFakeSupabase(), a=await socialPlayer(fake,'Ada'), c=await socialPlayer(fake,'Cam');
  await boot(page,fake,null,{path:'/?invite='+a.code});
  const second = await otherTab(context,fake,'/?invite='+c.code);
  await expect(second.locator('[data-fr-invite]')).toContainText(seen(c.code));
  await page.locator('#friendsEnable').click();
  await expect(page.locator('[data-fr-invite]')).toContainText(seen(c.code));
  expect(fake.users.size).toBe(2);
  await page.goto('/?invite='+a.code);
  await expect(page.locator('[data-fr-invite]')).toContainText(seen(a.code));
  await second.locator('[data-fr="invite-skip"]').click();
  await expect(second.locator('[data-fr-invite]')).toContainText(seen(a.code));
  expect(await pending(page)).toEqual({code:a.code});
  expect(fake.calls('add_friend')).toHaveLength(0);
});

test('failed referral lookup offers a retry instead of reporting an expired window',async ({page}) => {
  const fake=createFakeSupabase(), b=await socialPlayer(fake,'Bea');
  await boot(page,fake,b.session);
  await expect(page.locator('[data-sx="invite-progress"]')).toBeEnabled();
  await page.route('**/rest/v1/rpc/referral_status',route => route.abort('failed'),{times:1});
  await page.locator('[data-sx="invite-progress"]').click();
  await expect(page.locator('#friendsSheet')).toContainText('Could not check invite progress.');
  await expect(page.locator('#friendsSheet')).not.toContainText(/window to register an inviter has ended|This account can’t register an inviter/);
  await page.locator('[data-cv-view="coven-recruit"] [data-sx="coven-recruit"]').click();
  await expect(page.locator('#cvReferral')).toBeVisible();
  await expect(page.locator('#friendsSheet')).not.toContainText('Could not check invite progress.');
});

test('a confirmed ineligible account can still invite others without being given an inferred reason',async ({page}) => {
  const fake=createFakeSupabase(), b=await socialPlayer(fake,'Bea');
  fake.users.get(b.id).created_at=new Date(Date.now()-15*86400000).toISOString();
  await boot(page,fake,b.session);
  await page.locator('[data-sx="invite-progress"]').click();
  await expect(page.locator('#friendsSheet')).toContainText('This account can’t register an inviter.');
  await expect(page.locator('#cvReferral')).toHaveCount(0);
  await expect(page.locator('[data-sx="recruit-share"]')).toBeEnabled();
});

test('a pasted link is never submitted as a replacement account',async({page})=>{
  const fake=createFakeSupabase(), a=await socialPlayer(fake,'Ada'), b=await socialPlayer(fake,'Bea'), c=await socialPlayer(fake,'Cam');
  await boot(page,fake,b.session);
  await page.locator('#frAdd').fill('https://shelflife-game.netlify.app/?invite='+a.code);
  await expect(page.locator('.fr-add button[type=submit]')).toBeEnabled();
  // Submit in the same task as the switch, before any storage listener can run.
  await page.evaluate(session=>{
    const key='shelflife.cloud', meta=JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key,JSON.stringify({...meta,session,socialUser:session.user.id}));
    document.querySelector('.fr-add').requestSubmit();
  },c.session);
  await expect(page.locator('#friendsVeil')).toBeHidden();
  expect(await pending(page)).toBeUndefined();
  expect(fake.calls('add_friend')).toHaveLength(0);
  expect(fake.calls('register_referral')).toHaveLength(0);
});
