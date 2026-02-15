const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const linesEl = document.getElementById("lines");
const statusEl = document.getElementById("status");
const restartBtn = document.getElementById("restart");

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;
const EMPTY = 0;

const COLORS = {
  I: "#28c9ff",
  O: "#ffd633",
  T: "#b36dff",
  S: "#58d96a",
  Z: "#ff6961",
  J: "#5f8cff",
  L: "#ffa145",
};

const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

const LEVEL_SPEED = [800, 720, 640, 560, 500, 440, 380, 330, 290, 250, 220];

let board;
let current;
let dropCounter;
let lastTime;
let score;
let lines;
let level;
let paused;
let gameOver;
let rafId;

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY));
}

function randomType() {
  const types = Object.keys(SHAPES);
  return types[Math.floor(Math.random() * types.length)];
}

function spawnPiece() {
  const type = randomType();
  const matrix = SHAPES[type].map((row) => [...row]);
  return {
    type,
    matrix,
    x: Math.floor((COLS - matrix[0].length) / 2),
    y: 0,
  };
}

function collide(piece, candidateX = piece.x, candidateY = piece.y, candidateMatrix = piece.matrix) {
  for (let y = 0; y < candidateMatrix.length; y += 1) {
    for (let x = 0; x < candidateMatrix[y].length; x += 1) {
      if (!candidateMatrix[y][x]) continue;
      const nx = candidateX + x;
      const ny = candidateY + y;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx] !== EMPTY) return true;
    }
  }
  return false;
}

function mergePiece(piece) {
  piece.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value && piece.y + y >= 0) {
        board[piece.y + y][piece.x + x] = piece.type;
      }
    });
  });
}

function clearLines() {
  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y -= 1) {
    if (board[y].every((cell) => cell !== EMPTY)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(EMPTY));
      cleared += 1;
      y += 1;
    }
  }

  if (cleared > 0) {
    lines += cleared;
    const points = [0, 100, 300, 500, 800][cleared] || 0;
    score += points * level;
    level = Math.min(1 + Math.floor(lines / 10), LEVEL_SPEED.length);
    updateUI();
  }
}

function rotateMatrix(matrix) {
  const size = matrix.length;
  const rotated = Array.from({ length: size }, () => Array(size).fill(0));
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      rotated[x][size - 1 - y] = matrix[y][x];
    }
  }
  return rotated;
}

function rotatePiece() {
  const rotated = rotateMatrix(current.matrix);
  const offsets = [0, -1, 1, -2, 2];
  for (const offset of offsets) {
    if (!collide(current, current.x + offset, current.y, rotated)) {
      current.x += offset;
      current.matrix = rotated;
      return;
    }
  }
}

function hardDrop() {
  while (!collide(current, current.x, current.y + 1)) {
    current.y += 1;
  }
  lockPiece();
}

function lockPiece() {
  mergePiece(current);
  clearLines();
  current = spawnPiece();
  if (collide(current)) {
    gameOver = true;
    statusEl.textContent = "ゲームオーバー! リスタートで再挑戦。";
    cancelAnimationFrame(rafId);
  }
}

function move(dx, dy = 0) {
  const nx = current.x + dx;
  const ny = current.y + dy;
  if (!collide(current, nx, ny)) {
    current.x = nx;
    current.y = ny;
    return true;
  }
  return false;
}

function update(time = 0) {
  if (paused || gameOver) return;
  const delta = time - lastTime;
  lastTime = time;
  dropCounter += delta;

  const speed = LEVEL_SPEED[Math.min(level - 1, LEVEL_SPEED.length - 1)];
  if (dropCounter > speed) {
    if (!move(0, 1)) lockPiece();
    dropCounter = 0;
  }

  draw();
  rafId = requestAnimationFrame(update);
}

function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  ctx.strokeStyle = "#0a0d18";
  ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  board.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell !== EMPTY) drawCell(x, y, COLORS[cell]);
    });
  });

  current.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        drawCell(current.x + x, current.y + y, COLORS[current.type]);
      }
    });
  });
}

function updateUI() {
  scoreEl.textContent = String(score);
  levelEl.textContent = String(level);
  linesEl.textContent = String(lines);
}

function resetGame() {
  board = createBoard();
  current = spawnPiece();
  dropCounter = 0;
  lastTime = 0;
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  gameOver = false;
  statusEl.textContent = "";
  updateUI();
  draw();
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(update);
}

document.addEventListener("keydown", (event) => {
  if (gameOver) return;

  if (event.code === "KeyP") {
    paused = !paused;
    statusEl.textContent = paused ? "一時停止中" : "";
    if (!paused) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(update);
    }
    return;
  }

  if (paused) return;

  switch (event.code) {
    case "ArrowLeft":
      move(-1);
      break;
    case "ArrowRight":
      move(1);
      break;
    case "ArrowDown":
      if (move(0, 1)) score += 1;
      updateUI();
      break;
    case "ArrowUp":
      rotatePiece();
      break;
    case "Space":
      event.preventDefault();
      hardDrop();
      break;
    default:
      break;
  }
  draw();
});

restartBtn.addEventListener("click", resetGame);
resetGame();
