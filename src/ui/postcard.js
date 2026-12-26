import { hasFounder } from '../access.js';
// A postcard: the shelf, drawn to a canvas with a note and a caption, so a
// player can send the residents somewhere they cannot follow. Everything is
// drawn from the same sources the shelf uses (the creature renderer, the
// stamp art, the prop art), so the picture matches what is on screen.
import { wardrobeSVG } from '../art/wardrobe.js';
import { albumCast, momentCaption } from '../album-state.js';
import { PLAY_URL } from '../backup.js';
import { effectiveDecor } from './showroom.js';
import { ROOMS, WOODS, ACCENTS, WALLS, roomTone, shelfWoodInk } from '../content/decor.js';
import { storyState } from '../engine/stories.js';
import { state, save } from '../state.js';
import { PROPS, PROP_ART } from '../content/props.js';
import { POSTCARD_CAPTIONS } from '../content/postcards.js';
import { MOOD_BUBBLES } from '../content/bubbles.js';
import { renderCreatureSVG, normalizeCreature, PALETTES, BODIES } from '../art/creatures.js';
import { TRAIT_BY_ID } from '../content/traits.js';
import { footY } from '../art/sprite.js';
import { drawingFrame } from '../art/drawing.js';
import { STAMP_SVG, CANVAS_SIZE, STAMP_SCALE } from '../art/stamps.js';
import { moodOf, isAsleep } from '../engine/tick.js';
import { totalBond } from '../engine/unlocks.js';
import { toast } from './toast.js';
import { isNative, saveFile, shareFile } from '../native.js';
import { displayHelpNote } from '../engine/mischief.js';

const W = 1080, H = 1350;
const COLS = 6;

const veil = document.getElementById('postcardVeil');
const img = document.getElementById('postcardImg');
const video = document.getElementById('postcardVideo');
const frame = document.getElementById('postcardFrame');
const meta = document.getElementById('postcardMeta');
const shareBtn = document.getElementById('postcardShare');
const saveBtn = document.getElementById('postcardSave');
const clipBtn = document.getElementById('postcardClip');
const againBtn = document.getElementById('postcardAgain');
const closeBtn = document.getElementById('postcardClose');
const hint = document.getElementById('postcardHint');

let lastBlob = null;
let lastUrl = null;
let lastMime = 'image/png';
let lastCaption = '';
let lastThumb = null;
let videoUrl = null;
let clipRecorder = null;
let clipRaf = 0;
let clipTimer = 0;
let clipStream = null;
let clipActive = false;
let clipToken = 0;

const CLIP_MS = 4200;
const CLIP_FPS = 24;

function canRecordClips() {
  return typeof MediaRecorder !== 'undefined'
    && typeof HTMLCanvasElement !== 'undefined'
    && typeof HTMLCanvasElement.prototype.captureStream === 'function';
}

function pickClipMime() {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return 'video/webm';
  for (const type of ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4']) {
    try { if (MediaRecorder.isTypeSupported(type)) return type; } catch {}
  }
  return 'video/webm';
}

function cancelClip(restoreImg = true) {
  clipToken++;
  if (clipRaf) { cancelAnimationFrame(clipRaf); clipRaf = 0; }
  if (clipTimer) { clearTimeout(clipTimer); clipTimer = 0; }
  const rec = clipRecorder;
  clipRecorder = null;
  if (rec) {
    rec.ondataavailable = null;
    rec.onstop = null;
    rec.onerror = null;
    try { if (rec.state !== 'inactive') rec.stop(); } catch {}
  }
  if (clipStream) {
    clipStream.getTracks().forEach(t => { try { t.stop(); } catch {} });
    clipStream = null;
  }
  clipActive = false;
  if (videoUrl) { URL.revokeObjectURL(videoUrl); videoUrl = null; }
  if (video) {
    try { video.pause(); } catch {}
    video.removeAttribute('src');
    video.load?.();
    video.hidden = true;
  }
  if (restoreImg && img) img.hidden = false;
  if (clipBtn) {
    clipBtn.disabled = false;
    clipBtn.textContent = 'Record 5s clip';
  }
  lastMime = 'image/png';
}


const pick = a => a[Math.floor(Math.random() * a.length)];
const cssVar = (name, fallback) => (getComputedStyle(document.body).getPropertyValue(name) || '').trim() || fallback;
const XMLNS = 'http://www.w3.org/2000/svg';

function withNs(svg) {
  return svg.includes('xmlns=') ? svg : svg.replace('<svg', '<svg xmlns="' + XMLNS + '"');
}

