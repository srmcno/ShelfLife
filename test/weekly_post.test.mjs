import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankState,normalizeState,localDayKey} from '../src/state.js';
import {dayKey} from '../src/engine/life.js';
import {collectPost,postView,takeKey} from '../src/engine/weekly-post.js';

const monday = new Date(2026,11,21,12).getTime(), day=86400000;
function fresh(){
  const s=blankState();
  s.pets.push({id:'p1',name:'Bea',born:monday,traits:['bitey']});
  s.slots[0]='p1';
  return normalizeState(s);
}
test('key choice is new-player only, persists, pays once and leaves a memory',()=>{
  let s=fresh();
  assert.equal(takeKey(s,'moon'),false);
  s.firstKey='waiting';
  assert.equal(takeKey(s,'constructor'),false);
  assert.equal(takeKey(s,'moon',monday),true);
  s=normalizeState(s);
  assert.equal(takeKey(s,'rose',monday),false);
  assert.equal(s.decor.room,'midnight');
  assert.equal(s.mayhem.souls,5);
  assert.equal(s.life.scenes[0].title,'The first key');
});
test('stamps require two actions, return chest counts, third day pays once, prevents clock rollback',()=>{
  let s=fresh();
  for(const n of [0,1,4,5,7,8]){
    const now=monday+n*day;
    s.life.day=dayKey(now); s.life.daily=['care'];
    assert.equal(collectPost(s,now),0);
    if(n%2) s.returns.claimedDay=localDayKey(now);
    else s.mayhem.omen.lastDay=localDayKey(now);
    assert.equal(collectPost(s,now),n===4?35:5);
    s=normalizeState(s);
    assert.equal(collectPost(s,now),0);
    assert.equal(postView(s,now).claimed,true);
  }
  s.life.day=dayKey(monday);s.life.daily=['play','care'];
  assert.equal(collectPost(s,monday),0);
  assert.equal(s.mayhem.souls,60);
});
