import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeTailor, equip, sets, useFurniture, goal, trySet, starterLook } from '../src/engine/wardrobe.js';
import { safeLook, roomScene, wardrobeSVG, BODY_FIT } from '../src/art/wardrobe.js';
import { BODIES, generateCreature, torsoScaleFor } from '../src/art/creatures.js';
import { setAccess } from '../src/access.js';
import { normalizeState } from '../src/state.js';
import { householdFixture } from './household-fixtures.mjs';

test('looks and progress contain only supported catalogue entries, never markup',()=>{
  const look = { ...sets[0],hat:'__proto__',furniture:'constructor',charm:'<img onerror=alert()>',room: ['pier'],mark:'<svg onload=alert()>' };
  assert.deepEqual(safeLook(look),{ hat:'',wear:'tails',charm:'',room:'',furniture:'',aura:'',mark:'' });
  assert.doesNotMatch(roomScene(look)+wardrobeSVG(look),/constructor|__proto__|onerror/);
  assert.deepEqual(safeTailor({found:['scope','scope',null,'__proto__'],days:Infinity}),{found:['scope'],days:0,day:0});
});

test('tailoring works on all body plans and freehand drawings, including missing ink bounds',()=>{
  const seenClips = new Set();
  for(const body of Object.keys(BODIES)) {
    assert.ok(BODY_FIT[body], `BODY_FIT is missing ${body}`);
    const creature = generateCreature({seed:'tailor-'+body}); creature.body = body;
    const svg = wardrobeSVG({...sets[0],mark:'vines'},{creature});
    assert.equal(svg.match(/wd-mark/g)?.length,2);
    assert.match(svg,/wd-hat/);
    assert.match(svg,/wd-wear/);
    assert.match(svg,/wd-charm/);
    assert.match(svg,/class="cr-torso"/);
    const clip = svg.match(/<clipPath id="(wdc\d+)">/);
    assert.ok(clip, `${body} overlay must declare a clipPath`);
    assert.ok(!seenClips.has(clip[1]), `clipPath id ${clip[1]} must be unique across calls`);
    seenClips.add(clip[1]);
    assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
  }
  const slug = generateCreature({seed:'slug-stubby', body:'slug', parts:{legs:'stubby'}});
  assert.equal(torsoScaleFor(slug), 1);
  assert.match(wardrobeSVG(sets[0], {creature: slug}), /scale\(1 1\)/);
  for(const bounds of [null,{ x:.3,y:.2,width:.35,height:.7 }]) {
    assert.match(wardrobeSVG({...sets[2],mark:'constellation'},{bounds}),/wd-charm/);
    assert.match(wardrobeSVG({mark:'freckles'},{bounds}),/wd-mark/);
  }
});

test('earned looks use gameplay or authenticated tester status, never a saved tester flag',()=>{
  const state = householdFixture();
  const pet=state.pets[0];
  const look = { ...sets[4],aura:'monarch' };
  state.tester=true;
  assert.equal(equip(state,pet,look),false);
  setAccess(state,'founder');
  assert.equal(equip(state,pet,look),false);
  setAccess(state,'tester');
  assert.equal(equip(state,pet,look),true);
  assert.equal(pet.tailor,undefined);
  assert.equal(equip(state,{...pet},look),false);
  assert.equal(equip(state,pet,{hat:'invalid'}),false);
  setAccess(state,null);
  assert.ok(goal(state,pet,'monarch'));
});

test('daily furniture bonus survives migration, does not stack on switching furniture or clock rollback, earns two rare looks',()=>{
  const state=householdFixture(), pet=state.pets[0], profile={favorite:'fuss'};
  const before=pet.needs.fuss;
  const time=day=>new Date(2026,4,day,12).getTime();
  assert.equal(equip(state,pet,sets[0]),true);
  const first=useFurniture(state,pet,profile,time(1));
  assert.equal(first.gain,10);
  assert.equal(equip(state,pet,sets[1]),true);
  assert.equal(useFurniture(state,pet,profile,time(1)).gain,0);
  assert.equal(useFurniture(state,pet,profile,time(0)).gain,0);
  assert.equal(pet.needs.fuss,before+10);
  const reloaded=normalizeState(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(reloaded.pets[0].look,pet.look);
  assert.deepEqual(reloaded.pets[0].tailor,pet.tailor);
  for(let day=2;day<=7;day++) {
    assert.equal(equip(state,pet,{furniture:sets[(day-1)%5].furniture}),true);
    const action=useFurniture(state,pet,profile,time(day));
    assert.equal(Boolean(action.found),day<=5);
    assert.ok(pet.needs[action.need]<=100);
  }
  assert.equal(pet.tailor.found.length,5);
  assert.equal(goal(state,pet,'lunar'),'');
  assert.equal(equip(state,pet,{...sets[4],aura:'monarch'}),true);
});

test('adoption validates outfits independently of play history and rechecks tester status',()=>{
  const state = householdFixture();
  for (const id of ['',null,'__proto__','petals','coronet',{hat:'cap'}]) assert.equal(starterLook(state,id),null);
  const sailor = starterLook(state,'cap');
  assert.deepEqual(sailor,safeLook({hat:'cap',wear:'sailor',charm:'shell'}));
  setAccess(state,'tester');
  assert.equal(starterLook(state,'coronet').wear,'ermine');
  setAccess(state,'founder');
  assert.equal(starterLook(state,'coronet'),null);
});

test('matching rooms are opt-in, and markings can be earned and removed without changing the drawing',()=>{
  const state = householdFixture(),pet = state.pets[0];
  const original = structuredClone(pet.art);
  const look = safeLook({room:'attic',furniture:'harp',mark:'freckles'});
  const next = trySet(look,'cap');
  assert.equal(next.room,'attic');
  assert.equal(next.furniture,'harp');
  const matched = trySet(next,'cap',true);
  assert.equal(matched.room,'pier');
  assert.equal(matched.furniture,'scope');
  assert.equal(matched.mark,'freckles');
  assert.equal(equip(state,pet,matched),true);
  assert.equal(equip(state,pet,{...matched,mark:'constellation'}),false);
  assert.equal(pet.look.mark,'freckles');
  pet.cared=36;
  assert.equal(equip(state,pet,{...matched,mark:'constellation'}),true);
  assert.equal(trySet(pet.look,'').mark,'constellation');
  assert.equal(normalizeState(structuredClone(state)).pets[0].look.mark,'constellation');
  assert.equal(equip(state,pet,{...matched,mark:''}),true);
  assert.equal(pet.look.mark,'');
  assert.deepEqual(pet.art,original);
});
