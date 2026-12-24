// SVG catalogue. The only information received from visiting shelves is an
// allowlisted item name. No SVG, styling or external URLs are imported.
import { BASELINE, BODIES, normalizeCreature, torsoScaleFor } from './creatures.js';
import { drawingFrame } from './drawing.js';
import { CANVAS_SIZE } from './stamps.js';

const hats = {
  stovepipe: '<ellipse cy="1" rx="16.5" ry="3.4" fill="#2A1D35"/><path d="M-10.5 0.5l-2.6-17.5q13.1-3.8 26.2 0L10.5 0.5Q0 3.2-10.5 0.5Z" fill="#22172E"/><path d="M-11.2-5.5Q0-2.6 11.2-5.5l.6 4.8Q0 2.2-11.8-.7Z" fill="#7D2B44"/><path d="M-8.2-15.2l1.1 7.8" stroke="#6E5B80" stroke-width="1.3" fill="none"/><path d="M2.6-4.4l3 3.4-3 3.4-3-3.4Z" fill="#E5BE68"/>',
  cap: '<path d="M-13.5-5.5q1.5-13.5 13.5-12.5 12-1 13.5 12.5Q0-2-13.5-5.5Z" fill="#1F565E"/><circle cy="-18" r="2.2" fill="#D9AE66"/><path d="M-13.2-4.8l1.6-6.2q11.6 3.8 23.2 0l1.6 6.2Q0-1.2-13.2-4.8Z" fill="#EDE0C2"/><path d="M-15-4.8q15 4.2 30 0l-.8 4.2Q0 3-14.2-.6Z" fill="#1E3A44"/><path d="M0-10.8v7.6m-3.6-2.8q3.6 5.2 7.2 0M-2-8.8h4" stroke="#E0B866" stroke-width="1.2" fill="none"/>',
  toque: '<path d="M-11.2 0.2l-1.2-7.8q-9.6-6.2-3.4-12.2 3.8-3.4 8.2-1.2 7.6-9.2 15.2 0 7.6-3.4 9.8 3.6 2.4 5.8-6 9.4l-1.2 8Q0 3-11.2 0.2Z" fill="#EFE2C7"/><path stroke="#B68B74" stroke-width="1.2" fill="none" d="M-6.8-13.2l1.8 6.8m12-6.8-1.8 6.8m-5.2-8.2v8.2"/><path d="M-12.2-5.4Q0-2.6 12.2-5.4l-.6 6Q0 3.4-11.6.6Z" fill="#A84436"/>',
  petals: '<path d="M-15-1.5Q-3-18 11-1" fill="#356550"/><path d="M3.5-4.5q4.5-17.5 13.5-9.5-2.5 8.5-13.5 9.5Z" fill="#789D56"/><path d="M-3.5-11.5C-1.5-23.5 12-17.5 5.2-8.8 16-7.6 12 2.2 2-1.6 0 7.8-9.5 4.2-7.8-2.8-19.5 1.2-21.5-10.5-11.8-9.6-17.5-18.8-5.5-19.5-3.5-11.5Z" fill="#C46B6D"/><circle cx="-3.5" cy="-7.6" r="4.1" fill="#E3BE62"/><circle cx="-4.6" cy="-8.7" r="1.1" fill="#F2E2B1" stroke="none"/>',
  coronet: '<path d="M-13.5 0.5l-2.6-15.5 8.4 6.8 7.7-12.2 7.7 12.2 8.4-6.8-2.6 15.5Q0 3.4-13.5 0.5Z" fill="#D59D42"/><path d="M-13.2-4Q0-1.2 13.2-4l.6 4.8Q0 3.6-13.8.8Z" fill="#E8CE82"/><path d="M0-11.2l3.8 4.8-3.8 4.8-3.8-4.8Z" fill="#9E314D"/><circle cx="-12.5" cy="-14.5" r="1.7" fill="#EFE0B7"/><circle cx="12.5" cy="-14.5" r="1.7" fill="#EFE0B7"/><circle cx="0" cy="-20.2" r="1.9" fill="#EFE0B7"/><path d="M-10.8-9.6l1.2 3.8m20.4 0 1.2-3.8" stroke="#F0DFAC" stroke-width="1.1" fill="none"/>',
};
const coats = {
  tails: '<path d="M-25 0Q0 4 25 0L24 23l-15 3-9-6-9 6-15-3Z" fill="#2B1C34"/><path d="M-10.5 0L0 15.5 10.5 0Q0 4-10.5 0Z" fill="#EED8B4"/><path d="M-19 0.8l8.5-.4L0 16.2l-13.5-5.6 2.8-2.6Zm38 0-8.5-.4L0 16.2l13.5-5.6-2.8-2.6Z" fill="#7D2B44"/><circle cx="0" cy="18.2" r="1.4" fill="#E5BE68" stroke="none"/><circle cx="0" cy="22.4" r="1.4" fill="#E5BE68" stroke="none"/>',
  sailor: '<path d="M-25 0Q0 3 25 0L24 22Q0 26-24 22Z" fill="#1A4B5B"/><path d="M-22 1L0 14.2 22 1Q0 4.5-22 1Z" fill="#236172"/><path d="M-20.5 3.4L0 15.6 20.5 3.4M-21.5 9.2L-7 17.5M21.5 9.2L7 17.5" stroke="#EDE0C2" stroke-width="2.1" fill="none"/><path d="M-2.4 13.8h4.8l1.6 6.8L0 18.6l-4 2Z" fill="#9E3545"/>',
  apron: '<path d="M-26 4.8Q0 8 26 4.8v6.2Q0 14-26 11Z" fill="#A84436"/><path d="M-13 0q13 4.2 26 0l8 22Q0 26.5-21 22Z" fill="#EFE0BE"/><path d="M-8.5 11.5H8.5Q6 22 0 22T-8.5 11.5Z" fill="#C88560"/><path d="M-6 14.2H6" stroke="#8F4C3B" stroke-width="1.1" fill="none"/>',
  leaves: '<path d="M0 3Q-17-6-26 8l11 3-6 9q11 4 21-4 10 8 21 4l-6-9 11-3Q17-3 0 3Z" fill="#2D5742"/><path d="M0 5q-15-6-22 7 7 3 12 0l-4 6q8 3 14-4 6 7 14 4l-4-6q5 3 12 0Q15-1 0 5Z" fill="#467659"/><path d="M-18 10q18-9 36 0M0 5v10" fill="none" stroke="#90B56B" stroke-width="1.3"/>',
  ermine: '<path d="M-25 1q25 4 50 0l2 22Q0 27.5-27 23Z" fill="#5E2357"/><path d="M-25 0C-30 6.5-18 10.5-12 8.2Q-6 14.2 0 9.6Q6 14.2 12 8.2C18 10.5 30 6.5 25 0Q0 6.5-25 0Z" fill="#EDE0BE"/><path d="M-16 4.4l1.6 2.1m5.4-.4 1.6 2.1m22.8-3.8-1.6 2.1m-5.4-.4-1.6 2.1M0 3.2v2.4" stroke="#241421" stroke-width="1.35"/>',
};
const charms = {
  bow: '<path d="M0 0Q-14-11-11 0q-3 11 11 2 14 9 11-2Q14-11 0 0Z" fill="#A8354C"/><path d="M-7.5-2.5q3 1.5 5 2m10-2q-3 1.5-5 2" stroke="#5E1A2A" stroke-width="1.1" fill="none"/><circle r="3.2" fill="#E0B663"/>',
  shell: '<path d="M-9.5 0Q-5-11.5 0-6 5.5-11.5 9.5 0L1.5 7H-1.5Z" fill="#DC9D73"/><path d="M-5.5-1.8l4.2 6.2 1.3-8.6 1.5 8.6 4-6.2" stroke="#995246" stroke-width="1.1" fill="none"/>',
  spoon: '<path d="M-5.5 8.5l7.5-11.5" stroke="#241421" stroke-width="5.2"/><path d="M-5.5 8.5l7.5-11.5" stroke="#D8B675" stroke-width="2.5"/><ellipse fill="#EDE0C2" rx="4.2" ry="5.2" cy="-6" transform="rotate(32)"/>',
  beetle: '<ellipse rx="6.2" ry="8.2" fill="#8C2C4D"/><path d="M0-6.2V7.2M-6.2-4.8l12.4.8" stroke="#241421" stroke-width="1.2"/><circle cx="-2.8" cy="-0.4" r="1.1" fill="#E0B96B" stroke="none"/><circle cx="2.8" cy="2" r="1.1" fill="#E0B96B" stroke="none"/>',
  star: '<path d="M0-11l3 6.8 7 3.2-6 3.2L0 10l-4-7.8-6-3.2 7-3.2Z" fill="#E3BE62"/><circle r="2.6" fill="#722854"/>',
};
const auras = {
  fireflies: '<g class="wd-motes" fill="#e1ff8a" stroke="#fffada" stroke-width="1"><path d="M-32-8l2 5 4 2-4 1-2 6-2-6-4-1 4-2ZM34 7l2 5 4 2-4 1-2 6-2-6-4-1 4-2Z"/><circle cx="-28" cy="16" r="2"/><circle cx="30" cy="-15" r="2.2"/></g>',
  lunar: '<g class="wd-motes" stroke="#51426a"><path d="M23-26a9 9 0 1 0 9 11q-11 3-9-11Z" fill="#fff2b4"/><path d="M-33 4l4 7 7 3-7 4-4 7-3-7-7-4 7-3Z" fill="#bde6ff"/><circle cx="-26" cy="-9" r="3" fill="#e6d4ff"/><circle cx="33" cy="13" r="4" fill="#fff4c9"/></g>',
  monarch: '<g class="wd-motes" fill="#fabd7a" stroke="#62304f"><path d="M-29-14q-23-19-16 1 0 8 12 7-12 9 0 12 7-5 4-20ZM29 9q23-19 16 1 0 8-12 7 12 9 0 12-7-5-4-20Z"/><circle cx="-38" cy="-13" r="3" fill="#ffeaa9"/><circle cx="38" cy="10" r="3" fill="#ffeaa9"/></g>',
};
const rooms = {
  attic: ['#3c2a4f','#191b37','#d89075','#ffca76'], pier: ['#173448','#275260','#77638d','#b7f4e5'],
  bakery: ['#673944','#372233','#db7559','#ffd392'], glade: ['#22453c','#1d283a','#61a97e','#dcefa2'],
  royal: ['#522056','#251d43','#bc84ac','#ffdf8e'],
};
const furniture = {
  harp: '<path d="M11 8L51 15 14 54Z" fill="#361e44"/><path stroke="#f7de9d" stroke-width="1.5" d="M20 10v37m6-38v31m6-29v23m6-22v15m6-14v7"/><path d="M10 54 9 8q9 7 16 2t26 5Q43 41 15 54H9h26" fill="none" stroke="#e5a54f" stroke-width="5"/><path d="M3 8q6-12 12 0L9 18Z" fill="#f7d887"/>',
  scope: '<path d="M26 29 11 57M26 29l16 28M26 29l-1 28" stroke="#d29e66" stroke-width="4"/><g transform="rotate(-32 30 23)"><path d="M4 20h34v7H4Z" fill="#d69a57"/><path d="M18 16h34v14H18Z" fill="#46777b"/><path d="M44 13h10v20H44Z" fill="#efbb6b"/><ellipse cx="54" cy="23" rx="4" ry="10" fill="#97dfec"/></g><circle cx="26" cy="29" r="4" fill="#f2e3b5"/>',
  stove: '<path d="M14 2h10v20H14ZM9 52h7v6H9Zm34 0h7v6h-7Z" fill="#896576"/><rect x="7" y="18" width="45" height="36" rx="5" fill="#ad514c"/><path d="M12 45V33q18-15 34 0v12Z" fill="#512b43"/><path d="M22 44q-4-3 3-9l4 5 4-8q7 5 4 12Z" fill="#fbbc60"/><path stroke="#f3ca89" stroke-width="3" d="M12 22h12m7 0h14M7 50h45"/>',
  basin: '<path d="M17 55 22 40H38l5 15Z" fill="#c28e64"/><path d="M5 28q25-4 50 0Q30 66 5 28Z" fill="#94b2d2"/><ellipse cx="30" cy="28" rx="25" ry="7" fill="#8adfd9"/><path d="M46 27V12q-5-10-12-2" stroke="#ebcf87" stroke-width="4" fill="none"/><circle cx="20" cy="21" r="8" fill="#d4faf3"/><circle cx="30" cy="24" r="5" fill="#b3f6ed"/><circle cx="14" cy="10" r="4" fill="#d4faf3"/>',
  cabinet: '<rect x="8" y="7" width="44" height="50" rx="3" fill="#87516a"/><path d="M12 11h36v37H12Z" fill="#271530"/><path stroke="#c48769" stroke-width="3" d="M9 29h42m-22-19v38"/><path fill="#84cdc7" d="M17 15h5v5l4 6H14l3-6zm17 26 7-8 5 9-6 4z"/><path fill="#f1bc6d" d="M18 43q-5-11 7-9l-3 9Zm20-18q-8-5-2-10t9 6l-3 4Z"/>',
};
// Small reversible designs follow the blush anchors. Mirror one motif for
// both cheeks so they turn with the face and leave the mouth unobstructed.
const markings = {
  freckles: '<g stroke="#7b3c2c" stroke-width=".7" fill="#ffdc79"><circle cx="-2.7" cy="1.1" r="1.25"/><circle cx="2.8" cy=".2" r="1"/><path d="M0-3.7.9-1 2.4 0 .8.8 0 3.4-.8.8-2.4 0-.9-1Z" fill="#fff2aa"/></g>',
  vines: '<g stroke="#193c45" stroke-width=".7" fill="#74e4bd"><path d="M-4 2Q1 2 4-3" fill="none" stroke-width="1.3"/><path d="M-2 2Q-5-2-2-3 1-1-2 2M0 1Q4 0 4 3 1 4 0 1M2-1Q-1-2 1-4 3-4 2-1"/></g>',
  constellation: '<g stroke="#41307c" stroke-width=".6" fill="#bde6ff"><path d="M-4 2 0-1 3 1 5-3" stroke-width="1.3" fill="none"/><path d="M0-4 1-1.8 3-1 1 0 0 2-1 0-3-1-1-1.8Z" fill="#fff2ba"/><circle cx="-4" cy="2" r="1.1"/><circle cx="3" cy="1" r="1.2"/><circle cx="5" cy="-3" r="1"/></g>',
};
export const pieces = { hat: hats, wear: coats, charm: charms, room: rooms, furniture, aura: auras, mark: markings };

