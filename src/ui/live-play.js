// Live Synchronous 2-Player Playroom Modes:
//   1. Two-Medium Live Séance (Co-op Relay & Sudden-Death Versus)
//   2. Live Shelf Court & Spectator Jury Box (up to 4 jurors + Ratings Needle)
//   3. Joint 2-Owner Expeditions (3-stop trail voting for duo curios)
import { playPropFoley } from '../audio/sound.js';
import { esc } from '../esc.js';
import { renderPetSprite } from '../art/sprite.js';
import { registerFriendAction, registerFriendsSection } from './social-registry.js';
import { caseForSeed, LAWSUIT, lawsuitSeed, JURY_REACTIONS, JOINT_TRAIL_STOPS, DUO_CURIO_IDS } from '../content/parlour-live.js';
import { CURIO_BY_ID } from '../engine/mayhem.js';
import { applyLobbyReward } from '../cloud/shared-shelf.js';
import { PLAY_URL } from '../backup.js';
import { toast } from './toast.js';

const MODE_LABELS = {
  seance_coop: 'Two-Medium Séance (Co-op)',
  seance_vs: 'Two-Medium Séance (Versus)',
  court_live: 'Live Shelf Court',
  outing_joint: 'Joint Expedition'
};
const CANDLES = [
  { label: 'Bone', color: '#F6C46A' },
  { label: 'Red Wax', color: '#F49AC2' },
  { label: 'Tallow', color: '#8AE6C7' },
  { label: 'Iron', color: '#B79CFF' }
];
const CAM_LABEL = {
  wide: 'CAM 1 · WIDE',
  'closeup-p': 'CAM 2 · PLAINTIFF',
  'closeup-d': 'CAM 3 · DEFENDANT',
  'jury-pan': 'CAM 4 · JURY BOX',
  bench: 'CAM 5 · BENCH'
};

