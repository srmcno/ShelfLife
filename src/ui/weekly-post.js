import { postView,collectPost } from '../engine/weekly-post.js';
import { previewCare } from '../engine/care.js';
import { isAsleep, worstNeed } from '../engine/tick.js';
import { save } from '../state.js';
import { toast } from './toast.js';
import { celebrate,chime } from './retention-kit.js';

function startActivity(state, index) {
  if (!state.pets.length || document.querySelector('.veil.open')) return;
  const fire = (action, detail) => window.dispatchEvent(new CustomEvent('shelflife:' + action, {detail}));
  if (index === 0) {
    const score = pet => (isAsleep(pet) ? 110 : 0) + pet.needs[worstNeed(pet)];
    const candidates = state.pets.filter(pet => previewCare(pet, worstNeed(pet)).gain > .01);
    if (!candidates.length) { toast('Everyone is comfortable. Try another activity or come back later.'); return; }
    const pet = candidates.reduce((a,b) => score(a) <= score(b) ? a : b);
    fire('care', {petId:pet.id});
  } else if (index === 1) document.getElementById('tabPlay').click();
  else if (index === 2) fire('mayhem', {open:'omen'});
  else if (index === 3) fire('activity', {action:'outing'});
}

export function renderPost(state) {
  const el = document.getElementById('weeklyPost');
  if (!el) return;
  el.hidden = !state.pets.length || state.life.guide?.status === 'on';
  if (el.hidden) return;
  const v = postView(state);
  const sig = [v.claimed ? 1 : 0, v.ready ? 1 : 0, v.reward, v.count, v.mask, v.index, v.goals.map(([d, l]) => (d ? '1' : '0') + l).join(',')].join('|');
  if (el.dataset.post === sig) return;
  el.dataset.post=sig;
  el.querySelector('summary small').textContent = v.claimed ? 'Stamped today' : v.ready ? 'Claim ' + v.reward + ' souls' : Math.min(2,v.count) + '/2 today';
  el.querySelector('.stamp-strip').innerHTML = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day,i)=>
    '<span class="'+(v.mask & (1<<i)?'inked':'')+'" '+(v.index===i?'aria-current="date"':'')+'>'+day+
    (v.mask & (1<<i)?'<b aria-label="collected">✦</b>':'<b aria-hidden="true">·</b>')+'</span>').join('');
  const list=el.querySelector('ul');
  list.replaceChildren(...v.goals.map(([done,label],index)=>{
    const li=document.createElement('li');
    if (done || v.claimed) li.textContent=(done?'✓ ':'')+label;
    else {
      const link=document.createElement('button');
      link.type='button';
      link.textContent=label;
      link.addEventListener('click',()=>startActivity(state,index));
      li.append(link);
    }
    return li;
  }));
  const button=el.querySelector('#postClaim');
  button.disabled=!v.ready;
  button.textContent=v.claimed?'Stamped for today':v.ready?'Collect stamp · +'+v.reward+' souls':'Complete two activities';
}

export function initPost(state,refresh) {
  const el=document.getElementById('weeklyPost');
  el.addEventListener('toggle',()=>{if(el.open)renderPost(state);});
  el.querySelector('#postClaim').addEventListener('click',()=>{
    const souls=collectPost(state);
    if (souls) {
      save();
      celebrate('souls',{souls});chime('souls');
      toast(souls===35?'Third stamp! +35 souls and a letter on the note board.':'Stamp collected. +5 souls.');
    }
    refresh();
  });
}
