import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeTailor, equip, sets, useFurniture, goal } from '../src/engine/wardrobe.js';
import { safeLook, roomScene, wardrobeSVG } from '../src/art/wardrobe.js';
import { BODIES, generateCreature } from '../src/art/creatures.js';
import { setAccess } from '../src/access.js';
import { normalizeState } from '../src/state.js';
import { householdFixture } from './household-fixtures.mjs';

test('looks and progress contain only supported catalogue entries, never markup',()=>{
  const look = { ...sets[0],hat:'__proto__',furniture:'constructor',charm:'<img onerror=alert()>',room: ['pier'] };
  assert.deepEqual(safeLook(look),{ hat:'',wear:'tails',charm:'',room:'',furniture:'',aura:'' });
  assert.doesNotMatch(roomScene(look)+wardrobeSVG(look),/constructor|__proto__|onerror/);
  assert.deepEqual(safeTailor({found:['scope','scope',null,'__proto__'],days:Infinity}),{found:['scope'],days:0,day:0});
});

test('tailoring works on all body plans and freehand drawings, including missing ink bounds',()=>{
  for(const body of Object.keys(BODIES)) {
    const creature = generateCreature({seed:'tailor-'+body}); creature.body = body;
    const svg = wardrobeSVG(sets[0],{creature});
    assert.match(svg,/wd-hat/);
    assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
  }
  for(const bounds of [null,{ x:.3,y:.2,width:.35,height:.7 }]) {
    assert.match(wardrobeSVG(sets[2],{bounds}),/wd-charm/);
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
