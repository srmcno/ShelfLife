import { test, expect } from 'playwright/test';
import { householdFixture } from '../household-fixtures.mjs';

const savedPet = page => page.evaluate(()=>JSON.parse(localStorage.getItem('shelflife.v4')).pets[0]);

test('quick adoption keeps a selected free outfit through body edits and reload',async({page})=>{
  await page.goto('/');
  await page.locator('[data-arrival="mabel"]').click();
  await expect(page.locator('#quickAdopt')).toHaveText('Meet Mabel');
  await expect(page.locator('#studioOutfits button')).toHaveCount(8);
  await expect(page.locator('[data-starter=coronet]')).toHaveCount(0);
  await page.locator('[data-starter=cap]').click();
  await expect(page.locator('#genMount .wd-wear')).toHaveCount(1);
  await page.locator('#studioIdentityStep').click();
  await expect(page.locator('.studio-identity-portrait .wd-charm')).toHaveCount(1);
  await page.locator('#studioLooks').click();
  await expect(page.locator('[data-starter=cap]')).toHaveAttribute('aria-pressed','true');
  await page.locator('#quickAdopt').click();
  const resident = page.locator('#cabinet .piece.pet').first();
  await expect(resident.locator('.wd-hat')).toHaveCount(1);
  const before = await savedPet(page);
  expect(before.look).toMatchObject({hat:'cap',wear:'sailor',charm:'shell',room:'',furniture:''});
  await resident.click();
  await page.locator('#appearanceBtn').click();
  await expect(page.locator('#studioOutfits')).toBeHidden();
  await expect(page.locator('#genMount .wd-hat')).toHaveCount(1);
  await page.locator('#genNext').click();
  await expect(page.locator('#genMount .wd-wear')).toHaveCount(1);
  await page.locator('#savePet').click();
  await page.reload();
  await expect(resident.locator('.wd-hat')).toHaveCount(1);
  const after = await savedPet(page);
  expect(after.art.creature.body).not.toBe(before.art.creature.body);
  expect(after.look).toEqual(before.look);
  expect(after.id).toBe(before.id);
  expect(after.traits).toEqual(before.traits);
});

test('drawing workbench offers starter outfits without clipping controls, and edits preserve ink',async({page})=>{
  const fixture=householdFixture('established');
  fixture.lastBackup=Date.now();
  const ink=householdFixture('drawing-heavy').pets[0].art;
  fixture.pets[0].art=ink;
  fixture.pets[0].look={hat:'cap',wear:'sailor',mark:'freckles'};
  await page.addInitScript(save=>localStorage.setItem('shelflife.v4',JSON.stringify(save)),fixture);
  await page.goto('/');
  await page.locator('#cabinet .piece.pet').first().click();
  await page.locator('#appearanceBtn').click();
  await expect(page.locator('#drawPreview .wd-mark')).toHaveCount(2);
  await expect(page.locator('#drawPreview .wd-hat')).toHaveCount(1);
  await page.locator('#cancelPet').click();
  expect((await savedPet(page)).art.body).toEqual(ink.body);
  await page.locator('#newPetBtn').click();
  await page.locator('#tabDraw').click();
  await page.locator('[data-starter=toque]').click();
  expect(await page.locator('#studioVeil .sheet').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await page.locator('#tabGenerate').click();
  await expect(page.locator('#genMount .wd-hat')).toHaveCount(1);
});