export function safeLook(raw) {
  return Object.fromEntries(Object.entries(pieces).map(([slot, catalogue]) => {
    const id = raw?.[slot];
    return [slot, typeof id === 'string' && Object.hasOwn(catalogue, id) ? id : ''];
  }));
}

export function roomScene(raw) {
  const { room, furniture: item } = safeLook(raw);
  const [top, bottom, trim, light] = rooms[room || 'attic'];
  const ornament = room === 'glade' ? '<path d="M0 0h320Q250 31 172 9T0 46" fill="#548a5e"/><path d="M50 5q-2 48 18 47Q34 12 50 5" fill="#aad385"/>'
    : room === 'pier' ? '<path d="M0 22q40 34 80 0t80 0 80 0 80 0" stroke="#869ea5" stroke-width="2" fill="none"/>'
    : room === 'bakery' ? '<path d="M5 0v34M15 0v21M25 0v34M35 0v21M45 0v34M55 0v21M65 0v34M75 0v21" stroke="#e29c7f" stroke-width="7"/>'
    : room === 'royal' ? '<path d="M0 0h320v120Q267 82 270 16 160 65 50 16 51 91 0 120Z" fill="#8f467c" stroke="#fbd286" stroke-width="2"/>'
    : '<path d="M0 10h320M0 13l40 25M320 13l-40 25" stroke="#885e66" stroke-width="10"/>';
  return '<div class="wd-scene" aria-hidden="true"><svg viewBox="0 0 320 160" preserveAspectRatio="none">' +
    '<path fill="'+top+'" d="M0 0h320v160H0Z"/><path fill="'+bottom+'" d="M0 37h320v123H0Z"/>' +
    '<path d="M35 109V66a26 26 0 1 1 52 0v43Z" fill="'+trim+'" stroke="'+light+'" stroke-width="3"/>' +
    '<path d="M55 52a14 14 0 1 0 18 18q-18 0-18-18Z" fill="'+light+'"/>' +
    '<path d="M61 41v68M39 75h44M26 111h69M0 135h320" stroke="'+bottom+'" stroke-width="4"/>' +
    '<path fill="'+light+'" d="M257 0v30l6 5v17h-12V35l6-5V0ZM101 43l2 6 4 2-4 1-2 6-2-6-4-1 4-2Z"/>'+
    ornament+'<path d="M0 139h320v21H0Z" fill="'+trim+'"/><path d="M0 142h320M110 142l-12 18m112-18 12 18" stroke="'+light+'" stroke-width="2"/></svg>'+
    (item ? furnitureIcon(item) : '')+'</div>';
}
function furnitureIcon(id) {
  return '<svg class="wd-furniture" aria-hidden="true" viewBox="0 0 60 60" stroke="#26192c" stroke-width="1.6" stroke-linejoin="round">'+furniture[id]+'</svg>';
}

