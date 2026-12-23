// A self-contained save record. Avoid importing the state singleton here; it
// calls normalizeMysteries while loading a household, before UI code runs.
import { MYSTERIES } from '../content/mysteries.js';
import { activeSeason } from './seasons.js';

const find = id => MYSTERIES.find(m=>m.id===id);
const side = n => n===0 || n===1;
const number = x => Number.isSafeInteger(x) && x>=0 ? x : 0;
const time = x => x<1e14 ? number(x) : 0;
const short = x => typeof x==='string' ? x.slice(0,100) : '';
const morning = at => {
  const d = new Date(at);
  d.setHours(24,0,0,0);
  return d.getTime();
};
export function featuredMystery(now=Date.now()) {
  if (activeSeason(now)?.id==='thin-season') return 'thin';
  return ['frost','root','tide','leaves'][Math.floor((new Date(now).getMonth()+1)%12/3)];
}
function eligible(finds, id) {
  return id!=='tenant' || new Set(finds.map(f=>f.id)).size>=2;
}
export function normalizeMysteries(state) {
  const raw = state.mysteries;
  const m = state.mysteries = {finds:[],active:null,recent:null};
  // Permanent receipts remain independent of rolling album and note limits.
  for (const f of Array.isArray(raw?.finds) ? raw.finds : []) {
    if (!find(f?.id) || !side(f.route) || !side(f.end) ||
        m.finds.some(x=>x.id===f.id && x.route===f.route && x.end===f.end)) continue;
    m.finds.push({id:f.id,route:f.route,end:f.end,at:time(f.at),name:short(f.name),gilt:f.gilt===true});
  }
  const a = raw?.active;
  if (find(a?.id) && eligible(m.finds,a.id) && side(a.route) && short(a.petId) && time(a.started)) {
    const solved = time(a.solved)>=a.started ? a.solved : 0;
    const sealed = solved && time(a.sealed)>=Math.max(solved,morning(a.started)) ? a.sealed : 0;
    m.active = {id:a.id,route:a.route,petId:short(a.petId),started:a.started,solved,sealed,
      baseline:number(a.baseline),hint:a.hint===true};
  } else if (raw?.recent) {
    const {id,route,end} = raw.recent;
    if (m.finds.some(f=>f.id===id && f.route===route && f.end===end))
      m.recent={id,route,end,name:short(raw.recent.name),fresh:raw.recent.fresh===true};
  }
  return m;
}
const ledger = s => s.mysteries ?? normalizeMysteries(s);
const petById = (state,id) => state.pets.find(p=>p.id===id);
const progress = (pet,task) => task==='game' ? number(pet.arcadeRuns)+number(pet.courtCases) : number(pet.careLog?.[task]);
const taskFor = (path,active) => active.solved ? path.proof : path.task;
const tools = ['lamp','bowl','tub','yarn'];

function met(state,pet,task,baseline) {
  if (!pet) return false;
  const i=state.slots.indexOf(pet.id);
  if (task==='edge') return i>=0 && [0,5].includes(i%6);
  if (task==='middle') return i>=0 && [2,3].includes(i%6);
  if (tools.includes(task)) return i>=0 && state.props.some(p=>{
    if (p.kind!==task || (task==='lamp' && state.theatre?.lamps?.[p.id]===false)) return false;
    const j=state.slots.indexOf(p.id);
    return j>=0 && Math.floor(i/6)===Math.floor(j/6) && Math.abs(i-j)===1;
  });
  return progress(pet,task)>baseline;
}

export function mysteryView(state,now=Date.now()) {
  const {active:a,finds,recent} = ledger(state);
  const featured=featuredMystery(now);
  const base={active:a,recent,finds,featured,unlocked:eligible(finds,'tenant'),ready:false};
  if (!a) return {...base,stage:recent?'ending':'pick',title:find(recent?.id)?.title};
  const story=find(a.id), path=story.paths[a.route], pet=petById(state,a.petId);
  const day=a.sealed?3:a.solved?2:1;
  const proof=day===3?null:taskFor(path,a);
  // No resident has to move out to make space for a prop. Occupied
  // positions are swappable even with all eighteen places taken.
  const crowded=tools.includes(proof) && state.pets.length>=state.slots.length;
  const task=crowded ? (proof==='lamp' || proof==='tub' ? 'edge':'middle') : proof;
  const due=day===1?a.started:morning(a.sealed || a.started);
  const stage=!pet?'handover':now<due?'wait':day===1?'clue':day===2?'proof':'choice';
  return {...base,story,title:story.title,path,pet,task,crowded,day,due,stage,
    ready:stage==='choice' || (stage!=='wait' && met(state,pet,task,a.baseline))};
}

export function beginMystery(state,id,route,petId,now=Date.now()) {
  const m=ledger(state), story=find(id), pet=petById(state,petId);
  if (m.active || !story || !side(route) || !pet || !time(now) || !eligible(m.finds,id)) return false;
  m.recent=null;
  m.active={id,route,petId,started:now,solved:0,sealed:0,hint:false,baseline:progress(pet,story.paths[route].task)};
  return true;
}

// The controller consumes a resolution just once in the same synchronous
// transaction, filing the album, Discovery and trust through their usual APIs.
export function advanceMystery(state,action,value,now=Date.now()) {
  const m=ledger(state);
  if (action==='browse' && !m.active) {m.recent=null;return true;}
  const {active:a,ready,stage,pet,path,story,task}=mysteryView(state,now);
  if (!a || !time(now)) return false;
  if (action==='handover' && stage==='handover') {
    const next=petById(state,value);
    if (!next) return false;
    a.petId=value;
    a.baseline=progress(next,task);
    return true;
  }
  if (!ready) return false;
  if (action==='answer' && stage==='clue' && Number.isInteger(value) && path.answers[value]) {
    if (value!==path.answer) {a.hint=true;return true;}
    a.solved=now;
    a.baseline=progress(pet,path.proof);
    return true;
  }
  if (action==='seal' && stage==='proof') {a.sealed=now;return true;}
  if (action!=='resolve' || stage!=='choice' || !side(value)) return false;
  const old=m.finds.find(f=>f.id===a.id && f.route===a.route && f.end===value);
  const firstItem=!m.finds.some(f=>f.id===a.id && f.route===a.route);
  const gilt=featuredMystery(a.started)===a.id;
  if (!old) m.finds.push({id:a.id,route:a.route,end:value,name:pet.name,at:now,gilt});
  else if (gilt) old.gilt=true;
  m.active=null;
  m.recent={id:a.id,route:a.route,end:value,name:pet.name,fresh:!old};
  const end=path.endings[value];
  if (!old) pet.needs[end.benefit]=Math.min(100,pet.needs[end.benefit]+12);
  return {id:a.id,title:story.title,branch:a.route+'-'+value,pet,firstItem,fresh:!old,
    text:end.text.replaceAll('{p}',()=>pet.name),item:path.item,benefit:end.benefit};
}
