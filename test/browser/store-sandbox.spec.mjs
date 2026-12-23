import {test,expect} from 'playwright/test';
import {createFakeSupabase} from '../support/fake-supabase.mjs';
import {socialPlayer} from '../support/social-world.mjs';
import {householdFixture} from '../household-fixtures.mjs';

// Synthetic backend on the local sandbox origin. No request goes to a payment provider.
test.use({serviceWorkers:'block'});
test('a Style owner can cancel an upgrade, retry safely and restore a server-confirmed purchase',async({page})=>{
  const fake=createFakeSupabase({url:'https://abcdefghijklmnopqrst.supabase.co'});
  const shelf=householdFixture('established');
  const user=await socialPlayer(fake,'Ada',shelf,{email:true,social:false});
  await page.addInitScript(({s,c,session})=>{
    globalThis.SHELFLIFE_CLOUD_CONFIG=c;
    if (!localStorage.getItem('shelflife.v4')) {
      localStorage.setItem('shelflife.v4',JSON.stringify(s));
      localStorage.setItem('shelflife.cloud',JSON.stringify({session}));
      sessionStorage.setItem('shelf.checkout.edition','founder');
    }
  },{s:shelf,c:fake.config,session:user.session});
  const order={sku:'upgrade',price:'price_TestOnly',cents:500};
  let access='paid', attempts=[];
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.origin==='http://localhost:4175')return r.continue();
    if(url.origin!==fake.url)return r.abort();
    if(r.request().method()==='OPTIONS')return fake.route(r);
    const send=(json,status=200)=>r.fulfill({json,status,headers:{'access-control-allow-origin':'*'}});
    if(url.pathname.endsWith('/rpc/shelf_access'))return send(access);
    if(url.pathname.endsWith('/shelf-store/quote'))return send({available:true,offers:[order]});
    if(url.pathname.endsWith('/shelf-store/checkout')){
      attempts.push(r.request().postDataJSON());
      return send({error:'checkout_active'},409);
    }
    return fake.route(r);
  });
  await page.goto('/?store=cancel');
  await expect(page.locator('#storeStatus')).toContainText('Checkout cancelled');
  const buy=page.locator('#storeBuy');
  await expect(buy).toContainText('Test only');
  await expect(buy).toContainText('$5.00');
  await expect(page.locator('#showApply')).toBeHidden();
  await buy.click();
  await expect(page.locator('#storeStatus')).toContainText('Restore purchases');
  expect(attempts).toEqual([order]);
  expect(fake.saves.get(user.id).data.pets.length).toBe(3);
  await expect(buy).toBeHidden();
  access='founder';
  await page.click('#storeRefresh');
  await expect(page.locator('#showApply')).toBeVisible();
  await expect(buy).toBeHidden();
  access='free';
  await page.click('#storeRefresh');
  await expect(page.locator('#showApply')).toBeHidden();
  await expect(buy).toBeHidden();
  expect(attempts).toHaveLength(1);
});
