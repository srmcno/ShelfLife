import { glyph as baseGlyph, GLYPH_NAMES } from './mayhem-glyphs.js';

/* Art for the arcade. Everything is drawn here as SVG strings so the games
   stay offline and dependency free.

   Colour comes from CSS custom properties set on the playfield from the chosen
   arena (content/arcade.js ARCADE_THEMES): --ar-sky-a, --ar-sky-b, --ar-ground,
   --ar-glow, --ar-fog and --ar-star. Switching arena changes the variables
   and nothing else, so one set of scenes covers every arena.

   The scenes are layers. Each layer is its own SVG so the stylesheet can drift
   or sway one layer without repainting the others, and none of them use
   filters: every effect is a gradient, an opacity or a transform. */

const S = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const F = 'fill="currentColor" fill-opacity=".16"';
const E = 'fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity=".64"';

/* Line glyphs drawn for the arcade, in the same 48 unit style as the curios.
   They replace the stand-ins the games used before (soap was a sun, the trap
   was a nail, the coffin was a flat hexagon). */
const GLYPHS = {
  casket: `<path ${S} ${F} d="M17 4h14l9 12-6 28H14L8 16z"/><path ${S} d="M20 11h8l5 7-3 20H18l-3-20z"/><path ${S} d="M24 17v14M19 22h10"/><path ${E} d="M19 7h10M11 16l4 2M37 16l-4 2M18 33l3 3M30 33l-3 3"/><circle cx="10.5" cy="17" r="1.3" fill="currentColor"/><circle cx="37.5" cy="17" r="1.3" fill="currentColor"/>`,
  soap: `<rect ${S} ${F} x="6" y="19" width="30" height="18" rx="8" transform="rotate(-12 21 28)"/><path ${S} d="M13 27c3-3 7-4 11-4"/><path ${E} d="M12 31c4 1 9 0 14-2M14 34c3 0 6-.5 9-1.5M34 12.5a1.6 1.6 0 0 1 1.6-1.2"/><circle ${S} cx="36" cy="14" r="4"/><circle ${S} cx="30" cy="8" r="2.4"/><circle ${S} cx="41" cy="22" r="2.2"/><path ${S} d="M8 41c4 2 8 2 12 0s8-2 12 0"/>`,
  trap: `<rect ${S} ${F} x="5" y="28" width="36" height="13" rx="2.5"/><path ${S} d="M34 28C34 10 13 9 11 26"/><path ${S} d="M37 29c4-5 4-9 0-13"/><path ${S} d="M11 26v2M16 36h14"/><path ${S} ${F} d="M7 39l9-1.5L13.5 33z"/><path ${E} d="M9 31h28M23 28v8M35 33h3M11 33h2"/>`,
  glove: `<path ${S} ${F} d="M13 43V33C9 30 8 25 9 20c1-3 5-2 6 1l1 4V9a3 3 0 0 1 6 0v11-13a3 3 0 0 1 6 0v13-11a3 3 0 0 1 6 0v13l1-4c1-2 5-2 5 1 0 8-2 14-5 19v5z"/><path ${S} stroke-dasharray="2.4 3" d="M16 37h16"/><path ${S} d="M18 43v-5M30 43v-5"/><path ${E} d="M16 30c5-2 11-2 16 0M19 13v2M25 11v2M31 13v2"/>`,
  goldtooth: `<path ${S} ${F} d="M12 12c3-4 8-3 11-1 3-2 8-3 11 1 3 5 1 11-1 15-1 4-1 14-5 14-3 0-2-10-5-10s-2 10-5 10c-4 0-4-10-5-14-2-4-4-10-1-15z"/><path ${S} d="M38 6v8M34 10h8M10 40l3 3M14 37l-4 1"/><path ${E} d="M15 16l5 3 3-2 3 2 5-3M16 22v6M29 22l-2 4"/>`,
  cross: `<path ${S} ${F} d="M20 5h8v13h13v8H28v18h-8V26H7v-8h13z"/><path ${E} d="M24 9v31M11 22h26M21 8h6M21 41h6M10 19v6M38 19v6"/>`,
  pepper: `<path fill="#ff4d3d" stroke="#1a0a11" stroke-width="2" d="M28 11c9 1 12 12 7 22-4 8-12 11-22 10 3-4 7-6 9-12 2-6 1-14 6-20z"/><path fill="#ff8f4a" fill-opacity=".65" d="M27 16c4 3 4 9 1 15-2 3-4 5-7 6 3-5 5-12 6-21z"/><path fill="none" stroke="#5cc976" stroke-width="2.6" stroke-linecap="round" d="M29 11c1-4 4-6 8-6"/><circle cx="38" cy="18" r="2.2" fill="#ffe17d" opacity=".8"/><circle cx="19" cy="19" r="1.6" fill="#ff9e68" opacity=".7"/>`,
  plum: `<ellipse cx="24" cy="27" rx="13" ry="14" fill="#8b42a6" stroke="#1a0a11" stroke-width="2"/><path fill="#c882eb" fill-opacity=".45" d="M17 19c-3 5-2 12 2 16-1-7-1-12 1-16z"/><path fill="none" stroke="#1a0a11" stroke-width="1.4" opacity=".5" d="M24 14v25"/><path fill="none" stroke="#7dd18a" stroke-width="2.2" stroke-linecap="round" d="M24 13c0-4 3-7 7-7"/><circle cx="33" cy="13" r="3" fill="#e6c4ff" fill-opacity=".75"/><circle cx="38" cy="20" r="1.8" fill="#e6c4ff" fill-opacity=".6"/>`,
  wisp: `<path fill="#8af6ff" fill-opacity=".28" d="M24 4c9 10 14 16 14 25a14 14 0 0 1-28 0c0-9 5-15 14-25z"/><path fill="#c8fcff" stroke="#1e5e6e" stroke-width="1.6" d="M24 11c5 6 8 10 8 16a8 8 0 0 1-16 0c0-6 3-10 8-16z"/><circle cx="24" cy="27" r="3.4" fill="#fff"/>`,
  riserHand: `<path fill="#84b86a" stroke="#1a0a11" stroke-width="2" stroke-linejoin="round" d="M14 44V30c-4-3-5-8-4-12 1-3 5-2 6 1l1 5V10a2.8 2.8 0 0 1 5.6 0v12-14a2.8 2.8 0 0 1 5.6 0v14-12a2.8 2.8 0 0 1 5.6 0v14l2-5c1.5-2.6 5.5-1 5 2-1 8-3 15-6 20v3z"/><path fill="#526e45" opacity=".55" d="M26 24h7v14h-7z"/><path fill="#5c3c28" d="M12 36l4 2-2 4-4-1zm19-2l4 2-1 3-4-1z"/><path fill="none" stroke="#1a0a11" stroke-width="1.3" d="M18 30h12M20 35h8"/>`,
  riserWidow: `<path fill="#2d2038" stroke="#1a0a11" stroke-width="2" stroke-linejoin="round" d="M24 6c-9 0-14 7-14 18l-2 20h32l-2-20c0-11-5-18-14-18z"/><path fill="#e8d8ca" stroke="#1a0a11" stroke-width="1.5" d="M17 20c0-6 14-6 14 0 0 6-3 11-7 11s-7-5-7-11z"/><path fill="#1a0a11" fill-opacity=".35" d="M15 15h18l2 14H13z"/><path fill="#f5eef8" stroke="#1a0a11" stroke-width="1" d="M22 33l3-5 3 5-3 3zm-5 2l2-4 2 4-2 2z"/><circle cx="25" cy="31" r="1.6" fill="#ffd966"/>`,
  riserLandlord: `<path fill="#f2e6d0" stroke="#1a0a11" stroke-width="2" d="M12 21c0-9 24-9 24 0v12c0 3-3 5-5 5v5H17v-5c-2 0-5-2-5-5z"/><path fill="#1d1424" stroke="#1a0a11" stroke-width="1.6" d="M14 13h20l-2-9H16zM10 13h28v3H10z"/><circle cx="19" cy="24" r="3.6" fill="#1a0a11"/><circle cx="29" cy="24" r="4.2" fill="#1a0a11"/><circle cx="29" cy="24" r="5" fill="none" stroke="#f5c962" stroke-width="1.6"/><path stroke="#f5c962" stroke-width="1.2" fill="none" d="M33.5 26l3 9"/><path stroke="#1a0a11" stroke-width="1.6" d="M20 38v4M24 38v4M28 38v4"/>`
};