export function itemIcon(slot, id) {
  if (!id || !Object.hasOwn(pieces,slot) || !Object.hasOwn(pieces[slot],id)) return '';
  if (slot === 'room') return roomScene({ room: id });
  if (slot === 'furniture') return furnitureIcon(id);
  const views = { hat:'-24 -23 48 41', wear:'-27 -9 54 36', charm:'-17 -14 34 28', aura:'-48 -35 96 70', mark:'-8 -6 16 12' };
  return '<svg aria-hidden="true" viewBox="'+views[slot]+'" stroke="#361e33" stroke-width="1.5" stroke-linejoin="round">'+pieces[slot][id]+'</svg>';
}

// Explicit per-body tailoring table so every hat, coat, and charm conforms to
// the exact silhouette of each of the 16 creature body plans.
export const BODY_FIT = {
  pear:     { hat:{x:0,y:-30,s:.88},   wear:{x:0,y:13.5,w:1.22,h:1.08},   charm:{x:0,y:17.5,s:.68} },
  tower:    { hat:{x:1,y:-40,s:.74},   wear:{x:.5,y:-8,w:.88,h:1.45},     charm:{x:.5,y:-3,s:.62} },
  lump:     { hat:{x:3,y:-31,s:.86,r:5}, wear:{x:-2,y:14.5,w:1.30,h:1.02}, charm:{x:-1,y:18.5,s:.66} },
  bulb:     { hat:{x:0,y:-38,s:.94},   wear:{x:0,y:11,w:.62,h:1.18},      charm:{x:0,y:15.5,s:.54} },
  bean:     { hat:{x:4,y:-35,s:.82,r:8}, wear:{x:-7,y:2,w:1.15,h:1.45,r:8}, charm:{x:-5,y:8.5,s:.62} },
  slug:     { hat:{x:-6,y:-6.5,s:.82,r:-6}, wear:{x:-6,y:25,w:1.25,h:.82}, charm:{x:-8,y:28.5,s:.58} },
  spindle:  { hat:{x:0,y:-39.5,s:.62}, wear:{x:0,y:-13,w:.84,h:1.55},     charm:{x:0,y:-8,s:.56} },
  gown:     { hat:{x:0,y:-33.5,s:.86}, wear:{x:0,y:1,w:1.24,h:1.62},      charm:{x:0,y:6.5,s:.68} },
  tuft:     { hat:{x:0,y:-27.5,s:.90}, wear:{x:0,y:17.8,w:1.32,h:.98},   charm:{x:0,y:21.5,s:.64} },
  stack:    { hat:{x:0,y:-36.5,s:.82}, wear:{x:0,y:-10,w:1.32,h:1.82},    charm:{x:0,y:-4.5,s:.68} },
  carapace: { hat:{x:0,y:-25,s:.78},   wear:{x:0,y:22.5,w:1.38,h:.66},    charm:{x:0,y:26,s:.52} },
  grub:     { hat:{x:0,y:-38.5,s:.66}, wear:{x:0,y:-12,w:.96,h:1.52},     charm:{x:0,y:-7,s:.58} },
  shard:    { hat:{x:0,y:-34,s:.76},   wear:{x:0,y:-9,w:1.12,h:1.62},     charm:{x:0,y:-3.5,s:.62} },
  urn:      { hat:{x:0,y:-38.5,s:.84}, wear:{x:0,y:23,w:1.20,h:.94},      charm:{x:0,y:27.5,s:.60} },
  sprout:   { hat:{x:0,y:-40,s:.56},   wear:{x:0,y:-13,w:.96,h:.78},      charm:{x:0,y:-7.5,s:.54} },
  owlet:    { hat:{x:0,y:-23.5,s:.76}, wear:{x:0,y:14,w:1.32,h:1.04},     charm:{x:0,y:18,s:.66} },
};

