// ------------------------------------
// Elements
// ------------------------------------

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const scoreDisplay = document.getElementById("score");
const bestDisplay = document.getElementById("best-score");
const statusDisplay = document.getElementById("game-status");

const startButton = document.getElementById("start-button");
const jumpButton = document.getElementById("jump-button");
const pauseButton = document.getElementById("pause-button");


// ------------------------------------
// Game settings
// ------------------------------------

const HEIGHT = 360;
const GROUND = 285;
const GRAVITY = 1900;
const JUMP_VELOCITY = -720;
const BEST_KEY = "vinush-runner-best";

// The game world is narrower on small screens.
// Height stays the same, so artwork keeps its proportions.
let worldWidth = 960;

let state = "idle";
let animationId = null;
let lastTime = null;

let score = 0;
let bestScore = 0;
let speed = 340;
let distance = 0;
let spawnTimer = 1.5;
let obstacles = [];

const player = {
  x: 115,
  y: GROUND - 92,
  width: 82,
  height: 92,
  velocityY: 0,
  onGround: true
};


// ------------------------------------
// Avatar sprite sheet
// ------------------------------------

const avatar = new Image();
avatar.src = "./assets/vinush-run-sprites.png";

let avatarLoaded = false;

avatar.addEventListener("load", () => {
  avatarLoaded = true;

  if (state !== "running") {
    draw();
  }
});

avatar.addEventListener("error", () => {
  statusDisplay.textContent =
    "Avatar image not found. A simple character will be used instead.";

  if (state !== "running") {
    draw();
  }
});


// ------------------------------------
// Best score
// ------------------------------------

try {
  bestScore = Number(localStorage.getItem(BEST_KEY)) || 0;
} catch (error) {
  // The game still works if browser storage is unavailable.
}

bestDisplay.textContent = bestScore;


// ------------------------------------
// Responsive canvas
// ------------------------------------

function resizeGame() {
  const isMobile = window.innerWidth < 640;

  // A narrower world makes the character larger on phones.
  const newWidth = isMobile ? 520 : 960;

  if (newWidth === worldWidth && canvas.height === HEIGHT) {
    return;
  }

  worldWidth = newWidth;
  canvas.width = worldWidth;
  canvas.height = HEIGHT;

  player.x = isMobile ? 65 : 115;

  // Restarting avoids moving existing obstacles unexpectedly
  // when switching between mobile and desktop layouts.
  if (state === "running" || state === "paused") {
    state = "idle";

    cancelAnimationFrame(animationId);
    animationId = null;

    obstacles = [];
    score = 0;
    distance = 0;
    lastTime = null;

    resetPlayer();

    scoreDisplay.textContent = "0";
    startButton.disabled = false;
    startButton.textContent = "Start";

    jumpButton.disabled = true;
    pauseButton.disabled = true;
    pauseButton.textContent = "Pause";

    statusDisplay.textContent =
      "Screen size changed. Press Start to play again.";
  }

  draw();
}


// ------------------------------------
// Player
// ------------------------------------

function resetPlayer() {
  player.y = GROUND - player.height;
  player.velocityY = 0;
  player.onGround = true;
}

function jump() {
  if (state !== "running" || !player.onGround) {
    return;
  }

  player.velocityY = JUMP_VELOCITY;
  player.onGround = false;
}


// ------------------------------------
// Drawing
// ------------------------------------

