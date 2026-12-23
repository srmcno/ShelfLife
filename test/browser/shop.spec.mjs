import { test, expect } from 'playwright/test';
import { createFakeSupabase, FAKE_CODE } from '../support/fake-supabase.mjs';
import { householdFixture } from '../household-fixtures.mjs';

test.use({ serviceWorkers:'block' });
async function boot(page, access) {
  const fake = createFakeSupabase({access});
  const snapshot = householdFixture('established');
  snapshot.settings.theatreOn = false;
  await page.addInitScript(({config,snapshot})=>{
    globalThis.SHELFLIFE_CLOUD_CONFIG = config;
    if (!localStorage.getItem('shelflife.v4')) localStorage.setItem('shelflife.v4',JSON.stringify(snapshot));
  },{config:fake.config,snapshot});
  await page.route(fake.url+'/**',route=>fake.route(route));
  await page.goto('/');
  await expect(page.locator('#cabinet .piece.pet')).toHaveCount(snapshot.pets.length);
  await page.click('#tabMore');
  return fake;
}
const decor = page => page.evaluate(()=>JSON.parse(localStorage.getItem('shelflife.v4')).decor);
test('shop previews guest residents, comparisons and friend designs without granting styles', async ({page}, info)=>{
  const fake = await boot(page,'free');
  const initial = await decor(page);
  await page.click('#storeBtn');
  await expect(page.locator('#showWindow .sprite').first()).toBeVisible();
  await expect(page.locator('#storeDetails')).toContainText('84');
  await page.click('[data-edition="founder"]');
  await expect(page.locator('#showWindow .so-wing').first()).toBeVisible();
  await expect(page.locator('#showApply')).toBeHidden();
  if (process.env.SHOP_SNAPSHOT) await page.screenshot({path:info.outputPath('preview.png'),scale:'css'});
  await page.click('#showCompare');
  await expect(page.locator('#showName')).toHaveText('Your shelf');
  await expect(page.locator('#showWindow .so-ornament')).toHaveCount(0);
  await page.click('#showNext');
  await expect(page.locator('#showWindow .so-clock')).toBeVisible();
  await page.click('#showMaterials summary');
  await page.locator('#showFields select').first().selectOption('bruise-violet');
  await expect(page.locator('#showName')).toHaveText('Custom room');
  await page.click('#showExtras summary');
  await expect(page.locator('#showGallery .so-arena').first()).toBeVisible();
  await page.click('#storeClose');
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('shelflife:try-look',{detail:{decor:{room:'bruise-violet'}}})));
  await expect(page.locator('#showName')).toHaveText('Friend’s room');
  await expect(page.locator('#showApply')).toBeHidden();
  await page.click('#storeClose');
  expect(await decor(page)).toEqual(initial);
  expect(fake.calls('/functions/v1/shelf-store/checkout')).toHaveLength(0);
});

test('shop owner applies a founder ornament and restores on reload', async ({page})=>{
  await boot(page,'founder');
  await page.click('#cloudBtn');
  await page.click('#cloudEnable');
  await expect(page.locator('#storeLink')).toContainText('Founder');
  await page.click('#storeLink');
  await page.click('[data-edition="founder"]');
  await page.click('#showApply');
  await expect(page.locator('#showResult')).toContainText('Room applied');
  await page.click('#storeClose');
  expect((await decor(page)).crown).toBe('moth');
  await page.reload();
  await expect(page.locator('#founderInlay')).toHaveAttribute('data-crown','moth');
});

test('a guest keeps one custom preview through sign-in without acquiring it', async ({ page }) => {
  const fake = await boot(page,'free');
  const initial = await decor(page);
  await page.click('#storeBtn');
  await page.click('[data-edition=founder]');
  await page.click('#showNext');
  await page.click('#showMaterials summary');
  await page.locator('#showFields select').first().selectOption('bruise-violet');
  await page.click('#storeSignIn');
  const draft = await page.evaluate(()=>JSON.parse(sessionStorage.getItem('shelf.shop.preview')));
  expect(Object.keys(draft).sort()).toEqual(['at','cursor','edition','friend','look','mixed','row']);
  expect(Object.keys(draft.look).sort()).toEqual(['accent','room','wall','wood']);
  await page.locator('#cloudEmail').fill('guest@example.com');
  await page.click('#cloudSendCode');
  await page.locator('#cloudCode').fill(FAKE_CODE);
  await page.locator('#cloudCode').press('Enter');
  await expect(page.locator('#cloudEmailShown')).toHaveText('guest@example.com');
  await page.reload();
  await expect(page.locator('#storeVeil')).toBeHidden();
  await page.click('#tabMore');
  await page.click('#storeBtn');
  await expect(page.locator('#showWindow .so-clock')).toBeVisible();
  await expect(page.locator('#showName')).toHaveText('Custom room');
  await expect(page.locator('#showFields select').first()).toHaveValue('bruise-violet');
  await expect(page.locator('#showApply')).toBeHidden();
  await page.click('#storeClose');
  await page.click('#tabMore');
  await page.click('#storeBtn');
  await expect(page.locator('#showWindow .so-ornament')).toHaveCount(0);
  expect(await decor(page)).toEqual(initial);
  expect(fake.calls('/functions/v1/shelf-store/checkout')).toHaveLength(0);
});
