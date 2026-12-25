// Live Synchronous 2-Player Playroom Modes:
//   1. Two-Medium Live Séance (Co-op Relay & Sudden-Death Versus)
//   2. Live Shelf Court & Spectator Jury Box (up to 4 jurors + Ratings Needle)
//   3. Joint 2-Owner Expeditions (3-stop trail voting for duo curios)
import { esc } from '../esc.js';
import { renderPetSprite } from '../art/sprite.js';
import { registerFriendAction, registerFriendsSection } from './social-registry.js';
import { LIVE_COURT_CLUES, JURY_REACTIONS, JOINT_TRAIL_STOPS, DUO_CURIO_IDS } from '../content/parlour-live.js';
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
  let shotTimer = 20;
  let clockId = null;

  const myId = () => cloud.userId() || '';
  const isReady = () => !!(cloud.configured && social.active());
  const isOpen = () => veil.classList.contains('open');

  function stopClock() {
    if (clockId !== null) { clearInterval(clockId); clockId = null; }
  }
  function startClock() {
    stopClock();
    shotTimer = 20;
    if (lobby?.mode === 'court_live' && lobby.status !== 'finished') {
      clockId = setInterval(() => {
        if (!isOpen() || lobby?.status === 'finished') { stopClock(); return; }
        shotTimer = shotTimer > 1 ? shotTimer - 1 : 20;
        const el = sheet.querySelector('[data-lp-clock]');
        if (el) el.textContent = shotTimer + 's';
      }, 1000);
    }
  }
  function leaveChannel() {
    stopClock();
    if (channel) { channel.leave(); channel = null; }
  }

  function joinChannel(target) {
    leaveChannel();
    if (!target || !realtime || !isReady()) return;
    channel = realtime.joinChannel('lobby:' + target.id, {
      me: { name: state.pets[0]?.name || 'Player', colorIdx: target.hostId === myId() ? 0 : 1 },
      onBroadcast: evt => {
        if (evt.type !== 'play' || evt.lobbyId !== lobby?.id) return;
        if (evt.action === 'candle' && evt.value >= 0 && evt.value <= 3) flashCandle(evt.value);
        sharedLive.getLobby(target.id).then(next => {
          if (next && isOpen() && lobby?.id === next.id) { lobby = next; render(); }
        }).catch(() => {});
      },
      onFallbackPoll: () => {
        if (isOpen() && lobby?.id === target.id) {
          sharedLive.getLobby(target.id).then(next => {
            if (next && isOpen() && lobby?.id === next.id && next.rev !== lobby.rev) { lobby = next; render(); }
          }).catch(() => {});
        }
      }
    });
    startClock();
  }

  function flashCandle(idx) {
    litCandle = idx;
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

  function render() {
    if (!isOpen()) return;
    if (!lobby) {
      const pet = state.pets.find(p => p.id === selectedPetId) || state.pets[0];
      selectedPetId = pet?.id || '';
      const lobbies = sharedLive.state().lobbies || [];
      sheet.innerHTML =
        '<div class="sheet-head"><div><span class="eyebrow">Play together live</span><h2>Live with friends</h2></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-lp="close">Close</button></div>' +
        '<div class="lp-hub">' +
        (state.pets.length ? '<div class="fr-row"><label class="sr-only" for="lpPet">Your resident</label><select id="lpPet" class="fr-input" data-lp-pet>' +
          state.pets.map(p => '<option value="' + esc(p.id) + '"' + (p.id === selectedPetId ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select></div>'
          : '<p class="hint">Welcome a resident first to host a live table.</p>') +
        '<div class="lp-modes">' +
        '<button type="button" class="lp-mode-card" data-lp="open" data-mode="seance_coop"' + (pet ? '' : ' disabled') + '><small>Co-op Relay</small><b>Live Séance</b><span>Alternate odd and even candles together across one shared sequence.</span></button>' +
        '<button type="button" class="lp-mode-card" data-lp="open" data-mode="seance_vs"' + (pet ? '' : ' disabled') + '><small>Versus</small><b>Séance Duel</b><span>Match spirit chords live until one medium misses.</span></button>' +
        '<button type="button" class="lp-mode-card" data-lp="open" data-mode="court_live"' + (pet ? '' : ' disabled') + '><small>2 + 4 Jury</small><b>Live Shelf Court</b><span>Trade clue polaroids and objections while up to 4 friends vote from the Jury Box.</span></button>' +
        '<button type="button" class="lp-mode-card" data-lp="open" data-mode="outing_joint"' + (pet ? '' : ' disabled') + '><small>Duo Trail</small><b>Joint Expedition</b><span>Bring one resident each down a 3-stop trail for duo curios.</span></button>' +
        '</div>' +
        '<form class="fr-row" data-lp-join-form><input class="fr-input fr-code-input" name="code" maxlength="12" placeholder="ROOM CODE" aria-label="Join live room by code"><button type="submit" class="btn">Join table</button></form>' +
        (lobbies.length ? '<div class="lp-lobbies"><h3>Open tables</h3>' + lobbies.slice(0, 6).map(x =>
          '<div class="lp-lobby-row"><span><b>' + esc(MODE_LABELS[x.mode] || x.mode) + '</b> · ' + esc(x.hostName) + ' (' + esc(x.status) + ')</span>' +
          '<div class="fr-actions"><button type="button" class="btn btn-sm" data-lp="join" data-id="' + esc(x.id) + '" data-role="guest">Join</button>' +
          (x.mode === 'court_live' && x.hostId !== myId() && x.guestId !== myId() ? '<button type="button" class="btn btn-sm btn-ghost" data-lp="join" data-id="' + esc(x.id) + '" data-role="jury">Jury Box</button>' : '') +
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
      (lobby.mode === 'court_live' ? '<span class="lp-cam-badge">' + esc(CAM_LABEL[st.camera] || CAM_LABEL.wide) + '</span><span data-lp-clock>' + shotTimer + 's</span>' : '<span>Round ' + st.round + '</span>') +
      '</div>' +
      '<div class="lp-players">' +
      '<div class="lp-actor' + (st.turn === 'host' && !isFinished ? ' is-turn' : '') + '"><div data-lp-host-art></div><b>' + esc(lobby.hostPet?.name || 'Host') + '</b><small>' + esc(lobby.hostName) + (lobby.mode === 'seance_vs' ? ' · ' + st.hostScore : '') + '</small></div>' +
      '<span class="lp-vs">' + (lobby.mode === 'seance_coop' ? '+' : 'VS') + '</span>' +
      '<div class="lp-actor' + (st.turn === 'guest' && !isFinished ? ' is-turn' : '') + '"><div data-lp-guest-art></div><b>' + esc(lobby.guestPet?.name || 'Waiting…') + '</b><small>' + esc(lobby.guestName || 'Open seat') + (lobby.mode === 'seance_vs' ? ' · ' + st.guestScore : '') + '</small></div>' +
      '</div>';

    if (lobby.mode === 'seance_coop' || lobby.mode === 'seance_vs') {
      const targetIdx = st.notes[Math.min(st.step, st.notes.length - 1)] ?? 0;
      body += '<p class="hint" style="margin:0;text-align:center">' + (isFinished
        ? (st.winner === 'both' ? 'Both mediums held the unbroken chain!' : 'Winner: ' + esc(st.winner === 'host' ? lobby.hostName : (lobby.guestName || 'Guest')))
        : (lobby.mode === 'seance_coop'
          ? 'Shared sequence: ' + st.notes.map((n, i) => i === st.step ? '<b>[' + CANDLES[n].label + ']</b>' : CANDLES[n].label).join(' · ')
          : 'Tap the next spirit chord: <b>' + CANDLES[targetIdx].label + '</b>')) + '</p>';
      body += '<div class="lp-candles">' + CANDLES.map((c, idx) =>
        '<button type="button" class="lp-candle' + (litCandle === idx ? ' is-lit' : '') + '" style="--c:' + c.color + '" data-lp="candle" data-lp-candle="' + idx + '" data-val="' + idx + '"' + (isFinished || role === 'jury' || role === 'visitor' ? ' disabled' : '') + '><i></i><span>' + c.label + '</span></button>'
      ).join('') + '</div>';
    } else if (lobby.mode === 'court_live') {
      body += '<div class="lp-ratings"><div class="lp-meta"><span>TV Ratings Needle</span><b>' + st.ratings + '%</b></div><div class="lp-ratings-bar"><b style="width:' + st.ratings + '%"></b></div></div>';
      if (st.clues.length) {
        body += '<div class="lp-clues">' + st.clues.map(c => {
          const def = LIVE_COURT_CLUES[c.clue] || LIVE_COURT_CLUES[0];
          return '<div class="lp-clue"><b>' + esc(def.title) + '</b><br>' + esc(def.line) + '</div>';
        }).join('') + '</div>';
      }
      if (!isFinished && (role === 'host' || role === 'guest')) {
        const nextClue = st.clues.length % LIVE_COURT_CLUES.length;
        body += '<div class="fr-actions">' +
          '<button type="button" class="btn btn-sm" data-lp="clue" data-val="' + nextClue + '">Present clue</button>' +
          '<button type="button" class="btn btn-sm" data-lp="object">OBJECT!</button>' +
          '<button type="button" class="btn btn-sm btn-primary" data-lp="verdict">Call verdict</button></div>';
      }
      body += '<div class="lp-jury-box"><div class="lp-meta"><b>Jury Box (' + lobby.jury.length + '/4)</b>' +
        (role === 'visitor' && lobby.jury.length < 4 ? '<button type="button" class="btn btn-sm" data-lp="join" data-id="' + esc(lobby.id) + '" data-role="jury">Take a seat</button>' : '') + '</div>' +
        '<div class="lp-jury-seats">' + (lobby.jury.length ? lobby.jury.map(j => '<span class="lp-juror">' + esc(j.name) + (j.vote ? ' · ' + esc(j.vote) : '') + '</span>').join('') : '<span class="hint">Open for up to 4 friends to react and vote.</span>') + '</div>' +
        (!isFinished ? '<div class="fr-actions">' + Object.values(JURY_REACTIONS).map(r => '<button type="button" class="btn btn-sm btn-ghost" data-lp="jury-react" data-react="' + r.id + '">' + esc(r.label) + '</button>').join('') +
          (role === 'jury' ? '<button type="button" class="btn btn-sm" data-lp="jury-vote" data-val="1">Vote Plaintiff</button><button type="button" class="btn btn-sm" data-lp="jury-vote" data-val="2">Vote Defendant</button>' : '') + '</div>' : '') + '</div>';
    } else if (lobby.mode === 'outing_joint') {
      const stopIdx = Math.min(2, st.stop);
      const stopDef = JOINT_TRAIL_STOPS[stopIdx];
      body += '<div class="lp-trail"><div class="lp-stops">' + JOINT_TRAIL_STOPS.map((s, i) =>
        '<div class="lp-stop' + (i < st.stop ? ' is-done' : i === st.stop ? ' is-now' : '') + '"><b>' + (i + 1) + '. ' + esc(s.title) + '</b><br><small>' + (i < st.stop ? 'Cleared' : i === st.stop ? 'Current stop' : 'Ahead') + '</small></div>'
      ).join('') + '</div>';
      if (!isFinished) {
        const myVote = role === 'host' ? st.votes.host : st.votes.guest;
        body += '<p class="hint" style="margin:0">' + esc(stopDef.blurb) + (myVote !== undefined ? ' · Your vote is sealed.' : '') + '</p><div class="lp-choices">' +
          stopDef.choices.map((ch, idx) => '<button type="button" class="btn btn-sm" data-lp="vote" data-val="' + idx + '"' + (role === 'jury' || role === 'visitor' ? ' disabled' : '') + '>' + esc(ch.label) + ' <small>(' + ch.stat + ')</small></button>').join('') + '</div>';
      }
      body += '</div>';
    }

    if (isFinished) {
      const curioId = lobby.mode === 'outing_joint' ? DUO_CURIO_IDS[st.curioIdx] : '';
      const curioName = curioId ? (CURIO_BY_ID[curioId]?.name || curioId) : '';
      body += '<div class="lp-outcome"><span><b>Finished!</b> ' + (st.winner ? 'Result: ' + esc(st.winner) + '. ' : '') + (curioName ? 'Found duo curio: ' + esc(curioName) + '.' : '') + '</span>' +
        (!claimed && (role === 'host' || role === 'guest' || role === 'jury')
          ? '<button type="button" class="btn btn-sm btn-primary" data-lp="claim">Claim reward</button>'
          : '<span class="hint">Reward claimed</span>') + '</div>';
    }
    body += '<div class="fr-actions"><button type="button" class="btn btn-ghost btn-sm" data-lp="hub">Back to tables</button></div></div>';
    sheet.innerHTML = header + body;
    renderSprites();
  }

  function open(detail = {}) {
    if (!isReady()) { toast('Open Friends first to play live.'); return; }
    friendTarget = detail.friendId || '';
    lobby = detail.lobby || null;
    veil.classList.add('open');
    render();
    if (lobby) joinChannel(lobby);
    else sharedLive.loadOverview().then(() => { if (isOpen() && !lobby) render(); }).catch(() => {});
  }
  function close() {
    leaveChannel();
    veil.classList.remove('open');
    lobby = null;
  }

  sheet.addEventListener('change', e => {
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
    try {
      if (act === 'close') close();
      else if (act === 'hub') { leaveChannel(); lobby = null; render(); }
      else if (act === 'copy') {
        try { await navigator.clipboard.writeText(btn.dataset.url); toast('Invite link copied.'); }
        catch { toast('Room code: ' + (lobby?.inviteCode || '')); }
      } else if (act === 'open') {
        const pet = state.pets.find(p => p.id === selectedPetId) || state.pets[0];
        if (!pet) return;
        lobby = await sharedLive.openLobby({ mode: btn.dataset.mode, pet, friendId: friendTarget || null, seed: Math.floor(Math.random() * 99999) });
        joinChannel(lobby);
        render();
      } else if (act === 'join') {
        const role = btn.dataset.role || 'guest';
        const pet = state.pets.find(p => p.id === selectedPetId) || state.pets[0];
        lobby = await sharedLive.joinLobby(btn.dataset.id, role, role === 'guest' ? pet : null);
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
        channel?.broadcast({ type: 'play', lobbyId: lobby.id, mode: lobby.mode, action: 'vote', value: Number(btn.dataset.val), rev: lobby.rev });
        render();
      } else if (act === 'verdict' && lobby) {
        lobby = await sharedLive.stepLobby(lobby.id, 'verdict', 0);
        channel?.broadcast({ type: 'play', lobbyId: lobby.id, mode: lobby.mode, action: 'verdict', rev: lobby.rev });
        render();
      } else if (act === 'vote' && lobby) {
        lobby = await sharedLive.stepLobby(lobby.id, 'vote', Number(btn.dataset.val));
        channel?.broadcast({ type: 'play', lobbyId: lobby.id, mode: lobby.mode, action: 'vote', value: Number(btn.dataset.val), rev: lobby.rev });
        render();
      } else if (act === 'claim' && lobby) {
        const res = await sharedLive.claimLobby(lobby.id);
        if (res.claimed) {
          const out = applyLobbyReward(state, res.lobbyId, res.souls, res.curioIdx);
          if (out.applied) {
            save();
            renderAll(state);
            toast('Claimed +' + res.souls + ' souls' + (out.curioId ? ' and ' + (CURIO_BY_ID[out.curioId]?.name || out.curioId) + '!' : '.'));
          }
          if (!lobby.claimedBy.includes(myId())) lobby.claimedBy.push(myId());
        }
        render();
      }
    } catch (err) { toast(err?.message || 'Could not update the live table.'); }
  });
  veil.addEventListener('click', e => { if (e.target === veil) close(); });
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
