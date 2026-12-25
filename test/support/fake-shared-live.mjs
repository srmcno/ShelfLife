// In-memory stand-in for supabase/migrations/0020_shared_shelves_and_live.sql
// plus an in-memory Phoenix Realtime Presence/Broadcast broker shared across
// Node unit tests and multi-context Playwright specs.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const cleanCode = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export function createFakeRealtimeBroker() {
  const topics = new Map(); // topic -> Set<client>
  const presence = new Map(); // topic -> Map<userId, { client, meta }>

  function sendTo(client, msg) {
    try { client.deliver(JSON.stringify(msg)); } catch { /* closed */ }
  }
  function presenceStateOf(topic) {
    const out = {};
    const map = presence.get(topic);
    if (map) for (const [uid, entry] of map) out[uid] = { metas: [entry.meta] };
    return out;
  }
  function broadcastPresenceDiff(topic, joins, leaves) {
    const clients = topics.get(topic);
    if (!clients) return;
    for (const c of clients) sendTo(c, { topic, event: 'presence_diff', payload: { joins, leaves }, ref: null });
  }

  function connect(deliver) {
    const joined = new Set();
    let userKey = '';
    const client = {
      deliver,
      receive(raw) {
        let msg;
        try { msg = JSON.parse(raw); } catch { return; }
        const { topic, event, payload = {}, ref = null } = msg;
        if (event === 'heartbeat') {
          sendTo(client, { topic: 'phoenix', event: 'phx_reply', ref, payload: { status: 'ok', response: {} } });
          return;
        }
        if (event === 'phx_join') {
          userKey = payload?.config?.presence?.key || userKey;
          let set = topics.get(topic);
          if (!set) { set = new Set(); topics.set(topic, set); }
          set.add(client);
          joined.add(topic);
          sendTo(client, { topic, event: 'phx_reply', ref, payload: { status: 'ok', response: {} } });
          sendTo(client, { topic, event: 'presence_state', payload: presenceStateOf(topic), ref: null });
          return;
        }
        if (event === 'presence' && payload?.event === 'track') {
          const meta = payload.payload || {};
          const key = meta.user_id || userKey;
          if (!key) return;
          let map = presence.get(topic);
          if (!map) { map = new Map(); presence.set(topic, map); }
          map.set(key, { client, meta });
          broadcastPresenceDiff(topic, { [key]: { metas: [meta] } }, {});
          return;
        }
        if (event === 'broadcast') {
          const clients = topics.get(topic);
          if (!clients) return;
          for (const other of clients) {
            if (other === client) continue;
            sendTo(other, { topic, event: 'broadcast', payload, ref: null });
          }
          return;
        }
        if (event === 'phx_leave') {
          removeFromTopic(topic);
          return;
        }
        if (event === 'access_token') {
          sendTo(client, { topic, event: 'phx_reply', ref, payload: { status: 'ok', response: {} } });
        }
      },
      close() {
        for (const topic of [...joined]) removeFromTopic(topic);
      }
    };
    function removeFromTopic(topic) {
      joined.delete(topic);
      topics.get(topic)?.delete(client);
      const map = presence.get(topic);
      if (!map) return;
      for (const [k, v] of [...map]) {
        if (v.client === client) {
          map.delete(k);
          broadcastPresenceDiff(topic, {}, { [k]: { metas: [v.meta] } });
        }
      }
    }
    return client;
  }

  function createWebSocketClass() {
    return class FakePhoenixSocket {
      constructor(url) {
        this.url = url;
        this.readyState = 0;
        this.onopen = this.onmessage = this.onerror = this.onclose = null;
        this._peer = connect(data => {
          if (this.readyState === 1) this.onmessage?.({ data });
        });
        queueMicrotask(() => {
          if (this.readyState !== 0) return;
          this.readyState = 1;
          this.onopen?.({});
        });
      }
      send(data) {
        if (this.readyState !== 1) return;
        queueMicrotask(() => this._peer.receive(data));
      }
      close() {
        if (this.readyState === 3) return;
        this.readyState = 3;
        this._peer.close();
        this.onclose?.({});
      }
    };
  }

  return { connect, createWebSocketClass, topics, presence };
}

