import { playPropFoley } from '../audio/sound.js';
// Live Doorbell & Drop-In Hangout, the Candlelit Street of Windows in Friends,
// and 1-tap ?parlour=<code> invite link handling.
// Decoupled from src/ui/friends.js via social-registry.js and window events.
import { esc } from '../esc.js';
import { cleanCode } from '../cloud/social.js';
import { registerFriendsSection } from './social-registry.js';
import { reactTo } from '../art/animator.js';
import { toast } from './toast.js';
import { mayhemState } from '../mayhem-state.js';
import { formatParlourName } from '../content/parlour-live.js';

const BELL_LINE = {
  ring: '{n} is peeking through the glass.',
  'wave-back': '{n} waved back from across the hall.',
  fuss: '{n} leaned in and fussed {p} live.',
  treat: '{n} tossed a biscuit toward your bowl.',
  help: '{n} offered a hand with your household trouble.'
};

function currentAlert(state) {
  const m = mayhemState(state);
  if (m.emergencies?.length) return 'emergency';
  if (m.omen && !m.omen.seen) return 'omen';
  if (state.mischief?.haunt && !state.mischief.haunt.shooed) return 'hex';
  return '';
}

function showParticleOnPet(petId, label) {
  const piece = petId
    ? document.querySelector('#cabinet .piece.pet[data-id="' + CSS.escape(petId) + '"]')
    : document.querySelector('#cabinet .piece.pet');
  if (!piece) return;
  const sprite = piece.querySelector('.sprite');
  if (sprite) sprite.dataset.expr = label === 'Biscuit!' ? 'chew' : 'glee';
  const pop = document.createElement('span');
  pop.className = 'sp-burst';
  pop.textContent = label;
  piece.appendChild(pop);
  setTimeout(() => pop.remove(), 1100);
}

