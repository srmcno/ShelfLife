// Zero-dependency Phoenix WebSocket client for Supabase Realtime (Presence +
// Broadcast). Keeps zero network activity until a channel is joined, never
// trusts incoming Broadcast payloads or raw text, tears down on sign-out,
// Do Not Disturb, or hidden tab, and falls back to 10s HTTP RPC polling when
// WebSockets cannot connect (or on .test fake hosts without an injected socket).
import { MAGNET_BY_ID } from '../content/magnets.js';
import {
  PARLOUR_CARE_KINDS, DOORBELL_KINDS, LIVE_MODES, LIVE_ACTIONS,
  JURY_REACTION_LIST, PARLOUR_EMOTE_BY_ID, SHARED_PROP_IDS, formatMagnetLine
} from '../content/parlour-live.js';
import { cleanText, cleanUuid } from './social.js';

const HEARTBEAT_MS = 25000;
const FALLBACK_POLL_MS = 10000;
const CONNECT_GRACE_MS = 3500;
const WISP_THROTTLE_MS = 80;
const PET_ID = /^[a-zA-Z0-9_-]{1,100}$/;
const PROP_SET = new Set(SHARED_PROP_IDS);
const CARE_SET = new Set(PARLOUR_CARE_KINDS);
const BELL_SET = new Set(DOORBELL_KINDS);
const MODE_SET = new Set(LIVE_MODES);
const ACT_SET = new Set(LIVE_ACTIONS);
const REACT_SET = new Set(JURY_REACTION_LIST);

const cleanPetId = v => typeof v === 'string' && PET_ID.test(v) && !['__proto__', 'constructor', 'prototype'].includes(v) ? v : '';
const clamp01 = n => Math.max(0, Math.min(1, n));
const intIn = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi ? n : null;

export function readBroadcastEvent(raw, allowedMembers = null) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const from = cleanUuid(raw.from);
  if (!from) return null;
  if (allowedMembers && allowedMembers.size > 0 && !allowedMembers.has(from)) return null;
  switch (raw.type) {
    case 'wisp': {
      if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y)) return null;
      const slot = intIn(raw.slot, -1, 17) ?? -1;
      return { type: 'wisp', from, x: clamp01(raw.x), y: clamp01(raw.y), slot };
    }
    case 'care': {
      const slot = intIn(raw.slot, 0, 17);
      const kind = typeof raw.kind === 'string' && CARE_SET.has(raw.kind) ? raw.kind : '';
      const petId = cleanPetId(raw.petId);
      if (slot === null || !kind) return null;
      return { type: 'care', from, slot, petId, kind };
    }
    case 'prop': {
      const slot = intIn(raw.slot, 0, 17);
      const propKind = typeof raw.propKind === 'string' && PROP_SET.has(raw.propKind) ? raw.propKind : '';
      if (slot === null || !propKind) return null;
      return { type: 'prop', from, slot, propKind };
    }
    case 'emote': {
      const emote = typeof raw.emote === 'string' && Object.hasOwn(PARLOUR_EMOTE_BY_ID, raw.emote) ? raw.emote : '';
      const tiles = Array.isArray(raw.tiles)
        ? raw.tiles.slice(0, 12).filter(id => typeof id === 'string' && Object.hasOwn(MAGNET_BY_ID, id))
        : [];
      if (!emote && !tiles.length) return null;
      const slot = intIn(raw.slot, -1, 17) ?? -1;
      return { type: 'emote', from, emote, tiles, line: tiles.length ? formatMagnetLine(tiles) : PARLOUR_EMOTE_BY_ID[emote].line, slot };
    }
    case 'rev': {
      const rev = intIn(raw.rev, 1, 100000000);
      if (rev === null) return null;
      const vigilId = cleanUuid(raw.vigilId) || '';
      return { type: 'rev', from, rev, vigilId };
    }
    case 'doorbell': {
      const kind = typeof raw.kind === 'string' && BELL_SET.has(raw.kind) ? raw.kind : '';
      if (!kind) return null;
      const name = cleanText(raw.name, 24);
      const petId = cleanPetId(raw.petId) || '';
      const emote = typeof raw.emote === 'string' && Object.hasOwn(PARLOUR_EMOTE_BY_ID, raw.emote) ? raw.emote : '';
      return { type: 'doorbell', from, name, kind, petId, emote };
    }
    case 'play': {
      const lobbyId = cleanUuid(raw.lobbyId);
      const mode = typeof raw.mode === 'string' && MODE_SET.has(raw.mode) ? raw.mode : '';
      const action = typeof raw.action === 'string' && ACT_SET.has(raw.action) ? raw.action : '';
      if (!lobbyId || !mode || !action) return null;
      const step = intIn(raw.step, 0, 500) ?? 0;
      const value = intIn(raw.value, -1, 12) ?? 0;
      const rev = intIn(raw.rev, 0, 100000) ?? 0;
      const reaction = typeof raw.reaction === 'string' && REACT_SET.has(raw.reaction) ? raw.reaction : '';
      return { type: 'play', from, lobbyId, mode, action, step, value, reaction, rev };
    }
    default:
      return null;
  }
}