function loadSvg(svg) {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

function loadUrl(src) {
  return new Promise(resolve => {
    if (!src) return resolve(null);
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

// Decoded images keyed by source, so a redraw ("Another") and the preload
// above share the work with the draw loop.
const imageCache = new Map();
function cached(key, load) {
  if (!key) return Promise.resolve(null);
  if (!imageCache.has(key)) {
    if (imageCache.size > 60) imageCache.clear();
    imageCache.set(key, load());
  }
  return imageCache.get(key);
}
const loadSvgCached = svg => cached(svg, () => loadSvg(svg));
const loadUrlCached = src => cached(src, () => loadUrl(src));

// Prop art is themed with CSS variables the image loader cannot see; resolve
// them against the current room first.
const PROP_FALLBACK = { wood: '#5C3A47', 'wood-lip': '#7A4C5B', pink: '#FF8FB8', amber: '#F2B441', mint: '#7FD8C0', blood: '#A32C3C', 'bone-dim': '#C9BCAE', bone: '#F2E9DC' };
function propSvg(kind) {
  const raw = PROP_ART[kind];
  if (!raw) return null;
  return withNs(raw.replace(/var\(--([a-z-]+)\)/g, (m, name) => cssVar('--' + name, PROP_FALLBACK[name] || '#888888')));
}

function creatureSvg(creature, size) {
  const c = normalizeCreature(creature);
  return { svg: '<svg xmlns="' + XMLNS + '" viewBox="-72 -72 144 144" width="' + size + '" height="' + size + '">' + renderCreatureSVG(c, { inner: true, still: true }) + '</svg>', foot: footY(c) };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function wrap(ctx, text, maxWidth, maxLines) {
  const out = [];
  text.split('\n').forEach(par => {
    let line = '';
    par.split(' ').forEach(word => {
      const t = line ? line + ' ' + word : word;
      if (ctx.measureText(t).width > maxWidth && line) { out.push(line); line = word; } else line = t;
    });
    out.push(line);
  });
  if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] = out[maxLines - 1].replace(/\s+\S*$/, '') + '…'; }
  return out;
}

export async function loadFonts() {
  if (!document.fonts || !document.fonts.load) return;
  await Promise.all(['600 34px Caveat', '400 72px Gloock', '700 15px Karla', 'italic 400 22px Karla', '600 24px Karla']
    .map(f => document.fonts.load(f).catch(() => null)));
}

export async function drawPet(ctx, pet, cx, plankY, size) {
  const overlay=pet.look && wardrobeSVG(pet.look,pet.art);
  const clothes=overlay ? await loadSvgCached(overlay) : null;
  if (pet.art && pet.art.creature) {
    const { svg, foot } = creatureSvg(pet.art.creature, size);
    const image = await loadSvgCached(svg);
    if (!image) return;
    const unit = size / 144;
    ctx.drawImage(image, cx - size / 2, plankY - (foot + 72) * unit, size, size);
    if(clothes)ctx.drawImage(clothes, cx-size/2, plankY-(foot+72)*unit, size,size);
    return;
  }
  // A drawing: the raster body fitted the way the shelf fits it, then the
  // stamps in canvas space on top.
  const box = size * 0.86;
  const fx = cx - box / 2, fy = plankY - box;
  const fr = drawingFrame(pet.art && pet.art.bounds) || { scale: 1, left: 0, top: 0 };
  const dw = fr.scale * box, dx = fx + fr.left * box, dy = fy + fr.top * box;
  const body = await loadUrlCached(pet.art && pet.art.body);
  if (body) ctx.drawImage(body, dx, dy, dw, dw);
  for (const stamp of (pet.art && pet.art.stamps) || []) {
    const raw = STAMP_SVG[stamp.kind];
    if (!raw) continue;
    const px = stamp.size * STAMP_SCALE / CANVAS_SIZE * dw;
    const svg = withNs(raw).replace('<svg', '<svg style="color:' + (stamp.color || '#2B2028') + '" width="' + Math.ceil(px) + '" height="' + Math.ceil(px) + '"');
    const image = await loadSvg(svg);
    if (!image) continue;
    ctx.save();
    ctx.translate(dx + stamp.x / CANVAS_SIZE * dw, dy + stamp.y / CANVAS_SIZE * dw);
    ctx.rotate((stamp.rotation || 0) * Math.PI / 180);
    ctx.drawImage(image, -px / 2, -px / 2, px, px);
    ctx.restore();
  }
  if(clothes)ctx.drawImage(clothes,fx,fy,box,box);
}

function bubbleAt(ctx, text, cx, topY, bounds) {
  ctx.font = '600 25px Caveat';
  const pad = 12;
  const w = Math.min(230, ctx.measureText(text).width + pad * 2);
  const lines = wrap(ctx, text, w - pad * 2, 3);
  const h = lines.length * 28 + pad * 2 - 6;
  const left = bounds ? bounds.left + 10 : 12, right = bounds ? bounds.right - 10 : W - 12;
  const x = Math.max(left, Math.min(right - w, cx - w / 2));
  const y = topY - h - 14;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  ctx.fillStyle = cssVar('--paper-lit', '#F0E3CD');
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - 7, y + h); ctx.lineTo(cx + 7, y + h); ctx.lineTo(cx, y + h + 10); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#221826'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  lines.forEach((l, i) => ctx.fillText(l, x + w / 2, y + pad + 20 + i * 28));
}

function drawWallPattern(ctx, wall, wallInk, x, y, w, h, alpha = 1) {
  if (!wall || wall === 'none' || !wallInk) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = wallInk;
  ctx.strokeStyle = wallInk;
  const xEnd = x + w, yEnd = y + h;
  if (wall === 'stripes') {
    for (let px = x; px < xEnd; px += 30) ctx.fillRect(px, y, 2, h);
  } else if (wall === 'dots') {
    for (let py = y + 13; py < yEnd; py += 26) for (let px = x + 13; px < xEnd; px += 26) {
      ctx.beginPath(); ctx.arc(px, py, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  } else if (wall === 'grid') {
    ctx.lineWidth = 1; ctx.beginPath();
    for (let px = x; px < xEnd; px += 36) { ctx.moveTo(px, y); ctx.lineTo(px, yEnd); }
    for (let py = y; py < yEnd; py += 36) { ctx.moveTo(x, py); ctx.lineTo(xEnd, py); }
    ctx.stroke();
  } else if (wall === 'web') {
    ctx.lineWidth = 1;
    for (let r = 30; r < Math.hypot(w, h); r += 30) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(xEnd, y, r, Math.PI / 2, Math.PI); ctx.stroke();
    }
  } else if (wall === 'diamond') {
    ctx.lineWidth = 1; ctx.beginPath();
    for (let d = -h; d < w + h; d += 28) {
      ctx.moveTo(x + d, y); ctx.lineTo(x + d + h, yEnd);
      ctx.moveTo(x + d + h, y); ctx.lineTo(x + d, yEnd);
    }
    ctx.stroke();
  } else if (wall === 'damask') {
    ctx.lineWidth = 1.2;
    for (let py = y; py < yEnd + 60; py += 60) for (let px = x; px < xEnd + 48; px += 48) {
      ctx.beginPath(); ctx.ellipse(px + 24, py + 30, 5, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + 24, py + 30, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 60); ctx.stroke();
    }
  } else if (wall === 'scallop') {
    ctx.lineWidth = 1.5;
    for (let py = y; py < yEnd + 14; py += 14) for (let px = x; px < xEnd + 26; px += 26) {
      ctx.beginPath(); ctx.arc(px + 13, py, 12, 0, Math.PI); ctx.stroke();
    }
  } else if (wall === 'waves') {
    ctx.lineWidth = 1.5;
    for (let py = y + 12; py < yEnd + 12; py += 12) for (let px = x; px < xEnd + 24; px += 24) {
      ctx.beginPath(); ctx.arc(px + 12, py, 9, Math.PI, 0); ctx.stroke();
    }
  } else if (wall === 'stars') {
    for (let py = y; py < yEnd; py += 37) for (let px = x; px < xEnd; px += 41) {
      ctx.beginPath(); ctx.arc(px + 8, py + 11, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (wall === 'plaid') {
    for (let px = x; px < xEnd; px += 38) ctx.fillRect(px, y, 3, h);
    for (let py = y; py < yEnd; py += 38) ctx.fillRect(x, py, w, 3);
  } else if (wall === 'quilt') {
    for (let py = y; py < yEnd; py += 30) for (let px = x; px < xEnd; px += 30) {
      ctx.beginPath(); ctx.moveTo(px + 15, py); ctx.lineTo(px + 30, py + 15); ctx.lineTo(px + 15, py + 30); ctx.closePath(); ctx.fill();
    }
  } else if (wall === 'rain') {
    ctx.lineWidth = 1; ctx.beginPath();
    for (let d = -h * 0.3; d < w + h * 0.3; d += 12) { ctx.moveTo(x + d, y); ctx.lineTo(x + d - h * 0.27, yEnd); }
    ctx.stroke();
  } else if (wall === 'argyle') {
    for (let py = y; py < yEnd; py += 30) for (let px = x; px < xEnd; px += 30) {
      ctx.beginPath(); ctx.moveTo(px + 15, py); ctx.lineTo(px + 30, py + 15); ctx.lineTo(px + 15, py + 30); ctx.lineTo(px, py + 15); ctx.closePath(); ctx.fill();
    }
  } else if (wall === 'chevron') {
    ctx.lineWidth = 1.4; ctx.beginPath();
    for (let py = y - 22; py < yEnd + 22; py += 22) {
      for (let px = x; px < xEnd + 26; px += 26) {
        ctx.moveTo(px, py + 12); ctx.lineTo(px + 13, py); ctx.lineTo(px + 26, py + 12);
      }
    }
    ctx.stroke();
  } else if (wall === 'brick') {
    ctx.lineWidth = 1.4; ctx.beginPath();
    for (let py = y; py < yEnd; py += 18) { ctx.moveTo(x, py); ctx.lineTo(xEnd, py); }
    for (let row = 0, py = y; py < yEnd; py += 18, row++) {
      for (let px = x + (row % 2) * 24; px < xEnd; px += 48) { ctx.moveTo(px, py); ctx.lineTo(px, py + 18); }
    }
    ctx.stroke();
  } else if (wall === 'ticking') {
    for (let px = x; px < xEnd; px += 7) ctx.fillRect(px, y, 3, h);
  } else if (wall === 'morse') {
    for (let py = y + 7; py < yEnd; py += 14) for (let px = x; px < xEnd; px += 40) {
      ctx.beginPath(); ctx.ellipse(px + 8, py, 7, 1.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + 26, py, 1.7, 0, Math.PI * 2); ctx.fill();
    }
  } else if (wall === 'tally') {
    for (let py = y + 11; py < yEnd; py += 22) for (let px = x + 4; px < xEnd; px += 9) {
      ctx.beginPath(); ctx.ellipse(px, py, 1, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (wall === 'lattice') {
    ctx.lineWidth = 1.6; ctx.beginPath();
    for (let d = -h; d < w + h; d += 26) {
      ctx.moveTo(x + d, y); ctx.lineTo(x + d + h, yEnd);
      ctx.moveTo(x + d + h, y); ctx.lineTo(x + d, yEnd);
    }
    ctx.stroke();
  } else if (wall === 'ripple') {
    ctx.lineWidth = 1;
    for (let r = 16; r < Math.hypot(w, h); r += 17) {
      ctx.beginPath(); ctx.arc(x, yEnd, r, -Math.PI / 2, 0); ctx.stroke();
    }
  } else if (wall === 'filigree') {
    ctx.lineWidth = 1;
    for (let py = y; py < yEnd + 30; py += 30) for (let px = x; px < xEnd + 30; px += 30) {
      ctx.beginPath(); ctx.arc(px + 15, py + 15, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export async function renderPostcard(caption) {
  await loadFonts();
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const decor = effectiveDecor(state);
  const roomDef = ROOMS[decor?.room] || ROOMS.aubergine;
  const wallId = WALLS[decor?.wall] ? decor.wall : 'none';
  const wallInk = roomDef.vars['--wall-ink'] || cssVar('--wall-ink', 'rgba(242,233,220,.14)');
  const ink3 = cssVar('--ink-3', '#8F857A');
  const roomA = cssVar('--room-a', '#33203D'), roomB = cssVar('--room-b', '#1A1220');
  const wood = cssVar('--wood', '#5C3A47'), lip = cssVar('--wood-lip', '#7A4C5B');

  // the room
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, roomA); bg.addColorStop(1, roomB);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  drawWallPattern(ctx, wallId, wallInk, 0, 0, W, H, wallId === 'damask' ? 0.52 : 0.85);
  const glow = ctx.createRadialGradient(W * 0.5, 0, 40, W * 0.5, 0, 700);
  glow.addColorStop(0, 'rgba(242,192,131,.22)'); glow.addColorStop(1, 'rgba(242,192,131,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  const vig = ctx.createRadialGradient(W / 2, H * 0.45, 300, W / 2, H * 0.45, 1000);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);

  // the wordmark and the figures
  // Light room themes need a backing too: UI ink is designed for dark panels.
  ctx.fillStyle = '#211928'; roundRect(ctx, 42, 54, W - 84, 132, 14); ctx.fill();
  ctx.textBaseline = 'alphabetic';
  ctx.font = '400 74px Gloock';
  ctx.fillStyle = '#F2E9DC'; ctx.textAlign = 'left';
  ctx.fillText('Shelf', 70, 128);
  const shelfW = ctx.measureText('Shelf').width;
  ctx.fillStyle = '#F2C083'; ctx.fillText('Life', 70 + shelfW + 10, 128);
  const days = Math.max(1, Math.floor((Date.now() - state.started) / 86400000) + 1);
  ctx.font = '600 20px Karla'; ctx.fillStyle = '#D8CCDB'; ctx.textAlign = 'right';
  if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '3px';
  ctx.fillText(('DAY ' + days + '   ·   ' + state.pets.length + ' LIVING HERE   ·   TRUST ' + totalBond(state)).toUpperCase(), W - 70, 122);
  if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';

  // the case: only the rows with anything on them
  const rowsAll = Math.ceil(state.slots.length / COLS);
  const rows = [];
  for (let r = 0; r < rowsAll; r++) if (state.slots.slice(r * COLS, r * COLS + COLS).some(Boolean)) rows.push(r);
  const caseX = 60, caseW = W - 120, innerX = caseX + 30, innerW = caseW - 60;
  const pitch = innerW / COLS, petSize = pitch * 1.3, rowH = petSize + 62;
  const caseY = 190;
  const caseH = rows.length ? rows.length * rowH + 40 : 260;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 20;
  ctx.fillStyle = wood; roundRect(ctx, caseX - 14, caseY - 14, caseW + 28, caseH + 40, 16); ctx.fill();
  ctx.restore();
  const caseBg = ctx.createLinearGradient(0, caseY, 0, caseY + caseH);
  caseBg.addColorStop(0, cssVar('--case-lit', '#170F22')); caseBg.addColorStop(0.5, cssVar('--case-mid', '#0C0914')); caseBg.addColorStop(1, cssVar('--case-deep', '#06040A'));
  ctx.fillStyle = caseBg; ctx.fillRect(caseX, caseY, caseW, caseH);
  drawWallPattern(ctx, wallId, roomDef.vars['--bone'] || '#F2E9DC', caseX, caseY, caseW, caseH, wallId === 'damask' ? 0.06 : 0.08);
  const spot = ctx.createRadialGradient(caseX + caseW * 0.32, caseY, 20, caseX + caseW * 0.32, caseY, caseW * 0.8);
  spot.addColorStop(0, 'rgba(242,192,131,.26)'); spot.addColorStop(1, 'rgba(242,192,131,0)');
  ctx.fillStyle = spot; ctx.fillRect(caseX, caseY, caseW, caseH);

  // Every image the case needs, fetched at once rather than one after another.
  await Promise.all(state.slots.map(id => {
    const pet = id && state.pets.find(p => p.id === id);
    if (!pet) return null;
    if (pet.art && pet.art.creature) return loadSvgCached(creatureSvg(pet.art.creature, petSize).svg);
    return loadUrlCached(pet.art && pet.art.body);
  }).filter(Boolean));

  let speaker = null;
  if (!rows.length) {
    ctx.fillStyle = ink3; ctx.textAlign = 'center'; ctx.font = '600 40px Caveat';
    ctx.fillText('Vacancy. Eighteen small rooms.', W / 2, caseY + caseH / 2 + 12);
  }
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const plankY = caseY + 30 + (i + 1) * rowH - 46;
    // the shadow on the plank, then the occupants, then the plank front
    for (let c = 0; c < COLS; c++) {
      const id = state.slots[r * COLS + c];
      if (!id) continue;
      const cx = innerX + c * pitch + pitch / 2;
      const pet = state.pets.find(p => p.id === id);
      const grd = ctx.createRadialGradient(cx + 8, plankY, 4, cx + 8, plankY, pitch * 0.34);
      grd.addColorStop(0, 'rgba(0,0,0,.6)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grd; ctx.fillRect(cx - pitch / 2, plankY - 14, pitch, 28);
      if (pet) {
        await drawPet(ctx, pet, cx, plankY + 2, petSize);
        if (!speaker && !isAsleep(pet) && Math.random() < 0.5) speaker = { pet, cx, top: plankY - petSize * 0.62 };
      } else {
        const pr = (state.props || []).find(x => x.id === id);
        const svg = pr && propSvg(pr.kind);
        const image = svg && await loadSvg(svg);
        if (image) { const s = pitch * 0.62; ctx.drawImage(image, cx - s / 2, plankY - s * 0.86, s, s); }
      }
    }
    const woodDef = WOODS[decor?.wood] || WOODS.rosewood;
    const plankInk = shelfWoodInk(woodDef.wood);
    const bevelGrad = ctx.createLinearGradient(0, plankY, 0, plankY + 4);
    bevelGrad.addColorStop(0, lip); bevelGrad.addColorStop(1, woodDef.wood);
    ctx.fillStyle = bevelGrad; ctx.fillRect(caseX + 8, plankY, caseW - 16, 4);
    // Match css/room.css rendered plank face: 75% wood mixed with 25% black.
    ctx.fillStyle = woodDef.wood; ctx.fillRect(caseX + 8, plankY + 4, caseW - 16, 30);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(caseX + 8, plankY + 4, caseW - 16, 30);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(caseX + 8, plankY + 32, caseW - 16, 2);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(caseX + 8, plankY + 34, caseW - 16, 10);
    // nameplates engraved onto the plank front face
    ctx.font = '700 15px Karla'; ctx.textAlign = 'center';
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '2px';
    if (plankInk.tone === 'mid') {
      ctx.shadowColor = 'rgba(14, 9, 13, .72)'; ctx.shadowBlur = 2; ctx.shadowOffsetY = 1;
    }
    for (let c = 0; c < COLS; c++) {
      const id = state.slots[r * COLS + c];
      if (!id) continue;
      const pet = state.pets.find(p => p.id === id);
      const pr = pet ? null : (state.props || []).find(x => x.id === id);
      const name = pet ? pet.name : (pr && PROPS[pr.kind] ? PROPS[pr.kind].name : '');
      ctx.fillStyle = pet ? (moodOf(pet) === 'furious' ? plankInk.furious : plankInk.ink) : plankInk.prop;
      ctx.fillText(name.toUpperCase().slice(0, 16), innerX + c * pitch + pitch / 2, plankY + 25, pitch - 12);
    }
    if (plankInk.tone === 'mid') {
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    }
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
  }
  if (speaker) bubbleAt(ctx, pick(MOOD_BUBBLES[moodOf(speaker.pet)] || MOOD_BUBBLES.fine), speaker.cx, speaker.top, { left: caseX, right: caseX + caseW });

  // a note, pinned under the case
  // A short note reads on a postcard; a filled-in document does not.
  const residents = new Set(state.pets.map(p => p.name));
  const recent = state.notes.filter(n => ['note', 'angry', 'happy'].includes(n.kind) &&
    (residents.has(n.from) || n.from === 'a neighbour') && n.from !== 'beyond the shelf')
    .slice(0, 8)
    .map(displayHelpNote);
  const short = recent.filter(n => n.form !== 'doc' && n.form !== 'list' && n.text.length <= 170);
  const pool = short.length ? short : recent;
  const note = pool.length ? pool[Math.floor(Math.random() * Math.min(4, pool.length))] : null;
  const noteTop = caseY + caseH + 70;
  if (note && noteTop < H - 220) {
    ctx.font = '600 33px Caveat';
    const maxLines = Math.max(2, Math.min(6, Math.floor((H - 150 - noteTop - 90) / 40)));
    const lines = wrap(ctx, note.text, W - 260, maxLines);
    const nh = lines.length * 40 + 96;
    ctx.save();
    ctx.translate(W / 2, noteTop + nh / 2); ctx.rotate(-0.014);
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 14;
    ctx.fillStyle = cssVar('--paper-lit', '#F0E3CD');
    ctx.fillRect(-(W - 200) / 2, -nh / 2, W - 200, nh);
    ctx.restore();
    ctx.save();
    ctx.translate(W / 2, noteTop + nh / 2); ctx.rotate(-0.014);
    ctx.strokeStyle = 'rgba(43,32,40,.1)'; ctx.lineWidth = 1;
    for (let i = 0; i < lines.length; i++) { const ly = -nh / 2 + 62 + i * 40; ctx.beginPath(); ctx.moveTo(-(W - 200) / 2 + 30, ly + 8); ctx.lineTo((W - 200) / 2 - 30, ly + 8); ctx.stroke(); }
    ctx.fillStyle = '#2B2028'; ctx.textAlign = 'left'; ctx.font = '600 33px Caveat';
    lines.forEach((l, i) => ctx.fillText(l, -(W - 200) / 2 + 40, -nh / 2 + 62 + i * 40));
    ctx.font = 'italic 400 18px Karla'; ctx.fillStyle = '#7A6A72'; ctx.textAlign = 'right';
    ctx.fillText(note.from, (W - 200) / 2 - 40, nh / 2 - 26);
    // the pin
    ctx.fillStyle = '#B8414F'; ctx.beginPath(); ctx.arc(0, -nh / 2 + 2, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(-3, -nh / 2 - 1, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // the caption and the postmark
  ctx.fillStyle = '#211928'; roundRect(ctx, 42, H - 114, W - 84, 92, 14); ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = 'italic 400 24px Karla'; ctx.fillStyle = '#D8CCDB';
  ctx.fillText(caption, W / 2, H - 78);
  ctx.font = '600 15px Karla'; ctx.fillStyle = '#D8CCDB';
  if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '3px';
  ctx.fillText(PLAY_URL.replace(/^https?:\/\//,'').toUpperCase(), W / 2, H - 42);
  if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
  return canvas;
}

let mode='shelf', subject=0, preview=null, generation=0;
const choice = document.getElementById('postChoice');
const modes = [...document.querySelectorAll('[data-post-mode]')];
function memories() {
  const list=state.album||[];
  const ids=new Set(list.map(m=>m.id));
  return list.concat(state.life.scenes.filter(scene=>!ids.has(scene.id) &&
    ['care','celebration','housewarming','outing'].includes(scene.kind)));
}
function options() {
  return mode==='memory' ? memories()
    : (mode==='portrait' || mode==='mugshot') ? state.pets : [];
}
function setMode(next, index=0) {
  mode=next;
  const list=options();
  subject=list[index]?index:0;
  choice.hidden=list.length===0;
  choice.replaceChildren(...list.map((v,i)=>new Option(v.name || v.title, String(i))));
  choice.selectedIndex=subject;
  for(const b of modes) {
    b.setAttribute('aria-pressed',String(mode===b.dataset.postMode));
    b.disabled=b.dataset.postMode==='memory' ? !memories().length : !state.pets.length && b.dataset.postMode!=='shelf';
  }
  present();
}

function caseNumberFor(pet) {
  const s = String(pet?.id || pet?.name || '0');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return String(1000 + ((h >>> 0) % 9000));
}

function petSpeciesLine(pet) {
  const cr = pet?.art?.creature;
  if (cr) {
    const pal = PALETTES[cr.palette]?.name || 'Specimen';
    const body = BODIES[cr.body]?.name || 'Resident';
    return pal + '  ·  ' + body;
  }
  return 'Freehand Specimen  ·  Household Resident';
}

function mugshotLayout(pet) {
  return { cx: W / 2, plankY: 778, size: 510 };
}

async function mugshotCard(pet, decor, opts = {}) {
  const room = ROOMS[decor?.room] || ROOMS.aubergine;
  const lightRoom = roomTone(room.vars['--room-a']) === 'light';
  const accent = ACCENTS[decor?.accent]?.c || '#F2C083';
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  const gold = '#E6BD83', parchment = '#EFE2C9', parchmentDim = '#C9B89D', ink = '#231722';
  const chartLine = lightRoom ? 'rgba(36,27,41,.36)' : 'rgba(239,226,201,.26)';
  const chartHalfLine = lightRoom ? 'rgba(36,27,41,.18)' : 'rgba(239,226,201,.11)';
  const chartLabel = lightRoom ? '#241B29' : parchmentDim;
  const boothLine = lightRoom ? 'rgba(36,27,41,.28)' : 'rgba(230,189,131,.16)';
  const borderOuter = lightRoom ? 'rgba(36,27,41,.52)' : 'rgba(230,189,131,.55)';
  const borderInner = lightRoom ? 'rgba(36,27,41,.26)' : 'rgba(230,189,131,.24)';

  // Deep aubergine chiaroscuro backdrop tinted lightly by the room
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1B1124');
  bg.addColorStop(0.52, room.vars['--room-a'] || '#2E1C38');
  bg.addColorStop(1, '#0F0916');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Subtle vertical wood/plaster ribbing
  c.fillStyle = lightRoom ? 'rgba(36,27,41,.045)' : 'rgba(255,240,215,.025)';
  for (let x = 0; x < W; x += 38) c.fillRect(x, 0, 2, H);

  // Overhead chiaroscuro spotlight cone
  const cone = c.createRadialGradient(W / 2, 120, 40, W / 2, 500, 620);
  cone.addColorStop(0, 'rgba(242,202,138,.30)');
  cone.addColorStop(0.45, 'rgba(242,192,131,.11)');
  cone.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = cone;
  c.fillRect(0, 0, W, H);

  // Heavy vignette
  const vig = c.createRadialGradient(W / 2, H * 0.44, 240, W / 2, H * 0.48, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,2,8,.74)');
  c.fillStyle = vig;
  c.fillRect(0, 0, W, H);

  // Outer brass-ruled dossier border
  c.strokeStyle = borderOuter;
  c.lineWidth = 3;
  roundRect(c, 34, 34, W - 68, H - 68, 22);
  c.stroke();
  c.strokeStyle = borderInner;
  c.lineWidth = 1.5;
  roundRect(c, 48, 48, W - 96, H - 96, 16);
  c.stroke();

  // Aged parchment header banner
  const headX = 82, headY = 74, headW = W - 164, headH = 108;
  c.save();
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 22; c.shadowOffsetY = 8;
  c.fillStyle = parchment;
  roundRect(c, headX, headY, headW, headH, 8);
  c.fill();
  c.restore();
  c.strokeStyle = '#8C6B42'; c.lineWidth = 2;
  roundRect(c, headX + 7, headY + 7, headW - 14, headH - 14, 5);
  c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = ink;
  c.font = '700 22px Karla';
  if (c.letterSpacing !== undefined) c.letterSpacing = '4px';
  c.fillText('HOUSEHOLD DOSSIER  ·  CASE FILE', W / 2, headY + 50);
  if (c.letterSpacing !== undefined) c.letterSpacing = '2px';
  c.fillStyle = '#6E4638';
  c.font = '700 17px Karla';
  c.fillText('NO. ' + caseNumberFor(pet) + '   ·   UNDER OBSERVATION', W / 2, headY + 82);
  if (c.letterSpacing !== undefined) c.letterSpacing = '0px';

  // Calibrated lineup height-chart horizontal lines (2", 4", 6", 8", 10")
  const chartX = 96, chartRight = W - 96, chartBottom = 772, stepY = 108;
  const marks = ['2"', '4"', '6"', '8"', '10"'];
  c.textBaseline = 'middle';
  marks.forEach((label, idx) => {
    const y = chartBottom - (idx + 1) * stepY;
    c.strokeStyle = chartLine;
    c.lineWidth = idx % 2 === 1 ? 2 : 1.5;
    c.beginPath(); c.moveTo(chartX + 46, y); c.lineTo(chartRight - 46, y); c.stroke();

    // Intermediate half-inch hairline tick
    if (idx < marks.length - 1) {
      const hy = y - stepY / 2;
      c.strokeStyle = chartHalfLine;
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(chartX + 60, hy); c.lineTo(chartRight - 60, hy); c.stroke();
    }

    // Labels on left & right margins
    c.fillStyle = chartLabel;
    c.font = '700 20px Karla';
    c.textAlign = 'left';
    c.fillText(label, chartX, y);
    c.textAlign = 'right';
    c.fillText(label, chartRight, y);
  });

  // Subtle vertical framing lines for the lineup booth
  c.strokeStyle = boothLine;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(chartX + 46, 206); c.lineTo(chartX + 46, chartBottom + 12);
  c.moveTo(chartRight - 46, 206); c.lineTo(chartRight - 46, chartBottom + 12);
  c.stroke();

  // Slate lineup plinth & contact shadow
  const { cx, plankY, size } = mugshotLayout(pet);
  const plinthGrad = c.createLinearGradient(0, chartBottom, 0, chartBottom + 36);
  plinthGrad.addColorStop(0, '#4E3947');
  plinthGrad.addColorStop(0.35, '#2A1D2B');
  plinthGrad.addColorStop(1, '#100A14');
  c.fillStyle = plinthGrad;
  c.fillRect(chartX + 36, chartBottom, chartRight - chartX - 72, 34);
  c.fillStyle = accent;
  c.globalAlpha = 0.45;
  c.fillRect(chartX + 36, chartBottom, chartRight - chartX - 72, 3);
  c.globalAlpha = 1;

  const shadow = c.createRadialGradient(cx + 12, plankY - 2, 16, cx + 12, plankY - 2, 220);
  shadow.addColorStop(0, 'rgba(0,0,0,.68)');
  shadow.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = shadow;
  c.fillRect(cx - 240, plankY - 36, 480, 56);

  if (!opts.omitPets && pet) {
    c.save();
    c.shadowColor = 'rgba(0,0,0,.58)';
    c.shadowBlur = 32;
    c.shadowOffsetY = 18;
    await drawPet(c, pet, cx, plankY, size);
    c.restore();
  }

  // Tarnished brass / aged parchment placard held below
  const px = 88, py = 834, pw = W - 176, ph = 382;
  c.save();
  c.shadowColor = 'rgba(0,0,0,.68)'; c.shadowBlur = 30; c.shadowOffsetY = 14;
  c.fillStyle = '#2A1E24';
  roundRect(c, px - 8, py - 8, pw + 16, ph + 16, 14);
  c.fill();
  c.restore();

  const cardGrad = c.createLinearGradient(0, py, 0, py + ph);
  cardGrad.addColorStop(0, '#F3E7D2');
  cardGrad.addColorStop(1, '#E0CFAF');
  c.fillStyle = cardGrad;
  roundRect(c, px, py, pw, ph, 9);
  c.fill();

  c.strokeStyle = '#9D7946'; c.lineWidth = 3;
  roundRect(c, px + 8, py + 8, pw - 16, ph - 16, 6);
  c.stroke();

  // Four brass rivets
  for (const [rx, ry] of [[px + 24, py + 24], [px + pw - 24, py + 24], [px + 24, py + ph - 24], [px + pw - 24, py + ph - 24]]) {
    c.fillStyle = '#9E7742'; c.beginPath(); c.arc(rx, ry, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#F5DCA8'; c.beginPath(); c.arc(rx - 1.5, ry - 1.5, 2, 0, Math.PI * 2); c.fill();
  }

  // Resident name
  c.textBaseline = 'alphabetic';
  c.textAlign = 'center';
  c.fillStyle = '#1E141E';
  c.font = '400 62px Gloock';
  c.fillText(pet?.name || 'Unknown Resident', W / 2, py + 80, pw - 80);

  // Species line (Palette · Body)
  c.font = '700 18px Karla';
  c.fillStyle = '#6D4738';
  if (c.letterSpacing !== undefined) c.letterSpacing = '2.5px';
  c.fillText(petSpeciesLine(pet).toUpperCase(), W / 2, py + 114, pw - 80);
  if (c.letterSpacing !== undefined) c.letterSpacing = '0px';

  // Trait chips (up to 3)
  const traitNames = (pet?.traits || []).map(id => TRAIT_BY_ID[id]?.name).filter(Boolean).slice(0, 3);
  if (traitNames.length) {
    c.font = '700 18px Karla';
    const padX = 18, chipGap = 12, chipH = 34;
    const widths = traitNames.map(n => c.measureText(n.toUpperCase()).width + padX * 2);
    const totalW = widths.reduce((a, b) => a + b, 0) + chipGap * (widths.length - 1);
    let tx = W / 2 - totalW / 2;
    const ty = py + 136;
    traitNames.forEach((name, i) => {
      c.fillStyle = '#31212B';
      roundRect(c, tx, ty, widths[i], chipH, 17);
      c.fill();
      c.strokeStyle = '#9D7946'; c.lineWidth = 1.2;
      c.stroke();
      c.fillStyle = '#F5E5C6';
      c.textAlign = 'center';
      c.fillText(name.toUpperCase(), tx + widths[i] / 2, ty + 23);
      tx += widths[i] + chipGap;
    });
  }

  // Darkly funny bio quote
  const quote = pet?.bio ? '“' + pet.bio + '”' : '“No comment provided for the record.”';
  c.font = '600 31px Caveat';
  c.fillStyle = '#2B2028';
  c.textAlign = 'center';
  const bioLines = wrap(c, quote, pw - 104, 3);
  const bioStartY = py + (traitNames.length ? 222 : 196);
  bioLines.forEach((line, i) => c.fillText(line, W / 2, bioStartY + i * 36));

  // Dossier stats footer on placard
  const days = Math.max(1, Math.floor((Date.now() - (pet?.born || Date.now())) / 86400000) + 1);
  c.strokeStyle = 'rgba(70,48,40,.22)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(px + 48, py + ph - 52); c.lineTo(px + pw - 48, py + ph - 52); c.stroke();
  c.font = '700 16px Karla'; c.fillStyle = '#5D443C';
  if (c.letterSpacing !== undefined) c.letterSpacing = '2px';
  c.fillText(('DAY ' + days + '   ·   BOND ' + (pet?.bond || 0) + '/25   ·   GRIEVANCES ' + (pet?.grudges || 0)).toUpperCase(), W / 2, py + ph - 26);
  if (c.letterSpacing !== undefined) c.letterSpacing = '0px';

  // Site footer
  c.font = '700 26px Karla';
  c.fillStyle = gold;
  c.textAlign = 'center';
  if (c.letterSpacing !== undefined) c.letterSpacing = '2px';
  c.fillText(PLAY_URL.replace(/^https?:\/\//, '').toUpperCase(), W / 2, 1284);
  if (c.letterSpacing !== undefined) c.letterSpacing = '0px';
  return canvas;
}

// An illuminated miniature printed entirely on device. Never include friend codes or account names.
async function miniature(kind, item, decor, opts = {}) {
  const pet=kind==='portrait'?item:state.pets.find(p=>item?.cast?.includes(p.id))||state.pets[0];
  const cast=kind==='room'?state.pets.slice(0,4):kind==='memory' && item.portraits ?
    albumCast(state,item).filter(p=>p.art) : [pet].filter(Boolean);
  const room=ROOMS[decor.room]||ROOMS.aubergine, wood=WOODS[decor.wood]||WOODS.rosewood;
  const accent=ACCENTS[decor.accent]?.c||'#ffc280';
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  const c=canvas.getContext('2d');
  const gold='#efc58e', plum='#241629', paper='#ffeed4';
  c.fillStyle=plum;c.fillRect(0,0,W,H);
  for (const n of [32,46]) {
    c.strokeStyle=gold;c.lineWidth=n===32?4:1;
    roundRect(c,n,n,W-n*2,H-n*2,50);c.stroke();
  }
  function label(str,y,font,color=paper,max=898) {
    c.fillStyle=color;c.textAlign='center';c.font=font;c.fillText(str,W/2,y,max);
  }
  label('Shelf Life',146,'400 80px Gloock',gold);
  c.save();
  c.beginPath();c.arc(540,644,444,Math.PI,2*Math.PI);c.lineTo(984,846);c.lineTo(96,846);c.closePath();c.clip();
  const sky=c.createLinearGradient(0,200,0,840);
  sky.addColorStop(0,room.vars['--room-a']);sky.addColorStop(1,room.vars['--room-b']);
  c.fillStyle=sky;c.fillRect(0,185,W,675);
  const miniWall = WALLS[decor?.wall] ? decor.wall : 'none';
  drawWallPattern(c, miniWall, room.vars['--wall-ink'] || 'rgba(242,233,220,.14)', 96, 185, 888, 661, miniWall === 'damask' ? 0.5 : 0.72);
  const light=c.createRadialGradient(510,550,15,510,550,415);
  light.addColorStop(0,accent);light.addColorStop(1,'transparent');
  c.globalAlpha=.38;c.fillStyle=light;c.fillRect(0,185,W,675);c.globalAlpha=1;
  for(let i=0;i<50;i++){
    c.fillStyle=i%3?gold:accent;c.font=(i%5+3)*5+'px Gloock';c.fillText('✦',108+(i*197)%876,216+(i*113)%525);
  }
  c.fillStyle=wood.wood;c.fillRect(0,793,W,58);
  c.fillStyle=wood.lip;c.fillRect(0,793,W,12);
  if (!opts.omitPets) {
    c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=24;c.shadowOffsetY=14;
    for(const [i,resident] of cast.entries())await drawPet(c,resident,540+(i-(cast.length-1)/2)*(810/cast.length),793,Math.min(505,913/cast.length));
  }
  c.restore();
  c.strokeStyle=gold;c.lineWidth=5;c.stroke();
  const words=kind==='memory'?(item.portraits?item.text:momentCaption(item)):kind==='room'?[wood.name,WALLS[decor.wall],ACCENTS[decor.accent]?.name].filter(Boolean).join('  ·  '):
    'Day '+Math.max(1,Math.floor((Date.now()-pet.born)/86400000)+1)+' at home  ·  '+pet.bond+' trust';
  label(kind==='room'?room.name:kind==='memory'?item.title:pet.name,945,'400 68px Gloock');
  c.font='500 38px Karla';
  wrap(c,String(words),850,4).forEach((l,i)=>label(l,1015+i*46,c.font));
  const mark=state.coven?.rewards?.[state.coven?.rewardOwner]?.paid?.length;
  if(mark){
    c.save();c.translate(875,263);c.rotate(.26);c.fillStyle=gold;c.beginPath();c.arc(0,0,79,0,7);c.fill();
    c.strokeStyle=plum;c.beginPath();c.arc(0,0,70,0,7);c.stroke();c.fillStyle=plum;c.font='bold 19px Karla';c.fillText('ACCOMPLICE',0,8);c.restore();
  }
  label(PLAY_URL.replace(/^https?:\/\//,''),1260,'700 31px Karla',gold);
  return canvas;
}

async function present() {
  cancelClip(true);
  const ticket=++generation;
  lastThumb = null; lastBlob = null; lastMime = 'image/png';
  saveBtn.disabled = true;
  if (clipBtn) clipBtn.hidden = !canRecordClips();
  if (clipBtn) clipBtn.disabled = true;
  document.getElementById('postcardKeep').disabled = true;
  const item=options()[subject];
  const decor=mode==='room' && preview ? preview : effectiveDecor(state);
  const setting=mode==='memory' && item?.room ? {...decor,room:item.room} : decor;
  lastCaption=mode==='room' ? (ROOMS[decor.room]?.name || 'Room') + (preview?' · Design preview':' · My room')
    : mode==='mugshot' ? (item?.name || 'Resident') + ' · Household Dossier'
    : item?.title || item?.name || pick(POSTCARD_CAPTIONS);
  img.alt=mode==='shelf'?'Shelf postcard with residents and a note':lastCaption;
  shareBtn.disabled=true;
  meta.textContent = lastCaption;
  frame.classList.add('busy');
  img.removeAttribute('src');
  try {
    await loadFonts();
    if(ticket!==generation)return;
    const canvas = mode==='shelf' ? await renderPostcard(lastCaption)
      : mode==='mugshot' ? await mugshotCard(item, setting)
      : await miniature(mode,item,setting);
    if(ticket!==generation)return;
    const thumbnail = document.createElement('canvas');
    thumbnail.width = 324; thumbnail.height = 405;
    thumbnail.getContext('2d').drawImage(canvas, 0, 0, 324, 405);
    lastThumb = thumbnail.toDataURL('image/jpeg', .72);
    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
    if(ticket!==generation)return;
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastBlob = blob;
    lastUrl = URL.createObjectURL(blob);
    img.src = lastUrl;
  } catch (e) {
    toast('The postcard would not develop. Try again in a moment.');
  } finally {
    if(ticket!==generation)return;
    shareBtn.disabled=!lastBlob;
    frame.classList.remove('busy');
    saveBtn.disabled = !lastBlob;
    if (clipBtn) clipBtn.disabled = !lastBlob;
    document.getElementById('postcardKeep').disabled = !lastThumb;
  }
}

async function bakePetSprite(pet, size) {
  const off = document.createElement('canvas');
  const pad = Math.ceil(size * 0.2);
  off.width = Math.ceil(size + pad * 2);
  off.height = Math.ceil(size + pad * 2);
  const ctx = off.getContext('2d');
  await drawPet(ctx, pet, off.width / 2, off.height - pad, size);
  return { canvas: off, pad, size };
}

function makeEmbers(count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: (i * 197.3) % W,
      y0: (i * 149.7) % H,
      speed: 45 + (i % 5) * 18,
      drift: 16 + (i % 4) * 10,
      phase: i * 1.13,
      r: 2 + (i % 3) * 1.4,
      warm: i % 3 !== 0
    });
  }
  return out;
}

function drawEmbers(ctx, embers, t) {
  for (const e of embers) {
    const y = (e.y0 - t * e.speed) % H;
    const yy = y < 0 ? y + H : y;
    const x = e.x + Math.sin(t * 1.4 + e.phase) * e.drift;
    const alpha = 0.25 + 0.35 * Math.sin(t * 2.6 + e.phase);
    const g = ctx.createRadialGradient(x, yy, 0.5, x, yy, e.r * 3.4);
    g.addColorStop(0, e.warm ? `rgba(255,222,158,${alpha.toFixed(3)})` : `rgba(255,168,204,${(alpha * 0.8).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,222,158,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, yy, e.r * 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

async function recordClip() {
  if (!canRecordClips() || !clipBtn) return;
  if (clipActive) { cancelClip(true); return; }
  const ticket = ++clipToken;
  const item = options()[subject];
  const decor = mode === 'room' && preview ? preview : effectiveDecor(state);
  const setting = mode === 'memory' && item?.room ? { ...decor, room: item.room } : decor;
  const caption = lastCaption;

  clipActive = true;
  clipBtn.textContent = 'Preparing…';
  clipBtn.disabled = true;
  shareBtn.disabled = true;
  saveBtn.disabled = true;

  try {
    await loadFonts();
    if (ticket !== clipToken) return;

    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');

    let bgCanvas;
    let actors = [];
    let speaker = null;

    if (mode === 'shelf') {
      bgCanvas = await renderPostcard(caption);
      speaker = state.pets.find(p => !isAsleep(p)) || state.pets[0] || null;
    } else if (mode === 'mugshot') {
      bgCanvas = await mugshotCard(item, setting, { omitPets: true });
      const { cx, plankY, size } = mugshotLayout(item);
      if (item) {
        actors.push({ baked: await bakePetSprite(item, size), cx, plankY, size, idx: 0 });
        speaker = item;
      }
    } else {
      bgCanvas = await miniature(mode, item, setting, { omitPets: true });
      const pet = mode === 'portrait' ? item : state.pets.find(p => item?.cast?.includes(p.id)) || state.pets[0];
      const cast = mode === 'room' ? state.pets.slice(0, 4)
        : mode === 'memory' && item?.portraits ? albumCast(state, item).filter(p => p.art)
        : [pet].filter(Boolean);
      const sz = Math.min(505, 913 / Math.max(1, cast.length));
      for (const [i, resident] of cast.entries()) {
        const cx = 540 + (i - (cast.length - 1) / 2) * (810 / Math.max(1, cast.length));
        actors.push({ baked: await bakePetSprite(resident, sz), cx, plankY: 793, size: sz, idx: i });
      }
      speaker = cast[0] || pet || null;
    }
    if (ticket !== clipToken) return;

    const embers = makeEmbers(28);
    const bubblePool = speaker ? (MOOD_BUBBLES[moodOf(speaker)] || MOOD_BUBBLES.fine) : MOOD_BUBBLES.fine;
    const line = pick(bubblePool);

    const drawFrame = elapsedMs => {
      const t = elapsedMs / 1000;
      ctx.drawImage(bgCanvas, 0, 0);

      // Soft warm lamplight breathing glow
      const flicker = 0.06 + 0.03 * Math.sin(t * 5.2) + 0.02 * Math.cos(t * 8.7);
      const lamp = ctx.createRadialGradient(W * 0.5, 190, 30, W * 0.5, 420, 680);
      lamp.addColorStop(0, `rgba(255,216,148,${flicker.toFixed(3)})`);
      lamp.addColorStop(1, 'rgba(255,216,148,0)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, W, H);

      // Animate actors with organic breathing, sway & a jaunty hop around t=0.5s
      for (const a of actors) {
        const phase = t * 2.8 + a.idx * 0.9;
        let sx = 1 + Math.sin(phase) * 0.024;
        let sy = 1 - Math.sin(phase) * 0.032;
        let sway = Math.sin(t * 1.9 + a.idx * 1.3) * 0.032;
        let hopY = 0;

        // Jaunty hop near t = 0.5s
        const hStart = 0.34 + a.idx * 0.14;
        const hDur = 0.52;
        if (t >= hStart && t <= hStart + hDur) {
          const u = (t - hStart) / hDur;
          hopY = -Math.sin(u * Math.PI) * 56;
          if (u < 0.18) { sx *= 1.07; sy *= 0.92; }
          else if (u < 0.72) { sx *= 0.94; sy *= 1.07; sway += 0.04; }
          else { sx *= 1.08; sy *= 0.91; }
        }

        ctx.save();
        ctx.translate(a.cx, a.plankY + hopY);
        ctx.rotate(sway);
        ctx.scale(sx, sy);
        if (mode === 'mugshot') {
          ctx.shadowColor = 'rgba(0,0,0,.55)';
          ctx.shadowBlur = 28;
          ctx.shadowOffsetY = 16;
        }
        ctx.drawImage(a.baked.canvas, -a.baked.canvas.width / 2, -(a.baked.canvas.height - a.baked.pad));
        ctx.restore();
      }

      drawEmbers(ctx, embers, t);

      // Floating speech bubble pops in around t = 0.8s
      if (t >= 0.78 && line) {
        const u = Math.min(1, (t - 0.78) / 0.28);
        const pop = u < 1 ? (1 - Math.pow(1 - u, 3)) * 1.08 - Math.max(0, u - 0.72) * 0.28 : 1;
        const bCx = mode === 'shelf' ? W * 0.56 : (actors[0]?.cx ?? W * 0.5) + (actors.length > 1 ? 0 : 120);
        const bTop = mode === 'mugshot' ? 350 : mode === 'shelf' ? 330 : 355;
        ctx.save();
        ctx.translate(bCx, bTop);
        ctx.scale(pop, pop);
        bubbleAt(ctx, line, 0, 0, { left: -W, right: W });
        ctx.restore();
      }
    };

    drawFrame(0);

    const mime = pickClipMime();
    const stream = canvas.captureStream(CLIP_FPS);
    clipStream = stream;
    const chunks = [];
    let recorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2500000 });
    } catch {
      recorder = new MediaRecorder(stream);
    }
    clipRecorder = recorder;
    const chosenMime = recorder.mimeType || mime;

    recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
    recorder.onerror = () => {
      if (ticket !== clipToken) return;
      cancelClip(true);
      shareBtn.disabled = !lastBlob;
      saveBtn.disabled = !lastBlob;
      toast('Could not record the clip on this device.');
    };
    recorder.onstop = () => {
      if (ticket !== clipToken) return;
      if (clipRaf) { cancelAnimationFrame(clipRaf); clipRaf = 0; }
      if (clipTimer) { clearTimeout(clipTimer); clipTimer = 0; }
      if (clipStream) { clipStream.getTracks().forEach(t => { try { t.stop(); } catch {} }); clipStream = null; }
      clipRecorder = null;
      clipActive = false;
      const blob = new Blob(chunks, { type: chosenMime });
      if (!blob.size) {
        cancelClip(true);
        shareBtn.disabled = !lastBlob;
        saveBtn.disabled = !lastBlob;
        toast('The clip came out empty. Try again.');
        return;
      }
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      videoUrl = URL.createObjectURL(blob);
      lastBlob = blob;
      lastMime = chosenMime;
      if (video) {
        video.src = videoUrl;
        video.hidden = false;
        img.hidden = true;
        video.play?.().catch(() => {});
      }
      clipBtn.textContent = 'Record again';
      clipBtn.disabled = false;
      shareBtn.disabled = false;
      saveBtn.disabled = false;
      meta.textContent = lastCaption + ' · 5s clip';
      toast('Clip developed. Ready to save or share.');
    };

    const startAt = performance.now();
    clipBtn.textContent = 'Recording… 4s';
    clipBtn.disabled = false;
    recorder.start(250);

    let lastSec = 4;
    const step = now => {
      if (ticket !== clipToken || !clipActive) return;
      const elapsed = now - startAt;
      drawFrame(elapsed);
      const left = Math.max(1, Math.ceil((CLIP_MS - elapsed) / 1000));
      if (left !== lastSec && clipBtn) {
        lastSec = left;
        clipBtn.textContent = 'Recording… ' + left + 's';
      }
      if (elapsed < CLIP_MS) {
        clipRaf = requestAnimationFrame(step);
      } else {
        try { if (recorder.state !== 'inactive') recorder.stop(); } catch {}
      }
    };
    clipRaf = requestAnimationFrame(step);
    clipTimer = setTimeout(() => {
      if (ticket !== clipToken || !clipActive) return;
      try { if (recorder.state !== 'inactive') recorder.stop(); } catch {}
    }, CLIP_MS + 600);
  } catch (e) {
    if (ticket !== clipToken) return;
    cancelClip(true);
    shareBtn.disabled = !lastBlob;
    saveBtn.disabled = !lastBlob;
    toast('Could not record the clip on this device.');
  }
}

function fileName() {
  const days = Math.max(1, Math.floor((Date.now() - state.started) / 86400000) + 1);
  const ext = lastMime.startsWith('video/mp4') ? '.mp4' : lastMime.startsWith('video/') ? '.webm' : '.png';
  return 'shelf-life-day-' + days + ext;
}

export function canShareFiles() {
  if (isNative()) return true;
  try {
    if (!navigator.share || !navigator.canShare) return false;
    return navigator.canShare({ files: [new File([new Blob(['x'])], 'x.png', { type: 'image/png' })] });
  } catch (e) { return false; }
}

export function openPostcard(view='shelf', decor=null, index=0) {
  preview=decor;
  if (!veil) return;
  const print=document.getElementById('printResidents');
  if(print)print.hidden=!hasFounder(state)||!state.pets.length;
  veil.classList.add('open');
  veil.scrollTop = 0;
  shareBtn.hidden = !canShareFiles();
  hint.textContent = shareBtn.hidden
    ? 'Save the picture, or press and hold it to copy it. It is 1080 by 1350, which fits a phone screen and most feeds.'
    : 'Share sends the picture straight to another app. Save keeps a copy. Another changes the subject, when available.';
  setMode(typeof view==='string'?view:'shelf',index);
  closeBtn.focus({ preventScroll: true });
}

export function closePostcard() {
  if (!veil) return;
  cancelClip(true);
  generation++;
  lastThumb=lastBlob=preview=null;
  if(lastUrl){URL.revokeObjectURL(lastUrl);lastUrl=null;}
  img.removeAttribute('src');
  veil.classList.remove('open');
}

export function initPostcard() {
  if (!veil) return;
  document.getElementById('printResidents')?.addEventListener('click',async event=>{
    const control=event.currentTarget;
    if (!hasFounder(state)||!state.pets.length||control.disabled) return;
    control.disabled=true;
    try{
      const start=mode==='portrait'||mode==='mugshot'?Math.max(0,document.getElementById('postChoice').selectedIndex):0;
      const residents=Array.from({length:6},(_,i)=>state.pets[(start+i)%state.pets.length]);
      const sheet=await portraitSheet(residents);
      if (hasFounder(state)) await savePrint(sheet,'Shelf-Life-Portraits.png','Printable portraits');
    } catch {toast('Could not make this page. Try again with the game open.');}
    finally {control.disabled=false;}
  });
  document.getElementById('snapBtn')?.addEventListener('click', openPostcard);
  document.getElementById('postcardBtn')?.addEventListener('click', openPostcard);
  document.getElementById('postcardKeep').addEventListener('click', () => {
    if (!lastThumb) return;
    const album = storyState(state).postcards;
    if (!album.some(p => p.image === lastThumb)) album.unshift({ image: lastThumb, caption: lastCaption, at: Date.now() });
    state.stories.postcards = album.slice(0, 6);
    save(); toast('Kept in the museum. The residents dispute the likeness.');
  });
  closeBtn.addEventListener('click', closePostcard);
  veil.addEventListener('click', e => { if (e.target === veil) closePostcard(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && veil.classList.contains('open')) closePostcard(); });
  againBtn.addEventListener('click',()=>setMode(mode,(subject+1)%Math.max(1,options().length)));
  choice.addEventListener('change',()=>setMode(mode,choice.selectedIndex));
  for(const b of modes)b.addEventListener('click',()=>setMode(b.dataset.postMode));
  clipBtn?.addEventListener('click', recordClip);
  window.addEventListener('shelflife:state-replacing',closePostcard);
  window.addEventListener('shelflife:memory',e=>{
    const index=memories().findIndex(m=>m.id===e.detail?.id);
    if(index!==-1)openPostcard('memory',null,index);
  });
  window.addEventListener('shelflife:share-look',e=>{
    if(!e.detail?.decor)return;
    document.getElementById('storeClose')?.click();
    openPostcard('room',e.detail.decor);
  });
  saveBtn.addEventListener('click', async () => {
    if (!lastBlob) return;
    if (isNative()) {
      const result = await saveFile({ name: fileName(), blob: lastBlob, title: 'Shelf Life', text: lastCaption+' '+PLAY_URL, dialogTitle: 'Keep the postcard' });
      if (result === 'shared') toast('Handed over. They will want to see it.');
      else if (result === 'failed') toast('The postcard would not save. Try Share instead.');
      return;
    }
    const a = document.createElement('a');
    a.href = lastMime.startsWith('video/') && videoUrl ? videoUrl : lastUrl;
    a.download = fileName();
    document.body.appendChild(a); a.click(); a.remove();
    toast('Saved. They will want to see it.');
  });
  shareBtn.addEventListener('click', async () => {
    if (!lastBlob) return;
    if (isNative()) {
      if (await shareFile({ name: fileName(), blob: lastBlob, title: 'Shelf Life', text: lastCaption+' '+PLAY_URL, dialogTitle: 'Send the postcard' }) === 'failed') toast('Sharing did not go through. Save it instead.');
      return;
    }
    try {
      const file = new File([lastBlob], fileName(), { type: lastMime || 'image/png' });
      await navigator.share({ files: [file], title: 'Shelf Life', text: lastCaption+' '+PLAY_URL });
    } catch (e) {
      if (!e || e.name !== 'AbortError') toast('Sharing did not go through. Save it instead.');
    }
  });
}

// Render a local image from the shared snapshot. Never export join codes,
// profile IDs, room links or a player's private household data.
export async function saveParlourCard(shelf,title,colours,quote) {
  const canvas=document.createElement('canvas');
  canvas.width=1440;canvas.height=1000;
  const g=canvas.getContext('2d');
  const glow=g.createRadialGradient(720,460,60,720,460,900);
  glow.addColorStop(0,'#563756'); glow.addColorStop(1,'#120c1e');
  g.fillStyle=glow;g.fillRect(0,0,1440,1000);
  g.strokeStyle='#e9af70';g.lineWidth=4;g.strokeRect(30,30,1380,940);
  g.lineWidth=1;g.strokeRect(40,40,1360,920);
  g.textAlign='center';g.fillStyle='#ffd89f';g.font='56px Gloock,serif';g.fillText(title,720,115,1140);
  const count=shelf.members.length;
  shelf.members.forEach((m,i)=>{
    const x=720+(i-(count-1)/2)*205;
    g.fillStyle=colours[i];g.shadowColor=colours[i];g.shadowBlur=20;
    g.beginPath();g.ellipse(x,157,9,15,0,0,2*Math.PI);g.fill();g.shadowBlur=0;
    g.font='bold 24px Karla,sans-serif';g.fillText(m.name,x,200,190);
  });
  for(const y of [500,800]) {
    g.fillStyle='#71423c';g.fillRect(74,y,1292,20);
    g.fillStyle='#dca46b';g.fillRect(74,y,1292,5);
  }
  for(const row of shelf.slots){
    const x=190+212*(row.slot%6),y=500+300*Math.floor(row.slot/6);
    if(row.kind==='pet'){
      const p=row.payload;
      if (p.art?.creature||p.art?.body||p.art?.stamps?.length) await drawPet(g,p,x,y,222);
      else { g.font='88px Gloock,serif';g.fillStyle='#f2c083';g.fillText(p.name.slice(0,1),x,y-40); }
      g.fillStyle=colours[shelf.members.findIndex(m=>m.userId===row.ownerId)]||'#fff';
      g.font='bold 22px Karla,sans-serif';g.fillText(p.name,x,y+51,196);
    } else {
      const svg=PROP_ART[row.payload.kind];
      const img=svg&&await loadSvg(withNs(svg));
      if(img)g.drawImage(img,x-67,y-134,134,134);
    }
  }
  g.fillStyle='#f2e9dc';g.font='40px Caveat,cursive';g.fillText(quote||'A little room for the living and the late.',720,906,1240);
  g.font='bold 16px Karla,sans-serif';g.fillText('S H E L F   L I F E     /     S H A R E D   P A R L O U R',720,944);
  return savePrint(canvas,'Shelf-Life-Parlour.png',title);
}

export async function portraitSheet(residents) {
  await loadFonts();
  const canvas=document.createElement('canvas');
  canvas.width=2040;canvas.height=2640;
  const g=canvas.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,2040,2640);
  const themes=[['#261931','#78445d','#ffc989'],['#102132','#286465','#9de7cf'],['#251c3c','#4e497b','#eed3ff']];
  for(const [i,pet] of residents.slice(0,6).entries()){
    const x=560+920*(i%2),y=520+800*Math.floor(i/2);
    const [ink,mid,foil]=themes[i%3];
    g.save();g.translate(x,y);g.textAlign='center';
    const halo=g.createRadialGradient(0,10,30,0,-40,410);
    halo.addColorStop(0,mid);halo.addColorStop(1,ink);
    g.fillStyle=halo;g.beginPath();g.ellipse(0,0,340,359,0,0,2*Math.PI);g.fill();
    g.strokeStyle=foil;g.lineWidth=5;g.beginPath();g.ellipse(0,0,321,339,0,0,Math.PI*2);g.stroke();
    g.lineWidth=2;g.beginPath();g.ellipse(0,0,310,328,0,0,Math.PI*2);g.stroke();
    g.fillStyle=foil;
    for(let j=0;j<12;j++){
      const angle=j*Math.PI/6;
      g.save();g.translate(289*Math.cos(angle),305*Math.sin(angle));g.rotate(Math.PI/4);g.fillRect(-6,-6,12,12);g.restore();
    }
    g.font='bold 22px Karla,sans-serif';g.fillText('S H E L F   L I F E',0,-241);
    await drawPet(g,pet,0,155,462);
    g.font='49px Gloock,serif';g.fillStyle='#fff6df';g.fillText(pet.name,0,224,380);
    g.fillStyle=foil;g.font='28px Caveat,cursive';g.fillText('Household portrait',0,263);
    g.restore();
  }
  return canvas;
}

async function savePrint(canvas,name,title){
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('Could not prepare the postcard.');
  if(isNative()) {
    if(await saveFile({name,blob,title})==='failed')throw Error('Could not save the postcard.');
    return;
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
