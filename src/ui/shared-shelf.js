import { saveParlourCard } from './postcard.js';
import { playPropFoley } from '../audio/sound.js';
const LAYOUTS = [
  ['Candlelit tea','candle','teacup','musicbox'],
  ['Séance parlour','board','candle','globe'],
  ['Apothecary row','tub','lamp','bowl']
];
// Co-owned Shared Parlour shelf (2 to 6 friends, 12 slots in 2x6 planks) with
// live Realtime Presence lanterns, colored candle-wisp pointers, <100ms care/
// prop/emote broadcasts, Fridge-Magnet bubbles, cross-owner prop combos, and
// Tandem Vigil rewards. Personal shelves in state.pets remain completely local.
import { esc } from '../esc.js';
import { renderPetSprite } from '../art/sprite.js';
import { PROP_ART, PROPS } from '../content/props.js';
import {
  PARLOUR_EMOTES, PARLOUR_EMOTE_BY_ID, PARLOUR_NAMES_A, PARLOUR_NAMES_B,
  WISP_COLOURS, formatParlourName, formatMagnetLine
} from '../content/parlour-live.js';
import { MAGNETS } from '../content/magnets.js';
import { applyVigilReward, sharedParlourState } from '../cloud/shared-shelf.js';
import { detectShelfCombos } from '../engine/shelf-combos.js';
import { activeFeuds } from '../engine/achievements.js';
import { toast } from './toast.js';
import { PLAY_URL } from '../backup.js';

const STARTER_PROPS = ['bowl', 'tub', 'lamp', 'candle', 'globe', 'teacup', 'board', 'musicbox'];

function ownerColour(shelf, userId) {
  const idx = Math.max(0, (shelf?.members || []).findIndex(m => m.userId === userId));
  return WISP_COLOURS[idx % WISP_COLOURS.length];
}

function shareableState(shelf) {
  const pets = [], props = [], slots = new Array(18).fill(null);
  for (const s of shelf?.slots || []) {
    const row = Math.floor(s.slot / 6), col = s.slot % 6;
    const target = row * 6 + col;
    if (s.kind === 'pet') {
      pets.push({ ...s.payload, id: s.ownerId + ':' + s.itemId, needs: { food: s.food, fuss: s.fuss, clean: s.clean } });
      slots[target] = s.ownerId + ':' + s.itemId;
    } else {
      props.push({ id: s.ownerId + ':' + s.itemId, kind: s.payload.kind });
      slots[target] = s.ownerId + ':' + s.itemId;
    }
  }
  return { pets, props, slots };
}

