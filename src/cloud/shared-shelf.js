// Client wrapper for Shared Parlour shelves, presence windows, doorbells,
// and live two-player Playroom lobbies (supabase/migrations/0020_shared_shelves_and_live.sql).
// Every RPC reply passes through strict readers below. Inert until cloud is
// configured and social.active() is true.
import { CloudError } from './client.js';
import { cleanCode, cleanText, cleanUuid, readResident, residentSnapshot } from './social.js';
import { PROPS } from '../content/props.js';
import { DUO_CURIO_IDS, LIVE_MODES, JURY_REACTION_LIST } from '../content/parlour-live.js';
import { addSouls } from '../engine/mayhem.js';
import { mayhemState } from '../mayhem-state.js';
import { photograph } from '../album-state.js';
import { ROOMS } from '../content/decor.js';

const record = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, lo, hi, fallback = lo) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : fallback;
const time = v => { const t = typeof v === 'string' ? Date.parse(v) : (Number.isFinite(v) ? v : NaN); return Number.isFinite(t) && t > 0 ? t : 0; };
const SLUG = /^[a-z0-9-]{1,24}$/;
const ITEM_ID = /^[a-zA-Z0-9_-]{1,100}$/;
const slug = (v, fb = '') => typeof v === 'string' && SLUG.test(v) ? v : fb;
const roomOf = v => typeof v === 'string' && Object.hasOwn(ROOMS, v) ? v : 'aubergine';
const MODE_SET = new Set(LIVE_MODES);
const REACT_SET = new Set(JURY_REACTION_LIST);

export function sharedParlourState(state) {
  if (!state.sharedParlour || typeof state.sharedParlour !== 'object') {
    state.sharedParlour = { claimedVigils: [], claimedLobbies: [], activeShelfId: '' };
  }
  const sp = state.sharedParlour;
  if (!Array.isArray(sp.claimedVigils)) sp.claimedVigils = [];
  if (!Array.isArray(sp.claimedLobbies)) sp.claimedLobbies = [];
  if (typeof sp.activeShelfId !== 'string') sp.activeShelfId = '';
  return sp;
}

export function readSharedSlot(raw) {
  if (!record(raw)) return null;
  const slot = int(raw.slot, 0, 11, -1);
  const ownerId = cleanUuid(raw.owner_id);
  const kind = raw.item_kind === 'pet' || raw.item_kind === 'prop' ? raw.item_kind : '';
  const itemId = typeof raw.item_id === 'string' && ITEM_ID.test(raw.item_id) ? raw.item_id : '';
  if (slot < 0 || !ownerId || !kind || !itemId) return null;
  let payload = null;
  if (kind === 'pet') {
    payload = readResident(raw.payload);
    if (!payload) return null;
  } else {
    const propKind = typeof raw.payload?.kind === 'string' && Object.hasOwn(PROPS, raw.payload.kind) ? raw.payload.kind : '';
    if (!propKind) return null;
    payload = { id: itemId, kind: propKind };
  }
  return {
    slot,
    ownerId,
    ownerName: cleanText(raw.owner_name, 24) || 'Friend',
    kind,
    itemId,
    payload,
    food: int(raw.food, 0, 100, 72),
    fuss: int(raw.fuss, 0, 100, 72),
    clean: int(raw.clean, 0, 100, 72),
    propState: int(raw.prop_state, 0, 2, 0),
    caredAt: time(raw.cared_at)
  };
}

export function readVigil(raw) {
  if (!record(raw)) return null;
  const id = cleanUuid(raw.id);
  const shelfId = cleanUuid(raw.shelf_id);
  if (!id || !shelfId) return null;
  return {
    id,
    shelfId,
    firstUser: cleanUuid(raw.first_user) || '',
    secondUser: cleanUuid(raw.second_user) || '',
    souls: int(raw.souls, 1, 25, 8),
    claimedBy: Array.isArray(raw.claimed_by) ? raw.claimed_by.map(cleanUuid).filter(Boolean).slice(0, 6) : [],
    createdAt: time(raw.created_at)
  };
}

