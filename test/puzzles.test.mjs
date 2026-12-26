import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyBoard, dailyBoards, completeDaily, board, move, hint, snapshot, normalizePuzzles, PUZZLES, LEVELS, stars } from '../src/engine/puzzles.js';
import { blankState, normalizeState } from '../src/state.js';

test('all 48 boards can be completed after restoring every move', () => {
  for (const kind of PUZZLES) for (let n = 0; n < LEVELS; n++) {
    let b = board(kind,n);
    for (let j = 0; j < 50 && !b.won; j++) {
      assert.equal(move(b, hint(b)), true, kind + n);
      if (!b.won) b = board(kind,n,JSON.parse(JSON.stringify(snapshot(b))));
    }
    assert.equal(stars(b), 3, kind + n);
    assert.equal(move(b,0), false);
    b.hints++;
    assert.equal(stars(b), 1);
  }
});
test('restoring an older or malformed shelf cannot award a puzzle or trap the key', () => {
  const s = blankState();
  delete s.puzzles;
  assert.deepEqual(normalizeState(s).puzzles, normalizePuzzles());
  const puzzles = normalizePuzzles({ last:'unknown', best:{lights0:5,pairs7:2}, runs:{
    pairs0:{matched:[0,1,2,5]}, path0:{steps:[8,2,5,7]}, lights6:{dark:1}, unknown:{}
  }});
  assert.deepEqual(puzzles.best, { pairs7:2 });
  assert.equal(puzzles.last, '');
  assert.equal(puzzles.runs.pairs0.matched.length,2);
  assert.deepEqual(puzzles.runs.path0.steps,[8]);
  assert.equal(puzzles.runs.lights6.dark, board('lights',6).dark);
});
test('daily trio pays only on the third distinct solve, even after a restore', () => {
  let puzzles = normalizePuzzles();
  for (const day of ['2026-11-20', '2026-11-21']) {
    const ids = dailyBoards(day);
    ids.forEach((id,i) => {
      puzzles.best[id] = 1;
      assert.equal(completeDaily(puzzles, id, day), i === 2);
      puzzles = normalizePuzzles(puzzles);
      assert.equal(completeDaily(puzzles, id, day), false);
    });
  }
});

test('a mismatched pair can be turned back over and a wrong path retraced', () => {
  const b = board('pairs',0), j = b.cards.findIndex(x => x !== b.cards[0]);
  move(b,0); move(b,j); move(b,0);
  assert.deepEqual(b.open,[0]);
  assert.equal(b.moves,1);
  const t = board('path',3);
  assert.equal(move(t,4),false);
  assert.equal(move(t,5),true);
  assert.equal(hint(t),8);
  assert.equal(move(t,8),true);
  assert.deepEqual(t.steps,[8]);
});

test('30 clockwork rings yield minimal solutions and saves only contain player turns',()=>{
  for(let n=1;n<=30;n++) {
    const day='2026-10-'+n;
    let b=dailyBoard('dials',day);
    for(let j=0;!b.won&&j<20;j++){
      assert.ok(move(b,hint(b)));
      if(!b.won) b=dailyBoard('dials',day,snapshot(b));
    }
    assert.equal(b.moves,b.goal);
    assert.equal(stars(b),3);
    assert.deepEqual(Object.keys(snapshot(b)),['moves','hints','taps']);
  }
  assert.deepEqual(board('dials',1,{taps:['xx'],moves:55}),board('dials',1));
});
