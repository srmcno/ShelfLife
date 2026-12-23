# Shelf Life release log

Starting point checked on 2026-12-22. GitHub and local mobile/1.3.0 agree at 96e7785.
Production 188151e differs only in tests and documentation. Keep main and the old releases
recoverable. Supabase has nine accounts, eight testers, zero orders at baseline.

## 1.4.0 · Presentation
- [x] Audit current versions, backend and player access. Work on release/1.4.0.
- [x] Moonlit cabinet, responsive controls, illustrated scenery, animation, audio and motion settings.
- [x] First decision, daily/weekly rewards, invitations, postcards, voluntary device-only counts.
- [x] Shop previews, friend designs, 84 styles, Founder art and $5 upgrade.
- [x] Harden billing, preserve tester access and test account/sync behavior.
- [x] Targeted regressions, mobile screenshots, independent review and fixes.
- [x] Release build, checkpoint, push and verify production. Record external limitations.
  GitHub v1.4.0 = 404a21e. Netlify deployment 6b2b385de6197f018f2f108d served this revision.
  The same revision on Vercel transferred a disposable three-resident household to Netlify.
  Both that test and the new-player test passed on live mobile Chromium and WebKit.
  Supabase site URL verified on Netlify. Android debug APK and unsigned app bundle built,
  and both mobile platforms synced. No Xcode app or physical device testing.

### Evidence and operational limits

- The store displays 84 extra options derived from the content definitions. The three prices
  and price metadata exist on Shelf Life Stripe and their IDs are configured on Supabase.
  Migration 0018 and the Netlify-only checkout handler are deployed. Service-role writes
  are restricted. The eight tester records, nine users and zero orders remained intact.
- Reviewed cloud ownership and checkout deletion races independently. Fixed recovery across
  accounts and stale or orphaned sessions. Local PostgreSQL and signed offline Stripe
  fixtures passed. No real cards. Hosted sandbox, private activation and actual delivery
  of sign-in email remain unverified. Apple and Google are disabled at the provider.
- Verified phone onboarding, care, emergencies, every Playroom game in the first-session
  suite, shop previews, tester and purchaser states, settings and invitations in Chromium
  and WebKit. Cloud and Friends used synthetic accounts. Removed a redundant worker
  update racing reload on WebKit and retested Calm mode and worker upgrades.
- The built game loaded a 1.3 fixture, retained residents, props and balance offline and
  stayed within 390 CSS pixels. One local Chromium sample used 8.7 MB of JS heap before
  four shop opens and 9.1 MB after collection. This is a smoke check, not a device benchmark.
- Production moved to Netlify Personal at the owner's request. Serve only dist with the
  headers from netlify.toml. Keep the old Vercel address for migration. A release is
  published manually from the tested commit. Playable deploys are separate from checkout.

## 1.5.0 · Living residents
- [x] Behavior and long memories, relationship history, ancestry, group play and milestones.
- [x] Outfit inventory, earned variations, personal rooms and interactive objects.
- [x] Branching multi-day stories, seasonal mysteries, rewards, automatic album.
- [x] Integrate Friends, visits, sharing, economy and privacy.
- [x] Migration, absence, regression, browser and mobile checks. Review and resolve findings.
- [x] Build, checkpoint, push, verify deployment, record evidence, roadmap and limitations.

### Production

Netlify deploy 6b2b3ea29fcff22b873754f1 served GitHub v1.5.0 at d803c3c.
A running Chromium 1.4 install updated in place on the production site, preserving a
guest's resident, portrait and room, and reopened offline. Mobile Chromium and WebKit
verified new games and three-resident transfers from Vercel. Keep Vercel for migration.
Two disposable anonymous Supabase players verified automatic saves, free entitlements,
visits, wardrobe, publishing and removing one moment, gifting and blocking. Both were
deleted. A final count confirmed nine accounts, eight testers and zero orders.
The Android 10500 debug APK and unsigned bundle built and both native projects synced.
Signing, device testing and Xcode archive remain open. The 1.5.0-r2 checkpoint addresses
voice control matching for the wordmark, balance and first resident choices.
Axe checks for WCAG 2 A and AA and 2.1 A and AA rules returned no violations on eleven
sampled views with reduced motion. They covered arrivals, shelf, shop, wardrobe, album,
account creation, household choice, More, a group picture, postcards and mysteries.
This does not replace a manual screen reader or device accessibility review.
The 1.5.0-r3 checkpoint also resolves Netlify's shortened Privacy and Delete account
URLs offline from the installed HTML files. No account changes are sent offline.

