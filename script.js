const boardEl = document.getElementById('board');
const movesEl = document.getElementById('moves');
const timeEl = document.getElementById('time');
const sizeSelect = document.getElementById('sizeSelect');
const newGameBtn = document.getElementById('newGame');
const overlay = document.getElementById('overlay');
const overlayText = document.getElementById('overlayText');
const playAgainBtn = document.getElementById('playAgainBtn');
const bestEl = document.getElementById('best');

const STORAGE_KEY = 'slide-puzzle-records';

let size = 3;
let tiles = [];
let blankIndex = 0;
let moveCount = 0;
let startTime = null;
let elapsed = 0;
let timerId = null;
let solved = true;
let winTimeout = null;

function readRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (error) {
    return {};
  }
}

function writeRecords(records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (error) {
    return;
  }
}

function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  return minutes + ':' + seconds;
}

function moveLabel(count) {
  return count + (count === 1 ? ' move' : ' moves');
}

function solvedBoard(n) {
  const values = [];
  for (let i = 1; i < n * n; i += 1) {
    values.push(i);
  }
  values.push(0);
  return values;
}

function isSolved() {
  const last = tiles.length - 1;
  return tiles.every((value, index) => value === (index === last ? 0 : index + 1));
}

function neighbours(index) {
  const row = Math.floor(index / size);
  const col = index % size;
  const result = [];
  if (row > 0) result.push(index - size);
  if (row < size - 1) result.push(index + size);
  if (col > 0) result.push(index - 1);
  if (col < size - 1) result.push(index + 1);
  return result;
}

function shuffledTiles() {
  const values = solvedBoard(size);
  let blank = values.length - 1;
  let previous = -1;
  const steps = size * size * 45;

  for (let i = 0; i < steps; i += 1) {
    const options = neighbours(blank).filter((index) => index !== previous);
    const pick = options[Math.floor(Math.random() * options.length)];
    previous = blank;
    values[blank] = values[pick];
    values[pick] = 0;
    blank = pick;
  }

  return { values, blank };
}

function render(movedIndex) {
  boardEl.style.setProperty('--size', String(size));
  boardEl.innerHTML = '';

  tiles.forEach((value, index) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile' + (value === 0 ? ' blank' : '');
    tile.dataset.value = String(value);
    tile.dataset.index = String(index);
    tile.textContent = value === 0 ? '' : String(value);
    if (value === 0) {
      tile.setAttribute('aria-hidden', 'true');
      tile.tabIndex = -1;
    } else {
      tile.setAttribute('aria-label', 'Tile ' + value);
      const row = Math.floor(index / size) + 1;
      const col = (index % size) + 1;
      tile.setAttribute('aria-label', 'Tile ' + value + ', row ' + row + ', column ' + col);
    }
    if (index === movedIndex) {
      tile.classList.add('moved');
    }
    boardEl.appendChild(tile);
  });
}

function tick() {
  if (startTime === null) return;
  elapsed = Date.now() - startTime;
  timeEl.textContent = formatTime(elapsed);
}

function startTimer() {
  if (startTime !== null) return;
  startTime = Date.now();
  elapsed = 0;
  timerId = window.setInterval(tick, 200);
}

function stopTimer() {
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
  if (startTime !== null) {
    elapsed = Date.now() - startTime;
    timeEl.textContent = formatTime(elapsed);
  }
}

function updateBest() {
  const records = readRecords();
  const record = records[size];
  if (!record || (!record.moves && !record.time)) {
    bestEl.textContent = 'Best: no record yet';
    return;
  }
  const parts = [];
  if (record.moves) parts.push(moveLabel(record.moves));
  if (record.time) parts.push(formatTime(record.time));
  bestEl.textContent = 'Best: ' + parts.join(' · ');
}

function finish() {
  solved = true;
  stopTimer();

  const records = readRecords();
  const previous = records[size] || {};
  let newRecord = false;

  if (!previous.moves || moveCount < previous.moves) {
    previous.moves = moveCount;
    newRecord = true;
  }
  if (!previous.time || elapsed < previous.time) {
    previous.time = elapsed;
    newRecord = true;
  }
  records[size] = previous;
  writeRecords(records);
  updateBest();

  const summary = 'Solved in ' + moveLabel(moveCount) + ' and ' + formatTime(elapsed) + '.';
  overlayText.textContent = summary + (newRecord ? ' A new personal best.' : '');

  winTimeout = window.setTimeout(() => {
    overlay.hidden = false;
    playAgainBtn.focus();
  }, 320);
}

function moveAt(index) {
  if (solved) return;
  if (tiles[index] === 0) return;
  if (!neighbours(index).includes(blankIndex)) return;

  tiles[blankIndex] = tiles[index];
  tiles[index] = 0;
  blankIndex = index;
  moveCount += 1;
  movesEl.textContent = String(moveCount);
  startTimer();
  render(index);

  if (isSolved()) {
    finish();
  }
}

function newGame() {
  size = Number(sizeSelect.value) || 3;
  if (winTimeout !== null) {
    window.clearTimeout(winTimeout);
    winTimeout = null;
  }
  window.clearInterval(timerId);
  timerId = null;
  startTime = null;
  elapsed = 0;
  moveCount = 0;
  solved = false;
  overlay.hidden = true;
  movesEl.textContent = '0';
  timeEl.textContent = '00:00';
  updateBest();

  let layout;
  do {
    layout = shuffledTiles();
  } while (layout.values.every((value, index) => value === (index === layout.values.length - 1 ? 0 : index + 1)));

  tiles = layout.values;
  blankIndex = layout.blank;
  render(-1);
}

boardEl.addEventListener('click', (event) => {
  const tile = event.target.closest('.tile');
  if (!tile) return;
  moveAt(Number(tile.dataset.index));
});

newGameBtn.addEventListener('click', newGame);

sizeSelect.addEventListener('change', newGame);

playAgainBtn.addEventListener('click', newGame);

document.addEventListener('keydown', (event) => {
  const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  if (solved) return;

  const row = Math.floor(blankIndex / size);
  const col = blankIndex % size;
  let target = -1;

  if (event.key === 'ArrowUp' && row < size - 1) target = blankIndex + size;
  if (event.key === 'ArrowDown' && row > 0) target = blankIndex - size;
  if (event.key === 'ArrowLeft' && col < size - 1) target = blankIndex + 1;
  if (event.key === 'ArrowRight' && col > 0) target = blankIndex - 1;

  if (target >= 0) moveAt(target);
});

newGame();

const helpTrigger = document.getElementById('helpBtn');
const helpOverlay = document.getElementById('helpModal');
const helpCloseBtn = document.getElementById('helpClose');

function openHelp() {
  helpOverlay.hidden = false;
  document.body.classList.add('help-open');
  helpCloseBtn.focus();
}

function closeHelp() {
  if (helpOverlay.hidden) return;

  helpOverlay.hidden = true;
  document.body.classList.remove('help-open');
  helpTrigger.focus();
}

helpTrigger.addEventListener('click', openHelp);
helpCloseBtn.addEventListener('click', closeHelp);
helpOverlay.querySelectorAll('[data-close]').forEach((element) => {
  element.addEventListener('click', closeHelp);
});

document.addEventListener('keydown', (event) => {
  if (helpOverlay.hidden) return;

  if (event.key === 'Escape') {
    closeHelp();
    event.stopImmediatePropagation();
    return;
  }

  if (event.key !== 'Tab') {
    event.preventDefault();
  }

  event.stopImmediatePropagation();
}, true);
