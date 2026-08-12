// ============================================================
// Mario-Style Adventure - game.js
// The code is organised into: assets, levels, state, physics,
// drawing, controls and UI.
// ============================================================

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const WORLD_WIDTH = 3200;
const GROUND_Y = 500;

// ---------- Assets and audio ----------
const images = {};
['background.png', 'mario.gif', 'mushroom.png', 'pipe.png', 'collectible.png'].forEach((file) => {
  images[file] = new Image();
  images[file].src = `assets/${file}`;
});

// Use separate PNG frames so Canvas always shows the walking animation.
const marioFrames = [0, 1, 2].map((frameNumber) => {
  const image = new Image();
  image.src = `assets/mario-frame-${frameNumber}.png`;
  return image;
});

const music = new Audio('assets/background-music.mp3');
const jumpSound = new Audio('assets/jump.mp3');
music.loop = true;
music.volume = 0.18;

// ---------- Level data ----------
// Every level is made from platforms, coins and enemies.
function createLevel(name, gaps, raisedPlatforms, coinPositions, enemyPositions) {
  const platforms = [];
  let x = 0;
  gaps.forEach((width) => {
    platforms.push([x, GROUND_Y, width, 80]);
    x += width + 90;
  });
  platforms.push([x, GROUND_Y, WORLD_WIDTH - x, 80]);
  raisedPlatforms.forEach((platform) => platforms.push(platform));
  return { name, platforms, coins: coinPositions, enemies: enemyPositions };
}

const levelData = [
  createLevel('WORLD 1-1', [520, 380, 430, 500], [[360,410,120,22],[745,385,150,22],[1160,405,145,22],[1370,330,190,22],[1960,310,150,22],[2630,325,165,22]], [[220,430],[410,360],[690,450],[805,335],[1150,455],[1460,275],[1815,345],[2010,255],[2425,340],[2700,275]], [[700,1],[1240,-1],[1820,1],[2450,-1],[2770,1]]),
  createLevel('WORLD 1-2', [300,280,260,250,330,260], [[200,390,150,22],[510,330,150,22],[850,400,120,22],[1190,300,170,22],[1540,375,150,22],[1730,275,150,22],[2410,350,180,22]], [[120,435],[270,340],[455,435],[585,280],[820,435],[920,350],[1240,250],[1590,325],[1800,225],[2050,345],[2480,300],[2960,435]], [[430,1],[800,1],[1200,-1],[1580,-1],[2030,1],[2530,-1]]),
  createLevel('WORLD 1-3', [700,250,220,260,220,220], [[300,390,180,22],[580,300,150,22],[900,390,140,22],[1120,260,160,22],[1370,360,150,22],[1570,280,170,22],[2070,300,150,22],[2750,310,170,22]], [[160,430],[370,350],[620,260],[870,350],[1160,220],[1425,320],[1650,240],[1950,340],[2130,260],[2320,350],[2820,250],[3000,435]], [[520,1],[850,-1],[1230,1],[1570,-1],[1940,1],[2290,1],[2700,-1]]),
  createLevel('WORLD 1-4', [240,260,200,250,190,240,220,190], [[120,360,130,22],[400,300,150,22],[720,380,140,22],[1010,325,160,22],[1370,350,120,22],[1660,290,150,22],[2010,360,130,22],[2370,310,150,22]], [[90,435],[180,300],[430,250],[760,330],[1040,275],[1430,300],[1710,240],[2050,310],[2420,260],[2800,310]], [[370,1],[720,-1],[1020,1],[1360,-1],[1680,1],[2040,-1],[2410,1],[2800,-1]]),
  createLevel('WORLD 1-5', [450,180,180,180,180,180,180,190], [[260,390,130,22],[620,300,130,22],[900,380,130,22],[1190,275,140,22],[1480,360,130,22],[1770,250,140,22],[2060,340,140,22],[2350,270,130,22]], [[160,435],[320,340],[650,250],[930,330],[1210,225],[1510,310],[1800,200],[2090,290],[2380,220],[2730,320]], [[600,1],[890,-1],[1180,1],[1470,-1],[1760,1],[2050,-1],[2340,1],[2680,-1],[2920,1]]),
  createLevel('WORLD 1-6', [300,240,220,220,220,220,220,220], [[170,370,130,22],[470,280,140,22],[790,350,140,22],[1110,250,150,22],[1430,330,140,22],[1750,230,150,22],[2070,320,140,22],[2390,240,150,22],[2710,330,160,22]], [[120,435],[230,310],[510,230],[830,290],[1130,205],[1460,270],[1780,185],[2100,260],[2420,195],[2750,275],[2970,195]], [[450,1],[790,-1],[1110,1],[1430,-1],[1750,1],[2070,-1],[2390,1],[2730,-1],[2920,1]])
];

