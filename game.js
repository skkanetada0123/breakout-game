'use strict';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');

// Canvas dimensions
const W = 400;
const H = 600;

// Block layout
const COLS = 8;
const BLOCK_W = 42;
const BLOCK_H = 20;
const BLOCK_GAP_X = 4;
const BLOCK_GAP_Y = 6;
const BLOCK_START_X = (W - (COLS * BLOCK_W + (COLS - 1) * BLOCK_GAP_X)) / 2;
const BLOCK_START_Y = 50;

// Paddle
const PADDLE_W = 80;
const PADDLE_H = 12;
const PADDLE_Y = H - 40;
const PADDLE_SPEED = 6;

// Ball
const BALL_R = 8;

// State
let score, level, gameState, paddle, ball, blocks;
const keys = {};

// ---- Init ----

function createBlocks(rows) {
  const arr = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      arr.push({
        x: BLOCK_START_X + c * (BLOCK_W + BLOCK_GAP_X),
        y: BLOCK_START_Y + r * (BLOCK_H + BLOCK_GAP_Y),
        alive: true
      });
    }
  }
  return arr;
}

function init(resetScore = true) {
  if (resetScore) {
    score = 0;
    level = 1;
    scoreEl.textContent = score;
  }

  gameState = 'playing';

  paddle = {
    x: W / 2 - PADDLE_W / 2,
    y: PADDLE_Y
  };

  const rows = Math.min(3 + level, 8);
  const baseSpeed = 4 + level * 0.3;
  ball = {
    x: W / 2,
    y: PADDLE_Y - BALL_R - 2,
    dx: (Math.random() > 0.5 ? 1 : -1) * (2 + level * 0.2),
    dy: -baseSpeed
  };

  blocks = createBlocks(rows);
}

function nextLevel() {
  level++;
  init(false);
}

// ---- Update ----

function update() {
  if (gameState !== 'playing') return;

  // Keyboard paddle
  if (keys['ArrowLeft'])  paddle.x -= PADDLE_SPEED;
  if (keys['ArrowRight']) paddle.x += PADDLE_SPEED;
  paddle.x = Math.max(0, Math.min(W - PADDLE_W, paddle.x));

  // Move ball
  ball.x += ball.dx;
  ball.y += ball.dy;

  // Wall collisions
  if (ball.x - BALL_R <= 0) {
    ball.x = BALL_R;
    ball.dx = Math.abs(ball.dx);
  }
  if (ball.x + BALL_R >= W) {
    ball.x = W - BALL_R;
    ball.dx = -Math.abs(ball.dx);
  }
  if (ball.y - BALL_R <= 0) {
    ball.y = BALL_R;
    ball.dy = Math.abs(ball.dy);
  }

  // Fell off bottom
  if (ball.y > H + BALL_R) {
    gameState = 'gameover';
    return;
  }

  // Paddle collision
  if (
    ball.dy > 0 &&
    ball.x + BALL_R > paddle.x &&
    ball.x - BALL_R < paddle.x + PADDLE_W &&
    ball.y + BALL_R >= paddle.y &&
    ball.y - BALL_R < paddle.y + PADDLE_H
  ) {
    ball.y = paddle.y - BALL_R;
    ball.dy = -Math.abs(ball.dy);
    // Angle from hit position (left edge = left, right edge = right)
    const hitRatio = (ball.x - paddle.x) / PADDLE_W; // 0..1
    ball.dx = (hitRatio - 0.5) * 7;
  }

  // Block collisions (circle-AABB)
  for (const block of blocks) {
    if (!block.alive) continue;

    const closestX = Math.max(block.x, Math.min(ball.x, block.x + BLOCK_W));
    const closestY = Math.max(block.y, Math.min(ball.y, block.y + BLOCK_H));
    const dx = ball.x - closestX;
    const dy = ball.y - closestY;

    if (dx * dx + dy * dy <= BALL_R * BALL_R) {
      block.alive = false;
      score += 10;
      scoreEl.textContent = score;

      // Reflect on the axis with smaller penetration
      const overlapX = BALL_R - Math.abs(dx);
      const overlapY = BALL_R - Math.abs(dy);
      if (overlapX < overlapY) {
        ball.dx = -ball.dx;
      } else {
        ball.dy = -ball.dy;
      }
      break; // one block per frame
    }
  }

  // All blocks cleared
  if (blocks.every(b => !b.alive)) {
    gameState = 'clear';
  }
}

// ---- Draw ----

function draw() {
  // Background
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  // Blocks
  for (const block of blocks) {
    if (!block.alive) continue;
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(block.x, block.y, BLOCK_W, BLOCK_H);
    // Top highlight
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(block.x, block.y, BLOCK_W, 4);
  }

  // Paddle
  ctx.fillStyle = '#3498db';
  ctx.fillRect(paddle.x, paddle.y, PADDLE_W, PADDLE_H);

  // Ball
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();

  // Overlays
  if (gameState === 'gameover') {
    drawOverlay('GAME OVER', 'Tap to Restart', '#e74c3c');
  } else if (gameState === 'clear') {
    drawOverlay(`LEVEL ${level} CLEAR!`, 'Tap for Next Level', '#f1c40f');
  }
}

function drawOverlay(title, subtitle, titleColor) {
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.fillStyle = titleColor;
  ctx.font = 'bold 44px Arial';
  ctx.fillText(title, W / 2, H / 2 - 24);

  ctx.fillStyle = '#ccc';
  ctx.font = '22px Arial';
  ctx.fillText(subtitle, W / 2, H / 2 + 24);
}

// ---- Game loop ----

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// ---- Input ----

window.addEventListener('keydown', e => { keys[e.key] = true; });
window.addEventListener('keyup',   e => { keys[e.key] = false; });

canvas.addEventListener('click', () => {
  if (gameState === 'gameover') init(true);
  else if (gameState === 'clear') nextLevel();
});

function movePaddleToTouch(touch) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const touchX = (touch.clientX - rect.left) * scaleX;
  paddle.x = Math.max(0, Math.min(W - PADDLE_W, touchX - PADDLE_W / 2));
}

canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  if (gameState === 'gameover') { init(true); return; }
  if (gameState === 'clear')    { nextLevel(); return; }
  movePaddleToTouch(e.touches[0]);
}, { passive: false });

canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  if (gameState !== 'playing') return;
  movePaddleToTouch(e.touches[0]);
}, { passive: false });

canvas.addEventListener('mousemove', e => {
  if (gameState !== 'playing') return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const mouseX = (e.clientX - rect.left) * scaleX;
  paddle.x = Math.max(0, Math.min(W - PADDLE_W, mouseX - PADDLE_W / 2));
});

// ---- Start ----

init();
gameLoop();