export function readSharedShelf(raw) {
  if (!record(raw)) return null;
  const id = cleanUuid(raw.id);
  const founder = cleanUuid(raw.founder);
  if (!id || !founder) return null;
  const members = (Array.isArray(raw.members) ? raw.members : []).slice(0, 6).map(m => {
    const userId = cleanUuid(m?.user_id);
    if (!userId) return null;
    return {
      userId,
      name: cleanText(m.name, 24) || 'Friend',
      role: m.role === 'founder' ? 'founder' : 'member',
      lastSeenAt: time(m.last_seen_at)
    };
  }).filter(Boolean);
  const slots = (Array.isArray(raw.slots) ? raw.slots : []).slice(0, 12).map(readSharedSlot).filter(Boolean);
  const vigils = (Array.isArray(raw.vigils) ? raw.vigils : []).slice(0, 8).map(readVigil).filter(Boolean);
  return {
    id,
    founder,
    covenId: cleanUuid(raw.coven_id) || '',
    nameA: slug(raw.name_a, 'velvet'),
    nameB: slug(raw.name_b, 'parlour'),
    inviteCode: cleanCode(raw.invite_code),
    roomDecor: roomOf(raw.room_decor),
    rev: Math.max(1, int(raw.rev, 1, 1e9, 1)),
    lastCareBy: cleanUuid(raw.last_care_by) || '',
    lastCareAt: time(raw.last_care_at),
    members,
    slots,
    vigils
  };
}

export function readWindow(raw) {
  if (!record(raw)) return null;
  const userId = cleanUuid(raw.user_id);
  if (!userId) return null;
  const alert = ['omen', 'emergency', 'hex', 'parlour'].includes(raw.alert_kind) ? raw.alert_kind : '';
  return {
    userId,
    name: cleanText(raw.name, 24) || 'Friend',
    online: raw.online === true,
    dnd: raw.dnd === true,
    alertKind: alert,
    inParlour: raw.in_parlour === true
  };
}

export function readLiveLobby(raw) {
  if (!record(raw)) return null;
  const id = cleanUuid(raw.id);
  const hostId = cleanUuid(raw.host_id);
  const mode = typeof raw.mode === 'string' && MODE_SET.has(raw.mode) ? raw.mode : '';
  if (!id || !hostId || !mode) return null;
  const status = ['open', 'active', 'finished', 'closed'].includes(raw.status) ? raw.status : 'open';
  const jury = (Array.isArray(raw.jury) ? raw.jury : []).slice(0, 4).map(j => {
    const uid = cleanUuid(j?.user_id);
    if (!uid) return null;
    return {
      userId: uid,
      name: cleanText(j.name, 24) || 'Juror',
      vote: j.vote === 'plaintiff' || j.vote === 'defendant' ? j.vote : '',
      reaction: REACT_SET.has(j.reaction) ? j.reaction : ''
    };
  }).filter(Boolean);
  const st = record(raw.state) ? raw.state : {};
  return {
    id,
    inviteCode: cleanCode(raw.invite_code),
    hostId,
    reserved: raw.reserved === true,
    hostName: cleanText(raw.host_name, 24) || 'Host',
    guestId: cleanUuid(raw.guest_id) || '',
    guestName: cleanText(raw.guest_name, 24) || '',
    shelfId: cleanUuid(raw.shelf_id) || '',
    mode,
    status,
    seed: int(raw.seed, 0, 2147483647, 4242),
    hostPet: readResident(raw.host_pet),
    guestPet: raw.guest_pet ? readResident(raw.guest_pet) : null,
    state: {
      round: int(st.round, 1, 10, 1),
      step: int(st.step, 0, 50, 0),
      stop: int(st.stop, 0, 3, 0),
      turn: st.turn === 'guest' ? 'guest' : 'host',
      notes: Array.isArray(st.notes) ? st.notes.slice(0, 12).map(n => int(n, 0, 3, 0)) : [0, 1, 2],
      misses: int(st.misses, 0, 99, 0),
      hostScore: int(st.host_score, 0, 99, 0),
      guestScore: int(st.guest_score, 0, 99, 0),
      clues: Array.isArray(st.clues) ? st.clues.slice(0, 12).map(c => ({ by: c?.by === 'guest' ? 'guest' : 'host', clue: int(c?.clue, 0, 5, 0) })) : [],
      lead: int(st.lead,-12,12,0),
      objection: ['sustained','overruled'].includes(st.objection) ? st.objection : '',
      hostObjected: st.objected_host === true,
      guestObjected: st.objected_guest === true,
      deadline: time(st.deadline),
      basis: ['jury','burden','evidence'].includes(st.basis) ? st.basis : '',
      objections: int(st.objections, 0, 99, 0),
      ratings: int(st.ratings, 10, 100, 58),
      camera: ['wide', 'closeup-p', 'closeup-d', 'bench', 'jury-pan'].includes(st.camera) ? st.camera : 'wide',
      votes: record(st.votes) ? {
        ...(Number.isInteger(st.votes.host) ? { host: int(st.votes.host, 0, 2, 0) } : {}),
        ...(Number.isInteger(st.votes.guest) ? { guest: int(st.votes.guest, 0, 2, 0) } : {})
      } : {},
      stops: Array.isArray(st.stops) ? st.stops.slice(0, 3).map(x => ({
        stop: int(x?.stop, 0, 2, 0),
        choice: int(x?.choice, 0, 2, 0),
        guestChoice: int(x?.guest_choice, 0, 2, 0)
      })) : [],
      curioIdx: int(st.curio_idx, 0, DUO_CURIO_IDS.length - 1, 0),
      winner: ['host', 'guest', 'both', 'plaintiff', 'defendant', ''].includes(st.winner) ? st.winner : ''
    },
    jury,
    claimedBy: Array.isArray(raw.claimed_by) ? raw.claimed_by.map(cleanUuid).filter(Boolean).slice(0, 6) : [],
    rev: Math.max(1, int(raw.rev, 1, 1e9, 1)),
    createdAt: time(raw.created_at),
    updatedAt: time(raw.updated_at),
    expiresAt: time(raw.expires_at)
  };
}

