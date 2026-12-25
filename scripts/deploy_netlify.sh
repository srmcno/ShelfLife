#!/usr/bin/env bash
set -euo pipefail

SITE_ID="ecc0962e-cf4a-4d95-ba7c-b0bf6b1836be"
PUBLIC_URL="https://shelflife-game.netlify.app/"

export NEXT_PUBLIC_SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL:-https://wsddmmsddghqxymwsgwt.supabase.co}"
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:-sb_publishable_Ow2VUbObAS3RKnbxLY0Bkw_VtUFIj1N}"
export SHELFLIFE_VAPID_PUBLIC_KEY="${SHELFLIFE_VAPID_PUBLIC_KEY:-BC3OMSSpQWiceBYg3jiVZsUgjoGFeQqi0Ae2g3F2UwNwfnb9kpsiazzwZanmkUb_ljcASvZycArFNdPBPHKOraw}"
export SHELFLIFE_PUBLIC_URL="${SHELFLIFE_PUBLIC_URL:-$PUBLIC_URL}"
export SHELFLIFE_MOVE_FROM="${SHELFLIFE_MOVE_FROM:-https://shelflife-game.vercel.app/,https://srmcno.github.io/ShelfLife/,https://shelf-life-five-ebon.vercel.app/,https://shelf-life-srmcnos-projects.vercel.app/,https://shelf-life-git-main-srmcnos-projects.vercel.app/}"

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Commit or stash changes before deploying so release.json matches HEAD." >&2
  exit 1
fi

trap 'rm -rf dist live-check-results' EXIT

python3 scripts/build_site.py --require-cloud
netlify deploy --prod --no-build --dir=dist --site="$SITE_ID"
EXPECTED_REVISION="$(git rev-parse HEAD)" PAGES_URL="$PUBLIC_URL" node scripts/verify_pages.mjs