export function seanceCandlestick(index) {
  const styles = [
    // 0: Bone candle (Gold flame)
    '<svg class="scn-stick" viewBox="0 0 60 88" aria-hidden="true"><ellipse cx="30" cy="80" rx="18" ry="5" fill="#120916"/><path fill="#d9cbb0" stroke="#1a0a11" stroke-width="2" d="M21 76c-4 0-5-6 0-7h3V38h12v31h3c5 1 4 7 0 7z"/><path fill="#f5e8cc" stroke="#1a0a11" stroke-width="1.8" d="M22 28h16v22H22z"/><path fill="#ffe19e" d="M22 28q4 8 8 2t8-2v6H22z"/></svg>',
    // 1: Red wax pillar (Rose flame)
    '<svg class="scn-stick" viewBox="0 0 60 88" aria-hidden="true"><ellipse cx="30" cy="80" rx="20" ry="5.5" fill="#120916"/><rect x="14" y="68" width="32" height="10" rx="4" fill="#6b4432" stroke="#1a0a11" stroke-width="2"/><path fill="#b82c42" stroke="#1a0a11" stroke-width="2" d="M20 26h20v44H20z"/><path fill="#e3566d" d="M20 26h20v6c-2 7-5 2-7 8-2 5-5-2-7 4-2 3-4-4-6-1z"/><path fill="#ff8fa3" opacity=".45" d="M23 34h4v26h-4z"/></svg>',
    // 2: Tallow skull (Mint flame)
    '<svg class="scn-stick" viewBox="0 0 60 88" aria-hidden="true"><ellipse cx="30" cy="80" rx="18" ry="5" fill="#120916"/><path fill="#c8d4c6" stroke="#1a0a11" stroke-width="2" d="M16 64c0-10 28-10 28 0v8c0 4-4 7-7 7h-3v-4h-8v4h-3c-3 0-7-3-7-7z"/><circle cx="24" cy="64" r="3.4" fill="#1a0a11"/><circle cx="36" cy="64" r="3.4" fill="#1a0a11"/><path fill="#d8e3cd" stroke="#1a0a11" stroke-width="1.8" d="M23 28h14v27H23z"/><path fill="#a3f0d9" d="M23 28q4 9 7 2t7-2v7H23z"/></svg>',
    // 3: Twisted iron (Violet flame)
    '<svg class="scn-stick" viewBox="0 0 60 88" aria-hidden="true"><ellipse cx="30" cy="80" rx="19" ry="5" fill="#120916"/><path fill="none" stroke="#362c47" stroke-width="7" stroke-linecap="round" d="M30 78c-10-4-12-10-4-15s12-8 4-13-10-8 0-12"/><path fill="none" stroke="#140d1d" stroke-width="2" d="M18 76h24"/><path fill="#7a5b9c" stroke="#1a0a11" stroke-width="1.8" d="M22 28h16v20H22z"/><path fill="#cfaaff" d="M22 28q3 6 8 1t8-1v5H22z"/></svg>'
  ];
  return styles[index % styles.length];
}

