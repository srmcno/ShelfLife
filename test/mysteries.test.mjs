import test from 'node:test';
import assert from 'node:assert/strict';
import {householdFixture} from './household-fixtures.mjs';
import {MYSTERIES,MYSTERY_ACHIEVEMENTS} from '../src/content/mysteries.js';
import {advanceMystery,beginMystery,featuredMystery,mysteryView,normalizeMysteries} from '../src/engine/mysteries.js';
import {normalizeState} from '../src/state.js';

const DAY=86400000, now=+new Date(2026,11,26,11);
function finish(s,id,route,end,at) {
  const p=s.pets[0], r=MYSTERIES.find(x=>x.id===id).paths[route];
  assert.equal(beginMystery(s,id,route,p.id,at),true);
  assert.equal(advanceMystery(s,'answer',r.answer,at),false);
  if(r.task==='game') p.arcadeRuns=(p.arcadeRuns||0)+1;
  else p.careLog[r.task]++;
  assert.ok(advanceMystery(s,'answer',(r.answer+1)%3,at));
  assert.equal(mysteryView(s,at).active.hint,true);
  assert.ok(advanceMystery(s,'answer',r.answer,at));
  assert.equal(advanceMystery(s,'seal',0,at),false);
  assert.equal(mysteryView(s,at).stage,'wait');
  s.slots.fill(null);
  s.slots[r.proof==='middle'?2:0]=p.id;
  if (r.proof==='food') p.careLog.food++;
  else if(!['middle','edge'].includes(r.proof)) {
    s.props=[{kind:r.proof,id:'tool'}];s.slots[1]='tool';
  }
  assert.ok(advanceMystery(s,'seal',0,at+DAY));
  assert.equal(advanceMystery(s,'resolve',end,at+DAY),false);
  const result=advanceMystery(s,'resolve',end,at+2*DAY);
  assert.ok(result);
  assert.equal(advanceMystery(s,'resolve',end,at+2*DAY),false);
  return result;
}
test('all 24 endings are reachable, pay once and survive bounded, deduplicated import',()=>{
  const s=householdFixture('established',now);
  assert.equal(beginMystery(s,'tenant',0,'qa0',now),false);
  let t=now;
  for(const story of MYSTERIES) for(const route of [0,1]) for(const end of [0,1]) {
    const result=finish(s,story.id,route,end,t);
    assert.ok(result.fresh);
    assert.equal(result.firstItem,end===0);
    assert.ok(!result.text.includes('{p}'));
    t+=3*DAY;
  }
  assert.equal(finish(s,'root',1,0,t).fresh,false);
  s.mysteries.finds.push(...s.mysteries.finds,{id:'__proto__'},null);
  const copy=normalizeState(JSON.parse(JSON.stringify(s)));
  assert.equal(copy.mysteries.finds.length,24);
  assert.ok(MYSTERY_ACHIEVEMENTS.every(a=>a.check(copy)));
});
test('eighteen residents can substitute a swap for day two furniture',()=>{
  const s=householdFixture('established',now), p=s.pets[0];
  while(s.pets.length<18)s.pets.push({...p,id:'resident'+s.pets.length});
  s.slots=s.pets.map(p=>p.id);
  s.props=[];
  assert.ok(beginMystery(s,'frost',0,p.id,now));
  p.careLog.clean++;
  assert.ok(advanceMystery(s,'answer',MYSTERIES[0].paths[0].answer,now));
  [s.slots[0],s.slots[3]]=[s.slots[3],s.slots[0]];
  assert.equal(mysteryView(s,now+DAY).task,'edge');
  assert.equal(advanceMystery(s,'seal',0,now+DAY),false);
  [s.slots[0],s.slots[3]]=[s.slots[3],s.slots[0]];
  assert.ok(advanceMystery(s,'seal',0,now+DAY));
});

test('retired investigator hands over an unfinished file without counting earlier care',()=>{
  const s=householdFixture('established',now);
  beginMystery(s,'frost',0,'qa0',now);
  s.pets.shift();
  const t=now+DAY*500;
  assert.equal(mysteryView(s,t).stage,'handover');
  assert.ok(advanceMystery(s,'handover','qa1',t));
  assert.equal(mysteryView(s,t).ready,false);
  s.pets[0].careLog.clean++;
  assert.ok(advanceMystery(s,'answer',2,t));
  s.props=[{kind:'tub',id:'tool'}];s.slots.fill(null);
  s.slots[5]='qa1';s.slots[6]='tool';
  assert.equal(advanceMystery(s,'seal',0,t),false);
  s.slots[4]='tool';
  assert.ok(advanceMystery(s,'seal',0,t));
  normalizeMysteries(s);
  assert.equal(mysteryView(s,t+DAY*700).stage,'choice');
});
test('seasonal spotlight includes The Thin Season and malformed saves fall back safely',()=>{
  assert.deepEqual([0,3,6,8,9].map(m=>featuredMystery(+new Date(2026,m,20))),['frost','root','tide','leaves','thin']);
  const s={mysteries:{active:{id:'__proto__'},finds:[false,{},null]}};
  assert.deepEqual(normalizeMysteries(s),{active:null,recent:null,finds:[]});
});
