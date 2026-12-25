import { anatomyOf, capabilitiesOf } from './behavior.js';

/* ================= RESIDENT ACCOMPLICE PERKS =================
   Connects who a resident is (anatomy, stats, traits) to how Free Play and
   Adventure activities feel. Always disabled in ranked Daily Challenges and
   Friend Duels so competitive rules remain identical for everyone. */

function hasTrait(pet, id) {
  return Array.isArray(pet?.traits) && pet.traits.includes(id);
}

function stat(pet, name) {
  const v = pet?.stats?.[name];
  return Number.isFinite(v) ? v : 0;
}

function hasThirdEye(pet) {
  const c = pet?.art?.creature;
  if (!c) return false;
  return c.eye === 'third' || c.eyes === 'third' || c.eyeCount === 3 || c.extraEye === true ||
    /third|cyclops|many/i.test(String(c.eye || c.eyes || ''));
}

export function accomplicePerks(pet, gameId, { ranked = false } = {}) {
  const empty = { active: false, ranked: !!ranked, badges: [] };
  if (ranked || !pet) return empty;
  const anat = anatomyOf(pet);
  const cap = capabilitiesOf(pet);
  const badges = [];
  const p = { active: true, ranked: false, badges };

  if (gameId === 'frenzy') {
    if (cap.fly || anat.hasWings) {
      p.flutterLunge = true;
      badges.push({ id: 'wings', label: 'Wings', tip: 'Quick flutter-lunge across lanes' });
    }
    if (stat(pet, 'cute') >= 7) {
      p.reachMult = 1.15;
      badges.push({ id: 'cute', label: 'Cute 7+', tip: 'Wider snack pickup radius (+15%)' });
    }
    if (stat(pet, 'damp') >= 7) {
      p.dampShield = true;
      badges.push({ id: 'damp', label: 'Damp 7+', tip: 'First soap/holy hit sputters harmlessly' });
    }
  } else if (gameId === 'stack') {
    if (anat.hasWings || anat.hasTentacles) {
      p.nudgeEvery = 5;
      p.perfectMult = 1.35;
      badges.push({ id: 'steady', label: anat.hasWings ? 'Wings' : 'Tentacles', tip: 'Every 5th drop nudges borderline cuts straight' });
    }
    if (stat(pet, 'menace') >= 7) {
      p.fuseMult = 1.25;
      p.speedMult = 0.94;
      badges.push({ id: 'menace', label: 'Menace 7+', tip: 'Undertaker moves a touch more carefully' });
    }
  } else if (gameId === 'seance') {
    if (stat(pet, 'mystique') >= 7) {
      p.windowMult = 1.15;
      badges.push({ id: 'mystique', label: 'Mystique 7+', tip: 'Wider rhythm window (+15%)' });
    }
    if (stat(pet, 'mystique') >= 7 || hasThirdEye(pet)) {
      p.glintOpening = true;
      badges.push({ id: 'thirdeye', label: hasThirdEye(pet) ? 'Third Eye' : 'Second Sight', tip: 'Glints on the opening note of 7+ sequences' });
    }
  } else if (gameId === 'whack') {
    if (stat(pet, 'menace') >= 7) {
      p.lifeMult = 1.15;
      badges.push({ id: 'menace', label: 'Menace 7+', tip: 'Hands linger 15% longer in fear' });
    }
    if (stat(pet, 'cute') >= 7) {
      p.widowSparkle = true;
      badges.push({ id: 'cute', label: 'Cute 7+', tip: 'Warning sparkle before tapping the widow' });
    }
  } else if (gameId === 'puzzles' || gameId === 'lights' || gameId === 'pairs' || gameId === 'path') {
    if (stat(pet, 'mystique') >= 7 && (gameId === 'puzzles' || gameId === 'pairs')) {
      p.freeNudge = 'pairs';
      p.nudgeLabel = 'Peek (Mystique)';
      badges.push({ id: 'mystique', label: 'Mystique 7+', tip: '1 free peek in Curio Pairs without losing 3★' });
    }
    if ((hasTrait(pet, 'thief') || anat.hasArms) && (gameId === 'puzzles' || gameId === 'path')) {
      p.freeNudge = p.freeNudge || 'path';
      if (!p.nudgeLabel) p.nudgeLabel = 'Scout 2 stones';
      badges.push({ id: 'thief', label: hasTrait(pet, 'thief') ? 'Thief' : 'Handy', tip: '1 free 2-stone trail scout without losing 3★' });
    }
    if (stat(pet, 'menace') >= 7 && (gameId === 'puzzles' || gameId === 'lights')) {
      p.freeNudge = p.freeNudge || 'lights';
      if (!p.nudgeLabel) p.nudgeLabel = 'Intimidate wick';
      badges.push({ id: 'menace', label: 'Menace 7+', tip: '1 free candle nudge without losing 3★' });
    }
    // Single-kind puzzle requests return whether this pet can nudge that board.
    if (gameId !== 'puzzles' && p.freeNudge !== gameId) p.freeNudge = '';
  }

  return p;
}

export function perkBadgesHTML(perks, esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])) {
  if (perks?.ranked) return '<span class="perk-row ranked"><em class="perk-chip is-ranked">Standard rules · perks off</em></span>';
  if (!perks?.badges?.length) return '';
  return '<span class="perk-row">' + perks.badges.map(b =>
    '<em class="perk-chip" title="' + esc(b.tip) + '"><b>' + esc(b.label) + '</b> ' + esc(b.tip) + '</em>'
  ).join('') + '</span>';
}
