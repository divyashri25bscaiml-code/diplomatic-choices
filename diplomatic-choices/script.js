const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const hudLevel = document.getElementById("hud-level");
const hudTime = document.getElementById("hud-time");
const timerBadge = document.getElementById("timer-badge");
const hudScore = document.getElementById("hud-score");
const hudDone = document.getElementById("hud-done");
const hudGold = document.getElementById("hud-gold");
const hudFood = document.getElementById("hud-food");
const hudInfo = document.getElementById("hud-info");
const statusMsg = document.getElementById("status-msg");
const restartBtn = document.getElementById("restart-btn");
const nextLevelBtn = document.getElementById("next-level-btn");
const overlayRestartBtn = document.getElementById("overlay-restart-btn");
const endOverlay = document.getElementById("end-overlay");
const endTitle = document.getElementById("end-title");
const endSummary = document.getElementById("end-summary");

const RESOURCE_TYPES = [
  { key: "gold", label: "Gold", symbol: "G", color: "#fbbf24" },
  { key: "food", label: "Food", symbol: "F", color: "#4ade80" },
  { key: "info", label: "Info", symbol: "I", color: "#38bdf8" },
];

let level = 1;
let score = 0;
let timeLeft = 60;
let gameOver = false;
let hitCooldown = 0;
let resources = { gold: 0, food: 0, info: 0 };
let collectibles = [];
let patrols = [];
let factions = [];
const keys = {};

const diplomat = {
  x: 380,
  y: 200,
  targetX: 380,
  targetY: 200,
  speed: 220,
  radius: 14,
  facing: 1,
};

function setupLevel(lvl) {
  level = lvl;
  timeLeft = lvl === 1 ? 60 : 45;
  gameOver = false;
  hitCooldown = 0;
  resources = { gold: 0, food: 0, info: 0 };
  diplomat.x = 380;
  diplomat.y = 200;
  diplomat.targetX = 380;
  diplomat.targetY = 200;

  const need = lvl === 1 ? 10 : 20;
  factions = [
    { name: "Aurelia Pact", key: "gold", label: "Gold", color: "#fbbf24", fill: "rgba(251,191,36,0.22)", x: 135, y: 120, need, done: false },
    { name: "Verdant League", key: "food", label: "Food", color: "#4ade80", fill: "rgba(74,222,128,0.22)", x: 380, y: 335, need, done: false },
    { name: "Crimson Syndicate", key: "info", label: "Info", color: "#38bdf8", fill: "rgba(56,189,248,0.22)", x: 625, y: 120, need, done: false },
  ];

  collectibles = [];
  for (const type of RESOURCE_TYPES) {
    collectibles.push(spawnToken(type));
    collectibles.push(spawnToken(type));
  }

  const speed = lvl === 1 ? 70 : 105;
  patrols = [{ x: 220, y: 240, vx: speed, vy: speed * 0.7, r: 11 }];
  if (lvl >= 2) {
    patrols.push({ x: 540, y: 240, vx: -speed, vy: speed * 0.8, r: 11 });
  }

  endOverlay.classList.add("hidden");
  endOverlay.classList.remove("win", "lose");
  nextLevelBtn.classList.add("hidden");
  statusMsg.textContent =
    lvl === 1
      ? "Collect G, F, and I tokens — then walk into each faction!"
      : "Level 2: Deliver 20 of each resource before time runs out!";
  updateHUD();
}

function spawnToken(type) {
  return {
    type,
    x: 60 + Math.random() * (canvas.width - 120),
    y: 65 + Math.random() * (canvas.height - 130),
    r: 12,
  };
}

function updateHUD() {
  const doneCount = factions.filter((f) => f.done).length;
  hudLevel.textContent = level;
  hudTime.textContent = `${Math.ceil(timeLeft)}s`;
  timerBadge.classList.toggle("low", timeLeft <= 15);
  hudScore.textContent = score;
  hudDone.textContent = `${doneCount} / 3`;
  hudGold.textContent = resources.gold;
  hudFood.textContent = resources.food;
  hudInfo.textContent = resources.info;
}

