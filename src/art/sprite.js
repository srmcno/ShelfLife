import { lightDrawing } from './ink-finish.js';
import { wardrobeSVG } from './wardrobe.js';
import { drawingBounds, drawingFrame, measureStampInk } from './drawing.js';
import { STAMP_SVG, STAMP_ANIM_CLASS, CANVAS_SIZE, STAMP_SCALE } from './stamps.js';
import { renderCreatureSVG, normalizeCreature, BODIES, BASELINE, VIEW_MIN, VIEW_SIZE } from './creatures.js';

// ---------------------------------------------------------------------------
// Layered sprite DOM
// ---------------------------------------------------------------------------
// A pet is built as four nested boxes rather than one flat element, because CSS
// `animation` is a NON-ADDITIVE shorthand: two classes on the same element that
// both declare `animation:` do not compose, the later rule simply wins. Giving
// each simultaneous motion its own box is what lets a pet breathe, hop and lean
// at the same time:
//
//   div.sprite.sl2      posture  – static transform from mood/feud/trait classes
//     div.sprite-act    behaviour – one-shot animations the director assigns
//       div.sprite-figure idle    – continuous breathing loop (+ tremor)
//         img.sprite-body
//         div.sprite-stamp        – placement box (never animated)
//           div.stamp-art         – secondary motion (flap / wag / undulate…)
//             svg
//
// `.sprite-figure` is also the positioning context for stamps and is forced
// square (aspect-ratio:1). That matters: stamp x/y/size are stored in the
// studio's 640x640 pixel space, so the box they are measured against has to be
// square too. Before this, stamps were measured against the non-square sprite
// box, which stretched them horizontally and pushed off-centre features away
// from where they were drawn.
//
// Handles migrated pre-v4 pets (art.stamps empty/undefined) gracefully — they
// just render as a body with no stamp layers, and still breathe and behave.

// Trait flags (see engine/tick.js `hasTrait`) that bias which idle behaviours
// the animation director picks. Exported so ui/render.js knows what to compute
// and pass in, keeping art/ free of any engine/content imports.
export const MOTION_TRAIT_FLAGS = ['nocturnal', 'thief', 'wanderer'];