let clipSeq = 0;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const group = (name, x, y, sx, sy, part, rot = 0) =>
  '<g class="wd-' + name + '" transform="translate(' + x + ' ' + y + ')' + (rot ? ' rotate(' + rot + ')' : '') + ' scale(' + sx + ' ' + sy + ')">' + part + '</g>';

function handDrawnFit(art) {
  const frame = drawingFrame(art?.bounds);
  const height = frame ? art.bounds.height * frame.scale * 100 : 84;
  const width = frame ? art.bounds.width * frame.scale * 100 : 70;
  const hatS = clamp(width / 58, 0.55, 0.95);
  const wearY = 47 - height * 0.34;
  const wearW = clamp(width / 48, 0.55, 1.15);
  const wearH = clamp(height / 76, 0.65, 1.15);
  let markX = 0;
  let cheekY = 47 - height * 0.52;
  let markEdge = width * 0.22;
  const eyeStamp = frame && Array.isArray(art?.stamps)
    ? art.stamps.find(s => s && (s.kind === 'eyes' || s.kind === 'bigeye' || s.kind === 'deadeyes') && Number.isFinite(s.x) && Number.isFinite(s.y))
    : null;
  if (eyeStamp) {
    const sx = (frame.left + (eyeStamp.x / CANVAS_SIZE) * frame.scale) * 100 - 50;
    const sy = (frame.top + (eyeStamp.y / CANVAS_SIZE) * frame.scale) * 100 - 50;
    markX = clamp(sx, -22, 22);
    cheekY = clamp(sy + Math.max(5, (eyeStamp.size || 24) * frame.scale * 0.22), 47 - height + 10, 40);
    markEdge = clamp((eyeStamp.size || 24) * frame.scale * 0.26, 7, width * 0.3);
  }
  return {
    hat: { x: 0, y: 47 - height + 4, s: hatS },
    wear: { x: 0, y: wearY, w: wearW, h: wearH },
    charm: { x: 0, y: wearY + 5.5 * wearH, s: Math.min(wearW, wearH) * 0.78 },
    mark: { x: markX, y: cheekY, edge: markEdge, size: clamp(Math.min(width / 46, height / 40), 0.7, 1.35) },
  };
}

