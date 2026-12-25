/* The courtroom's dressing: what the bench career unlocks. Everything is drawn
   here as plain SVG strings or is a class that css/court.css restyles, so there
   are no image files. engine/court-career.js says what is worn at a rank
   (dressFor); the Court UI turns that into stage classes and the pieces below.

     gavel       .sc-gavel-brass / .sc-gavel-ebony recolour the judge's own gavel
     wig         .sc-wig-gilt recolours the wig; laurel adds a wreath that
                 rides on the wig, and a spotlight
     plate       a brass nameplate on the bench front
     bench       a drape, then deep red velvet with two candles
     banner      a crest hung behind the bench
     audience    two regulars take seats in the gallery */

const O = 'stroke="#1a0a11" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const GOLD = '#e2b04a', GOLD_HI = '#ffe7ad', GOLD_DEEP = '#946719', CRIMSON = '#8a1a2c', CRIMSON_DEEP = '#520d1b', CRIMSON_DARK = '#360711';
const svg = (cls, box, body) => '<svg class="cc-dress ' + cls + '" viewBox="' + box + '" aria-hidden="true" focusable="false">' + body + '</svg>';

// Scales of justice on a crimson banner with velvet fold shading and carved finial rod.
const crest = '<path d="M30 21v35" fill="none" stroke="' + GOLD + '" stroke-width="2.6" stroke-linecap="round"/>' +
  '<path d="M29.4 22v33" fill="none" stroke="' + GOLD_HI + '" stroke-width=".9" opacity=".65"/>' +
  '<path d="M15 30h30" fill="none" stroke="' + GOLD + '" stroke-width="2.6" stroke-linecap="round"/>' +
  '<path d="M15 29.2h29" fill="none" stroke="' + GOLD_HI + '" stroke-width=".8" opacity=".6"/>' +
  '<path d="M15 30l-5.4 13h10.8zM45 30l-5.4 13h10.8z" fill="' + GOLD + '" stroke="' + GOLD_DEEP + '" stroke-width="1.3" stroke-linejoin="round"/>' +
  '<path d="M11 43h8M41 43h8" stroke="' + GOLD_HI + '" stroke-width="1.1" opacity=".7"/>' +
  '<path d="M21 56h18" fill="none" stroke="' + GOLD + '" stroke-width="2.8" stroke-linecap="round"/><circle cx="30" cy="19.5" r="2.8" fill="' + GOLD + '" stroke="' + GOLD_DEEP + '" stroke-width="1"/><circle cx="29" cy="18.6" r=".8" fill="' + GOLD_HI + '"/>';
const BANNER = svg('banner', '0 0 60 100',
  '<rect x="3" y="2" width="54" height="6" rx="3" fill="' + GOLD + '" ' + O + '/><path d="M6 3.5h48" stroke="' + GOLD_HI + '" stroke-width="1.1" opacity=".7"/>' +
  '<circle cx="3" cy="5" r="3.4" fill="' + GOLD + '" ' + O + '/><circle cx="2.2" cy="4.1" r=".9" fill="' + GOLD_HI + '"/>' +
  '<circle cx="57" cy="5" r="3.4" fill="' + GOLD + '" ' + O + '/><circle cx="56.2" cy="4.1" r=".9" fill="' + GOLD_HI + '"/>' +
  '<path d="M8 8h44v74l-22 12-22-12z" fill="' + CRIMSON + '" ' + O + '/>' +
  '<path d="M36 8h16v74l-22 12 4-15z" fill="' + CRIMSON_DARK + '" opacity=".38"/>' +
  '<path d="M11 10v70M19 10v74M41 10v74M49 10v70" stroke="' + CRIMSON_DEEP + '" stroke-width="2.2" opacity=".55"/>' +
  '<path d="M14 14l4 8m28 42-6 7m-2 6-5 6" stroke="' + CRIMSON_DARK + '" stroke-width="1" stroke-linecap="round" opacity=".45"/>' +
  '<path d="M12 12h36v68l-18 10-18-10z" fill="none" stroke="' + GOLD + '" stroke-width="1.8" stroke-linejoin="round"/>' +
  '<path d="M14.5 14.5h31v63.5l-15.5 8.5-15.5-8.5z" fill="none" stroke="' + GOLD_DEEP + '" stroke-width=".9" stroke-dasharray="2 2"/>' +
  '<path d="M12.5 12.5h16" stroke="' + GOLD_HI + '" stroke-width="1" opacity=".65"/>' +
  '<path d="M30 8v8" stroke="' + CRIMSON_DEEP + '" stroke-width="1.6"/>' + crest +
  '<path d="M15 84l1.5 7M22 88l1 6.5M30 91v7M38 88l-1 6.5M45 84l-1.5 7" fill="none" stroke="' + GOLD + '" stroke-width="1.9" stroke-linecap="round"/>' +
  '<g fill="' + GOLD_HI + '"><circle cx="16.5" cy="91.5" r=".9"/><circle cx="23" cy="95" r=".9"/><circle cx="30" cy="98" r="1"/><circle cx="37" cy="95" r=".9"/><circle cx="43.5" cy="91.5" r=".9"/></g>');