export function headstoneSVG(variant) {
  const stones = [
    '<path fill="#6d6074" stroke="#1a0a11" stroke-width="2" d="M11 44V19a13 13 0 0 1 26 0v25z"/><path stroke="#352a3b" stroke-width="1.6" fill="none" d="M17 18h14M20 24h8M19 30l4 4-3 5"/>',
    '<g transform="rotate(-6 24 42)"><path fill="#5d5366" stroke="#1a0a11" stroke-width="2" d="M19 7h10v9h9v9h-9v19H19V25h-9v-9h9z"/><path stroke="#91869e" stroke-width="1.2" fill="none" d="M24 10v28"/></g>',
    '<g transform="rotate(5 24 42)"><path fill="#75687b" stroke="#1a0a11" stroke-width="2" d="M16 44L21 9l3-4 3 4 5 35z"/><path stroke="#352a3b" stroke-width="1.4" fill="none" d="M20 20h8M22 26h4"/></g>',
    '<g transform="rotate(-4 24 42)"><path fill="#635147" stroke="#1a0a11" stroke-width="2" d="M18 44L17 14l7-8 7 8-1 30z"/><path stroke="#3a2920" stroke-width="1.5" fill="none" d="M10 19h28l-2 7H12z"/></g>',
    '<g transform="rotate(4 24 42)"><path fill="#6b6175" stroke="#1a0a11" stroke-width="2" d="M9 44V20c0-8 7-13 15-13s15 5 15 13v24z"/><circle cx="24" cy="20" r="5" fill="#463e52"/><path stroke="#2c2433" stroke-width="1.5" d="M16 32h16M18 37h12"/></g>',
    '<g transform="rotate(-7 24 42)"><path fill="#5d645b" stroke="#1a0a11" stroke-width="2" d="M12 44V15h24v29z"/><path fill="#4d7a55" opacity=".55" d="M12 15h14c-3 5-8 3-14 8z"/><path stroke="#2b302a" stroke-width="1.5" d="M17 24h14M17 30h10"/></g>',
    '<path fill="#706278" stroke="#1a0a11" stroke-width="2" d="M8 44V22c4-3 8-2 10-8 3-5 9-5 12 0 2 6 6 5 10 8v22z"/><path fill="#94879f" opacity=".4" d="M18 16c2 3 10 3 12 0-2 6-10 6-12 0z"/>',
    '<g transform="rotate(6 24 42)"><path fill="#63576b" stroke="#1a0a11" stroke-width="2" d="M15 44V18l9-12 9 12v26z"/><path stroke="#2f2735" stroke-width="1.5" fill="none" d="M24 14v22M18 22h12"/></g>',
    '<g transform="rotate(-5 24 42)"><path fill="#6a5e70" stroke="#1a0a11" stroke-width="2" d="M10 44V20q14-12 28 0v24z"/><path stroke="#352a3b" stroke-width="1.5" d="M15 27h18M17 33h14M28 14l-3 8 4 5"/></g>'
  ];
  return '<svg class="mh-glyph" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + stones[variant % stones.length] + '</svg>';
}
export const ARCADE_GLYPH_NAMES = Object.keys(GLYPHS);
export function allGlyphNames() { return [...GLYPH_NAMES, ...ARCADE_GLYPH_NAMES]; }
// A glyph from the arcade set, falling back to the shared curio glyphs.
export function arcadeGlyph(name, className = '') {
  const body = GLYPHS[name];
  if (!body) return baseGlyph(name, className);
  return '<svg class="mh-glyph' + (className ? ' ' + className : '') + '" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + body + '</svg>';
}

const layer = (cls, inner, ratio = 'xMidYMax slice') =>
  '<svg class="ar-layer ' + cls + '" viewBox="0 0 100 115" preserveAspectRatio="' + ratio + '" aria-hidden="true" focusable="false">' + inner + '</svg>';
const stop = (at, v, o = 1) => '<stop offset="' + at + '" style="stop-color:var(' + v + ');stop-opacity:' + o + '"/>';
const sky = (id, a = '--ar-sky-a', b = '--ar-sky-b') => '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' + stop(0, a) + stop(1, b) + '</linearGradient>';
// A cheap, repeatable scatter of dots: the same every time, so scenes do not
// shimmer when they are rebuilt.
function scatter(n, seed, w, h, size, cls = 'dot') {
  let a = seed >>> 0, out = '';
  const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  for (let i = 0; i < n; i++) out += '<circle class="' + cls + '" cx="' + (rnd() * w).toFixed(1) + '" cy="' + (rnd() * h).toFixed(1) + '" r="' + (size * (0.5 + rnd())).toFixed(2) + '"/>';
  return out;
}