function drawBackground() {
  // Dark sky
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);

  sky.addColorStop(0, "#09090b");
  sky.addColorStop(0.7, "#101827");
  sky.addColorStop(1, "#111827");

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, worldWidth, HEIGHT);

  // Blue glow
  const glow = ctx.createRadialGradient(
    worldWidth * 0.72,
    GROUND * 0.7,
    10,
    worldWidth * 0.72,
    GROUND * 0.7,
    260
  );

  glow.addColorStop(0, "rgba(56, 189, 248, 0.14)");
  glow.addColorStop(1, "rgba(56, 189, 248, 0)");

  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, worldWidth, HEIGHT);

  // Stars
  const stars = [
    [0.05, 35],
    [0.14, 80],
    [0.22, 30],
    [0.31, 95],
    [0.41, 50],
    [0.49, 25],
    [0.58, 80],
    [0.68, 40],
    [0.77, 90],
    [0.85, 35],
    [0.95, 75]
  ];

  ctx.fillStyle = "rgba(186, 230, 253, 0.55)";

  stars.forEach(([x, y]) => {
    ctx.fillRect(x * worldWidth, y, 2, 2);
  });

  // Moon
  const moonX = worldWidth * 0.8;

  ctx.beginPath();
  ctx.arc(moonX, 75, 28, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(186, 230, 253, 0.12)";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(moonX, 75, 20, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(186, 230, 253, 0.75)";
  ctx.fill();

  // Distant skyline
  const farOffset = (distance * 0.12) % 180;

  ctx.fillStyle = "#152131";

  for (let x = -180 - farOffset; x < worldWidth; x += 180) {
    ctx.fillRect(x, GROUND - 90, 50, 90);
    ctx.fillRect(x + 55, GROUND - 135, 60, 135);
    ctx.fillRect(x + 120, GROUND - 75, 60, 75);
  }

  // Near skyline
  const nearOffset = (distance * 0.25) % 220;

  for (let x = -220 - nearOffset; x < worldWidth; x += 220) {
    ctx.fillStyle = "#101822";

    ctx.fillRect(x, GROUND - 70, 75, 70);
    ctx.fillRect(x + 80, GROUND - 110, 65, 110);
    ctx.fillRect(x + 150, GROUND - 55, 70, 55);

    ctx.fillStyle = "rgba(56, 189, 248, 0.25)";

    for (let row = 0; row < 3; row++) {
      for (let column = 0; column < 3; column++) {
        ctx.fillRect(
          x + 92 + column * 14,
          GROUND - 95 + row * 22,
          5,
          7
        );
      }
    }
  }

  // Ground
  ctx.fillStyle = "#0c111b";
  ctx.fillRect(0, GROUND, worldWidth, HEIGHT - GROUND);

  ctx.fillStyle = "rgba(56, 189, 248, 0.7)";
  ctx.fillRect(0, GROUND, worldWidth, 2);

  // Moving ground marks
  const groundOffset = distance % 90;

  ctx.fillStyle = "rgba(148, 163, 184, 0.35)";

  for (let x = -groundOffset; x < worldWidth; x += 90) {
    ctx.fillRect(x, GROUND + 20, 35, 2);
  }
}

