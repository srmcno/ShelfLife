import { safeLook, roomScene, itemIcon, pieces } from '../art/wardrobe.js';
import { renderPetSprite } from '../art/sprite.js';
import { reactTo, triggerTryOn } from '../art/animator.js';
import { sets, trySet, labels, activities, goal, lockedGoal, safeTailor, equip, useFurniture } from '../engine/wardrobe.js';
import { householdProfile } from '../engine/household.js';
import { recordScene } from '../engine/life.js';
import { renderAll, escapeHtml } from './render.js';
import { playRoomFurniture, playUnlock } from '../audio/sound.js';

const drawers = { sets:'Outfits', hat:'Hats', wear:'Clothes', charm:'Pins', room:'Rooms', furniture:'Furniture', mark:'Markings', aura:'Rare' };
const drafts = new WeakMap();
const panelRefreshers = new WeakMap();
const description = look => Object.values(look).filter(Boolean).map(id => labels[id]).join(' · ');
const empty = { sets:'Undress', hat:'No hat', wear:'No clothes', charm:'No pin', room:'Default', furniture:'Remove', mark:'Clear marks', aura:'No effect' };

export function refreshWardrobe(state, pet) {
  const panel = document.getElementById('wdPanel');
  const fn = panel && panelRefreshers.get(panel);
  if (fn && panel.open) fn(state, pet);
}

export function wardrobeButton(state,pet) {
  const look = safeLook(pet.look);
  return '<details id="wdPanel"><summary id="wdSummary"><span>Wardrobe &amp; room</span><small>' +
    (look.room ? labels[look.room] : 'Dress up')+'</small></summary><div id="wdBody"></div></details>';
}

