import test from 'node:test';
import assert from 'node:assert/strict';
import { arrivalDraft } from '../src/content/arrivals.js';
import { renderCreatureSVG, selectCreaturePart, generateCreature } from '../src/art/creatures.js';
import { readResident, residentSnapshot } from '../src/cloud/social.js';
import { FALLBACK_NAMES, suggestName } from '../src/content/copy.js';
import { escapadeStageSVG } from '../src/art/escapade-stage.js';
import { ESCAPADES } from '../src/content/escapades.js';
import { expeditionSet } from '../src/art/expedition-stage.js';
import { roomScene } from '../src/art/wardrobe.js';

test('soft toys survive a visit, customisation and swapping the button eyes',()=>{
  for(const id of ['mortimer','thimble']) {
    const {name,creature}=arrivalDraft(id);
    const copy=readResident(residentSnapshot({name,id,art:{creature},traits:[]}));
    const painted=renderCreatureSVG(copy.art.creature);
    assert.equal(copy.art.creature.body,creature.body);
    assert.match(painted,/plush-pendulum/);
    assert.match(painted,/plush-thread/);
    assert.equal((painted.match(/plush-pendulum/g)||[]).length,1);
    assert.doesNotMatch(renderCreatureSVG(selectCreaturePart(creature,'eyes','hollow')),/plush-pendulum/);
    assert.equal(creature.parts.eyes,'buttons');
    assert.match(renderCreatureSVG(selectCreaturePart(generateCreature({seed:50,body:'urn'}),'eyes','buttons')),/plush-pendulum/);
  }
});
test('name suggestions are personal names, deterministic and distinct within a household',()=>{
  assert.equal(new Set(FALLBACK_NAMES).size,256);
  for(const name of FALLBACK_NAMES)assert.match(name,/^[A-Z][a-z]{1,21}$/);
  const used=[{name:'  aBsaLom '},{name:'Maud'}];
  const round=Array.from({length:254},(_,i)=>suggestName(0,used,i));
  assert.equal(new Set(round).size,254);
  assert.ok(!round.includes('Absalom')&&!round.includes('Maud'));
  assert.equal(suggestName(0,used),round[0]);
});
test('all adventures have separate painted scenes and each clue moves the focus',()=>{
  const scenes=new Set();
  for(const {id} of ESCAPADES){
    const targets=new Set();
    for(let i=0;i<3;i++){
      const svg=escapadeStageSVG(id,{beatIndex:i});
      scenes.add(svg.match(/class="stage-paint"[^>]*viewBox="([^"]+)"/)[1]);
      assert.match(svg,/assets\/stages\/theatre.webp/);
      targets.add(svg.match(/<circle cx="([\d.]+)" cy="([\d.]+)" r="28"/)[0]);
    }
    assert.equal(targets.size,3);
  }
  assert.equal(scenes.size,8);
  for(const route of ['drawer','cupboard','fridge'])assert.match(expeditionSet(route),/house.webp/);
  for(const room of ['attic','apothecary','nursery','library','parlour'])assert.match(roomScene({room}),/house.webp/);
});