function drawPlayer() {
  if (avatarLoaded) {
    const frameCount = 4;
    const frameWidth = avatar.width / frameCount;
    const frameHeight = avatar.height;

    const frame =
      player.onGround && state === "running"
        ? Math.floor(distance / 55) % frameCount
        : 0;

    ctx.imageSmoothingEnabled = false;

    ctx.drawImage(
      avatar,
      frame * frameWidth,
      0,
      frameWidth,
      frameHeight,
      player.x,
      player.y,
      player.width,
      player.height
    );
  } else {
    // Fallback if the avatar has not loaded.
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

function drawOverlay(title, subtitle) {
  ctx.fillStyle = "rgba(9, 9, 11, 0.72)";
  ctx.fillRect(0, 0, worldWidth, HEIGHT);

  ctx.textAlign = "center";

  ctx.fillStyle = "#fafafa";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText(title, worldWidth / 2, HEIGHT / 2 - 5);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "15px monospace";
  ctx.fillText(subtitle, worldWidth / 2, HEIGHT / 2 + 28);
}

function draw() {
  drawBackground();
  drawPlayer();
  drawObstacles();

  if (state === "idle") {
    drawOverlay("PIXEL RUNNER", "Tap or press Start");
  } else if (state === "paused") {
    drawOverlay("PAUSED", "Press Resume to continue");
  } else if (state === "gameover") {
    drawOverlay("GAME OVER", "Tap or press Restart");
  }
}


// ------------------------------------
// Obstacles and collision
// ------------------------------------

function createObstacle() {
  const types = [
    { width: 30, height: 38 },
    { width: 38, height: 52 },
    { width: 28, height: 65 }
  ];

  const type = types[Math.floor(Math.random() * types.length)];

  obstacles.push({
    x: worldWidth,
    y: GROUND - type.height,
    width: type.width,
    height: type.height
  });
}

function hasCollision(obstacle) {
  // Smaller hitbox makes collisions more forgiving.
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


// ------------------------------------
// Game states
// ------------------------------------

function startGame() {
  cancelAnimationFrame(animationId);

  score = 0;
  speed = 340;
  distance = 0;
  spawnTimer = 1.5;
  obstacles = [];
  lastTime = null;

  resetPlayer();

  state = "running";
  scoreDisplay.textContent = "0";

  startButton.disabled = true;
  jumpButton.disabled = false;
  pauseButton.disabled = false;
  pauseButton.textContent = "Pause";

  statusDisplay.textContent =
    "Game running. Tap the game or press Jump.";

  draw();
  animationId = requestAnimationFrame(gameLoop);
}

function pauseGame() {
  if (state !== "running") return;

  state = "paused";

  cancelAnimationFrame(animationId);
  animationId = null;
  lastTime = null;

  jumpButton.disabled = true;
  pauseButton.textContent = "Resume";
  statusDisplay.textContent = "Game paused.";

  draw();
}

function resumeGame() {
  if (state !== "paused") return;

  state = "running";
  lastTime = null;

  jumpButton.disabled = false;
  pauseButton.textContent = "Pause";
  statusDisplay.textContent = "Game resumed.";

  animationId = requestAnimationFrame(gameLoop);
}

function finishGame() {
  state = "gameover";

  cancelAnimationFrame(animationId);
  animationId = null;

  jumpButton.disabled = true;
  pauseButton.disabled = true;
  startButton.disabled = false;

  startButton.textContent = "Restart";
  pauseButton.textContent = "Pause";

  const finalScore = Math.floor(score);

  if (finalScore > bestScore) {
    bestScore = finalScore;
    bestDisplay.textContent = bestScore;

    try {
      localStorage.setItem(BEST_KEY, String(bestScore));
    } catch (error) {
      // Best score remains until the page is refreshed.
    }
  }

  statusDisplay.textContent =
    `Game over. Score: ${finalScore}. Tap the game or press Restart.`;

  draw();
}


// ------------------------------------
// Game loop
// ------------------------------------

function update(delta) {
  player.velocityY += GRAVITY * delta;
  player.y += player.velocityY * delta;

  if (player.y >= GROUND - player.height) {
    player.y = GROUND - player.height;
    player.velocityY = 0;
    player.onGround = true;
  }

  score += delta * 10;
  speed = Math.min(340 + score * 0.3, 520);
  distance += speed * delta;

  scoreDisplay.textContent = Math.floor(score);

  spawnTimer -= delta;

  if (spawnTimer <= 0) {
    createObstacle();

    // Keep a safe gap as the speed increases.
    const minimumGap = 620;
    spawnTimer = minimumGap / speed + Math.random() * 0.5;
  }

  obstacles.forEach((obstacle) => {
    obstacle.x -= speed * delta;
  });

  obstacles = obstacles.filter(
    (obstacle) => obstacle.x + obstacle.width > 0
  );

  if (obstacles.some(hasCollision)) {
    finishGame();
  }
}

function gameLoop(timestamp) {
  if (state !== "running") return;

  if (lastTime === null) {
    lastTime = timestamp;
  }

  const delta = Math.min((timestamp - lastTime) / 1000, 0.04);
  lastTime = timestamp;

  update(delta);

  if (state === "running") {
    draw();
    animationId = requestAnimationFrame(gameLoop);
  }
}


// ------------------------------------
// Controls
// ------------------------------------

startButton.addEventListener("click", startGame);

jumpButton.addEventListener("click", jump);

pauseButton.addEventListener("click", () => {
  if (state === "running") {
    pauseGame();
  } else if (state === "paused") {
    resumeGame();
  }
});

canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();

  if (state === "idle" || state === "gameover") {
    startGame();
  } else if (state === "running") {
    jump();
  }
});

document.addEventListener("keydown", (event) => {
  // Keep normal keyboard behavior when a button has focus.
  if (event.target instanceof HTMLButtonElement) return;

  if (
    state === "running" &&
    (event.code === "Space" || event.code === "ArrowUp")
  ) {
    event.preventDefault();

    if (!event.repeat) {
      jump();
    }
  }
});

// Pause automatically when the player leaves the tab.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "running") {
    pauseGame();
  }
});

window.addEventListener("resize", resizeGame);

// Set the correct view when the page first opens.
resizeGame();
draw();