// Deterministic 0..1 from a string. Pets keep the same "personality constants"
// (breathing speed, phase, resting tilt) across re-renders and page loads,
// instead of being reshuffled every time renderShelf rebuilds the cabinet.
function hash01(str, salt) {
  let h = 2166136261 ^ salt;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

function lerp(a, b, t) { return a + (b - a) * t; }

function box(cls) {
  const el = document.createElement('div');
  el.className = cls;
  return el;
}

// ---------------------------------------------------------------------------
// Standing on the shelf
// ---------------------------------------------------------------------------
// A creature is authored in a square `-50 -50 100 100` viewBox, and the bottom
// of that box is NOT where the creature's feet are: art/creatures.js puts the
// shelf surface at BASELINE (y=42), so a creature dropped into the sprite box
// unaltered floats 8% of its own height above the plank.
//
// footY() answers "which y in art space is this creature's contact point", and
// creatureFootDrop() turns that into the fraction of the box that has to be
// pushed below the plank line to put it there:
//
//   * legged creatures stand on BASELINE, the generator's documented contract.
//     Their feet routinely reach a few units PAST it (a bird leg bottoms out
//     around y=50) — that overhang is deliberately left to slide behind the
//     plank, which paints after the slots, so long legs read as planted rather
//     than as stilts.
//   * a legless creature has no feet; it rests on its own belly, which is what
//     BODIES[body].base records. Aligning those to BASELINE too would leave a
//     lump or a ghost hovering 7 units clear of the wood.
export function footY(creature) {
  const body = BODIES[creature && creature.body];
  const hasLegs = !!(creature && creature.anatomy && creature.anatomy.hasLegs);
  if (hasLegs || !body) return BASELINE;
  return typeof body.base === 'number' ? body.base : BASELINE;
}

/** Fraction (0..1) of the sprite box that sits below the creature's feet. */
export function creatureFootDrop(creature) {
  return ((VIEW_MIN + VIEW_SIZE) - footY(creature)) / VIEW_SIZE;
}

// Vector path: the creature IS the artwork, so there is no <img> and no stamp
// layers. Everything else about the sprite — the nested boxes, the personality
// constants, the classes the director reads — is identical to the raster path,
// which is what lets one animation director drive both.
let spriteSvgSeq = 0;

function appendCreature(figure, creature) {
  const c = normalizeCreature(creature);
  const flatJoints = typeof document !== 'undefined' && document.documentElement.classList.contains('native-app');
  figure.insertAdjacentHTML('beforeend', renderCreatureSVG(c, { className: 'sprite-creature', flatJoints, idScope: 's' + (++spriteSvgSeq) }));
  const svg = figure.lastElementChild;
  if (svg) {
    svg.setAttribute('aria-hidden', 'true');
    svg.style.setProperty('--sl-foot', (creatureFootDrop(c) * 100).toFixed(3) + '%');
  }
  return svg;
}

// One layer order for the live shelf, workshop and printed portraits.
export function dressCreature(figure, base, pet, standalone = false) {
  if (!pet.look) return;
  const overlay = wardrobeSVG(pet.look, pet.art, standalone);
  if (!overlay) return;
  figure.insertAdjacentHTML('beforeend', overlay);
  // One torso owns lean, breathing, turns and foot placement.
  const layer = figure.lastElementChild;
  const torso = base.querySelector('.cr-torso');
  const attire = layer.querySelector('.wd-attire');
  const head = torso.querySelector('.cr-head');
  base.prepend(layer.querySelector('defs'));
  torso.prepend(...Array.from(layer.querySelector('.cr-torso').parentNode.children)
    .filter(node => !node.classList.contains('cr-torso')));
  const fore = torso.querySelector('.folio-fore');
  torso.insertBefore(attire, fore || head);
  if (fore && (pet.look.wear || pet.look.charm)) fore.querySelector('.folio-collar')?.remove();
  // Coats follow the ribcage. Face paint and hats turn with the skull.
  if (head) {
    const hat = attire.querySelector('.wd-hat');
    const marks = [...attire.querySelectorAll('.wd-mark')];
    if (hat) head.querySelectorAll('.cr-crest').forEach(part => part.closest('.cr-mount')?.remove());
    if (hat || marks.length) {
      const trim = attire.cloneNode(false);
      trim.classList.replace('wd-attire', 'wd-headwear');
      trim.append(...marks);
      if (hat) trim.append(hat);
      head.insertBefore(trim, head.querySelector('.cr-eye, .cr-mouth')?.closest('.cr-mount') || null);
    }
  }
  layer.remove();
}

// Static thumbnails use a compact crop. Print needs room above tall hats.
export function portraitSVG(pet, size, compact = false) {
  const crop = compact ? '-58 -65 116 116' : '-72 -72 144 144';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + crop + '" width="' + size + '" height="' + size + '">' +
    renderCreatureSVG(pet.art.creature, { inner: true, still: true }) + '</svg>';
  if (!pet.look) return svg;
  const figure = document.createElement('div');
  figure.innerHTML = svg;
  const base = figure.firstElementChild;
  dressCreature(figure, base, pet, true);
  return base.outerHTML;
}

const CONDITION_SVG = `<svg viewBox="-50 -50 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" overflow="visible">
  <g class="cond-grubby">
    <ellipse cx="-12" cy="18" rx="6.2" ry="3.2" fill="#4A3F2B" opacity=".52"/>
    <ellipse cx="14" cy="24" rx="4.8" ry="2.6" fill="#3D3426" opacity=".46"/>
    <circle cx="-17" cy="-16" r="3.4" fill="#8C8278" stroke="#2B221F" stroke-width=".9"/>
    <circle cx="-19.5" cy="-13.5" r="2.1" fill="#A69C91" opacity=".85"/>
    <circle cx="18" cy="-11" r="2.8" fill="#8A8077" stroke="#2B221F" stroke-width=".85"/>
    <path d="M -14 -24 Q -22 -12 -24 2 M -14 -24 Q -17 -10 -22 -2 M -20 -16 Q -18 -14 -16 -12" fill="none" stroke="#E8E0CE" stroke-width=".75" stroke-linecap="round" opacity=".68"/>
    <g class="cond-fly"><ellipse cx="26" cy="-18" rx="2.1" ry="1.3" fill="#1C141F"/><path d="M 25.5 -19 L 23.6 -22 M 26.5 -19 L 28.4 -22" stroke="#DCE5EA" stroke-width=".9" stroke-linecap="round" opacity=".8"/></g>
  </g>
  <g class="cond-hungry">
    <g class="cond-spoon" transform="translate(-26 24) rotate(-24)">
      <path d="M 0 0 L 0 15" stroke="#2B2028" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M 0 0 L 0 15" stroke="#9AA3A8" stroke-width="1.3" stroke-linecap="round"/>
      <ellipse cx="0" cy="-3" rx="3.4" ry="4.4" fill="#7D868C" stroke="#2B2028" stroke-width="1.1"/>
      <ellipse cx="-1" cy="-4" rx="1.2" ry="1.8" fill="#D5DEE3" opacity=".7"/>
    </g>
    <circle cx="24" cy="36" r="1.9" fill="#D6A954" stroke="#2B2028" stroke-width=".8"/>
  </g>
  <g class="cond-pampered">
    <path d="M -24 -22 L -22.2 -17.5 L -18 -16 L -22.2 -14.5 L -24 -10 L -25.8 -14.5 L -30 -16 L -25.8 -17.5 Z" fill="#FFE6A8" opacity=".88"/>
    <path d="M 25 -26 L 26.2 -23 L 29 -22 L 26.2 -21 L 25 -18 L 23.8 -21 L 21 -22 L 23.8 -23 Z" fill="#FFC8DC" opacity=".86"/>
  </g>
</svg>`;

function appendConditionLayer(figure) {
  const layer = box('sprite-cond');
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = CONDITION_SVG;
  figure.appendChild(layer);
}

export function renderPetSprite(pet) {
  const id = (pet && pet.id) || 'anon';

  const wrap = box('sprite sl2');
  wrap.dataset.pet = id;
  const motion=pet?.art?.fitting?.motion;
  if (['bounce','float','snoop'].includes(motion)) wrap.dataset.signature=motion;

  // Per-pet personality constants. Stable for a given pet, different between
  // pets, so a shelf of six never breathes in lockstep.
  const breath = lerp(3.1, 4.9, hash01(id, 11));      // breathing cycle length
  const phase = lerp(0, 6, hash01(id, 23));           // negative delay = mid-cycle start
  const tilt = lerp(-2.4, 2.4, hash01(id, 37));       // resting lean, "not quite straight"
  wrap.style.setProperty('--sl-breath', breath.toFixed(2) + 's');
  wrap.style.setProperty('--sl-phase', '-' + phase.toFixed(2) + 's');
  wrap.style.setProperty('--sl-tilt0', tilt.toFixed(2) + 'deg');

  const shadow = document.createElement('span');
  shadow.className = 'sprite-shadow';
  shadow.setAttribute('aria-hidden', 'true');
  wrap.appendChild(shadow);

  const act = box('sprite-act');
  const figure = box('sprite-figure');

  // Generated pets render as vector and take no raster/stamp path at all.
  // Everything before and after this branch is shared, so a creature pet gets
  // the same breathing, the same mood postures and the same director hooks.
  const creature = pet && pet.art && pet.art.creature;
  if (creature) {
    wrap.classList.add('sl-vector');
    wrap.dataset.build = creature.body;
    const base = appendCreature(figure, creature);
    dressCreature(figure, base, pet);
    appendConditionLayer(figure);
    act.appendChild(figure);
    wrap.appendChild(act);
    return wrap;
  }

  wrap.classList.add('sl-handdrawn');
  const drawing = box('sprite-drawing');
  figure.appendChild(drawing);
  function dress() {
    if (!pet.look) return;
    figure.querySelector('.wd-overlay')?.remove();
    const overlay = wardrobeSVG(pet.look, pet.art);
    if (overlay) figure.insertAdjacentHTML('beforeend', overlay);
  }
  function fit(bounds) {
    const frame = drawingFrame(bounds);
    if (!frame) return;
    drawing.style.width = (frame.scale * 100) + '%';
    drawing.style.height = (frame.scale * 100) + '%';
    drawing.style.left = (frame.left * 100) + '%';
    drawing.style.top = (frame.top * 100) + '%';
  }
  fit(pet.art.bounds);
  dress();
  const img = document.createElement('img');
  img.className = 'sprite-body';
  // Old saves have no bounds. Measure their local raster once and retain the
  // result on the art object; the next ordinary save persists this migration.
  img.onload = () => {
    if (!pet.art.bounds) try {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const bounds = drawingBounds(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, pet.art.stamps, measureStampInk(pet.art.stamps));
      if (bounds) { pet.art.bounds = bounds; fit(bounds); dress(); }
    } catch { /* A legacy external image can remain at its original framing. */ }
    lightDrawing(img,pet.art);
  };
  if (pet.art.body) img.src = pet.art.body;
  else fit(pet.art.bounds || drawingBounds(null, 0, 0, pet.art.stamps, measureStampInk(pet.art.stamps)));
  img.alt = '';
  img.draggable = false;
  if (pet.art.body) drawing.appendChild(img);

  (pet.art.stamps || []).forEach((stamp, i) => {
    const layer = box('sprite-stamp');
    layer.dataset.kind = stamp.kind;
    // STAMP_SCALE is 5, not 2: every stamp SVG is drawn at 12 units per canvas
    // unit of `size` on a `-30 -30 60 60` viewBox, so the box spans 60/12 = 5x
    // size. With 2 here, stamps rendered at 40% of their intended size and read
    // as specks on the shelf. studio.js uses the same constant so the studio
    // preview stays WYSIWYG with the shelf — change them together or not at all.
    const wPct = (stamp.size * STAMP_SCALE / CANVAS_SIZE) * 100;
    layer.style.left = (stamp.x / CANVAS_SIZE * 100) + '%';
    layer.style.top = (stamp.y / CANVAS_SIZE * 100) + '%';
    layer.style.width = wPct + '%';
    layer.style.height = wPct + '%';
    layer.style.color = stamp.color;
    // Placement only. This element is never animated, so the centring
    // translate can never be clobbered by a keyframe's own `transform`.
    layer.style.transform = `translate(-50%,-50%) rotate(${stamp.rotation || 0}deg)`;

    const art = box('stamp-art' + (STAMP_ANIM_CLASS[stamp.kind] ? ' ' + STAMP_ANIM_CLASS[stamp.kind] : ''));
    // Per-instance phase + speed jitter: two wings on two pets (or the same
    // pet) never beat together, and re-renders don't resync them.
    art.style.setProperty('--sl-sd', '-' + lerp(0, 5, hash01(id + ':' + i, 53)).toFixed(2) + 's');
    art.style.setProperty('--sl-sj', lerp(0.82, 1.28, hash01(id + ':' + i, 71)).toFixed(3));
    art.innerHTML = STAMP_SVG[stamp.kind] || '';
    layer.appendChild(art);
    drawing.appendChild(layer);
  });

  appendConditionLayer(figure);
  act.appendChild(figure);
  wrap.appendChild(act);
  return wrap;
}

// Classes for renderPetSprite's wrapper element. Unlike the previous
// one-class-at-a-time version (a workaround for the non-additive `animation`
// shorthand), this returns several: the nested boxes above mean mood, sleep,
// feud and trait classes each drive a different layer and no longer collide.
//
// The legacy `motion-*` class is still returned first so any older caller keeps
// getting the shape it expects; under `.sprite.sl2` those legacy keyframes are
// switched off in CSS and the posture/idle rules take over.
//
// sprite.js has no knowledge of mood/sleep/feud/trait state itself — the caller
// (ui/render.js) computes those and passes them in, including which side
// (`'left'` | `'right'` | null) the pet should lean and which MOTION_TRAIT_FLAGS
// it carries.
export function moodMotionClasses(pet, { mood, asleep, feudDirection, traits } = {}) {
  const out = [];
  if (asleep) out.push('motion-asleep');
  else if (mood === 'furious') out.push('motion-furious');
  else if (feudDirection === 'left') out.push('motion-lean-left');
  else if (feudDirection === 'right') out.push('motion-lean-right');
  else if (mood === 'annoyed') out.push('motion-jitter');
  else out.push('motion-bob');

  out.push('sl-mood-' + (mood || 'fine'));
  if (asleep) out.push('sl-asleep');
  if (feudDirection === 'left') out.push('sl-feud-left');
  else if (feudDirection === 'right') out.push('sl-feud-right');
  (traits || []).forEach(t => { if (MOTION_TRAIT_FLAGS.includes(t)) out.push('sl-t-' + t); });
  return out;
}