// Hazards are intentionally different in every level.
const levelObstacles = [
  [{ x: 555, y: 480, width: 42, height: 20, type: 'spikes' }, { x: 1015, y: 480, width: 42, height: 20, type: 'spikes' }],
  [{ x: 330, y: 450, width: 42, height: 50, type: 'barrier' }, { x: 1030, y: 450, width: 42, height: 50, type: 'barrier' }, { x: 1815, y: 480, width: 84, height: 20, type: 'spikes' }],
  [{ x: 735, y: 480, width: 42, height: 20, type: 'spikes' }, { x: 1065, y: 450, width: 84, height: 50, type: 'barrier' }, { x: 1790, y: 480, width: 42, height: 20, type: 'spikes' }],
  [{ x: 270, y: 450, width: 42, height: 50, type: 'barrier' }, { x: 630, y: 480, width: 84, height: 20, type: 'spikes' }, { x: 1225, y: 480, width: 42, height: 20, type: 'spikes' }, { x: 1870, y: 450, width: 42, height: 50, type: 'barrier' }],
  [{ x: 470, y: 480, width: 84, height: 20, type: 'spikes' }, { x: 760, y: 450, width: 42, height: 50, type: 'barrier' }, { x: 1040, y: 480, width: 42, height: 20, type: 'spikes' }, { x: 1615, y: 480, width: 84, height: 20, type: 'spikes' }],
  [{ x: 310, y: 450, width: 42, height: 50, type: 'barrier' }, { x: 650, y: 480, width: 126, height: 20, type: 'spikes' }, { x: 970, y: 450, width: 42, height: 50, type: 'barrier' }, { x: 1290, y: 480, width: 84, height: 20, type: 'spikes' }, { x: 1930, y: 450, width: 42, height: 50, type: 'barrier' }]
];
levelData.forEach((level, index) => { level.obstacles = levelObstacles[index]; });

// ---------- Game state ----------
const input = { left: false, right: false };
const player = {
  x: 110, y: 430, width: 42, height: 58,
  velocityX: 0, velocityY: 0,
  grounded: false, direction: 1, dead: false,
  animationTime: 0
};
const camera = { x: 0 };
let platforms = [], coins = [], enemies = [], obstacles = [], particles = [];
let levelIndex = 0, score = 0, lives = 3, timeLeft = 180;
let gameMode = 'menu', lastTime = 0, screenShake = 0;
let view = { width: innerWidth, height: innerHeight, scale: 1, top: 0 };

// ---------- Setup and level control ----------
function resizeCanvas() {
  view.width = innerWidth;
  view.height = innerHeight;
  canvas.width = Math.floor(view.width * devicePixelRatio);
  canvas.height = Math.floor(view.height * devicePixelRatio);
  canvas.style.width = `${view.width}px`;
  canvas.style.height = `${view.height}px`;
  view.scale = Math.min(view.width / 960, view.height / 600);
  view.top = (view.height - 600 * view.scale) / 2;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}

function loadLevel() {
  const level = levelData[levelIndex];
  platforms = level.platforms.map(([x, y, width, height]) => ({ x, y, width, height }));
  coins = level.coins.map(([x, y]) => ({ x, y, radius: 13, collected: false, animation: 0 }));
  enemies = level.enemies.map(([x, direction]) => ({ x, y: GROUND_Y, width: 42, height: 32, velocityX: 60 * direction, home: x, alive: true }));
  obstacles = level.obstacles.map((obstacle) => ({ ...obstacle }));
  Object.assign(player, { x: 110, y: 430, velocityX: 0, velocityY: 0, grounded: false, dead: false, animationTime: 0 });
  camera.x = 0;
  timeLeft = 180;
  particles = [];
  document.querySelector('#level').textContent = `LEVEL ${levelIndex + 1} / ${levelData.length} · ${level.name}`;
}

