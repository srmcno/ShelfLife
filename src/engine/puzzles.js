// Each board has a known solution. Saves only contain player choices, never
// the layout, rules, computed score or pending reward of an unfinished board.
export const PUZZLES = ['lights', 'pairs', 'path', 'dials'];
export const LEVELS = 12;
const switches = [
  [4], [0,8], [1,3], [2,4,6], [1,5,7,8], [0,1,4,6,8],
  [0,6,13], [3,4,10,15], [2,7,8,9,14], [0,1,3,6,10,15],
  [1,3,4,6,11,12,14], [0,1,3,5,6,8,11,14]
];
const trails = [
  [8,7,4,5,2], [5,4,1,0,3,6,7], [2,5,8,7,6,3,4,1], [8,7,6,3,0,1,2,5,4],
  [3,2,6,7,11,10,14,13,9,5,1], [8,4,0,1,5,9,10,11,15,14,13,12],
  [15,14,13,12,8,4,0,1,5,6,10,11,7,3], [12,8,4,0,1,5,9,13,14,10,11,7,3,2,6],
  [8,7,12,11,10,15,20,21,16,17,18,19,14,9,4,3],
  [5,10,11,12,17,16,15,20,21,22,23,18,19,14,9,8,3,2],
  [22,17,12,13,18,23,24,19,14,9,4,3,2,7,6,1,0,5,10,11,16],
  [17,16,11,12,13,8,9,14,19,24,23,22,21,20,15,10,5,0,1,6,7,2,3]
];

