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
