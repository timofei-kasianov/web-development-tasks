const assert = require('node:assert/strict');
const { outcome, bestMove } = require('./script.js');
const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
for (const mark of ['X','O']) for (const line of lines) {
  const board = Array(9).fill('');
  line.forEach(i => board[i] = mark);
  assert.deepEqual(outcome(board), { winner: mark, line });
}
let games = 0, draws = 0, wins = 0;
function explore(board, turn) {
  const { winner } = outcome(board);
  if (winner) {
    games++;
    assert.notEqual(winner, 'X');
    if (winner === 'draw') draws++; else wins++;
    return;
  }
  if (turn === 'O') {
    const copy = board.slice(), i = bestMove(board);
    assert.deepEqual(board, copy);
    assert.equal(board[i], '');
    board[i] = 'O'; explore(board, 'X'); board[i] = '';
  } else for (let i = 0; i < 9; i++) {
    if (board[i]) continue;
    board[i] = 'X'; explore(board, 'O'); board[i] = '';
  }
}
explore(Array(9).fill(''), 'X');
console.log(`16 winning lines checked; ${games} complete paths: O wins ${wins}, draws ${draws}, X wins 0`);