const ERROR_TEXT = {
  waiting: 'Waiting for the second resident to take a seat.',
  not_turn: 'It’s your partner’s turn.',
  not_allowed: 'This invitation is reserved for another player or has ended.',
  more_evidence: 'Both sides must present two exhibits first.',
  deliberating: 'Give the jury a moment to vote.',
  already_voted: 'Your choice is sealed. Waiting for your partner.',
  bad_action: 'That move is no longer available. Check the latest turn.',
  bad_pet: 'Choose a resident to bring along first.',
  not_friends: 'This action needs an accepted friendship.',
  not_member: 'You are not a member of that parlour.',
  not_owner: 'Only the item’s owner or the parlour founder may take that back.',
  room_full: 'That room is already full.',
  jury_full: 'All four jury chairs are taken.',
  too_many_shelves: 'You can join up to three Shared Parlours at once.',
  limit_reached: 'Each member may station up to two residents and two props here.',
  slot_taken: 'Another roommate has something in that slot.',
  bad_code: 'That parlour code does not look right.',
  dnd: 'They have Do not disturb on right now.',
  blocked: 'That room is unavailable.',
  rate_limited: 'Slow down a moment. The brass bell needs a breath.',
  not_found: 'That parlour or table could not be found.'
};

function friendly(err) {
  const token = String(err?.message || '').trim();
  return ERROR_TEXT[token] ? new CloudError(ERROR_TEXT[token], { code: token, status: err?.status || 400 }) : err;
}

export function applyVigilReward(state, vigilId, souls, { title = 'A Shared Vigil', text = 'Two hands tended the Shared Parlour within the same candle-breath.', cast = [] } = {}) {
  const sp = sharedParlourState(state);
  const id = cleanUuid(vigilId);
  if (!id || sp.claimedVigils.includes(id)) return false;
  sp.claimedVigils.unshift(id);
  if (sp.claimedVigils.length > 60) sp.claimedVigils.length = 60;
  const amount = int(souls, 0, 25, 0);
  if (amount > 0) addSouls(state, amount);
  const castIds = cast.length ? cast.slice(0, 3) : (state.pets[0] ? [state.pets[0].id] : []);
  if (castIds.length) {
    state.life ||= { serial: 0, scenes: [] };
    const serial = (state.life.serial || 0) + 1;
    state.life.serial = serial;
    photograph(state, { id: serial, at: Date.now(), kind: 'friendship', title, text, cast: castIds });
  }
  return true;
}

export function applyLobbyReward(state, lobbyId, souls, curioIdx = -1) {
  const sp = sharedParlourState(state);
  const id = cleanUuid(lobbyId);
  if (!id || sp.claimedLobbies.includes(id)) return { applied: false, curioId: '' };
  sp.claimedLobbies.unshift(id);
  if (sp.claimedLobbies.length > 60) sp.claimedLobbies.length = 60;
  const amount = int(souls, 0, 25, 0);
  if (amount > 0) addSouls(state, amount);
  let curioId = '';
  if (Number.isInteger(curioIdx) && curioIdx >= 0 && curioIdx < DUO_CURIO_IDS.length) {
    curioId = DUO_CURIO_IDS[curioIdx];
    const m = mayhemState(state);
    m.curios ||= {};
    m.curios[curioId] = (m.curios[curioId] || 0) + 1;
  }
  return { applied: true, curioId };
}