const PLATE = svg('plate', '0 0 40 12',
  '<rect x="1.5" y="1.5" width="37" height="9" rx="2" fill="' + GOLD + '" ' + O + '/>' +
  '<path d="M3 3h34v2H3z" fill="' + GOLD_HI + '" opacity=".45"/>' +
  '<path d="M3 9h34v1.2H3z" fill="' + GOLD_DEEP + '" opacity=".55"/>' +
  '<path d="M8 4.8h24M11 7.6h18" fill="none" stroke="#3c2208" stroke-width="1.4" stroke-linecap="round"/>' +
  '<circle cx="4.6" cy="6" r="1" fill="' + GOLD_DEEP + '"/><circle cx="4.3" cy="5.6" r=".4" fill="' + GOLD_HI + '"/>' +
  '<circle cx="35.4" cy="6" r="1" fill="' + GOLD_DEEP + '"/><circle cx="35.1" cy="5.6" r=".4" fill="' + GOLD_HI + '"/>');

// A velvet drape over the bench front: swags, fold shadows, gold braid and tassels.
const tassels = Array.from({ length: 13 }, (_, i) => 'M' + (4 + i * 7.7).toFixed(1) + ' 31v6').join('');
const DRAPE = svg('drape', '0 0 100 40',
  '<path d="M1 2h98v26q-12 7-24 0q-12 7-25 0q-12 7-25 0q-12 7-24 0z" fill="' + CRIMSON + '" ' + O + '/>' +
  '<path d="M1 18q12 9 25 0q12 9 24 0q13 9 25 0q12 9 24 0v10q-12 7-24 0q-12 7-25 0q-12 7-25 0q-12 7-24 0z" fill="' + CRIMSON_DARK + '" opacity=".42"/>' +
  '<path d="M3 8q23 7 47 0q24 7 47 0M3 16q12 7 23 0q12 7 24 0q12 7 24 0q12 7 23 0" fill="none" stroke="' + CRIMSON_DEEP + '" stroke-width="2.1"/>' +
  '<path d="M6 12q10 4 18 0M31 12q10 4 18 0M55 12q10 4 18 0M79 12q10 4 18 0" fill="none" stroke="#c84c5c" stroke-width="1" opacity=".4"/>' +
  '<path d="M1 3h98" fill="none" stroke="' + GOLD + '" stroke-width="3.2"/>' +
  '<path d="M1 2.4h98" fill="none" stroke="' + GOLD_HI + '" stroke-width=".9" opacity=".7"/>' +
  '<path d="' + tassels + '" fill="none" stroke="' + GOLD + '" stroke-width="1.9" stroke-linecap="round"/>' +
  Array.from({ length: 13 }, (_, i) => '<circle cx="' + (4 + i * 7.7).toFixed(1) + '" cy="37" r="1.1" fill="' + GOLD_HI + '"/>').join(''));