function showEnd(isWin, title, message, showNext = false) {
  gameOver = true;
  endOverlay.classList.remove("hidden", "win", "lose");
  endOverlay.classList.add(isWin ? "win" : "lose");
  endTitle.textContent = title;
  endSummary.textContent = `${message}  Score: ${score}`;
  nextLevelBtn.classList.toggle("hidden", !showNext);
  statusMsg.textContent = title;
}

function drawPolygon(points, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawBackground() {
  const bg = ctx.createRadialGradient(380, 200, 60, 380, 200, 500);
  bg.addColorStop(0, "#10233d");
  bg.addColorStop(1, "#07111f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle world-map continents
  drawPolygon([[35, 95], [140, 48], [260, 82], [285, 220], [180, 275], [55, 225]], "rgba(251,191,36,0.1)", "rgba(251,191,36,0.28)");
  drawPolygon([[290, 270], [470, 270], [500, 360], [380, 382], [260, 355]], "rgba(74,222,128,0.1)", "rgba(74,222,128,0.28)");
  drawPolygon([[500, 85], [640, 48], [728, 120], [705, 235], [565, 268], [492, 185]], "rgba(56,189,248,0.1)", "rgba(56,189,248,0.28)");
}

function drawFactions() {
  for (const f of factions) {
    ctx.save();
    ctx.translate(f.x, f.y);

    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fillStyle = f.done ? "rgba(74, 222, 128, 0.25)" : f.fill;
    ctx.fill();
    ctx.lineWidth = f.done ? 3 : 2;
    ctx.strokeStyle = f.done ? "#4ade80" : f.color;
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(f.name, 0, -44);

    ctx.fillStyle = f.done ? "#4ade80" : f.color;
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.fillText(f.done ? "✓ DONE" : `${f.need} ${f.label}`, 0, 0);

    ctx.restore();
  }
}

function drawCollectibles() {
  for (const c of collectibles) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.beginPath();
    ctx.arc(0, 0, c.r, 0, Math.PI * 2);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = c.type.color;
    ctx.stroke();
    ctx.fillStyle = c.type.color;
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(c.type.symbol, 0, 0.5);
    ctx.restore();
  }
}

function drawPatrols() {
  for (const p of patrols) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.beginPath();
    ctx.moveTo(0, -p.r);
    ctx.lineTo(p.r, p.r);
    ctx.lineTo(-p.r, p.r);
    ctx.closePath();
    ctx.fillStyle = "#f97316";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#fed7aa";
    ctx.stroke();
    ctx.restore();
  }
}

function drawDiplomat() {
  ctx.save();
  ctx.translate(diplomat.x, diplomat.y);

  ctx.beginPath();
  ctx.arc(0, 0, diplomat.radius + 6, 0, Math.PI * 2);
  ctx.fillStyle = hitCooldown > 0 ? "rgba(248,113,113,0.3)" : "rgba(250,204,21,0.18)";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, diplomat.radius, 0, Math.PI * 2);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = hitCooldown > 0 ? "#f87171" : "#facc15";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -3, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#fde68a";
  ctx.fill();

  ctx.restore();
}

function drawTimerBox() {
  const secs = Math.ceil(timeLeft);
  const low = secs <= 15;
  const text = `TIME: ${secs}s`;
  ctx.save();
  ctx.font = "700 13px system-ui, sans-serif";
  const w = ctx.measureText(text).width + 22;
  const x = canvas.width - w - 12;
  const y = 12;
  ctx.fillStyle = low ? "rgba(127,29,29,0.92)" : "rgba(15,23,42,0.92)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, 26, 6);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = low ? "#f87171" : "#facc15";
  ctx.stroke();
  ctx.fillStyle = low ? "#fca5a5" : "#fde047";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + w / 2, y + 13.5);
  ctx.restore();
}