export function initSharedShelf({ state, cloud, social, realtime, sharedLive, coven = null, save, renderAll }) {
  const modeBar = document.getElementById('shelfModeBar');
  const myCabinet = document.getElementById('cabinet');
  const myActions = document.getElementById('actions');
  const sharedCabinet = document.getElementById('sharedCabinet');
  const controls = document.getElementById('sharedParlourControls');
  if (!modeBar || !sharedCabinet || !controls || !cloud || !social || !sharedLive) return null;

  let activeMode = 'mine'; // 'mine' | 'shared'
  let shelves = [];
  let shelf = null;
  let channel = null;
  let presence = [];
  let selectedSlot = -1;
  let bubbles = [], lastQuote='';
  let bursts = new Map(); // slot -> { text, id }
  let pendingVigil = null;
  let magnetOpen = false;
  let magnetDraft = [];
  let wisps = new Map(); // userId -> { x, y, name, color }
  let burstSeq = 0, syncTimer, generation = 0;
  let busy = false;
  const signalRoom = detail => window.dispatchEvent(new CustomEvent('shelflife:presence-room',{detail}));

  const isReady = () => !!(cloud.configured && social.active());
  const myId = () => cloud.userId() || '';

  function leaveChannel() {
    clearInterval(syncTimer);
    if(channel) signalRoom(null);
    bubbles=[]; lastQuote=''; pendingVigil=null; selectedSlot=-1; magnetDraft=[]; magnetOpen=false;
    if (channel) { channel.leave(); channel = null; }
    presence = [];
    wisps.clear();
  }

  function connectChannel(target) {
    leaveChannel();
    if (!target || !realtime || !isReady()) return;
    signalRoom(target.id);
    const memberIds = new Set(target.members.map(m => m.userId));
    const me = target.members.find(m => m.userId === myId());
    const colorIdx = Math.max(0, target.members.findIndex(m => m.userId === myId())) % WISP_COLOURS.length;
    channel = realtime.joinChannel('shelf:' + target.id, {
      members: memberIds, me: { name: me?.name || 'Friend', colorIdx },
      onPresence: list => {
        if(shelf?.id!==target.id || activeMode!=='shared') return;
        presence=list;
        if(list.some(p=>!shelf.members.some(m=>m.userId===p.userId))) syncShelf();
        renderCrest();
        renderModeBar();
      },
      onBroadcast: handleBroadcast,
      onFallbackPoll: syncShelf
    });
    syncTimer=setInterval(syncShelf,15000);
  }

  async function syncShelf(){
    if(!shelf || activeMode!=='shared' || document.hidden || busy) return;
    const id=shelf.id, ticket=generation;
    try {
      const next=await sharedLive.getShelf(id);
      if(ticket!==generation || next?.id!==shelf?.id || activeMode!=='shared' || next.rev<shelf.rev || busy) return;
      const changed=next.rev!==shelf.rev || next.members.length!==shelf.members.length;
      shelf=next;
      channel?.updateMembers(next.members.map(m=>m.userId));
      if(changed) renderShared();
    } catch(err){
      if(ticket===generation && ['not_member','not_found','blocked'].includes(err.code)){
        showMine(); toast('This Shared Parlour is no longer available.');
      }
    }
  }

  function flashBurst(slot, text) {
    const id = ++burstSeq;
    bursts.set(slot, { text, id });
    const cell = sharedCabinet.querySelector('.sp-slot[data-sp-slot="' + slot + '"]');
    if (cell) {
      const old = cell.querySelector('.sp-burst');
      if (old) old.remove();
      const b = document.createElement('span');
      b.className = 'sp-burst';
      b.textContent = text;
      cell.appendChild(b);
    }
    setTimeout(() => { if (bursts.get(slot)?.id === id) bursts.delete(slot); }, 950);
  }

  function pushBubble(from, line, emoteId = '') {
    const who = shelf?.members.find(m => m.userId === from)?.name || 'Roommate';
    const color = ownerColour(shelf, from);
    const id = ++burstSeq;
    if(!emoteId)lastQuote=line;
    bubbles = [{ id, who, line, emoteId, color }, ...bubbles].slice(0, 3);
    renderToastRail();
    setTimeout(() => {
      bubbles = bubbles.filter(b => b.id !== id);
      if (activeMode === 'shared') renderToastRail();
    }, 6500);
  }

  function handleBroadcast(evt) {
    if (!shelf || activeMode !== 'shared') return;
    if (evt.type === 'wisp') {
      const who = shelf.members.find(m => m.userId === evt.from)?.name || 'Friend';
      const color = ownerColour(shelf, evt.from);
      wisps.set(evt.from, { x: evt.x, y: evt.y, name: who, color });
      renderWisps();
      return;
    }
    if (evt.type === 'care') {
      const sl = shelf.slots.find(x => x.slot === evt.slot);
      if (sl && sl.kind === 'pet') {
        syncShelf();
        const label = evt.kind === 'food' ? 'Fed!' : evt.kind === 'fuss' ? 'Glee!' : 'Fresh!';
        renderShared();
        flashBurst(evt.slot, label);
        const sp = sharedCabinet.querySelector('.sp-slot[data-sp-slot="' + evt.slot + '"] .sprite');
        if (sp) sp.dataset.expr = evt.kind === 'food' ? 'chew' : 'glee';
      }
      return;
    }
    if (evt.type === 'prop') {
      const sl = shelf.slots.find(x => x.slot === evt.slot);
      if (sl && sl.kind === 'prop') {
        syncShelf();
        renderShared();
        const wrap = sharedCabinet.querySelector('.sp-slot[data-sp-slot="' + evt.slot + '"] .sp-slot-prop');
        if (wrap) { wrap.classList.add('is-swirl'); setTimeout(() => wrap.classList.remove('is-swirl'), 520); }
        flashBurst(evt.slot, 'Tapped!');
      }
      return;
    }
    if (evt.type === 'emote') {
      pushBubble(evt.from, evt.line, evt.emote);
      return;
    }
    if(evt.type==='rev' && (evt.rev>shelf.rev || evt.vigilId)) syncShelf();
  }

  function renderModeBar() {
    if (!isReady()) { modeBar.hidden = true; return; }
    modeBar.hidden = false;
    const onlineCount = Math.max(presence.length, activeMode === 'shared' && shelf ? 1 : 0);
    modeBar.innerHTML =
      '<button type="button" role="tab" class="shelf-mode-tab" data-shelf-mode="mine" aria-selected="' + (activeMode === 'mine') + '">My Shelf</button>' +
      '<button type="button" role="tab" class="shelf-mode-tab" data-shelf-mode="shared" aria-selected="' + (activeMode === 'shared') + '">Shared Parlour' +
      (onlineCount > 1 ? ' <span class="shelf-mode-pill" title="People in the parlour now"><i></i>' + onlineCount + '</span>' : '') + '</button>';
  }

  function renderWisps() {
    const layer = sharedCabinet.querySelector('.sp-wisp-layer');
    if (!layer) return;
    layer.replaceChildren();
    for (const [uid, w] of wisps) {
      if (uid === myId()) continue;
      const el = document.createElement('div');
      el.className = 'sp-wisp';
      el.style.setProperty('--sp-wisp', w.color);
      el.style.transform = 'translate3d(' + (w.x * 100).toFixed(1) + '%, ' + (w.y * 100).toFixed(1) + '%, 0)';
      el.innerHTML = '<span>' + esc(w.name) + '</span>';
      layer.appendChild(el);
    }
  }

  function renderToastRail() {
    const rail = sharedCabinet.querySelector('.sp-toast-rail');
    if (!rail) return;
    rail.innerHTML = bubbles.map(b => {
      const icon = b.emoteId && PARLOUR_EMOTE_BY_ID[b.emoteId] ? PARLOUR_EMOTE_BY_ID[b.emoteId].svg : '';
      return '<span class="sp-bubble" style="--sp-wisp:' + b.color + '">' + icon + '<b>' + esc(b.who) + ':</b> ' + esc(b.line) + '</span>';
    }).join('');
  }

  function renderCrest() {
    const crest = sharedCabinet.querySelector('.sp-crest');
    if (!crest || !shelf) return;
    const onlineSet = new Set([myId(), ...presence.map(p => p.userId)]);
    const liveMode = realtime?.mode?.() === 'live';
    const liveCount = shelf.members.filter(m => onlineSet.has(m.userId)).length;
    crest.innerHTML =
      '<div class="sp-title-group"><b>' + esc(formatParlourName(shelf.nameA, shelf.nameB)) + '</b>' +
      '<small>' + liveCount + ' of ' + shelf.members.length + ' in the room · rev ' + shelf.rev + '</small></div>' +
      '<span class="sp-status-chip' + (liveMode ? ' is-live' : '') + '"><i></i>' + (liveMode ? 'Live' : 'Sync') + '</span>' +
      '<div class="sp-lantern-rail">' + shelf.members.map(m => {
        const isLive = onlineSet.has(m.userId);
        return '<span class="sp-lantern' + (isLive ? ' is-live' : '') + '" style="--sp-wisp:' + ownerColour(shelf, m.userId) + '" data-sp-member="' + esc(m.userId) + '"><i></i>' + esc(m.userId === myId() ? 'You' : m.name) + '</span>';
      }).join('') + '</div>';
  }

  function renderShared() {
    renderModeBar();
    const isShared = activeMode === 'shared' && isReady();
    myCabinet.hidden = isShared;
    if (myActions) myActions.hidden = isShared;
    sharedCabinet.hidden = !isShared;
    controls.hidden = !isShared;
    if (!isShared) return;

    if (!sharedLive.serverReady()) {
      sharedCabinet.innerHTML='<div class="sp-empty">Shared rooms are resting. Try again in a minute.</div>';
      controls.innerHTML='';
      return;
    }
    if (!shelf) {
      const hasCoven = !!coven?.state?.().coven?.id;
      sharedCabinet.innerHTML = '<div class="sp-empty"><h3>Open a Shared Parlour</h3>' +
        '<p>A 12-slot cabinet shared by 2 to 6 friends. Station up to two residents safely (they never leave your personal shelf), light candles together, and earn Tandem Vigils.</p>' +
        '<div class="fr-actions">' +
        '<button type="button" class="btn btn-primary" data-sp="create">Start a Shared Parlour</button>' +
        (hasCoven ? '<button type="button" class="btn" data-sp="create-coven">Link my Coven</button>' : '') +
        '</div>' +
        '<form class="fr-row" data-sp-join-form><input class="fr-input fr-code-input" name="code" maxlength="12" placeholder="PARLOUR CODE" aria-label="Join by parlour code"><button type="submit" class="btn">Join</button></form>' +
        '</div>';
      controls.innerHTML = '';
      return;
    }

    const proxy = shareableState(shelf);
    const combos = detectShelfCombos(proxy);
    const feuds = activeFeuds(proxy);
    const bySlot = new Map(shelf.slots.map(s => [s.slot, s]));
    const openVigil = pendingVigil || shelf.vigils.find(v => !v.claimedBy.includes(myId()) && !sharedParlourState(state).claimedVigils.includes(v.id)) || null;

    let html = '<div class="sp-crest"></div>';
    if (openVigil) {
      html += '<div class="sp-vigil-banner" data-sp-vigil="' + esc(openVigil.id) + '">' +
        '<span><b>Tandem Vigil!</b> Two hands tended the parlour together (+' + openVigil.souls + ' souls &amp; keepsake photo).</span>' +
        '<button type="button" class="btn btn-sm btn-primary" data-sp="claim-vigil" data-vigil="' + esc(openVigil.id) + '">Claim</button></div>';
    }
    html += '<div class="sp-toast-rail"></div><div class="sp-board"><div class="sp-wisp-layer"></div>';
    for (let row = 0; row < 2; row++) {
      html += '<div class="sp-row">';
      for (let col = 0; col < 6; col++) {
        const idx = row * 6 + col;
        const sl = bySlot.get(idx);
        const isLit = sl?.kind === 'prop' && ['lamp', 'candle', 'lantern', 'cauldron', 'skull'].includes(sl.payload.kind);
        const combo = combos.active.find(x=>x.slot===idx);
        const classes = ['sp-slot', selectedSlot === idx ? 'is-selected' : '', isLit ? 'is-lit' : '', combo ? 'is-combo' : ''].filter(Boolean).join(' ');
        if (!sl) {
          html += '<button type="button" class="' + classes + '" data-sp-slot="' + idx + '" aria-label="Empty slot ' + (idx + 1) + '"><span class="sp-slot-empty">+</span></button>';
        } else if (sl.kind === 'pet') {
          html += '<button type="button" class="' + classes + '" data-sp-slot="' + idx + '" style="--sp-wisp:' + ownerColour(shelf, sl.ownerId) + '" aria-label="' + esc(sl.payload.name) + ' belonging to ' + esc(sl.ownerName) + '">' +
            '<span class="sp-slot-art" data-sp-pet-slot="' + idx + '"></span>' +
            '<span class="sp-slot-name">' + esc(sl.payload.name) + '</span>' +
            '<span class="sp-slot-owner">' + esc(sl.ownerId === myId() ? 'Yours' : sl.ownerName) + '</span>' +
            '<span class="sp-slot-pips"><i title="Food"><b style="width:' + sl.food + '%"></b></i><i title="Fuss"><b style="width:' + sl.fuss + '%"></b></i><i title="Clean"><b style="width:' + sl.clean + '%"></b></i></span>' +
            '</button>';
        } else {
          const propDef = PROPS[sl.payload.kind];
          html += '<button type="button" class="' + classes + '" data-sp-slot="' + idx + '" style="--sp-wisp:' + ownerColour(shelf, sl.ownerId) + '" data-prop-state="' + sl.propState + '" aria-label="' + esc(propDef?.name || sl.payload.kind) + '">' +
            '<span class="sp-slot-prop">' + (PROP_ART[sl.payload.kind] || '') + '</span>' +
            '<span class="sp-slot-name">' + esc(propDef?.name || sl.payload.kind) + '</span>' +
            '<span class="sp-slot-owner">' + esc(sl.ownerId === myId() ? 'Yours' : sl.ownerName) + '</span>' +
            '</button>';
        }
      }
      html += '</div>';
    }
    html += '</div>';
    sharedCabinet.innerHTML = html;

    // Paint vector/drawn creature sprites safely via renderPetSprite.
    for (const sl of shelf.slots) {
      if (sl.kind !== 'pet') continue;
      const mount = sharedCabinet.querySelector('[data-sp-pet-slot="' + sl.slot + '"]');
      if (mount) {
        const sprite = renderPetSprite({ ...sl.payload, needs: { food: sl.food, fuss: sl.fuss, clean: sl.clean } });
        mount.appendChild(sprite);
      }
    }
    renderCrest();
    renderToastRail();
    renderWisps();

    const sel = selectedSlot >= 0 ? bySlot.get(selectedSlot) : null;
    const myPetIds = new Set(shelf.slots.filter(s => s.ownerId === myId() && s.kind === 'pet').map(s => s.itemId));
    const myPropIds = new Set(shelf.slots.filter(s => s.ownerId === myId() && s.kind === 'prop').map(s => s.itemId));
    const availablePets = state.pets.filter(p => !myPetIds.has(p.id));
    const availableProps = [...new Set([...(state.props || []).map(p => p.kind), ...STARTER_PROPS])].filter(k => Object.hasOwn(PROPS, k) && !myPropIds.has('prop_'+k));
    const roomUrl = PLAY_URL + '?parlour=' + encodeURIComponent(shelf.inviteCode);
    const metaInfo = feuds.length ? feuds.length + ' cross-owner feud simmering' : 'Quiet parlour chemistry';

    let ctl = '<div class="sp-panel-row">' +
      (shelves.length > 1 ? '<select class="fr-input" data-sp-switch aria-label="Switch Shared Parlour">' + shelves.map(x => '<option value="' + esc(x.id) + '"' + (x.id === shelf.id ? ' selected' : '') + '>' + esc(formatParlourName(x.nameA, x.nameB)) + '</option>').join('') + '</select>' : '<span class="hint">' + esc(metaInfo) + '</span>') +
      '<div class="fr-actions"><span class="sp-code-pill">' + esc(shelf.inviteCode) + '</span>' +
      '<button type="button" class="btn btn-sm" data-sp="copy-link" data-url="' + esc(roomUrl) + '">Copy invite link</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-sp="leave">Leave</button></div></div>';

    if (shelf.slots.length) ctl+='<button type="button" class="btn btn-sm" data-sp="postcard">Save parlour postcard</button>';
    if (!shelf.slots.length) ctl+='<details><summary>Start with furniture</summary><div class="fr-actions">'+
      LAYOUTS.map(([name],i)=>'<button type="button" class="btn btn-sm" data-sp="layout" data-layout="'+i+'">'+name+'</button>').join('')+'</div></details>';
    const eligible=(sharedLive.state().windows || []).filter(w=>!w.dnd && !shelf.members.some(m=>m.userId===w.userId));
    if(eligible.length && shelf.members.length<6){
      ctl+='<details><summary>Invite a friend</summary><div class="fr-actions">'+eligible.map(w=>
        '<button type="button" class="btn btn-sm" data-sp="invite" data-user="'+esc(w.userId)+'">'+esc(w.name)+'</button>').join('')+'</div></details>';
    }
    if(shelves.length<3) ctl+='<details><summary>Another parlour</summary><button class="btn btn-sm" data-sp="create">Start another room</button>'+
      '<form class="fr-row" data-sp-join-form><input class="fr-input fr-code-input" name="code" maxlength="12" placeholder="PARLOUR CODE" aria-label="Another parlour code"><button class="btn">Join</button></form></details>';
    if (sel?.kind === 'pet') {
      ctl += '<div class="sp-care-bar"><b>' + esc(sel.payload.name) + ':</b>' +
        '<button type="button" class="btn btn-sm" data-sp="care" data-kind="food" data-slot="' + sel.slot + '">Feed</button>' +
        '<button type="button" class="btn btn-sm" data-sp="care" data-kind="fuss" data-slot="' + sel.slot + '">Fuss</button>' +
        '<button type="button" class="btn btn-sm" data-sp="care" data-kind="clean" data-slot="' + sel.slot + '">Wash</button>' +
        ((sel.ownerId === myId() || shelf.founder === myId()) ? '<button type="button" class="btn btn-sm btn-ghost" data-sp="remove" data-slot="' + sel.slot + '">Bring home</button>' : '') +
        '</div>';
    } else if (sel?.kind === 'prop') {
      ctl += '<div class="sp-care-bar"><b>' + esc(PROPS[sel.payload.kind]?.name || sel.payload.kind) + ':</b>' +
        '<button type="button" class="btn btn-sm" data-sp="tap-prop" data-slot="' + sel.slot + '">Use prop</button>' +
        ((sel.ownerId === myId() || shelf.founder === myId()) ? '<button type="button" class="btn btn-sm btn-ghost" data-sp="remove" data-slot="' + sel.slot + '">Pick up</button>' : '') +
        '</div>';
    } else if (selectedSlot >= 0) {
      ctl += '<div class="sp-care-bar"><span>Slot ' + (selectedSlot + 1) + ' is open:</span><div class="sp-station-grid">' +
        availablePets.slice(0, 4).map(p => '<button type="button" class="btn btn-sm" data-sp="place-pet" data-pet="' + esc(p.id) + '" data-slot="' + selectedSlot + '">Seat ' + esc(p.name) + '</button>').join('') +
        availableProps.slice(0, 4).map(k => '<button type="button" class="btn btn-sm btn-ghost" data-sp="place-prop" data-prop="' + esc(k) + '" data-slot="' + selectedSlot + '">Set ' + esc(PROPS[k].name) + '</button>').join('') +
        '</div></div>';
    }

    ctl += '<div class="sp-emotes">' +
      PARLOUR_EMOTES.slice(0, 8).map(e => '<button type="button" class="sp-emote-btn" data-sp="emote" data-emote="' + e.id + '">' + e.svg + '<span>' + esc(e.label) + '</span></button>').join('') +
      '<button type="button" class="sp-emote-btn" data-sp="toggle-magnets">Magnets</button></div>';

    if (magnetOpen) {
      ctl += '<div class="sp-magnet-drawer"><div class="sp-panel-row"><small>' + esc(magnetDraft.length ? formatMagnetLine(magnetDraft) : 'Tap up to 12 tiles to compose a parlour toast.') + '</small>' +
        '<div class="fr-actions"><button type="button" class="btn btn-sm btn-ghost" data-sp="magnet-clear">Clear</button>' +
        '<button type="button" class="btn btn-sm btn-primary" data-sp="magnet-send"' + (magnetDraft.length ? '' : ' disabled') + '>Send</button></div></div>' +
        '<div class="sp-magnet-tray">' + MAGNETS.slice(0, 72).map(t => '<button type="button" class="sp-magnet-tile" data-sp="magnet-add" data-tile="' + esc(t.id) + '">' + esc(t.text) + '</button>').join('') + '</div></div>';
    }
    controls.innerHTML = ctl;
  }

  async function openShared(targetShelfId = '') {
    if (!isReady()) { toast('Open Friends first to enter a Shared Parlour.'); return; }
    const ticket=++generation;
    leaveChannel();
    shelf=null;
    activeMode = 'shared';
    renderShared();
    try {
      const ov = await sharedLive.loadOverview();
      if(ticket!==generation) return;
      shelves = ov.shelves || [];
      const wanted = targetShelfId || shelves.find(s=>s.id===sharedParlourState(state).activeShelfId)?.id || shelves[0]?.id || '';
      if (wanted) {
        const next = await sharedLive.getShelf(wanted);
        if(ticket!==generation) return;
        shelf=next;
        if (shelf) {
          sharedParlourState(state).activeShelfId = shelf.id;
          save();
          connectChannel(shelf);
        }
      } else {
        shelf = null;
        leaveChannel();
      }
      renderShared();
    } catch (err) {
      toast(err?.message || 'Could not reach the Shared Parlour.');
    }
  }

  function showMine() {
    generation++; shelf=null;
    activeMode = 'mine';
    selectedSlot = -1;
    leaveChannel();
    renderShared();
  }

  modeBar.addEventListener('click', e => {
    const btn = e.target.closest('[data-shelf-mode]');
    if (!btn) return;
    if (btn.dataset.shelfMode === 'shared') openShared();
    else showMine();
  });

  sharedCabinet.addEventListener('pointermove', e => {
    if (!channel || !shelf || activeMode !== 'shared') return;
    const rect = sharedCabinet.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    channel.broadcast({ type: 'wisp', x, y, slot: selectedSlot });
  });

  async function handleAction(e) {
    const btn = e.target.closest('[data-sp],[data-sp-slot]');
    if (!btn) return;
    if (btn.hasAttribute('data-sp-slot') && !btn.hasAttribute('data-sp')) {
      selectedSlot = Number(btn.dataset.spSlot);
      renderShared();
      sharedCabinet.querySelector('[data-sp-slot="'+selectedSlot+'"]')?.focus({preventScroll:true});
      return;
    }
    const act = btn.dataset.sp;
    if(busy) return;
    busy=true;
    try {
      if(act==='postcard' && shelf) {
        await saveParlourCard(shelf,formatParlourName(shelf.nameA,shelf.nameB),shelf.members.map(m=>ownerColour(shelf,m.userId)),lastQuote);
        return;
      }
      if(act==='layout' && shelf && !shelf.slots.length) {
        const target=shelf.id;
        const [, ...props]=LAYOUTS[Number(btn.dataset.layout)];
        for (const [i,kind] of props.entries()) {
          const result=await sharedLive.place(target,shelf.rev,[0,2,4][i],'prop','prop_'+kind,{kind});
          if (shelf?.id!==target) return;
          if (result.shelf) shelf=result.shelf;
          if (!result.ok || !result.shelf) {toast('The shelf changed. Check the remaining spaces.');break;}
          channel?.broadcast({type:'rev',rev:shelf.rev});
        }
        renderShared();
        return;
      }
      if(act==='invite' && shelf) {
        await sharedLive.inviteFriend(shelf.id,btn.dataset.user);
        toast('Invitation sent. They can accept it in Friends.');
        return;
      }
      if (act === 'create' || act === 'create-coven') {
        const a = PARLOUR_NAMES_A[Math.floor(Math.random() * PARLOUR_NAMES_A.length)];
        const b = PARLOUR_NAMES_B[Math.floor(Math.random() * PARLOUR_NAMES_B.length)];
        const covenId = act === 'create-coven' ? coven?.state?.().coven?.id || null : null;
        shelf = await sharedLive.createShelf({ nameA: a, nameB: b, covenId, decor: state.decor?.room || 'aubergine' });
        if (shelf) {
          shelves = sharedLive.state().shelves || [{ id: shelf.id, nameA: shelf.nameA, nameB: shelf.nameB, inviteCode: shelf.inviteCode }];
          sharedParlourState(state).activeShelfId = shelf.id;
          save();
          connectChannel(shelf);
          toast('Opened ' + formatParlourName(shelf.nameA, shelf.nameB) + '.');
        }
        renderShared();
      } else if (act === 'place-pet' && shelf) {
        const pet = state.pets.find(p => p.id === btn.dataset.pet);
        if (!pet) return;
        const res = await sharedLive.place(shelf.id, shelf.rev, Number(btn.dataset.slot), 'pet', pet.id, pet);
        if (res.shelf && res.shelf.id===shelf?.id) shelf = res.shelf;
        else return;
        if (res.ok) channel?.broadcast({ type: 'rev', rev: shelf.rev });
        else if (res.conflict) toast('A roommate just moved something. Synced the shelf.');
        selectedSlot = -1;
        renderShared();
      } else if (act === 'place-prop' && shelf) {
        const kind = btn.dataset.prop;
        const res = await sharedLive.place(shelf.id, shelf.rev, Number(btn.dataset.slot), 'prop', 'prop_' + kind, { kind });
        if (res.shelf && res.shelf.id===shelf?.id) shelf = res.shelf;
        else return;
        if (res.ok) channel?.broadcast({ type: 'rev', rev: shelf.rev });
        selectedSlot = -1;
        renderShared();
      } else if (act === 'care' && shelf) {
        const slot = Number(btn.dataset.slot);
        const kind = btn.dataset.kind;
        const res = await sharedLive.act(shelf.id, slot, kind);
        if (!shelf || activeMode!=='shared') return;
        if (res.slotRow) {
          const i = shelf.slots.findIndex(x => x.slot === slot);
          if (i >= 0) shelf.slots[i] = res.slotRow;
        }
        shelf.rev = Math.max(shelf.rev, res.rev);
        if (res.vigil) { pendingVigil = res.vigil; shelf.vigils.unshift(res.vigil); }
        channel?.broadcast({ type: 'care', slot, petId: res.slotRow?.itemId || '', kind });
        if (res.vigil) channel?.broadcast({ type: 'rev', rev: shelf.rev, vigilId: res.vigil.id });
        renderShared();
        flashBurst(slot, kind === 'food' ? 'Fed!' : kind === 'fuss' ? 'Glee!' : 'Fresh!');
        const sp = sharedCabinet.querySelector('.sp-slot[data-sp-slot="' + slot + '"] .sprite');
        if (sp) sp.dataset.expr = kind === 'food' ? 'chew' : 'glee';
      } else if (act === 'tap-prop' && shelf) {
        const slot = Number(btn.dataset.slot);
        const res = await sharedLive.act(shelf.id, slot, 'prop');
        if (!shelf || activeMode!=='shared') return;
        if (res.slotRow) {
          const i = shelf.slots.findIndex(x => x.slot === slot);
          if (i >= 0) shelf.slots[i] = res.slotRow;
        }
        shelf.rev = Math.max(shelf.rev, res.rev);
        if (res.vigil) { pendingVigil = res.vigil; shelf.vigils.unshift(res.vigil); }
        if (res.slotRow?.payload?.kind==='teacup' && !document.body.classList.contains('calm')) playPropFoley('teacup');
        channel?.broadcast({ type: 'prop', slot, propKind: res.slotRow?.payload?.kind || 'globe' });
        if (res.vigil) channel?.broadcast({ type: 'rev', rev: shelf.rev, vigilId: res.vigil.id });
        renderShared();
      } else if (act === 'remove' && shelf) {
        const res = await sharedLive.moveOrRemove(shelf.id, shelf.rev, Number(btn.dataset.slot), -1);
        if (res.shelf && res.shelf.id===shelf?.id) shelf = res.shelf;
        else return;
        if (res.ok) channel?.broadcast({ type: 'rev', rev: shelf.rev });
        selectedSlot = -1;
        renderShared();
      } else if (act === 'claim-vigil' && shelf) {
        const claim = await sharedLive.claimVigil(btn.dataset.vigil);
        if (claim.claimed && applyVigilReward(state, claim.vigilId, claim.souls)) {
          save();
          renderAll(state);
          toast('Tandem Vigil claimed: +' + claim.souls + ' souls and a new Keepsake Album moment.');
        }
        const v = shelf.vigils.find(x => x.id === claim.vigilId);
        if (v && !v.claimedBy.includes(myId())) v.claimedBy.push(myId());
        if (pendingVigil?.id === claim.vigilId) pendingVigil = null;
        renderShared();
      } else if (act === 'emote' && shelf) {
        const em = PARLOUR_EMOTE_BY_ID[btn.dataset.emote];
        if (!em) return;
        channel?.broadcast({ type: 'emote', emote: em.id, tiles: [], slot: selectedSlot });
        pushBubble(myId(), em.line, em.id);
      } else if (act === 'toggle-magnets') {
        magnetOpen = !magnetOpen;
        renderShared();
      } else if (act === 'magnet-add') {
        if (magnetDraft.length < 12) magnetDraft.push(btn.dataset.tile);
        renderShared();
      } else if (act === 'magnet-clear') {
        magnetDraft = [];
        renderShared();
      } else if (act === 'magnet-send' && shelf && magnetDraft.length) {
        const line = formatMagnetLine(magnetDraft);
        channel?.broadcast({ type: 'emote', emote: '', tiles: [...magnetDraft], slot: selectedSlot });
        pushBubble(myId(), line, '');
        magnetDraft = [];
        magnetOpen = false;
        renderShared();
      } else if (act === 'copy-link') {
        const url = btn.dataset.url;
        try { await navigator.clipboard.writeText(url); toast('Shared Parlour invite link copied.'); }
        catch { toast('Invite code: ' + (shelf?.inviteCode || '')); }
      } else if (act === 'leave' && shelf) {
        await sharedLive.leaveShelf(shelf.id);
        leaveChannel();
        shelf = null;
        selectedSlot = -1;
        sharedParlourState(state).activeShelfId = '';
        save();
        const ov = await sharedLive.loadOverview().catch(() => ({ shelves: [] }));
        shelves = ov.shelves || [];
        renderShared();
      }
    } catch (err) {
      toast(err?.message || 'Could not update the Shared Parlour.');
    } finally { busy=false; }
  }

  sharedCabinet.addEventListener('keydown',e=>{
    const slot=e.target.closest('[data-sp-slot]');
    const dx={ArrowLeft:-1,ArrowRight:1,ArrowUp:-6,ArrowDown:6}[e.key];
    if (!slot || !dx) return;
    e.preventDefault();
    const i=Number(slot.dataset.spSlot);
    if(Math.abs(dx)===1 && Math.floor(i/6)!==Math.floor((i+dx)/6))return;
    sharedCabinet.querySelector('[data-sp-slot="'+(i+dx)+'"]')?.focus();
  });
  sharedCabinet.addEventListener('click', handleAction);
  controls.addEventListener('click', handleAction);
  controls.addEventListener('change', e => {
    const sel = e.target.closest('[data-sp-switch]');
    if (sel) openShared(sel.value);
  });
  sharedCabinet.addEventListener('submit',joinRoom);
  controls.addEventListener('submit',joinRoom);
  async function joinRoom(e) {
    const form = e.target.closest('[data-sp-join-form]');
    if (!form) return;
    e.preventDefault();
    const code = form.querySelector('input')?.value || '';
    try {
      const joined = await sharedLive.joinByCode(code);
      if (joined?.kind === 'shelf' && joined.shelf) {
        shelves=(await sharedLive.loadOverview()).shelves;
        shelf = joined.shelf;
        sharedParlourState(state).activeShelfId = shelf.id;
        save();
        connectChannel(shelf);
        renderShared();
        toast('Joined ' + formatParlourName(shelf.nameA, shelf.nameB) + '.');
      } else if (joined?.kind === 'lobby' && joined.lobby) {
        window.dispatchEvent(new CustomEvent('shelflife:live-play', { detail: { lobby: joined.lobby } }));
      }
    } catch (err) {
      toast(err?.message || 'Could not join with that code.');
    }
  }

  window.addEventListener('shelflife:state-replacing',showMine);
  window.addEventListener('shelflife:open-shared-shelf', e => { openShared(e.detail?.shelfId || ''); });
  social.subscribe(() => {
    if (!isReady()) { shelves=[]; showMine(); return; }
    renderShared();
  });
  document.addEventListener('visibilitychange', () => realtime?.syncEnvironment?.());
  renderModeBar();
  return { openShared, showMine, refresh: renderShared };
}
