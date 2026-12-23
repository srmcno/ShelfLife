import { localDayKey, addNote } from '../state.js';
import { addSouls } from './mayhem.js';
import { dayKey, recordScene } from './life.js';

const rooms = {
  moon: { room:'midnight', wood:'charcoal', accent:'mint', wall:'web' },
  rose: { room:'nursery', wood:'rosewood', accent:'blood', wall:'stripes' }
};

export function takeKey(state, id, now = Date.now()) {
  const who = state.pets[0];
  if (!who || state.firstKey !== 'waiting' || !Object.hasOwn(rooms,id)) return false;
  state.firstKey = id;
  Object.assign(state.decor, rooms[id]);
  addSouls(state,5);
  const outcome = who.name + (id === 'moon'
    ? ' let in the moonlight. A second shadow moved in and agreed to split the rent.'
    : ' opened the nursery. The rocking chair stopped the instant anyone looked at it.');
  addNote(state,outcome,'the first key','arrival');
  recordScene(state,'celebration','The first key',outcome,[who.id],now);
  return true;
}

// Calendar days rather than elapsed hours keep the Monday boundary stable at DST.
export function postView(state, now=Date.now()) {
  const d = new Date(now);
  const serial = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const index = (d.getDay()+6)%7, monday = serial-index;
  const post = state.weeklyPost;
  const mask = post?.monday === monday ? Number(post.mask)&127 : 0;
  const done = mask.toString(2).split('1').length-1;
  const tasks = new Set(state.life.day === dayKey(now) ? state.life.daily : []);
  const goals = [
    [tasks.has('care'), 'Care for a resident'],
    [tasks.has('play'), 'Play a game or puzzle'],
    [state.mayhem.omen.lastDay === localDayKey(now), 'Turn over the omen'],
    [tasks.has('outing') || tasks.has('visitor') || [...tasks].some(x=>x.startsWith('project:')), 'Finish an outing, visit or project']
  ];
  if (state.returns?.claimedDay === localDayKey(now)) goals.push([true, 'Opened the return chest']);
  const count = goals.filter(([yes])=>yes).length;
  const claimed = Boolean(mask & (1<<index));
  const ready = !!state.pets.length && count>=2 && !claimed && !(post?.last>=serial);
  return {goals,count,mask,index,monday,serial,claimed,ready,done,reward:done===2?35:5};
}

export function collectPost(state, now=Date.now()) {
  const v = postView(state,now);
  if (!v.ready) return 0;
  state.weeklyPost = { monday:v.monday, last:v.serial, mask:v.mask | (1<<v.index) };
  addSouls(state,v.reward);
  if (v.done===2) {
    const name=state.pets[0].name;
    const line=[
      ' found a second letter inside the first. It was addressed to the envelope.',
      ' answered the door to a parcel. The parcel asked for directions and carried on.',
      ' was sent a small crown. The neighbours have requested an immediate election.',
      ' signed for a missing sock. Its next of kin have been informed.'
    ][Math.abs(Math.floor(v.monday/7))%4];
    recordScene(state,'celebration','A letter for the household',name+line,[state.pets[0].id],now);
    addNote(state,name+line,'the weekly post','note');
  }
  return v.reward;
}