// Bridge a Playwright Page into the Node-side fake Phoenix Realtime broker.
export async function attachFakeRealtime(page, fake) {
  const peers = new Map();
  let seq = 0;
  await page.exposeFunction('__shelfRtOpen', id => {
    const peer = fake.realtime.connect(data => {
      page.evaluate(([sid, msg]) => {
        const sock = globalThis.__shelfRtSockets?.get(sid);
        sock?.onmessage?.({ data: msg });
      }, [id, data]).catch(() => {});
    });
    peers.set(id, peer);
  });
  await page.exposeFunction('__shelfRtSend', (id, data) => {
    peers.get(id)?.receive(data);
  });
  await page.exposeFunction('__shelfRtClose', id => {
    peers.get(id)?.close();
    peers.delete(id);
  });
  await page.addInitScript(() => {
    const sockets = globalThis.__shelfRtSockets = new Map();
    let localSeq = 0;
    globalThis.SHELFLIFE_WEBSOCKET = class BridgeSocket {
      constructor(url) {
        this.url = url;
        this.id = 'rt-' + (++localSeq);
        this.readyState = 0;
        this.onopen = this.onmessage = this.onerror = this.onclose = null;
        sockets.set(this.id, this);
        globalThis.__shelfRtOpen(this.id).then(() => {
          if (this.readyState !== 0) return;
          this.readyState = 1;
          this.onopen?.({});
        });
      }
      send(data) {
        if (this.readyState !== 1) return;
        globalThis.__shelfRtSend(this.id, data);
      }
      close() {
        if (this.readyState === 3) return;
        this.readyState = 3;
        sockets.delete(this.id);
        globalThis.__shelfRtClose(this.id);
        this.onclose?.({});
      }
    };
  });
  return () => {
    for (const p of peers.values()) p.close();
    peers.clear();
  };
}

