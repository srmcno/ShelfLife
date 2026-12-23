import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankState,normalizeState} from '../src/state.js';
import {hasStyles,setAccess,isTester} from '../src/access.js';
import {equipFrame,activeFrame,decorOwned,exchangeCatalog} from '../src/engine/collections.js';

test('style ownership is account-only and keeps preferences separate from earnings', () => {
  const s = blankState();
  assert.equal(equipFrame(s,'gilt'),false);
  setAccess(s,'paid');
  assert.ok(hasStyles(s) && !isTester(s));
  assert.ok(decorOwned(s,'room:bruise-violet'));
  assert.ok(equipFrame(s,'gilt'));
  assert.equal(activeFrame(s),'gilt');
  const restored = normalizeState({...s, access:'tester'});
  assert.equal(activeFrame(restored),'plain');
  assert.equal(decorOwned(restored,'room:bruise-violet'),false);
  assert.equal(isTester(restored),false);
  setAccess(restored,'paid');
  assert.equal(activeFrame(restored),'gilt');
  setAccess(restored,'tester');
  const cat = exchangeCatalog(restored);
  assert.ok([...cat.frames,...cat.portraits,...cat.decor,...cat.commissions].every(item => item.owned));
  setAccess(restored,'free');
  assert.equal(activeFrame(restored),'plain');
  assert.deepEqual(restored.exchange.frames,[]);
});

import {hasFounder} from '../src/access.js';
import {SETS, STYLE_COUNT, activeCrown, cleanLook, quotedOffer} from '../src/content/shop.js';
import {shelfExtras} from '../src/cloud/shelf-extras.js';

test('room sets and an untrusted friend look use only real materials', () => {
  assert.equal(STYLE_COUNT,84);
  assert.equal(SETS.style.length,20);
  for (const {decor} of Object.values(SETS).flat()) assert.deepEqual(cleanLook(decor,{}),decor);
  const base = SETS.style[0].decor;
  assert.deepEqual(cleanLook({room:'__proto__',wood:'toString',crown:'eye',accent:['acid']},base),base);
});

test('founder ornaments persist as preferences only and refunds reset displayed ownership', () => {
  const s = blankState();
  Object.assign(s.decor, SETS.founder[0].decor, {crown:'moth'});
  const restored = normalizeState(JSON.parse(JSON.stringify(s)));
  assert.equal(activeCrown(restored),'moth');
  assert.equal(hasFounder(restored),false);
  for (const access of ['tester','founder']) {
    setAccess(restored,access);
    assert.ok(hasFounder(restored) && hasStyles(restored));
    assert.equal(shelfExtras(restored).decor.room, s.decor.room);
  }
  setAccess(restored,'paid');
  assert.equal(hasFounder(restored),false);
  setAccess(restored,'free');
  assert.notEqual(shelfExtras(restored).decor?.room,s.decor.room);
});

test('verified style owners see only a $5 upgrade even if a stale quote includes both offers', () => {
  const offers = [{sku:'style',cents:499,price:'price_Style'},{sku:'founder',cents:999,price:'price_Founder'},{sku:'upgrade',cents:500,price:'price_Upgrade'}];
  const q = {available:true,offers};
  assert.deepEqual(quotedOffer('free','style',q),offers[0]);
  assert.deepEqual(quotedOffer('free','founder',q),offers[1]);
  assert.deepEqual(quotedOffer('paid','founder',q),offers[2]);
  assert.equal(quotedOffer('paid','style',q),null);
  for (const level of ['tester','processing','founder','']) assert.equal(quotedOffer(level,'founder',q),null);
  assert.equal(quotedOffer('paid','founder',{...q,offers:offers.slice(0,2)}),null);
  assert.equal(quotedOffer('paid','founder',{...q,processing:true}),null);
  assert.equal(quotedOffer('free','founder',{...q,offers:[{...offers[1],cents:1499}]}),null);
});