// Keep a pending fitting through the automatic 30-second card refresh, never
// through a deliberate close, a resident switch or an account change.
export function wireWardrobe(state,pet,refresh) {
  const panel = document.getElementById('wdPanel');
  const host = panel.querySelector('#wdBody');
  let liveState = state, livePet = pet;
  const saved = () => safeLook(livePet.look);
  const portraitHost = document.getElementById('cardPortraitHost');
  if (portraitHost && (saved().room || saved().furniture) && !portraitHost.querySelector('.wd-scene')) portraitHost.insertAdjacentHTML('afterbegin',roomScene(saved()));
  let session;
  function syncPetRef(nextPet) {
    const candidate = nextPet || liveState.pets.find(p => p.id === livePet.id);
    if (candidate && candidate !== livePet) {
      const prev = livePet;
      livePet = candidate;
      const kept = session || drafts.get(prev);
      drafts.delete(prev);
      if (kept) {
        session = kept;
        drafts.set(livePet, kept);
      }
    }
  }
  function start() {
    syncPetRef();
    session = drafts.get(livePet) || { draft:saved(), section:'sets', message:'' };
    drafts.set(livePet,session);
    draw();
  }
  panelRefreshers.set(panel, (nextState, nextPet) => {
    if (nextState) liveState = nextState;
    if (nextPet && nextPet.id !== livePet.id) return;
    syncPetRef(nextPet);
    if (panel.open && session) draw();
  });
  panel.addEventListener('toggle',()=>{
    if (!panel.open) {
      drafts.delete(livePet);
      host.replaceChildren();
      return;
    }
    if (!session || !host.firstChild) start();
  });
  // Card.js restores the details state immediately after wiring us up.
  queueMicrotask(()=>{
    if (!panel.isConnected) return;
    if (!panel.open) drafts.delete(livePet);
    else if (!session) start();
  });

  function nextLook(value) {
    if (session.section !== 'sets') return { ...session.draft, [session.section]:value };
    return trySet(session.draft,value);
  }
  function stripLockedDraft(next) {
    const base = saved();
    const clean = { ...next };
    for (const k of Object.keys(clean)) {
      if (clean[k] && goal(liveState, livePet, clean[k])) {
        clean[k] = base[k] && !goal(liveState, livePet, base[k]) ? base[k] : '';
      }
    }
    return clean;
  }
  function firstLockedLabel(raw) {
    const id = Object.values(safeLook(raw)).find(v => v && goal(liveState, livePet, v));
    return id ? labels[id] || id : '';
  }
  function drawerItem(value) {
    const slot = session.section;
    const set = slot === 'sets';
    const candidate = nextLook(value);
    const selected = set ? ['hat','wear','charm'].every(key=>session.draft[key]===candidate[key]) : session.draft[slot]===value;
    const locked = value && goal(liveState,livePet,value);
    const name = !value ? empty[slot] : set ? sets.find(s=>s.hat===value).name : labels[value];
    const icon = itemIcon(set?'hat':slot,value);
    const found = slot==='furniture' && safeTailor(livePet.tailor).found.includes(value);
    return '<button type="button" id="wdPick-'+value+'" data-wd-pick="'+value+'" aria-pressed="'+selected+'">'+
      (icon?'<span class="wd-icon">'+icon+'</span>':'')+'<span>'+name+'</span>'+
      (locked?'<small>Preview</small>':found?'<small>Found</small>':'')+'</button>';
  }

  function draw(focus='', strut=false) {
    syncPetRef();
    const {draft,section,message} = session;
    const curSaved = saved();
    const locked = lockedGoal(liveState,livePet,draft);
    const lockedPiece = locked ? firstLockedLabel(draft) : '';
    const dirty = Object.keys(curSaved).some(k=>curSaved[k]!==draft[k]);
    const hasSavedLook = Object.values(curSaved).some(Boolean);
    const saveLabel = locked ? 'Preview only' : dirty ? 'Save look' : hasSavedLook ? 'Look saved' : 'Pick a piece';
    const list = Object.keys(pieces[section==='sets'?'hat':section]);
    const active = draft.furniture && activities[draft.furniture];
    const set = section === 'sets' && sets.find(s=>s.hat===draft.hat && s.wear===draft.wear && s.charm===draft.charm);
    const matched = set && set.room===draft.room && set.furniture===draft.furniture;
    const journal = safeTailor(livePet.tailor);
    const scene = description(draft) || 'No outfit';
    const statusText = locked
      ? 'Preview only' + (lockedPiece ? ' (' + escapeHtml(lockedPiece) + ')' : '') + ' · ' + escapeHtml(locked)
      : message ? escapeHtml(message) : scene;
    host.innerHTML =
      '<div class="wd-stage" role="img" aria-label="'+escapeHtml(livePet.name)+' · '+scene+'">'+roomScene(draft)+'</div>'+
      '<div class="wd-status" role="status">'+ statusText +'</div>'+
      '<div class="wd-buttons"><button type="button" class="btn" id="wdReset" '+(dirty?'':'disabled')+'>Undo</button>'+
      '<button type="button" class="btn btn-primary" id="wdSave" '+(!dirty||locked?'disabled':'')+'>'+saveLabel+'</button>'+
      (active && !dirty?'<button type="button" class="btn" id="wdUse">'+active.verb+'</button>':'')+'</div>'+
      '<div class="wd-tabs" role="group" aria-label="Wardrobe sections">'+Object.entries(drawers).map(([slot,name])=>
        '<button type="button" id="wdTab-'+slot+'" aria-pressed="'+(section===slot)+'" data-wd-section="'+slot+'">'+name+'</button>').join('')+'</div>'+
      '<div class="wd-items" role="group" aria-label="'+drawers[section]+'">'+['',...list].map(drawerItem).join('')+'</div>'+
      (set ? '<button type="button" class="btn" id="wdMatchRoom" '+(matched?'disabled':'')+'>'+
        '<span class="wd-icon">'+roomScene(set)+'</span><span>'+(matched?'Matching room':'Try matching room')+
        '<small>'+labels[set.room]+' · '+labels[set.furniture]+'</small></span></button>' : '')+
      (section==='furniture' || section==='aura' ? '<p class="wd-keepsakes"><b>Room keepsakes · '+journal.found.length+'/'+Object.keys(pieces.furniture).length+'</b><br>'+
        (journal.found.length?journal.found.map(id=>activities[id].token).join(' · ')+'<br>':'')+
        'The first piece of furniture used each day helps with care. Use a different one tomorrow for a new keepsake.</p>':'');
    host.querySelector('.wd-stage').append(renderPetSprite({ ...livePet,look:draft }));
    if (focus) document.getElementById(focus)?.focus({preventScroll:true});
    if (strut) triggerTryOn(host.querySelector('.wd-stage .sprite.sl2'));
  }

  host.addEventListener('click',event=>{
    const button = event.target.closest('button');
    syncPetRef();
    if (!button || button.disabled || !session || !liveState.pets.includes(livePet)) return;
    const id = button.id;
    session.message = '';
    if (button.dataset.wdSection) session.section=button.dataset.wdSection;
    else if (button.hasAttribute('data-wd-pick')) {
      const pick = button.dataset.wdPick;
      let next = nextLook(pick);
      if (!pick || !goal(liveState, livePet, pick)) next = stripLockedDraft(next);
      session.draft = next;
      draw(id, true);
      return;
    } else if (id==='wdMatchRoom') {
      let next = trySet(session.draft,session.draft.hat,true);
      if (!goal(liveState, livePet, next.room) && !goal(liveState, livePet, next.furniture)) next = stripLockedDraft(next);
      session.draft = next;
      draw('wdPick-'+session.draft.hat, true);
      host.querySelector('.wd-stage').scrollIntoView({block:'nearest'});
      return;
    } else if (id==='wdReset') session.draft=saved();
    else if (id==='wdSave') {
      if (!equip(liveState,livePet,session.draft)) return;
      session.message = 'Saved · '+(description(livePet.look) || 'No outfit');
      recordScene(liveState,'portrait',livePet.name+'’s new look',description(livePet.look) || 'Back to the original look.',[livePet.id]);
      playUnlock();
      renderAll(liveState);
      refresh();
      return;
    } else if (id==='wdUse') {
      const result = useFurniture(liveState,livePet,householdProfile(liveState,livePet));
      if (!result) return;
      const need = { food:'food', fuss:'attention', clean:'cleanliness' }[result.need];
      session.message = result.line + (result.gain?' +'+Math.round(result.gain)+' '+need+'.':'') +
        (result.found?' Found: '+result.found+'.':!result.firstToday?' Today’s room bonus is already claimed.':'');
      if (result.found) recordScene(liveState,'household',result.found,livePet.name+' · '+result.line,[livePet.id]);
      playRoomFurniture(result.key);
      if (result.firstToday) { renderAll(liveState); refresh(); }
      else draw(id);
      requestAnimationFrame(()=>{
        document.querySelector('#wdPanel .wd-stage')?.classList.add('wd-playing');
        document.getElementById('wdUse')?.focus({preventScroll:true});
        reactTo(livePet.id,result.need);
      });
      return;
    } else return;
    draw(id==='wdReset'?'wdTab-'+session.section:id);
  });
}
