import { arrivalDraft } from '../content/arrivals.js';
import { safeFitting } from './wardrobe.js';
// The studio: two equal ways to make a pet, sharing one name field and one
// "Move it in" button.
//
//   GROW ONE  — art/creatures.js rolls a designed vector creature; the player
//               re-rolls the whole thing, or nudges one feature at a time, and
//               watches a live animated preview of exactly what will stand on
//               the shelf. Saves `{ creature }`.
//   DRAW ONE  — the original freehand pad: a raster body canvas plus stamps
//               recorded as positional data rather than baked into pixels.
//               Saves `{ body, stamps }`. Mechanics unchanged.
//
// Neither is the "real" one. They are two tabs of the same size in the same
// place, and the only asymmetry is which opens first — Grow, because a brand
// new player should meet a creature that already looks like something.
//
// Everything here takes `state` as an explicit argument or reads the live `state`
// import — never a hidden closure over a duplicated copy of the save data.
import { CANVAS_SIZE, STAMP_SCALE, BASE_STAMPS, UNLOCK_STAMPS, STAMP_SVG, STAMP_LABELS } from './stamps.js';
import {
  generateCreature, selectCreaturePart, listVariants, normalizeCreature, describeCreature, customizeCreature, resolveColors,
  SLOTS, SLOT_KEYS, PALETTES, PALETTE_IDS, BODY_IDS, BODIES
} from './creatures.js';
import { portraitSVG, renderPetSprite } from './sprite.js';
import { itemIcon } from './wardrobe.js';
import { sets, starterLook } from '../engine/wardrobe.js';
import { isTester } from '../access.js';
import { state, save } from '../state.js';
import { drawingBounds, measureStampInk } from './drawing.js';
import { reactTo } from './animator.js';
import { toast } from '../ui/toast.js';
import { remixCreature } from './studio-model.js';
import { TRAITS, TRAIT_BY_ID } from '../content/traits.js';
import { suggestName } from '../content/copy.js';
import { createPersonalityDraft, normalizePersonalityDraft, resolvePersonality, creationCareRates, ORIGIN_LIMIT, CREATION_STATS } from '../engine/creation.js';

// Ported verbatim from ~/Documents/shelf-life.html (lines ~475-480). Studio-only concern:
// which brush colors are available at the shelf's current total bond.
export const BASE_COLORS = ['#1A1220', '#F2E9DC', '#FF8FB8', '#C94F7C', '#7FD8C0', '#3E9E86', '#F2B441', '#E0672F', '#A32C3C', '#8E6BD1', '#4A7FD1', '#6FBF4A', '#8A5A3B', '#9AA5AD'];
export const UNLOCK_COLORS = [
  { at: 10, colors: ['#39D6C0', '#FF5FA2', '#FFE066'], label: 'three loud colors' },
  { at: 30, colors: ['#B8FF5A', '#8C1BE0', '#00E5FF'], label: 'three colors that should not exist' },
  { at: 60, colors: ['#FF3B1F', '#0B0F45', '#E8D7FF'], label: 'the last three colors' }
];

// Pure function per the project's "state is an explicit first argument" rule. Computes
// total bond inline rather than importing engine/unlocks.js's totalBond(state) — that
// module is a parallel, not-yet-built task, and this is one line of harmless duplicated
// arithmetic rather than a backwards/circular dependency.
export function unlockedColors(state) {
  const bond = isTester(state) ? Infinity : state.pets.reduce((n, p) => n + p.bond, 0);
  let out = BASE_COLORS.slice();
  UNLOCK_COLORS.forEach(u => { if (bond >= u.at) out = out.concat(u.colors); });
  return out;
}

// Mirrors unlockedColors' shape for stamp kinds. Not part of the module's export
// contract (only art/studio.js itself needs it to build the stamp picker), so it stays
// local rather than exported.
function unlockedStampKinds() {
  const bond = isTester(state) ? Infinity : state.pets.reduce((n, p) => n + p.bond, 0);
  let out = BASE_STAMPS.slice();
  UNLOCK_STAMPS.forEach(u => { if (bond >= u.at) out = out.concat(u.stamps); });
  return out;
}

// The preview sprite is a real sprite, with a real `data-pet`, so art/animator.js
// picks it up on its next pass and breathes/blinks/steps it exactly as it will on
// the shelf. The id is not a valid pet id (those are `p<seq>_<base36>`), so it can
// never collide with a resident.
const PREVIEW_ID = 'studio-preview';

const BLURB = {
  generate: 'Choose a feature and browse its variations. Keep your favourites, then remix everything else.',
  draw: 'Draw it, stamp it, name it. It takes over from there.',
  identity: 'Give them a name, choose their quirks, and decide where they came from.'
};

