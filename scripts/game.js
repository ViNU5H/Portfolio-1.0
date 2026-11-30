const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const scoreDisplay = document.getElementById("score");
const bestDisplay = document.getElementById("best-score");
const statusDisplay = document.getElementById("game-status");
const startButton = document.getElementById("start-button");
const jumpButton = document.getElementById("jump-button");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const GROUND = 285;
const GRAVITY = 1900;
const JUMP_VELOCITY = -720;

const avatar = new Image();
avatar.src = "./assets/vinush-runner.png";

let avatarLoaded = false;

avatar.addEventListener("load", () => {
  avatarLoaded = true;
  if (!running) draw();
});

avatar.addEventListener("error", () => {
  statusDisplay.textContent =
    "Avatar image not found. The game will use a simple character.";
  if (!running) draw();
});

let running = false;
let lastTime = 0;
let score = 0;
let speed = 360;
let spawnTimer = 1.4;
let obstacles = [];
let animationId = null;
let bestScore = 0;

try {
  bestScore = Number(localStorage.getItem("vinush-runner-best")) || 0;
} catch (error) {
  // The game still works if browser storage is unavailable.
}

bestDisplay.textContent = bestScore;

const player = {
  x: 115,
  y: GROUND - 92,
  width: 82,
  height: 92,
  velocityY: 0,
  onGround: true
};

function resetPlayer() {
  player.y = GROUND - player.height;
  player.velocityY = 0;
  player.onGround = true;
}

function drawBackground() {
  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle architectural grid.
  ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= WIDTH; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }

  for (let y = 0; y <= HEIGHT; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  // Ground line.
  ctx.fillStyle = "rgba(56, 189, 248, 0.5)";
  ctx.fillRect(0, GROUND, WIDTH, 2);
}

function drawPlayer() {
  if (avatarLoaded) {
    ctx.drawImage(
      avatar,
      player.x,
      player.y,
      player.width,
      player.height
    );
  } else {
    // Fallback while the image loads or if it is missing.
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(player.x + 15, player.y + 10, 52, 80);
  }
}

function drawObstacles() {
  obstacles.forEach((obstacle) => {
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(
      obstacle.x,
      obstacle.y,
      obstacle.width,
      obstacle.height
    );

    ctx.fillStyle = "#0c4a6e";
    ctx.fillRect(
      obstacle.x + 5,
      obstacle.y + 5,
      obstacle.width - 10,
      obstacle.height - 5
    );
  });
}

function draw() {
  drawBackground();
  drawPlayer();
  drawObstacles();
}

function jump() {
  if (!running || !player.onGround) return;

  player.velocityY = JUMP_VELOCITY;
  player.onGround = false;
}

function createObstacle() {
  const height = 38 + Math.random() * 30;

  obstacles.push({
    x: WIDTH,
    y: GROUND - height,
    width: 28 + Math.random() * 14,
    height
  });
}

function hasCollision(obstacle) {
  // Smaller hitbox makes collisions feel more forgiving.
  const left = player.x + 20;
  const right = player.x + player.width - 20;
  const top = player.y + 16;
  const bottom = player.y + player.height - 4;

  return (
    right > obstacle.x &&
    left < obstacle.x + obstacle.width &&
    bottom > obstacle.y &&
    top < obstacle.y + obstacle.height
  );
}

function finishGame(message = "Game over! Press Restart to play again.") {
  running = false;
  cancelAnimationFrame(animationId);
  animationId = null;

  jumpButton.disabled = true;
  startButton.disabled = false;
  startButton.textContent = "Restart";

  const finalScore = Math.floor(score);

  if (finalScore > bestScore) {
    bestScore = finalScore;
    bestDisplay.textContent = bestScore;

    try {
      localStorage.setItem("vinush-runner-best", String(bestScore));
    } catch (error) {
      // Best score remains available until the page is refreshed.
    }
  }

  statusDisplay.textContent = `${message} Score: ${finalScore}.`;
}

function update(delta) {
  // Move the player.
  player.velocityY += GRAVITY * delta;
  player.y += player.velocityY * delta;

  if (player.y >= GROUND - player.height) {
    player.y = GROUND - player.height;
    player.velocityY = 0;
    player.onGround = true;
  }

  // Increase score and speed gradually.
  score += delta * 10;
  speed = Math.min(360 + score * 0.35, 560);
  scoreDisplay.textContent = Math.floor(score);

  // Add obstacles.
  spawnTimer -= delta;

  if (spawnTimer <= 0) {
    createObstacle();
    spawnTimer = 1.35 + Math.random() * 0.8;
  }

  obstacles.forEach((obstacle) => {
    obstacle.x -= speed * delta;
  });

  obstacles = obstacles.filter((obstacle) => obstacle.x + obstacle.width > 0);

  if (obstacles.some(hasCollision)) {
    finishGame();
  }
}

function gameLoop(timestamp) {
  if (!running) return;

  if (!lastTime) lastTime = timestamp;

  // Cap the time step so the game remains stable after a brief slowdown.
  const delta = Math.min((timestamp - lastTime) / 1000, 0.04);
  lastTime = timestamp;

  update(delta);
  draw();

  if (running) {
    animationId = requestAnimationFrame(gameLoop);
  }
}

function startGame() {
  cancelAnimationFrame(animationId);

  score = 0;
  speed = 360;
  spawnTimer = 1.4;
  obstacles = [];
  lastTime = 0;
  resetPlayer();

  scoreDisplay.textContent = "0";
  statusDisplay.textContent = "Game running. Jump over the obstacles.";
  startButton.disabled = true;
  jumpButton.disabled = false;
  running = true;

  draw();
  animationId = requestAnimationFrame(gameLoop);
}

startButton.addEventListener("click", startGame);
jumpButton.addEventListener("click", jump);

document.addEventListener("keydown", (event) => {
  // Leave keyboard activation of buttons to the browser.
  if (event.target instanceof HTMLButtonElement) return;

  if ((event.code === "Space" || event.code === "ArrowUp") && running) {
    event.preventDefault();

    if (!event.repeat) jump();
  }
});

// Pause safely if the player leaves the tab.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && running) {
    finishGame("Game paused because you left the page. Press Restart.");
  }
});

draw();