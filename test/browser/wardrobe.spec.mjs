import { test, expect } from 'playwright/test';
import { householdFixture } from '../household-fixtures.mjs';

test('outfit previews leave the shelf alone until saved, and furniture has one daily discovery', async ({page}) => {
  const fixture = householdFixture('established');
  fixture.settings.theatreOn = false;
  fixture.lastBackup = Date.now();
  await page.addInitScript(save => {
    if (!localStorage.getItem('shelflife.v4')) localStorage.setItem('shelflife.v4',JSON.stringify(save));
  },fixture);
  await page.goto('/');
  const pet = page.locator('#cabinet .pet[data-id="qa0"]');
  await pet.click();
  await page.locator('#wdSummary').click();
  await page.locator('#wdPick-coronet').click();
  await expect(page.locator('#wdSave')).toBeDisabled();
  await expect(page.locator('.wd-stage .wd-hat')).toHaveCount(1);
  await expect(pet.locator('.wd-hat')).toHaveCount(0);
  await page.locator('#wdPick-stovepipe').click();
  await page.locator('#wdTab-room').click();
  await page.locator('#wdPick-pier').click();
  await page.locator('#wdTab-furniture').click();
  await page.locator('#wdPick-scope').click();
  await page.locator('#wdSave').click();
  await expect(pet.locator('.wd-hat')).toHaveCount(1);
  await page.locator('#wdUse').click();
  await expect(page.locator('.wd-status')).toContainText('A fallen star');
  await page.locator('#wdUse').click();
  await expect(page.locator('.wd-status')).toContainText('already claimed');
  await page.reload();
  await expect(pet.locator('.wd-hat')).toHaveCount(1);
  await pet.click();
  await expect(page.locator('#cardPortraitHost .wd-furniture')).toHaveCount(1);
  await page.locator('#wdSummary').click();
  await page.locator('#wdPick-').click();
  await page.locator('#wdSave').click();
  await expect(pet.locator('.wd-hat')).toHaveCount(0);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('shelflife.v4')).pets[0].tailor.found)).toEqual(['scope']);
});

test('a complete room and an earned face marking can be previewed and undone independently',async({page})=>{
  const fixture = householdFixture('established');
  fixture.lastBackup=Date.now();
  await page.addInitScript(save=>localStorage.setItem('shelflife.v4',JSON.stringify(save)),fixture);
  await page.goto('/');
  const pet=page.locator('#cabinet .pet[data-id="qa0"]');
  await pet.click();
  await page.locator('#wdSummary').click();
  await page.locator('#wdTab-mark').click();
  await page.locator('#wdPick-constellation').click();
  await expect(page.locator('#wdSave')).toBeDisabled();
  await expect(page.locator('.wd-status')).toContainText('18/36');
  await page.locator('#wdPick-freckles').click();
  await page.locator('#wdTab-sets').click();
  await page.locator('#wdPick-cap').click();
  await expect(page.locator('.wd-stage .wd-furniture')).toHaveCount(0);
  await page.locator('#wdMatchRoom').click();
  await expect(page.locator('.wd-stage .wd-furniture')).toHaveCount(1);
  await expect(pet.locator('.wd-mark')).toHaveCount(0);
  await page.locator('#wdSave').click();
  await expect(pet.locator('.wd-mark')).toHaveCount(2);
  await expect(page.locator('#wdUse')).toHaveText('Watch the sky');
  await page.locator('#wdTab-mark').click();
  await page.locator('#wdPick-').click();
  await page.locator('#wdSave').click();
  await expect(pet.locator('.wd-mark')).toHaveCount(0);
  await expect(pet.locator('.wd-hat')).toHaveCount(1);
  await expect(page.locator('#wdUse')).toHaveText('Watch the sky');
});

test('previewing locked pieces across tabs never traps Save look when picking unlocked items', async ({ page }) => {
  const fixture = householdFixture('established');
  fixture.pets[0].cared = 0;
  fixture.lastBackup = Date.now();
  await page.addInitScript(save => localStorage.setItem('shelflife.v4', JSON.stringify(save)), fixture);
  await page.goto('/');
  const pet = page.locator('#cabinet .pet[data-id="qa0"]');
  await pet.click();
  await page.locator('#wdSummary').click();
  await expect(page.locator('#wdSave')).toBeDisabled();

  // Preview locked outfit + matching locked room + locked marking + locked rare aura
  await page.locator('#wdPick-beakmask').click();
  await page.locator('#wdMatchRoom').click();
  await page.locator('#wdTab-mark').click();
  await page.locator('#wdPick-constellation').click();
  await page.locator('#wdTab-aura').click();
  await page.locator('#wdPick-fireflies').click();
  await expect(page.locator('#wdSave')).toBeDisabled();
  await expect(page.locator('#wdSave')).toHaveText('Preview only');

  // Switching to Hats and picking an unlocked hat drops the unsaveable previews and enables Save look
  await page.locator('#wdTab-hat').click();
  await page.locator('#wdPick-stovepipe').click();
  await expect(page.locator('#wdSave')).toBeEnabled();
  await expect(page.locator('#wdSave')).toHaveText('Save look');
  await page.locator('#wdSave').click();
  await expect(pet.locator('.wd-hat')).toHaveCount(1);
  await expect(page.locator('#wdSave')).toBeDisabled();
  await expect(page.locator('#wdSave')).toHaveText('Look saved');
});