function startGame() { levelIndex = 0; score = 0; lives = 3; loadLevel(); gameMode = 'play'; hide('menu'); hide('end'); music.play().catch(() => {}); }
function nextLevel() { levelIndex += 1; loadLevel(); gameMode = 'play'; hide('end'); music.play().catch(() => {}); }
function hide(id) { document.querySelector(`#${id}`).classList.add('hidden'); }
function show(id) { document.querySelector(`#${id}`).classList.remove('hidden'); }

// ---------- Physics and gameplay ----------
function overlaps(a, b) { return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y; }

function jump() {
  if (gameMode === 'play' && player.grounded && !player.dead) {
    player.velocityY = -650;
    player.grounded = false;
    jumpSound.currentTime = 0;
    jumpSound.play().catch(() => {});
  }
}

function hurtPlayer() {
  if (player.dead) return;
  player.dead = true;
  lives -= 1;
  screenShake = 12;
  createParticles(player.x + 20, player.y + 25, '#ff6b6b', 16);
  setTimeout(() => {
    if (lives > 0) { player.dead = false; player.x = 110; player.y = 400; player.velocityY = -420; }
    else finishLevel(false);
  }, 850);
}

function updateGame(deltaTime) {
  if (gameMode !== 'play' || player.dead) return;
  timeLeft -= deltaTime;
  if (timeLeft <= 0) { timeLeft = 0; hurtPlayer(); return; }

  const acceleration = input.left ? -1700 : input.right ? 1700 : 0;
  player.velocityX += acceleration * deltaTime;
  if (!acceleration) player.velocityX *= Math.pow(0.001, deltaTime);
  player.velocityX = Math.max(-280, Math.min(280, player.velocityX));
  // mario.gif has three built-in walking frames. The GIF animates while
  // it is drawn, and this timer adds a small step bob at running speed.
  if (player.grounded && Math.abs(player.velocityX) > 25) {
    player.animationTime += deltaTime * (7 + Math.abs(player.velocityX) / 55);
  } else if (!player.grounded) {
    player.animationTime = 0;
  }
  if (player.velocityX) player.direction = player.velocityX > 0 ? 1 : -1;

  const previousBottom = player.y + player.height;
  player.velocityY += 1700 * deltaTime;
  player.x += player.velocityX * deltaTime;
  player.y += player.velocityY * deltaTime;
  player.x = Math.max(0, Math.min(WORLD_WIDTH - player.width, player.x));
  player.grounded = false;

  for (const platform of platforms) {
    const landing = player.x + player.width > platform.x && player.x < platform.x + platform.width && previousBottom <= platform.y && player.y + player.height >= platform.y && player.velocityY >= 0;
    if (landing) { player.y = platform.y - player.height; player.velocityY = 0; player.grounded = true; }
  }
  if (player.y > 650) hurtPlayer();

  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    enemy.x += enemy.velocityX * deltaTime;
    if (enemy.x < enemy.home - 110 || enemy.x > enemy.home + 110) enemy.velocityX *= -1;
    const enemyBox = { x: enemy.x, y: enemy.y - enemy.height, width: enemy.width, height: enemy.height };
    const playerBox = { x: player.x + 6, y: player.y + 4, width: player.width - 12, height: player.height - 6 };
    if (overlaps(playerBox, enemyBox)) {
      if (player.velocityY > 0 && player.y + player.height - 8 < enemy.y - 8) { enemy.alive = false; player.velocityY = -470; score += 150; createParticles(enemy.x + 20, enemy.y - 15, '#ffd166', 14); }
      else hurtPlayer();
    }
  }

  // Static hazards are different for each level and hurt the player on contact.
  for (const obstacle of obstacles) {
    if (overlaps(player, obstacle)) hurtPlayer();
  }

  for (const coin of coins) {
    coin.animation += deltaTime * 5;
    const coinBox = { x: coin.x - coin.radius, y: coin.y - coin.radius, width: coin.radius * 2, height: coin.radius * 2 };
    if (!coin.collected && overlaps(player, coinBox)) { coin.collected = true; score += 100; createParticles(coin.x, coin.y, '#ffe07b', 10); }
  }

  if (player.x > WORLD_WIDTH - 170) { score += Math.ceil(timeLeft) * 5; finishLevel(true); }
  camera.x += (Math.max(0, Math.min(WORLD_WIDTH - view.width / view.scale, player.x - 260)) - camera.x) * Math.min(1, deltaTime * 5);
  screenShake = Math.max(0, screenShake - deltaTime * 25);
  updateParticles(deltaTime);
}

