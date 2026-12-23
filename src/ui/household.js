import { householdProfile, gatheringView, occasion, celebrate, decideGathering, pairHistory, familyTree } from '../engine/household.js';
import { recordScene } from '../engine/life.js';
import { addNote, save } from '../state.js';
import { reactTo } from '../art/animator.js';
import { toast } from './toast.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateOf = n => new Date(n).toLocaleDateString(undefined,{month:'short',day:'numeric'});
const icon = '<svg viewBox="0 0 36 34" aria-hidden="true" width="36" height="34" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 28V9q8-6 15 1 7-7 15-1v19q-8-4-15 1-7-5-15-1Zm15-18v19M7 13q4-2 7 1m-7 4q4-2 7 1m-7 4q4-2 7 1"/><path fill="currentColor" d="M25 21c-1-2-6-5-3-7 1-1 3 0 3 1 1-1 3-2 4-1 2 2-2 5-4 7Z"/></svg>';

function familyLines(state,pet) {
  const {parents,children} = familyTree(state,pet);
  // The Kin sheet already names parents, grandparents and children.
  const beyond = (nodes,n) => n ? nodes.flatMap(p => beyond(p.relatives,n-1)) : nodes;
  const lines = [];
  for (const [nodes,skip,label] of [[parents,2,'Earlier ancestors'],[children,1,'Grandchildren and later generations']]) {
    let row = beyond(nodes,skip);
    if (!row.length) continue;
    lines.push('<b>'+label+'</b>');
    while (row.length) {
      lines.push('<span>'+row.map(p => esc(p.name)+(p.elsewhere ? ' (another shelf)' : '')).join(' · ')+'</span>');
      row = beyond(row,1);
    }
  }
  return lines.length ? '<div class="house-lineage">'+lines.join('')+'</div>' : '';
}

export function householdHTML(state,pet,now = Date.now()) {
  const p = householdProfile(state,pet), event = gatheringView(state,pet), due = occasion(state,pet,now);
  const journal = state.pets.filter(other => other !== pet).flatMap(other =>
    pairHistory(state,pet,other).map(m => ({...m,other:other.name}))).sort((a,b) => b.at-a.at);
  const history = journal.filter((m,i) => journal.findIndex(entry => entry.at === m.at && entry.text === m.text) === i).slice(0,6).map(m => '<li><time>'+esc(dateOf(m.at))+'</time><span><b>'+esc(m.other)+'</b> · '+esc(m.text)+'</span></li>').join('');
  const disposition = {
    generous:'Generous. Regular care means they give neighbours 3 extra points of help.',
    guarded:'Guarded. Tend to low needs to rebuild confidence.',
    curious:'Curious. Timely care for a favourite need builds generosity.'
  }[p.temperament];
  const progress = p.fulfilled ? 'Achieved' : Math.min(5,p.count)+' of 5';
  const lesson = p.fulfilled ? 'Teach another habit with different care.' :
    'Give '+p.loves+' below 72 five times in the last nine useful care actions. Neighbours get up to +10 when this dream comes true.';
  let html = '<section class="household-page" aria-label="Household">';
  if (due) html += '<button type="button" id="houseBirthday" class="btn house-party" data-celebrate="'+due.marker+'"><b>Celebrate · '+esc(due.title)+'</b><small>Cake for this resident and neighbours · up to +12 attention</small></button>';
  if (event) html += '<details class="house-event" id="houseEvent"><summary id="houseEventOpen"><small>A decision for '+event.cast.length+'</small><b>'+esc(event.title)+'</b></summary><p>'+esc(event.prompt)+'</p><div class="house-choices">'+
    event.choices.map(c => '<button id="houseChoice-'+c.id+'" type="button" class="btn" data-meeting="'+event.id+'" data-vote="'+c.id+'"><b>'+esc(c.label)+'</b><small>'+esc(c.effect)+'</small></button>').join('')+'</div></details>';
  html += '<details id="houseJournal" class="house-journal"><summary id="houseJournalOpen">'+icon+'<span><b>'+esc(p.title)+'</b><small>Habits, dreams &amp; household history</small></span></summary>'+
    '<p>'+esc(p.habit)+'</p><p>'+esc(disposition)+'</p><p>Loves '+esc(p.loves)+'. '+(p.worried ? 'Worried about ' : 'Fears ')+esc(p.afraid)+'.</p>'+
    '<div class="house-dream"><b>'+esc(p.dream)+'</b><strong>'+progress+'</strong><progress max="5" value="'+(p.fulfilled ? 5 : Math.min(5,p.count))+'" aria-label="'+esc(p.dream)+'"></progress><small>'+esc(lesson)+'</small></div>'+
    (p.history.length ? '<p><b>Dreams achieved</b> · '+p.history.map(esc).join(' · ')+'</p>' : '')+
    (history ? '<ol class="house-history" aria-label="Recent household events">'+history+'</ol>' : '')+
    familyLines(state,pet)+'</details></section>';
  return html;
}

export function wireHousehold(sheet,state,pet,refresh) {
  sheet.querySelectorAll('[data-vote],[data-celebrate]').forEach(button => button.addEventListener('click',() => {
    if (!button.isConnected || !state.pets.includes(pet)) return;
    const now = Date.now(), {celebrate:marker,meeting,vote} = button.dataset;
    const scene = marker ? celebrate(state,pet,Number(marker),now) : decideGathering(state,pet,Number(meeting),vote,now);
    if (!scene) { refresh(); return; }
    recordScene(state,'household',scene.title,scene.text,scene.cast,now,{key:scene.key});
    addNote(state,scene.text,scene.title,'note');
    save();
    refresh();
    const journal = sheet.querySelector('#houseJournal');
    if (journal) journal.open = true;
    sheet.querySelector('#houseJournalOpen')?.focus({preventScroll:true});
    toast(scene.text);
    scene.cast.forEach((id,i) => {
      const actor = state.pets.find(p => p.id === id);
      if (!actor) return;
      const profile = householdProfile(state,actor);
      const reaction = vote === 'side' && i === 1 ? 'noticebad' : profile.temperament === 'guarded' ? 'notice' : profile.favorite;
      reactTo(id,reaction,i*120);
    });
  }));
}