let arcadeSceneSeq = 0;

/* ---------- Feeding Frenzy: the larder ---------- */
const cobweb = (x, y, sx, sy) => {
  const pt = (r, a) => (x + Math.cos(a) * r * sx).toFixed(1) + ' ' + (y + Math.sin(a) * r * sy).toFixed(1);
  const angles = [0.08, 0.36, 0.66, 0.98, 1.32];
  const spokes = angles.map(a => 'M' + x + ' ' + y + 'L' + pt(22, a)).join('');
  const rings = [6, 11, 16, 21].map(r => angles.slice(0, -1).map((a, i) => {
    const b = angles[i + 1], m = (a + b) / 2;
    return 'M' + pt(r, a) + 'Q' + pt(r * 0.82, m) + ' ' + pt(r, b);
  }).join('')).join('');
  return '<path d="' + spokes + rings + '" class="a-web"/>';
};
function frenzyScene(p) {
  const jar = (x, y, w, h, label) =>
    '<g class="a-jar"><rect x="' + (x - w / 2) + '" y="' + (y - h) + '" width="' + w + '" height="' + h + '" rx="2.2"/>' +
    '<rect class="a-lid" x="' + (x - w / 2 + 0.9) + '" y="' + (y - h - 2.4) + '" width="' + (w - 1.8) + '" height="2.4" rx=".9"/>' +
    '<path d="M' + (x - w / 2 + 1.5) + ' ' + (y - h + 2) + 'v' + (h - 4) + '" class="a-jar-hi"/>' +
    (label ? '<rect x="' + (x - w / 2 + 1.2) + '" y="' + (y - h * 0.56) + '" width="' + (w - 2.4) + '" height="' + (h * 0.28).toFixed(1) + '" rx=".5" class="a-label"/>' : '') + '</g>';
  const jars = [[8, 8, 1], [19, 10, 0], [30, 8, 1], [66, 10, 1], [77, 8, 0], [89, 11, 1]].map(([x, h, l]) => jar(x, 31, 8, h, l)).join('');
  const jars2 = [[14, 9, 1], [26, 11, 0], [72, 11, 1], [85, 9, 1]].map(([x, h, l]) => jar(x, 52, 9, h, l)).join('');
  const back = '<defs>' + sky(p + 'af-wall') +
    '<pattern id="' + p + 'af-brick" width="16" height="8" patternUnits="userSpaceOnUse"><path d="M0 0h16M0 4h16M4 0v4M12 4v4M0 4v4M16 4v4" class="a-mortar"/><path d="M1 1.5h2M9 5.5h2M5 1.5h3" class="a-mortar-hi"/></pattern></defs>' +
    '<rect width="100" height="115" fill="url(#' + p + 'af-wall)"/><rect width="100" height="115" fill="url(#' + p + 'af-brick)" opacity=".6"/>' +
    '<g class="a-window" transform="translate(16 0)"><path d="M38 54V27a12 12 0 0 1 24 0v27z" class="a-sill"/><path d="M40 52V28a10 10 0 0 1 20 0v24z" class="a-glass"/><circle cx="53" cy="24" r="4.4" class="a-moon"/><circle cx="51.8" cy="22.8" r="1" class="a-crater"/>' +
    '<path d="M50 18v34M40 34h20M45 20v32M55 20v32M41 25h18" class="a-bars"/><path d="M37 52h26v3.4H37z" class="a-sill"/></g>' +
    '<path d="M2 31h30v3H2zM62 31h36v3H62zM6 52h26v3H6zM66 52h30v3H66z" class="a-plank"/>' +
    '<path d="M6 34l-3 5M28 34l3 5M68 34l-3 5M92 34l3 5M10 55l-3 5M28 55l3 5M70 55l-3 5M92 55l3 5" class="a-bars"/>' + jars + jars2;
  const mid = '<rect width="100" height="7.5" class="a-beam"/><path d="M0 3h100M12 5h18M48 4h22M80 6h14" class="a-mortar"/><rect x="0" y="7.5" width="100" height="1.5" class="a-beam-edge"/>' +
    '<g class="a-sway s1"><path d="M10 8v12" class="a-string"/><ellipse cx="10" cy="24" rx="3.4" ry="5.2" class="a-meat"/><path d="M8.4 21v5" class="a-jar-hi"/><ellipse cx="10" cy="32.5" rx="3" ry="4.6" class="a-meat"/></g>' +
    '<g class="a-sway s2"><path d="M86 8v9" class="a-string"/><circle cx="86" cy="20" r="3.1" class="a-garlic"/><circle cx="83.4" cy="26" r="2.7" class="a-garlic"/><circle cx="88.6" cy="26.4" r="2.7" class="a-garlic"/><circle cx="86" cy="31.2" r="2.5" class="a-garlic"/></g>' +
    '<g class="a-lamp" transform="translate(-22 0)"><path d="M50 8v8" class="a-string"/><path d="M43 28l3.5-12h7L57 28z" class="a-shade"/><path d="M45 26l2.6-8" class="a-jar-hi"/><circle cx="50" cy="26.4" r="2.8" class="a-bulb"/></g>' +
    cobweb(0, 7.5, 1, 1) + cobweb(100, 7.5, -1, 1);
  const front = '<g class="a-boards">' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => '<path d="M' + (i * 14 - 4) + ' 105l' + (i % 2 ? 6 : -6) + ' 10" />').join('') + '<path d="M0 105h100"/></g>' + '<g transform="translate(0 105)">' + scatter(18, 7, 100, 10, 0.5, 'a-grit') + '</g>';
  return layer('l-back', back) + layer('l-mid', mid) + '<div class="ar-lampglow"></div>' + layer('l-front', front);
}

