const assert = require('node:assert/strict');
const { SOLVED, countInversions, isSolvable, isSolved, shuffle, adjacent, moveTile } = require('./script.js');
assert.equal(countInversions(SOLVED), 0);
assert.equal(isSolved(SOLVED), true);
assert.equal(isSolvable(SOLVED), true);
const impossible = [...SOLVED];
[impossible[13], impossible[14]] = [impossible[14], impossible[13]];
assert.equal(countInversions(impossible), 1);
assert.equal(isSolvable(impossible), false);
assert.equal(isSolvable(Array(16).fill(0)), false);
assert.equal(adjacent(3, 4), false);
assert.equal(adjacent(14, 15), true);
assert.equal(adjacent(11, 15), true);
assert.equal(moveTile(SOLVED, 0), null);
const oneMove = moveTile(SOLVED, 14);
assert.equal(isSolved(oneMove), false);
assert.equal(isSolvable(oneMove), true);
assert.deepEqual(moveTile(oneMove, 15), SOLVED);
assert.equal(SOLVED[15], 0);
for (let i = 0; i < 500; i++) {
  const board = shuffle();
  assert.equal(new Set(board).size, 16);
  assert.equal(isSolvable(board), true);
  assert.equal(isSolved(board), false);
  for (let j = 0; j < 16; j++) {
    const next = moveTile(board, j);
    if (next) assert.equal(isSolvable(next), true);
  }
}
console.log('OK: 500 shuffles, parity, invalid state, row boundaries, legal moves, victory and invariants.');
