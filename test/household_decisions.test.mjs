import test from 'node:test';
import assert from 'node:assert/strict';
import { householdFixture } from './household-fixtures.mjs';
import { normalizeState } from '../src/state.js';
import { careFor } from '../src/engine/care.js';
import { decayRate } from '../src/engine/tick.js';
import { pairScore } from '../src/engine/behavior.js';
import { advanceStories, chooseRequest, relationship, brokerTruce } from '../src/engine/stories.js';
import { residentMemories } from '../src/engine/resident-memory.js';
import {
  advanceHousehold, normalizeHousehold, householdGift, householdProfile, householdHint,
  publicPair, pairHistory, gatheringView, decideGathering, occasion, celebrate, familyTree
} from '../src/engine/household.js';

const hour = 3600000, day = 24*hour, now = new Date(2025,0,23,12).getTime();
function fixture(n=3) {
  const s = householdFixture('established',now);
  s.pets.length = n;
  s.slots = s.slots.map(id => id === 'qa2' && n < 3 || id === 'qa1' && n < 2 ? null : id);
  s.stories.relationships = {};
  s.pets.forEach(p => {p.traits = ['clean']; p.needs = {food:50,fuss:50,clean:50};});
  return s;
}

test('actual useful care changes a specialty, ambition, request and memory without repeating its bonus', () => {
  const s = fixture(), [a,b] = s.pets;
  assert.equal(householdProfile(s,a).favorite,'clean');
  const perform = (key,n) => {
    for (let i=0;i<n;i++) { a.needs[key]=50; careFor(s,a,key,now); }
  };
  perform('fuss',3);
  assert.equal(householdProfile(s,a).favorite,'fuss');
  assert.equal(householdProfile(s,a).temperament,'curious');
  a.needs.fuss = 55;
  assert.equal(chooseRequest(s,a).kind,'fuss');
  perform('fuss',2);
  assert.equal(householdProfile(s,a).temperament,'generous');
  assert.equal(b.needs.fuss,60);
  assert.equal(householdProfile(s,a).fulfilled,true);
  assert.ok(s.album.some(m => m.title === 'Start a theatre company'));
  perform('fuss',4);
  assert.equal(b.needs.fuss,60);
  assert.ok(residentMemories(s,a,now).some(m => m.text.includes('first show')));
  perform('clean',5);
  assert.equal(householdProfile(s,a).favorite,'clean');
  assert.equal(householdProfile(s,a).history.length,2);
  const loaded = normalizeState(s);
  assert.deepEqual(loaded.household,s.household);
  assert.equal(loaded.household.residents[a.id].recent.length,9);
  a.needs.food = 100;
  careFor(s,a,'food',now);
  assert.deepEqual(s.household,loaded.household);
});

test('two real group decisions make allies, improve movement appeal and slow decay only while adjacent', () => {
  const s = fixture(2), [a,b] = s.pets;
  const baseline = decayRate(a,'fuss',s), oldScore = pairScore(s,a,b,now);
  advanceHousehold(s,now);
  const meeting = gatheringView(s,a);
  assert.equal(meeting.id,gatheringView(s,b).id);
  assert.equal(decideGathering(s,a,meeting.id,'cheat',now),null);
  assert.ok(decideGathering(s,b,meeting.id,'share',now));
  assert.equal(decideGathering(s,a,meeting.id,'share',now),null);
  assert.equal(relationship(s,a,b).label,'Friends');
  assert.ok(pairScore(s,a,b,now)>oldScore);
  advanceHousehold(s,now+5*hour);
  assert.equal(gatheringView(s,a),null);
  advanceHousehold(s,now+6*hour);
  const second = gatheringView(s,a);
  assert.ok(decideGathering(s,a,second.id,'share',now+6*hour));
  assert.deepEqual(publicPair(s),{left:a.id,right:b.id,kind:'allies'});
  assert.equal(relationship(s,a,b).label,'Allies');
  assert.equal(decayRate(a,'fuss',s),baseline*.85);
  [s.slots[1],s.slots[10]] = [s.slots[10],s.slots[1]];
  assert.equal(decayRate(a,'fuss',s),baseline);
});

test('taking sides changes a relationship, permits a third resident to console a neighbour and respects formal truces', () => {
  const s = fixture(), [a,b,c] = s.pets;
  const base = pairScore(s,a,b,now);
  advanceStories(s,now);
  const view = gatheringView(s,c);
  assert.equal(view.cast.length,3);
  const scene = decideGathering(s,c,view.id,'side',now);
  assert.deepEqual(scene.cast,[a.id,b.id,c.id]);
  assert.equal(publicPair(s).kind,'grudge');
  assert.ok(pairScore(s,a,b,now) < base);
  assert.match(pairHistory(s,c,b)[0].text,/console/);
  a.traits=['clean']; b.traits=['damp'];
  assert.equal(relationship(s,a,b).label,'Rivals');
  assert.ok(brokerTruce(s,a.id,b.id,now));
  assert.equal(relationship(s,a,b).label,'Uneasy allies');
  assert.equal(publicPair(s).kind,'allies');
});

