'use strict';
const lines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

// Повертає результат і виграшну комбінацію.
function outcome(board) {
  for (const line of lines) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return { winner: board.every(Boolean) ? 'draw' : null, line: [] };
}

// Minimax: O максимізує оцінку, X мінімізує.
function minimax(board, turn, depth = 0) {
  const { winner } = outcome(board);
  if (winner === 'O') return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (winner === 'draw') return 0;
  let best = turn === 'O' ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (board[i]) continue;
    board[i] = turn;
    const value = minimax(board, turn === 'O' ? 'X' : 'O', depth + 1);
    board[i] = '';
    best = turn === 'O' ? Math.max(best, value) : Math.min(best, value);
  }
  return best;
}

function bestMove(board) {
  let best = -Infinity, index = -1;
  for (let i = 0; i < 9; i++) {
    if (board[i]) continue;
    board[i] = 'O';
    const value = minimax(board, 'X');
    board[i] = '';
    if (value > best) { best = value; index = i; }
  }
  return index;
}

function emptyStats() { return { X: 0, O: 0, draw: 0 }; }

// Інтерфейс відокремлений від функцій алгоритму для тестування.
function init() {
  const el = id => document.getElementById(id);
  const scores = { bot: emptyStats(), human: emptyStats() };
  let mode = el('mode').value, board, turn, result, timer = null;
  const cells = Array.from({ length: 9 }, (_, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cell';
    button.addEventListener('click', () => play(i));
    el('board').append(button);
    return button;
  });

  function render() {
    const botTurn = mode === 'bot' && turn === 'O';
    cells.forEach((cell, i) => {
      cell.textContent = board[i];
      cell.className = 'cell' + (board[i] ? ' ' + board[i].toLowerCase() : '')
        + (result.line.includes(i) ? ' win' : '');
      cell.disabled = Boolean(board[i] || result.winner || botTurn);
      cell.setAttribute('aria-label', `Клітинка ${i + 1}: ${board[i] || 'порожня'}`);
    });
    el('status').textContent = result.winner === 'draw' ? 'Нічия!'
      : result.winner ? `Перемога ${result.winner}!`
      : botTurn ? 'Хід комп’ютера (O)…' : `Хід гравця ${turn}`;
    const s = scores[mode];
    el('stats-mode').textContent = mode === 'bot' ? 'Гра з комп’ютером' : 'Два гравці';
    el('total').textContent = s.X + s.O + s.draw;
    el('x-wins').textContent = s.X;
    el('o-wins').textContent = s.O;
    el('draws').textContent = s.draw;
  }

  function move(i) {
    if (i < 0 || board[i] || result.winner) return;
    board[i] = turn;
    result = outcome(board);
    if (result.winner) scores[mode][result.winner]++;
    else turn = turn === 'X' ? 'O' : 'X';
    render();
  }

  function play(i) {
    if (mode === 'bot' && turn === 'O') return;
    move(i);
    if (!result.winner && mode === 'bot' && turn === 'O' && timer === null) {
      timer = setTimeout(() => {
        timer = null;
        move(bestMove(board));
      }, 250);
    }
  }

  function restart() {
    clearTimeout(timer);
    timer = null;
    board = Array(9).fill('');
    turn = 'X';
    result = outcome(board);
    render();
  }

  el('mode').addEventListener('change', () => {
    mode = el('mode').value;
    restart();
  });
  el('restart').addEventListener('click', restart);
  el('reset-stats').addEventListener('click', () => {
    scores[mode] = emptyStats();
    render();
  });
  restart();
}

if (typeof document !== 'undefined') init();
if (typeof module !== 'undefined') module.exports = { outcome, minimax, bestMove };
