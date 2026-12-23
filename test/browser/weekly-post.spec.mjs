import { test, expect } from 'playwright/test';
import { householdFixture } from '../household-fixtures.mjs';

async function boot(page, ready) {
  const snapshot = householdFixture('established');
  snapshot.settings.theatreOn = false;
  snapshot.lastBackup = Date.now();
  await page.addInitScript(({snapshot,ready})=>{
    if (localStorage.getItem('shelflife.v4')) return;
    const d = new Date();
    snapshot.life.day = [d.getFullYear(), d.getMonth()+1, d.getDate()].join('-');
    snapshot.life.daily = ready ? ['care','play'] : [];
    // Allow the daily reward to take priority when there is no emergency.
    if (ready) snapshot.mayhem.nextAt = d.getTime()+600000;
    localStorage.setItem('shelflife.v4',JSON.stringify(snapshot));
  }, {snapshot,ready});
  await page.goto('/');
  await expect(page.locator('#weeklyPost')).toBeVisible();
}

test('incomplete stamp tasks open the right activity from the shelf',async({page})=>{
  await boot(page,false);
  await page.click('#weeklyPost summary');
  for (const [name,selector] of [['Care','#cardVeil'],['Play','#playroomVeil'],['Turn over','#mayhemVeil'],['Finish an outing','#lifeVeil']]) {
    await page.locator('#weeklyPost li button').filter({hasText:name}).click();
    await expect(page.locator(selector)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator(selector)).toBeHidden();
  }
});

test('a ready stamp leads to the claim button, credits once, and persists',async({page})=>{
  await boot(page,true);
  await expect(page.locator('#nextStep')).toHaveAttribute('data-step','stamp');
  await page.click('#nextStepGo');
  await expect(page.locator('#postClaim')).toBeFocused();
  const souls=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('shelflife.v4')).mayhem.souls);
  const before=await souls();
  await page.click('#postClaim');
  await expect(page.locator('#postClaim')).toBeDisabled();
  expect(await souls()).toBe(before+5);
  await page.reload();
  await expect(page.locator('#weeklyPost summary')).toContainText('Stamped today');
  await expect(page.locator('#postClaim')).toBeDisabled();
  expect(await souls()).toBe(before+5);
});