test('returning after years permits one neighbour interaction and one birthday, including a Feb 29 birthday', () => {
  const s = fixture(2), [a,b] = s.pets;
  a.born = new Date(2020,1,29,19).getTime();
  const later = new Date(2031,1,28,9).getTime();
  advanceHousehold(s,now);
  assert.deepEqual(advanceHousehold(s,later).cast,[a.id,b.id]);
  assert.equal(advanceHousehold(s,later),null);
  assert.equal(advanceHousehold(s,later-day),null);
  assert.equal(pairHistory(s,a,b).length,1);
  const due = occasion(s,a,later);
  assert.equal(due.title,'Birthday · 11 years');
  assert.equal(householdHint(s,a,later),due.title);
  assert.deepEqual(celebrate(s,a,due.marker,later).cast,[a.id,b.id]);
  assert.equal(occasion(s,a,later),null);
  assert.equal(celebrate(s,a,due.marker,later),null);
  const restored = normalizeHousehold(s.household,s,later);
  assert.deepEqual(restored,s.household);
  assert.equal(occasion({...s,household:restored},a,now),null);
});

test('fears react to low needs and gifts without sharing the contents of a private diary', () => {
  const s = fixture(1), a = s.pets[0];
  a.needs.food=10;
  advanceHousehold(s,now);
  assert.equal(householdProfile(s,a).temperament,'guarded');
  assert.equal(householdProfile(s,a).fear,'food');
  assert.match(householdGift(s,a,now),/wrapping/);
  assert.equal(publicPair(s),null);
  assert.match(careFor(s,a,'food',now).message,/came back/);
  assert.equal(householdProfile(s,a).worried,false);
  assert.equal(householdGift(s,{...a,id:'absent'},now),'');
  for (let i=0;i<50;i++) householdGift(s,a,now+i);
  assert.equal(s.household.residents[a.id].memories.length,6);
});

test('a stale cast, malformed save, or duplicate invitation cannot replay a choice', () => {
  const s = fixture(), a = s.pets[0];
  advanceHousehold(s,now);
  const original = gatheringView(s,a);
  s.pets.pop();
  assert.equal(decideGathering(s,a,original.id,'share',now),null);
  s.household.gathering.kind={toString:4};
  s.household.gathering.cast = ['qa0','qa1'];
  s.household.residents.qa0 = {recent:['food',null,'clean'],memories:[{},null],worry:'bogus'};
  const loaded = normalizeState(s);
  assert.equal(loaded.household.gathering,null);
  assert.deepEqual(loaded.household.residents.qa0.recent,['food','clean']);
  assert.equal(householdProfile(loaded,loaded.pets[0]).worried,false);
  assert.deepEqual(normalizeState(loaded).household,loaded.household);
});

test('Kin ancestry follows home records only, keeps historical names and terminates on cycles', () => {
  const s = fixture(), [a,b,c] = s.pets;
  const home = p => ({id:p.id,name:p.name,home:true});
  s.kin = { foundlings:[
    {pet:a.id,name:a.name,parents:[home(b),{id:c.id,name:'From away',home:false}]},
    {pet:b.id,name:b.name,parents:[home(c)]},
    {pet:c.id,name:c.name,parents:[home(a)]}
  ]};
  b.name='Changed';
  const tree = familyTree(s,a);
  assert.equal(tree.parents[0].name,b.name);
  assert.equal(tree.parents[0].relatives[0].name,c.name);
  assert.deepEqual(tree.parents[1],{name:'From away',elsewhere:true,relatives:[]});
  assert.equal(tree.children[0].relatives[0].name,b.name);
  assert.equal(tree.children[0].relatives[0].relatives.length,0);
});

test('a simulated year keeps histories bounded and only offers each decision once', () => {
  const s = fixture();
  const titles = new Set();
  for (let i=0;i<365;i++) {
    const t=now+i*day;
    advanceHousehold(s,t);
    const g=gatheringView(s,s.pets[0]);
    assert.ok(g);
    titles.add(g.title);
    assert.ok(decideGathering(s,s.pets[0],g.id,i%2 ? 'share' : 'side',t));
    assert.equal(gatheringView(s,s.pets[0]),null);
  }
  assert.ok(titles.size>=4);
  assert.equal(s.household.meetings,365);
  assert.ok(Object.values(s.household.ties).every(t => t.history.length<=4));
  assert.ok(JSON.stringify(s.household).length<8000);
});

test('only a later comforting performance by the same actors clears a grudge, once', () => {
  const s=fixture(), [a,b,c]=s.pets;
  advanceHousehold(s,now);
  decideGathering(s,a,now,'side',now);
  s.theatre.pairs = {
    'qa0|qa1':{actorIds:[a.id,b.id],last:'makeup',at:now-1},
    'qa1|qa2':{actorIds:[b.id,c.id],last:'comfort',at:now+1}
  };
  assert.equal(advanceHousehold(s,now+5),null);
  assert.equal(relationship(s,a,b).label,'Holding a grudge');
  s.theatre.pairs['qa0|qa1'].at = now+10;
  assert.equal(advanceHousehold(s,now+10).title,'A quiet reconciliation');
  assert.notEqual(relationship(s,a,b).label,'Holding a grudge');
  assert.equal(advanceHousehold(s,now+10),null);
  assert.match(pairHistory(s,a,b)[0].text,/dressing room/);
});