export function initStudio({ onSave }) {
  const studioVeil = document.getElementById('studioVeil');
  const pad = document.getElementById('pad');
  const stampLayer = document.getElementById('stampLayer');
  const swatchesWrap = document.getElementById('swatches');
  const sizeWrap = document.getElementById('sizes');
  const eraserChip = document.getElementById('eraserChip');
  const stampPickerWrap = document.getElementById('stamps');
  const undoBtn = document.getElementById('undoBtn');
  const quickErase = document.getElementById('quickErase');
  quickErase.addEventListener('click', () => {
    const pen = sizeWrap.querySelector('[data-size="' + brush.size + '"]');
    (brush.erase && pen ? pen : eraserChip).click();
  });
  new MutationObserver(() => quickErase.setAttribute('aria-pressed', eraserChip.getAttribute('aria-pressed') || 'false'))
    .observe(eraserChip, { attributes:true, attributeFilter:['aria-pressed'] });
  const clearBtn = document.getElementById('clearBtn');
  const petName = document.getElementById('petName');
  const studioClose = document.getElementById('studioClose');
  const cancelPet = document.getElementById('cancelPet');
  const savePet = document.getElementById('savePet');

  const studioBlurb = document.getElementById('studioBlurb');
  const tabGenerate = document.getElementById('tabGenerate');
  const tabDraw = document.getElementById('tabDraw');
  const genPanel = document.getElementById('genPanel');
  const drawPanel = document.getElementById('drawPanel');
  const genMount = document.getElementById('genMount');
  const knock = document.getElementById('genKnock');
  knock?.addEventListener('click', () => document.getElementById('genMotion')?.click());
  genMount.addEventListener('click', () => document.getElementById('genMotion')?.click());
  const genDesc = document.getElementById('genDesc');
  const genSurprise = document.getElementById('genSurprise');
  const genParts = document.getElementById('genParts');
  const genPalette = document.getElementById('genPalette');

  const ctx = pad.getContext('2d');
  pad.width = CANVAS_SIZE;
  pad.height = CANVAS_SIZE;

  const brush = { color: BASE_COLORS[0], size: 16, erase: false, stamp: null };

  // Single linear undo history covering both freehand strokes and stamp placements,
  // oldest-to-newest, matching the original's single-stack single-button UX.
  //   { type: 'stroke', pixels }   – canvas snapshot taken before a stroke
  //   { type: 'stamp' }            – undoing just pops the last placed stamp
  let undoStack = [];

  // Placed stamps: plain data objects, never drawn onto the canvas. `stamps` is the
  // data (this is what becomes art.stamps on save); `stampEls` is the parallel array of
  // live preview DOM nodes in #stampLayer, kept in lockstep so undo can remove the right one.
  let stamps = [];
  let stampEls = [];
  const drawPreview = document.getElementById('drawPreview');
  let fitting = {};
  const inkButton = document.getElementById('drawInk');
  function showInk(){
    if(!inkButton)return;
    inkButton.setAttribute('aria-pressed',String(fitting.ink!=='original'));
  }
  inkButton?.addEventListener('click',()=>{
    fitting=safeFitting({...fitting,ink:fitting.ink==='original'?undefined:'original'});
    showInk();
    previewDrawing();
  });
  const fitPanel=document.createElement('details');
  fitPanel.className='studio-fitting';
  const fitFields={hatX:'Hat across',hatY:'Hat height',coatX:'Coat across',coatY:'Coat height',width:'Coat width'};
  fitPanel.innerHTML='<summary>Movement &amp; tailoring</summary><label>Idle motion<select name="motion"><option value="">Natural</option><option value="bounce">Spring step</option><option value="float">Ghost drift</option><option value="snoop">Curious peek</option></select></label>' +
    Object.entries(fitFields).map(([id,name])=>'<label>'+name+'<input type="range" min="-20" max="20" value="0" name="'+id+'"></label>').join('')+
    '<button class="btn btn-sm" type="button">Reset fit and motion</button>';
  const closeup=document.createElement('div');
  closeup.className='fit-closeup';
  closeup.setAttribute('aria-hidden','true');
  fitPanel.querySelector('summary').after(closeup);
  function fitPortrait(art) {
    if(fitPanel.open) closeup.replaceChildren(renderPetSprite({id:'fitting-room',look:currentLook(),art}));
  }
  fitPanel.ontoggle=()=>{
    if(!fitPanel.open){closeup.replaceChildren();return;}
    if(mode==='draw') previewDrawing();else fitPortrait({creature,fitting});
  };
  function syncFit() {
    showInk();
    for (const el of fitPanel.querySelectorAll('select,input')) el.value=fitting[el.name] ?? (el.name==='motion'?'':0);
  }
  function showFit() {
    if(mode==='draw') previewDrawing(); else renderPreview();
  }
  fitPanel.oninput=e=>{
    const el=e.target;
    fitting=safeFitting({...fitting,[el.name]:el.name==='motion'?el.value:el.valueAsNumber});
    showFit();
  };
  fitPanel.querySelector('button').onclick=()=>{fitting=safeFitting({ink:fitting.ink});syncFit();showFit();};
  function drawingArt() {
    return { fitting, body: padThumb(), stamps: stamps.map(s => ({ ...s })),
      bounds: drawingBounds(ctx.getImageData(0, 0, pad.width, pad.height).data, pad.width, pad.height, stamps, measureStampInk(stamps)) };
  }
  function previewDrawing() {
    if (isEmpty() && !stamps.length) {
      closeup.replaceChildren();
      drawPreview.innerHTML = '<span>Your drawing comes to life here.</span>';
      return;
    }
    const art=drawingArt();
    fitPortrait(art);
    const sprite = renderPetSprite({ id: 'drawing-preview', look: currentLook(), art });
    sprite.classList.add('sl-mood-content');
    drawPreview.replaceChildren(sprite);
  }
  document.getElementById('drawWiggle').addEventListener('click', () => reactTo('drawing-preview', 'fuss'));
  function auditionVoice(isDraw) {
    const draftPet = {
      id: editingId || (isDraw ? 'drawing-preview' : PREVIEW_ID),
      name: petName.value.trim() || 'Draft',
      traits: Array.isArray(personalityDraft?.traits) ? personalityDraft.traits.filter(Boolean) : [],
      art: isDraw ? drawingArt() : { body: '', stamps: [], creature }
    };
    window.dispatchEvent(new CustomEvent('shelflife:voice', {
      detail: { pet: draftPet, kind: 'tap', opts: { cooldownMs: 80, priority: 'high' } }
    }));
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      const host = isDraw ? drawPreview : genMount;
      const act = host?.querySelector('.sprite-act');
      if (act) {
        act.style.animation = 'none';
        void act.offsetWidth;
        act.style.animation = 'sl2-perk 560ms cubic-bezier(.2,1.4,.4,1) 1';
        setTimeout(() => { if (act.style.animation.startsWith('sl2-perk')) act.style.animation = ''; }, 600);
      }
    }
  }
  document.getElementById('genVoice')?.addEventListener('click', () => auditionVoice(false));
  document.getElementById('drawVoice')?.addEventListener('click', () => auditionVoice(true));


  let drawing = false;
  let lastPt = null;

  // ---- generate mode ------------------------------------------------------
  // `mode` is the single source of truth for which tab is live; it decides only
  // two things — which panel is visible, and which art shape Save hands back.

  let mode = 'generate';
  let editingId=null, openGeneration=0;
  let personalityDraft = null;
  let outfitId = '';
  function currentLook() {
    if (editingId) return state.pets.find(p => p.id === editingId)?.look;
    return starterLook(state,outfitId);
  }
  const outfits = document.createElement('section');
  outfits.id = 'studioOutfits';
  outfits.setAttribute('aria-label','First outfit');
  function buildOutfits() {
    outfits.hidden = !!editingId;
    outfits.replaceChildren();
    if (editingId) return;
    const available = sets.filter(item => starterLook(state,item.hat));
    const plain = '<svg viewBox="0 0 36 28" aria-hidden="true"><g stroke="#fee1ae" stroke-width="2" fill="none" stroke-linecap="round"><path d="M15 7a3 3 0 1 1 4 3v3l13 7H4l15-7"/><path d="M8 4l20 20" stroke="#d08487"/></g></svg>';
    outfits.innerHTML = '<div class="studio-outfit-label">First outfit <small>Optional</small></div>'+
      '<div role="group" aria-label="Choose an outfit">'+
      [{hat:'',name:'No outfit'}, ...available].map(({hat,name}) =>
        '<button type="button" data-starter="'+hat+'" aria-pressed="'+(hat===outfitId)+'">'+
        (hat ? itemIcon('hat',hat) : plain)+'<span>'+name+'</span></button>'
      ).join('')+'</div>';
  }
  outfits.addEventListener('click',event => {
    const choice = event.target.closest('[data-starter]');
    if (!choice || editingId) return;
    const id = choice.dataset.starter;
    if (id && !starterLook(state,id)) {
      outfitId = '';
      buildOutfits();
      if (mode==='generate') renderPreview(); else previewDrawing();
      return;
    }
    outfitId = id;
    for (const button of outfits.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button===choice));
    if (mode==='generate') {
      renderPreview();
      if (event.detail) revealStage();
    } else previewDrawing();
  });
  const personalityEditor = document.createElement('section');
  personalityEditor.className = 'personality-editor';
  personalityEditor.setAttribute('aria-labelledby', 'personalityTitle');
  personalityEditor.innerHTML = `
    <div class="personality-heading"><h3 id="personalityTitle">Someone in there</h3><button type="button" class="btn btn-ghost btn-sm" id="shufflePersonality">Shuffle personality</button></div>
    <p class="hint" id="personalityHelp">Choose two quirks, or add a third. These shape care, friendships and shelf habits. Changing the appearance keeps them.</p>
    <div class="personality-quirks"></div>
    <div class="personality-preview" role="status" aria-live="polite" aria-atomic="true">
      <h4>Particulars · final stats</h4><dl class="personality-stats"></dl>
      <p class="hint personality-stat-help">Cute improves fussing. Menace wins arguments over furniture. Damp attracts grime. Mystique attracts case files.</p>
      <h4>Care at a glance</h4><p class="personality-rates"></p>
    </div>
    <p class="hint">Care shows points lost per daytime hour, including Damp. Furniture and neighbours can help; needs fall more slowly at night.</p>
    <label class="tool-label" for="petOrigin">Where did they come from? <span>(optional)</span></label>
    <textarea id="petOrigin" rows="2" maxlength="${ORIGIN_LIMIT}" aria-describedby="petOriginHint petOriginCount" placeholder="Found behind the radiator. Claims to own the building."></textarea>
    <div class="personality-origin-help"><p class="hint" id="petOriginHint">Your short backstory becomes their introduction. Leave blank for a ready-made one.</p><span id="petOriginCount">0 / ${ORIGIN_LIMIT}</span></div>
    <details class="personality-introduction"><summary>Read their introduction</summary><p></p></details>`;
  // Two small decisions instead of one long form: make the body, then meet
  // the resident. Moving between steps never recreates the art or personality.
  const nameBlock = petName.closest('.tool-block');
  const identityPanel = document.createElement('section');
  identityPanel.id = 'studioIdentity'; identityPanel.hidden = true;
  identityPanel.setAttribute('aria-label', 'Name and personality');
  const identityPortrait = document.createElement('div');
  identityPortrait.className = 'studio-identity-portrait'; identityPortrait.setAttribute('aria-hidden', 'true');
  nameBlock.before(identityPanel);
  identityPanel.append(identityPortrait, nameBlock, personalityEditor);
  const appearancePanel = document.createElement('section');
  appearancePanel.id = 'studioAppearance';
  appearancePanel.setAttribute('aria-label', 'Appearance');
  const artTabs = tabGenerate.closest('.studio-tabs');
  artTabs.before(appearancePanel); appearancePanel.append(artTabs, genPanel, drawPanel);
  const steps = document.createElement('nav');
  steps.className = 'studio-steps'; steps.setAttribute('aria-label', 'Create your resident');
  steps.innerHTML = '<button class="studio-step" type="button" id="studioLooks" aria-controls="studioAppearance" aria-current="step"><span>1</span> Appearance</button><button class="studio-step" type="button" id="studioIdentityStep" aria-controls="studioIdentity"><span>2</span> Name &amp; personality</button>';
  appearancePanel.before(steps);
  // Two-column desktop split inside #genPanel: sticky live stage left, controls right.
  const genStageCol = document.createElement('div');
  genStageCol.className = 'gen-stage-col';
  const genControlsCol = document.createElement('div');
  genControlsCol.className = 'gen-controls-col';
  const genStageEl = genPanel.querySelector('.gen-stage');
  const genToolBlocks = [...genPanel.querySelectorAll(':scope > .tool-block')];
  if (genStageEl && genToolBlocks.length) {
    genStageCol.append(genStageEl, genDesc, genToolBlocks[0]);
    genToolBlocks.slice(1).forEach(tb => genControlsCol.append(tb));
    genPanel.prepend(genStageCol, genControlsCol);
  }

  // The title wraps on small screens. Pin the preview just below its
  // measured height. For short landscape windows, scroll only the sheet.
  const header = studioVeil.querySelector('.sheet-head');
  if (typeof ResizeObserver !== 'undefined') {
    const headerSize = new ResizeObserver(() => {
      if (header.offsetHeight) studioVeil.style.setProperty('--studio-head', header.offsetHeight + 'px');
    });
    headerSize.observe(header);
  }
  function revealStage() {
    if (!genStageEl || genPanel.hidden) return;
    const top = header.getBoundingClientRect().bottom;
    const rect = genStageEl.getBoundingClientRect();
    const bottom = studioVeil.querySelector('.studio-actions').getBoundingClientRect().top;
    if (rect.top < top - 1 || rect.bottom > bottom + 1) {
      studioVeil.querySelector('.sheet').scrollTop += rect.top - top - 4;
    }
  }
  document.getElementById('genMotion').addEventListener('click', revealStage, true);

  function syncBlurb() {
    studioBlurb.textContent = (!editingId && creationStep === 'identity') ? BLURB.identity : BLURB[mode];
  }

  const quickResident=document.createElement('section');quickResident.className='quick-resident';
  quickResident.innerHTML='<div><b>Ready to cause trouble</b><small class="quick-identity"></small><small>Keep this character now. You can change its appearance and name later.</small></div><button type="button" class="btn quick-adopt-btn" id="quickAdopt">Meet this resident</button>';
  steps.after(quickResident);
  const quickAdopt=quickResident.querySelector('button');
  let suggested = '', nameSeed = 0, suggestionIndex = 0;
  const rerollName = document.createElement('button');
  rerollName.type = 'button';
  rerollName.className = 'btn btn-sm';
  rerollName.id = 'anotherName';
  rerollName.textContent = 'Another name';
  petName.after(rerollName);
  rerollName.addEventListener('click', () => {
    const previous = (petName.value.trim() || suggested).toLowerCase();
    do {
      suggested = suggestName(nameSeed, state.pets, ++suggestionIndex);
    } while (suggested.toLowerCase() === previous && suggestionIndex < 256);
    petName.value = suggested;
    petName.placeholder = suggested;
    syncQuickResident();
  });
  function syncQuickResident(){
    quickResident.hidden=!!editingId||creationStep==='identity'||mode==='draw';
    if(editingId||!personalityDraft)return;
    const name=petName.value.trim()||suggested;
    quickResident.querySelector('.quick-identity').textContent=name+' · '+personalityDraft.traits.map(id=>TRAIT_BY_ID[id]?.name).filter(Boolean).join(' / ');
    quickAdopt.textContent='Meet '+name;
  }
  quickAdopt.addEventListener('click',()=>{
    if(savePet.disabled)return;
    if(mode==='draw'&&isEmpty()&&!stamps.length){toast('Draw a body or place a stamp first.');return;}
    if(!petName.value.trim())petName.value=suggested;
    setCreationStep('identity');savePet.click();
  });
  petName.addEventListener('input',syncQuickResident);
  const backToLooks = document.createElement('button');
  backToLooks.type = 'button'; backToLooks.id = 'studioBack'; backToLooks.className = 'btn'; backToLooks.textContent = 'Back'; backToLooks.hidden = true;
  savePet.before(backToLooks);
  let creationStep = 'appearance';
  function showDrawingWorkspace() {
    if (mode !== 'draw' || innerWidth <= 720 || innerHeight > 600) return;
    requestAnimationFrame(() => { if (studioVeil.classList.contains('open') && !appearancePanel.hidden) drawPanel.scrollIntoView({ block: 'start', behavior: 'instant' }); });
  }
  function setCreationStep(next, focus = false) {
    creationStep = editingId ? 'appearance' : next;
    syncQuickResident();
    const identity = creationStep === 'identity';
    appearancePanel.hidden = identity; identityPanel.hidden = !identity;
    steps.hidden = !!editingId; backToLooks.hidden = !identity;
    const looksButton = steps.querySelector('#studioLooks'), identityButton = steps.querySelector('#studioIdentityStep');
    looksButton.toggleAttribute('aria-current', !identity); identityButton.toggleAttribute('aria-current', identity);
    (identity ? identityButton : looksButton).setAttribute('aria-current', 'step');
    savePet.textContent = editingId ? 'Save appearance' : identity ? 'Move it in' : 'Next: personality';
    syncBlurb();
    if (identity) identityPortrait.replaceChildren(renderPetSprite({ id: 'identity-preview', look: currentLook(), art: mode === 'generate' ? { creature, fitting } : drawingArt() }));
    else identityPortrait.replaceChildren();
    const sheet = studioVeil.querySelector('.sheet');
    sheet.scrollTop = 0; studioVeil.scrollTop = 0;
    if (focus) (identity ? identityButton : looksButton).focus({ preventScroll: true });
    if (!identity) showDrawingWorkspace();
  }
  steps.querySelector('#studioLooks').addEventListener('click', () => setCreationStep('appearance', true));
  steps.querySelector('#studioIdentityStep').addEventListener('click', () => {
    if (mode === 'draw' && isEmpty() && !stamps.length) {
      toast('Draw a body or place a stamp first. It needs something to inhabit.');
      return;
    }
    setCreationStep('identity', true);
  });
  backToLooks.addEventListener('click', () => setCreationStep('appearance', true));

  const originInput = personalityEditor.querySelector('#petOrigin');
  const quirkSelects = [];
  const needNames = { food: 'Food', fuss: 'Attention', clean: 'Cleanliness' };
  const sortedTraits = TRAITS.slice().sort((a, b) => a.name.localeCompare(b.name));
  for (let index = 0; index < 3; index++) {
    const field = document.createElement('div');
    field.className = 'personality-quirk';
    field.innerHTML = `<label class="tool-label" for="petQuirk${index}">${['First quirk', 'Second quirk', 'Third quirk (optional)'][index]}</label><select id="petQuirk${index}" aria-describedby="petQuirkInfo${index} personalityHelp"></select><p id="petQuirkInfo${index}" class="personality-quirk-info"></p>`;
    const select = field.querySelector('select');
    if (index === 2) select.add(new Option('Just two, thanks', ''));
    for (const trait of sortedTraits) select.add(new Option(trait.name, trait.id));
    select.addEventListener('change', () => {
      personalityDraft = normalizePersonalityDraft({ ...personalityDraft, traits: quirkSelects.map(input => input.value) });
      syncPersonality();
    });
    quirkSelects.push(select);
    personalityEditor.querySelector('.personality-quirks').append(field);
  }
  function syncPersonality() {
    const resolved = resolvePersonality(personalityDraft);
    syncQuickResident();
    quirkSelects.forEach((select, index) => {
      const id = personalityDraft.traits[index] || '';
      select.value = id;
      for (const option of select.options) option.disabled = !!option.value && option.value !== id && personalityDraft.traits.includes(option.value);
      const trait = TRAIT_BY_ID[id];
      const info = personalityEditor.querySelector('#petQuirkInfo' + index);
      if (!trait) { info.textContent = 'Two quirks make a complete personality.'; return; }
      const effects = Object.entries(trait.care || {}).map(([need, multiplier]) =>
        `${needNames[need]} falls ${Math.round(Math.abs(multiplier - 1) * 100)}% ${multiplier < 1 ? 'slower' : 'faster'}`);
      if (trait.nocturnal) effects.push('Sleeps 7am to 8pm: care has half effect and games are practice');
      info.textContent = trait.blurb + ' ' + (effects.length ? effects.join(' · ') + '.' : 'No direct change to need loss.');
    });
    const stats = personalityEditor.querySelector('.personality-stats');
    stats.replaceChildren(...CREATION_STATS.map(key => {
      const item = document.createElement('div');
      const label = document.createElement('dt'); label.textContent = key[0].toUpperCase() + key.slice(1);
      const value = document.createElement('dd'); value.textContent = resolved.stats[key] + ' / 10';
      item.append(label, value); return item;
    }));
    const rates = creationCareRates(personalityDraft);
    personalityEditor.querySelector('.personality-rates').textContent = Object.entries(rates)
      .map(([need, rate]) => `${needNames[need]} −${rate.toFixed(1)} / hour`).join(' · ');
    syncOrigin();
  }
  function syncOrigin() {
    personalityEditor.querySelector('#petOriginCount').textContent = originInput.value.length + ' / ' + ORIGIN_LIMIT;
    personalityEditor.querySelector('.personality-introduction p').textContent = resolvePersonality(personalityDraft).bio;
  }
  originInput.addEventListener('input', () => {
    personalityDraft = { ...personalityDraft, origin: originInput.value };
    syncOrigin();
  });
  personalityEditor.querySelector('#shufflePersonality').addEventListener('click', () => {
    personalityDraft = { ...createPersonalityDraft(), origin: originInput.value };
    syncPersonality();
  });
  let creature = null;
  let selectedPart = 'body';
  const undo = [];
  const redo = [];
  const lockedParts = new Set();
  let previewFrame = 0;
  const remixTools = document.createElement('div');
  remixTools.className = 'studio-remix-tools tool-block';
  remixTools.innerHTML = '<button type="button" class="chip" id="genLockPart" aria-pressed="false">Keep this body</button><button type="button" class="chip" id="genLockPalette" aria-pressed="false">Keep colours</button><button type="button" class="btn btn-ghost btn-sm" id="genUnlockAll">Release all</button><p class="hint" id="genLockSummary" role="status"></p>';
  genParts.parentElement.appendChild(remixTools);
  const lockPart = remixTools.querySelector('#genLockPart'), lockPalette = remixTools.querySelector('#genLockPalette');
  const redoButton = document.createElement('button');
  redoButton.id = 'genRedo'; redoButton.type = 'button'; redoButton.className = 'btn btn-sm btn-ghost'; redoButton.textContent = 'Redo';
  genSurprise.parentElement.append(document.getElementById('genUndo'), redoButton);
  function syncLocks() {
    const label = PART_CHIPS.find(part => part.key === selectedPart).label.toLowerCase();
    lockPart.textContent = (lockedParts.has(selectedPart) ? 'Keeping ' : 'Keep ') + label;
    lockPart.setAttribute('aria-pressed', String(lockedParts.has(selectedPart)));
    lockPalette.setAttribute('aria-pressed', String(lockedParts.has('palette')));
    genParts.querySelectorAll('[data-part-key]').forEach(button => {
      const part = PART_CHIPS.find(p => p.key === button.dataset.partKey);
      button.textContent = part.label + (lockedParts.has(part.key) ? ' ✓' : '');
      button.title = lockedParts.has(part.key) ? 'Kept when remixing; you can still edit it.' : 'Choose ' + part.label.toLowerCase();
    });
    document.getElementById('genUnlockAll').disabled = !lockedParts.size;
    document.getElementById('genLockSummary').textContent = lockedParts.size
      ? lockedParts.size + ' choices kept. Remix changes the rest. Your face adjustments stay.'
      : 'Keep a feature before remixing to preserve it. Undo and redo let you compare designs.';
    genSurprise.textContent = lockedParts.size ? 'Remix the rest' : 'Surprise me';
  }
  lockPart.addEventListener('click', () => { if (lockedParts.has(selectedPart)) lockedParts.delete(selectedPart); else lockedParts.add(selectedPart); syncLocks(); });
  lockPalette.addEventListener('click', () => { if (lockedParts.has('palette')) lockedParts.delete('palette'); else lockedParts.add('palette'); syncLocks(); });
  document.getElementById('genUnlockAll').addEventListener('click', () => { lockedParts.clear(); syncLocks(); });

  // Slot chips, in the order the SLOTS registry declares them, plus body. Body is
  // deliberately first: it is the one change that alters the silhouette, and the
  // labels come from the library so a new part slot appears here for free.
  const PART_CHIPS = [{ key: 'body', label: 'Body' }]
    .concat(SLOT_KEYS.map(k => ({ key: k, label: SLOTS[k].label })));

  function renderPreview() {
    genMount.innerHTML = '';
    // A real sprite element, not a bare <svg>: the preview then inherits every
    // shelf behaviour (breathing, blinking, limb idles, gait) from the same
    // director, so what you approve here is what moves in.
    const sprite = renderPetSprite({ id: PREVIEW_ID, look: currentLook(), art: { body: '', stamps: [], creature, fitting } });
    sprite.classList.add('sl-mood-content');
    genMount.appendChild(sprite);
    if (knock) knock.hidden = creature.body !== 'urn';
    fitPortrait({creature,fitting});
    genDesc.textContent = describeCreature(creature);
    previewChoices();

  }

  function setCreature(next, remember = true) {
    if (remember && creature) { undo.push(creature); if (undo.length > 30) undo.shift(); redo.length = 0; }
    creature = normalizeCreature(next);
    cancelAnimationFrame(previewFrame);
    previewFrame = requestAnimationFrame(renderPreview);
    syncPalette();
    syncPartPicker();
    syncDetails();
  }

  function syncPalette() {
    genPalette.querySelectorAll('.sw').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.palette === creature.palette));
    });
  }

  // Compare neighbouring variants on this resident. Use still images so
  // there is only one live skeleton in the editor, even on small screens.
  const choices = document.getElementById('genChoices');
  const choiceButtons = Array.from({length: 5}, () => {
    const button = document.createElement('button');
    button.type = 'button';
    const image = new Image();
    image.alt = '';
    button.append(image);
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      setCreature(selectCreaturePart(creature, selectedPart, button.dataset.variant));
    });
    choices.append(button);
    return button;
  });
  function previewChoices() {
    if (!creature || mode !== 'generate') return;
    const options = [...variantSelect.options];
    if (!options.length) return;
    const index = variantSelect.selectedIndex, count = Math.min(options.length, choiceButtons.length);
    const start = Math.max(0, Math.min(index - 2, options.length - count));
    const look = currentLook();
    choiceButtons.forEach((button, i) => {
      button.hidden = i >= count;
      if (button.hidden) return;
      const option = options[start + i];
      const selected = index === start + i;
      button.title = option.textContent;
      button.setAttribute('aria-label', option.textContent);
      button.setAttribute('aria-pressed', String(selected));
      button.dataset.variant = option.value;
      const sample = selected ? creature : selectCreaturePart(creature, selectedPart, option.value);
      const svg = portraitSVG({art:{creature:sample, fitting}, look}, 156, true);
      button.firstElementChild.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  function syncPartPicker() {
    const select = document.getElementById('genVariant');
    if (!select || !creature) return;
    const pickerKey = selectedPart + ':' + (selectedPart === 'body' ? creature.body : creature.parts[selectedPart]);
    if (select.dataset.pickerKey === pickerKey) return;
    select.dataset.pickerKey = pickerKey;
    const options = selectedPart === 'body' ? BODY_IDS.map(id => ({ id, name: BODIES[id].name })) : listVariants(selectedPart);
    const current = selectedPart === 'body' ? creature.body : creature.parts[selectedPart];
    select.replaceChildren(...options.map(({ id, name }) => {
      const option = document.createElement('option'); option.value = id; option.textContent = name; return option;
    }));
    select.value = current;
    const label = PART_CHIPS.find(p => p.key === selectedPart).label;
    document.getElementById('genVariantLabel').textContent = label;
    document.getElementById('genVariantCount').textContent = (select.selectedIndex + 1) + ' of ' + options.length;
    genParts.querySelectorAll('[data-part-key]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.partKey === selectedPart)));
  }

  function buildPartChips() {
    genParts.replaceChildren();
    PART_CHIPS.forEach(({ key, label }) => {
      const b = document.createElement('button');
      b.className = 'chip'; b.type = 'button'; b.textContent = label; b.dataset.partKey = key;
      b.addEventListener('click', () => { selectedPart = key; syncPartPicker(); syncLocks(); previewChoices(); });
      genParts.appendChild(b);
    });
  }
  const variantSelect = document.getElementById('genVariant');
  variantSelect.addEventListener('change', () => setCreature(selectCreaturePart(creature, selectedPart, variantSelect.value)));
  for (const [id, direction] of [['genPrevious', -1], ['genNext', 1]]) {
    document.getElementById(id).addEventListener('click', () => {
      const options = [...variantSelect.options];
      const next = (variantSelect.selectedIndex + direction + options.length) % options.length;
      setCreature(selectCreaturePart(creature, selectedPart, options[next].value));
    });
  }

  function buildPalette() {
    genPalette.innerHTML = '';
    PALETTE_IDS.forEach(id => {
      const p = PALETTES[id];
      const b = document.createElement('button');
      b.className = 'sw';
      b.type = 'button';
      b.dataset.palette = id;
      // Body over accent: the two colours that actually change the read of a
      // creature, so the swatch is a preview rather than a label.
      b.style.background = `linear-gradient(135deg, ${p.body} 0 58%, ${p.accent} 58% 100%)`;
      b.setAttribute('aria-label', p.name);
      b.title = p.name;
      b.addEventListener('click', () => {
        // Palette is pure colour: keep every rolled part, seed and tune exactly
        // as they are rather than regenerating and drifting the creature.
        setCreature(Object.assign({}, creature, { palette: id, colors: undefined }));
      });
      genPalette.appendChild(b);
    });
  }

  function syncDetails() {
    document.querySelectorAll('[data-tune]').forEach(input => {
      const key = input.dataset.tune;
      input.value = creature.tune[key];
      document.getElementById(key + 'Value').textContent = key === 'lean' ? creature.tune[key] + '°' : Math.round(creature.tune[key] * 100) + '%';
    });
    const colours = resolveColors(creature);
    document.querySelectorAll('[data-colour]').forEach(input => { input.value = colours[input.dataset.colour]; });
    document.getElementById('genUndo').disabled = !undo.length;
    redoButton.disabled = !redo.length;
  }
  document.querySelectorAll('[data-tune],[data-colour]').forEach(input => {
    let editing = false;
    input.addEventListener('input', () => {
      const options = input.dataset.tune ? { tune: { [input.dataset.tune]: Number(input.value) } } : { colors: { [input.dataset.colour]: input.value } };
      setCreature(customizeCreature(creature, options), !editing); editing = true;
    });
    input.addEventListener('change', () => { editing = false; });
    input.addEventListener('blur', () => { editing = false; });
  });
  function undoCreature() { if (undo.length) { redo.push(creature); setCreature(undo.pop(), false); } }
  function redoCreature() { if (redo.length) { undo.push(creature); setCreature(redo.pop(), false); } }
  document.getElementById('genUndo').addEventListener('click', undoCreature);
  redoButton.addEventListener('click', redoCreature);
  studioVeil.addEventListener('keydown', event => {
    if (creationStep !== 'appearance' || mode !== 'generate' || !isOpen() || (!event.ctrlKey && !event.metaKey) || event.altKey) return;
    if (event.target.closest('input,textarea,select,[contenteditable=true]')) return;
    if (event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) redoCreature(); else undoCreature(); }
    else if (event.key.toLowerCase() === 'y') { event.preventDefault(); redoCreature(); }
  });
  document.getElementById('genResetDetails').addEventListener('click', () => setCreature({ ...creature, colors: undefined, tune: {} }));

  // Presets change the artwork only. Preserve name, life history and clothes.
  const plush = document.createElement('div');
  plush.className = 'plush-patterns';
  plush.setAttribute('role','group');
  plush.setAttribute('aria-label','Stuffed animals');
  for (const [id,label] of [['mortimer','Wake bear'],['thimble','Mourning hare']]) {
    const preset = document.createElement('button');
    preset.type = 'button';
    preset.className = 'btn btn-sm';
    preset.textContent = label;
    preset.dataset.pattern = id;
    preset.addEventListener('click', () => {
      selectedPart = 'body';
      setCreature(arrivalDraft(id).creature);
      syncLocks();
    });
    plush.append(preset);
  }
  genParts.before(plush);
  genSurprise.addEventListener('click', () => setCreature(lockedParts.size ? remixCreature(creature, lockedParts) : generateCreature()));

  // ---- tabs ---------------------------------------------------------------

  function setMode(next) {
    mode = next === 'draw' ? 'draw' : 'generate';
    const gen = mode === 'generate';
    tabGenerate.setAttribute('aria-selected', String(gen));
    tabDraw.setAttribute('aria-selected', String(!gen));
    tabGenerate.tabIndex = gen ? 0 : -1;
    tabDraw.tabIndex = gen ? -1 : 0;
    genPanel.hidden = !gen;
    drawPanel.hidden = gen;
    syncQuickResident();
    syncBlurb();
    if (gen) {
      genControlsCol.prepend(outfits,fitPanel);
      if (creature && isOpen()) renderPreview();
    } else {
      drawPanel.append(outfits,fitPanel);
      previewDrawing();
    }
  }

  tabGenerate.addEventListener('click', () => setMode('generate'));
  tabDraw.addEventListener('click', () => {
    setMode('draw');
    showDrawingWorkspace();
  });
  [tabGenerate, tabDraw].forEach(tab => {
    tab.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const next = mode === 'generate' ? 'draw' : 'generate';
      setMode(next);
      (next === 'generate' ? tabGenerate : tabDraw).focus();
    });
  });

  function padPos(e) {
    const r = pad.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (pad.width / r.width), y: (e.clientY - r.top) * (pad.height / r.height) };
  }

  let mirrorOn = false, eyedropperOn = false, dragStampIdx = -1;
  const mirrorChip = document.getElementById('mirrorChip');
  const eyedropperChip = document.getElementById('eyedropperChip');
  const autoInkBtn = document.getElementById('autoInkBtn');

  function strokeTo(a, b) {
    ctx.globalCompositeOperation = brush.erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = brush.color;
    ctx.lineWidth = brush.size * 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    if (mirrorOn) {
      ctx.beginPath();
      ctx.moveTo(pad.width - a.x, a.y);
      ctx.lineTo(pad.width - b.x, b.y);
      ctx.stroke();
    }
  }

  function applyAutoInk() {
    if (isEmpty()) { toast('Draw something first before inking.'); return; }
    pushStrokeUndo();
    const w = pad.width, h = pad.height;
    const src = document.createElement('canvas');
    src.width = w; src.height = h;
    src.getContext('2d').drawImage(pad, 0, 0);
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    const offsets = [[-3,0],[3,0],[0,-3],[0,3],[-2,-2],[2,-2],[-2,2],[2,2]];
    for (const [dx, dy] of offsets) octx.drawImage(src, dx, dy);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = '#201529';
    octx.fillRect(0, 0, w, h);
    octx.globalCompositeOperation = 'source-over';
    octx.drawImage(src, 0, 0);
    // Soft underside wax bounce shadow inside the silhouette.
    const shade = document.createElement('canvas');
    shade.width = w; shade.height = h;
    const sctx = shade.getContext('2d');
    sctx.drawImage(src, 0, 0);
    sctx.globalCompositeOperation = 'source-in';
    const grad = sctx.createLinearGradient(0, h * 0.45, 0, h);
    grad.addColorStop(0, 'rgba(32,21,41,0)');
    grad.addColorStop(1, 'rgba(32,21,41,0.28)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, w, h);
    octx.drawImage(shade, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(out, 0, 0);
    previewDrawing();
    toast('Auto-ink & wax shading applied.');
  }

  function pushStrokeUndo() {
    undoStack.push({ type: 'stroke', pixels: ctx.getImageData(0, 0, pad.width, pad.height) });
    if (undoStack.length > 12) undoStack.shift();
  }

  // Same left/top/width/height/transform math art/sprite.js uses to place a stamp on the
  // shelf, so a stamp previewed here lands in the same relative spot once rendered small.
  function renderStampEl(s, idx = -1) {
    const el = document.createElement('div');
    el.className = 'sprite-stamp stamp-draggable';
    if (idx >= 0) el.dataset.stampIdx = String(idx);
    el.style.left = (s.x / CANVAS_SIZE * 100) + '%';
    el.style.top = (s.y / CANVAS_SIZE * 100) + '%';
    const wh = (s.size * STAMP_SCALE / CANVAS_SIZE * 100) + '%';
    el.style.width = wh;
    el.style.height = wh;
    el.style.transform = 'translate(-50%,-50%) rotate(' + (s.rotation || 0) + 'deg)';
    el.style.color = s.color;
    el.innerHTML = STAMP_SVG[s.kind] || '';
    return el;
  }

  let selectedStampIdx = -1;
  const stampEditBar = document.createElement('div');
  stampEditBar.id = 'stampEditBar';
  stampEditBar.className = 'stamp-edit-bar';
  stampEditBar.hidden = true;
  stampEditBar.setAttribute('role', 'toolbar');
  stampEditBar.setAttribute('aria-label', 'Selected stamp controls');
  stampEditBar.innerHTML =
    '<button type="button" class="btn btn-ghost btn-sm" data-stamp-act="smaller" aria-label="Shrink selected stamp">− Size</button>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-stamp-act="larger" aria-label="Enlarge selected stamp">+ Size</button>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-stamp-act="rotate" aria-label="Rotate selected stamp">↻ Rotate</button>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-stamp-act="delete" aria-label="Remove selected stamp">× Remove</button>' +
    '<button type="button" class="btn btn-sm" data-stamp-act="done" aria-label="Deselect stamp">Done</button>';
  pad.closest('.pad-wrap')?.after(stampEditBar);

  function syncStampSelection() {
    if (selectedStampIdx < 0 || selectedStampIdx >= stamps.length) selectedStampIdx = -1;
    stampEls.forEach((el, idx) => el.classList.toggle('is-selected', idx === selectedStampIdx));
    stampEditBar.hidden = selectedStampIdx < 0;
  }
  function pushStampsReplaceUndo() {
    undoStack.push({ type: 'stamps-replace', prev: stamps.map(s => ({ ...s })) });
    if (undoStack.length > 12) undoStack.shift();
  }
  function rebuildStampEls() {
    stampEls = stamps.map((s, idx) => renderStampEl(s, idx));
    stampLayer.replaceChildren(...stampEls);
    syncStampSelection();
  }
  stampEditBar.addEventListener('click', e => {
    const btn = e.target.closest?.('[data-stamp-act]');
    if (!btn || selectedStampIdx < 0 || !stamps[selectedStampIdx]) return;
    const act = btn.dataset.stampAct;
    if (act === 'done') { selectedStampIdx = -1; syncStampSelection(); return; }
    pushStampsReplaceUndo();
    const s = stamps[selectedStampIdx];
    const el = stampEls[selectedStampIdx];
    if (act === 'smaller' || act === 'larger') {
      s.size = Math.max(10, Math.min(110, s.size + (act === 'larger' ? 6 : -6)));
      if (el) {
        const wh = (s.size * STAMP_SCALE / CANVAS_SIZE * 100) + '%';
        el.style.width = wh;
        el.style.height = wh;
      }
    } else if (act === 'rotate') {
      s.rotation = ((s.rotation || 0) + 22.5) % 360;
      if (el) el.style.transform = 'translate(-50%,-50%) rotate(' + s.rotation + 'deg)';
    } else if (act === 'delete') {
      stamps.splice(selectedStampIdx, 1);
      selectedStampIdx = -1;
      rebuildStampEls();
    }
    previewDrawing();
  });

  function placeStamp(p) {
    const s = { kind: brush.stamp, x: p.x, y: p.y, size: brush.size * 1.7, rotation: 0, color: brush.color };
    stamps.push(s);
    undoStack.push({ type: 'stamp' });
    if (undoStack.length > 12) undoStack.shift();
    const el = renderStampEl(s, stamps.length - 1);
    stampEls.push(el);
    stampLayer.appendChild(el);
    selectedStampIdx = stamps.length - 1;
    syncStampSelection();
    previewDrawing();
  }

  mirrorChip?.addEventListener('click', () => {
    mirrorOn = !mirrorOn;
    mirrorChip.setAttribute('aria-pressed', String(mirrorOn));
    toast(mirrorOn ? 'Mirror symmetry on.' : 'Mirror symmetry off.');
  });
  eyedropperChip?.addEventListener('click', () => {
    eyedropperOn = !eyedropperOn;
    if (eyedropperOn) brush.stamp = null;
    eyedropperChip.setAttribute('aria-pressed', String(eyedropperOn));
    toast(eyedropperOn ? 'Tap the canvas to pick a color.' : 'Eyedropper off.');
  });
  autoInkBtn?.addEventListener('click', applyAutoInk);

  // Post-placement stamp drag (move) and wheel (scale).
  stampLayer.addEventListener('pointerdown', e => {
    const target = e.target.closest?.('.stamp-draggable');
    if (!target || brush.stamp || eyedropperOn) return;
    e.preventDefault();
    e.stopPropagation();
    dragStampIdx = Number(target.dataset.stampIdx);
    selectedStampIdx = dragStampIdx;
    syncStampSelection();
    stampLayer.setPointerCapture(e.pointerId);
  });
  stampLayer.addEventListener('pointermove', e => {
    if (dragStampIdx < 0 || !stamps[dragStampIdx]) return;
    const p = padPos(e);
    const s = stamps[dragStampIdx];
    s.x = Math.max(0, Math.min(CANVAS_SIZE, p.x));
    s.y = Math.max(0, Math.min(CANVAS_SIZE, p.y));
    const el = stampEls[dragStampIdx];
    if (el) {
      el.style.left = (s.x / CANVAS_SIZE * 100) + '%';
      el.style.top = (s.y / CANVAS_SIZE * 100) + '%';
    }
  });
  ['pointerup', 'pointercancel'].forEach(ev => stampLayer.addEventListener(ev, () => {
    if (dragStampIdx >= 0) { dragStampIdx = -1; previewDrawing(); }
  }));
  stampLayer.addEventListener('wheel', e => {
    const target = e.target.closest?.('.stamp-draggable');
    if (!target) return;
    const idx = Number(target.dataset.stampIdx);
    const s = stamps[idx];
    if (!s) return;
    e.preventDefault();
    s.size = Math.max(10, Math.min(110, s.size + (e.deltaY < 0 ? 4 : -4)));
    const wh = (s.size * STAMP_SCALE / CANVAS_SIZE * 100) + '%';
    target.style.width = wh;
    target.style.height = wh;
    previewDrawing();
  }, { passive: false });

  pad.addEventListener('pointerdown', e => {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    const p = padPos(e);
    if (eyedropperOn) {
      const px = ctx.getImageData(Math.max(0, Math.min(pad.width - 1, Math.round(p.x))), Math.max(0, Math.min(pad.height - 1, Math.round(p.y))), 1, 1).data;
      if (px[3] > 0) {
        const hex = '#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join('');
        brush.color = hex;
        brush.erase = false;
        toast('Picked ' + hex);
      }
      eyedropperOn = false;
      eyedropperChip?.setAttribute('aria-pressed', 'false');
      return;
    }
    if (brush.stamp) { placeStamp(p); return; }
    pushStrokeUndo();
    drawing = true;
    lastPt = p;
    strokeTo(p, p);
  });
  pad.addEventListener('pointermove', e => {
    if (!drawing) return;
    const p = padPos(e);
    strokeTo(lastPt, p);
    lastPt = p;
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => pad.addEventListener(ev, () => { if (drawing) { drawing = false; lastPt = null; previewDrawing(); } }));

  sizeWrap.addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (!chip || chip.id === 'mirrorChip' || chip.id === 'eyedropperChip' || chip.id === 'autoInkBtn') return;
    brush.stamp = null;
    eyedropperOn = false;
    eyedropperChip?.setAttribute('aria-pressed', 'false');
    stampPickerWrap.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false'));
    sizeWrap.querySelectorAll('.chip[data-size], #eraserChip').forEach(c => c.setAttribute('aria-pressed', 'false'));
    chip.setAttribute('aria-pressed', 'true');
    if (chip.dataset.erase) brush.erase = true;
    else { brush.erase = false; brush.size = Number(chip.dataset.size); }
  });

  undoBtn.addEventListener('click', () => {
    if (!undoStack.length) return;
    const entry = undoStack.pop();
    if (entry.type === 'stamp') {
      stamps.pop();
      const el = stampEls.pop();
      if (el && el.parentNode) el.parentNode.removeChild(el);
      syncStampSelection();
      previewDrawing();
      return;
    }
    if (entry.type === 'stamps-replace') {
      stamps = entry.prev;
      selectedStampIdx = -1;
      rebuildStampEls();
      previewDrawing();
      return;
    }
    if (entry.stamps) {
      stamps = entry.stamps;
      selectedStampIdx = -1;
      rebuildStampEls();
    }
    ctx.globalCompositeOperation = 'source-over';
    if (entry.pixels) ctx.putImageData(entry.pixels, 0, 0);
    previewDrawing();
  });

  // Clear the entire drawing, with a single undo restoring body and stamps.
  clearBtn.addEventListener('click', () => {
    pushStrokeUndo();
    undoStack[undoStack.length - 1].stamps = stamps.map(s => ({ ...s }));
    stamps = [];
    stampEls = [];
    selectedStampIdx = -1;
    stampLayer.replaceChildren();
    syncStampSelection();
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, pad.width, pad.height);
    previewDrawing();
  });

  function isEmpty() {
    const d = ctx.getImageData(0, 0, pad.width, pad.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] !== 0) return false;
    return true;
  }

  function padThumb() {
    // Keep the original resolution for crisp ink on high-density displays.
    return pad.toDataURL('image/png');
  }

  // `unlockedBond` is accepted for contract-shape parity with the caller (main.js may
  // already have a fresh totalBond(state) on hand), but since `state` is imported live
  // here, rebuilding straight from `state` is always correct and avoids a second,
  // possibly-stale source of truth. See report for this judgment call.
  // What is still locked is shown, greyed and marked, with what opens it. A tap says so.
  const bondNow = () => isTester(state) ? Infinity : state.pets.reduce((n, p) => n + p.bond, 0);
  const unlockLine = u => 'Opens at household trust ' + u.at + ': ' + u.label + '. You have ' + bondNow() + '.';
  const sayUnlock = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  const nextLine = list => { const next = list.find(u => bondNow() < u.at); return next ? 'Next: ' + next.label + ' at household trust ' + next.at + '. You have ' + bondNow() + '. Care for residents to raise it.' : ''; };
  function rebuildPalette(unlockedBond) {
    swatchesWrap.innerHTML = '';
    unlockedColors(state).forEach(c => {
      const b = document.createElement('button');
      b.className = 'sw';
      b.style.background = c;
      b.setAttribute('aria-pressed', c === brush.color ? 'true' : 'false');
      b.setAttribute('aria-label', 'Color ' + c);
      b.addEventListener('click', () => {
        brush.color = c;
        brush.erase = false;
        swatchesWrap.querySelectorAll('.sw').forEach(x => x.setAttribute('aria-pressed', 'false'));
        b.setAttribute('aria-pressed', 'true');
        eraserChip.setAttribute('aria-pressed', 'false');
        const m = sizeWrap.querySelector('.chip[data-size="' + brush.size + '"]');
        if (m) m.setAttribute('aria-pressed', 'true');
      });
      swatchesWrap.appendChild(b);
    });
    UNLOCK_COLORS.filter(u => bondNow() < u.at).forEach(u => u.colors.forEach(c => {
      const b = document.createElement('button');
      b.className = 'sw sw-locked';
      b.type = 'button';
      b.style.background = c;
      b.setAttribute('aria-disabled', 'true');
      b.setAttribute('aria-label', 'Locked colour. ' + unlockLine(u));
      b.addEventListener('click', () => sayUnlock('swatchUnlock', unlockLine(u)));
      swatchesWrap.appendChild(b);
    }));
    sayUnlock('swatchUnlock', nextLine(UNLOCK_COLORS));
  }

  function rebuildStamps(unlockedBond) {
    stampPickerWrap.innerHTML = '';
    const stampMarkup = key => '<span class="stamp-thumb" aria-hidden="true">' + (STAMP_SVG[key] || '') + '</span><span class="stamp-label">' + STAMP_LABELS[key] + '</span>';
    unlockedStampKinds().forEach(key => {
      const b = document.createElement('button');
      b.className = 'chip stamp-chip';
      b.type = 'button';
      b.innerHTML = stampMarkup(key);
      b.setAttribute('aria-pressed', brush.stamp === key ? 'true' : 'false');
      b.addEventListener('click', () => {
        const on = brush.stamp === key;
        stampPickerWrap.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false'));
        brush.stamp = on ? null : key;
        b.setAttribute('aria-pressed', on ? 'false' : 'true');
      });
      stampPickerWrap.appendChild(b);
    });
    UNLOCK_STAMPS.filter(u => bondNow() < u.at).forEach(u => u.stamps.forEach(key => {
      const b = document.createElement('button');
      b.className = 'chip stamp-chip chip-locked';
      b.type = 'button';
      b.innerHTML = stampMarkup(key);
      b.setAttribute('aria-disabled', 'true');
      b.setAttribute('aria-label', 'Locked stamp: ' + STAMP_LABELS[key] + '. ' + unlockLine(u));
      b.addEventListener('click', () => sayUnlock('stampUnlock', unlockLine(u)));
      stampPickerWrap.appendChild(b);
    }));
    sayUnlock('stampUnlock', nextLine(UNLOCK_STAMPS));
  }

  function open(unlockedBond, existing=null, draft=null) {
    const generation=++openGeneration; editingId=existing?.id||null;
    outfitId = '';
    fitting=safeFitting(existing?.art?.fitting); fitPanel.open=false; syncFit();
    buildOutfits();
    studioVeil.querySelector('h2').textContent=existing?'Edit '+existing.name:'Make a pet';
    document.getElementById('petNameHint').textContent=existing?'Appearance changes keep their traits, needs and history. Rename them from their resident card.':'Use the suggested name or type your own.';
    savePet.disabled=false; savePet.textContent=existing?"Save appearance":"Move it in";
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, pad.width, pad.height);
    undoStack = [];
    stamps = [];
    stampEls = [];
    selectedStampIdx = -1;
    stampLayer.innerHTML = '';
    syncStampSelection();
    petName.value = existing?.name || draft?.name || ''; petName.disabled=!!existing;
    personalityEditor.hidden = !!existing;
    personalityDraft = existing ? null : draft?.personality ? normalizePersonalityDraft(draft.personality) : createPersonalityDraft();
    nameSeed = personalityDraft?.seed || 0;
    suggestionIndex = 0;
    suggested = suggestName(nameSeed, state.pets);
    petName.placeholder = suggested;
    rerollName.hidden = !!existing;
    originInput.value = personalityDraft?.origin || '';
    personalityEditor.querySelector('.personality-introduction').open = false;
    if (!existing) syncPersonality();
    brush.stamp = null;
    drawing = false; lastPt = null;
    rebuildPalette(unlockedBond);
    rebuildStamps(unlockedBond);
    // A fresh roll every time the studio opens: the first thing a player sees is
    // a finished creature, not an empty box asking them to be an artist.
    setMode('generate');
    undo.length = 0; redo.length = 0; lockedParts.clear(); selectedPart = 'body'; creature = null;
    setCreature(existing?.art?.creature || draft?.creature || generateCreature(), false);
    syncLocks();
    syncBlueprints();
    if(existing && !existing.art?.creature){
      setMode('draw');
      stamps=(existing.art.stamps||[]).map(s=>({...s}));
      rebuildStampEls();
      if(existing.art.body){
        savePet.disabled=true;
        const img=new Image();
        img.onload=()=>{if(generation!==openGeneration)return;ctx.drawImage(img,0,0,pad.width,pad.height);savePet.disabled=false;previewDrawing();};
        img.onerror=()=>{if(generation!==openGeneration)return;toast('The existing drawing could not load. Close and try again to preserve it.');};
        img.src=existing.art.body;
      }else previewDrawing();
    }
    setCreationStep('appearance');
    studioVeil.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    openGeneration++;
    cancelAnimationFrame(previewFrame);
    drawing = false; lastPt = null;
    studioVeil.classList.remove('open');
    document.body.style.overflow = '';
    // Drop the preview sprite. art/animator.js scans the whole document each
    // pass, and a closed studio should not leave a pet it has to keep animating.
    // open() rolls a fresh one anyway.
    genMount.innerHTML = '';
    drawPreview.replaceChildren();
    identityPortrait.replaceChildren();
  }

  function isOpen() {
    return studioVeil.classList.contains('open');
  }

  studioClose.addEventListener('click', close);
  cancelPet.addEventListener('click', close);
  savePet.addEventListener('click', () => {
    if (!editingId && creationStep === 'appearance') {
      if (mode === 'draw' && isEmpty() && !stamps.length) { toast('Draw a body or place a stamp first. It needs something to inhabit.'); return; }
      setCreationStep('identity', true); return;
    }
    const name = petName.value.trim() || suggested;
    if (mode === 'generate') {
      if (!creature) return;
      onSave({ creature, fitting }, name, editingId, editingId ? null : normalizePersonalityDraft(personalityDraft), outfitId);
      close();
      return;
    }
    if (isEmpty() && !stamps.length) { setCreationStep('appearance', true); toast('Draw a body or place a stamp first. It needs something to inhabit.'); return; }
    const art = drawingArt();
    onSave(art, name, editingId, editingId ? null : normalizePersonalityDraft(personalityDraft), outfitId);
    close();
  });

  const blueprintBar=document.createElement('div');blueprintBar.className='blueprint-tools';
  blueprintBar.innerHTML='<button class="btn btn-sm" id="keepBlueprint">Keep this design</button><select id="blueprintPicker" aria-label="Saved creature designs"><option value="">Saved designs</option></select><button class="btn btn-ghost btn-sm" id="forgetBlueprint">Remove selected design</button>';
  (genControlsCol.parentElement ? genControlsCol : genPanel).appendChild(blueprintBar);
  function syncBlueprints(){
    const picker=document.getElementById('blueprintPicker');picker.replaceChildren(new Option('Saved designs · '+(state.life?.blueprints?.length||0)+'/6',''));
    (state.life?.blueprints||[]).forEach((b,i)=>picker.add(new Option(b.name,String(i))));
    document.getElementById('forgetBlueprint').disabled=true;
  }
  document.getElementById('keepBlueprint').addEventListener('click',()=>{
    if(!creature||!state.life)return;
    if(state.life.blueprints.length>=6){toast('Six designs kept. Select and remove one to make room.');return;}
    state.life.blueprints.push({name:petName.value.trim()||'Design '+(state.life.blueprints.length+1),creature:structuredClone(creature), fitting:safeFitting(fitting), outfitId});save();syncBlueprints();toast('Design kept. The original has retained its lawyer.');
  });
  document.getElementById('blueprintPicker').addEventListener('change',e=>{
    document.getElementById('forgetBlueprint').disabled=e.target.value==='';
    if(e.target.value==='')return;const b=state.life?.blueprints?.[Number(e.target.value)];if(b){
      fitting=safeFitting(b.fitting);
      if(!editingId)outfitId=starterLook(state,b.outfitId)?b.outfitId:'';
      syncFit();buildOutfits();setCreature(b.creature);
    }
  });
  document.getElementById('forgetBlueprint').addEventListener('click',()=>{
    const picker=document.getElementById('blueprintPicker');if(picker.value==='')return;state.life.blueprints.splice(Number(picker.value),1);save();syncBlueprints();
  });
  buildPartChips();
  buildPalette();

  return { open, close, rebuildPalette, rebuildStamps, isOpen, isEmpty };
}