export function createFakeSharedLive({ social, postbox, profiles, now, json, rest, uuid }) {
  const shelves = new Map(); // id -> row
  const vigils = new Map(); // id -> row
  const lobbies = new Map(); // id -> row
  const presenceMap = new Map(); // userId -> { alert_kind, shelf_id, doorbell_from, doorbell_kind, doorbell_pet, doorbell_at, seen_at }
  const realtime = createFakeRealtimeBroker();

  const nameOf = uid => profiles.get(uid)?.display_name || profiles.get(uid)?.friend_code || '';
  const blocked = (a, b) => social.blocks?.some?.(x => (x.blocker === a && x.blocked === b) || (x.blocker === b && x.blocked === a))
    || social.blocked?.(a, b) || false;
  const dndOf = uid => !!postbox?.dnd?.has?.(uid);
  const areFriends = (a, b) => [...(social.friendships?.values?.() || [])].some(f => f.status === 'accepted' && ((f.requester === a && f.addressee === b) || (f.requester === b && f.addressee === a)));
  const ensureFriends = (a, b) => {
    if (!a || !b || a === b) return;
    if (blocked(a, b)) throw new Error('blocked');
    const existing = social.friendships.find(f => (f.requester === a && f.addressee === b) || (f.requester === b && f.addressee === a));
    if (existing) existing.status = 'accepted';
    else social.friendships.push({ requester: a, addressee: b, status: 'accepted', created_at: new Date(now()).toISOString() });
  };
  const newCode = () => {
    for (;;) {
      const c = Array.from({ length: 8 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
      if (![...shelves.values()].some(s => s.invite_code === c) && ![...lobbies.values()].some(l => l.invite_code === c)) return c;
    }
  };
  const touch = (uid, alert = '', shelfId = null) => {
    if (dndOf(uid)) return;
    const prev = presenceMap.get(uid) || {};
    presenceMap.set(uid, {
      ...prev,
      alert_kind: ['omen', 'emergency', 'hex', 'parlour'].includes(alert) ? alert : '',
      shelf_id: shelfId || null,
      seen_at: now()
    });
  };
  const windowsFor = uid => {
    const out = [];
    for (const f of social.friendships.values()) {
      if (f.status !== 'accepted' || (f.requester !== uid && f.addressee !== uid)) continue;
      const other = f.requester === uid ? f.addressee : f.requester;
      if (blocked(uid, other)) continue;
      const p = presenceMap.get(other);
      const dnd = dndOf(other);
      const online = !!p && (now() - p.seen_at < 120000) && !dnd;
      out.push({
        user_id: other,
        name: nameOf(other),
        online,
        dnd,
        alert_kind: dnd ? '' : (p?.alert_kind || ''),
        in_parlour: online && !!p?.shelf_id
      });
    }
    return out;
  };
  const shelfJson = s => ({
    id: s.id, founder: s.founder, coven_id: s.coven_id, name_a: s.name_a, name_b: s.name_b,
    invite_code: s.invite_code, room_decor: s.room_decor, rev: s.rev,
    last_care_by: s.last_care_by, last_care_at: s.last_care_at ? new Date(s.last_care_at).toISOString() : null,
    members: s.members.map(m => ({ user_id: m.user_id, name: nameOf(m.user_id), role: m.role, last_seen_at: new Date(m.last_seen_at).toISOString() })),
    slots: s.slots.slice().sort((a, b) => a.slot - b.slot).map(sl => ({
      slot: sl.slot, owner_id: sl.owner_id, owner_name: nameOf(sl.owner_id),
      item_kind: sl.item_kind, item_id: sl.item_id, payload: sl.payload,
      food: sl.food, fuss: sl.fuss, clean: sl.clean, prop_state: sl.prop_state,
      cared_at: new Date(sl.cared_at).toISOString()
    })),
    vigils: [...vigils.values()].filter(v => v.shelf_id === s.id).sort((a, b) => b.created_at - a.created_at).slice(0, 8)
      .map(v => ({ id: v.id, shelf_id: v.shelf_id, first_user: v.first_user, second_user: v.second_user, souls: v.souls, claimed_by: [...v.claimed_by], created_at: new Date(v.created_at).toISOString() }))
  });
  const lobbyJson = l => ({
    id: l.id, invite_code: l.invite_code, host_id: l.host_id, host_name: nameOf(l.host_id),
    guest_id: l.guest_id, guest_name: l.guest_id ? nameOf(l.guest_id) : '',
    shelf_id: l.shelf_id, mode: l.mode, status: l.status, seed: l.seed,
    host_pet: l.host_pet, guest_pet: l.guest_pet, state: l.state, jury: l.jury,
    claimed_by: [...l.claimed_by], rev: l.rev,
    created_at: new Date(l.created_at).toISOString(),
    updated_at: new Date(l.updated_at).toISOString(),
    expires_at: new Date(l.expires_at).toISOString()
  });

  const RPC = {
    presence_ping(user, { p_alert = '', p_shelf = null } = {}) {
      touch(user.id, p_alert, p_shelf);
      const p = presenceMap.get(user.id);
      let doorbell = null;
      if (!dndOf(user.id) && p?.doorbell_from && now() - p.doorbell_at < 45000 && !blocked(user.id, p.doorbell_from)) {
        doorbell = { from: p.doorbell_from, name: nameOf(p.doorbell_from), kind: p.doorbell_kind, pet_id: p.doorbell_pet, at: new Date(p.doorbell_at).toISOString() };
        p.doorbell_from = null; p.doorbell_kind = ''; p.doorbell_pet = ''; p.doorbell_at = 0;
      }
      return json(200, { dnd: dndOf(user.id), doorbell, windows: windowsFor(user.id) });
    },
    shared_shelf_overview(user) {
      touch(user.id, '', null);
      const myShelves = [...shelves.values()].filter(s => s.members.some(m => m.user_id === user.id))
        .map(s => ({ id: s.id, name_a: s.name_a, name_b: s.name_b, invite_code: s.invite_code, coven_id: s.coven_id, rev: s.rev, member_count: s.members.length, updated_at: new Date(s.updated_at).toISOString() }));
      const myLobbies = [...lobbies.values()].filter(l => l.status !== 'closed' && (l.host_id === user.id || l.guest_id === user.id || areFriends(user.id, l.host_id)) && !blocked(user.id, l.host_id)).map(lobbyJson);
      return json(200, { shelves: myShelves, lobbies: myLobbies, windows: windowsFor(user.id) });
    },
    shared_shelf_create(user, { p_name_a = 'velvet', p_name_b = 'parlour', p_coven = null, p_decor = 'aubergine' } = {}) {
      if (p_coven) {
        const existing = [...shelves.values()].find(s => s.coven_id === p_coven);
        if (existing) {
          if (!existing.members.some(m => m.user_id === user.id)) existing.members.push({ user_id: user.id, role: 'member', last_seen_at: now() });
          return json(200, shelfJson(existing));
        }
      }
      const id = uuid();
      const s = {
        id, founder: user.id, coven_id: p_coven, name_a: p_name_a, name_b: p_name_b,
        invite_code: newCode(), room_decor: p_decor, rev: 1, last_care_by: null, last_care_at: 0,
        created_at: now(), updated_at: now(),
        members: [{ user_id: user.id, role: 'founder', last_seen_at: now() }],
        slots: []
      };
      shelves.set(id, s);
      return json(200, shelfJson(s));
    },
    shared_shelf_get(user, { p_shelf }) {
      const s = shelves.get(p_shelf);
      if (!s) return rest(400, 'P0001', 'not_found');
      const m = s.members.find(x => x.user_id === user.id);
      if (!m) return rest(400, 'P0001', 'not_member');
      m.last_seen_at = now();
      return json(200, shelfJson(s));
    },
    shared_shelf_invite_friend(user, { p_shelf, p_friend }) {
      const s = shelves.get(p_shelf);
      if (!s || !s.members.some(m => m.user_id === user.id)) return rest(400, 'P0001', 'not_member');
      if (!areFriends(user.id, p_friend)) return rest(400, 'P0001', 'not_friends');
      if (dndOf(p_friend)) return rest(400, 'P0001', 'dnd');
      if (!s.members.some(m => m.user_id === p_friend)) {
        if (s.members.length >= 6) return rest(400, 'P0001', 'room_full');
        s.members.push({ user_id: p_friend, role: 'member', last_seen_at: now() });
        s.rev++; s.updated_at = now();
      }
      return json(200, shelfJson(s));
    },
    shared_shelf_join_by_code(user, { p_code }) {
      const c = cleanCode(p_code);
      const s = [...shelves.values()].find(x => x.invite_code === c);
      if (s) {
        if (s.founder !== user.id) {
          if (blocked(user.id, s.founder)) return rest(400, 'P0001', 'blocked');
          if (dndOf(s.founder)) return rest(400, 'P0001', 'dnd');
          ensureFriends(s.founder, user.id);
        }
        if (!s.members.some(m => m.user_id === user.id)) {
          if (s.members.length >= 6) return rest(400, 'P0001', 'room_full');
          s.members.push({ user_id: user.id, role: 'member', last_seen_at: now() });
          s.rev++; s.updated_at = now();
        }
        return json(200, { kind: 'shelf', shelf: shelfJson(s) });
      }
      const l = [...lobbies.values()].find(x => x.invite_code === c && x.status !== 'closed');
      if (l) {
        if (l.host_id !== user.id) {
          if (blocked(user.id, l.host_id)) return rest(400, 'P0001', 'blocked');
          ensureFriends(l.host_id, user.id);
        }
        return json(200, { kind: 'lobby', lobby: lobbyJson(l) });
      }
      return rest(400, 'P0001', 'not_found');
    },
    shared_shelf_place(user, { p_shelf, p_base_rev = 0, p_slot, p_kind, p_item_id, p_payload }) {
      const s = shelves.get(p_shelf);
      if (!s || !s.members.some(m => m.user_id === user.id)) return rest(400, 'P0001', 'not_member');
      if (p_base_rev > 0 && s.rev !== p_base_rev) return json(200, { ok: false, conflict: true, shelf: shelfJson(s) });
      const occ = s.slots.find(x => x.slot === p_slot);
      if (occ && occ.owner_id !== user.id) return rest(400, 'P0001', 'slot_taken');
      const existing = s.slots.find(x => x.owner_id === user.id && x.item_kind === p_kind && x.item_id === p_item_id);
      if (!existing && s.slots.filter(x => x.owner_id === user.id && x.item_kind === p_kind).length >= 2) return rest(400, 'P0001', 'limit_reached');
      s.slots = s.slots.filter(x => !(x.owner_id === user.id && x.item_kind === p_kind && x.item_id === p_item_id) && !(x.slot === p_slot && x.owner_id === user.id));
      s.slots.push({ slot: p_slot, owner_id: user.id, item_kind: p_kind, item_id: p_item_id, payload: p_payload, food: 72, fuss: 72, clean: 72, prop_state: 0, cared_at: now() });
      s.rev++; s.updated_at = now();
      return json(200, { ok: true, shelf: shelfJson(s) });
    },
    shared_shelf_move_or_remove(user, { p_shelf, p_base_rev = 0, p_from_slot, p_to_slot = -1 }) {
      const s = shelves.get(p_shelf);
      if (!s || !s.members.some(m => m.user_id === user.id)) return rest(400, 'P0001', 'not_member');
      if (p_base_rev > 0 && s.rev !== p_base_rev) return json(200, { ok: false, conflict: true, shelf: shelfJson(s) });
      const src = s.slots.find(x => x.slot === p_from_slot);
      if (!src) return rest(400, 'P0001', 'not_found');
      if (p_to_slot === -1) {
        if (src.owner_id !== user.id && s.founder !== user.id) return rest(400, 'P0001', 'not_owner');
        s.slots = s.slots.filter(x => x.slot !== p_from_slot);
      } else {
        const dst = s.slots.find(x => x.slot === p_to_slot);
        if (dst) { dst.slot = p_from_slot; }
        src.slot = p_to_slot;
      }
      s.rev++; s.updated_at = now();
      return json(200, { ok: true, shelf: shelfJson(s) });
    },
    shared_shelf_act(user, { p_shelf, p_slot, p_action }) {
      const s = shelves.get(p_shelf);
      if (!s || !s.members.some(m => m.user_id === user.id)) return rest(400, 'P0001', 'not_member');
      const sl = s.slots.find(x => x.slot === p_slot);
      if (!sl) return rest(400, 'P0001', 'not_found');
      if (p_action === 'prop') sl.prop_state = (sl.prop_state + 1) % 3;
      else sl[p_action] = Math.min(100, (sl[p_action] || 0) + 28);
      sl.cared_at = now();
      let vigil = null;
      if (s.last_care_by && s.last_care_by !== user.id && now() - s.last_care_at < 45000
          && ![...vigils.values()].some(v => v.shelf_id === s.id && now() - v.created_at < 45000)) {
        const id = uuid();
        const v = { id, shelf_id: s.id, first_user: s.last_care_by, second_user: user.id, souls: 8, claimed_by: [], created_at: now() };
        vigils.set(id, v);
        vigil = { ...v, created_at: new Date(v.created_at).toISOString() };
      }
      s.rev++; s.last_care_by = user.id; s.last_care_at = now(); s.updated_at = now();
      return json(200, { ok: true, rev: s.rev, slot_row: { ...sl, owner_name: nameOf(sl.owner_id), cared_at: new Date(sl.cared_at).toISOString() }, vigil });
    },
    shared_shelf_claim_vigil(user, { p_vigil }) {
      const v = vigils.get(p_vigil);
      if (!v) return rest(400, 'P0001', 'not_found');
      if (v.claimed_by.includes(user.id)) return json(200, { claimed: false, vigil_id: v.id, souls: 0 });
      v.claimed_by.push(user.id);
      return json(200, { claimed: true, vigil_id: v.id, souls: v.souls });
    },
    shared_shelf_leave(user, { p_shelf }) {
      const s = shelves.get(p_shelf);
      if (!s) return rest(400, 'P0001', 'not_member');
      s.slots = s.slots.filter(x => x.owner_id !== user.id);
      s.members = s.members.filter(x => x.user_id !== user.id);
      if (!s.members.length) shelves.delete(p_shelf);
      else if (s.founder === user.id) { s.founder = s.members[0].user_id; s.members[0].role = 'founder'; }
      return json(200, true);
    },
    doorbell_ring(user, { p_host, p_kind, p_pet_id = '' }) {
      if (!areFriends(user.id, p_host)) return rest(400, 'P0001', 'not_friends');
      if (dndOf(p_host)) return rest(400, 'P0001', 'dnd');
      const p = presenceMap.get(p_host) || { alert_kind: '', shelf_id: null, seen_at: now() };
      presenceMap.set(p_host, { ...p, doorbell_from: user.id, doorbell_kind: p_kind, doorbell_pet: p_pet_id, doorbell_at: now() });
      return json(200, { ok: true });
    },
    live_lobby_open(user, { p_mode, p_pet, p_shelf = null, p_seed = 4242 }) {
      const id = uuid();
      const seed = Math.abs(p_seed || 4242);
      const state = p_mode === 'seance_coop'
        ? { round: 1, step: 0, turn: 'host', notes: [seed % 4, (seed + 1) % 4, (seed + 2) % 4], misses: 0, winner: '' }
        : p_mode === 'seance_vs'
        ? { round: 1, step: 0, turn: 'host', host_score: 0, guest_score: 0, notes: [seed % 4, (seed + 1) % 4, (seed + 2) % 4], winner: '' }
        : p_mode === 'court_live'
        ? { round: 1, turn: 'host', clues: [], objections: 0, ratings: 58, camera: 'wide', winner: '' }
        : { stop: 0, votes: {}, stops: [], curio_idx: seed % 4 };
      const l = {
        id, invite_code: newCode(), host_id: user.id, guest_id: null, shelf_id: p_shelf,
        mode: p_mode, status: 'open', seed, host_pet: p_pet, guest_pet: null,
        state, jury: [], claimed_by: [], rev: 1, created_at: now(), updated_at: now(), expires_at: now() + 172800000
      };
      lobbies.set(id, l);
      return json(200, lobbyJson(l));
    },
    live_lobby_get(user, { p_lobby }) {
      const l = lobbies.get(p_lobby);
      if (!l) return rest(400, 'P0001', 'not_found');
      return json(200, lobbyJson(l));
    },
    live_lobby_join(user, { p_code_or_id, p_role = 'guest', p_pet = null }) {
      const c = cleanCode(p_code_or_id);
      const l = lobbies.get(p_code_or_id) || [...lobbies.values()].find(x => x.invite_code === c);
      if (!l || l.status === 'closed') return rest(400, 'P0001', 'not_found');
      if (l.host_id !== user.id) ensureFriends(l.host_id, user.id);
      if (p_role === 'guest') {
        if (l.host_id !== user.id) {
          l.guest_id = user.id;
          l.guest_pet = p_pet;
          if (l.status === 'open') l.status = 'active';
          l.rev++; l.updated_at = now();
        }
      } else {
        if (!l.jury.some(j => j.user_id === user.id)) {
          if (l.jury.length >= 4) return rest(400, 'P0001', 'jury_full');
          l.jury.push({ user_id: user.id, name: nameOf(user.id), vote: '', reaction: '' });
          l.rev++; l.updated_at = now();
        }
      }
      return json(200, lobbyJson(l));
    },
    live_lobby_step(user, { p_lobby, p_action, p_value = 0, p_reaction = '' }) {
      const l = lobbies.get(p_lobby);
      if (!l) return rest(400, 'P0001', 'not_found');
      if (l.status === 'finished') return json(200, lobbyJson(l));
      const role = user.id === l.host_id ? 'host' : user.id === l.guest_id ? 'guest' : 'jury';
      const st = l.state;
      if (l.mode === 'seance_coop' && p_action === 'candle') {
        const expected = st.notes[Math.min(st.step, st.notes.length - 1)];
        if (p_value === expected) {
          st.step++;
          if (st.step >= st.notes.length) {
            if (st.round >= 3) { st.winner = 'both'; l.status = 'finished'; }
            else { st.round++; st.step = 0; st.notes.push((l.seed + st.round * 3) % 4); }
          }
          st.turn = st.step % 2 === 0 ? 'host' : 'guest';
        } else st.misses = (st.misses || 0) + 1;
      } else if (l.mode === 'seance_vs' && p_action === 'candle') {
        if (role === 'host') st.host_score = (st.host_score || 0) + 1;
        else st.guest_score = (st.guest_score || 0) + 1;
        st.step++;
        st.turn = role === 'host' ? 'guest' : 'host';
        if (st.step >= 6) { st.winner = st.host_score >= st.guest_score ? 'host' : 'guest'; l.status = 'finished'; }
      } else if (l.mode === 'court_live') {
        if (p_action === 'clue') { st.clues.push({ by: role, clue: p_value }); st.ratings = Math.min(100, st.ratings + 6); st.camera = role === 'host' ? 'closeup-p' : 'closeup-d'; }
        else if (p_action === 'object') { st.objections++; st.ratings = Math.min(100, st.ratings + 8); st.camera = role === 'host' ? 'closeup-p' : 'closeup-d'; }
        else if (p_action === 'jury') {
          st.ratings = Math.max(10, Math.min(100, st.ratings + (p_reaction === 'applause' ? 5 : p_reaction === 'gasp' ? 4 : p_reaction === 'murmur' ? 2 : p_reaction === 'gavel' ? -3 : 0)));
          const j = l.jury.find(x => x.user_id === user.id);
          if (j) { if (p_reaction) j.reaction = p_reaction; if (p_value === 1) j.vote = 'plaintiff'; if (p_value === 2) j.vote = 'defendant'; }
          st.camera = 'jury-pan';
        } else if (p_action === 'verdict') { st.winner = st.ratings >= 65 ? 'plaintiff' : 'defendant'; st.camera = 'bench'; l.status = 'finished'; }
      } else if (l.mode === 'outing_joint' && p_action === 'vote') {
        st.votes[role] = p_value;
        if (('host' in st.votes && 'guest' in st.votes) || (!l.guest_id && 'host' in st.votes)) {
          st.stops.push({ stop: st.stop, choice: st.votes.host, guest_choice: st.votes.guest ?? st.votes.host });
          st.stop++; st.votes = {};
          if (st.stop >= 3) l.status = 'finished';
        }
      }
      l.rev++; l.updated_at = now();
      return json(200, lobbyJson(l));
    },
    live_lobby_claim(user, { p_lobby }) {
      const l = lobbies.get(p_lobby);
      if (!l || l.status !== 'finished') return rest(400, 'P0001', 'not_finished');
      if (l.claimed_by.includes(user.id)) return json(200, { claimed: false, lobby_id: l.id, souls: 0, curio_idx: -1 });
      l.claimed_by.push(user.id);
      const isPlayer = user.id === l.host_id || user.id === l.guest_id;
      return json(200, { claimed: true, lobby_id: l.id, souls: isPlayer ? 10 : 4, curio_idx: l.mode === 'outing_joint' && isPlayer ? l.state.curio_idx : -1 });
    }
  };

  return {
    RPC,
    realtime,
    shelves,
    lobbies,
    presenceMap,
    forget(userId) {
      presenceMap.delete(userId);
      for (const [id, s] of [...shelves]) {
        s.slots = s.slots.filter(x => x.owner_id !== userId);
        s.members = s.members.filter(x => x.user_id !== userId);
        if (!s.members.length) shelves.delete(id);
      }
      for (const [id, l] of [...lobbies]) {
        if (l.host_id === userId) lobbies.delete(id);
      }
    }
  };
}