/* ---------- Coffin Stack: the hill, and the sky above it ---------- */
function stackScene(p) {
  const stars = scatter(46, 11, 100, 90, 0.5, 'a-star');
  const night = '<defs>' + sky(p + 'as-night', '--ar-sky-b', '--ar-sky-a') + '</defs><rect width="100" height="115" fill="url(#' + p + 'as-night)"/>' + stars +
    '<circle cx="76" cy="26" r="13" class="a-halo"/><circle cx="76" cy="26" r="9.5" class="a-halo"/><circle cx="76" cy="26" r="6.4" class="a-moon"/><circle cx="73.8" cy="24.5" r="1.4" class="a-crater"/><circle cx="78.2" cy="28.2" r="1.9" class="a-crater"/>' +
    '<g class="a-bat b1"><path d="M19 40c3-3.5 5.4-1.4 6.5 1 1.2-2.4 3.6-4.5 6.5-1-2.4 0-4.4 1.2-6.5 4.4-2.1-3.2-4.1-4.4-6.5-4.4z"/></g>' +
    '<g class="a-bat b2"><path d="M54 62c2.8-3 4.8-1 5.8 1 1-2 3-4 5.8-1-2 0-3.8 1-5.8 4-2-3-3.8-4-5.8-4z"/></g>';
  const dusk = '<defs><linearGradient id="' + p + 'as-dusk" x1="0" y1="0" x2="0" y2="1">' + stop(0, '--ar-sky-a') + stop(0.7, '--ar-fog', 0.55) + stop(1, '--ar-glow', 0.45) + '</linearGradient></defs>' +
    '<rect width="100" height="115" fill="url(#' + p + 'as-dusk)"/><circle cx="24" cy="84" r="13" class="a-halo"/><circle cx="24" cy="84" r="9" class="a-sun"/>' +
    '<g class="a-pigeon p1"><path d="M60 34c2-2 4-1 5 1 1-2 3-3 5-1-2 0-4 1-5 3-1-2-3-3-5-3z"/></g><g class="a-pigeon p2"><path d="M30 52c2-2 4-1 5 1 1-2 3-3 5-1-2 0-4 1-5 3-1-2-3-3-5-3z"/></g>';
  const clouds = '<defs>' + sky(p + 'as-cloud', '--ar-sky-a', '--ar-fog') + '</defs><rect width="100" height="115" fill="url(#' + p + 'as-cloud)" opacity=".92"/>' +
    [[16, 30, 20], [70, 18, 24], [48, 62, 28], [86, 84, 18], [10, 96, 22]].map(([x, y, r]) =>
      '<path class="a-cloud" d="M' + (x - r) + ' ' + y + 'Q' + (x - r * 0.6) + ' ' + (y - r * 0.42) + ' ' + x + ' ' + (y - r * 0.25) + 'Q' + (x + r * 0.45) + ' ' + (y - r * 0.55) + ' ' + (x + r * 0.9) + ' ' + y + 'Q' + (x + r * 0.4) + ' ' + (y + r * 0.2) + ' ' + (x - r) + ' ' + y + 'z"/>').join('');
  const heaven = '<defs><linearGradient id="' + p + 'as-heaven" x1="0" y1="0" x2="0" y2="1">' + stop(0, '--ar-glow', 0.9) + stop(1, '--ar-sky-a') + '</linearGradient></defs><rect width="100" height="115" fill="url(#' + p + 'as-heaven)"/>' +
    '<g class="a-rays">' + [0, 1, 2, 3, 4, 5].map(i => '<path d="M50 -4L' + (i * 20 - 14) + ' 120h10z"/>').join('') + '</g>' +
    '<g class="a-gate"><path d="M28 118V76Q28 50 50 42Q72 50 72 76V118z" class="a-arch"/><path d="M36 118V80Q36 60 50 54Q64 60 64 80V118z" class="a-arch-in"/><path d="M50 42V54M38 66h24" class="a-bars"/></g>' + scatter(24, 5, 100, 100, 0.7, 'a-star');
  const hill = '<defs>' + sky(p + 'as-hill', '--ar-ground', '--ar-sky-b') + '</defs>' +
    '<path d="M0 115V88c14-9 30-11 48-6 20 5 36 2 52-4v37z" class="a-hill"/>' +
    '<g class="a-church"><path d="M68 83V60h18v23z"/><path d="M64 62l13-16 13 16z"/><path d="M72 56V44h10v12z"/><path d="M77 44V35M74 39h6" class="a-spire"/><path d="M74 83V68q3-5 6 0v15z" class="a-lit"/><rect x="75" y="48" width="4" height="6" rx="2" class="a-lit"/></g>' +
    '<g class="a-stones">' + [[8, 90, 7, -4], [20, 92, 6, 5], [34, 90, 7, -2], [88, 88, 6, 4], [96, 90, 5, -5]].map(([x, y, w, r]) =>
      '<path transform="rotate(' + r + ' ' + x + ' ' + (y + 6) + ')" d="M' + (x - w / 2) + ' ' + (y + 12) + 'V' + y + 'a' + w / 2 + ' ' + w / 2 + ' 0 0 1 ' + w + ' 0v12z"/>').join('') + '</g>' +
    '<path d="M0 89h12M82 86h18" class="a-bars"/>' +
    '<path d="M4 90c-1-6 0-12 2-18l-3-4 4 2 2-7 1 7 4-5-3 7 3-2-5 5 1 15z M92 86c0-5-1-10-3-16l3 2 2-8 1 8 3-4-2 6 3-1-4 4v9z" class="a-tree"/>';
  return '<div class="ar-sky" data-stage="0"><div class="st st-dusk">' + layer('l-sky', dusk) + '</div><div class="st st-clouds">' + layer('l-sky', clouds) + '</div><div class="st st-night">' + layer('l-sky', night) + '</div><div class="st st-heaven">' + layer('l-sky', heaven) + '</div></div>' +
    '<div class="ar-ground">' + layer('l-hill', hill) + '</div>';
}