function update(dt) {
  if (gameOver) return;

  timeLeft = Math.max(0, timeLeft - dt);
  if (hitCooldown > 0) hitCooldown = Math.max(0, hitCooldown - dt);

  if (timeLeft <= 0) {
    showEnd(false, "Time's Up!", "Try again to deliver all 3 resources in time.");
    updateHUD();
    return;
  }

  // Movement (WASD / Arrows or click target)
  let vx = 0;
  let vy = 0;
  if (keys["ArrowUp"] || keys["w"] || keys["W"]) vy -= 1;
  if (keys["ArrowDown"] || keys["s"] || keys["S"]) vy += 1;
  if (keys["ArrowLeft"] || keys["a"] || keys["A"]) vx -= 1;
  if (keys["ArrowRight"] || keys["d"] || keys["D"]) vx += 1;

  if (vx !== 0 || vy !== 0) {
    const len = Math.hypot(vx, vy);
    diplomat.x += (vx / len) * diplomat.speed * dt;
    diplomat.y += (vy / len) * diplomat.speed * dt;
    diplomat.targetX = diplomat.x;
    diplomat.targetY = diplomat.y;
  } else {
    const dx = diplomat.targetX - diplomat.x;
    const dy = diplomat.targetY - diplomat.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const step = Math.min(dist, diplomat.speed * dt);
      diplomat.x += (dx / dist) * step;
      diplomat.y += (dy / dist) * step;
    }
  }

  const pad = diplomat.radius + 6;
  diplomat.x = Math.max(pad, Math.min(canvas.width - pad, diplomat.x));
  diplomat.y = Math.max(pad, Math.min(canvas.height - pad, diplomat.y));

  // Collect tokens
  for (let i = 0; i < collectibles.length; i++) {
    const c = collectibles[i];
    if (Math.hypot(diplomat.x - c.x, diplomat.y - c.y) <= diplomat.radius + c.r) {
      resources[c.type.key] += 10;
      score += 20;
      statusMsg.textContent = `+10 ${c.type.label}!`;
      collectibles[i] = spawnToken(c.type);
    }
  }

  // Deliver to faction hubs automatically on touch
  for (const f of factions) {
    if (f.done) continue;
    if (Math.hypot(diplomat.x - f.x, diplomat.y - f.y) <= diplomat.radius + 32) {
      if (resources[f.key] >= f.need) {
        resources[f.key] -= f.need;
        f.done = true;
        score += 100;
        statusMsg.textContent = `Delivered ${f.need} ${f.label} to ${f.name}! +100 pts`;
        if (factions.every((x) => x.done)) {
          score += 150;
          if (level === 1) {
            showEnd(true, "Level 1 Complete!", "All 3 factions supplied! +150 bonus.", true);
          } else {
            showEnd(true, "You Win!", "You completed both diplomatic levels!", false);
          }
        }
      } else {
        statusMsg.textContent = `${f.name} needs ${f.need} ${f.label} (you have ${resources[f.key]}).`;
      }
    }
  }

  // Move patrols & check collision
  for (const p of patrols) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x - p.r < 18 || p.x + p.r > canvas.width - 18) p.vx *= -1;
    if (p.y - p.r < 18 || p.y + p.r > canvas.height - 18) p.vy *= -1;

    if (hitCooldown <= 0 && Math.hypot(diplomat.x - p.x, diplomat.y - p.y) <= diplomat.radius + p.r) {
      hitCooldown = 1.2;
      score = Math.max(0, score - 25);
      statusMsg.textContent = "Hit a patrol! -25 pts.";
    }
  }

  updateHUD();
}

function draw() {
  drawBackground();
  drawFactions();
  drawCollectibles();
  drawPatrols();
  drawDiplomat();
  drawTimerBox();
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
  keys[e.key] = true;
});
window.addEventListener("keyup", (e) => {
  keys[e.key] = false;
});

canvas.addEventListener("click", (e) => {
  if (gameOver) return;
  const rect = canvas.getBoundingClientRect();
  diplomat.targetX = (e.clientX - rect.left) * (canvas.width / rect.width);
  diplomat.targetY = (e.clientY - rect.top) * (canvas.height / rect.height);
});

restartBtn.addEventListener("click", () => {
  score = 0;
  setupLevel(1);
});
overlayRestartBtn.addEventListener("click", () => {
  score = 0;
  setupLevel(1);
});
nextLevelBtn.addEventListener("click", () => setupLevel(2));

setupLevel(1);
requestAnimationFrame(loop);