function adjacent(a, b, width) {
  return Math.abs(a % width - b % width) + Math.abs(Math.floor(a / width) - Math.floor(b / width)) === 1;
}
function toggle(bits, tile, width, links = null) {
  for (let j = 0; j < width * width; j++) {
    if (j === tile || adjacent(tile, j, width)) bits ^= 1 << j;
  }
  if (Array.isArray(links)) {
    for (const [a, b] of links) {
      if (tile === a) bits ^= 1 << b;
      else if (tile === b) bits ^= 1 << a;
    }
  }
  return bits;
}
function daySeed(day, salt = 0) {
  const [y, m, d] = String(day || '2026-01-01').split('-').map(Number);
  let s = (((y || 2026) * 372 + (m || 1) * 31 + (d || 1)) * 2654435761 + salt * 1013904223) >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function buildTrail(width, length, rnd) {
  const size = width * width;
  const start = Math.floor(rnd() * size);
  const path = [start];
  const seen = new Set([start]);
  let steps = 0;
  function dfs() {
    if (path.length >= length) return true;
    if (++steps > 600) return false;
    const cur = path.at(-1);
    const nexts = [];
    for (let j = 0; j < size; j++) if (!seen.has(j) && adjacent(cur, j, width)) nexts.push(j);
    for (let i = nexts.length - 1; i > 0; i--) {
      const k = Math.floor(rnd() * (i + 1));
      [nexts[i], nexts[k]] = [nexts[k], nexts[i]];
    }
    for (const n of nexts) {
      path.push(n); seen.add(n);
      if (dfs()) return true;
      path.pop(); seen.delete(n);
    }
    return false;
  }
  return dfs() ? path : trails[11].slice(0, Math.min(length, trails[11].length));
}
// Once the first row is chosen, each dark candle can only be lit from below.
// Try at most 16 first rows so a hint always follows a shortest solution.
function solve(bits, width, links = null) {
  let best;
  for (let first = 0; first < 1 << width; first++) {
    let dark = bits;
    const moves = [];
    for (let i = 0; i < width * width; i++) {
      if (i < width ? first & 1 << i : dark & 1 << (i - width)) {
        dark = toggle(dark, i, width, links);
        moves.push(i);
      }
    }
    if (!dark && (!best || moves.length < best.length)) best = moves;
  }
  return best;
}
function deck(level) {
  const size = [6,8,10,12,16,20][Math.floor(level / 2)];
  const cards = Array.from({length:size}, (_, i) => i % (size / 2));
  let seed = (level + 1) * 871;
  for (let i = size - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [cards[j], cards[i]] = [cards[i], cards[j]];
  }
  return cards;
}

// Each clock turns itself and the next linked clock. In a chain the
// first clock fixes its own move count mod 4. In a ring try all four
// possibilities for the last one, retaining the shortest legal solution.
function dialSolution(b) {
  let best=null;
  for (let carry=0;carry<(b.ring?4:1);carry++) {
    const steps=[];
    let prev=carry;
    for (let i=0;i<b.size;i++) {
      prev=(8-b.dials[i]-prev)%4;
      for(let j=0;j<prev;j++) steps.push(i);
    }
    if ((!b.ring || prev===carry) && (!best || steps.length<best.length)) best=steps;
  }
  return best;
}
function turnDial(b,i) {
  b.dials[i]=(b.dials[i]+1)%4;
  const next=(i+1)%b.size;
  if (next || b.ring) b.dials[next]=(b.dials[next]+1)%4;
}
function clocks(b,seed,saved) {
  b.ring=!!b.day || b.level>=6;
  b.width=b.ring?2:3;
  b.size=b.width**2;
  b.dials=Array(b.size).fill(0);
  const rnd=daySeed(seed,83);
  const taps=2+(b.day?4:b.level%6);
  for(let k=0;k<taps;k++) {
    const i=Math.floor(rnd()*b.size);
    for(let j=0;j<3;j++) turnDial(b,i);
  }
  if (b.dials.every(x=>x===0)) turnDial(b,0);
  b.goal=dialSolution(b).length;
  b.taps=Array(b.size).fill(0);
  if (Array.isArray(saved?.taps) && saved.taps.length===b.size &&
      saved.taps.every(v=>Number.isInteger(v)&&v>=0&&v<=3) &&
      Number.isInteger(saved.moves) && saved.moves>=saved.taps.reduce((n,x)=>n+x,0)) {
    b.taps=[...saved.taps];
    b.taps.forEach((n,i)=>{for(let k=0;k<n;k++)turnDial(b,i);});
    if (b.dials.every(x=>x===0)) return clocks(b,seed,null);
    b.moves=Math.min(99999,saved.moves);
    b.hints=Number.isInteger(saved.hints)?Math.min(99999,Math.max(0,saved.hints)):0;
  }
  return b;
}
export function board(kind, level, saved) {
  const b = { kind, level, moves: 0, hints: 0, won: false };
  if(kind==='dials') return clocks(b,'2026-0-'+(level+1),saved);
  if (kind === 'lights') {
    b.width = level < 6 ? 3 : 4;
    b.size = b.width ** 2;
    b.dark = switches[level].reduce((d, i) => toggle(d, i, b.width), 0);
    b.goal = solve(b.dark, b.width).length;
    // Any change must still be reachable by legal moves.
    if (Number.isInteger(saved?.dark) && saved.dark > 0 && saved.dark < 2 ** b.size && solve(saved.dark, b.width)) b.dark = saved.dark;
  } else if (kind === 'pairs') {
    b.cards = deck(level);
    b.size = b.cards.length;
    b.width = b.size === 6 ? 3 : b.size % 4 ? 5 : 4;
    if (b.size === 20) b.width = 5;
    b.goal = b.size / 2 + Math.ceil(b.size / 4);
    b.matched = [];
    b.open = [];
    if (Array.isArray(saved?.matched)) {
      for (const i of saved.matched.slice(0, b.size / 2 - 1)) {
        if (b.cards.includes(i) && !b.matched.includes(i)) b.matched.push(i);
      }
    }
    if (Array.isArray(saved?.open)) {
      for (const i of saved.open.slice(0, 2)) {
        if (Number.isInteger(i) && i >= 0 && i < b.size && !b.matched.includes(b.cards[i]) &&
            b.cards[i] !== b.cards[b.open[0]]) b.open.push(i);
      }
    }
  } else {
    b.width = 3 + Math.floor(level / 4);
    b.size = b.width ** 2;
    b.route = trails[level];
    b.goal = b.route.length - 1;
    b.steps = [b.route[0]];
    if (Array.isArray(saved?.steps)) {
      for (const i of saved.steps.slice(1, b.goal)) {
        if (!canStep(b, i)) break;
        b.steps.push(i);
      }
    }
  }
  for (const k of ['moves','hints']) if (Number.isInteger(saved?.[k]) && saved[k] > 0) b[k] = Math.min(saved[k], 99999);
  return b;
}

export function snapshot(b) {
  if (b.kind==='dials') return {moves:b.moves,hints:b.hints,taps:[...b.taps]};
  const { moves, hints, steps, dark, matched, open, collapsed, misses, mimicShifted } = b;
  const out = { moves, hints, steps, dark, matched, open };
  if (Array.isArray(collapsed) && collapsed.length) out.collapsed = [...collapsed];
  if (misses) out.misses = misses;
  if (mimicShifted) out.mimicShifted = true;
  return out;
}
export function normalizePuzzles(raw) {
  const best = {}, runs = {};
  for (const kind of PUZZLES) for (let level = 0; level < LEVELS; level++) {
    const id = kind + level, score = raw?.best?.[id], run = raw?.runs?.[id];
    if ([1,2,3].includes(score)) best[id] = score;
    if (run && typeof run === 'object') runs[id] = snapshot(board(kind, level, run));
  }
  const daily = { day: '', solved: [] };
  if (typeof raw?.daily?.day === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(raw.daily.day)) {
    daily.day = raw.daily.day;
    const ids = dailyBoards(daily.day);
    const starsOut = {};
    if (raw.daily.stars && typeof raw.daily.stars === 'object') {
      for (const kind of PUZZLES) {
        const s = raw.daily.stars[kind];
        if ([1,2,3].includes(s)) starsOut[kind] = s;
      }
    }
    const done = Array.isArray(raw.daily.solved) ? raw.daily.solved.slice(0,3) : [];
    daily.solved = ids.filter((id, i) => (best[id] || starsOut[PUZZLES[i]]) && done.includes(id));
    if (Object.keys(starsOut).length) daily.stars = starsOut;
    const runsOut = {};
    if (raw.daily.runs && typeof raw.daily.runs === 'object') {
      for (const kind of PUZZLES) {
        const r = raw.daily.runs[kind];
        if (r && typeof r === 'object') runsOut[kind] = snapshot(dailyBoard(kind, daily.day, r));
      }
    }
    if (Object.keys(runsOut).length) daily.runs = runsOut;
  }
  const dailyHistory=[...new Set((Array.isArray(raw?.dailyHistory)?raw.dailyHistory:[])
    .filter(k=>typeof k==='string' && /^\d{4}-([0-9]|1[01])-([1-9]|[12]\d|3[01])$/.test(k)))].slice(-14);
  return { best, runs, daily, dailyHistory, last: typeof raw?.last === 'string' && Object.hasOwn(runs, raw.last) ? raw.last : '' };
}
// The shared local date selects one board of each kind. Rotate the three
// at different rates so a given level turns up with different companions.
export function dailyBoards(day) {
  const [year,month,date] = day.split('-').map(Number);
  const serial = Math.floor(Date.UTC(year,month,date) / 86400000);
  return PUZZLES.slice(0,3).map((kind,i) => kind + ((serial * [1,5,7][i] + Math.floor(serial / [144,12,8][i]) + i * 3) % LEVELS));
}
// Deterministic fresh puzzle generated from the calendar day so Daily Trio
// stays genuinely new every day instead of cycling the same 36 layouts forever.
export function dailyBoard(kind, day, saved = null) {
  const salt = PUZZLES.indexOf(kind) + 1;
  const rnd = daySeed(day, salt * 31 + 7);
  const b = { kind, level: 0, day, dailyProcedural: true, moves: 0, hints: 0, won: false, chapter: 2 };
  if(kind==="dials") return clocks(b,day,saved);
  if (kind === 'lights') {
    b.width = 4;
    b.size = 16;
    const moves = new Set();
    const target = 5 + Math.floor(rnd() * 3);
    while (moves.size < target) moves.add(Math.floor(rnd() * b.size));
    const seq = [...moves];
    // Chapter 2 twist: one linked brass channel connecting two distant candles.
    const a = Math.floor(rnd() * b.size);
    let c = (a + 5 + Math.floor(rnd() * 7)) % b.size;
    if (adjacent(a, c, b.width) || c === a) c = (c + 3) % b.size;
    b.links = [[a, c]];
    b.dark = seq.reduce((d, i) => toggle(d, i, b.width, b.links), 0);
    if (!b.dark) b.dark = toggle(0, 5, b.width, b.links);
    b.solution = seq;
    b.goal = seq.length;
    if (Number.isInteger(saved?.dark) && saved.dark > 0 && saved.dark < 2 ** b.size) b.dark = saved.dark;
  } else if (kind === 'pairs') {
    const size = 16;
    const cards = Array.from({ length: size }, (_, i) => i % (size / 2));
    for (let i = size - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [cards[j], cards[i]] = [cards[i], cards[j]];
    }
    b.cards = cards;
    b.size = size;
    b.width = 4;
    b.goal = size / 2 + Math.ceil(size / 4);
    b.matched = [];
    b.open = [];
    // Chapter 2 twist: one Mimic pair that shifts seats after two misses.
    b.mimicPair = Math.floor(rnd() * (size / 2));
    b.misses = 0;
    b.mimicShifted = false;
    if (saved?.mimicShifted === true) {
      const seats = [];
      b.cards.forEach((c, idx) => { if (c === b.mimicPair) seats.push(idx); });
      const other = b.cards.findIndex(c => c !== b.mimicPair);
      if (seats.length === 2 && other >= 0) {
        [b.cards[seats[0]], b.cards[other]] = [b.cards[other], b.cards[seats[0]]];
        b.mimicShifted = true;
      }
    }
    if (Number.isInteger(saved?.misses) && saved.misses > 0) b.misses = Math.min(saved.misses, 999);
    if (Array.isArray(saved?.matched)) {
      for (const m of saved.matched.slice(0, b.size / 2 - 1)) {
        if (b.cards.includes(m) && !b.matched.includes(m)) b.matched.push(m);
      }
    }
    if (Array.isArray(saved?.open)) {
      for (const o of saved.open.slice(0, 2)) {
        if (Number.isInteger(o) && o >= 0 && o < b.size && !b.matched.includes(b.cards[o]) &&
            b.cards[o] !== b.cards[b.open[0]]) b.open.push(o);
      }
    }
  } else {
    b.width = 4;
    b.size = 16;
    b.route = buildTrail(4, 12 + Math.floor(rnd() * 4), rnd);
    // Chapter 2 twist: a Sub-Key stone unlocks the barred exit gate, and one cracked stone crumbles behind you.
    b.subkey = b.route[Math.max(1, Math.floor(b.route.length * 0.45))];
    b.hasSubkey = false;
    b.cracked = [b.route[Math.max(2, Math.floor(b.route.length * 0.7))]];
    b.collapsed = [];
    b.goal = b.route.length - 1;
    b.steps = [b.route[0]];
    if (Array.isArray(saved?.steps)) {
      for (const step of saved.steps.slice(1, b.goal)) {
        if (!move(b, step)) break;
      }
    }
    if (Array.isArray(saved?.collapsed)) {
      for (const cIdx of saved.collapsed) {
        if (b.cracked.includes(cIdx) && !b.collapsed.includes(cIdx)) b.collapsed.push(cIdx);
      }
    }
  }
  for (const k of ['moves','hints']) if (Number.isInteger(saved?.[k]) && saved[k] > 0) b[k] = Math.min(saved[k], 99999);
  return b;
}
export function completeDaily(puzzles, id, day) {
  const ids = dailyBoards(day);
  if (!ids.includes(id)) return false;
  if (puzzles.daily.day !== day) puzzles.daily = { day, solved: [] };
  const done = puzzles.daily.solved;
  if (done.includes(id)) return false;
  done.push(id);
  if (done.length!==ids.length) return false;
  puzzles.dailyHistory=[...new Set([...(puzzles.dailyHistory||[]),day])].slice(-14);
  return true;
}
export function canStep(b, i) {
  if (!b.route.includes(i) || b.steps.includes(i) || !adjacent(b.steps.at(-1), i, b.width)) return false;
  if (Array.isArray(b.collapsed) && b.collapsed.includes(i)) return false;
  if (i === b.route.at(-1)) {
    if (b.subkey != null && !b.hasSubkey && !b.steps.includes(b.subkey)) return false;
    return b.steps.length === b.goal;
  }
  return true;
}
export function hint(b) {
  if(b.kind==="dials") return dialSolution(b)[0] ?? -1;
  if (b.kind === 'lights') {
    const solved = solve(b.dark, b.width, b.links);
    if (solved?.length) return solved[0];
    if (Array.isArray(b.solution) && b.solution.length) return b.solution[0];
    return 0;
  }
  if (b.kind === 'pairs') {
    if (b.open.length !== 1) return b.cards.findIndex(c => !b.matched.includes(c));
    return b.cards.findIndex((c,i) => i !== b.open[0] && c === b.cards[b.open[0]]);
  }
  // If the player went off the authored route, show a step back first unless a cracked stone sealed it.
  if (b.steps.every((v,i) => v === b.route[i])) return b.route[b.steps.length];
  const prev = b.steps.at(-2);
  if (Array.isArray(b.collapsed) && b.collapsed.includes(prev)) return -1;
  return prev;
}
export function move(b, i) {
  if (b.won || !Number.isInteger(i) || i < 0 || i >= b.size) return false;
  if (b.kind==='dials') {
    turnDial(b,i);
    b.taps[i]=(b.taps[i]+1)%4;
    b.moves++;
    b.won=b.dials.every(x=>x===0);
  } else if (b.kind === 'lights') {
    b.dark = toggle(b.dark, i, b.width, b.links);
    b.moves++;
    b.won = !b.dark;
  } else if (b.kind === 'pairs') {
    if (b.matched.includes(b.cards[i]) || (b.open.length === 1 && b.open[0] === i)) return false;
    if (b.open.length === 2) b.open = [];
    b.open.push(i);
    if (b.open.length === 2) {
      b.moves++;
      if (b.cards[b.open[0]] === b.cards[i]) {
        b.matched.push(b.cards[i]);
        b.open = [];
      } else if (b.mimicPair != null && !b.mimicShifted && !b.matched.includes(b.mimicPair)) {
        b.misses = (b.misses || 0) + 1;
        if (b.misses >= 2) {
          const seats = [];
          b.cards.forEach((c, idx) => { if (c === b.mimicPair) seats.push(idx); });
          const other = b.cards.findIndex((c, idx) => c !== b.mimicPair && !b.matched.includes(c) && !b.open.includes(idx));
          if (seats.length === 2 && other >= 0 && !b.open.includes(seats[0])) {
            [b.cards[seats[0]], b.cards[other]] = [b.cards[other], b.cards[seats[0]]];
            b.mimicShifted = true;
            b.lastMimicShift = [seats[0], other];
          }
        }
      }
    }
    b.won = b.matched.length * 2 === b.size;
  } else {
    delete b.blockedByCollapse;
    if (i === b.steps.at(-2)) {
      if (Array.isArray(b.collapsed) && b.collapsed.includes(i)) {
        b.blockedByCollapse = true;
        return false;
      }
      b.steps.pop();
      if (b.subkey != null) b.hasSubkey = b.steps.includes(b.subkey);
    } else if (canStep(b, i)) {
      const prev = b.steps.at(-1);
      if (Array.isArray(b.cracked) && b.cracked.includes(prev)) {
        b.collapsed = b.collapsed || [];
        if (!b.collapsed.includes(prev)) b.collapsed.push(prev);
      }
      b.steps.push(i);
      if (b.subkey != null && i === b.subkey) b.hasSubkey = true;
      b.moves++;
    } else return false;
    b.won = b.steps.length === b.route.length;
  }
  return true;
}
export function stars(b) {
  return !b.won ? 0 : b.hints || b.moves > b.goal * 2 ? 1 : b.moves > b.goal ? 2 : 3;
}
