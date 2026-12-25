import { createPuppet, reserveShelfAnimation } from './animator.js';

export const SHELF_SCENE_MS = 11200;
const ACTIONS = new Set(['bath', 'lamp', 'dance', 'tug', 'mirror', 'meal', 'phone', 'comfort', 'argument', 'makeup']);
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const smooth = n => { const t = clamp(n); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// Authored eyes can sit low on a blob or high above long legs. Seat the body
// inside the bath using its actual face height, keeping a little body below
// water and the face above it instead of assuming every sprite fills its box.
export function bathWaterPlacement(size, bathSize, eyesAboveFeet = size * .5) {
  const waterDepth = bathSize * 22 / 60;
  const lift = clamp(waterDepth + size * .12 - eyesAboveFeet * .82, 0, Math.max(0, waterDepth - size * .08));
  return { lift, clip: waterDepth - lift };
}

export function furnitureSceneX(center, side, actorSize, propWidth, cabinetWidth) {
  // Leave the furniture's complete art box between the residents. The old
  // partner-only spacing put both bodies over the lamp shade and phone dial.
  const reach = (actorSize + propWidth) / 2 + 6;
  return clamp(center + (side < 0 ? -reach : reach), actorSize / 2, cabinetWidth - actorSize / 2);
}

// Normalized choreography is independent of DOM size and wall-clock timers.
// Translation is on a carrier, leaving the resident's authored body rig intact.
export function shelfSceneFrame(action, elapsed, reduced = false, event = {}) {
  const t = clamp(elapsed, 0, SHELF_SCENE_MS);
  const arriving = t < 2200, leaving = t >= 8600;
  const progress = arriving ? smooth(t / 2200) : leaving ? 1 - smooth((t - 8600) / 2200) : 1;
  const active = !arriving && !leaving;
  const beat = Math.max(0, t - 2200) / 1000;
  const actors = [0, 1].map(i => ({
    travel: reduced ? 1 : progress, lift: 0, offset: 0, angle: 0, scale: 1,
    pose: '', moving: !reduced && (arriving || (leaving && t < 10800)), airborne: false
  }));
  if (action === 'bath') {
    const a = actors[0];
    a.scale = mix(1, .82, a.travel);
    if (!reduced && (arriving || (leaving && t < 10800))) {
      const p = arriving ? clamp(t / 2200) : clamp((t - 8600) / 2200);
      a.lift = Math.sin(p * Math.PI) * .65;
      a.airborne = true;
    }
    if (active || reduced) {
      a.pose = 'wash'; a.angle = reduced ? 0 : Math.sin(beat * 7) * 3;
      actors[1].pose = 'receive'; actors[1].angle = reduced ? -6 : Math.sin(beat * 3) * 5;
    }
  } else if (active || reduced) {
    actors.forEach((a, i) => {
      const sign = i ? -1 : 1;
      if (action === 'dance') { a.pose = 'dance'; a.angle = reduced ? sign * 6 : Math.sin(beat * 4.7 + i * Math.PI) * 9; a.lift = reduced ? 0 : Math.max(0, Math.sin(beat * 4.7)) * .08; }
      if (action === 'tug') { a.pose = 'pull'; a.angle = sign * -9; a.offset = reduced ? sign * -.05 : Math.sin(beat * 4) * .055 - sign * .035;
        if (!reduced && t >= 7100) { const recoil = Math.sin(clamp((t - 7100) / 1500) * Math.PI); a.offset -= sign * recoil * .13; a.angle -= sign * recoil * 9; }
      }
      if (action === 'mirror') { a.pose = 'mirror'; a.angle = reduced ? -8 : Math.sin((beat - i * .23) * 2.8) * 12; }
      if (action === 'comfort' || action === 'makeup') { a.pose = i ? 'receive' : 'comfort'; a.angle = sign * 6; }
      if (action === 'argument') { a.pose = 'argue'; a.angle = reduced ? sign * -7 : sign * (-4 + Math.sin(beat * 3 + i * Math.PI) * 5); }
      if (action === 'meal') { a.pose = event.meal === 'empty' ? 'mirror' : 'eat'; if(event.meal === 'empty')a.angle = reduced ? -7 : Math.sin(beat * 1.4) * 7; }
      if (action === 'phone') { a.pose = 'phone'; a.angle = i ? 0 : -7; }
      if (action === 'lamp') { a.pose = 'switch'; a.angle = sign * (reduced ? 5 : Math.max(0, Math.sin(beat * 3)) * 8); }
    });
  }
  return {
    actors, active: active || reduced, bathInside: action === 'bath' && (active || reduced),
    splash: action === 'bath' && active && !reduced,
    lampBeat: t < 3000 ? 0 : t < 5300 ? 1 : t < 7500 ? 2 : 3,
    caption: t < 3700 ? 0 : t < 7100 ? 1 : 2,
    done: t >= SHELF_SCENE_MS
  };
}

export function shelfMealFrame(event, elapsed, reduced = false) {
  if (event.meal === 'empty') return { visible: false, travel: 0, gone: true };
  if (reduced) return { visible: true, travel: .55, gone: false };
  const progress = smooth((elapsed - 3100) / 1900);
  return { visible: elapsed >= 2600 && elapsed < 5100, travel: progress, gone: elapsed >= 5100 };
}

function element(tag, cls, parent) {
  const el = document.createElement(tag);
  el.className = cls;
  if (parent) parent.appendChild(el);
  return el;
}

function cleanClone(original) {
  const clone = original.cloneNode(true);
  // Art is local markup, but cloned SVG ids must remain unique in the document.
  const prefix = 'theatre-' + (++cloneSerial) + '-';
  const ids = new Map();
  clone.querySelectorAll('[id]').forEach(el => { ids.set(el.id, prefix + el.id); el.id = prefix + el.id; });
  clone.querySelectorAll('*').forEach(el => {
    for (const attr of [...el.attributes]) {
      let value = attr.value;
      for (const [oldId, newId] of ids) {
        value = value.split('url(#' + oldId + ')').join('url(#' + newId + ')');
        if ((attr.name === 'href' || attr.name === 'xlink:href') && value === '#' + oldId) value = '#' + newId;
      }
      if (value !== attr.value) el.setAttribute(attr.name, value);
    }
  });
  clone.removeAttribute('id');
  clone.querySelectorAll('.sl-bubble,.sl-zzz,.care-motes').forEach(el => el.remove());
  delete clone.dataset.slReserved;
  return clone;
}
let cloneSerial = 0;

function bathArt(root, side) {
  const el = element('div', 'shelf-theatre-tub shelf-theatre-tub-' + side, root);
  // Match PROP_ART.tub's inked clawfoot gothic enamel craft while preserving
  // distinct back/front planes so the bathing resident sits between them.
  el.innerHTML = side === 'back'
    ? '<svg viewBox="0 0 60 60" aria-hidden="true"><ellipse cx="30" cy="52" rx="20" ry="3.4" fill="#170e27" opacity=".46"/><path d="M45 26V14.5c0-5-8.5-4.5-8.5 0" stroke="#201529" stroke-width="4.4" stroke-linecap="round" fill="none"/><path d="M45 26V14.5c0-5-8.5-4.5-8.5 0" stroke="#d9a661" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M34 15h5" stroke="#201529" stroke-width="1.8" stroke-linecap="round"/><rect x="8" y="25" width="44" height="22" rx="10" fill="#6b7888" stroke="#201529" stroke-width="1.8"/><ellipse cx="30" cy="29" rx="21.5" ry="5.6" fill="#bcebe9" stroke="#201529" stroke-width="1.6"/><ellipse cx="30" cy="29" rx="16.5" ry="3" fill="#7fc4b8"/><path d="M18 28.5q6-2 12 0m6 1q4-1.4 8 0" fill="none" stroke="#fff6e6" stroke-width="1.1" stroke-linecap="round" opacity=".7"/></svg>'
    : '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M17 45l-3.5 7h6.5l2-6.5m16 0 3 6.5h5.5l-3.5-7.5" fill="#cf964f" stroke="#201529" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 50h5m23 0h5" stroke="#201529" stroke-width=".9" opacity=".45"/><path d="M8.5 30Q30 38 51.5 30V37Q51.5 48 41.5 48H18.5Q8.5 48 8.5 37Z" fill="#8b99ac" stroke="#201529" stroke-width="2" stroke-linejoin="round"/><path d="M12 33Q21 44 40 44H19Q12 43 12 33Z" fill="#c9d6dd" opacity=".68"/><path d="M38 46.5Q47 45 50 32.5L51 32Q49 46 38 47.5Z" fill="#140b1d" opacity=".28"/><path d="M14 34v6m4-5v7m21 1 5-6" stroke="#201529" stroke-width=".9" stroke-linecap="round" opacity=".3"/><path d="M9 30Q30 37 51 30" fill="none" stroke="#fff0dc" stroke-width="2.2" stroke-linecap="round"/><circle cx="15" cy="33" r=".9" fill="#201529"/><circle cx="45" cy="33" r=".9" fill="#201529"/><circle cx="17" cy="45" r=".9" fill="#201529"/><circle cx="43" cy="45" r=".9" fill="#201529"/></svg>';
  return el;
}

const THEATRE_ICONS = {
  dance: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M10 20V8l12-3v12" fill="none" stroke="#201529" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 20V8l12-3v12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="7.5" cy="20.5" rx="3.8" ry="2.8" transform="rotate(-18 7.5 20.5)" fill="currentColor" stroke="#201529" stroke-width="1.6"/><ellipse cx="19.5" cy="17.5" rx="3.8" ry="2.8" transform="rotate(-18 19.5 17.5)" fill="currentColor" stroke="#201529" stroke-width="1.6"/></svg>',
  comfort: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 24C6 18 3.5 13 4.8 9.2 6 5.6 10.6 5.2 14 9.2c3.4-4 8-3.6 9.2 0C24.5 13 22 18 14 24z" fill="currentColor" stroke="#201529" stroke-width="1.9" stroke-linejoin="round"/><path d="M8.5 10.5q1.5-2 3.5-1.5" fill="none" stroke="#fff6ea" stroke-width="1.3" stroke-linecap="round" opacity=".7"/></svg>',
  makeup: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 24C6 18 3.5 13 4.8 9.2 6 5.6 10.6 5.2 14 9.2c3.4-4 8-3.6 9.2 0C24.5 13 22 18 14 24z" fill="currentColor" stroke="#201529" stroke-width="1.9" stroke-linejoin="round"/><path d="M8.5 10.5q1.5-2 3.5-1.5" fill="none" stroke="#fff6ea" stroke-width="1.3" stroke-linecap="round" opacity=".7"/></svg>',
  argument: '<svg viewBox="0 0 32 28" aria-hidden="true"><path d="M8 5l1.2 11M8 21.5v.2" fill="none" stroke="#201529" stroke-width="5.2" stroke-linecap="round"/><path d="M8 5l1.2 11M8 21.5v.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M17.5 8.5c0-3.2 7.5-3.2 7.5 0 0 2.6-3.8 3.2-3.8 6.4M21.2 21.5v.2" fill="none" stroke="#201529" stroke-width="5" stroke-linecap="round"/><path d="M17.5 8.5c0-3.2 7.5-3.2 7.5 0 0 2.6-3.8 3.2-3.8 6.4M21.2 21.5v.2" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  phone: '<svg viewBox="0 0 32 20" aria-hidden="true"><g fill="currentColor" stroke="#201529" stroke-width="1.5"><circle cx="7" cy="10" r="3.2"/><circle cx="16" cy="10" r="3.2"/><circle cx="25" cy="10" r="3.2"/></g></svg>',
  question: '<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M7.5 9c0-4 9-4 9 0 0 3-4.5 3.6-4.5 7.2M12 22v.2" fill="none" stroke="#201529" stroke-width="5.2" stroke-linecap="round"/><path d="M7.5 9c0-4 9-4 9 0 0 3-4.5 3.6-4.5 7.2M12 22v.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'
};

/**
 * Plays an already-committed engine event. Never awards care or mutates saves.
 * onDone(event, {cancelled, reason}) also fires on cancellation, so UI cannot
 * remain busy after a resize, drag, visibility change or a replaced resident.
 */
export function initShelfTheatre({ getState = () => null, onCaption = () => {}, onBeat = () => {}, onDone = () => {} } = {}) {
  let scene = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function stop(reason = 'stopped') {
    const current = scene;
    if (!current) return;
    scene = null;
    cancelAnimationFrame(current.raf);
    current.abort.abort();
    current.observer?.disconnect();
    current.resize?.disconnect();
    current.actors.forEach(a => { a.puppet.release(); a.original.classList.remove('sl-theatre-source'); });
    current.prop?.classList.remove('sl-theatre-prop-source');
    current.prop?.removeAttribute('data-theatre-lit');
    current.release();
    current.root.remove();
    onDone(current.event, { cancelled: reason !== 'complete', reason });
  }

  function play(event) {
    if (!event || !ACTIONS.has(event.action) || !Array.isArray(event.actorIds) || event.actorIds.length < 1 || event.actorIds.length > 2) return false;
    const cabinet = document.getElementById('cabinet');
    const host = document.getElementById('cabinetWrap');
    if (!cabinet || !host || document.hidden || !cabinet.getClientRects().length || cabinet.closest('[hidden]') || document.querySelector('.veil.open,.piece.dragging')) return false;
    const ids = [...new Set(event.actorIds)];
    if (ids.length !== event.actorIds.length) return false;
    const pieces = [...cabinet.querySelectorAll('.pet[data-id]')];
    const originals = ids.map(id => pieces.find(el => el.dataset.id === id));
    if (originals.some(el => !el?.querySelector('.sprite.sl2'))) return false;
    const prop = event.propId ? [...cabinet.querySelectorAll('.prop[data-id]')].find(el => el.dataset.id === event.propId) : null;
    if (event.propId && !prop) return false;
    if (['bath', 'lamp', 'meal', 'phone'].includes(event.action) && !prop) return false;
    const positions = originals.concat(prop ? [prop] : []).map(el => Number(el.dataset.slot));
    if (positions.some(n => !Number.isFinite(n)) || Math.floor(Math.min(...positions) / 6) !== Math.floor(Math.max(...positions) / 6) || Math.max(...positions) - Math.min(...positions) > 2) return false;
    const initialBox = host.getBoundingClientRect();
    if (initialBox.width < 1 || initialBox.height < 1) return false;
    stop('replaced');
    const release = reserveShelfAnimation(cabinet);
    const root = element('div', 'shelf-theatre', host);
    root.dataset.action = event.action;
    root.dataset.slTheatre = '1';
    root.setAttribute('aria-hidden', 'true');
    const isReduced = reduced.matches;
    if (isReduced) root.classList.add('shelf-theatre-still');
    const base = host.getBoundingClientRect();
    const abort = new AbortController();
    const actors = originals.map(piece => {
      const original = piece.querySelector('.sprite.sl2');
      const rect = piece.getBoundingClientRect();
      const size = original.offsetWidth || original.getBoundingClientRect().width;
      const eyes = [...original.querySelectorAll('[data-part="eye"],.sprite-stamp[data-kind="eyes"]')]
        .map(el => el.getBoundingClientRect()).filter(r => r.height > 0);
      const eyesAboveFeet = eyes.length ? clamp(rect.bottom - Math.max(...eyes.map(r => r.bottom)), size * .08, size) : size * .5;
      const carrier = element('div', 'shelf-theatre-actor', root);
      carrier.style.width = size + 'px'; carrier.style.height = size + 'px';
      const pose = element('div', 'shelf-theatre-pose', carrier);
      const clone = cleanClone(original);
      pose.appendChild(clone);
      const puppet = createPuppet(clone);
      original.classList.add('sl-theatre-source');
      return { id: piece.dataset.id, piece, original, carrier, pose, clone, puppet, size, eyesAboveFeet,
        homeX: rect.left + rect.width / 2 - base.left, floor: rect.bottom - base.top,
        slot: piece.dataset.slot, lastPose: '', lastMove: '' };
    });
    const floor = actors[0].floor;
    const propRect = prop?.querySelector('svg')?.getBoundingClientRect();
    const midpoint = propRect ? propRect.left + propRect.width / 2 - base.left : actors.reduce((n, a) => n + a.homeX, 0) / actors.length;
    const pitch = originals[0].getBoundingClientRect().width;
    const maxSize = Math.max(...actors.map(a => a.size));
    const bathSize = Math.min(maxSize * 1.38, pitch * 2.05);
    const bathSeat = bathWaterPlacement(actors[0].size, bathSize, actors[0].eyesAboveFeet);
    const center = clamp(midpoint, maxSize * .55, base.width - maxSize * .55);
    const spacing = Math.min(pitch * .48, maxSize * .38);
    const furnitureSize = propRect ? event.action === 'lamp' ? propRect.width : Math.max(propRect.width, Math.min(pitch, maxSize * .75)) : 0;
    actors.forEach((a, i) => {
      if (event.action === 'bath') a.targetX = i ? center + (a.homeX < center ? -1 : 1) * spacing * 1.5 : center;
      else if (prop && event.action !== 'tug') {
        const side = actors.length === 1 ? (a.homeX < center ? -1 : 1) : (a.homeX <= actors[1 - i].homeX ? -1 : 1);
        a.targetX = furnitureSceneX(center, side, a.size, furnitureSize, base.width);
      }
      else if (prop && actors.length === 1) a.targetX = center + (a.homeX < center ? -1 : 1) * spacing;
      else a.targetX = center + (actors.length === 1 || a.homeX <= actors[1 - i].homeX ? -1 : 1) * spacing;
      a.targetX = clamp(a.targetX, a.size * .45, base.width - a.size * .45);
    });
    let bathBack, bathFront, splash, rope, effect, propClone;
    const crumbs = [];
    if (event.action === 'bath') {
      prop.classList.add('sl-theatre-prop-source');
      bathBack = bathArt(root, 'back'); bathFront = bathArt(root, 'front');
      for (const tub of [bathBack, bathFront]) {
        tub.style.width = bathSize + 'px'; tub.style.height = bathSize + 'px';
        tub.style.left = (center - bathSize / 2) + 'px'; tub.style.top = (floor - bathSize * 52 / 60) + 'px';
      }
      splash = element('div', 'shelf-theatre-splash', root);
      splash.style.left = center + 'px'; splash.style.top = (floor - bathSize * 22 / 60) + 'px';
      for (let i = 0; i < 7; i++) {
        const drop = element('i', '', splash);
        drop.style.setProperty('--drop-x', ((i - 3) * bathSize * .09) + 'px');
        drop.style.setProperty('--drop-rise', (-14 - i % 3 * 9) + 'px');
        drop.style.setProperty('--drop-delay', (i * -.16) + 's');
      }
    }
    if (prop && propRect && event.action !== 'bath' && event.action !== 'lamp') {
      prop.classList.add('sl-theatre-prop-source');
      propClone = element('div', 'shelf-theatre-furniture', root);
      const size = furnitureSize;
      propClone.style.width = size + 'px'; propClone.style.height = size + 'px';
      propClone.style.left = (center - size / 2) + 'px'; propClone.style.top = (floor - size) + 'px';
      propClone.appendChild(cleanClone(prop.querySelector('svg')));
      if (event.action === 'meal') {
        // Hide the food mound inside the cloned bowl; meal scenes either toss
        // traveling crumbs or show the empty dark interior.
        propClone.querySelectorAll('.prop-food').forEach(el => el.remove());
        if (event.meal !== 'empty') for (let i = 0; i < actors.length; i++) crumbs.push(element('i', 'shelf-theatre-crumb', root));
      }
    }
    if (event.action === 'tug' && actors.length === 2) rope = element('div', 'shelf-theatre-rope', root);
    if (['dance', 'comfort', 'makeup', 'argument', 'phone', 'meal'].includes(event.action)) {
      effect = element('div', 'shelf-theatre-symbol', root);
      effect.innerHTML = event.action === 'meal' ? (event.meal === 'empty' ? THEATRE_ICONS.question : '') : (THEATRE_ICONS[event.action] || '');
      effect.style.left = center + 'px'; effect.style.top = Math.max(3, floor - maxSize * .86) + 'px';
    }
    const current = scene = { event, root, actors, prop, release, abort, raf: 0, observer: null, resize: null, caption: -1, beats: new Set(), lastLit: null };
    const slotSignature = JSON.stringify(getState()?.slots || positions);
    const stillValid = () => !document.hidden && cabinet.getClientRects().length > 0 && !cabinet.closest('[hidden]') && !document.querySelector('.veil.open,.piece.dragging') &&
      actors.every(a => a.original.isConnected && a.piece.dataset.slot === a.slot && a.piece.querySelector('.sprite.sl2') === a.original) &&
      (!prop || prop.isConnected) && JSON.stringify(getState()?.slots || positions) === slotSignature;
    const cancel = () => stop('interrupted');
    cabinet.addEventListener('pointerdown', cancel, { capture: true, passive: true, signal: abort.signal });
    window.addEventListener('resize', cancel, { passive: true, signal: abort.signal });
    document.addEventListener('visibilitychange', cancel, { signal: abort.signal });
    reduced.addEventListener('change', cancel, { signal: abort.signal });
    // Watch dialog state and DOM replacement, not every animated style update.
    current.observer = new MutationObserver(() => { if (scene === current && !stillValid()) cancel(); });
    current.observer.observe(cabinet, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-slot', 'hidden'] });
    document.querySelectorAll('.veil').forEach(el => current.observer.observe(el, { attributes: true, attributeFilter: ['class'] }));
    current.observer.observe(document.body, { attributes: true, attributeFilter: ['data-active-dialog', 'data-tab'] });
    if (typeof ResizeObserver !== 'undefined') {
      current.resize = new ResizeObserver(() => {
        const rect = host.getBoundingClientRect();
        if (scene === current && (Math.abs(rect.width - base.width) > 1 || Math.abs(rect.height - base.height) > 1)) cancel();
      });
      current.resize.observe(host);
    }
    const lines = Array.isArray(event.lines) ? event.lines.filter(line => typeof line?.text === 'string').slice(0, 3) : [];
    if (!lines.length) lines.push({ text: event.summary || event.title || 'Life on the shelf.', actorId: '' });
    const speech = element('div', 'shelf-theatre-speech', root);
    const speaker = element('b', 'shelf-theatre-speaker', speech);
    const spoken = element('span', 'shelf-theatre-spoken', speech);
    const castLeft = Math.min(...actors.map(a => Math.min(a.homeX, a.targetX) - a.size / 2), prop ? center - (event.action === 'bath' ? bathSize : propRect?.width || 0) / 2 : Infinity);
    const castRight = Math.max(...actors.map(a => Math.max(a.homeX, a.targetX) + a.size / 2), prop ? center + (event.action === 'bath' ? bathSize : propRect?.width || 0) / 2 : -Infinity);
    function placeSpeech() {
      let width = Math.min(240, Math.max(1, base.width - 16));
      speech.style.width = width + 'px';
      let height = speech.offsetHeight;
      let left = clamp(center - width / 2, 8, base.width - width - 8);
      let top = floor - maxSize - height - 12;
      if (top < 8) {
        // On a short first shelf there is no headroom. Use empty horizontal
        // shelf space instead of pinning the bubble over the bathing resident.
        const freeLeft = castLeft - 20, freeRight = base.width - castRight - 20;
        const right = freeRight >= freeLeft, room = Math.max(freeLeft, freeRight);
        if (room >= 132) {
          width = Math.min(240, room); speech.style.width = width + 'px';
          height = speech.offsetHeight;
          left = right ? base.width - width - 8 : 8;
          top = clamp(floor - maxSize * .9, 8, Math.max(8, base.height - height - 8));
        } else {
          // A crowded row uses a shallow caption in the space below the feet.
          // This keeps the bodies readable without changing cabinet geometry.
          width = Math.max(1, base.width - 16); speech.style.width = width + 'px';
          height = speech.offsetHeight; left = 8;
          top = floor + 36;
          if (top + height > base.height - 8) {
            // Last-row fallback: the larger side still gives the character its
            // stage. Narrow copy wraps naturally; it never obscures the cast.
            width = Math.max(60, room); speech.style.width = width + 'px';
            height = speech.offsetHeight; left = right ? base.width - width - 8 : 8;
            top = clamp(floor - maxSize, 8, Math.max(8, base.height - height - 8));
          }
        }
      }
      speech.style.left = left + 'px'; speech.style.top = Math.max(8, top) + 'px';
    }
    let started = null, validateAt = 0;
    function draw(time) {
      if (scene !== current) return;
      if (time >= validateAt) {
        validateAt = time + 250;
        if (!stillValid()) { cancel(); return; }
      }
      if (started === null) started = time;
      const frame = shelfSceneFrame(event.action, time - started, isReduced, event);
      const captionIndex = Math.min(lines.length - 1, frame.caption);
      if (captionIndex !== current.caption) {
        current.caption = captionIndex;
        const actor = actors.find(a => a.id === lines[captionIndex].actorId);
        speaker.textContent = actor?.piece.querySelector('.nameplate')?.textContent || 'On the shelf';
        spoken.textContent = lines[captionIndex].text;
        placeSpeech();
        onCaption(lines[captionIndex].text, lines[captionIndex].actorId || '');
        // A callback may open a dialog or stop the controller.
        if (scene !== current) return;
      }
      const drawn = [];
      actors.forEach((a, i) => {
        const motion = frame.actors[i];
        const x = mix(a.homeX, a.targetX, motion.travel) + motion.offset * a.size;
        const seatLift = event.action === 'bath' && i === 0 ? bathSeat.lift * motion.travel : 0;
        const lift = motion.lift * a.size + seatLift;
        const travellingTo = motion.travel < 1 && time - started >= 8600 ? a.homeX - a.targetX : a.targetX - a.homeX;
        const face = motion.moving && Math.abs(travellingTo) > 2 ? Math.sign(travellingTo) : (x < center ? 1 : -1);
        const canFly = a.clone.classList.contains('sl-can-flap');
        const moveKey = [motion.moving, face, motion.airborne || canFly && motion.moving].join('/');
        if (moveKey !== a.lastMove) { a.puppet.move(motion.moving, face, motion.airborne || canFly && motion.moving); a.lastMove = moveKey; }
        a.carrier.style.transform = 'translate(' + (x - a.size / 2).toFixed(2) + 'px,' + (a.floor - a.size - lift).toFixed(2) + 'px)';
        a.pose.style.transform = 'rotate(' + motion.angle.toFixed(2) + 'deg) scale(' + motion.scale + ')';
        if (motion.pose !== a.lastPose) {
          a.pose.dataset.pose = motion.pose; a.lastPose = motion.pose;
          // The idle rig intentionally stills planted legs. A dance is an
          // explicit stepping action, so it must opt out of that idle rule.
          a.clone.classList.toggle('sl-stepping', motion.pose === 'dance');
        }
        // Clip the submerged body at the waterline; the rim/front then covers
        // the cut, including drawings and unusually long authored legs.
        a.carrier.style.clipPath = i === 0 && frame.bathInside ? 'inset(-100% -50% ' + bathSeat.clip.toFixed(2) + 'px -50%)' : '';
        drawn.push({ x, y: a.floor - a.size * .37 });
      });
      if (frame.active && !current.beats.has('active')) {
        current.beats.add('active');
        onBeat({ phase: 'active', action: event.action, event });
        if (scene !== current) return;
      }
      if (splash) {
        splash.hidden = !frame.splash;
        if (frame.splash && !current.beats.has('splash')) {
          current.beats.add('splash');
          onBeat({ phase: 'splash', action: event.action, event });
          if (scene !== current) return;
        }
      }
      if (rope) {
        const left = Math.min(drawn[0].x, drawn[1].x), right = Math.max(drawn[0].x, drawn[1].x);
        rope.hidden = !frame.active; rope.style.left = left + 'px'; rope.style.width = (right - left) + 'px'; rope.style.top = Math.min(drawn[0].y, drawn[1].y) + 'px';
      }
      if (effect) effect.hidden = !frame.active;
      if(crumbs.length) {
        const serving = shelfMealFrame(event,time-started,isReduced);
        if (serving.visible && !current.beats.has('meal')) {
          current.beats.add('meal');
          onBeat({ phase: 'meal', action: event.action, event });
          if (scene !== current) return;
        }
        crumbs.forEach((crumb,i)=>{
          crumb.hidden=!serving.visible;
          const target=drawn[i], actor=actors[i];
          const x=mix(center,target.x,serving.travel), y=mix(floor-furnitureSize*.46,actor.floor-actor.size*.48,serving.travel)-Math.sin(serving.travel*Math.PI)*actor.size*.12;
          crumb.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px) rotate('+(i?-18:22)+'deg)';
        });
      }
      if (propClone) propClone.dataset.active = String(frame.active);
      if (event.action === 'lamp') {
        const before = event.before?.lit !== false, after = event.after?.lit !== false;
        const lit = isReduced ? after : frame.lampBeat === 0 ? before : frame.lampBeat === 1 && actors.length === 2 ? !after : after;
        prop.dataset.theatreLit = String(lit);
        if (current.lastLit !== null && current.lastLit !== lit) {
          onBeat({ phase: 'lamp', action: event.action, event, lit });
          if (scene !== current) return;
        }
        current.lastLit = lit;
      }
      if (frame.done) { stop('complete'); return; }
      current.raf = requestAnimationFrame(draw);
    }
    current.raf = requestAnimationFrame(draw);
    return true;
  }
  return { play, stop, isPlaying: () => !!scene };
}
