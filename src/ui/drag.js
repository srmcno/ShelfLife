// Shelf drag-and-drop: pointer-event handlers delegated from #cabinet.
//
// Two gestures, because a mouse and a finger do not mean the same thing.
//
// A MOUSE can start a drag the instant it moves: nothing else on a desktop
// wants that gesture, so the original 7px threshold stands.
//
// A FINGER cannot. On a phone a swipe over the shelf means "scroll the page",
// and creatures cover most of the screen. The old code claimed every touch on a
// pet via `touch-action:none`, which made the page un-scrollable anywhere a pet
// stood — and on a phone that is most places.
//
// So touch gets the home-screen contract instead: press and hold to pick up.
// Until the hold completes the browser owns the gesture and pans normally; the
// moment it completes, this module takes it back by preventing the touchmove
// itself (touch-action is latched at touchstart and cannot be tightened
// mid-gesture, so preventDefault is the only lever). Any real movement before
// the hold completes is a scroll, and the candidate drag is dropped on the spot.
import { petById, save } from '../state.js';
import { notePlayerMove } from '../engine/behavior.js';
import { moodOf, isAsleep } from '../engine/tick.js';
import { emote } from '../art/animator.js';
import { playCreatureVoice } from '../audio/sound.js';
import { renderAll } from './render.js';
import { openCard, openPropCard } from './card.js';

const HOLD_MS = 300;      // press-and-hold before a touch becomes a pick-up
const SCROLL_TOL = 10;    // movement during the hold that means "you meant to scroll"
const MOVE_MIN = 7;       // movement after pick-up that means "you meant to move it"
const EDGE = 56;          // auto-scroll zone at each end of the run / the screen
const EDGE_MAX = 16;      // px per frame at the very edge

let dragEngaged = false;
// ui/render.js asks before rebuilding the cabinet: tearing down the piece that
// holds pointer capture mid-carry used to strand the ghost on screen.
export function isDragging() { return dragEngaged; }