function finishLevel(won) {
  gameMode = won ? 'complete' : 'over';
  music.pause();
  document.querySelector('#endTitle').textContent = won ? 'LEVEL COMPLETE!' : 'GAME OVER';
  document.querySelector('#endText').textContent = won ? (levelIndex < levelData.length - 1 ? 'Great run! The next level is ready.' : 'You conquered all six levels!') : 'The world got the better of you this time.';
  document.querySelector('#endScore').textContent = `SCORE ${String(score).padStart(5, '0')}`;
  document.querySelector('#endCoins').textContent = `ITEMS ${coins.filter((coin) => coin.collected).length}/${coins.length}`;
  document.querySelector('#endTime').textContent = `TIME ${Math.ceil(timeLeft)}`;
  document.querySelector('#again').textContent = won && levelIndex < levelData.length - 1 ? 'NEXT LEVEL' : 'PLAY AGAIN';
  show('end');
}

// ---------- Drawing ----------
function createParticles(x, y, color, count) { for (let i = 0; i < count; i += 1) particles.push({ x, y, color, velocityX: (Math.random() - .5) * 240, velocityY: -Math.random() * 260, life: .7 }); }
function updateParticles(deltaTime) { particles.forEach((p) => { p.x += p.velocityX * deltaTime; p.y += p.velocityY * deltaTime; p.velocityY += 600 * deltaTime; p.life -= deltaTime; }); particles = particles.filter((p) => p.life > 0); }