const VELVET = svg('velvet', '0 0 100 40',
  '<path d="M1 2h98v32H1z" fill="#640c1e" ' + O + '/>' +
  '<path d="M8 4v30M22 4v30M36 4v30M50 4v30M64 4v30M78 4v30M92 4v30" fill="none" stroke="#8f1e34" stroke-width="3.6" opacity=".82"/>' +
  '<path d="M13 4v30M27 4v30M41 4v30M55 4v30M69 4v30M83 4v30" fill="none" stroke="#360711" stroke-width="2.6" opacity=".55"/>' +
  '<path d="M1 3h98" fill="none" stroke="' + GOLD + '" stroke-width="3.2"/><path d="M1 2.3h98" fill="none" stroke="' + GOLD_HI + '" stroke-width=".9" opacity=".68"/>' +
  '<path d="M1 32h98" fill="none" stroke="' + GOLD + '" stroke-width="2.6"/><path d="M1 31.4h98" fill="none" stroke="' + GOLD_HI + '" stroke-width=".8" opacity=".55"/>');
const CANDLE = svg('candle', '0 0 14 40',
  '<circle cx="7" cy="9" r="6" fill="#ffd36b" opacity=".2"/>' +
  '<path class="sc-flame" d="M7 2c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z" fill="#ffd36b" ' + O + ' stroke-width="1.3"/>' +
  '<path d="M7 5.5c1.2 1.8 1.6 2.8 1.6 3.8a1.6 1.6 0 0 1-3.2 0c0-1 .4-2 1.6-3.8z" fill="#fff8d6"/>' +
  '<rect x="4" y="14" width="6" height="16" rx="1.5" fill="#f3ede2" ' + O + ' stroke-width="1.5"/>' +
  '<path d="M7.6 14.5h2v15h-2z" fill="#c9bfa9" opacity=".55"/>' +
  '<path d="M5 15v5q0 2 1 2" fill="none" stroke="#fffdf4" stroke-width="1.1" opacity=".8"/>' +
  '<path d="M2 30h10l-1.5 4H3.5zM5 34h4v4H5z" fill="' + GOLD + '" ' + O + ' stroke-width="1.5"/><rect x="2" y="37" width="10" height="3" rx="1" fill="' + GOLD + '" ' + O + ' stroke-width="1.5"/>' +
  '<path d="M3 31h4" stroke="' + GOLD_HI + '" stroke-width=".9" opacity=".7"/>');

// Two regulars for the gallery. Only paths take the stylesheet's silhouette
// fill, so the hat, bonnet and sandwich carry their own classes and colours.
const GHOST = 'M6 46c-1-16 0-40 14-40s15 24 14 40l-4-4-4 4-3-4-3 4-3-4-4 4z';
const REGULAR_TOPHAT = svg('regular', '0 0 40 48',
  '<path d="' + GHOST + '"/><path class="hat" d="M12 14h16l-1.6-12H13.6z"/><path class="brim" d="M7 15h26"/><path class="band" d="M12.6 10h14.8"/><circle class="monocle" cx="25" cy="22" r="3.4"/>');
const REGULAR_BONNET = svg('regular', '0 0 40 48',
  '<path d="' + GHOST + '"/><path class="hat" d="M8 20c0-10 5-15 12-15s12 5 12 15c-4-3-8-4-12-4s-8 1-12 4z"/><path class="band" d="M10 18q10-5 20 0"/>' +
  '<rect class="sandwich" x="24" y="31" width="11" height="6" rx="1.5"/><path class="lettuce" d="M24.6 34h9.8"/>');
export const GALLERY_REGULARS = [REGULAR_TOPHAT, REGULAR_BONNET];

