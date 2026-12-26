import { test, expect } from 'playwright/test';
import { householdFixture } from '../household-fixtures.mjs';
import { createFakeSupabase } from '../support/fake-supabase.mjs';
import { attachFakeRealtime } from '../support/fake-shared-live.mjs';
import { socialPlayer, pageSession } from '../support/social-world.mjs';

test.use({ serviceWorkers: 'block', trace: 'off' });

function household(name) {
  const s = householdFixture('established');
  s.settings.theatreOn = false;
  s.lastBackup = Date.now();
  if (s.pets[0]) s.pets[0].name = name;
  return s;
}

async function mountPlayer(context, fake, { snapshot, session = null, path = '/', tag }) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(tag + ' pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(tag + ' console: ' + m.text()); });
  await attachFakeRealtime(page, fake);
  await page.addInitScript(({ s, config, sess, key }) => {
    globalThis.SHELFLIFE_CLOUD_CONFIG = config;
    if (!sessionStorage.getItem(key)) {
      localStorage.setItem('shelflife.v4', JSON.stringify(s));
      if (sess) localStorage.setItem('shelflife.cloud', sess);
      sessionStorage.setItem(key, '1');
    }
  }, { s: snapshot, config: fake.config, sess: session, key: 'live-' + tag });
  await page.route(fake.url + '/**', route => fake.route(route));
  await page.goto(path);
  await expect(page.locator('#cabinet .piece.pet').first()).toBeVisible();
  return { page, errors };
}