function drawGame() {
  const scale = view.scale;
  const offsetX = (view.width - 960 * scale) / 2 - camera.x * scale;
  ctx.save(); ctx.clearRect(0, 0, view.width, view.height); ctx.translate(offsetX, view.top); ctx.scale(scale, scale);
  ctx.fillStyle = '#83d7ee'; ctx.fillRect(camera.x * .18, 0, WORLD_WIDTH, 600);
  if (images['background.png'].complete) { ctx.globalAlpha = .28; ctx.drawImage(images['background.png'], camera.x * .35, 0, WORLD_WIDTH, 500); ctx.globalAlpha = 1; }
  ctx.fillStyle = '#6cbf73'; for (let x = Math.floor(camera.x * .28 / 240) * 240 - 500; x < WORLD_WIDTH + 500; x += 240) { ctx.beginPath(); ctx.arc(x, 500, 170, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = '#9be37b'; ctx.fillRect(0, 500, WORLD_WIDTH, 100);
  platforms.forEach(drawPlatform);
  obstacles.forEach(drawObstacle);
  if (images['pipe.png'].complete) [520, 1515, 2100, 2580].forEach((x) => ctx.drawImage(images['pipe.png'], x, 422, 74, 78));
  coins.filter((coin) => !coin.collected).forEach(drawCoin);
  enemies.filter((enemy) => enemy.alive).forEach(drawEnemy);
  drawFinishFlag();
  if (!player.dead) drawPlayer();
  particles.forEach((p) => { ctx.globalAlpha = Math.max(0, p.life * 2); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 6, 6); });
  ctx.restore(); updateHud();
}

function drawPlatform(platform) { ctx.fillStyle = platform.y === GROUND_Y ? '#4e9b54' : '#b46b42'; ctx.fillRect(platform.x, platform.y, platform.width, platform.height); ctx.fillStyle = platform.y === GROUND_Y ? '#8ee36c' : '#df9250'; ctx.fillRect(platform.x, platform.y, platform.width, 6); }
function drawObstacle(obstacle) {
  if (obstacle.type === 'spikes') {
    ctx.fillStyle = '#e9edf5';
    const spikeWidth = 21;
    for (let x = obstacle.x; x < obstacle.x + obstacle.width; x += spikeWidth) {
      ctx.beginPath(); ctx.moveTo(x, obstacle.y + obstacle.height); ctx.lineTo(x + spikeWidth / 2, obstacle.y); ctx.lineTo(x + spikeWidth, obstacle.y + obstacle.height); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#aeb9ca'; ctx.fillRect(obstacle.x, obstacle.y + obstacle.height - 4, obstacle.width, 4);
  } else {
    ctx.fillStyle = '#7d4e35'; ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    ctx.fillStyle = '#d8894e'; ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, 6);
    ctx.fillStyle = '#4f3028'; ctx.fillRect(obstacle.x + 7, obstacle.y + 18, obstacle.width - 14, 7);
  }
}
function drawCoin(coin) {
  const size = 42 * (.92 + .08 * Math.abs(Math.sin(coin.animation)));
  if (images['collectible.png'].complete) {
    ctx.drawImage(images['collectible.png'], coin.x - size / 2, coin.y - size / 2, size, size);
  }
}
function drawEnemy(enemy) { if (images['mushroom.png'].complete) ctx.drawImage(images['mushroom.png'], enemy.x, enemy.y - enemy.height, enemy.width, enemy.height); }
function drawPlayer() {
  const isRunning = player.grounded && Math.abs(player.velocityX) > 25;
  const runningBob = isRunning ? Math.abs(Math.sin(player.animationTime)) * 2 : 0;
  const drawY = player.y - runningBob;
  const frameIndex = isRunning ? Math.floor(player.animationTime * 2) % marioFrames.length : 0;
  const marioImage = marioFrames[frameIndex];

  ctx.save();
  if (player.direction < 0) {
    ctx.translate(player.x + player.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(marioImage, 0, drawY, player.width, player.height);
  } else {
    ctx.drawImage(marioImage, player.x, drawY, player.width, player.height);
  }
  ctx.restore();
}
function drawFinishFlag() { ctx.fillStyle = '#fff'; ctx.fillRect(WORLD_WIDTH - 160, 310, 8, 190); ctx.fillStyle = '#e5484d'; ctx.beginPath(); ctx.moveTo(WORLD_WIDTH - 152, 315); ctx.lineTo(WORLD_WIDTH - 50, 345); ctx.lineTo(WORLD_WIDTH - 152, 375); ctx.fill(); }
function updateHud() { document.querySelector('#score').textContent = `SCORE ${String(score).padStart(5, '0')}`; document.querySelector('#coins').textContent = `ITEMS ${coins.filter((coin) => coin.collected).length}`; document.querySelector('#lives').textContent = `♥ ${lives}`; document.querySelector('#timer').textContent = `TIME ${Math.ceil(timeLeft)}`; document.querySelector('#pauseButton').textContent = gameMode === 'pause' ? 'RESUME' : 'PAUSE'; }

// ---------- Main loop and controls ----------
function gameLoop(time) { const deltaTime = Math.min(.033, (time - lastTime) / 1000 || 0); lastTime = time; updateGame(deltaTime); drawGame(); requestAnimationFrame(gameLoop); }
window.addEventListener('resize', resizeCanvas);
window.addEventListener('keydown', (event) => {
  if (['ArrowLeft','ArrowRight','ArrowUp',' ','a','d','A','D'].includes(event.key)) event.preventDefault();
  if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') input.left = true;
  if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') input.right = true;
  if (event.key === ' ' || event.key === 'ArrowUp') jump();
  if (event.key.toLowerCase() === 'p' || event.key === 'Escape') { if (gameMode === 'play') { gameMode = 'pause'; show('pause'); } else if (gameMode === 'pause') { gameMode = 'play'; hide('pause'); } }
});
window.addEventListener('keyup', (event) => { if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') input.left = false; if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') input.right = false; });
document.querySelectorAll('[data-key]').forEach((button) => {
  const key = button.dataset.key;
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.setPointerCapture?.(event.pointerId);
    if (key === 'jump') jump();
    else input[key] = true;
  });
  ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach((eventName) => {
    button.addEventListener(eventName, () => { if (key !== 'jump') input[key] = false; });
  });
});

document.querySelector('#play').onclick = startGame;
document.querySelector('#how').onclick = () => { hide('menu'); show('howtoScreen'); };
document.querySelector('#back').onclick = () => { hide('howtoScreen'); show('menu'); };
document.querySelector('#resume').onclick = () => { gameMode = 'play'; hide('pause'); };
document.querySelector('#pauseButton').onclick = () => {
  if (gameMode === 'play') { gameMode = 'pause'; show('pause'); }
  else if (gameMode === 'pause') { gameMode = 'play'; hide('pause'); }
};
document.querySelector('#restart').onclick = startGame;
document.querySelector('#again').onclick = () => gameMode === 'complete' && levelIndex < levelData.length - 1 ? nextLevel() : startGame();
document.querySelector('#endMenu').onclick = () => { hide('end'); show('menu'); gameMode = 'menu'; music.pause(); };
document.querySelector('#menuButton').onclick = () => { hide('pause'); show('menu'); gameMode = 'menu'; music.pause(); };

resizeCanvas();
loadLevel();
requestAnimationFrame(gameLoop);
