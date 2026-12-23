import {test,expect} from 'playwright/test';
import {householdFixture} from '../household-fixtures.mjs';
test.use({serviceWorkers:'block'});
test('follow a three-day lead through real care, a retry, reconstruction, album and reload',async({page},info)=>{
  const now=new Date('2026-12-12T18:00:00Z').getTime();
  const s=householdFixture('established',now);
  s.settings.theatreOn=false;
  await page.clock.setFixedTime(now);
  await page.addInitScript(snapshot=>{
    if(!localStorage.getItem('shelflife.v4'))localStorage.setItem('shelflife.v4',JSON.stringify(snapshot));
  },s);
  async function open(){
    await page.goto('/');
    await page.locator('.tab[data-tab="plots"]').click();
    const folder=page.locator('#correspondenceFolder');
    if(!await folder.evaluate(d=>d.open)){
      const summary=folder.locator(':scope > summary');
      await summary.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await summary.click();
    }
    await expect(folder).toHaveJSProperty('open',true);
    await page.locator('#mysteries').scrollIntoViewIfNeeded();
  }
  await open();
  await page.locator('#msFile').selectOption('frost');
  if(process.env.MYSTERY_SHOT) await page.locator('#mysteries').screenshot({path:info.outputPath('mystery.png'),scale:'css'});
  await page.locator('[data-ms=start]').nth(1).click();
  await page.locator('[data-ms=meet]').click();
  await page.locator('[data-care=fuss]').first().click();
  await page.keyboard.press('Escape');
  await page.locator('[data-ms=answer]').nth(1).click();
  await expect(page.locator('#mysteries')).toContainText('Look again');
  await page.locator('[data-ms=answer]').first().click();
  await expect(page.locator('#mysteries')).toContainText('No deadline');
  await page.clock.setFixedTime(now+86400000);
  await open();
  await page.locator('[data-ms=seal]').click();
  await page.clock.setFixedTime(now+2*86400000);
  await open();
  await page.locator('[data-ms=resolve]').first().click();
  await expect(page.locator('#mysteries')).toContainText('fugitives');
  await open();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('shelflife.v4')));
  expect(saved.mysteries.finds).toHaveLength(1);
  expect(saved.achievements).toContain('mystery-first');
  expect(saved.album.some(x=>x.kind==='mystery')).toBe(true);
});
