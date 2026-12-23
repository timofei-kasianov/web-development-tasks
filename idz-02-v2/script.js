'use strict';

const SIZE = 4;
const SOLVED = Array.from({ length: SIZE * SIZE }, (_, i) => (i + 1) % (SIZE * SIZE));

function countInversions(board) {
  let count = 0;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === 0) continue;
    for (let j = i + 1; j < board.length; j++) {
      if (board[j] !== 0 && board[i] > board[j]) count++;
    }
  }
  return count;
}

function isSolvable(board) {
  if (board.length !== 16 || new Set(board).size !== 16 ||
      !board.every(n => Number.isInteger(n) && n >= 0 && n < 16)) return false;
  // Для поля 4×4 сума інверсій і номера рядка нуля знизу непарна.
  const rowFromBottom = SIZE - Math.floor(board.indexOf(0) / SIZE);
  return (countInversions(board) + rowFromBottom) % 2 === 1;
}

function isSolved(board) {
  return board.length === SOLVED.length &&
    board.every((value, i) => value === SOLVED[i]);
}

function shuffle() {
  let board;
  do {
    board = [...SOLVED];
    // Фішер–Єйтс: рівномірне перемішування.
    for (let i = board.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [board[i], board[j]] = [board[j], board[i]];
    }
  } while (!isSolvable(board) || isSolved(board));
  return board;
}

function adjacent(a, b) {
  if (![a, b].every(i => Number.isInteger(i) && i >= 0 && i < 16)) return false;
  const rowDistance = Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE));
  const colDistance = Math.abs(a % SIZE - b % SIZE);
  return rowDistance + colDistance === 1;
}

function moveTile(board, index) {
  const empty = board.indexOf(0);
  if (!adjacent(index, empty)) return null;
  const next = [...board];
  [next[index], next[empty]] = [next[empty], next[index]];
  return next;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SOLVED, countInversions, isSolvable, isSolved, shuffle, adjacent, moveTile };
}

if (typeof document !== 'undefined') {
  const field = document.querySelector('#board');
  const moveCounter = document.querySelector('#moves');
  const status = document.querySelector('#status');
  const tiles = [];
  let board = [];
  let initial = [];
  let moves = 0;
  let won = false;

  for (let i = 0; i < 16; i++) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.addEventListener('click', () => play(i, true));
    field.append(tile);
    tiles.push(tile);
  }

  function render() {
    const zero = board.indexOf(0);
    board.forEach((value, i) => {
      const tile = tiles[i];
      tile.textContent = value || '';
      tile.disabled = value === 0 || won;
      tile.classList.toggle('empty', value === 0);
      tile.classList.toggle('correct', value > 0 && value === SOLVED[i]);
      tile.classList.toggle('movable', adjacent(i, zero) && !won);
      tile.setAttribute('aria-label', value ? `Кістка ${value}` : 'Порожня клітинка');
    });
    moveCounter.textContent = String(moves);
    status.textContent = won ? `Перемога! Ходів: ${moves}.` : 'Переміщуйте сусідні кістки.';
  }

  function play(index, moveFocus = false) {
    if (won) return;
    const empty = board.indexOf(0);
    const next = moveTile(board, index);
    if (!next) {
      status.textContent = 'Ця кістка не сусідить із порожньою клітинкою.';
      return;
    }
    board = next;
    moves++;
    won = isSolved(board);
    render();
    if (moveFocus) {
      if (won) document.querySelector('#new-game').focus();
      else tiles[empty].focus();
    }
  }

  function start(newPosition) {
    if (newPosition) initial = shuffle();
    board = [...initial];
    moves = 0;
    won = false;
    render();
  }

  field.addEventListener('keydown', event => {
    const delta = { ArrowUp: -4, ArrowDown: 4, ArrowLeft: -1, ArrowRight: 1 };
    if (!Object.hasOwn(delta, event.key)) return;
    event.preventDefault();
    if (won) return;
    const empty = board.indexOf(0);
    const index = empty + delta[event.key];
    if (adjacent(index, empty)) play(index, true);
  });

  document.querySelector('#new-game').addEventListener('click', () => start(true));
  document.querySelector('#restart').addEventListener('click', () => start(false));
  start(true);
}
