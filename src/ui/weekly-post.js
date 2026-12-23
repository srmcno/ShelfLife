import { postView,collectPost } from '../engine/weekly-post.js';
import { save } from '../state.js';
import { toast } from './toast.js';
import { celebrate,chime } from './retention-kit.js';

export function renderPost(state) {
  const el = document.getElementById('weeklyPost');
  if (!el) return;
  el.hidden = !state.pets.length || state.life.guide?.status === 'on';
  if (el.hidden) return;
  const v = postView(state), sig = JSON.stringify(v);
  if (el.dataset.post === sig) return;
  el.dataset.post=sig;
  el.querySelector('summary small').textContent = v.claimed ? 'Stamped today' : v.ready ? 'Claim ' + v.reward + ' souls' : Math.min(2,v.count) + '/2 today';
  el.querySelector('.stamp-strip').innerHTML = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day,i)=>
    '<span class="'+(v.mask & (1<<i)?'inked':'')+'" '+(v.index===i?'aria-current="date"':'')+'>'+day+
    (v.mask & (1<<i)?'<b aria-label="collected">✦</b>':'<b aria-hidden="true">·</b>')+'</span>').join('');
  el.querySelector('ul').innerHTML=v.goals.map(([ok,label])=>'<li>'+(ok?'✓ ':'')+label+'</li>').join('');
  const button=el.querySelector('button');
  button.disabled=!v.ready;
  button.textContent=v.claimed?'Stamped for today':v.ready?'Collect stamp · +'+v.reward+' souls':'Complete two activities';
}

export function initPost(state,refresh) {
  const el=document.getElementById('weeklyPost');
  el.addEventListener('toggle',()=>{if(el.open)renderPost(state);});
  el.querySelector('button').addEventListener('click',()=>{
    const souls=collectPost(state);
    if (souls) {
      save();
      celebrate('souls',{souls});chime('souls');
      toast(souls===35?'Third stamp! +35 souls and a letter on the note board.':'Stamp collected. +5 souls.');
    }
    refresh();
  });
}
