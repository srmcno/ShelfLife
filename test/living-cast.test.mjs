import test from 'node:test';
import assert from 'node:assert/strict';
import { BODY_IDS, BODIES, listVariants, generateCreature, selectCreaturePart, buildRig, renderCreatureSVG, normalizeCreature } from '../src/art/creatures.js';
import { arrivalDraft } from '../src/content/arrivals.js';
import { COURT_CAST } from '../src/content/court.js';
import { welcomeRewardLabel } from '../src/ui/welcome.js';
test('every leg selection produces visible limb groups matching the movement rig',()=>{
  for(const body of BODY_IDS) for(const {id} of listVariants('legs')){
    const c=selectCreaturePart(generateCreature({seed:737,body}),'legs',id);
    const n=buildRig(c).legs.length;
    assert.equal(n>0,id!=='none',body+' '+id);
    assert.equal((renderCreatureSVG(c).match(/\bcr-leg\b/g)||[]).length,n);
  }
});
test('legacy imp body keeps a chosen face and boots, refreshes gait without rewriting input',()=>{
  const c=generateCreature({body:'urn',seed:'9034',palette:'amber',parts:{eyes:'sleepy',mouth:'frown',legs:'boots',arms:'noodle',detail:'cracks'}});
  c.rig.legs=[]; c.anatomy.legCount=0;
  const original=structuredClone(c), current=normalizeCreature(c);
  assert.deepEqual(c,original);assert.deepEqual(current.parts,c.parts);
  assert.equal(current.anatomy.legCount,2);
  assert.equal(current.palette,c.palette);
  assert.equal(current.rig.legs[0].style,'boots');
  assert.match(renderCreatureSVG(c),/cr-head/);
  assert.doesNotMatch(renderCreatureSVG(c,{still:true}),/cr-expr/);
  assert.equal(arrivalDraft('oswald').creature.anatomy.legCount,2);
  assert.equal(BODIES.urn.name,'Belfry imp');
  assert.match(COURT_CAST.lamp.name,/Glowworm/);
});
test('a first bite shows a readable capped reward',()=>{
  assert.equal(welcomeRewardLabel({food:8.210024500000003,discovery:1}),'+8.2 food · +1 discovery');
});