// A wreath for the wig, as a fragment to drop inside the wig's own group so it
// rides on it. Leaves are laid along two arcs over the crown (the wig is drawn
// 120 wide); the berries are gold.
function wreath() {
  const leaves = [];
  const arc = (side) => {
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, x = 60 + side * (31 * Math.sin(t * 1.35)), y = 44 - 36 * Math.sin(t * 1.35) * (0.4 + 0.6 * t) - 2 * t;
      const turn = side * (62 - 70 * t);
      leaves.push('<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="5.6" ry="2.5" transform="rotate(' + turn.toFixed(0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="#5fae6a" ' + O.replace('stroke-width="2"', 'stroke-width="1.2"') + '/>');
      if (i % 2 === 1) leaves.push('<circle cx="' + (x + side * 1.6).toFixed(1) + '" cy="' + (y + 2.4).toFixed(1) + '" r="1.5" fill="' + GOLD + '"/>');
    }
  };
  arc(-1); arc(1);
  return '<g class="sc-laurel">' + leaves.join('') + '</g>';
}
export const LAUREL = wreath();

const SPOT = '<span class="sc-spot" aria-hidden="true"></span>';

// What to add to the stage for a dress: stage classes, then the pieces.
export function dressClasses(dress) {
  return ['gavel-' + dress.gavel, 'wig-' + dress.wig, dress.bench && 'bench-' + dress.bench, dress.banner && 'has-banner', dress.plate && 'has-plate', dress.audience && 'has-regulars', dress.spotlight && 'has-spot']
    .filter(Boolean).map(c => 'sc-' + c).join(' ');
}
export function benchDressing(dress) {
  return (dress.bench === 'drape' ? '<span class="sc-bench-dress">' + DRAPE + '</span>' : dress.bench === 'velvet' ? '<span class="sc-bench-dress">' + VELVET + '</span>' : '') +
    (dress.plate ? '<span class="sc-bench-plate">' + PLATE + '</span>' : '');
}
export function stageDressing(dress) {
  return (dress.banner ? '<span class="sc-banner" aria-hidden="true">' + BANNER + '</span>' : '') +
    (dress.bench === 'velvet' ? '<span class="sc-candle l" aria-hidden="true">' + CANDLE + '</span><span class="sc-candle r" aria-hidden="true">' + CANDLE + '</span>' : '') +
    (dress.spotlight ? SPOT : '');
}
// Small marks for the seats and cards: what a resident's trait is doing here.
const icon = (cls, body) => '<svg class="sc-ico ' + cls + '" viewBox="0 0 12 12" aria-hidden="true" focusable="false">' + body + '</svg>';
const HEART = 'M6 10.6C1.4 7.2 1 4.6 2.4 3.3C3.8 2.1 5.4 2.7 6 4.1c.6-1.4 2.2-2 3.6-.8c1.4 1.3 1 3.9-3.6 7.3z';
export const ROLE_ICONS = {
  spiteful: icon('spiteful', '<path d="M6 .9c.4 2.6 3.6 3.6 3.6 6.6a3.6 3.6 0 0 1-7.2 0C2.4 5.5 3.9 4.5 4.4 3C5 4 5.4 4.5 6 4.5z" fill="#ff6b3d" stroke="#1a0a11" stroke-width=".8" stroke-linejoin="round"/>'),
  loyal: icon('loyal', '<path d="' + HEART + '" fill="#ff8aa0" stroke="#1a0a11" stroke-width=".8" stroke-linejoin="round"/>'),
  sleepy: icon('sleepy', '<path d="M8.6 1.2A4.7 4.7 0 1 0 10.8 8.7A3.8 3.8 0 0 1 8.6 1.2z" fill="#9fd8ff" stroke="#1a0a11" stroke-width=".8" stroke-linejoin="round"/>'),
  gossip: icon('gossip', '<path d="M1.8 1.8h8.4a1 1 0 0 1 1 1v4.6a1 1 0 0 1-1 1H6.4L3.6 11V8.4H1.8a1 1 0 0 1-1-1V2.8a1 1 0 0 1 1-1z" fill="#c9b3ff" stroke="#1a0a11" stroke-width=".8" stroke-linejoin="round"/>'),
  trusts: icon('trusts', '<path d="' + HEART + '" fill="none" stroke="#ff8aa0" stroke-width="1.3" stroke-linejoin="round"/>')
};
export const DRESS_ART = { banner: BANNER, plate: PLATE, drape: DRAPE, velvet: VELVET, candle: CANDLE, regularTopHat: REGULAR_TOPHAT, regularBonnet: REGULAR_BONNET };
