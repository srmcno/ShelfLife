// SVG catalogue. The only information received from visiting shelves is an
// allowlisted item name. No SVG, styling or external URLs are imported.
import { BASELINE, BODIES, LEGS, normalizeCreature } from './creatures.js';
import { drawingFrame } from './drawing.js';

const hats = {
  stovepipe: '<path d="M-10 0l-3-17q12-4 25 0L10 0Z" fill="#352744"/><path d="M-11-6h22v5h-22Z" fill="#a7475b"/><ellipse rx="17" ry="3" fill="#4e3752"/><path d="M-8-15l1 7" stroke="#897198"/><path d="M4-8l3 4-3 4-3-4Z" fill="#ffd978"/>',
  cap: '<path d="M-13-4q1-14 15-11 10 2 11 13" fill="#337778"/><circle cy="-16" r="2" fill="#f5c57c"/><path d="M-13-3l2-7q12 4 23 0l2 7Z" fill="#fff3d5"/><path d="M-15-4q11 4 30 0L14 2Q0 5-15 2Z" fill="#325b65"/><path d="M0-9v9m-4-4q4 7 8 0M-2-7h4" stroke="#f5cf77" fill="none"/>',
  toque: '<path d="M-11 0l-1-8q-10-7-3-12 4-3 8-1 6-9 14 0 9-4 11 4 2 6-6 9L11 0Z" fill="#fff0d7"/><path stroke="#cf987e" d="M-7-13l2 7m12-7-2 7"/><path d="M-12-5h24v6h-24Z" fill="#d9654d"/>',
  petals: '<path d="M-14-2Q-2-20 12-1" fill="#49856a"/><path d="M4-5q4-18 13-10-2 9-13 10" fill="#9ac26c"/><path d="M-4-12C-2-24 12-18 5-9 16-8 12 2 2-2 0 8-10 4-8-3-20 1-22-11-12-10-18-19-6-20-4-12Z" fill="#ec9189"/><circle cx="-4" cy="-8" r="4" fill="#ffe07b"/>',
  coronet: '<path d="M-13 0l-3-16 9 7 7-12 7 12 9-7-3 16Z" fill="#f5be5b"/><path d="M-13-4H13v5h-26Z" fill="#fff4ab"/><path d="M0-12l4 5-4 5-4-5Z" fill="#de5774"/><path d="M-12-10l1 4m22 0 1-4" stroke="#fff7bf"/>',
};
const coats = {
  tails: '<path d="M-21 1L0 4l21-3-2 14-15 4-4-5-4 5-15-4Z" fill="#40304a"/><path d="M-10 1L0 15 11 1 0 4Z" fill="#ffe5bd"/><path d="M-18 2l8 1L0 16l-12-6 2-2Zm36 0-8 1L0 16l12-6-2-2Z" fill="#9f435f"/>',
  sailor: '<path d="M-21 1H21L18 13Q0 20-18 13Z" fill="#246777"/><path d="M-20 2L0 13 20 2M-20 8l12 6M20 8 8 14" stroke="#fff2d3" stroke-width="2.5" fill="none"/>',
  apron: '<path d="M-22 5H22v6h-44Z" fill="#ce634d"/><path d="M-11 0q11 4 22 0l5 16q-16 6-32 0Z" fill="#fff0cf"/><path d="M-8 10H8Q0 23-8 10Z" fill="#eba479"/>',
  leaves: '<path d="M0 5q-18-9-23 7 8 3 13 0l-4 5q8 3 14-5 5 8 14 5l-4-5q7 4 13 0Q18-4 0 5Z" fill="#508669"/><path d="M-17 9q17-9 34 0" fill="none" stroke="#a8d379"/>',
  ermine: '<path d="M-18 2q18 4 36 0l4 14q-21 6-44 0Z" fill="#843c77"/><path d="M-21 1C-28 7-16 11-11 9Q-6 15 0 10Q6 15 11 9C17 11 28 6 21 1Q0 8-21 1Z" fill="#fff0cd"/><path d="M-16 5l2 2m5 0 2 2m23-4-2 2m-5 0-2 2"/>',
};
const charms = {
  bow: '<path d="M0 0Q-15-12-11 0q-4 12 11 2 15 10 11-2Q15-12 0 0Z" fill="#dc5367"/><circle r="3" fill="#ffcf7c"/>',
  shell: '<path d="M-9 0Q-5-12 0-6 6-12 9 0L1 7H-1Z" fill="#ffbc8b"/><path d="M-5-2l4 6 1-9 2 9 3-6" stroke="#bd6d5e" fill="none"/>',
  spoon: '<path d="M-5 8l7-11" stroke="#3c2431" stroke-width="5"/><path d="M-5 8l7-11" stroke="#f6d798" stroke-width="2.5"/><ellipse fill="#fff1d1" rx="4" ry="5" cy="-6" transform="rotate(32)"/>',
  beetle: '<ellipse rx="6" ry="8" fill="#ae3e62"/><path d="M0-6V7M-6-6l12 1"/><circle cx="-3" r="1"/><circle cx="3" cy="2" r="1"/>',
  star: '<path d="M0-11l3 7 7 3-6 3-4 8-4-8-6-3 7-3Z" fill="#ffdd72"/><circle r="2.4" fill="#9e4075"/>',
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

function fittedParts(look, body, bounds) {
  const frame = drawingFrame(bounds);
  const height = frame ? bounds.height * frame.scale * 100 : 84;
  const width = frame ? bounds.width * frame.scale * 100 : 70;
  const top = body?.anchors.top || { x: 0, y: 47-height, scale: Math.min(1.2,width/45) };
  const bottom = body ? body.base : 47;
  // Sprouts have almost no belly beneath their mouth. Fasten their
  // clothes around the stem instead of flattening them at the feet.
  const stem = body?.id === 'sprout';
  const y = stem ? -23 : body ? Math.max(body.anchors.mouth.y + 5, body.base - 23) : bottom - height * .27;
  const w = stem ? .51 : body ? body.anchors.detail.w / 31 : Math.min(1.7,width/46);
  const h = stem ? .82 : Math.min(1.23, (bottom-y)/18);
  const group = (name, x, y, sx, sy, part) => '<g class="wd-'+name+'" transform="translate('+x+' '+y+') scale('+sx+' '+sy+')">'+part+'</g>';
  let markingsLayer = '';
  if (look.mark) {
    const eyes = body?.anchors.eyes;
    const small = body?.tags.includes('smallFace');
    const size = eyes ? eyes.scale * (small ? .78 : 1) : Math.min(1.45, width/43, height/36);
    const edge = eyes ? eyes.spread * (small ? 1 : 1.31) : width * .27;
    const middle = eyes ? eyes.x : 0;
    const cheekY = eyes ? eyes.y + (small ? 7 : 8.4) * eyes.scale : bottom - height * .44;
    markingsLayer = [-1,1].map(side=>group('mark',middle+side*edge,cheekY,side*size,size,markings[look.mark])).join('');
  }
  return '<g class="wd-attire" stroke="#361e33" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">' +
    (look.aura ? auras[look.aura] : '') + markingsLayer +
    (look.hat ? group('hat',top.x,top.y+4,top.scale,top.scale,hats[look.hat]) : '') +
    (look.wear ? group('wear',0,y,w,h,coats[look.wear]) : '') +
    (look.charm ? group('charm',0,y+6*h,stem ? .78 : Math.min(w,h),stem ? .78 : Math.min(w,h),charms[look.charm]) : '') +
    '</g>';
}

// Match the creature renderer's hip and lean transforms. Drawings use the
// measured visible ink box, never the original canvas's transparent border.
export function wardrobeSVG(raw, art) {
  const look = safeLook(raw);
  if (!look.hat && !look.wear && !look.charm && !look.aura && !look.mark) return '';
  const c = art?.creature && normalizeCreature(art.creature);
  const body = c && BODIES[c.body];
  const size = body ? 144 : 100;
  const legs = c && LEGS[c.parts.legs];
  const stretch = legs && c.parts.legs !== 'none' ? Math.min(1,(BASELINE - legs.length + 43)/(body.base + 40)) : 1;
  const tilt = c ? 'translate(0 -40) scale(1 '+stretch+') translate(0 40) rotate('+c.tune.lean+' 0 '+BASELINE+')' : 'translate(0 0)';
  return '<svg xmlns="http://www.w3.org/2000/svg" class="wd-overlay" aria-hidden="true" viewBox="'+
    (-size/2)+' '+(-size/2)+' '+size+' '+size+'" width="480" height="480"><g transform="'+tilt+'">'+
    fittedParts(look,body,body ? null : art?.bounds)+'</g></svg>';
}
