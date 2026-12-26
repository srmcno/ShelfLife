import { MYSTERIES } from '../content/mysteries.js';
import { PROPS } from '../content/props.js';
import { advanceMystery, beginMystery, mysteryView } from '../engine/mysteries.js';
import { addNote, grantBonusTrust } from '../state.js';
import { awardDiscovery, recordScene } from '../engine/life.js';
import { checkAchievements } from '../engine/achievements.js';
import { checkUnlocks } from '../engine/unlocks.js';
import { remember } from '../engine/stories.js';
import { esc, byId, celebrate, chime } from './retention-kit.js';

// Engraved evidence stamps. No user text, filters, IDs or external images.
const plates={
  drop:'M32 10Q8 38 22 49Q32 57 42 49Q56 38 32 10ZM24 36Q21 43 29 46',
  basket:'M25 39C-9 2 73 2 39 39ZM26 45H38V53H26ZM32 10Q21 26 30 38M32 10Q43 26 34 38M16 24Q32 34 48 24',
  ticket:'M11 21H53V29Q46 32 53 35V43H11V35Q18 32 11 29ZM24 22V42M30 28H44M30 34H39',
  watch:'M27 12V7H37V12M32 14A18 18 0 1 0 32 50A18 18 0 1 0 32 14ZM32 20V32L40 37M18 32H20M44 32H46M32 44V46',
  pear:'M32 21C17 21 27 26 16 37Q10 54 32 51Q54 54 48 37C37 26 47 21 32 21ZM32 21Q32 12 24 9M32 20Q35 8 46 12Q42 22 32 20M22 44Q19 41 22 39',
  nib:'M20 17H44L49 29L32 53L15 29ZM20 22H44M32 53V33A3 3 0 1 0 31 33M25 16V11H39V16',
  buoy:'M32 11A21 21 0 1 0 32 53A21 21 0 1 0 32 11ZM32 22A10 10 0 1 0 32 42A10 10 0 1 0 32 22ZM21 15L27 23M15 21L23 27M43 15L37 23M49 21L41 27M21 49L27 41M15 43L23 37M43 49L37 41M49 43L41 37',
  fork:'M22 11V25Q22 31 30 31L28 50Q32 54 36 50L34 31Q42 31 42 25V11M29 11V25M35 11V25',
  chair:'M19 35V19Q32 5 45 19V35M24 34V23M32 34V19M40 34V23M16 35H48V41H16ZM20 42L18 51M44 42L46 51',
  bell:'M30 15V11H34V15Q44 17 44 30Q44 38 50 42H14Q20 38 20 30Q20 17 30 15ZM26 46Q32 55 38 46M20 36H44',
  mask:'M14 15Q32 22 50 15Q51 44 32 51Q13 44 14 15ZM21 27Q25 23 29 27M35 27Q39 23 43 27M22 33Q32 37 42 33Q32 49 22 33Z',
  candle:'M22 24H42V50H22ZM32 24V17M32 20Q23 19 34 7Q41 18 32 20ZM22 31Q28 24 30 34T38 30Q39 28 42 31M16 51H48',
  key:'M16 32A12 12 0 1 1 32 32A12 12 0 0 1 16 32ZM24 19A4 4 0 1 0 24 27A4 4 0 1 0 24 19ZM30 34L47 51L53 45L48 40L44 44L40 40L44 36L39 31L35 35',
  door:'M16 51V25A16 16 0 1 1 48 25V51M11 51H53M22 50V26Q32 8 42 26V50M35 35H37M22 28H42'
};
function stamp(icon) {
  return '<svg class="ms-stamp" viewBox="0 0 64 64" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="32" cy="32" r="30"/><circle cx="32" cy="32" r="27" stroke-dasharray="1 3"/><path d="'+plates[icon]+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.2"/></svg>';
}
const subject = (text,name) => esc(text.replaceAll('{p}',()=>name));
const storyOf = id => MYSTERIES.find(m=>m.id===id);
const benefits = {clean:'cleanliness',food:'food',fuss:'attention'};
const button = (action,label,i='',small='') => '<button class="btn" type="button" data-ms="'+action+'" data-index="'+i+'"><span>'+label+'</span>'+(small?'<small>'+small+'</small>':'')+'</button>';
const residents = (state,pet) => '<label>Investigator<select id="msPet">'+state.pets.map(p=>'<option value="'+esc(p.id)+'"'+(p===pet?' selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>';
const when = at => new Date(at).toLocaleDateString(undefined,{month:'short',day:'numeric'});
function question(task,pet) {
  const name=esc(pet.name);
  if (PROPS[task]) return 'Place the '+esc(PROPS[task].name)+' beside '+name+' on the same row.'+(task==='lamp'?' Leave it on.':'');
  return {food:'Feed '+name+' individually.',fuss:'Fuss over '+name+'.',clean:'Clean '+name+' up.',game:'Score in an arcade game or finish a court case with '+name+'.',
    edge:'Move '+name+' to the first or last place on any row.',middle:'Put '+name+' in the third or fourth place on any row.'}[task];
}
function heading(story,label,icon) {
  return '<header>'+stamp(icon)+'<div><small>'+label+'</small><h2 id="msTitle" tabindex="-1">'+esc(story.title)+'</h2></div></header>';
}
function catalog(state,v,story,pet) {
  return '<div class="ms-select"><label>Three-day mystery<select id="msFile">'+MYSTERIES.map(s=>{
    const locked=s.id==='tenant' && !v.unlocked;
    return '<option value="'+s.id+'"'+(locked?' disabled':'')+(s===story?' selected':'')+'>'+esc(s.title)+(locked?' · Solve two files':'')+'</option>';
  }).join('')+'</select></label>'+residents(state,pet)+'</div>'+
    heading(story,story.season+(story.id===v.featured?' · Gilded keepsake this season':''),story.paths[0].icon)+
    '<p>'+subject(story.opening,pet.name)+'</p><div class="ms-choices">'+story.paths.map((path,i)=>{
      const endings=v.finds.filter(f=>f.id===story.id && f.route===i).length;
      return button('start',path.choice,i,question(path.task,pet)+(endings?' · '+endings+'/2 endings':''));
    }).join('')+'</div><small>Choose a lead. Each chapter opens on a new day. Your case never expires.</small>';
}
function chapter(state,v) {
  const {active:a,stage,story,path,pet,task,day}=v;
  if (stage==='handover') return heading(story,'Investigator needed',path.icon)+'<p>Your investigator has moved out. Keep their evidence and choose a successor.</p>'+residents(state)+button('handover','Take over');
  const label='Day '+(stage==='wait'?day-1:day)+' of 3 · '+esc(pet.name);
  let body=heading(story,label,path.icon);
  if (stage==='wait') return body+'<p role="status">'+(day===2?'That fits. The reply arrives':'Evidence sealed. The final decision opens')+' on '+when(v.due)+'.</p><small>No deadline. You can leave the shelf as it is.</small>';
  body+='<p>'+subject(day===1?story.opening:day===2?path.reveal:path.question,pet.name)+'</p>';
  if (!v.ready) {
    const tool=PROPS[task];
    return body+'<div class="ms-task"><b>'+(v.crowded?'Full shelf. Swap places instead. ':'')+question(task,pet)+'</b>'+
      (tool?'<small>Use Decorate, then move your investigator beside it.</small><button class="btn" type="button" data-proxy="decorBtn">Decorate</button>':'')+
      (task==='game'?button('game','Open playroom'):button('meet',tool||task==='edge'||task==='middle'?'Place on shelf':'Give care'))+'</div>';
  }
  if (stage==='clue') return body+'<p class="ms-clue">'+esc(path.clue)+'</p><div class="ms-choices">'+path.answers.map((answer,i)=>button('answer',answer,i)).join('')+'</div>'+
    '<small role="status">'+(a.hint?'Look again. '+esc(path.hint):'You can try again without losing anything.')+'</small>';
  if (stage==='proof') return body+button('seal',path.evidence);
  return body+'<div class="ms-choices">'+path.endings.map((end,i)=>{
    const seen=v.finds.some(f=>f.id===a.id && f.route===a.route && f.end===i);
    return button('resolve',end.choice,i,seen?'Already recorded':'+12 '+benefits[end.benefit]+' · +2 Discovery');
  }).join('')+'</div>';
}
function collection(finds) {
  const found=new Set(finds.map(f=>f.id+f.route));
  return '<details id="msArchive"><summary>Evidence drawer · '+found.size+' / '+MYSTERIES.length*2+'</summary>'+
    '<small>'+finds.length+' of '+MYSTERIES.length*4+' endings. Solve two different files to open The previous tenant.</small><div class="ms-drawer">'+
    MYSTERIES.map(story=>story.paths.map((path,i)=>{
      const notes=finds.filter(f=>f.id===story.id && f.route===i);
      if (!notes.length) return '';
      const gilded=notes.some(f=>f.gilt);
      return '<details style="--ms-color:'+(gilded?'#ffcf74':story.color)+'"><summary>'+stamp(path.icon)+'<span>'+esc(path.item)+(gilded?' · Gilded':'')+'</span></summary>'+
        notes.map(f=>'<small>'+esc(story.title)+' · '+when(f.at)+'</small><p>'+subject(path.endings[f.end].text,f.name)+'</p>').join('')+'</details>';
    }).join('')).join('')+'</div></details>';
}

let selected, investigator, previous;
export function renderMysteries(state) {
  const el=byId('mysteries');
  el.hidden=!state.pets.length;
  if (el.hidden) return;
  const v=mysteryView(state);
  const story=storyOf(v.active?.id || v.recent?.id || (selected==='tenant' && !v.unlocked ? null : selected)) || storyOf(v.featured);
  const pet=state.pets.find(p=>p.id===investigator) || state.pets[0];
  const key=JSON.stringify([v.stage,v.ready,v.task,v.featured,v.active,v.recent,v.finds,story.id,pet.id,state.pets.map(p=>[p.id,p.name])]);
  if (key===previous && el.firstElementChild) return;
  previous=key;
  const focused=el.contains(document.activeElement)?document.activeElement:null;
  const drawers=[...el.querySelectorAll('details')].map(d=>d.open);
  let body;
  if (v.active) body=chapter(state,v);
  else if (v.recent) {
    const {route,end,name,fresh}=v.recent, path=story.paths[route];
    body=heading(story,fresh?'New ending':'Revisited',path.icon)+'<p>'+subject(path.endings[end].text,name)+'</p>'+
      '<small>'+esc(path.item)+' · Filed in your evidence drawer</small>'+button('browse','Choose another mystery');
  } else body=catalog(state,v,story,pet);
  el.style.setProperty('--ms-color',story.color);
  el.setAttribute('aria-labelledby','msTitle');
  el.innerHTML=body+collection(v.finds);
  el.querySelectorAll('details').forEach((d,i)=>{ d.open=!!drawers[i]; });
  if (focused?.id) byId(focused.id)?.focus({preventScroll:true});
  else if (focused) byId('msTitle').focus({preventScroll:true});
}

export function initMysteries(state,refresh) {
  const host=byId('mysteries');
  host.addEventListener('change',e=>{
    if (e.target.id==='msFile') selected=e.target.value;
    if (e.target.id==='msPet') investigator=e.target.value;
    renderMysteries(state);
  });
  window.addEventListener('shelflife:state-replacing',()=>{selected=investigator=previous=null;});
  host.addEventListener('click',e=>{
    const b=e.target.closest('[data-ms]');
    if (!b) return;
    const action=b.dataset.ms, now=Date.now(), v=mysteryView(state,now);
    const petId=byId('msPet')?.value || v.pet?.id;
    if (action==='meet') return window.dispatchEvent(new CustomEvent('shelflife:care',{detail:{petId}}));
    if (action==='game') {
      byId('playroomBtn').click();
      const who=byId('playroomResident');
      who.value=petId;
      who.dispatchEvent(new Event('change',{bubbles:true}));
      return;
    }
    const index=Number(b.dataset.index);
    const result=action==='start'?beginMystery(state,byId('msFile').value,index,petId,now)
      :advanceMystery(state,action,action==='handover'?petId:index,now);
    if (result?.pet) {
      const {id,branch,title,text,pet,item}=result;
      if (result.fresh) awardDiscovery(state,'mystery:'+id+':'+branch,2,now);
      const trust=result.firstItem?grantBonusTrust(pet,1,now):0;
      checkAchievements(state,now);
      checkUnlocks(state);
      const receipt=text+' '+item+' filed.'+(trust?' +1 trust.':'');
      remember(state,title,receipt,now,'mystery');
      recordScene(state,'mystery',title,text,[pet.id],now,{key:'mystery:'+id,branch});
      addNote(state,receipt,pet.name,'scheme');
      if (result.firstItem) {celebrate('curio');chime('curio');}
    }
    if (result) refresh();
    else renderMysteries(state);
    byId('msTitle')?.focus({preventScroll:true});
    if (host.getBoundingClientRect().top<0) host.scrollIntoView({block:'start'});
  });
}