test('two players share a parlour live, trigger a Tandem Vigil, ring doorbells, and finish a co-op Seance', async ({ browser }, testInfo) => {
  test.setTimeout(180_000);
  const isMobile = testInfo.project.name.includes('mobile');
  const vp = isMobile ? { width: 390, height: 844 } : { width: 1280, height: 800 };

  const fake = createFakeSupabase();
  const ada = await socialPlayer(fake, 'Ada', household('Mabel'));
  const bea = await socialPlayer(fake, 'Bea', household('Pip'));
  await ada.social.addFriend(bea.code);
  await bea.social.respond(ada.id, true);

  const ctxA = await browser.newContext({ viewport: vp, hasTouch: isMobile });
  const ctxB = await browser.newContext({ viewport: vp, hasTouch: isMobile });
  try {
    const a = await mountPlayer(ctxA, fake, { snapshot: household('Mabel'), session: pageSession(ada), tag: 'ada' });
    const b = await mountPlayer(ctxB, fake, { snapshot: household('Pip'), session: pageSession(bea), tag: 'bea' });

    // Open Friends so social.active() turns on for both players.
    await a.page.locator('#tabFriends').click();
    await expect(a.page.locator('#friendsVeil.open')).toBeVisible();
    await expect(a.page.locator('#friendsSheet .street-windows')).toBeVisible();
    await a.page.locator('#friendsSheet [data-fr="close"]').click();

    await b.page.locator('#tabFriends').click();
    await expect(b.page.locator('#friendsVeil.open')).toBeVisible();
    await expect(b.page.locator('#friendsSheet .street-windows')).toBeVisible();
    await b.page.locator('#friendsSheet [data-fr="close"]').click();

    // Ada switches to Shared Parlour and creates a room.
    await a.page.locator('#shelfModeBar [data-shelf-mode="shared"]').click();
    await a.page.locator('#sharedCabinet [data-sp="create"]').click();
    await expect(a.page.locator('#sharedCabinet .sp-crest')).toBeVisible();
    const code = (await a.page.locator('#sharedParlourControls .sp-code-pill').textContent()).trim();
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);

    // Ada stations her first pet safely in slot 0.
    await a.page.locator('#sharedCabinet .sp-slot[data-sp-slot="0"]').click();
    await a.page.locator('#sharedParlourControls [data-sp="place-pet"]').first().click();
    await expect(a.page.locator('#sharedCabinet .sp-slot[data-sp-slot="0"] .sp-slot-name')).toContainText('Mabel');

    // Bea joins via the parlour code form inside Shared Parlour.
    await b.page.locator('#shelfModeBar [data-shelf-mode="shared"]').click();
    await b.page.locator('#sharedCabinet [data-sp-join-form] input').fill(code);
    await b.page.locator('#sharedCabinet [data-sp-join-form] button').click();
    await expect(b.page.locator('#sharedCabinet .sp-crest')).toBeVisible();

    // Both see live co-presence (2 of 2 in the room).
    await expect(a.page.locator('#sharedCabinet .sp-crest')).toContainText('2 of 2 in the room');
    await expect(b.page.locator('#sharedCabinet .sp-crest')).toContainText('2 of 2 in the room');

    // Ada sends an emote; Bea sees the live bubble.
    await a.page.locator('#sharedParlourControls [data-sp="emote"][data-emote="teacup"]').click();
    await expect(b.page.locator('#sharedCabinet .sp-toast-rail')).toContainText('clinked a teacup');

    // Both tend slot 0 within 45s -> Tandem Vigil banner + claim (+8 souls).
    await a.page.locator('#sharedCabinet .sp-slot[data-sp-slot="0"]').click();
    await a.page.locator('#sharedParlourControls [data-sp="care"][data-kind="food"]').click();
    await b.page.locator('#sharedCabinet .sp-slot[data-sp-slot="0"]').click();
    await b.page.locator('#sharedParlourControls [data-sp="care"][data-kind="fuss"]').click();
    await expect(b.page.locator('#sharedCabinet .sp-vigil-banner')).toBeVisible();
    await b.page.locator('#sharedCabinet [data-sp="claim-vigil"]').click();
    await expect(b.page.locator('#sharedCabinet .sp-vigil-banner')).toHaveCount(0);

    // Confirm zero horizontal overflow at 320px for mobile.
    if (isMobile) {
      await a.page.setViewportSize({ width: 320, height: 700 });
      const overflow = await a.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      await a.page.setViewportSize(vp);
    }

    // Ada returns to My Shelf; Bea opens Friends -> visits Ada's shelf via Street of Windows -> fusses live.
    await a.page.locator('#shelfModeBar [data-shelf-mode="mine"]').click();
    await b.page.locator('#shelfModeBar [data-shelf-mode="mine"]').click();
    await b.page.locator('#tabFriends').click();
    await expect(b.page.locator('#friendsVeil.open')).toBeVisible();
    await b.page.locator('#friendsSheet [data-sx="open-window"][data-user="' + ada.id + '"]').click();
    await expect(b.page.locator('#friendsSheet [data-lv-bell="fuss"]')).toBeVisible();
    await b.page.locator('#friendsSheet [data-lv-bell="fuss"]').click();
    // The fake database lacks server broadcasts. Exercise the polling fallback.
    await expect(a.page.locator('#doorbellBanner')).toBeVisible({ timeout: 18000 });
    await expect(a.page.locator('#doorbellBanner')).toContainText('fussed');
    await a.page.locator('#doorbellBanner [data-bell="dismiss"]').click();
    await b.page.locator('#friendsSheet [data-fr="close"]').click();

    // 1-tap ?parlour=<code> guest arrival into the Shared Parlour.
    const ctxC = await browser.newContext({ viewport: vp, hasTouch: isMobile });
    try {
      const c = await mountPlayer(ctxC, fake, { snapshot: household('Nibs'), path: '/?parlour=' + encodeURIComponent(code), tag: 'guest' });
      await expect(c.page.locator('#doorbellBanner [data-bell="accept-parlour"]')).toBeVisible();
      await c.page.locator('#doorbellBanner [data-bell="accept-parlour"]').click();
      await expect(c.page.locator('#sharedCabinet .sp-crest')).toBeVisible();
      expect(c.errors, 'Guest console/page errors').toEqual([]);
    } finally {
      await ctxC.close().catch(() => {});
    }

    // Two-player Co-op Live Seance from open to finish.
    await b.page.evaluate(() => window.dispatchEvent(new CustomEvent('shelflife:live-play')));
    await expect(b.page.locator('#livePlayVeil.open')).toBeVisible();
    await b.page.locator('#livePlaySheet [data-lp="open"][data-mode="seance_coop"]').click();
    await expect(b.page.locator('#livePlaySheet .lp-stage')).toBeVisible();
    const roomCode = (await b.page.locator('#livePlaySheet .sp-code-pill').textContent()).trim();

    await a.page.evaluate(() => window.dispatchEvent(new CustomEvent('shelflife:live-play')));
    await a.page.locator('#livePlaySheet [data-lp-join-form] input').fill(roomCode);
    await a.page.locator('#livePlaySheet [data-lp-join-form] button').click();
    await expect(a.page.locator('#livePlaySheet .lp-stage')).toContainText('Ada');

    // Step through the Co-op Seance together until finished.
    for (let i = 0; i < 16; i++) {
      const done = await b.page.locator('#livePlaySheet .lp-outcome').isVisible();
      if (done) break;
      const beforeText = await b.page.locator('#livePlaySheet .lp-stage p.hint').textContent();
      const match = beforeText?.match(/\[([^\]]+)\]/);
      const label = match ? match[1] : '';
      const idx = Math.max(0, ['Bone', 'Red Wax', 'Tallow', 'Iron'].indexOf(label));
      const selector = '#livePlaySheet [data-lp-candle="'+idx+'"]:enabled';
      await expect.poll(async()=>await b.page.locator(selector).count()+await a.page.locator(selector).count()).toBe(1);
      const actor=await b.page.locator(selector).count() ? b : a;
      await actor.page.evaluate(n => document.querySelector('#livePlaySheet [data-lp-candle="' + n + '"]')?.click(), idx);
      await b.page.waitForFunction(prev => {
        if (document.querySelector('#livePlaySheet .lp-outcome')) return true;
        return (document.querySelector('#livePlaySheet .lp-stage p.hint')?.textContent || '') !== prev;
      }, beforeText, { timeout: 10_000 });
    }
    await expect(b.page.locator('#livePlaySheet .lp-outcome')).toBeVisible();

    expect(a.errors, 'Ada console/page errors').toEqual([]);
    expect(b.errors, 'Bea console/page errors').toEqual([]);
  } finally {
    await ctxA.close().catch(() => {});
    await ctxB.close().catch(() => {});
  }
});
