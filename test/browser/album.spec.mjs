import {test,expect} from 'playwright/test';
import { householdFixture } from '../household-fixtures.mjs';
import { recordScene } from '../../src/engine/life.js';
import { sets,equip } from '../../src/engine/wardrobe.js';

test('a guest can pin an illustrated group photo and make a postcard after reload',async({page},info)=>{
  const s=householdFixture('established');
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  s.pets.forEach((pet,i)=>equip(s,pet,sets[i]));
  recordScene(s,'household','A three-way truce','They all shook hands. One was borrowed.',s.pets.map(p=>p.id));
  await page.addInitScript(snapshot=>{
    if(!localStorage.getItem('shelflife.v4'))localStorage.setItem('shelflife.v4',JSON.stringify(snapshot));
  },s);
  await page.goto('/');
  async function album(){
    await page.locator('#tabMore:visible,#moreBtn:visible').first().click();
    await page.locator('#museumBtn').click();
    await expect(page.locator('.album-stage .sprite')).toHaveCount(3);
  }
  await album();
  await expect(page.locator('[data-album=show]')).toHaveCount(0);
  await page.locator('[data-album=pin]').click();
  await page.reload();await album();
  await expect(page.locator('[data-album=pin]')).toHaveAttribute('aria-pressed','true');
  await page.screenshot({path:info.outputPath('memory.png'),scale:'css'});
  await page.locator('[data-album=postcard]').click();
  await expect(page.locator('#postcardMeta')).toHaveText('A three-way truce');
  await expect(page.locator('#postcardSave')).toBeEnabled();
  await expect.poll(()=>page.locator('#postcardImg').evaluate(im=>im.naturalWidth)).toBe(1080);
  await page.screenshot({path:info.outputPath('portrait.png'),scale:'css'});
  expect(errors).toEqual([]);
});