/* ---------- The Séance: the parlour ---------- */
function seanceScene(p) {
  const wall = '<defs>' + sky(p + 'ac-wall') + '<pattern id="' + p + 'ac-damask" width="16" height="20" patternUnits="userSpaceOnUse"><path d="M8 2c2.4 3.4 3.2 5.4 0 9-3.2-3.6-2.4-5.6 0-9zM0 12c2 2.2 2.6 4 0 7M16 12c-2 2.2-2.6 4 0 7M8 13c1.2 2 1.2 3.4 0 5M3 5l1.5 1.5L3 8 1.5 6.5z" class="a-motif"/></pattern></defs>' +
    '<rect width="100" height="115" fill="url(#' + p + 'ac-wall)"/><rect width="100" height="115" fill="url(#' + p + 'ac-damask)" opacity=".6"/>' +
    '<path d="M0 0h25c-6 18-8 38-4 56-4 14-10 30-21 44z" class="a-curtain"/><path d="M100 0H75c6 18 8 38 4 56 4 14 10 30 21 44z" class="a-curtain"/>' +
    '<path d="M5 2c3 28 3 54 0 82M12 2c2 26 2 48-2 72M19 2c-1 20-2 36 0 52" class="a-fold"/><path d="M95 2c-3 28-3 54 0 82M88 2c-2 26-2 48 2 72M81 2c1 20 2 36 0 52" class="a-fold"/>' +
    '<path d="M0 54q10 5 21 2M100 54q-10 5-21 2" class="a-rope"/><circle cx="21" cy="56" r="1.8" class="a-bulb"/><circle cx="79" cy="56" r="1.8" class="a-bulb"/>' +
    '<path d="M0 0h100v6q-12 6-25 0q-12 6-25 0q-12 6-25 0q-12 6-25 0z" class="a-curtain"/>' +
    cobweb(18, 0, 0.7, 0.8) + cobweb(82, 0, -0.7, 0.8);
  const table = '<ellipse cx="50" cy="68" rx="48" ry="43" class="a-table-rim"/><ellipse cx="50" cy="66" rx="46.5" ry="41" class="a-table"/><ellipse cx="50" cy="66" rx="42" ry="37" class="a-table-in"/>' +
    '<ellipse cx="50" cy="66" rx="35" ry="30.5" class="a-ring"/><ellipse cx="50" cy="66" rx="26" ry="22.5" class="a-ring dash"/>' +
    '<path d="M50 36v60M15 66h70" class="a-ring" opacity=".4"/>' +
    [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return '<path class="a-rune" d="M' + (50 + Math.cos(a) * 30.5).toFixed(1) + ' ' + (66 + Math.sin(a) * 26.8).toFixed(1) + 'l1.8 -2.6 1.8 2.6-1.8 1.6z"/>'; }).join('');
  const mist = '<ellipse class="a-mist" cx="20" cy="86" rx="26" ry="5"/><ellipse class="a-mist" cx="80" cy="96" rx="30" ry="6"/><ellipse class="a-mist" cx="50" cy="104" rx="40" ry="5"/>';
  return layer('l-back', wall) + layer('l-mid', table, 'xMidYMid slice') + layer('l-front ar-mist-layer', mist);
}

