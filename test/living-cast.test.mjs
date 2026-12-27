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

test('Oswald retains the illustrated ears, folded arms and expressive hands across a reload',()=>{
  const c=arrivalDraft('oswald').creature;
  const svg=renderCreatureSVG(JSON.parse(JSON.stringify(c)));
  for(const name of ['folio-high','folio-low','folio-brow','folio-glance','folio-fold','folio-startle','folio-pack']) assert.ok(svg.includes(name),name);
  const print=renderCreatureSVG(c,{still:true});
  assert.doesNotMatch(print,/folio-startle|cr-expr/);
  const early={...c,parts:{...c.parts,top:'crown',legs:'boots',arms:'noodle',tail:'none',detail:'cracks'}};
  const before=structuredClone(early);
  const old=renderCreatureSVG(early);
  assert.deepEqual(early,before);
  for(const id of ['crown','boots','noodle','cracks']) assert.ok(old.includes('data-variant="'+id+'"'));
  const different=renderCreatureSVG(selectCreaturePart(c,'eyes','pair'));
  assert.ok(!different.includes('folio-brow'));
  assert.match(different,/data-variant="pair"/);
});
test('the special portraits still honor all nine separately edited body slots',()=>{
  for(const id of ['mabel','pip','oswald']){
    const c=arrivalDraft(id).creature;
    for(const [slot,initial] of Object.entries(c.parts)){
      const alt=listVariants(slot).find(v=>v.id!==initial&&v.id!=='none').id;
      const svg=renderCreatureSVG(selectCreaturePart(c,slot,alt));
      assert.ok(svg.includes('data-variant="'+alt+'"'),id+' '+slot+' '+alt);
    }
  }
});