export function initLivePlay({ state, cloud, social, realtime, sharedLive, save, renderAll }) {
  const veil = document.getElementById('livePlayVeil');
  const sheet = document.getElementById('livePlaySheet');
  if (!veil || !sheet || !cloud || !social || !sharedLive) return null;

  let lobby = null;
  let channel = null;
  let friendTarget = '';
  let selectedPetId = '';
  let litCandle = -1;
  let pollId = null, clockId = null, pending = false, refreshing = false;
  let sessionOwner = '';
  const myId = () => cloud.userId() || '';
  const isReady = () => !!(cloud.configured && social.active());
  const isOpen = () => veil.classList.contains('open');

  function leaveChannel() {
    clearInterval(clockId);
    clearInterval(pollId);
    if (channel) { channel.leave(); channel = null; }
  }

  async function refreshTable(){
    if (!lobby || pending || refreshing || !isOpen() || document.hidden || !isReady()) return;
    const id=lobby.id;
    refreshing=true;
    try {
      const next=await sharedLive.getLobby(id);
      if (!pending && next && lobby?.id===id && next.rev>lobby.rev) {
        lobby=next;
        render();
      }
    } catch (err) {
      if (lobby?.id===id && ['not_allowed','not_found','blocked'].includes(err?.code)) {
        open(); toast('This table has closed.');
      }
    } finally { refreshing=false; }
  }

  function joinChannel(target) {
    leaveChannel();
    if (!target || !isReady()) return;
    channel = realtime?.joinChannel('lobby:' + target.id, {
      onBroadcast: evt => {
        if (evt.type !== 'play' || evt.lobbyId !== lobby?.id) return;
        if (evt.action === 'candle' && evt.value >= 0 && evt.value <= 3) flashCandle(evt.value);
        refreshTable();
      },
      onFallbackPoll: refreshTable
    });
    // A join or the final move can precede the WebSocket subscription.
    pollId = setInterval(()=>{ if(lobby?.status!=='finished') refreshTable(); },4000);
    clockId = setInterval(()=>{
      const clock=sheet.querySelector('[data-lp-clock]');
      if (clock && lobby) clock.textContent = Math.max(0,Math.ceil((lobby.state.deadline-Date.now())/1000))+'s';
    },1000);
  }

  document.addEventListener('visibilitychange', refreshTable);
  cloud.subscribe?.(()=>{ if (isOpen() && myId()!==sessionOwner) close(); });
  window.addEventListener('shelflife:state-replacing',close);

  function flashCandle(idx) {
    litCandle = idx;
    if (!document.body.classList.contains('calm')) playPropFoley('candle');
    const btn = sheet.querySelector('[data-lp-candle="' + idx + '"]');
    if (btn) {
      btn.classList.add('is-lit');
      setTimeout(() => { if (litCandle === idx) litCandle = -1; btn.classList.remove('is-lit'); }, 450);
    }
  }

  function roleOf(l) {
    const uid = myId();
    if (l.hostId === uid) return 'host';
    if (l.guestId === uid) return 'guest';
    if (l.jury.some(j => j.userId === uid)) return 'jury';
    return 'visitor';
  }

  function renderSprites() {
    if (!lobby) return;
    const h = sheet.querySelector('[data-lp-host-art]');
    const g = sheet.querySelector('[data-lp-guest-art]');
    if (h && lobby.hostPet) h.appendChild(renderPetSprite(lobby.hostPet));
    if (g && lobby.guestPet) g.appendChild(renderPetSprite(lobby.guestPet));
  }

  function seatButtons(x,pet){
    const attr=' data-id="'+esc(x.id)+'"';
    if(roleOf(x)!=='visitor') return '<button class="btn btn-sm" data-lp="resume"'+attr+'>'+(x.status==='finished'?'Results':'Resume')+'</button>';
    const guest=x.status==='open' && pet ? '<button class="btn btn-sm btn-primary" data-lp="join" data-role="guest"'+attr+'>Join as player</button>' : '';
    const jury=x.mode==='court_live' && !x.reserved && x.jury.length<4 && ['open','active'].includes(x.status)
      ? '<button class="btn btn-sm" data-lp="join" data-role="jury"'+attr+'>Jury Box</button>' : '';
    return guest+jury || (pet ? 'No open seats' : 'Welcome a resident to play.');
  }

  function render() {
    if (!isOpen()) return;
    if (!lobby) {
      const pet = state.pets.find(p => p.id === selectedPetId) || state.pets[0];
      selectedPetId = pet?.id || '';
      const lobbies = sharedLive.state().lobbies || [];
      if (!sharedLive.serverReady()) {
        sheet.innerHTML='<div class="sheet-head"><h2>Live tables are resting</h2><button class="btn" data-lp="close">Close</button></div><p>Try again in a minute. Solo games are still available.</p>';
        return;
      }
      sheet.innerHTML =
        '<div class="sheet-head"><div><span class="eyebrow">Play together live</span><h2>Live with friends</h2></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-lp="close">Close</button></div>' +
        '<div class="lp-hub">' +
        (state.pets.length ? '<div class="fr-row"><label class="sr-only" for="lpPet">Your resident</label><select id="lpPet" class="fr-input" data-lp-pet>' +
          state.pets.map(p => '<option value="' + esc(p.id) + '"' + (p.id === selectedPetId ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select></div>'
          : '<p class="hint">Welcome a resident first to host a live table.</p>') +
        (friendTarget ? '<p class="hint">The second seat is reserved for your selected friend.</p>' : '') +
        '<div class="lp-modes">' +
        '<button type="button" class="lp-mode-card" data-lp="open" data-mode="seance_coop"' + (pet ? '' : ' disabled') + '><small>Co-op Relay</small><b>Live Séance</b><span>Alternate odd and even candles together across one shared sequence.</span></button>' +
        '<button type="button" class="lp-mode-card" data-lp="open" data-mode="seance_vs"' + (pet ? '' : ' disabled') + '><small>Versus</small><b>Séance Duel</b><span>Take turns matching candles. One miss loses the duel. Survive twelve for a draw.</span></button>' +
        '<button type="button" class="lp-mode-card" data-lp="open" data-mode="court_live"' + (pet ? '' : ' disabled') + '><small>2 + 4 Jury</small><b>Live Shelf Court</b><span>Argue a case, challenge hearsay and let up to four jurors decide.</span></button>' +
        '<button type="button" class="lp-mode-card" data-lp="open" data-mode="outing_joint"' + (pet ? '' : ' disabled') + '><small>Duo Trail</small><b>Joint Expedition</b><span>Bring one resident each down a 3-stop trail for duo curios.</span></button>' +
        '</div>' +
        (pet?'<details class="lp-callout lp-draft"><summary>Draft a lawsuit</summary>'+
          LAWSUIT.map(([label,options],i)=>'<label>'+label+'<select class="fr-input" data-draft="'+i+'">'+options.map((option,index)=>'<option value="'+index+'">'+esc(option)+'</option>').join('')+'</select></label>').join('')+
          '<p role="status" data-plea>'+esc(caseForSeed(lawsuitSeed([])).charge)+'</p><button type="button" class="btn" data-lp="file" data-mode="court_live">Open this case</button></details>':'')+
        '<form class="fr-row" data-lp-join-form><input class="fr-input fr-code-input" name="code" maxlength="12" placeholder="ROOM CODE" aria-label="Join live room by code"><button type="submit" class="btn">Join table</button></form>' +
        (lobbies.length ? '<div class="lp-lobbies"><h3>Open tables</h3>' + lobbies.slice(0, 6).map(x =>
          '<div class="lp-lobby-row"><span><b>' + esc(MODE_LABELS[x.mode] || x.mode) + '</b> · ' + esc(x.hostName) + ' (' + esc(x.status) + ')</span>' +
          '<div class="fr-actions">' + seatButtons(x, pet) +
          '</div></div>').join('') + '</div>' : '') +
        '</div>';
      return;
    }

    const role = roleOf(lobby);
    const st = lobby.state;
    const isFinished = lobby.status === 'finished';
    const claimed = lobby.claimedBy.includes(myId()) || (state.sharedParlour?.claimedLobbies || []).includes(lobby.id);
    const url = PLAY_URL + '?parlour=' + encodeURIComponent(lobby.inviteCode);
    const header =
      '<div class="sheet-head"><div><span class="eyebrow">' + esc(MODE_LABELS[lobby.mode] || 'Live') + '</span><h2>' + esc(lobby.hostName) + (lobby.guestName ? ' &amp; ' + esc(lobby.guestName) : ' · Waiting') + '</h2></div>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-lp="close">Close</button></div>';

    let body = '<div class="lp-stage">' +
      '<div class="lp-meta"><span class="sp-code-pill">' + esc(lobby.inviteCode) + '</span>' +
      '<button type="button" class="btn btn-sm" data-lp="copy" data-url="' + esc(url) + '">Copy invite link</button>' +
      (lobby.mode === 'court_live' ? '<span class="lp-cam-badge">' + esc(CAM_LABEL[st.camera] || CAM_LABEL.wide) + '</span>' : '<span>Round ' + st.round + '</span>') +
      '</div>' +
      '<div class="lp-players">' +
      '<div class="lp-actor' + (st.turn === 'host' && !isFinished ? ' is-turn' : '') + '"><div data-lp-host-art></div><b>' + esc(lobby.hostPet?.name || 'Host') + '</b><small>' + esc(lobby.hostName) + (lobby.mode === 'seance_vs' ? ' · ' + st.hostScore : '') + '</small></div>' +
      '<span class="lp-vs">' + (lobby.mode === 'seance_coop' ? '+' : 'VS') + '</span>' +
      '<div class="lp-actor' + (st.turn === 'guest' && !isFinished ? ' is-turn' : '') + '"><div data-lp-guest-art></div><b>' + esc(lobby.guestPet?.name || 'Waiting…') + '</b><small>' + esc(lobby.guestName || 'Open seat') + (lobby.mode === 'seance_vs' ? ' · ' + st.guestScore : '') + '</small></div>' +
      '</div>';

    if (role==='visitor') {
      const pet=state.pets.find(p=>p.id===selectedPetId) || state.pets[0];
      body+='<div class="lp-callout"><strong>Choose your seat</strong><div class="fr-actions">'+seatButtons(lobby,pet)+'</div></div>';
    } else if (lobby.status==='open') {
      body+='<div class="lp-callout" role="status"><strong>Waiting for a second player</strong><p>'+
        (lobby.reserved?'The invited friend can find this table in Friends.':'Send the invite link or share the code above. Friends can also join from Play.')+
        ' The game starts automatically when they arrive.</p>'+
        (role==='host'?'<button class="btn btn-sm btn-ghost" data-lp="cancel">Cancel table</button>':'')+'</div>';
    } else if (lobby.mode === 'seance_coop' || lobby.mode === 'seance_vs') {
      if (!isFinished) body+='<div class="lp-callout" role="status"><strong>'+(role===st.turn?'Your turn':esc(st.turn==='host'?lobby.hostName:lobby.guestName)+' is playing')+'</strong> · '+
        (lobby.mode==='seance_coop'?'Round '+st.round+' of 3 · '+st.misses+' misses':'Duel · '+st.hostScore+' to '+st.guestScore+' · First miss loses')+'</div>';
      const targetIdx = st.notes[Math.min(st.step, st.notes.length - 1)] ?? 0;
      body += '<p class="hint" style="margin:0;text-align:center">' + (isFinished
        ? (st.winner === 'both' ? 'Both mediums held the unbroken chain!' : 'Winner: ' + esc(st.winner === 'host' ? lobby.hostName : (lobby.guestName || 'Guest')))
        : (lobby.mode === 'seance_coop'
          ? 'Shared sequence: ' + st.notes.map((n, i) => i === st.step ? '<b>[' + CANDLES[n].label + ']</b>' : CANDLES[n].label).join(' · ')
          : 'Tap the next spirit chord: <b>' + CANDLES[targetIdx].label + '</b>')) + '</p>';
      body += '<div class="lp-candles">' + CANDLES.map((c, idx) =>
        '<button type="button" class="lp-candle' + (litCandle === idx ? ' is-lit' : '') + '" style="--c:' + c.color + '" data-lp="candle" data-lp-candle="' + idx + '" aria-keyshortcuts="' + (idx+1) + '" data-val="' + idx + '"' + (isFinished || role !== st.turn ? ' disabled' : '') + '><i></i><span>' + (idx+1) + ' · ' + c.label + '</span></button>'
      ).join('') + '</div>';
    } else if (lobby.mode === 'court_live') {
      const file=caseForSeed(lobby.seed);
      const ready=st.clues.length===4;
      const side=role==='host'?'Plaintiff':'Defence';
      const last=st.clues.at(-1);
      const canObject=last && last.by!==role && !(role==='host'?st.hostObjected:st.guestObjected) && (!ready || Date.now()<st.deadline);
      body+='<div class="lp-callout"><small>LIVE SHELF COURT · '+st.ratings+'% audience rating</small><h3>'+esc(file.title)+'</h3><p>'+esc(file.charge)+'</p>'+
        '<b>'+esc(lobby.hostPet?.name || lobby.hostName)+'</b> brings the claim against <b>'+esc(lobby.guestPet?.name || lobby.guestName)+'</b>.</div>';
      body+='<div class="lp-clues">'+st.clues.map(c=>{
        const [title,line]=file.exhibits[c.clue];
        return '<div class="lp-clue"><small>'+(c.by==='host'?'Plaintiff':'Defence')+'</small><b>'+esc(title)+'</b>'+esc(line)+'</div>';
      }).join('')+'</div>';
      if(st.objection) body+='<p class="hint">Last objection '+st.objection+'. '+(st.objection==='sustained'?'Hearsay struck from the record.':'That evidence stands. A point to the other side.')+'</p>';
      if (!isFinished && role!=='jury') {
        body+='<div class="lp-callout" role="status"><strong>'+side+' · '+(ready?'Evidence complete':role===st.turn?'Choose an exhibit':'Waiting for the other side')+'</strong>';
        if(!ready && role===st.turn) {
          body+='<p>Present your strongest proof. Eyewitness records beat circumstantial clues. Hearsay can be challenged.</p><div class="lp-exhibits">'+file.exhibits.map(([title,line],i)=>
            (i<3)===(role==='host') && !st.clues.some(c=>c.clue===i) ? '<button type="button" class="lp-mode-card" data-lp="clue" data-val="'+i+'"><b>'+esc(title)+'</b><span>'+esc(line)+'</span></button>':'').join('')+'</div>';
        }
        if(canObject) body+='<button class="btn btn-sm" data-lp="object">Object to hearsay</button><small> Once per side. A wrong objection costs a point.</small>';
        if(ready) body+='<p>Jury majority decides. Ties go to the stronger evidence. A dead heat favours the defence.</p>'+
          (lobby.jury.length?'<p>Call after all votes or in <span data-lp-clock>'+Math.max(0,Math.ceil((st.deadline-Date.now())/1000))+'s</span>.</p>':'')+
          '<button class="btn btn-primary" data-lp="verdict">Call verdict</button>';
        body+='</div>';
      }
      body+='<div class="lp-jury-box"><b>Jury Box · '+lobby.jury.length+'/4</b><div class="lp-jury-seats">'+lobby.jury.map(j=>
        '<span class="lp-juror">'+esc(j.name)+(j.vote?' · '+esc(j.vote):'')+(j.reaction?' · '+esc(j.reaction):'')+'</span>').join('')+'</div>';
      if (role==='jury' && !isFinished) {
        body+='<div class="fr-actions">'+Object.values(JURY_REACTIONS).map(r=>'<button class="btn btn-sm" data-lp="jury-react" data-react="'+r.id+'">'+esc(r.label)+'</button>').join('')+'</div>'+
          (ready?'<p>Votes stay sealed until the ruling.</p><div class="fr-actions"><button class="btn" data-lp="jury-vote" data-val="1">Plaintiff</button><button class="btn" data-lp="jury-vote" data-val="2">Defence</button></div>':'<p>Hear all four exhibits before voting.</p>');
      }
      body+='</div>';
      if(isFinished) body+='<div class="lp-callout"><strong>Judgment for the '+(st.winner==='plaintiff'?'plaintiff':'defence')+'</strong><p>'+
        (st.basis==='jury'?'The jury reached a majority.':st.basis==='burden'?'The evidence was tied. The plaintiff did not prove the claim.':'The stronger evidence settled the case.')+' Evidence balance: '+Math.abs(st.lead)+(st.lead===0?' (tied)':st.lead>0?' for the plaintiff':' for the defence')+'.</p></div>';
    } else if (lobby.mode === 'outing_joint') {
      const stopIdx = Math.min(2, st.stop);
      const stopDef = JOINT_TRAIL_STOPS[stopIdx];
      body += '<div class="lp-trail"><div class="lp-stops">' + JOINT_TRAIL_STOPS.map((s, i) =>
        '<div class="lp-stop' + (i < st.stop ? ' is-done' : i === st.stop ? ' is-now' : '') + '"><b>' + (i + 1) + '. ' + esc(s.title) + '</b><br><small>' + (i < st.stop ? 'Cleared' : i === st.stop ? 'Current stop' : 'Ahead') + '</small></div>'
      ).join('') + '</div>';
      body+=st.stops.map(row=>{
        const stop=JOINT_TRAIL_STOPS[row.stop], match=row.choice===row.guestChoice;
        const a=stop.choices[row.choice], b=stop.choices[row.guestChoice];
        return '<div class="lp-clue"><b>'+esc(stop.title)+(match?' · In sync':' · Split decision')+'</b>'+esc(a.label)+' / '+esc(b.label)+'<p>'+esc(match?a.win:a.lose)+'</p></div>';
      }).join('');
      if (!isFinished) {
        const myVote = role === 'host' ? st.votes.host : st.votes.guest;
        body += '<p class="hint" style="margin:0">' + esc(stopDef.blurb) + (myVote !== undefined ? ' · Your vote is sealed.' : '') + '</p><div class="lp-choices">' +
          stopDef.choices.map((ch, idx) => '<button type="button" class="btn btn-sm" data-lp="vote" data-val="' + idx + '"' + (myVote !== undefined ? ' disabled' : '') + '>' + esc(ch.label) + ' <small>(' + ch.stat + ')</small></button>').join('') + '</div>';
      }
      body += '</div>';
    }

    if (isFinished && role!=='visitor') {
      const curioId = lobby.mode === 'outing_joint' ? DUO_CURIO_IDS[st.curioIdx] : '';
      const curioName = curioId ? (CURIO_BY_ID[curioId]?.name || curioId) : '';
      body += '<div class="lp-outcome"><span><b>Finished!</b> ' + (st.winner ? 'Result: ' + esc(st.winner) + '. ' : '') + (curioName ? 'Found duo curio: ' + esc(curioName) + '.' : '') + '</span>' +
        (!claimed && (role === 'host' || role === 'guest' || role === 'jury')
          ? '<button type="button" class="btn btn-sm btn-primary" data-lp="claim">Claim reward</button>'
          : '<span class="hint">Reward claimed</span>') + '</div>';
    }
    if (isFinished && lobby.guestId && (role==='host'||role==='guest')) {
      body += '<details class="lp-callout"><summary>Play again together</summary><p>Invite the same friend to a fresh table. Your result stays here.</p><div class="lp-choices">' +
        Object.entries(MODE_LABELS).map(([key,label])=>'<button type="button" class="btn" data-lp="rematch" data-mode="'+key+'">'+(key===lobby.mode?'Rematch · ':'')+esc(label)+'</button>').join('')+'</div></details>';
    }
    body += '<div class="fr-actions"><button type="button" class="btn btn-ghost btn-sm" data-lp="hub">Back to tables</button></div></div>';
    const previous = sheet.querySelector('[data-leave]');
    sheet.innerHTML = header + body;
    if (previous && !isFinished) sheet.querySelector('.sheet-head').after(previous);
    const turn = sheet.querySelector('.lp-meta, .lp-outcome');
    if (turn) turn.setAttribute('role','status');
    renderSprites();
  }

  function open(detail = {}) {
    if (!isReady()) { toast('Open Friends first to play live.'); return; }
    leaveChannel();
    sessionOwner = myId();
    selectedPetId = detail.petId || selectedPetId;
    friendTarget = detail.friendId || '';
    lobby = detail.lobby || null;
    veil.classList.add('open');
    render();
    if (lobby && roleOf(lobby)!=='visitor') { joinChannel(lobby); refreshTable(); }
    else sharedLive.loadOverview().then(() => { if (isOpen() && !lobby && !sheet.querySelector('.lp-draft[open],input:focus,select:focus') && !sheet.querySelector('[data-lp-join-form] input')?.value) render(); }).catch(() => {});
  }
  function requestClose(hub = false) {
    if (pending) return;
    if (lobby && lobby.status!=='finished' && roleOf(lobby)!=='visitor') {
      let bar = sheet.querySelector('[data-leave]');
      if (!bar) {
        bar=document.createElement('div');
        bar.className='lp-callout';
        bar.setAttribute('role','group');
        bar.setAttribute('aria-label','Leave live table?');
        bar.innerHTML='<p>Leave this table? Your friend may still be waiting. Rejoin from Live with friends.</p><button class="btn" data-lp="stay">Keep playing</button> <button class="btn" data-lp="leave">Leave table</button>';
        sheet.querySelector('.sheet-head').after(bar);
      }
      bar.dataset.leave = hub ? 'hub' : 'close';
      bar.querySelector('button').focus();
      return;
    }
    if (hub) open(); else close();
  }
  document.addEventListener('keydown', e => {
    if (!isOpen() || pending || e.repeat || e.isComposing || e.defaultPrevented || e.altKey || e.ctrlKey || e.shiftKey || e.metaKey ||
        !/^[1-4]$/.test(e.key) || sheet.querySelector('[data-leave]') || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    const btn=sheet.querySelector('[data-lp-candle="'+(Number(e.key)-1)+'"]:enabled');
    if (btn) { e.preventDefault(); btn.click(); }
  });
  function close() {
    leaveChannel();
    veil.classList.remove('open');
    lobby = null;
  }

  function draftSeed(){
    return lawsuitSeed(Array.from(sheet.querySelectorAll('[data-draft]'),el=>Number(el.value)));
  }
  sheet.addEventListener('change', e => {
    if (e.target.matches('[data-draft]')) sheet.querySelector('[data-plea]').textContent=caseForSeed(draftSeed()).charge;
    const sel = e.target.closest('[data-lp-pet]');
    if (sel) selectedPetId = sel.value;
  });
  sheet.addEventListener('submit', async e => {
    const form = e.target.closest('[data-lp-join-form]');
    if (!form) return;
    e.preventDefault();
    const code = form.querySelector('input')?.value || '';
    const pet = state.pets.find(p => p.id === selectedPetId) || state.pets[0];
    try {
      lobby = await sharedLive.joinLobby(code, 'guest', pet);
      joinChannel(lobby);
      render();
    } catch (err) { toast(err?.message || 'Could not join that room.'); }
  });
  sheet.addEventListener('click', async e => {
    const btn = e.target.closest('[data-lp]');
    if (!btn) return;
    const act = btn.dataset.lp;
    if (pending && act!=='close') return;
    if (act==='close'||act==='hub') { requestClose(act==='hub'); return; }
    if (act==='stay') { btn.parentElement.remove(); sheet.querySelector('[data-lp=close]').focus(); return; }
    if (act==='leave') { if (btn.parentElement.dataset.leave==='hub') open(); else close(); return; }
    pending=true;
    sheet.setAttribute('aria-busy','true');
    try {
      if (act === 'resume') open({lobby:await sharedLive.getLobby(btn.dataset.id)});
      else if (act === 'cancel' && lobby) { await sharedLive.stepLobby(lobby.id,'close'); open(); }
      else if (act === 'copy') {
        try { await navigator.clipboard.writeText(btn.dataset.url); toast('Invite link copied.'); }
        catch { toast('Room code: ' + (lobby?.inviteCode || '')); }
      } else if (act === 'open' || act === 'rematch' || act === 'file') {
        if (act==='rematch') friendTarget=lobby.hostId===myId()?lobby.guestId:lobby.hostId;
        const pet = state.pets.find(p => p.id === selectedPetId) || state.pets[0];
        if (!pet) return;
        lobby = await sharedLive.openLobby({ mode: btn.dataset.mode, pet, friendId: friendTarget || null, seed: act==='file'?draftSeed():Math.floor(Math.random() * 99999) });
        joinChannel(lobby);
        render();
      } else if (act === 'join') {
        const role = btn.dataset.role || 'guest';
        const pet = state.pets.find(p => p.id === selectedPetId) || state.pets[0];
        lobby = await sharedLive.joinLobby(lobby?.id===btn.dataset.id ? lobby.inviteCode : btn.dataset.id, role, role === 'guest' ? pet : null);
        joinChannel(lobby);
        render();
      } else if (act === 'candle' && lobby) {
        const val = Number(btn.dataset.val);
        flashCandle(val);
        lobby = await sharedLive.stepLobby(lobby.id, 'candle', val);
        channel?.broadcast({ type: 'play', lobbyId: lobby.id, mode: lobby.mode, action: 'candle', step: lobby.state.step, value: val, rev: lobby.rev });
        render();
      } else if (act === 'clue' && lobby) {
        const val = Number(btn.dataset.val);
        lobby = await sharedLive.stepLobby(lobby.id, 'clue', val);
        channel?.broadcast({ type: 'play', lobbyId: lobby.id, mode: lobby.mode, action: 'clue', value: val, rev: lobby.rev });
        render();
      } else if (act === 'object' && lobby) {
        lobby = await sharedLive.stepLobby(lobby.id, 'object', 0);
        channel?.broadcast({ type: 'play', lobbyId: lobby.id, mode: lobby.mode, action: 'object', rev: lobby.rev });
        render();
      } else if (act === 'jury-react' && lobby) {
        const react = btn.dataset.react;
        lobby = await sharedLive.stepLobby(lobby.id, 'jury', 0, react);
        channel?.broadcast({ type: 'play', lobbyId: lobby.id, mode: lobby.mode, action: 'jury', reaction: react, rev: lobby.rev });
        toast(JURY_REACTIONS[react]?.line || 'The jury stirs.');
        render();
      } else if (act === 'jury-vote' && lobby) {
        lobby = await sharedLive.stepLobby(lobby.id, 'jury', Number(btn.dataset.val), '');
        channel?.broadcast({ type: 'play', lobbyId: lobby.id, mode: lobby.mode, action: 'vote', rev: lobby.rev });
        render();
      } else if (act === 'verdict' && lobby) {
        lobby = await sharedLive.stepLobby(lobby.id, 'verdict', 0);
        channel?.broadcast({ type: 'play', lobbyId: lobby.id, mode: lobby.mode, action: 'verdict', rev: lobby.rev });
        render();
      } else if (act === 'vote' && lobby) {
        lobby = await sharedLive.stepLobby(lobby.id, 'vote', Number(btn.dataset.val));
        channel?.broadcast({ type: 'play', lobbyId: lobby.id, mode: lobby.mode, action: 'vote', rev: lobby.rev });
        render();
      } else if (act === 'claim' && lobby) {
        const res = await sharedLive.claimLobby(lobby.id);
        if (res.claimed && lobby?.id===res.lobbyId && myId()===sessionOwner) {
          const out = applyLobbyReward(state, res.lobbyId, res.souls, res.curioIdx);
          if (out.applied) {
            save();
            renderAll(state);
            toast('Claimed +' + res.souls + ' souls' + (out.curioId ? ' and ' + (CURIO_BY_ID[out.curioId]?.name || out.curioId) + '!' : '.'));
          }
        }
        if (lobby?.id===res.lobbyId && !lobby.claimedBy.includes(myId())) lobby.claimedBy.push(myId());
        render();
      }
    } catch (err) { toast(err?.message || 'Could not update the live table.'); }
    finally {
      pending=false;
      sheet.removeAttribute('aria-busy');
      if(!isOpen()) leaveChannel();
    }
  });
  veil.addEventListener('click', e => { if (e.target === veil) requestClose(); });
  window.addEventListener('shelflife:live-play', e => open(e.detail || {}));

  registerFriendAction({
    id: 'live-play',
    label: 'Play live together',
    order: 15,
    available: () => sharedLive.ready() ? true : false,
    run(friend, ctx) {
      ctx.close?.();
      open({ friendId: friend.userId });
    }
  });
  registerFriendsSection({
    id: 'live-lobbies',
    where: 'home',
    order: 18,
    render() {
      if (!sharedLive.ready()) return '';
      const lobbies = sharedLive.state().lobbies || [];
      if (!sharedLive.serverReady()) return '';
      if (!lobbies.length) return '';
      return '<section class="fr-lobbies" aria-labelledby="frLobbiesTitle"><h3 id="frLobbiesTitle">Open live tables</h3>' +
        lobbies.slice(0, 3).map(x => '<div class="lp-lobby-row"><span><b>' + esc(MODE_LABELS[x.mode] || x.mode) + '</b> · ' + esc(x.hostName) + '</span>' +
          '<button type="button" class="btn btn-sm" data-sx="open-lobby" data-id="' + esc(x.id) + '">Enter</button></div>').join('') + '</section>';
    },
    onClick(action, el, ctx) {
      if (action === 'open-lobby') {
        const target = sharedLive.state().lobbies.find(x => x.id === el.dataset.id);
        if (target) { ctx.close?.(); open({ lobby: target }); }
      }
    }
  });

  return { open, close };
}