export function initDrag(state) {
  const cabinet = document.getElementById('cabinet');
  let swallowClick = false;
  cabinet.addEventListener('click', e => {
    if (swallowClick && e.detail !== 0) { swallowClick = false; e.preventDefault(); return; }
    const piece = e.target.closest('.piece');
    if (!piece) return;
    if (piece.dataset.kind === 'pet') {
      const pet = petById(state, piece.dataset.id);
      if (pet) playCreatureVoice(pet, isAsleep(pet) ? 'asleep' : moodOf(pet));
      openCard(state, piece.dataset.id);
    } else openPropCard(state, piece.dataset.id);
  });
  let drag = null;
  let raf = 0, vy = 0;
  let rub = { id: null, lastX: 0, dir: 0, flips: 0, startAt: 0 };
  const rubCooldown = new Map();

  // ---- auto-scroll ---------------------------------------------------------
  // Carrying a creature to a row that is off the bottom of the screen would
  // otherwise be impossible, because a drag in progress deliberately stops the
  // page scrolling. Holding it near a vertical edge walks the page toward the drop.

  function stopScrolling() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; vy = 0;
  }

  function step() {
    raf = 0;
    if (!drag || !drag.engaged) return;
    if (vy) window.scrollBy(0, vy);
    if (vy) raf = requestAnimationFrame(step);
  }

  function aim(x, y) {
    vy = 0;
    const r = cabinet.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) {
      if (y < EDGE) vy = -Math.min(EDGE_MAX, (EDGE - y) / 3);
      else if (y > window.innerHeight - EDGE) vy = Math.min(EDGE_MAX, (y - (window.innerHeight - EDGE)) / 3);
    }
    if (vy && !raf) raf = requestAnimationFrame(step);
  }

  // ---- picking a creature up ----------------------------------------------

  function lift(d) {
    d.engaged = true;
    dragEngaged = true;
    d.el.classList.add('dragging');
    const g = document.createElement('div');
    g.className = 'ghost';
    // Clone what is actually standing in the slot rather than rebuilding it from
    // pet.art.body: a generated (vector) creature has no raster body at all and
    // used to lift as a broken image. The clone keeps its limbs moving, too.
    const art = d.el.querySelector('.sprite, svg');
    if (art) {
      g.appendChild(art.cloneNode(true));
    } else if (d.kind === 'pet') {
      const pet = petById(state, d.id);
      const img = document.createElement('img');
      img.src = (pet && pet.art && pet.art.body) || '';
      g.appendChild(img);
    }
    g.style.left = d.x + 'px';
    g.style.top = d.y + 'px';
    d.lastX = d.x;
    d.tilt = 0;
    d.settleRaf = 0;
    if (d.kind === 'pet') {
      g.classList.add('ghost-dangling');
      playCreatureVoice(petById(state, d.id), 'tap');
    }
    document.body.appendChild(g);
    d.ghost = g;
    // "Did it move" is measured from the lift, not from the press, so a finger
    // that drifted a few pixels while holding still does not count as a move.
    d.startX = d.x; d.startY = d.y;
  }

  function scheduleSettle(d) {
    if (d.settleRaf) cancelAnimationFrame(d.settleRaf);
    const settle = () => {
      d.settleRaf = 0;
      if (drag !== d || !d.engaged || !d.ghost) return;
      d.tilt *= 0.82;
      if (Math.abs(d.tilt) < 0.2) {
        d.tilt = 0;
        d.ghost.style.setProperty('--drag-tilt', '0deg');
        return;
      }
      d.ghost.style.setProperty('--drag-tilt', d.tilt.toFixed(1) + 'deg');
      d.settleRaf = requestAnimationFrame(settle);
    };
    d.settleRaf = requestAnimationFrame(settle);
  }

  function clear(d) {
    if (d.hold) clearTimeout(d.hold);
    if (d.settleRaf) { cancelAnimationFrame(d.settleRaf); d.settleRaf = 0; }
    if (d.ghost) d.ghost.remove();
    d.el.classList.remove('dragging');
    dragEngaged = false;
    document.querySelectorAll('.slot.drop-target').forEach(s => s.classList.remove('drop-target'));
    stopScrolling();
  }

  cabinet.addEventListener('pointerdown', e => {
    const piece = e.target.closest('.piece');
    if (!piece || drag || e.button !== 0) return;
    const d = {
      id: piece.dataset.id, kind: piece.dataset.kind,
      pointerId: e.pointerId,
      el: piece, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY,
      touch: e.pointerType === 'touch', engaged: false, movedFar: false, ghost: null, hold: 0
    };
    drag = d;
    if (d.touch) d.hold = setTimeout(() => { d.hold = 0; if (drag === d) lift(d); }, HOLD_MS);
    // Last, and guarded: capture throws NotFoundError if the pointer is already
    // gone, and losing the hold timer to that would leave a finger that can
    // never pick anything up.
    try { piece.setPointerCapture(e.pointerId); } catch (err) { /* pointer already released */ }
  });

  cabinet.addEventListener('pointermove', e => {
    if (!drag) {
      if (e.pointerType !== 'mouse' || e.buttons !== 0) return;
      const piece = e.target.closest?.('.piece.pet');
      if (!piece) { rub.id = null; rub.dir = 0; rub.flips = 0; return; }
      const id = piece.dataset.id;
      const now = Date.now();
      if (rub.id !== id || now - rub.startAt > 900) {
        rub = { id, lastX: e.clientX, dir: 0, flips: 0, startAt: now };
        return;
      }
      const dx = e.clientX - rub.lastX;
      if (Math.abs(dx) < 4) return;
      rub.lastX = e.clientX;
      const dir = dx > 0 ? 1 : -1;
      if (rub.dir !== 0 && dir !== rub.dir) {
        rub.flips++;
        if (rub.flips >= 3) {
          if (now - (rubCooldown.get(id) || 0) >= 3500) {
            rubCooldown.set(id, now);
            const pet = petById(state, id);
            if (pet) {
              if (isAsleep(pet)) {
                playCreatureVoice(pet, 'asleep');
                emote(id, 'startled', { burst: false });
              } else {
                emote(id, 'happy', { burst: true });
                playCreatureVoice(pet, 'purr');
              }
            }
          }
          rub.flips = 0;
          rub.startAt = now;
        }
      }
      rub.dir = dir;
      return;
    }
    drag.x = e.clientX; drag.y = e.clientY;
    if (!drag.engaged) {
      const travel = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (drag.hold) {
        // Still deciding. Movement now means the finger is panning, not lifting:
        // hand the gesture back to the browser and forget this one entirely, so
        // the pointerup at the end of a scroll cannot open a card either.
        if (travel > SCROLL_TOL) { clearTimeout(drag.hold); drag = null; }
        return;
      }
      if (drag.touch) return;            // a touch whose hold never completed
      if (travel < MOVE_MIN) return;
      lift(drag);
    }
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) >= MOVE_MIN) drag.movedFar = true;
    drag.ghost.style.left = e.clientX + 'px';
    drag.ghost.style.top = e.clientY + 'px';
    if (drag.kind === 'pet') {
      const vx = e.clientX - (drag.lastX ?? e.clientX);
      drag.lastX = e.clientX;
      const deg = Math.max(-22, Math.min(22, vx * 1.35));
      drag.tilt = drag.tilt * 0.55 + deg * 0.45;
      drag.ghost.style.setProperty('--drag-tilt', drag.tilt.toFixed(1) + 'deg');
      scheduleSettle(drag);
    }
    document.querySelectorAll('.slot.drop-target').forEach(s => s.classList.remove('drop-target'));
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const slot = under && under.closest ? under.closest('.slot') : null;
    if (slot) slot.classList.add('drop-target');
    aim(e.clientX, e.clientY);
  });

  // touch-action is latched when the finger lands, so it cannot be tightened
  // once a hold completes — preventing the touchmove is the only way to stop the
  // page and the shelf panning underneath a creature being carried. Nothing has
  // been scrolled yet at that point (the hold requires a stationary finger), so
  // the browser still honours it.
  cabinet.addEventListener('touchmove', e => {
    if (drag && drag.engaged) e.preventDefault();
  }, { passive: false });

  // A long press otherwise raises the selection/context menu on top of the
  // creature you are trying to pick up.
  cabinet.addEventListener('contextmenu', e => {
    if (e.target.closest && e.target.closest('.piece')) e.preventDefault();
  });

  function drop(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const d = drag;
    drag = null;
    clear(d);
    // A tap opens the card — and so does a pick-up put straight back down, since
    // a slow tapper trips the 300ms hold without ever meaning to move anything
    // and "nothing happened" is the wrong answer for them.
    // Open taps on click, after pointer release. Opening a modal here let the
    // synthetic click land on its controls (or reopen a stale resident card).
    if (!d.movedFar) return;
    swallowClick = true;
    setTimeout(() => { swallowClick = false; }, 0);
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const slot = under && under.closest ? under.closest('.slot') : null;
    if (!slot) return;
    const to = Number(slot.dataset.slot);
    // Re-derive the source slot at drop time instead of trusting the index
    // captured at pointerdown. Pets relocate themselves on a 30s timer
    // (runBehavior, grudge escalation, prop hoarding), so during a slow drag the
    // captured index can go stale — and blindly writing to it erased whichever
    // pet had moved into the old slot, leaving one pet duplicated in two slots
    // and another gone entirely. normalizeState cannot repair that, because it
    // only rebuilds slots when the array length is wrong.
    const from = state.slots.indexOf(d.id);
    if (from === -1) return;   // it was removed mid-drag; drop is void
    if (to === from) return;
    const tmp = state.slots[to];
    state.slots[to] = d.id;
    state.slots[from] = tmp;
    // The creature gets an opinion about where you have just put it, and both
    // halves of a swap were moved by you, so both of them get one.
    notePlayerMove(state, d.id, from, to);
    if (tmp) notePlayerMove(state, tmp, to, from);
    renderAll(state);
  }
  // Listened for on the window rather than the cabinet: pointer capture is lost
  // the moment the captured piece leaves the document (a re-render mid-carry),
  // and a release over the notes pane must still end the drag.
  window.addEventListener('pointerup', drop);
  window.addEventListener('pointercancel', () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    clear(d);
  });
  window.addEventListener('blur', () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    clear(d);
  });
}