/* ---------- Grave Whack: the cemetery ---------- */
function whackScene(p) {
  const sk = '<defs>' + sky(p + 'aw-sky') + '</defs><rect width="100" height="115" fill="url(#' + p + 'aw-sky)"/>' + scatter(34, 3, 100, 48, 0.45, 'a-star') +
    '<circle cx="78" cy="16" r="14" class="a-halo"/><circle cx="78" cy="16" r="7.4" class="a-moon"/><circle cx="75.6" cy="14.4" r="1.5" class="a-crater"/><circle cx="80.4" cy="18.4" r="2" class="a-crater"/>';
  const far = '<path d="M0 64c8-3 14-2 22 0 10 3 18 2 28-1s18-2 28 1c8 2 16 1 22-1v52H0z" class="a-ridge"/>' +
    '<g class="a-church"><path d="M18 64V50h12v14z"/><path d="M16 50l8-10 8 10z"/><rect x="22" y="54" width="4" height="6" rx="2" class="a-lit"/></g>' +
    '<g class="a-fence">' + Array.from({ length: 22 }, (_, i) => {
      const x = i * 4.7 + 1, lean = (i % 5 === 2) ? 0.8 : (i % 7 === 4) ? -0.7 : 0;
      return '<path d="M' + x.toFixed(1) + ' 72L' + (x + lean).toFixed(1) + ' 57l1.5-3.4 1.5 3.4-.6 15z"/>';
    }).join('') + '<path d="M0 61h100M0 67.5h100"/><path d="M48 72V53h4v19zM46 53l4-4 4 4z"/></g>' +
    '<path d="M6 70V40c-5-3-7-8-4-12 2 3 6 4 8 4-2-4-2-9 1-13 1 6 4 9 7 9-2 6-5 8-5 14l1 28z" class="a-tree"/>' +
    '<path d="M92 70V45l-9-8 7 3-3-10 6 9 4-8-1 9 6-3-7 8V70z" class="a-tree"/>';
  const fog = '<ellipse class="a-fog" cx="24" cy="66" rx="38" ry="6"/><ellipse class="a-fog" cx="76" cy="78" rx="42" ry="7"/>';
  const ground = '<path d="M0 115V74c20-2 40-3 60-1 14 1 28 2 40 0v42z" class="a-ground"/>' +
    '<g class="a-grass">' + Array.from({ length: 18 }, (_, i) => '<path d="M' + (i * 5.8 + 2) + ' 115l-1.2-6 2.2 5 1.4-7 .6 8"/>').join('') + '</g>' +
    '<g class="a-lantern"><path d="M93 98V82M90 98h6M88.5 82h9l-1.6-3h-5.8zM89.5 82l1 8h5l1-8z" class="a-post"/><circle cx="93" cy="86" r="5" class="a-halo"/><circle cx="93" cy="86" r="1.9" class="a-bulb"/></g>';
  return layer('l-sky', sk) + layer('l-far', far) + layer('l-fog ar-fog-layer', fog) + layer('l-front', ground);
}

const SCENES = { frenzy: frenzyScene, stack: stackScene, seance: seanceScene, whack: whackScene };
export function sceneMarkup(gameId) { return (SCENES[gameId] || (() => ''))('ar' + (++arcadeSceneSeq) + '-'); }

/* ---------- Brother Aldous, who throws the holy water ---------- */
export function bossMarkup() {
  return '<svg class="ar-boss-art" viewBox="0 0 80 96" aria-hidden="true" focusable="false">' +
    '<ellipse cx="40" cy="89" rx="22" ry="3.5" class="b-shadow"/>' +
    '<path d="M40 8c-10 0-17 8-17 18 0 6 2 10 4 13l-10 49h46l-10-49c2-3 4-7 4-13 0-10-7-18-17-18z" class="b-robe"/>' +
    '<path d="M46 12c7 4 11 10 10 18l8 58H48c3-24 2-52-2-76z" class="b-shade"/>' +
    '<path d="M27 38l-6 42M31 20q4-9 10-10" class="b-hi"/>' +
    '<path d="M30 24c2-6.5 18-6.5 20 0 1 6.5-2.5 15-10 15s-11-8.5-10-15z" class="b-face"/>' +
    '<circle cx="35" cy="28" r="2.2" class="b-eye"/><circle cx="45" cy="28" r="2.2" class="b-eye"/><circle cx="34.4" cy="27.2" r=".7" fill="#fff"/><circle cx="44.4" cy="27.2" r=".7" fill="#fff"/>' +
    '<path d="M32 24.4l5 1.8M48 24.4l-5 1.8" class="b-brow"/><path d="M36 34.4c3 2.4 5 2.4 8 0" class="b-mouth"/>' +
    '<path d="M40 40l-4 46M40 40l4 46M29 52l-3 26M51 52l3 26M48 64l6-4m-5 8 6-4" class="b-fold"/>' +
    '<path d="M33 45h14M23 81h34" class="b-trim"/>' +
    '<path d="M40 42v10M36.5 46h7" class="b-trim"/>' +
    '<g class="b-arm"><path d="M23 44c-8 4-12 10-13 18" class="b-sleeve-ink"/><path d="M23 44c-8 4-12 10-13 18" class="b-sleeve"/><path d="M5.5 60h11v11c0 3-2.2 5-5.5 5s-5.5-2-5.5-5z" class="b-bucket"/><path d="M5.5 62.5h11M7.5 67h7" class="b-rim"/></g>' +
    '<g class="b-arm2"><path d="M57 44c8 4 12 10 13 18" class="b-sleeve-ink"/><path d="M57 44c8 4 12 10 13 18" class="b-sleeve"/><path d="M70 62v-15" class="b-wand"/><circle cx="70" cy="44" r="4.5" class="b-ball"/><circle cx="68.6" cy="42.6" r="1.2" fill="#fff"/></g></svg>';
}

