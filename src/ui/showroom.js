import { DECOR_CATALOG, DECOR_KINDS, ROOMS, WOODS, WALLS, ACCENTS } from '../content/decor.js';
import { CABINET_FRAMES, PORTRAIT_FRAMES } from '../content/collections.js';
import { ARCADE_THEMES } from '../content/arcade.js';
import { CROWNS, SETS, activeCrown, cleanLook } from '../content/shop.js';
import { PROP_ART } from '../content/props.js';
import { generateCreature } from '../art/creatures.js';
import { renderPetSprite } from '../art/sprite.js';
import { decorOwned } from '../engine/collections.js';
import { hasFounder } from '../access.js';
import { save, defaultDecor } from '../state.js';

const $ = id => document.getElementById(id);
const node = (tag, cls, text) => {
  const el = document.createElement(tag);
  el.className = cls;
  if (text) el.textContent = text;
  return el;
};
const halves = art => art + '<g transform="translate(400 0) scale(-1 1)">' + art + '</g>';
const star = '<path d="M0 -7Q1 -1 5 0Q1 1 0 7Q-1 1 -5 0Q-1 -1 0 -7" fill="currentColor"/>';
const motifs = {
  moth: halves(`<g class="so-wing"><path fill="#4fc9bd" d="M197 28Q190 18 162 13Q156 26 179 32Q164 47 174 56Q177 43 183 46Q197 49 199 32Z"/>
    <path d="M197 33L164 17M197 33Q176 24 165 23M182 33Q189 33 197 33L177 41" stroke="#144055"/>
    <circle cx="178" cy="25" r="4" fill="#241b38"/><circle cx="179" cy="24" r="1" fill="#fff2d1"/>
    <path d="M199 26Q196 16 189 15" fill="none"/></g>`) +
    '<ellipse cx="200" cy="32" rx="3" ry="11" fill="#ffce7c"/><circle cx="200" cy="23" r="3" fill="#fce7bc"/>',
  moon: `<circle cx="200" cy="32" r="24" fill="#151638"/>
    <g class="so-clock">${Array.from({length:24},(_,i)=>'<path transform="rotate('+i*15+' 200 32)" d="M200 9v'+(i%3 ? 2 : 5)+'"/>').join('')}
    <path d="M200 18v14l9 6" stroke-width="2"/><circle cx="200" cy="32" r="2" fill="#fef4b7"/></g>
    <path d="M199 15a17 17 0 1 0 16 25a17 17 0 0 1-16-25" fill="#ffd791"/>`,
  eye: `<g stroke="#ff9683">${Array.from({length:16},(_,i)=>'<path transform="rotate('+i*22.5+' 200 32)" d="M200 3l2 10h-4Z" fill="#bc4b57"/>').join('')}</g>
    <g class="so-eye"><path d="M168 32Q200 -2 232 32Q200 66 168 32Z" fill="#ffdbaf"/>
    <circle cx="200" cy="32" r="15" fill="#974359"/><circle cx="200" cy="32" r="10" fill="#240d27"/>
    <g transform="translate(200 32)">${star}</g></g>`
};
// Art contains no imported text or SVG ids. Shelf and preview can animate independently.
function ornament(kind) {
  const box = node('div','so-ornament');
  box.dataset.crown = kind;
  box.setAttribute('aria-hidden','true');
  box.innerHTML = `<svg viewBox="0 0 400 64" fill="none" stroke="currentColor" stroke-width="1.2">
    ${halves(`<path d="M2 45Q18 13 47 29T100 38Q129 28 153 38L163 32M10 47Q29 28 48 37T94 45M16 51H148" />
      <path fill="currentColor" d="M7 44Q19 2 38 20Q20 22 7 44M47 24Q67 12 73 25Q60 31 47 24M100 38Q112 16 127 20Q114 22 100 38M85 43Q100 3 71 13Q96 16 85 43"/>
      <path d="M126 26L147 19L162 24M32 35V48" stroke-dasharray="2 2"/>
      <g class="so-twinkle"><g transform="translate(147 19)">${star}</g><g transform="translate(46 11) scale(.7)">${star}</g></g>
      <circle cx="160" cy="32" r="3" fill="currentColor"/><circle cx="130" cy="43" r="3"/>`)}
    <circle cx="200" cy="32" r="30" stroke-dasharray="1 5"/><circle cx="200" cy="32" r="27" fill="#181226"/>
    ${motifs[kind]}</svg>`;
  return box;
}

