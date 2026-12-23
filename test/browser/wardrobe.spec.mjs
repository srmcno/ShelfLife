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
