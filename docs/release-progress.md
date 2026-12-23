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
- [ ] Release build, checkpoint, push and verify production. Record external limitations.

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
- [ ] Behavior and long memories, relationship history, ancestry, group play and milestones.
- [ ] Outfit inventory, earned variations, personal rooms and interactive objects.
- [ ] Branching multi-day stories, seasonal mysteries, rewards, automatic album.
- [ ] Integrate Friends, visits, sharing, economy and privacy.
- [ ] Migration, absence, regression, browser and mobile checks. Review and resolve findings.
- [ ] Build, checkpoint, push, verify deployment, record evidence, roadmap and limitations.

## Direction
Keep the original illustrated cabinet at center. Gloock headings, Karla controls and Caveat
notes, warm brass #f2c083, plum #33203d, dark ink #170f22, paper #f2e9dc, rose #fa908a.
One action above the shelf. Keep optional activities and collection details below it or
inside existing sheets. Respect the player's chosen room, reduced motion and muted audio.