export function createSharedLive({ cloud, social }) {
  let overview = { shelves: [], lobbies: [], windows: [] };
  let serverReady = true, retryAfter = 0, owner = cloud.userId?.();
  cloud.subscribe?.(() => {
    if (owner === cloud.userId()) return;
    owner = cloud.userId();
    overview = { shelves: [], windows: [], invites: [], lobbies: [] };
    serverReady = true;
  });
  const listeners = new Set();
  const emit = () => { for (const fn of listeners) { try { fn(overview); } catch { /* ignore */ } } };
  const requireReady = () => {
    if (!cloud?.configured || !social?.active()) throw new CloudError('Open Friends first to join a Shared Parlour.', { code: 'inactive' });
  };
  const pendingError = () => new CloudError('The Shared Parlour schema (migration 0020) is not active on the server yet.', { code: 'schema_pending', status: 404 });
  const rpc = async (name, args) => {
    requireReady();
    if (!serverReady && Date.now() < retryAfter) throw pendingError();
    serverReady = true;
    try { return await cloud.rpc(name, args); }
    catch (err) {
      if (err?.code === 'PGRST202' || err?.status === 404) {
        serverReady = false;
        retryAfter = Date.now()+60000;
        throw pendingError();
      }
      throw friendly(err);
    }
  };

  function petSnapshot(pet) {
    if (!pet) return null;
    try { return residentSnapshot(pet, { maxChars: 140000 }); }
    catch {
      return {
        id: String(pet.id || 'p0').slice(0, 100),
        name: cleanText(pet.name, 22) || 'Someone',
        traits: Array.isArray(pet.traits) ? pet.traits.slice(0, 6) : [],
        mood: 'fine',
        bond: int(pet.bond, 0, 25, 0),
        stats: pet.stats || { cute: 5, menace: 5, mystique: 5, damp: 5 },
        art: { body: '', stamps: [] }
      };
    }
  }

  return {
    ready: () => !!(cloud?.configured && social?.active() && (serverReady || Date.now() >= retryAfter)),
    serverReady: () => serverReady,
    state: () => overview,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    async ping({ alert = '', shelfId = null } = {}) {
      if (!serverReady && Date.now() < retryAfter) return { dnd: false, doorbell: null, windows: [] };
      let raw;
      try { raw = await rpc('presence_ping', { p_alert: alert || '', p_shelf: shelfId || null }); }
      catch (err) { if (err?.code === 'schema_pending') return { dnd: false, doorbell: null, windows: [] }; throw err; }
      const windows = (Array.isArray(raw?.windows) ? raw.windows : []).map(readWindow).filter(Boolean);
      overview = { ...overview, windows };
      emit();
      return { dnd: raw?.dnd === true, doorbell: raw?.doorbell || null, windows };
    },
    async loadOverview() {
      if (!serverReady && Date.now() < retryAfter) return overview;
      let raw;
      try { raw = await rpc('shared_shelf_overview', {}); }
      catch (err) { if (err?.code === 'schema_pending') return overview; throw err; }
      const shelves = (Array.isArray(raw?.shelves) ? raw.shelves : []).map(s => {
        const id = cleanUuid(s?.id);
        if (!id) return null;
        return {
          id, nameA: slug(s.name_a, 'velvet'), nameB: slug(s.name_b, 'parlour'),
          inviteCode: cleanCode(s.invite_code), covenId: cleanUuid(s.coven_id) || '',
          rev: int(s.rev, 1, 1e9, 1), memberCount: int(s.member_count, 0, 6, 1), updatedAt: time(s.updated_at)
        };
      }).filter(Boolean);
      const lobbies = (Array.isArray(raw?.lobbies) ? raw.lobbies : []).map(readLiveLobby).filter(Boolean);
      const windows = (Array.isArray(raw?.windows) ? raw.windows : []).map(readWindow).filter(Boolean);
      const invites = (Array.isArray(raw?.invites) ? raw.invites : []).slice(0,12).map(x=>({
        code: cleanCode(x?.code), name: cleanText(x?.name,24) || 'Friend',
        nameA: slug(x?.name_a), nameB: slug(x?.name_b)
      })).filter(x=>x.code);
      overview = { shelves, lobbies, windows, invites };
      emit();
      return overview;
    },
    async createShelf({ nameA = 'velvet', nameB = 'parlour', covenId = null, decor = 'aubergine' } = {}) {
      const raw = await rpc('shared_shelf_create', { p_name_a: nameA, p_name_b: nameB, p_coven: covenId || null, p_decor: decor });
      const shelf = readSharedShelf(raw);
      if (shelf) await this.loadOverview().catch(() => {});
      return shelf;
    },
    async inviteFriend(shelfId, friendId) {
      return readSharedShelf(await rpc('shared_shelf_invite_friend', { p_shelf: shelfId, p_friend: friendId }));
    },
    async joinByCode(code) {
      const raw = await rpc('shared_shelf_join_by_code', { p_code: code });
      if (raw?.kind === 'shelf') return { kind: 'shelf', shelf: readSharedShelf(raw.shelf) };
      if (raw?.kind === 'lobby') return { kind: 'lobby', lobby: readLiveLobby(raw.lobby) };
      return null;
    },
    async getShelf(shelfId) {
      return readSharedShelf(await rpc('shared_shelf_get', { p_shelf: shelfId }));
    },
    async place(shelfId, baseRev, slot, kind, itemId, item) {
      const payload = kind === 'pet' ? petSnapshot(item) : { id: String(itemId), kind: String(item?.kind || item) };
      const raw = await rpc('shared_shelf_place', {
        p_shelf: shelfId, p_base_rev: baseRev || 0, p_slot: slot, p_kind: kind, p_item_id: itemId, p_payload: payload
      });
      return { ok: raw?.ok === true, conflict: raw?.conflict === true, shelf: readSharedShelf(raw?.shelf) };
    },
    async moveOrRemove(shelfId, baseRev, fromSlot, toSlot = -1) {
      const raw = await rpc('shared_shelf_move_or_remove', {
        p_shelf: shelfId, p_base_rev: baseRev || 0, p_from_slot: fromSlot, p_to_slot: toSlot
      });
      return { ok: raw?.ok === true, conflict: raw?.conflict === true, shelf: readSharedShelf(raw?.shelf) };
    },
    async act(shelfId, slot, action) {
      const raw = await rpc('shared_shelf_act', { p_shelf: shelfId, p_slot: slot, p_action: action });
      return { ok: raw?.ok === true, rev: int(raw?.rev, 1, 1e9, 1), slotRow: readSharedSlot(raw?.slot_row), vigil: raw?.vigil ? readVigil(raw.vigil) : null };
    },
    async claimVigil(vigilId) {
      const raw = await rpc('shared_shelf_claim_vigil', { p_vigil: vigilId });
      return { claimed: raw?.claimed === true, vigilId: cleanUuid(raw?.vigil_id) || vigilId, souls: int(raw?.souls, 0, 25, 0) };
    },
    async leaveShelf(shelfId) {
      return await rpc('shared_shelf_leave', { p_shelf: shelfId });
    },
    async ringDoorbell(hostId, kind, petId = '') {
      return await rpc('doorbell_ring', { p_host: hostId, p_kind: kind, p_pet_id: petId || '' });
    },
    async openLobby({ mode, pet, friendId = null, shelfId = null, seed = 4242 }) {
      const raw = await rpc('live_lobby_open', {
        p_mode: mode, p_pet: petSnapshot(pet), p_friend: friendId || null, p_shelf: shelfId || null, p_seed: seed
      });
      return readLiveLobby(raw);
    },
    async getLobby(lobbyId) {
      return readLiveLobby(await rpc('live_lobby_get', { p_lobby: lobbyId }));
    },
    async joinLobby(codeOrId, role = 'guest', pet = null) {
      return readLiveLobby(await rpc('live_lobby_join', { p_code_or_id: codeOrId, p_role: role, p_pet: role === 'guest' ? petSnapshot(pet) : null }));
    },
    async stepLobby(lobbyId, action, value = 0, reaction = '') {
      return readLiveLobby(await rpc('live_lobby_step', { p_lobby: lobbyId, p_action: action, p_value: value, p_reaction: reaction || '' }));
    },
    async claimLobby(lobbyId) {
      const raw = await rpc('live_lobby_claim', { p_lobby: lobbyId });
      return { claimed: raw?.claimed === true, lobbyId: cleanUuid(raw?.lobby_id) || lobbyId, souls: int(raw?.souls, 0, 25, 0), curioIdx: Number.isInteger(raw?.curio_idx) ? raw.curio_idx : -1 };
    },
    petSnapshot
  };
}