/* ---------- animated cards for the arcade hub ---------- */
export function hubArt(gameId) {
  const wrap = inner => '<svg class="hub-art hub-' + gameId + '" viewBox="0 0 96 64" aria-hidden="true" focusable="false">' + inner + '</svg>';
  if (gameId === 'frenzy') return wrap('<rect width="96" height="64" rx="8" class="h-bg"/><path d="M0 10h96M18 10v18M78 10v18" class="h-trim"/><path d="M0 10l12 0M0 10l10 9M0 10l5 12M96 10h-12M96 10l-10 9M96 10l-5 12" class="h-web"/><path d="M18 60h60M10 58h6M80 58h6" class="h-floor"/><g class="h-fall f1"><circle cx="26" cy="10" r="4.6" class="h-good"/><circle cx="24.6" cy="8.6" r="1.2" fill="#fff" opacity=".6"/></g><g class="h-fall f2"><rect x="45" y="6" width="9" height="12" rx="3" class="h-bad"/><path d="M47 10h5" stroke="#180d22" stroke-width="1.2"/></g><g class="h-fall f3"><circle cx="70" cy="10" r="3.8" class="h-good"/></g>' +
    '<g class="h-mouth"><path d="M27 52c4-9 38-9 42 0-2 10-8 8-21 8s-19 2-21-8z" class="h-teeth"/><path d="M35 53l3.2 4.2 3.2-4.2 3.2 4.2 3.2-4.2 3.2 4.2 3.2-4.2" class="h-gum"/></g>');
  if (gameId === 'stack') return wrap('<rect width="96" height="64" rx="8" class="h-bg"/><circle cx="76" cy="15" r="8" class="h-moon" opacity=".2"/><circle cx="76" cy="15" r="5.5" class="h-moon"/><path d="M6 58v-8a4 4 0 0 1 8 0v8M82 58v-8a4 4 0 0 1 8 0v8" class="h-stone"/><g class="h-cof c1"><path d="M22 52h52l4 5-4 5H22l-4-5z" class="h-block"/><path d="M28 57h40" class="h-moon" opacity=".25"/></g><g class="h-cof c2"><path d="M30 40h40l4 5-4 5H30l-4-5z" class="h-block"/><path d="M36 45h28" class="h-moon" opacity=".25"/></g><g class="h-top"><path d="M34 28h34l4 5-4 5H34l-4-5z" class="h-mover"/><path d="M40 33h22" class="h-moon" opacity=".3"/></g>');
  if (gameId === 'seance') return wrap('<rect width="96" height="64" rx="8" class="h-bg"/><path d="M0 0h16c-3 18-3 42 0 64H0zM96 0H80c3 18 3 42 0 64h16z" class="h-drape"/><ellipse cx="48" cy="54" rx="40" ry="7.5" class="h-table"/><ellipse cx="48" cy="54" rx="31" ry="4.5" fill="none" stroke="currentColor" stroke-width=".9" stroke-dasharray="2.5 2.5" opacity=".38"/>' +
    [[22, 0], [48, 1], [74, 2]].map(([x, i]) => '<g class="h-candle k' + i + '"><rect x="' + (x - 4) + '" y="34" width="8" height="18" rx="1.6" class="h-wax"/><path d="M' + (x - 2) + ' 36v12" stroke="currentColor" stroke-width=".8" opacity=".3"/><path d="M' + x + ' 20c4 5 5 7 5 10a5 5 0 0 1-10 0c0-3 1-5 5-10z" class="h-flame"/></g>').join(''));
  return wrap('<rect width="96" height="64" rx="8" class="h-bg"/><circle cx="76" cy="12" r="7.5" class="h-moon" opacity=".2"/><circle cx="76" cy="12" r="5.5" class="h-moon"/><path d="M0 52c14-3 28-3 48 0s34 2 48-1v13H0z" class="h-ground"/><g class="h-stones"><path d="M14 50v-10a7 7 0 0 1 14 0v10z" class="h-stone"/><path d="M18 44h6M19 47h4" stroke="currentColor" stroke-width=".8" opacity=".4"/><path d="M68 50v-10a7 7 0 0 1 14 0v10z" class="h-stone"/><path d="M72 44h6M76 38l-2 4" stroke="currentColor" stroke-width=".8" opacity=".4"/></g>' +
    '<g class="h-hand"><path d="M40 52c-3-3-4-6-4-10v-4a2 2 0 0 1 4 0v3-10a2.2 2.2 0 0 1 4.4 0v10-12a2.2 2.2 0 0 1 4.4 0v12-9a2.2 2.2 0 0 1 4.4 0v14c0 4-2 6-3 7z" class="h-rise"/></g><path d="M34 52h28v6H34z" class="h-mound"/>');
}

/* ---------- Playroom gothic toybox/expedition card vignettes ---------- */
export function playCardArt(kind) {
  const wrap = inner => '<svg class="play-card-vignette" viewBox="0 0 92 60" aria-hidden="true" focusable="false">' + inner + '</svg>';
  if (kind === 'outing') return wrap(
    '<rect width="92" height="60" rx="8" class="pc-bg"/>' +
    '<path d="M0 44Q24 38 48 44T92 40V60H0z" class="pc-ground"/>' +
    '<path d="M12 48Q34 30 56 36T82 22" class="pc-trail"/>' +
    '<circle cx="14" cy="48" r="3" class="pc-dot"/><circle cx="48" cy="36" r="2.8" class="pc-dot"/>' +
    '<g transform="translate(64 14)"><path d="M6 12L12 4l6 8-2 10H8z" class="pc-lantern"/><path d="M9 12h6v6H9z" class="pc-glow"/><path d="M9 4q3-4 6 0" class="pc-ink-line"/></g>' +
    '<g transform="translate(22 18) rotate(-14)"><circle cx="10" cy="10" r="8" class="pc-metal"/><circle cx="10" cy="10" r="3" class="pc-bg"/><path d="M16 14l18 14-4 4-4-3-3 3-4-3 3-3-9-8z" class="pc-metal"/></g>'
  );
  return hubArt(kind);
}
