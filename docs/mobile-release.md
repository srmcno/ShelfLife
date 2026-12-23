# Shelf Life 1.4.0 mobile release checks

## Accounts

Keep the transfer page on the former Vercel address for returning guests. A new browser origin
requires a fresh sign-in to the same Supabase project. The build uses the existing public configuration. Follow
[managed hosting](managed-hosting.md) for isolated staging.

1. In Supabase Authentication, use `https://shelflife-game.netlify.app/` as the production site.
   Allow the web return URL and `io.github.srmcno.shelflife://auth/callback` for both apps.
   Use separate staging URLs and provider clients when testing. Avoid wildcard host access.
2. Register `https://wsddmmsddghqxymwsgwt.supabase.co/auth/v1/callback` as the production
   provider callback in [Google](https://supabase.com/docs/guides/auth/social-login/auth-google)
   and [Apple](https://supabase.com/docs/guides/auth/social-login/auth-apple). Configure the Google
   web client and Apple Services ID with the corresponding secrets in the Supabase provider settings.
   Keep provider credentials out of the repository and mobile packages. Schedule Apple secret
   rotation before expiry. Enable each provider only once its callback is ready.
3. Check [SMTP delivery](https://supabase.com/docs/guides/auth/auth-smtp) to a non-team address.
   The templates for signup, sign-in and adding email to a guest need a numeric `{{ .Token }}`.
   Leave email confirmation enabled. Test expired and resent codes, guest linking, existing-account
   conflicts, a cancelled provider return, loss of connectivity, retries and deletion.
4. Use two staging accounts and two devices. Confirm guest progress uploads on signup, adoption
   after signup also syncs, and a fresh device restores the expected residents, puzzle progress and
   balance. Test invitations, pinning, per-friend post, blocking, reports and a shared game. Confirm
   one account cannot see another account’s pins. Verify provider redirects after a cold launch and
   a warm return following the [deep link guide](https://supabase.com/docs/guides/auth/native-mobile-deep-linking).

## Packaging

- Build the Android test APK with `npm run android:apk`. Use a spare device or emulator for local
  builds. A different signing identity cannot upgrade the rolling GitHub APK. Preserve existing
  installations and back up the shelf before changing editions.
- Run `npm run android:bundle` with the release signing workflow for Play. Verify the upload
  signature and version code. A locally built unsigned AAB is for inspection only.
- Run `npm run ios:sync` and `npm run ios:open`. Resolve Swift packages, select the signing team
  and archive in Xcode. Run on an iPhone and iPad before distributing through TestFlight.
- On hardware check offline relaunch, safe areas, keyboard dismissal, rotation, pause/resume,
  system Back, audio, notifications, approximate location consent, sharing, backup and restore.
  Reconcile privacy manifests, store disclosures and support links with the enabled services.
- Check the deployed revision in `release.json` and verify that the installed web app takes the
  update without losing a guest save. Retain the previous deploy for rollback.
