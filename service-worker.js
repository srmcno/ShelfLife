// Bump for every release that changes the application shell.
const CACHE_VERSION = 'shelflife-v100';
const CACHE_PREFIX = 'shelflife-';
const SHELL = [
  "./src/engine/weather.js",
  "./css/album.css",
  "./css/diary.css",
  "./css/mysteries.css",
  "./css/wardrobe.css",
  "./src/album-state.js",
  "./src/art/wardrobe.js",
  "./src/content/mysteries.js",
  "./src/engine/household.js",
  "./src/engine/mysteries.js",
  "./src/engine/wardrobe.js",
  "./src/ui/album.js",
  "./src/ui/household.js",
  "./src/ui/mysteries.js",
  "./src/ui/wardrobe.js",
  "./assets/cabinet/brocade.svg",
  "./assets/cabinet/crest.svg",
  "./assets/cabinet/vale.svg",
  "./assets/cabinet/workbench.svg",
  "./css/lamplight.css",
  "./css/post.css",
  "./css/showroom.css",
  "./src/art/lamplight.js",
  "./src/audio/lamplight.js",
  "./src/content/shop.js",
  "./src/engine/weekly-post.js",
  "./src/ui/device-counts.js",
  "./src/ui/showroom.js",
  "./src/ui/weekly-post.js",
  "./move.html",
  "./src/move.js",
  "./src/move-page.js",
  "./src/delete-account.js",
  "./src/ui/install.js",
  "./src/ui/signin.js",
  "./src/access.js",
  "./src/esc.js",
  "./src/scheduler.js",
  "./src/ui/drag-state.js",
  "./src/engine/memory-log.js",
  "./src/engine/grudges.js",
  "./src/ui/store.js",
  "./src/gazette-state.js",
  "./src/ui/gazette.js",
  "./src/ui/discovery.js",
  "./src/ui/parlour.js",
  "./src/content/parlour.js",
  "./src/content/gazette.js",
  "./src/ui/verdict-card.js",
  "./src/ui/weekly-case.js",
  "./src/engine/weekly.js",
  "./src/cloud/push.js",
  "./src/ui/push.js",
  "./css/signin.css",
  "./css/gazette.css",
  "./css/weekly.css",
  "./css/discovery.css",
  "./css/parlour.css",
  "./css/push.css",
  "./src/move-config.js",
  "./src/move-gate.js",
  "./src/cloud/config.js",
  "./src/cloud/deployment-config.js",
  "./src/cloud/client.js",
  "./src/cloud/sync.js",
  "./src/cloud/index.js",
  "./src/cloud/social.js",
  "./src/cloud/inbox.js",
  "./src/ui/social-inbox.js",
  "./src/ui/cloud.js",
  "./css/cloud.css",
  "./css/pages.css",
  "./src/ui/friends.js",
  "./css/social.css",
  "./src/cloud/kin.js",
  "./src/kin-state.js",
  "./src/content/kin.js",
  "./src/engine/kin.js",
  "./src/engine/kin-letters.js",
  "./src/art/kin-art.js",
  "./src/ui/kin.js",
  "./src/ui/kin-card.js",
  "./css/kin.css",
  "./src/content/mayhem.js",
  "./src/content/emergencies-extra.js",
  "./src/mayhem-state.js",
  "./src/engine/mayhem.js",
  "./src/ui/mayhem.js",
  "./src/art/mayhem-glyphs.js",
  "./css/mayhem.css",
  "./css/atmosphere.css",
  "./css/games.css",
  "./css/court.css",
  "./src/almanac-state.js",
  "./src/content/almanac.js",
  "./src/content/collections.js",
  "./src/content/legacy.js",
  "./src/content/returns.js",
  "./src/engine/almanac.js",
  "./src/engine/claimables.js",
  "./src/engine/collections.js",
  "./src/engine/legacy.js",
  "./src/engine/returns.js",
  "./src/engine/streaks.js",
  "./src/art/almanac-art.js",
  "./src/content/nudges.js",
  "./src/ui/almanac.js",
  "./src/ui/collections.js",
  "./src/ui/returns.js",
  "./src/ui/retention-kit.js",
  "./src/ui/nudge-settings.js",
  "./css/almanac.css",
  "./src/cloud/feedback.js",
  "./src/version.js",
  "./src/clock.js",
  "./src/errors.js",
  "./src/tester-state.js",
  "./src/diagnostics.js",
  "./src/content/tester-notes.js",
  "./src/ui/testers.js",
  "./src/ui/feedback.js",
  "./src/ui/whats-new.js",
  "./src/ui/tester-panel.js",
  "./css/testers.css",
  "./src/content/court.js",
  "./src/content/court-twists-a.js",
  "./src/engine/court.js",
  "./src/court-state.js",
  "./src/ui/court.js",
  "./src/art/court-cast.js",
  "./src/art/court-hallway.js",
  "./src/art/court-dress.js",
  "./src/content/court-twists.js",
  "./src/content/court-twists-b.js",
  "./src/content/court-bonus.js",
  "./src/content/court-career.js",
  "./src/engine/court-twists.js",
  "./src/engine/court-traits.js",
  "./src/engine/court-notes.js",
  "./src/engine/court-objection.js",
  "./src/engine/court-career.js",
  "./src/engine/court-achievements.js",
  "./src/engine/court-joint.js",
  "./src/engine/court-guests.js",
  "./src/content/court-joint.js",
  "./src/ui/court-joint.js",
  "./src/cloud/hearings.js",
  "./src/content/arcade.js",
  "./src/engine/accomplices.js",
  "./src/engine/arcade.js",
  "./src/engine/daily.js",
  "./src/notify.js",
  "./src/native.js",
  "./src/native-billing.js",
  "./src/engine/seasons.js",
  "./src/content/seasons.js",
  "./src/content/daily.js",
  "./src/arcade-state.js",
  "./src/ui/arcade.js",
  "./src/art/arcade-art.js",
  "./src/audio/arcade-audio.js",
  "./src/ui/arcade-fx.js",
  "./src/ui/arcade-games.js",
  "./src/mastery-state.js",
  "./src/household-echoes.js",
  "./css/room.css",
  "./css/paperwork.css",
  "./src/paperwork-state.js",
  "./src/art/expedition-stage.js",
  "./src/art/escapade-stage.js",
  "./src/content/escapades.js",
  "./src/content/escapades-legacy.js",
  "./src/escapade-state.js",
  "./src/engine/escapades.js",
  "./src/art/keepsakes.js",
  "./src/ui/escapades.js",
  "./css/escapades.css",
  "./src/content/arrivals.js",
  "./src/ui/arrival.js",
  "./css/home.css",
  "./css/playroom.css",
  "./css/puzzles.css",
  "./src/ui/puzzles.js",
  "./src/engine/puzzles.js",
  "./src/engine/welcome.js",
  "./src/ui/welcome.js",
  "./src/engine/guide.js",
  "./src/engine/nextstep.js",
  "./src/ui/nextstep.js",
  "./src/ui/nextstep-extras.js",
  "./src/ui/social-registry.js",
  "./src/content/coven.js",
  "./src/content/magnets.js",
  "./src/coven-state.js",
  "./src/engine/coven.js",
  "./src/cloud/coven.js",
  "./src/art/coven-art.js",
  "./src/ui/magnets.js",
  "./src/ui/coven.js",
  "./css/coven.css",
  "./src/content/mischief.js",
  "./src/mischief-state.js",
  "./src/engine/mischief.js",
  "./src/cloud/mischief.js",
  "./src/ui/mischief.js",
  "./src/ui/mischief-ghost.js",
  "./css/mischief.css",
  "./src/coop-state.js",
  "./src/reward-state.js",
  "./src/content/coop.js",
  "./src/engine/coop.js",
  "./src/engine/coop-money.js",
  "./src/engine/duel.js",
  "./src/cloud/coop.js",
  "./src/ui/coop.js",
  "./src/ui/coop-hire.js",
  "./src/ui/duel-run.js",
  "./css/coop.css",
  "./src/cloud/postbox.js",
  "./src/cloud/shelf-extras.js",
  "./src/content/postbox.js",
  "./src/engine/visits.js",
  "./src/visits-state.js",
  "./src/ui/postbox.js",
  "./src/ui/social-court.js",
  "./src/ui/guests.js",
  "./css/postbox.css",
  "./src/ui/glossary.js",
  "./src/ui/stars.js",
  "./src/ui/calm.js",
  "./css/guide.css",
  "./css/polish.css",
  "./src/engine/resident-memory.js",
  "./src/trade-state.js",
  "./src/content/trades.js",
  "./src/engine/trades.js",
  "./src/cloud/trades.js",
  "./src/cloud/trade-sync.js",
  "./src/ui/trades.js",
  "./css/trades.css",
  "./src/content/resident-life.js",
  "./src/content/pair-sagas.js",
  "./src/engine/pair-sagas.js",
  "./src/engine/shelf-combos.js",
  "./src/content/parlour-live.js",
  "./src/cloud/realtime.js",
  "./src/cloud/shared-shelf.js",
  "./src/ui/shared-shelf.js",
  "./src/ui/live-doorbell.js",
  "./src/ui/live-play.js",
  "./css/shared-shelf.css",
  "./css/live-play.css",
  "./src/content/project-encounters.js",
  "./css/household.css",
  "./src/theatre-state.js",
  "./src/content/shelf-theatre.js",
  "./src/engine/shelf-theatre.js",
  "./src/art/shelf-theatre.js",
  "./src/ui/shelf-theatre.js",
  "./src/ui/theatre-visibility.js",
  "./css/shelf-theatre.css",
  "./css/theatre-controls.css",
  "./css/fx.css",
  "./src/ui/fx.js",
  "./src/ui/effects-model.js",
  "./src/ui/celebrate.js",
  "./src/art/empty-art.js",
  "./css/controls.css",
  "./src/engine/creation.js",
  "./css/character.css",
  "./src/backup.js",
  "./src/ui/backup.js",
  "./",
  "./index.html",
  "./privacy.html",
  "./delete-account.html",
  "./manifest.webmanifest",
  "./css/fonts.css",
  "./css/style.css",
  "./src/art/anatomy.js",
  "./src/art/animator.js",
  "./src/art/creatures.js",
  "./src/art/storybook.js",
  "./src/art/stage-art.js",
  "./assets/stages/house.webp",
  "./assets/stages/theatre.webp",
  "./src/art/plush.js",
  "./src/art/bestiary.js",
  "./src/art/ink-parts.js",
  "./src/art/ink-finish.js",
  "./src/art/drawing.js",
  "./src/art/joints.js",
  "./src/art/sprite.js",
  "./src/art/stamps.js",
  "./src/art/studio.js",
  "./src/art/studio-model.js",
  "./src/audio/narrator.js",
  "./src/audio/sound.js",
  "./src/content/bubbles.js",
  "./src/content/care.js",
  "./src/content/copy.js",
  "./src/content/decor.js",
  "./src/content/dialogue.js",
  "./src/content/observations.js",
  "./src/content/feuds.js",
  "./src/content/inner.js",
  "./src/content/postcards.js",
  "./src/content/props.js",
  "./src/content/schemes.js",
  "./src/content/stories.js",
  "./src/content/omens-extra.js",
  "./src/content/chores-extra.js",
  "./src/content/cases-extra.js",
  "./src/content/ambient-extra.js",
  "./src/content/traits.js",
  "./src/engine/achievements.js",
  "./src/engine/behavior.js",
  "./src/engine/care.js",
  "./src/engine/stories.js",
  "./src/engine/personality.js",
  "./src/engine/dialogue.js",
  "./src/engine/observations.js",
  "./src/engine/loop.js",
  "./src/engine/schemes.js",
  "./src/engine/tick.js",
  "./src/engine/unlocks.js",
  "./src/main.js",
  "./src/ui/updates.js",
  "./src/life-state.js",
  "./src/engine/life.js",
  "./src/content/life.js",
  "./src/content/projects.js",
  "./src/ui/life.js",
  "./src/ui/expeditions.js",
  "./src/art/household-scene.js",
  "./src/content/scenes.js",
  "./src/art/curios.js",
  "./css/life.css",
  "./css/expeditions.css",
  "./css/phone.css",
  "./css/game-shell.css",
  "./css/animation.css",
  "./css/scenes.css",
  "./src/state.js",
  "./src/ui/card.js",
  "./src/ui/playroom.js",
  "./src/ui/stories.js",
  "./src/ui/decorUI.js",
  "./src/ui/dialogs.js",
  "./src/ui/drag.js",
  "./src/ui/nav.js",
  "./src/ui/postcard.js",
  "./src/ui/render.js",
  "./src/ui/effects.js",
  "./src/ui/schemes.js",
  "./src/ui/toast.js",
  "./assets/fonts/caveat-500-normal.woff2",
  "./assets/fonts/caveat-600-normal.woff2",
  "./assets/fonts/gloock-400-normal.woff2",
  "./assets/fonts/karla-400-italic.woff2",
  "./assets/fonts/karla-400-normal.woff2",
  "./assets/fonts/karla-600-normal.woff2",
  "./assets/fonts/karla-700-normal.woff2",
  "./icons/icon.svg",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png"
];
// Every installed asset must also be eligible for offline delivery. Keeping
// this tied to the manifest prevents new illustration folders being missed.
const SHELL_URLS = new Set(SHELL.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_VERSION).then(cache => cache.addAll(SHELL.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  // Respect other apps on the same origin and leave third-party requests alone.
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      !url.href.startsWith(self.registration.scope)) return;
  // Account callbacks and invitation links must never become cache keys.
  // They use the clean shell if the device loses its connection.
  const hasQuery = !!url.search;
  const navigation = request.mode === 'navigate';
  const code = /\.(js|css|html|webmanifest)$/i.test(url.pathname) || navigation || url.pathname.endsWith('/');
  const config = /\/src\/(cloud\/deployment-config|move-config)\.js$/i.test(url.pathname);
  const installed = SHELL_URLS.has(url.origin + url.pathname);
  if (!code && !installed) return;
  const tagged = url.searchParams.has('sl') && /\.(js|css)$/i.test(url.pathname);
  const matches = url.search === '?sl=' + CACHE_VERSION.slice(CACHE_PREFIX.length);
  // A deployment can precede activation by an entire visit. Never answer
  // a request for a new module with a different release from this cache.
  if (tagged && !matches) {
    event.respondWith(fetch(request, { cache: 'no-store' }).catch(() =>
      new Response('Reconnect to load this edition.', { status: 503 })));
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const relative = url.pathname.slice(new URL(self.registration.scope).pathname.length);
    const page = navigation && (relative === 'privacy' || relative === 'delete-account');
    const cached = await cache.match(request, { ignoreSearch: true }) ||
      (page ? await cache.match('./' + relative + '.html') : undefined);
    if (cached && (!code || (installed && !config && !navigation && (!hasQuery || matches)))) return cached;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(request, { signal: controller.signal, cache: navigation ? 'no-store' : (code ? 'no-cache' : 'default') });
      if (response.ok) {
        // The install owns the HTML and its matching modules. Do not mix
        // a later online document into the previous offline edition.
        if (!hasQuery && !navigation && !installed) event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
        return response;
      }
      return cached || response;
    } catch {
      return cached || (navigation && await cache.match('./index.html')) ||
        new Response('Shelf Life could not load this file. Reconnect and try again.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    } finally { clearTimeout(timeout); }
  })());
});

self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data?.json() || {}; } catch { /* Use the ordinary postbox notice. */ }
  const body = typeof payload.body === 'string' ? payload.body.slice(0, 160) : 'Something arrived in your postbox.';
  event.waitUntil(self.registration.showNotification('Shelf Life', {
    body, icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: 'shelflife-postbox'
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL('./?open=postbox', self.registration.scope).href;
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // Only the game itself, never the privacy, account or moving pages.
    const existing = windows.find(client => { const path = new URL(client.url).pathname; return client.url.startsWith(self.registration.scope) && (path.endsWith('/') || path.endsWith('/index.html')); });
    try {
      if (!existing) throw new Error('no open game');
      existing.postMessage({ type: 'shelflife-open-postbox' });
      await existing.focus();
    } catch {
      await self.clients.openWindow(target);
    }
  })());
});