export function mountFounder(state) {
  const wrap = $('cabinetWrap');
  if (!wrap) return;
  const current = $('founderInlay'), owned = hasFounder(state);
  const kind = owned ? activeCrown(state) : '';
  if (owned && current?.dataset.crown === kind) return;
  current?.remove();
  if (!owned) return;
  const inlay = node('div','so-inlay');
  inlay.id = 'founderInlay';
  inlay.dataset.crown = kind;
  if (kind) inlay.append(ornament(kind));
  const badge = node('span','so-badge','Founder');
  badge.innerHTML = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9" fill="none" stroke="currentColor"/>' + star + '</svg>Founder';
  inlay.append(badge);
  wrap.before(inlay);
}

export function effectiveDecor(state) {
  const fallback = defaultDecor(), look = cleanLook(state.decor, fallback);
  for (const kind of DECOR_KINDS) if (!decorOwned(state, kind + ':' + look[kind])) look[kind] = fallback[kind];
  return look;
}

const tags = {room:'Room',wall:'Walls',wood:'Wood',accent:'Accent'};
function gallery() {
  const host = $('showGallery');
  if (host.childElementCount) return;
  for (const [heading,items,cls] of [['Cabinet',CABINET_FRAMES,'col-frame-sample fr-'],
    ['Portraits',PORTRAIT_FRAMES,'pf-sample pf-'],['Arcade',ARCADE_THEMES,'so-arena ']]) {
    const group = node('div','show-grid');
    for (const item of items) {
      if (item.id === 'plain' || item.id === 'dusk') continue;
      const tile = node('div','show-tile');
      const sample = node('span',cls+item.id);
      if (item.sky) sample.style.background = 'radial-gradient(circle at 65% 23%,'+item.star+' 2px,transparent 3px),linear-gradient('+[...item.sky,item.glow].join(',')+')';
      tile.append(sample,node('span','',item.name || item.title));
      group.append(tile);
    }
    host.append(node('h4','',heading),group);
  }
}

// One occupied row at a time keeps even an all-drawn, 36-resident household inexpensive.
function shelfRows(state) {
  const pieces = new Map([...state.pets,...state.props].map(p=>[p.id,p]));
  const rows = [];
  for (let i=0; i<state.slots.length; i+=6) {
    const row = state.slots.slice(i,i+6).map(id=>pieces.get(id));
    if (row.some(Boolean)) rows.push(row);
  }
  if (!rows.length) return [[null,null,{id:'sample',art:{creature:generateCreature({seed:'showroom'})}},null,{kind:'lamp'},null]];
  return rows;
}