export function initLiveDoorbell({ state, cloud, social, postbox, realtime, sharedLive, refreshFriends = () => {} }) {
  const banner = document.getElementById('doorbellBanner');
  if (!cloud || !social || !sharedLive) return null;

  let myChannel = null, channelOwner = '', pingBusy = false, currentShelf = null;
  window.addEventListener('shelflife:presence-room', e=>{ currentShelf = e.detail || null; pollBell(); });
  async function pollBell(){
    if (!isReady() || document.hidden || pingBusy) return;
    const owner = myId();
    pingBusy = true;
    try {
      const res = await sharedLive.ping({ alert:currentShelf ? 'parlour' : currentAlert(state), shelfId:currentShelf });
      const bell=res?.doorbell;
      if (bell && owner===myId() && isReady()) handleIncomingBell({from:bell.from,name:bell.name,kind:bell.kind,petId:bell.pet_id || ''});
    } catch { /* reconnect on the next ping */ }
    finally { pingBusy = false; }
  }
  let visitingHostId = '';
  let visitingHostName = '';
  let visitingPetId = '';
  let pingTimer = null;
  let lastBell = null;
  let arrivalCode = '';

  const isReady = () => !!(cloud.configured && social.active() && !postbox?.state?.().dnd);
  const myId = () => cloud.userId() || '';

  function renderBanner(bell) {
    if (!banner) return;
    if (!bell) { banner.hidden = true; banner.innerHTML = ''; return; }
    const pet = state.pets.find(p => p.id === bell.petId) || state.pets[0];
    const template = BELL_LINE[bell.kind] || BELL_LINE.ring;
    const text = template.replace('{n}', bell.name || 'A friend').replace('{p}', pet?.name || 'someone');
    banner.hidden = false;
    banner.innerHTML =
      '<div class="doorbell-banner-text"><i class="doorbell-banner-dot" aria-hidden="true"></i><span>' + esc(text) + '</span></div>' +
      '<div class="doorbell-banner-acts">' +
      (bell.from ? '<button type="button" class="btn btn-sm" data-bell="wave-back" data-to="' + esc(bell.from) + '">Wave back</button>' : '') +
      '<button type="button" class="btn btn-sm" data-bell="join-parlour">Open Shared Parlour</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-bell="dismiss">Dismiss</button></div>';
  }

  function renderArrivalBanner(code) {
    if (!banner || !code) return;
    banner.hidden = false;
    banner.innerHTML =
      '<div class="doorbell-banner-text"><i class="doorbell-banner-dot" aria-hidden="true"></i><span>You were invited to parlour <b>' + esc(code) + '</b>. Step straight in?</span></div>' +
      '<div class="doorbell-banner-acts">' +
      '<button type="button" class="btn btn-sm btn-primary" data-bell="accept-parlour" data-code="' + esc(code) + '">Enter parlour</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-bell="skip-parlour">Not now</button></div>';
  }

  function handleIncomingBell(evt) {
    if(!document.body.classList.contains('calm')) playPropFoley('bell');
    lastBell = evt;
    renderBanner(evt);
    const pet = state.pets.find(p => p.id === evt.petId) || state.pets[0];
    if (evt.kind === 'fuss' && pet) {
      reactTo(pet.id, 'fuss');
      showParticleOnPet(pet.id, 'Fussed!');
    } else if (evt.kind === 'treat' && pet) {
      reactTo(pet.id, 'feed');
      showParticleOnPet(pet.id, 'Biscuit!');
    } else if (evt.kind === 'help') {
      toast((evt.name || 'A friend') + ' offered a hand on your shelf.');
    }
  }

  function syncMyChannel() {
    if (channelOwner !== myId() || !isReady()) {
      channelOwner = myId();
      myChannel?.leave(); myChannel = null;
      currentShelf = null;
      if (lastBell) { lastBell = null; renderBanner(null); }
    }
    realtime?.syncEnvironment?.();
    if (!isReady() || !realtime) {
      if (myChannel) { myChannel.leave(); myChannel = null; }
      if (pingTimer !== null) { clearInterval(pingTimer); pingTimer = null; }
      return;
    }
    const uid = myId();
    if (!uid) return;
    if (!myChannel) {
      myChannel = realtime.joinChannel('doorbell:' + uid, {
        me: { name: state.pets[0]?.name || 'Host', colorIdx: 0 },
        onBroadcast: evt => { if (evt.type === 'doorbell') pollBell(); },
        onFallbackPoll: pollBell
      });
    }
    if (pingTimer === null) {
      pollBell();
      pingTimer = setInterval(pollBell, 12000);
    }
  }
  document.addEventListener('visibilitychange',pollBell);

  function paintVisitStrip() {
    const slot = document.querySelector('#friendsSheet .lv-visit-slot[data-lv-host="' + CSS.escape(visitingHostId) + '"]');
    if (!slot || !visitingHostId) return;
    const win = sharedLive.state().windows.find(w => w.userId === visitingHostId);
    const online = !!win?.online;
    const dnd = !!win?.dnd;
    const alertKind = win?.alertKind || '';
    if (dnd) {
      slot.innerHTML = '<div class="lv-visit-strip"><span class="hint">They have Do not disturb on right now.</span></div>';
      return;
    }
    slot.innerHTML =
      '<div class="lv-visit-strip"><span><b>' + (online ? 'In the room right now' : 'Quiet shelf') + '</b>' +
      (alertKind ? ' · needs a hand (' + esc(alertKind) + ')' : '') + '</span>' +
      '<div class="lv-visit-strip-acts">' +
      '<button type="button" class="btn btn-sm" data-lv-bell="ring">Ring doorbell</button>' +
      '<button type="button" class="btn btn-sm" data-lv-bell="fuss">Fuss live</button>' +
      '<button type="button" class="btn btn-sm" data-lv-bell="treat">Toss treat</button>' +
      (alertKind ? '<button type="button" class="btn btn-sm btn-primary" data-lv-bell="help">Help out</button>' : '') +
      '</div></div>';
  }

  window.addEventListener('shelflife:visiting-shelf', e => {
    const hostId = e.detail?.hostId || '';
    const changed = hostId !== visitingHostId;
    visitingHostName = e.detail?.hostName || 'Friend';
    visitingPetId = e.detail?.petId || '';
    if (!changed) {
      if (hostId) requestAnimationFrame(paintVisitStrip);
      return;
    }
    visitingHostId = hostId;
    if (!hostId || !isReady()) return;
    requestAnimationFrame(paintVisitStrip);
  });

  document.addEventListener('click', async e => {
    const lvBtn = e.target.closest?.('[data-lv-bell]');
    if (lvBtn && visitingHostId) {
      const kind = lvBtn.dataset.lvBell;
      try {
        await sharedLive.ringDoorbell(visitingHostId, kind, visitingPetId);
        toast(kind === 'ring' ? 'Rang ' + visitingHostName + '’s parlour bell.'
          : kind === 'fuss' ? 'Fussed their resident live.'
          : kind === 'treat' ? 'Tossed a biscuit toward their bowl.'
          : 'Offered a hand with their trouble.');
      } catch (err) {
        toast(err?.message || 'Could not ring their bell right now.');
      }
      return;
    }
    const bellBtn = e.target.closest?.('[data-bell]');
    if (!bellBtn) return;
    const act = bellBtn.dataset.bell;
    if (act === 'dismiss') { lastBell = null; renderBanner(null); return; }
    if (act === 'join-parlour') {
      lastBell = null;
      renderBanner(null);
      window.dispatchEvent(new CustomEvent('shelflife:open-shared-shelf'));
      return;
    }
    if (act === 'wave-back') {
      const to = bellBtn.dataset.to;
      try {
        await sharedLive.ringDoorbell(to, 'wave-back', '');
        toast('Waved back.');
      } catch (err) { toast(err?.message || 'Could not wave back.'); }
      lastBell = null;
      renderBanner(null);
      return;
    }
    if (act === 'skip-parlour') {
      arrivalCode = '';
      cloud.setMeta({ parlourArrival: undefined });
      renderBanner(null);
      return;
    }
    if (act === 'accept-parlour') {
      const code = cleanCode(bellBtn.dataset.code || arrivalCode);
      if (!code) return;
      try {
        if (!cloud.signedIn()) await cloud.signInAnonymously();
        social.optIn();
        syncMyChannel();
        const joined = await sharedLive.joinByCode(code);
        arrivalCode = '';
        cloud.setMeta({ parlourArrival: undefined });
        renderBanner(null);
        if (joined?.kind === 'shelf' && joined.shelf) {
          window.dispatchEvent(new CustomEvent('shelflife:open-shared-shelf', { detail: { shelfId: joined.shelf.id } }));
          toast('Entered ' + formatParlourName(joined.shelf.nameA, joined.shelf.nameB) + '.');
        } else if (joined?.kind === 'lobby' && joined.lobby) {
          window.dispatchEvent(new CustomEvent('shelflife:live-play', { detail: { lobby: joined.lobby } }));
        }
        refreshFriends();
      } catch (err) {
        toast(err?.message || 'Could not enter that parlour.');
      }
    }
  });

  // Register the "Candlelit Street of Windows" at the top of Friends home.
  registerFriendsSection({
    id: 'street-windows',
    where: 'home',
    order: 4,
    render(ctx) {
      if (!sharedLive.ready()) return '';
      const ov = sharedLive.state();
      const friends = ctx.friends?.() || [];
      const winMap = new Map((ov.windows || []).map(w => [w.userId, w]));
      const sharedCount = (ov.shelves || []).length;
      const bay = '<button type="button" class="parlour-window is-bay is-online" data-sx="open-shared">' +
        '<span class="parlour-window-glass" aria-hidden="true"></span>' +
        '<b>Shared</b><small>' + (sharedCount ? sharedCount + ' parlour' + (sharedCount === 1 ? '' : 's') : 'Open room') + '</small></button>';
      const invitations = (ov.invites || []).map(i=>'<button type="button" class="btn btn-sm" data-sx="accept-room" data-code="'+esc(i.code)+'">Join '+esc(i.name)+' in '+esc(formatParlourName(i.nameA,i.nameB))+'</button>').join('');
      const items = friends.slice(0, 12).map(f => {
        const w = winMap.get(f.userId);
        const cls = w?.alertKind ? 'is-alert' : (w?.online ? 'is-online' : 'is-shuttered');
        const label = w?.dnd ? 'DND' : w?.alertKind ? w.alertKind : w?.online ? (w.inParlour ? 'In parlour' : 'Lit') : 'Dark';
        return '<button type="button" class="parlour-window ' + cls + '" data-sx="open-window" data-user="' + esc(f.userId) + '">' +
          (w?.online || w?.alertKind ? '<i class="parlour-window-dot" aria-hidden="true"></i>' : '') +
          '<span class="parlour-window-glass" aria-hidden="true"></span>' +
          '<b>' + esc(f.name || 'Friend') + '</b><small>' + esc(label) + '</small></button>';
      }).join('');
      return invitations + '<section class="street-windows" aria-labelledby="streetWindowsTitle">' +
        '<div class="street-windows-head"><h3 id="streetWindowsTitle">Street of Windows</h3>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-sx="refresh-windows">Look outside</button></div>' +
        '<div class="street-windows-row">' + bay + items + '</div></section>';
    },
    onClick(action, el, ctx) {
      if (action === 'accept-room') {
        ctx.act(async current=>{
          const join=await sharedLive.joinByCode(el.dataset.code);
          if (!current() || !join?.shelf) return;
          ctx.close();
          window.dispatchEvent(new CustomEvent('shelflife:open-shared-shelf',{detail:{shelfId:join.shelf.id}}));
        });
      } else if (action === 'open-shared') {
        ctx.close?.();
        window.dispatchEvent(new CustomEvent('shelflife:open-shared-shelf'));
      } else if (action === 'open-window') {
        const f = ctx.friend?.(el.dataset.user);
        if (f) ctx.visitShelf?.(f);
      } else if (action === 'refresh-windows') {
        ctx.act?.(async current => {
          await sharedLive.loadOverview();
          if (current()) ctx.refresh?.();
        });
      }
    }
  });

  // Handle ?parlour=<code> deep link once at boot (strips URL cleanly).
  try {
    const url = new URL(window.location.href);
    const param = cleanCode(url.searchParams.get('parlour') || '');
    if (param) {
      url.searchParams.delete('parlour');
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      cloud.setMeta({ parlourArrival: param });
    }
  } catch { /* ignore malformed URLs */ }
  arrivalCode = cleanCode(cloud.meta()?.parlourArrival || '');
  if (arrivalCode) setTimeout(() => renderArrivalBanner(arrivalCode), 0);

  social.subscribe(syncMyChannel);
  postbox?.subscribe?.(syncMyChannel);
  sharedLive.subscribe(() => { if (visitingHostId) paintVisitStrip(); });
  syncMyChannel();
  return { refresh: syncMyChannel, showArrival: renderArrivalBanner };
}