// Match the creature renderer's hip, torso, and lean transforms so clothes
// breathe and walk in lockstep with .cr-torso. Hand drawings use the measured
// visible ink box (and placed eye stamps when present).
export function wardrobeSVG(raw, art) {
  const look = safeLook(raw);
  if (!look.hat && !look.wear && !look.charm && !look.aura && !look.mark) return '';
  const c = art?.creature && normalizeCreature(art.creature);
  const body = c && BODIES[c.body];
  const auraLayer = look.aura ? auras[look.aura] : '';
  if (body) {
    const fit = BODY_FIT[body.id] || BODY_FIT.pear;
    const eyes = body.anchors.eyes;
    const small = body.tags.includes('smallFace');
    const markSize = eyes.scale * (small ? 0.76 : 0.96);
    const markEdge = eyes.spread * c.tune.eyeSpread * (small ? 1.02 : 1.28);
    const markY = eyes.y + (small ? 6.4 : 7.0) * eyes.scale;
    const markingsLayer = look.mark
      ? [-1, 1].map(side => group('mark', eyes.x + side * markEdge, markY, side * markSize, markSize, markings[look.mark])).join('')
      : '';
    const wearLayer = look.wear ? group('wear', fit.wear.x, fit.wear.y, fit.wear.w, fit.wear.h, coats[look.wear], fit.wear.r || 0) : '';
    const hatLayer = look.hat ? group('hat', fit.hat.x, fit.hat.y, fit.hat.s, fit.hat.s, hats[look.hat], fit.hat.r || 0) : '';
    const charmLayer = look.charm ? group('charm', fit.charm.x, fit.charm.y, fit.charm.s, fit.charm.s, charms[look.charm]) : '';
    const stretch = torsoScaleFor(c);
    const clipId = 'wdc' + (++clipSeq);
    return '<svg xmlns="http://www.w3.org/2000/svg" class="wd-overlay" aria-hidden="true" viewBox="-72 -72 144 144" width="480" height="480">' +
      '<defs><clipPath id="' + clipId + '"><path d="' + body.path + '"/></clipPath></defs>' +
      '<g transform="translate(0 -40) scale(1 ' + stretch + ') translate(0 40)">' +
      auraLayer +
      '<g class="cr-torso" transform="rotate(' + c.tune.lean + ' 0 ' + BASELINE + ')">' +
      '<g class="wd-attire" stroke="#241421" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round">' +
      (markingsLayer || wearLayer ? '<g clip-path="url(#' + clipId + ')">' + markingsLayer + wearLayer + '</g>' : '') +
      hatLayer + charmLayer +
      '</g></g></g></svg>';
  }
  const fit = handDrawnFit(art);
  const markingsLayer = look.mark
    ? [-1, 1].map(side => group('mark', fit.mark.x + side * fit.mark.edge, fit.mark.y, side * fit.mark.size, fit.mark.size, markings[look.mark])).join('')
    : '';
  return '<svg xmlns="http://www.w3.org/2000/svg" class="wd-overlay" aria-hidden="true" viewBox="-50 -50 100 100" width="480" height="480">' +
    '<g class="wd-attire" stroke="#241421" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round">' +
    auraLayer + markingsLayer +
    (look.hat ? group('hat', fit.hat.x, fit.hat.y, fit.hat.s, fit.hat.s, hats[look.hat]) : '') +
    (look.wear ? group('wear', fit.wear.x, fit.wear.y, fit.wear.w, fit.wear.h, coats[look.wear]) : '') +
    (look.charm ? group('charm', fit.charm.x, fit.charm.y, fit.charm.s, fit.charm.s, charms[look.charm]) : '') +
    '</g></svg>';
}