export function createShowroom(state, applyDecor, select) {
  const stage = $('showWindow'), fields = new Map();
  let edition, sets, look, crown, cursor, before, mixed, rows, row;
  const currentCrown = () => hasFounder(state) ? activeCrown(state) : '';
  const allowed = () => (!crown || hasFounder(state)) &&
    DECOR_KINDS.every(k=>decorOwned(state,k+':'+look[k]));

  function makeRow() {
    const line = node('div','show-row');
    rows[row].forEach(piece => {
      const cell = node('span','show-slot');
      if (piece?.art) cell.append(renderPetSprite({...piece, art:{...piece.art}}));
      else if (piece && Object.hasOwn(PROP_ART,piece.kind)) cell.innerHTML = PROP_ART[piece.kind];
      line.append(cell);
    });
    stage.querySelector('.show-row')?.remove();
    stage.append(line);
    cycle.hidden = rows.length === 1;
    cycle.textContent = 'Row ' + (row+1) + ' of ' + rows.length + ' ›';
  }

  function paint() {
    const design = before ? effectiveDecor(state) : look;
    const kind = before ? currentCrown() : crown;
    stage.className = 'show-window wall-' + design.wall;
    for (const [k,v] of Object.entries(ROOMS[design.room].vars)) stage.style.setProperty(k,v);
    stage.style.setProperty('--wood',WOODS[design.wood].wood);
    stage.style.setProperty('--wood-lip',WOODS[design.wood].lip);
    stage.style.setProperty('--pink',ACCENTS[design.accent].c);
    stage.querySelector('.so-ornament')?.remove();
    if (kind) stage.append(ornament(kind));
    stage.setAttribute('aria-label',[ROOMS[design.room].name,WALLS[design.wall],WOODS[design.wood].name,ACCENTS[design.accent].name,CROWNS[kind]||''].filter(Boolean).join(', '));
    $('showName').textContent = before ? 'Your shelf' : mixed ? 'Custom room' : sets[cursor].name;
    $('showNo').textContent = (!state.pets.length ? 'Sample · ' : '') + (before ? 'Current room' :
      (cursor+1) + ' of ' + sets.length + (allowed() ? ' · Available to use' : ' · Preview'));
    $('showCompare').textContent = before ? 'Show after' : 'Show before';
    $('showCompare').setAttribute('aria-pressed',String(before));
    $('showApply').hidden = before || !allowed();
    $('showShare').disabled = before || !state.pets.length;
    $('showShare').textContent = crown ? 'Share colors' : 'Share design';
    $('showResult').textContent = '';
    for (const [k,field] of fields) {
      field.disabled = before;
      field.value = design[k];
      for (const opt of field.options) {
        const item = DECOR_CATALOG[k][opt.value];
        opt.textContent = (item.name || item) + (decorOwned(state,k+':'+opt.value) ? '' : ' · Preview');
      }
    }
  }

  function choose(index) {
    cursor = (index + sets.length) % sets.length;
    mixed = before = false;
    look = { ...sets[cursor].decor };
    crown = sets[cursor].crown;
    paint();
  }

  function pick(id, friend) {
    edition = id;
    sets = SETS[id];
    if (friend) sets = [{name:'Friend’s room', decor:cleanLook(friend,defaultDecor()), crown:''}, ...sets];
    for (const button of document.querySelectorAll('#storeVeil [data-edition]'))
      button.setAttribute('aria-pressed',String(button.dataset.edition===edition));
    choose(0);
    select(edition);
  }

  const cycle = node('button','show-cycle');
  cycle.type = 'button';
  cycle.addEventListener('click',()=>{ row = (row+1) % rows.length; makeRow(); });
  stage.after(cycle);
  for (const k of DECOR_KINDS) {
    const label = node('label','',tags[k]), field = node('select','');
    for (const [key,item] of Object.entries(DECOR_CATALOG[k])) field.add(new Option(item.name || item,key));
    field.addEventListener('change',()=>{ look[k] = field.value; mixed = true; paint(); });
    fields.set(k,field);
    label.append(field);
    $('showFields').append(label);
  }
  $('showExtras').addEventListener('toggle',()=>{ if ($('showExtras').open) gallery(); });
  $('showApply').addEventListener('click',()=>{
    if (!allowed() || before) return;
    Object.assign(state.decor,look);
    if (crown) state.decor.crown = crown;
    else delete state.decor.crown;
    applyDecor(state);
    const saved = save();
    paint();
    $('showResult').textContent = saved ? 'Room applied to your shelf.' : 'Applied in memory only. Free some space and save again.';
  });
  $('showShare').addEventListener('click',()=>{
    if (!before && state.pets.length) window.dispatchEvent(new CustomEvent('shelflife:share-look',{detail:{decor:{...look}}}));
  });
  $('showCompare').addEventListener('click',()=>{ before = !before; paint(); });
  $('showPrev').addEventListener('click',()=>choose(cursor-1));
  $('showNext').addEventListener('click',()=>choose(cursor+1));
  for (const button of document.querySelectorAll('#storeVeil [data-edition]'))
    button.addEventListener('click',()=>pick(button.dataset.edition));

  return {
    // Keep just the selected catalog entries. Rebuild the shelf and ownership
    // from the active household when the player returns from sign-in.
    draft() {
      return {
        edition, cursor, row, mixed,
        look: cleanLook(look, defaultDecor()),
        friend: sets !== SETS[edition] ? cleanLook(sets[0].decor, defaultDecor()) : null
      };
    },
    open(friend, id, draft) {
      $('showMaterials').open = $('showExtras').open = false;
      rows = shelfRows(state);
      row = Math.max(0, rows.findIndex(r => r.some(p=>p?.art)));
      if (Number.isInteger(draft?.row) && rows[draft.row]) row = draft.row;
      makeRow();
      if (!draft) { pick(id, friend); return; }
      pick(draft.edition === 'founder' ? 'founder' : 'style', draft.friend);
      if (Number.isInteger(draft.cursor) && sets[draft.cursor]) choose(draft.cursor);
      if (draft.mixed === true) {
        look = cleanLook(draft.look, look);
        mixed = true;
        paint();
      }
    },
    refresh() { if (look) paint(); },
    close() { rows = look = null; stage.replaceChildren(); }
  };
}