### Verification record

- Upgraded a synthetic save created in 96e7785 through the 1.4 build into 1.5 in Chromium
  and WebKit. All three residents, three props and balance survived. A new outfit persisted
  after reload, including offline in Chromium. Checked 390×844, 740×360 and 820×1100.
  Over six shop openings in Chromium after garbage collection, listeners and DOM nodes
  held at 468 and 8,374. JS heap went from 9.56 MB after one open to 9.67 MB after six.
- Independent review found cross-device sharing, visit clothing, sandbox mode and
  full-household progression issues. Fixed the stale device hash, sharing during conflicts,
  visit serialization, public trip captions, gift recipient selection and full-cabinet proof.
  WebKit and Chromium played the three-day case, group decisions, wardrobe and album.
- All 48 concurrent PostgreSQL checks ran with an isolated local server, including webhook
  retries and double checkout. Signed synthetic events passed in production and test modes.
  Sandbox SQL tests ran separately. Production remains live-mode only, gated on private
  activation. No provider sandbox purchase or live charge. See [billing](browser-store.md).
- The full Node run identified four failures, all fixed and confirmed in focused reruns.
  The mobile matrix passed 97 cases directly and both gift tests after the fix. Three
  engine-specific checks ran on their intended browser instead. Chromium and Firefox
  verified cloud conflict resolution and friend visits against a synthetic backend.
  Fixed a candle halo extending beyond the viewport at 320 px. Firefox passed all five
  focused checks including audio resume. Mobile Chromium and WebKit verified cancellation,
  the $5 upgrade, one pending order, restore and revocation with an isolated fake provider.
- [Economy, album limits and future seasons](living-residents.md).

### 1.5.0-r4 · Follow-up checks

- [x] Choose an outfit in the studio and preview it while drawing or editing. Apply the matching
  room separately. Three new markings can be earned in play. Confirmed the creation and
  wardrobe paths in Chromium and WebKit. Checked learned gestures, gaze, turn-taking and
  reduced motion in both engines.
- [x] Link incomplete stamp activities to care, Play, the omen and outings. Direct ready players
  to the claim button after urgent events. Checked the priority, focus, payout and reload.
- [x] Keep a guest's shop selection for one return from sign-in, using only catalog choices.
  Verified a simulated email login and reload kept the preview locked with no checkout.
  Account deletion now warns that purchases cannot be restored afterwards.
- [x] Independent review and fixes. Tie deletion to the confirmed account through asynchronous
  cleanup. In Chromium and Firefox a sign-out from another tab invalidated the confirmation.
  Synthetic session swaps also covered a delayed deletion response. On mobile Chromium and
  WebKit, invitation review, decline, replacement links, pasted links after an account
  switch and referral retry all used a simulated backend. A link alone cannot enable Friends.
- [x] Applied Supabase migration 0019 after isolated PostgreSQL checks. Confirmed all three
  updated functions restrict execution to signed-in accounts, with the original eight testers,
  nine users and zero orders intact. Blocked pairs are hidden, other nonfriends see no
  progress and friends see up to three days. Verified simultaneous registrations and
  claims, repeated migrations and preservation of prior rewards locally.
- [x] Android 16 ARM64 emulator. Installed the 10400 APK, adopted Mabel and chose Midnight.
  Upgraded in place to 10500 in airplane mode. The same resident, room and five souls survived.
  Used the wardrobe and telescope, pressed Back, rotated the screen and restarted the emulator
  offline. Mabel retained the outfit and discovery. The first software renderer left stale tiles
  after scrolling. The host renderer showed a clean card. Physical Android and iOS checks remain open.
- [x] Focused automated accessibility checks at 360 px for creation, wardrobe, weekly post,
  invitations, Friends and account deletion. Fixed the label for a plotting resident with
  needs, then checked visible initials, glossary focus and phone layout on both mobile engines.

## Direction
Keep the original illustrated cabinet at center. Gloock headings, Karla controls and Caveat
notes, warm brass #f2c083, plum #33203d, dark ink #170f22, paper #f2e9dc, rose #fa908a.
One action above the shelf. Keep optional activities and collection details below it or
inside existing sheets. Respect the player's chosen room, reduced motion and muted audio.
