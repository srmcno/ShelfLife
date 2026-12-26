import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePetArt } from '../src/state.js';
import { normalizeLife } from '../src/life-state.js';
import { detectShelfCombos } from '../src/engine/shelf-combos.js';
import { safeFitting, wardrobeSVG, BODY_FIT } from '../src/art/wardrobe.js';
import { generateCreature, BODIES } from '../src/art/creatures.js';
import { sets } from '../src/engine/wardrobe.js';
import { WEATHER, weatherAt, seenWeather } from '../src/engine/weather.js';
import { residentSnapshot, readResident } from '../src/cloud/social.js';

test('tailoring and movement survive custom blueprints, individual saves and visits',()=>{
  const creature=generateCreature({body:'sprout',seed:187});
  const fitting={hatX:7,coatY:-2,motion:'float'};
  const art=normalizePetArt({creature,fitting});
  assert.deepEqual(safeFitting({hatX:999,hatY:-55,width:NaN,motion:'<img>'}),{hatX:20,hatY:-20});
  assert.deepEqual(normalizeLife({blueprints:[{creature,fitting,name:'Pip',outfitId:'aircap'}]}).blueprints[0].fitting,fitting);
  assert.deepEqual(readResident(residentSnapshot({id:'pip',name:'Pip',art,traits:[]})).art.fitting,fitting);
  for(const body of Object.keys(BODIES)) {
    const c=generateCreature({body,seed:239});
    assert.ok(BODY_FIT[body].wear.y>BODIES[body].anchors.mouth.y);
    for(const set of sets){
      const html=wardrobeSVG(set,{creature:c});
      assert.match(html,/wd-wear/);
      assert.doesNotMatch(html,/undefined|NaN|Infinity/);
    }
  }
  const drawing={bounds:{x:.2,y:.2,width:.6,height:.6},stamps:[{kind:'eyes',size:30,x:160,y:140}]};
  assert.notEqual(wardrobeSVG(sets[17],drawing),wardrobeSVG(sets[17],{...drawing,fitting}));
});

test('new combinations stay within their row, respect distance and traits on both shelf sizes',()=>{
  for(const size of [12,18]) for(const [id,kinds,trait] of [
    ['gossip',['teacup','phone']],['graveyard',['headstone','lantern'],'nocturnal'],
    ['study',['hourglass','globe']],['bathhouse',['tub','mirror']],
    ['playpen',['yarn','mousetrap'],'feral'],['memorial',['urn','candle','bell']]
  ]){
    const s={slots:Array(size).fill(null),pets:[{id:'p',traits:trait?[trait]:[]}],props:kinds.map(kind=>({id:kind,kind}))};
    s.slots[3]='p';s.slots[4]=kinds[0];s.slots[5]=kinds[1];if(kinds[2])s.slots[2]=kinds[2];
    const found=()=>detectShelfCombos(s).active.some(c=>c.id===id);
    assert.ok(found(),id);
    if(trait){s.pets[0].traits=[];assert.ok(!found());s.pets[0].traits=[trait];}
    s.slots[5]=null;s.slots[0]=kinds[1];assert.ok(!found());
    s.slots[0]=null;s.slots[3]=null;s.slots[5]='p';s.slots[6]=kinds[1];
    if(kinds[2]){s.slots[2]=null;s.slots[3]=kinds[2];}
    assert.ok(!found());
  }
});

test('weather stays stable for three hours and the journal contains only genuine entries',()=>{
  const seen=new Set();
  for(let d=1;d<=365;d++)for(let h=0;h<24;h+=3){
    const w=weatherAt(new Date(2026,0,d,h));seen.add(w);
    assert.equal(weatherAt(new Date(2026,0,d,h+2,59)),w);
  }
  assert.deepEqual(seen,new Set(Object.keys(WEATHER)));
  assert.deepEqual(seenWeather([null,'clear','clear','__proto__','bogus']),['clear']);
});

import { lawsuitSeed, caseForSeed } from '../src/content/parlour-live.js';
test('all 240 drafted hearings retain the judge’s evidence order',()=>{
  const cases=new Set();
  for(let i=0;i<240;i++){
    const seed=lawsuitSeed([Math.floor(i/60),Math.floor(i/12)%5,Math.floor(i/3)%4,i%3]);
    const story=caseForSeed(seed);cases.add(story.charge);
    assert.equal(story.exhibits[(3-seed%3)%3][0],'Kitchen gossip');
    assert.equal(story.exhibits[3+(5-seed%3)%3][0],'The second camera');
    assert.doesNotMatch(story.charge,/undefined/);
  }
  assert.equal(cases.size,240);
});