export function readPresenceMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [];
  const out = [];
  for (const [key, entry] of Object.entries(raw)) {
    const meta = Array.isArray(entry?.metas) ? entry.metas[0] : (entry && typeof entry === 'object' ? entry : null);
    const userId = cleanUuid(meta?.user_id || key);
    if (!userId) continue;
    const colorIdx = intIn(meta?.colorIdx, 0, 5) ?? 0;
    const joinedAt = Number.isFinite(meta?.joinedAt) ? meta.joinedAt : 0;
    out.push({ userId, name: cleanText(meta?.name, 24), colorIdx, joinedAt });
    if (out.length >= 12) break;
  }
  return out;
}

function socketUrlFor(config) {
  try {
    const u = new URL(config.url);
    u.protocol = u.protocol === 'http:' ? 'ws:' : 'wss:';
    u.pathname = '/realtime/v1/websocket';
    u.search = '?apikey=' + encodeURIComponent(config.anonKey) + '&vsn=1.0.0';
    return { url: u.toString(), isTestHost: u.hostname.endsWith('.test') };
  } catch {
    return null;
  }
}

export function createRealtime({
  cloud,
  getConfig = null,
  getDnd = () => false,
  isHidden = () => false,
  WebSocketImpl = null,
  schedule = setInterval,
  cancel = clearInterval,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  now = () => Date.now()
} = {}) {
  let ws = null, refSeq = 0, heartbeatTimer = null, reconnectTimer = null, connectTimer = null;
  let attempts = 0, mode = 'idle', lastToken = '', lastUserId = '', lastWispAt = 0;
  const channels = new Map(); // topic -> entry
  const statusListeners = new Set();

  const nextRef = () => String(++refSeq);
  const wsCtor = () => WebSocketImpl || globalThis.SHELFLIFE_WEBSOCKET || (typeof WebSocket !== 'undefined' ? WebSocket : null);
  const suspended = () => !cloud?.configured || !cloud.signedIn() || !!getDnd() || !!isHidden();
  const emitStatus = next => {
    if (mode === next) return;
    mode = next;
    for (const fn of statusListeners) { try { fn(mode); } catch { /* ignore */ } }
  };

  function sendRaw(frame) {
    if (!ws || ws.readyState !== 1) return false;
    try { ws.send(JSON.stringify(frame)); return true; } catch { return false; }
  }

  function stopPoll(entry) {
    if (entry.pollTimer !== null) { cancel(entry.pollTimer); entry.pollTimer = null; }
  }
  function startPoll(entry) {
    if (!entry.onFallbackPoll || entry.pollTimer !== null) return;
    entry.pollTimer = schedule(() => {
      if (!suspended() && channels.has(entry.topic)) {
        try { entry.onFallbackPoll(); } catch { /* ignore */ }
      }
    }, FALLBACK_POLL_MS);
  }
  function startAllPolls() {
    for (const entry of channels.values()) startPoll(entry);
  }
  function stopTimers() {
    if (heartbeatTimer !== null) { cancel(heartbeatTimer); heartbeatTimer = null; }
    if (reconnectTimer !== null) { clearTimer(reconnectTimer); reconnectTimer = null; }
    if (connectTimer !== null) { clearTimer(connectTimer); connectTimer = null; }
  }

  function closeSocket(nextMode = 'idle') {
    stopTimers();
    const prev = ws;
    ws = null;
    if (prev) {
      try { prev.onopen = prev.onmessage = prev.onerror = prev.onclose = null; prev.close(1000, 'closing'); } catch { /* ignore */ }
    }
    for (const entry of channels.values()) entry.joined = false;
    emitStatus(nextMode);
  }

  function sendJoin(entry) {
    const s = cloud.session();
    if (!s?.access_token || !s?.user?.id) return;
    entry.joinRef = nextRef();
    const topic = 'realtime:' + entry.topic;
    sendRaw({
      topic,
      event: 'phx_join',
      ref: entry.joinRef,
      payload: {
        config: { private: true, broadcast: { self: false, ack: false }, presence: { key: s.user.id } },
        access_token: s.access_token
      }
    });
  }

  function applyPresenceDiff(entry, diff) {
    const map = entry.presence;
    if (diff?.leaves && typeof diff.leaves === 'object') {
      for (const k of Object.keys(diff.leaves)) map.delete(cleanUuid(k) || k);
    }
    if (diff?.joins && typeof diff.joins === 'object') {
      for (const p of readPresenceMap(diff.joins)) map.set(p.userId, p);
    }
    entry.onPresence?.([...map.values()]);
  }

  function handleMessage(rawEvent) {
    let msg;
    try { msg = JSON.parse(String(rawEvent?.data ?? rawEvent)); } catch { return; }
    if (!msg || typeof msg !== 'object') return;
    if (msg.topic === 'phoenix' && msg.event === 'phx_reply') return;
    const topic = typeof msg.topic === 'string' && msg.topic.startsWith('realtime:') ? msg.topic.slice(9) : '';
    const entry = channels.get(topic);
    if (!entry) return;
    if (msg.event === 'phx_reply' && msg.ref === entry.joinRef) {
      if (msg.payload?.status === 'ok') {
        entry.joined = true;
        attempts = 0;
        if (connectTimer !== null) { clearTimer(connectTimer); connectTimer = null; }
        stopPoll(entry);
        emitStatus('live');
        entry.onFallbackPoll?.();
        const s = cloud.session();
        if (s?.user?.id && topic.startsWith('shelf:')) {
          sendRaw({
            topic: 'realtime:' + topic,
            event: 'presence',
            ref: nextRef(),
            payload: { type: 'presence', event: 'track', payload: { user_id: s.user.id, name: entry.me?.name || '', colorIdx: entry.me?.colorIdx ?? 0, joinedAt: now() } }
          });
        }
      } else {
        entry.joined = false;
        startPoll(entry);
      }
      return;
    }
    if (msg.event === 'phx_error' || msg.event === 'phx_close' || (msg.event === 'system' && msg.payload?.status === 'error')) {
      entry.joined = false;
      startPoll(entry);
      return;
    }
    if (msg.event === 'presence_state') {
      entry.presence.clear();
      for (const p of readPresenceMap(msg.payload)) entry.presence.set(p.userId, p);
      entry.onPresence?.([...entry.presence.values()]);
      return;
    }
    if (msg.event === 'presence_diff') {
      applyPresenceDiff(entry, msg.payload);
      return;
    }
    if (msg.event === 'broadcast') {
      const inner = msg.payload?.payload ?? msg.payload;
      const clean = readBroadcastEvent(inner, entry.members);
      if (clean && clean.from !== cloud.userId()) entry.onBroadcast?.(clean);
    }
  }

  function scheduleReconnect() {
    if (reconnectTimer !== null || !channels.size || suspended()) return;
    const delay = Math.min(20000, 1000 * 2 ** Math.min(attempts, 5));
    attempts++;
    emitStatus('poll');
    startAllPolls();
    reconnectTimer = setTimer(() => {
      reconnectTimer = null;
      if (channels.size && !suspended()) ensureSocket();
    }, delay);
  }

  function ensureSocket() {
    if (!channels.size) return;
    if (suspended()) { closeSocket('idle'); return; }
    const s = cloud.session();
    if (!s?.access_token) return;
    lastToken = s.access_token;
    lastUserId = s.user?.id || '';
    const cfg = typeof getConfig === 'function' ? getConfig() : (globalThis.SHELFLIFE_CLOUD_CONFIG || null);
    const resolved = cfg?.url && cfg?.anonKey ? socketUrlFor(cfg) : null;
    if (!resolved) { emitStatus('poll'); startAllPolls(); return; }
    const Ctor = wsCtor();
    const useInjected = !!WebSocketImpl || !!globalThis.SHELFLIFE_WEBSOCKET;
    // Never hit nonexistent *.test domains with native WebSocket in HTTP-only tests.
    if (!Ctor || (!useInjected && resolved.isTestHost)) {
      emitStatus('poll');
      startAllPolls();
      return;
    }
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) {
      for (const entry of channels.values()) if (!entry.joined) sendJoin(entry);
      return;
    }
    stopTimers();
    try {
      ws = new Ctor(resolved.url);
    } catch {
      emitStatus('poll');
      startAllPolls();
      return;
    }
    emitStatus('connecting');
    connectTimer = setTimer(() => {
      connectTimer = null;
      if (![...channels.values()].some(e => e.joined)) { emitStatus('poll'); startAllPolls(); }
    }, CONNECT_GRACE_MS);

    ws.onopen = () => {
      heartbeatTimer = schedule(() => {
        sendRaw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: nextRef() });
      }, HEARTBEAT_MS);
      for (const entry of channels.values()) sendJoin(entry);
    };
    ws.onmessage = handleMessage;
    ws.onerror = () => {
      emitStatus('poll');
      startAllPolls();
    };
    ws.onclose = () => {
      stopTimers();
      ws = null;
      for (const entry of channels.values()) entry.joined = false;
      scheduleReconnect();
    };
  }

  function joinChannel(topic, { members = null, me = {}, onBroadcast = null, onPresence = null, onFallbackPoll = null } = {}) {
    const cleanTopic = String(topic || '').trim();
    if (!/^[a-z0-9:_-]{3,120}$/i.test(cleanTopic)) return null;
    const prev = channels.get(cleanTopic);
    if (prev) stopPoll(prev);
    const entry = {
      topic: cleanTopic,
      members: members instanceof Set ? members : (Array.isArray(members) ? new Set(members.map(cleanUuid).filter(Boolean)) : null),
      me: { name: cleanText(me?.name, 24), colorIdx: intIn(me?.colorIdx, 0, 5) ?? 0 },
      onBroadcast, onPresence, onFallbackPoll,
      presence: new Map(),
      pollTimer: null,
      joinRef: '',
      joined: false
    };
    channels.set(cleanTopic, entry);
    if (!suspended()) ensureSocket();
    return {
      updateMembers(next) { entry.members = next instanceof Set ? next : new Set((next || []).map(cleanUuid).filter(Boolean)); },
      broadcast(rawPayload) { return sendBroadcast(cleanTopic, rawPayload); },
      presenceList() { return [...entry.presence.values()]; },
      leave() { leaveChannel(cleanTopic); }
    };
  }

  function sendBroadcast(topic, rawPayload) {
    if (suspended()) return false;
    const entry = channels.get(topic);
    if (!entry) return false;
    const from = cloud.userId();
    if (!from) return false;
    if (rawPayload?.type === 'wisp') {
      const t = now();
      if (t - lastWispAt < WISP_THROTTLE_MS) return false;
      lastWispAt = t;
    }
    const clean = readBroadcastEvent({ ...rawPayload, from }, null);
    if (!clean) return false;
    return sendRaw({
      topic: 'realtime:' + topic,
      event: 'broadcast',
      ref: nextRef(),
      payload: { type: 'broadcast', event: clean.type, payload: clean }
    });
  }

  function leaveChannel(topic) {
    const entry = channels.get(topic);
    if (!entry) return;
    stopPoll(entry);
    if (ws && ws.readyState === 1 && entry.joined) {
      sendRaw({ topic: 'realtime:' + topic, event: 'phx_leave', payload: {}, ref: nextRef() });
    }
    channels.delete(topic);
    if (!channels.size) closeSocket('idle');
  }

  function leaveAll() {
    for (const entry of channels.values()) stopPoll(entry);
    channels.clear();
    closeSocket('idle');
  }

  function syncEnvironment() {
    if (!channels.size) return;
    if (suspended()) {
      for (const entry of channels.values()) stopPoll(entry);
      closeSocket('idle');
    } else {
      ensureSocket();
    }
  }

  const unsubCloud = cloud?.subscribe?.(() => {
    const uid = cloud.userId() || '';
    const tok = cloud.session()?.access_token || '';
    if (!uid || (lastUserId && uid !== lastUserId)) {
      lastUserId = '';
      lastToken = '';
      leaveAll();
      return;
    }
    if (tok && tok !== lastToken && ws && ws.readyState === 1) {
      lastToken = tok;
      for (const entry of channels.values()) {
        sendRaw({ topic: 'realtime:' + entry.topic, event: 'access_token', payload: { access_token: tok }, ref: nextRef() });
      }
    }
  });

  return {
    joinChannel,
    leaveChannel,
    leaveAll,
    sendBroadcast,
    syncEnvironment,
    mode: () => mode,
    activeTopics: () => [...channels.keys()],
    onStatus(fn) { statusListeners.add(fn); return () => statusListeners.delete(fn); },
    destroy() { unsubCloud?.(); leaveAll(); statusListeners.clear(); }
  };
}
