import { test as base, expect } from 'playwright/test';
import { householdFixture } from '../household-fixtures.mjs';

// iPhone SE with Safari's toolbars showing: the smallest screen people
// actually play on. Every sheet must let a finger reach its last line, and a
// game's controls must never sit below the fold.
const SAVE_KEY = 'shelflife.v4';
const test = base.extend({
  runtimeErrors: [async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await use(errors);
    expect(errors, 'browser errors').toEqual([]);
  }, { auto: true }]
});
test.use({ viewport: { width: 375, height: 548 } });
// Each check opens several sheets; WebKit on a busy CI runner needs room.
test.describe.configure({ timeout: 90000 });

async function openHousehold(page) {
  const snapshot = householdFixture('established');
  snapshot.settings.theatreOn = false;
  snapshot.lastBackup = Date.now();
  snapshot.mayhem = { souls: 400, lifetime: 400 };
  await page.addInitScript(({ snapshot, key }) => {
    if (!sessionStorage.getItem('shelflife.browser.fixture')) {
      localStorage.setItem(key, JSON.stringify(snapshot));
      sessionStorage.setItem('shelflife.browser.fixture', '1');
    }
  }, { snapshot, key: SAVE_KEY });
  await page.goto('/');
  await expect(page.locator('#cabinet .piece.pet')).toHaveCount(snapshot.pets.length);
}
// Scroll the open sheet the way a finger would: only boxes whose CSS lets
// them scroll (overflow auto or scroll) move; a clipped box stays put. Then
// check the sheet's lowest visible content is on screen. (Wheel events are
// not available in mobile WebKit, so the scrolling is done from the page.)
async function bottomReachable(page, label) {
  const result = await page.evaluate(async () => {
    const veil = document.querySelector('.veil.open');
    const sheet = veil.querySelector('.sheet') || veil;
    // Let the sheet finish sliding up before measuring it.
    await Promise.all(sheet.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    const scrollable = el => /(auto|scroll)/.test(getComputedStyle(el).overflowY);
    for (let pass = 0; pass < 3; pass++) {
      for (const el of [veil, ...veil.querySelectorAll('*')]) if (scrollable(el)) el.scrollTop = el.scrollHeight;
    }
    let lowest = 0, text = '';
    for (const el of sheet.querySelectorAll('button,a,p,li,h3,select,label')) {
      if (el.closest('[hidden],details:not([open]) > :not(summary)')) continue;
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      if (box.bottom > lowest) { lowest = box.bottom; text = el.textContent.trim().slice(0, 40); }
    }
    return { lowest: Math.round(lowest), height: innerHeight, text };
  });
  expect(result.lowest, label + ': "' + result.text + '" is below the fold').toBeLessThanOrEqual(result.height);
}
const close = async page => { await page.keyboard.press('Escape'); await expect(page.locator('.veil.open')).toHaveCount(0); };

test('on a small phone every sheet scrolls to its last line', async ({ page }) => {
  await openHousehold(page);
  const playroom = page.locator('#playroomBtn:visible, #tabPlay:visible').first();

  await playroom.click();
  await bottomReachable(page, 'playroom');
  await close(page);

  await page.locator('#mayhemDesk [data-mh="cabinet"]').click();
  await bottomReachable(page, 'curio cabinet');
  await close(page);

  await page.locator('#mayhemDesk [data-mh="coffin"]').click();
  await bottomReachable(page, 'coffin');
  await close(page);

  await playroom.click();
  await page.locator('#playroomVeil [data-court]').click();
  await bottomReachable(page, 'shelf court');
  await close(page);
});

test('on a small phone the arcade controls stay on screen', async ({ page }) => {
  await openHousehold(page);
  const playroom = page.locator('#playroomBtn:visible, #tabPlay:visible').first();
  for (const game of ['frenzy', 'stack']) {
    await playroom.click();
    await page.locator('#playroomVeil [data-game="' + game + '"]').click();
    await page.locator('#arcadeSheet [data-ar="play"]').click();
    await expect(page.locator('#arcadeSheet [data-ar-field]')).toBeVisible();
    const lowest = await page.evaluate(() => Math.max(...[...document.querySelectorAll('#arcadeSheet button, #arcadeSheet [data-ar-field]')].map(el => el.getBoundingClientRect().bottom)));
    expect(lowest, game + ' controls below the fold').toBeLessThanOrEqual(548);
    await close(page);
  }
});

test('landscape leaves the cabinet usable and care can move directly to the next resident', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await openHousehold(page);
  const rail = await page.locator('.room-nav').boundingBox();
  const cabinet = await page.locator('#cabinet').boundingBox();
  expect(rail.x + rail.width).toBeLessThanOrEqual(cabinet.x);
  const pets = await page.evaluate(() => JSON.parse(localStorage.getItem('shelflife.v4')).pets);
  const lowest = pet => Math.min(...Object.values(pet.needs));
  const target = pets.slice().sort((a,b) => lowest(a) - lowest(b))[0];
  const other = pets.find(p => p.id !== target.id);
  await page.locator('#cabinet [data-id="' + other.id + '"]').click();
  await expect(page.locator('#nextCare')).toContainText(target.name);
  await page.locator('#nextCare').click();
  await expect(page.locator('#cardSheet h2')).toHaveText(target.name);
  await expect(page.locator('#cardSheet [data-care]:focus')).toHaveCount(1);
});

test('puzzles resume after reload, pay once and can be found through More', async ({ page }) => {
  await openHousehold(page);
  await page.locator('#shelfPuzzles').click();
  await expect(page.locator('[data-level]')).toHaveCount(36);
  await page.locator('[data-level="lights1"]').click();
  await page.locator('[data-cell="0"]').click();
  await page.reload();
  await page.locator('#shelfPuzzles').click();
  await page.locator('[data-pz="lights1"]').click();
  await expect(page.locator('#pzMoves')).toHaveText('Moves 1');
  await page.locator('[data-cell="8"]').click();
  await expect(page.locator('.pz-win')).toContainText('+10 souls');
  await expect(page.locator('#mayhemRankUp')).toBeHidden();
  const balance = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).mayhem.souls, SAVE_KEY);
  const earned = await balance();
  await page.locator('[data-pz="lights1"]').click();
  for (const i of [0,8]) await page.locator('[data-cell="' + i + '"]').click();
  await expect(page.locator('.pz-win')).toContainText('Best score');
  expect(await balance()).toBe(earned);
  await close(page);
  await page.locator('#tabMore:visible,#moreBtn:visible').first().click();
  await page.locator('#traySearch').fill('puzzle');
  await expect(page.locator('#trayMatches')).toHaveText('1 result');
  await page.locator('[data-proxy="shelfPuzzles"]').click();
  await page.locator('[data-level="path11"]').click();
  for (const [width,height] of [[320,548],[740,360]]) {
    await page.setViewportSize({width,height});
    await expect(page.locator('[data-pz="hint"]')).toBeInViewport({ratio:0.99});
    await expect(page.locator('.pz-grid')).toBeInViewport({ratio:0.99});
  }
  await page.locator('[data-pz="hint"]').click();
  await page.locator('.pz-grid .suggested').click();
  await expect(page.locator('#pzMoves')).toHaveText('Moves 1');
});
