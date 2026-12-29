const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const hudLevel = document.getElementById("hud-level");
const hudTime = document.getElementById("hud-time");
const hudTurn = document.getElementById("hud-turn");
const hudScore = document.getElementById("hud-score");
const hudTrades = document.getElementById("hud-trades");
const hudInfluence = document.getElementById("hud-influence");
const hudGold = document.getElementById("hud-gold");
const hudFood = document.getElementById("hud-food");
const hudInfo = document.getElementById("hud-info");
const hudPlayer = document.getElementById("hud-player");
const hudRival = document.getElementById("hud-rival");
const statusMsg = document.getElementById("status-msg");
const restartBtn = document.getElementById("restart-btn");
const nextLevelBtn = document.getElementById("next-level-btn");
const skipBtn = document.getElementById("skip-btn");
const endOverlay = document.getElementById("end-overlay");
const endTitle = document.getElementById("end-title");
const endSummary = document.getElementById("end-summary");
const overlayRestartBtn = document.getElementById("overlay-restart-btn");

function showEndOverlay(outcome, title, message) {
  gameOver = true;
  endOverlay.classList.remove("hidden", "win", "lose");
  if (outcome === "win") endOverlay.classList.add("win");
  else if (outcome === "lose") endOverlay.classList.add("lose");
  endTitle.textContent = title;
  endSummary.textContent = `${message} Final Score: ${score} | Trades: ${completedTrades} | Level: ${currentLevel}`;
  statusMsg.textContent = title;
}

function hideEndOverlay() {
  endOverlay.classList.add("hidden");
  endOverlay.classList.remove("win", "lose");
}
const tutMoveEl = document.getElementById("tut-move");
const tutCollectEl = document.getElementById("tut-collect");
const tutTradeEl = document.getElementById("tut-trade");
const misAureliaEl = document.getElementById("mis-aurelia");
const misVerdantEl = document.getElementById("mis-verdant");
const misCrimsonEl = document.getElementById("mis-crimson");
const misIntelEl = document.getElementById("mis-intel");

let tutorial = { moved: false, collected: false, traded: false };
let mission = { aurelia: false, verdant: false, crimson: false, intel: false };

function updateMissionUI() {
  misAureliaEl.classList.toggle("done", mission.aurelia);
  misAureliaEl.textContent = `${mission.aurelia ? "✓ " : ""}Aurelia (Gold)`;

  misVerdantEl.classList.toggle("done", mission.verdant);
  misVerdantEl.textContent = `${mission.verdant ? "✓ " : ""}Verdant (Food)`;

  misCrimsonEl.classList.toggle("done", mission.crimson);
  misCrimsonEl.textContent = `${mission.crimson ? "✓ " : ""}Crimson (Info)`;

  misIntelEl.classList.toggle("done", mission.intel);
  misIntelEl.textContent = `${mission.intel ? "✓ " : ""}Share Intel`;
}

function completeMissionStep(step) {
  if (mission[step]) return;
  mission[step] = true;
  updateMissionUI();
  if (mission.aurelia && mission.verdant && mission.crimson && mission.intel) {
    score += 250;
    if (currentLevel === 1) {
      level2Unlocked = true;
      nextLevelBtn.style.display = "inline-block";
      statusMsg.textContent = `Level 1 Complete! +250 bonus pts (Score: ${score}). Click "Start Level 2 →" to advance!`;
    } else {
      statusMsg.textContent = `Level 2 Mission Complete! +250 bonus pts (Score: ${score}).`;
    }
  }
}

function updateTutorialUI() {
  tutMoveEl.classList.toggle("done", tutorial.moved);
  tutMoveEl.textContent = `${tutorial.moved ? "✓ " : ""}1. Move (WASD / Arrows)`;

  tutCollectEl.classList.toggle("done", tutorial.collected);
  tutCollectEl.textContent = `${tutorial.collected ? "✓ " : ""}2. Collect Resource`;

  tutTradeEl.classList.toggle("done", tutorial.traded);
  tutTradeEl.textContent = `${tutorial.traded ? "✓ " : ""}3. Trade with Faction`;
}

function completeTutorialStep(step) {
  if (tutorial[step]) return;
  tutorial[step] = true;
  updateTutorialUI();
  if (tutorial.moved && tutorial.collected && tutorial.traded) {
    statusMsg.textContent = "Tutorial Complete! You mastered movement, resources, and trading.";
  }
}

let maxTurns = 12;
let timeLeft = 90;
let tradeCost = 20;
let intelCost = 15;
let currentLevel = 1;
let level2Unlocked = false;
const NODE_RADIUS = 28;

const OWNER = {
  NEUTRAL: "neutral",
  PLAYER: "player",
  RIVAL: "rival",
};

const COLORS = {
  neutral: { fill: "#475569", stroke: "#94a3b8", text: "#f1f5f9" },
  player: { fill: "#0284c7", stroke: "#38bdf8", text: "#f8fafc" },
  rival: { fill: "#b91c1c", stroke: "#f87171", text: "#fef2f2" },
};

let nodes = [];
let edges = [];
let turn = 1;
let score = 0;
let completedTrades = 0;
let influence = 3;
let rivalFreezeTurns = 0;
let gameOver = false;
let hoveredId = null;
let activeFactionId = null;

// Three competing factions with unique colors, positions, names, and resource requirements
const FACTIONS = [
  {
    id: "aurelia",
    name: "Aurelia Pact",
    color: "#38bdf8",
    fill: "rgba(14, 165, 233, 0.28)",
    x: 155,
    y: 92,
    resource: "Gold",
    required: 40,
  },
  {
    id: "verdant",
    name: "Verdant League",
    color: "#34d399",
    fill: "rgba(16, 185, 129, 0.28)",
    x: 395,
    y: 355,
    resource: "Food",
    required: 30,
  },
  {
    id: "crimson",
    name: "Crimson Syndicate",
    color: "#f87171",
    fill: "rgba(239, 68, 68, 0.28)",
    x: 635,
    y: 92,
    resource: "Info",
    required: 40,
  },
];

const RESOURCE_TYPES = [
  { key: "gold", label: "Gold", symbol: "G", color: "#fbbf24", amount: 10 },
  { key: "food", label: "Food", symbol: "F", color: "#4ade80", amount: 10 },
  { key: "info", label: "Info", symbol: "I", color: "#38bdf8", amount: 10 },
];

let resources = { gold: 0, food: 0, info: 0 };
let collectibles = [];
let remainingSpawns = 0;
let dangerZones = [];
let movingObstacles = [];
let hazardCooldown = 0;

// Player diplomat character
const diplomat = {
  x: 100,
  y: 200,
  targetX: 100,
  targetY: 200,
  speed: 190,
  radius: 13,
  facing: 1,
};

const keys = {};
let lastTime = performance.now();

function createMap() {
  nodes = [
    { id: 0, name: "Westford", x: 100, y: 200, owner: OWNER.PLAYER },
    { id: 1, name: "Highpass", x: 245, y: 95, owner: OWNER.NEUTRAL },
    { id: 2, name: "Meadow", x: 255, y: 210, owner: OWNER.NEUTRAL },
    { id: 3, name: "Saltbay", x: 245, y: 315, owner: OWNER.NEUTRAL },
    { id: 4, name: "Ironpeak", x: 390, y: 120, owner: OWNER.NEUTRAL },
    { id: 5, name: "Crossroad", x: 395, y: 265, owner: OWNER.NEUTRAL },
    { id: 6, name: "Oakvale", x: 530, y: 95, owner: OWNER.NEUTRAL },
    { id: 7, name: "Redmarsh", x: 530, y: 205, owner: OWNER.NEUTRAL },
    { id: 8, name: "Duskport", x: 530, y: 315, owner: OWNER.NEUTRAL },
    { id: 9, name: "Eastgate", x: 660, y: 200, owner: OWNER.RIVAL },
  ];

  edges = [
    [0, 1], [0, 2], [0, 3],
    [1, 2], [1, 4],
    [2, 3], [2, 4], [2, 5],
    [3, 5],
    [4, 5], [4, 6], [4, 7],
    [5, 7], [5, 8],
    [6, 7], [6, 9],
    [7, 8], [7, 9],
    [8, 9],
  ];
}

function getNeighbors(nodeId) {
  const result = [];
  for (const [a, b] of edges) {
    if (a === nodeId) result.push(b);
    else if (b === nodeId) result.push(a);
  }
  return result;
}

function isConnectedToOwner(nodeId, owner) {
  return getNeighbors(nodeId).some((nId) => nodes[nId].owner === owner);
}

function countByOwner(owner) {
  return nodes.filter((n) => n.owner === owner).length;
}

function updateHUD() {
  hudLevel.textContent = currentLevel;
  hudTime.textContent = `${Math.ceil(timeLeft)}s`;
  hudTurn.textContent = `${Math.min(turn, maxTurns)} / ${maxTurns}`;
  hudScore.textContent = score;
  hudTrades.textContent = completedTrades;
  hudInfluence.textContent = influence;
  hudGold.textContent = resources.gold;
  hudFood.textContent = resources.food;
  hudInfo.textContent = resources.info;
  hudPlayer.textContent = countByOwner(OWNER.PLAYER);
  hudRival.textContent = countByOwner(OWNER.RIVAL);
}

function spawnCollectible(type) {
  const padX = 55;
  const padY = 55;
  return {
    type,
    x: padX + Math.random() * (canvas.width - padX * 2),
    y: padY + Math.random() * (canvas.height - padY * 2),
    radius: 11,
  };
}

function initCollectibles() {
  collectibles = [];
  remainingSpawns = currentLevel === 1 ? Infinity : 3;
  for (const type of RESOURCE_TYPES) {
    collectibles.push(spawnCollectible(type));
    collectibles.push(spawnCollectible(type));
  }
}

function drawCollectibles() {
  for (const item of collectibles) {
    const { x, y, radius, type } = item;
    ctx.save();
    ctx.translate(x, y);

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = type.color;
    ctx.stroke();

    ctx.fillStyle = type.color;
    ctx.font = "700 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(type.symbol, 0, 0.5);

    ctx.restore();
  }
}

function checkResourceCollection() {
  for (let i = 0; i < collectibles.length; i++) {
    const item = collectibles[i];
    const dist = Math.hypot(diplomat.x - item.x, diplomat.y - item.y);
    if (dist <= diplomat.radius + item.radius) {
      resources[item.type.key] += item.type.amount;
      completeTutorialStep("collected");
      if (currentLevel === 1 || remainingSpawns > 0) {
        if (currentLevel >= 2) remainingSpawns -= 1;
        statusMsg.textContent = `Collected +${item.type.amount} ${item.type.label}!${
          currentLevel >= 2 ? ` (${remainingSpawns} respawns left)` : ""
        }`;
        collectibles[i] = spawnCollectible(item.type);
      } else {
        statusMsg.textContent = `Collected +${item.type.amount} ${item.type.label}! (Resources exhausted!)`;
        collectibles.splice(i, 1);
        i -= 1;
      }
      updateHUD();
    }
  }
}

function drawPolygon(points, fill, stroke, lineWidth = 2) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawCompassRose(cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.fillStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 1.2;

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, -r - 4);
    ctx.lineTo(4, 0);
    ctx.lineTo(0, -3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -r - 4);
    ctx.lineTo(-4, 0);
    ctx.lineTo(0, -3);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  ctx.font = "600 9px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("N", 0, -r - 11);
  ctx.restore();
}

function drawWorldMapBackground() {
  // Deep ocean radial gradient
  const ocean = ctx.createRadialGradient(
    canvas.width / 2,
    canvas.height / 2,
    80,
    canvas.width / 2,
    canvas.height / 2,
    canvas.width * 0.7
  );
  ocean.addColorStop(0, "#10233d");
  ocean.addColorStop(1, "#07111f");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Latitude / Longitude graticule
  ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 6]);
  for (let x = 60; x < canvas.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 50; y < canvas.height; y += 75) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Western Continent — Azure Republic (Player)
  drawPolygon(
    [
      [28, 105], [75, 58], [160, 46], [235, 62], [295, 118],
      [285, 175], [312, 232], [290, 325], [225, 368], [128, 360],
      [58, 310], [26, 235], [40, 165],
    ],
    "rgba(14, 116, 174, 0.24)",
    "rgba(56, 189, 248, 0.45)",
    2
  );

  // Central Heartland — Free States (Neutral)
  drawPolygon(
    [
      [325, 86], [395, 60], [458, 86], [478, 152], [468, 225],
      [482, 286], [442, 342], [358, 338], [326, 272], [340, 195],
      [318, 140],
    ],
    "rgba(100, 116, 139, 0.24)",
    "rgba(148, 163, 184, 0.4)",
    1.8
  );

  // Eastern Continent — Crimson Empire (Rival)
  drawPolygon(
    [
      [496, 62], [568, 44], [652, 58], [728, 112], [740, 200],
      [726, 290], [666, 354], [564, 364], [496, 326], [486, 245],
      [498, 165],
    ],
    "rgba(185, 28, 28, 0.24)",
    "rgba(248, 113, 113, 0.45)",
    2
  );

  // Small decorative islands
  drawPolygon(
    [[148, 38], [182, 28], [198, 42], [166, 48]],
    "rgba(56, 189, 248, 0.16)",
    "rgba(56, 189, 248, 0.3)",
    1
  );
  drawPolygon(
    [[575, 376], [618, 370], [634, 384], [590, 388]],
    "rgba(248, 113, 113, 0.16)",
    "rgba(248, 113, 113, 0.3)",
    1
  );

  // Faction watermarks
  ctx.font = "700 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(125, 211, 252, 0.42)";
  ctx.fillText("AZURE REPUBLIC", 112, 34);
  ctx.fillStyle = "rgba(203, 213, 225, 0.38)";
  ctx.fillText("FREE STATES", 398, 34);
  ctx.fillStyle = "rgba(252, 165, 165, 0.42)";
  ctx.fillText("CRIMSON EMPIRE", 648, 34);

  // Compass rose in lower-left ocean
  drawCompassRose(58, 358, 18);
}

function initHazards(level) {
  dangerZones = [
    { x: 325, y: 155, radius: 22, label: "Conflict" },
    { x: 465, y: 275, radius: 22, label: "Embargo" },
  ];
  if (level >= 2) {
    dangerZones.push({ x: 395, y: 200, radius: 20, label: "Blockade" });
  }

  const speedScale = level === 1 ? 1 : 1.35;
  movingObstacles = [
    { x: 200, y: 150, vx: 65 * speedScale, vy: 50 * speedScale, radius: 10 },
    { x: 520, y: 250, vx: -70 * speedScale, vy: 45 * speedScale, radius: 10 },
  ];
  if (level >= 2) {
    movingObstacles.push({ x: 390, y: 120, vx: 80 * speedScale, vy: -60 * speedScale, radius: 11 });
  }
  hazardCooldown = 0;
}

function updateHazards(dt) {
  if (hazardCooldown > 0) hazardCooldown = Math.max(0, hazardCooldown - dt);

  for (const obs of movingObstacles) {
    obs.x += obs.vx * dt;
    obs.y += obs.vy * dt;

    if (obs.x - obs.radius < 20 || obs.x + obs.radius > canvas.width - 20) obs.vx *= -1;
    if (obs.y - obs.radius < 20 || obs.y + obs.radius > canvas.height - 20) obs.vy *= -1;
  }
}

function drawHazards() {
  // Static dangerous zones
  for (const z of dangerZones) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(239, 68, 68, 0.22)";
    ctx.fill();
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(248, 113, 113, 0.85)";
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#fca5a5";
    ctx.font = "700 8px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(z.label.toUpperCase(), z.x, z.y);
    ctx.restore();
  }

  // Moving patrol obstacles
  for (const obs of movingObstacles) {
    ctx.save();
    ctx.translate(obs.x, obs.y);
    ctx.beginPath();
    ctx.moveTo(0, -obs.radius);
    ctx.lineTo(obs.radius, obs.radius);
    ctx.lineTo(-obs.radius, obs.radius);
    ctx.closePath();
    ctx.fillStyle = "#f97316";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#fed7aa";
    ctx.stroke();
    ctx.restore();
  }
}

function checkHazardCollision() {
  if (gameOver || hazardCooldown > 0) return;

  let hitLabel = null;
  for (const z of dangerZones) {
    if (Math.hypot(diplomat.x - z.x, diplomat.y - z.y) <= diplomat.radius + z.radius - 4) {
      hitLabel = `${z.label} Zone`;
      break;
    }
  }
  if (!hitLabel) {
    for (const obs of movingObstacles) {
      if (Math.hypot(diplomat.x - obs.x, diplomat.y - obs.y) <= diplomat.radius + obs.radius) {
        hitLabel = "Patrol Unit";
        break;
      }
    }
  }

  if (hitLabel) {
    hazardCooldown = 1.5;
    score = Math.max(0, score - 25);
    const available = RESOURCE_TYPES.filter((t) => resources[t.key] >= 10);
    if (available.length > 0) {
      const lost = available[Math.floor(Math.random() * available.length)];
      resources[lost.key] -= 10;
      statusMsg.textContent = `Hit ${hitLabel}! Lost 10 ${lost.label} and 25 pts.`;
    } else {
      statusMsg.textContent = `Hit ${hitLabel}! Lost 25 pts. Avoid red zones & orange patrols!`;
    }
    updateHUD();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawWorldMapBackground();
  drawHazards();
  drawFactions();
  drawCollectibles();

  // Draw trade/diplomacy routes
  for (const [a, b] of edges) {
    const na = nodes[a];
    const nb = nodes[b];
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(na.x, na.y);
    ctx.lineTo(nb.x, nb.y);
    ctx.stroke();
  }

  // Draw region nodes
  for (const node of nodes) {
    const style = COLORS[node.owner];
    const isHovered = node.id === hoveredId && !gameOver;
    const canTarget =
      !gameOver &&
      node.owner !== OWNER.PLAYER &&
      isConnectedToOwner(node.id, OWNER.PLAYER);

    ctx.beginPath();
    ctx.arc(node.x, node.y, NODE_RADIUS + (isHovered ? 3 : 0), 0, Math.PI * 2);
    ctx.fillStyle = style.fill;
    ctx.fill();
    ctx.lineWidth = canTarget && isHovered ? 4 : canTarget ? 3 : 2;
    ctx.strokeStyle = canTarget && isHovered ? "#fde047" : style.stroke;
    ctx.stroke();

    // Cost badge for valid targets
    if (canTarget) {
      const cost = node.owner === OWNER.NEUTRAL ? 1 : 2;
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(node.x + 20, node.y - 20, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(cost), node.x + 20, node.y - 20);
    }

    // Region name
    ctx.fillStyle = style.text;
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(node.name, node.x, node.y + NODE_RADIUS + 14);
  }

  drawDiplomat();
  drawCanvasTimer();
}

function drawCanvasTimer() {
  const secs = Math.ceil(timeLeft);
  const isLow = secs <= 15;
  const label = `TIME: ${secs}s`;

  ctx.save();
  ctx.font = "700 13px system-ui, sans-serif";
  const w = ctx.measureText(label).width + 20;
  const h = 24;
  const x = canvas.width - w - 12;
  const y = 10;

  ctx.fillStyle = isLow ? "rgba(127, 29, 29, 0.9)" : "rgba(15, 23, 42, 0.9)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isLow ? "#f87171" : "#facc15";
  ctx.stroke();

  ctx.fillStyle = isLow ? "#fca5a5" : "#fde047";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
  ctx.restore();
}

function drawFactions() {
  for (const faction of FACTIONS) {
    const isActive = faction.id === activeFactionId;
    ctx.save();
    ctx.translate(faction.x, faction.y);

    // Outer territory halo
    ctx.beginPath();
    ctx.arc(0, 0, isActive ? 31 : 26, 0, Math.PI * 2);
    ctx.fillStyle = faction.fill;
    ctx.fill();
    ctx.lineWidth = isActive ? 3 : 1.5;
    ctx.strokeStyle = isActive ? "#fde047" : faction.color;
    ctx.stroke();

    // Diamond emblem
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = faction.color;
    ctx.stroke();

    // Faction initial inside diamond
    ctx.fillStyle = faction.color;
    ctx.font = "700 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(faction.name[0], 0, 0.5);

    // Faction name label
    ctx.fillStyle = "#f1f5f9";
    ctx.font = "700 11px system-ui, sans-serif";
    ctx.fillText(faction.name, 0, -24);

    // Resource requirement pill
    const reqText = `${faction.resource}: ${faction.required}`;
    ctx.font = "600 10px system-ui, sans-serif";
    const textW = ctx.measureText(reqText).width;
    const pillW = textW + 12;
    const pillH = 16;

    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.beginPath();
    ctx.roundRect(-pillW / 2, 18, pillW, pillH, 6);
    ctx.fill();
    ctx.strokeStyle = faction.color;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = faction.color;
    ctx.fillText(reqText, 0, 26);

    ctx.restore();
  }
}

function drawDiplomat() {
  const { x, y, radius, facing } = diplomat;

  ctx.save();
  ctx.translate(x, y);

  // Soft gold aura ring
  ctx.beginPath();
  ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(250, 204, 21, 0.16)";
  ctx.fill();

  // Ground shadow
  ctx.beginPath();
  ctx.ellipse(0, radius + 2, 10, 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  ctx.fill();

  // Cloak / suit body
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#facc15";
  ctx.stroke();

  // Diplomatic sash
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6 * facing, -5);
  ctx.lineTo(6 * facing, 7);
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(0, -4, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#fde68a";
  ctx.fill();

  // Briefcase / treaty scroll dot
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(6 * facing - 3, 2, 6, 5);

  ctx.restore();
}

function updateDiplomat(dt) {
  let vx = 0;
  let vy = 0;

  if (keys["ArrowUp"] || keys["w"] || keys["W"]) vy -= 1;
  if (keys["ArrowDown"] || keys["s"] || keys["S"]) vy += 1;
  if (keys["ArrowLeft"] || keys["a"] || keys["A"]) vx -= 1;
  if (keys["ArrowRight"] || keys["d"] || keys["D"]) vx += 1;

  if (vx !== 0 || vy !== 0) {
    const len = Math.hypot(vx, vy);
    vx /= len;
    vy /= len;
    diplomat.x += vx * diplomat.speed * dt;
    diplomat.y += vy * diplomat.speed * dt;
    diplomat.targetX = diplomat.x;
    diplomat.targetY = diplomat.y;
    if (vx !== 0) diplomat.facing = vx > 0 ? 1 : -1;
    completeTutorialStep("moved");
  } else {
    const dx = diplomat.targetX - diplomat.x;
    const dy = diplomat.targetY - diplomat.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const step = Math.min(dist, diplomat.speed * dt);
      diplomat.x += (dx / dist) * step;
      diplomat.y += (dy / dist) * step;
      if (Math.abs(dx) > 0.5) diplomat.facing = dx > 0 ? 1 : -1;
    }
  }

  // Keep diplomat inside the arena
  const pad = diplomat.radius + 6;
  diplomat.x = Math.max(pad, Math.min(canvas.width - pad, diplomat.x));
  diplomat.y = Math.max(pad, Math.min(canvas.height - pad, diplomat.y));
}

function checkFactionCollision() {
  const territoryRadius = 26;
  let colliding = null;

  for (const faction of FACTIONS) {
    const dist = Math.hypot(diplomat.x - faction.x, diplomat.y - faction.y);
    if (dist <= diplomat.radius + territoryRadius) {
      colliding = faction;
      break;
    }
  }

  const nextId = colliding ? colliding.id : null;
  if (nextId !== activeFactionId) {
    activeFactionId = nextId;
    if (colliding && !gameOver) {
      const key =
        colliding.resource === "Gold"
          ? "gold"
          : colliding.resource === "Food"
          ? "food"
          : "info";
      const have = resources[key];
      if (have >= TRADE_COST) {
        statusMsg.textContent = `Reached ${colliding.name}! You have ${have} ${colliding.resource} — use the Trade bar to exchange for +${TRADE_GAIN} Influence.`;
      } else {
        statusMsg.textContent = `Reached ${colliding.name}. Needs ${TRADE_COST} ${colliding.resource} to trade (you have ${have}).`;
      }
    }
  }
}

function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!gameOver) {
    timeLeft = Math.max(0, timeLeft - dt);
    hudTime.textContent = `${Math.ceil(timeLeft)}s`;
    const timerBadge = hudTime.parentElement;
    if (timerBadge) timerBadge.classList.toggle("low", timeLeft <= 15);
    if (timeLeft <= 0) {
      showEndOverlay("lose", "Time's Up!", "You didn't complete all diplomatic trades before time ran out.");
    }
  }

  updateDiplomat(dt);
  updateHazards(dt);
  checkResourceCollection();
  checkHazardCollision();
  checkFactionCollision();
  draw();
  requestAnimationFrame(gameLoop);
}

function getNodeAt(x, y) {
  for (const node of nodes) {
    const dx = x - node.x;
    const dy = y - node.y;
    if (Math.hypot(dx, dy) <= NODE_RADIUS + 4) {
      return node;
    }
  }
  return null;
}

function getCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function rivalTurn() {
  if (rivalFreezeTurns > 0) {
    rivalFreezeTurns -= 1;
    return "Rival paused (intel truce active)!";
  }

  const neutralTargets = nodes.filter(
    (n) => n.owner === OWNER.NEUTRAL && isConnectedToOwner(n.id, OWNER.RIVAL)
  );
  const playerTargets = nodes.filter(
    (n) => n.owner === OWNER.PLAYER && isConnectedToOwner(n.id, OWNER.RIVAL)
  );

  if (neutralTargets.length > 0) {
    const pick = neutralTargets[Math.floor(Math.random() * neutralTargets.length)];
    pick.owner = OWNER.RIVAL;
    return `Rival claimed ${pick.name}.`;
  }
  if (playerTargets.length > 0 && Math.random() < 0.6) {
    const pick = playerTargets[Math.floor(Math.random() * playerTargets.length)];
    pick.owner = OWNER.RIVAL;
    return `Rival captured ${pick.name}!`;
  }
  return "Rival held their position.";
}

function shiftFactionDemands() {
  const order = ["Gold", "Food", "Info"];
  for (const f of FACTIONS) {
    const idx = order.indexOf(f.resource);
    f.resource = order[(idx + 1) % order.length];
  }
  updateActionButtonLabels();
  return "Faction demands have shifted!";
}

function advanceTurn(messagePrefix) {
  const rivalMsg = rivalTurn();
  turn += 1;
  influence += 1;

  let shiftMsg = "";
  if (currentLevel >= 2 && turn <= maxTurns && turn % 2 === 1) {
    shiftMsg = " " + shiftFactionDemands();
  }

  if (turn > maxTurns || countByOwner(OWNER.RIVAL) === 0 || countByOwner(OWNER.PLAYER) === 0) {
    const p = countByOwner(OWNER.PLAYER);
    const r = countByOwner(OWNER.RIVAL);
    if (p > r) showEndOverlay("win", "Victory!", `You control ${p} regions vs ${r}.`);
    else if (r > p) showEndOverlay("lose", "Defeat", `Rival controls ${r} regions vs ${p}.`);
    else showEndOverlay("draw", "Stalemate", `Both nations control ${p} regions.`);
  } else {
    statusMsg.textContent = `${messagePrefix} ${rivalMsg}${shiftMsg}`;
  }

  updateHUD();
  draw();
}

canvas.addEventListener("mousemove", (event) => {
  const { x, y } = getCanvasCoords(event);
  const node = getNodeAt(x, y);
  const nextHover = node ? node.id : null;
  if (nextHover !== hoveredId) {
    hoveredId = nextHover;
    draw();
  }
});

canvas.addEventListener("mouseleave", () => {
  hoveredId = null;
  draw();
});

canvas.addEventListener("click", (event) => {
  if (gameOver) return;
  const { x, y } = getCanvasCoords(event);
  const node = getNodeAt(x, y);
  if (!node) return;

  if (node.owner === OWNER.PLAYER) {
    statusMsg.textContent = `${node.name} is already under your control.`;
    return;
  }

  if (!isConnectedToOwner(node.id, OWNER.PLAYER)) {
    statusMsg.textContent = `${node.name} is not connected to your territory.`;
    return;
  }

  const cost = node.owner === OWNER.NEUTRAL ? 1 : 2;
  if (influence < cost) {
    statusMsg.textContent = `Need ${cost} Influence for ${node.name}. Click Skip / Gather to gain more.`;
    return;
  }

  influence -= cost;
  node.owner = OWNER.PLAYER;
  diplomat.targetX = node.x;
  diplomat.targetY = node.y;
  advanceTurn(`You claimed ${node.name}.`);
});

window.addEventListener("keydown", (event) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
    event.preventDefault();
  }
  keys[event.key] = true;
});

window.addEventListener("keyup", (event) => {
  keys[event.key] = false;
});

skipBtn.addEventListener("click", () => {
  if (gameOver) return;
  influence += 1; // +1 extra on top of the +1 in advanceTurn
  advanceTurn("You gathered extra Influence.");
});

function updateActionButtonLabels() {
  document.querySelectorAll(".trade-btn[data-faction]").forEach((btn) => {
    const f = FACTIONS.find((x) => x.id === btn.dataset.faction);
    if (f) {
      const shortName = f.name.split(" ")[0];
      btn.textContent = `${shortName}: ${tradeCost} ${f.resource} → +${TRADE_GAIN} Inf`;
    }
  });
  if (intelBtn) {
    intelBtn.textContent = `Share Intel: ${intelCost} Info → Freeze Rival 1 Turn`;
  }
}

function startLevel(level) {
  currentLevel = level;
  maxTurns = level === 1 ? 12 : 10;
  timeLeft = level === 1 ? 90 : 75;
  tradeCost = level === 1 ? 20 : 30;
  intelCost = level === 1 ? 15 : 25;
  turn = 1;
  influence = level === 1 ? 3 : 2;
  rivalFreezeTurns = 0;
  gameOver = false;
  hideEndOverlay();
  hoveredId = null;
  activeFactionId = null;
  tutorial = { moved: false, collected: false, traded: false };
  mission = { aurelia: false, verdant: false, crimson: false, intel: false };
  updateTutorialUI();
  updateMissionUI();
  if (level === 1) {
    FACTIONS[0].resource = "Gold";
    FACTIONS[1].resource = "Food";
    FACTIONS[2].resource = "Info";
  }
  updateActionButtonLabels();
  diplomat.x = 100;
  diplomat.y = 200;
  diplomat.targetX = 100;
  diplomat.targetY = 200;
  diplomat.facing = 1;
  resources = { gold: 0, food: 0, info: 0 };
  createMap();
  if (level === 2) {
    // Rival starts stronger with an extra eastern stronghold
    nodes[7].owner = OWNER.RIVAL;
    nextLevelBtn.style.display = "none";
    statusMsg.textContent = "Level 2: High-Stakes Summit! Higher costs, 10 turns, and a stronger rival.";
  } else {
    statusMsg.textContent = "Select a neutral or rival region connected to yours.";
  }
  initCollectibles();
  initHazards(level);
  updateHUD();
  draw();
}

function restartGame() {
  if (currentLevel === 1) {
    score = 0;
    completedTrades = 0;
    level2Unlocked = false;
    nextLevelBtn.style.display = "none";
  }
  startLevel(currentLevel);
}

nextLevelBtn.addEventListener("click", () => {
  if (level2Unlocked) {
    startLevel(2);
  }
});

restartBtn.addEventListener("click", restartGame);
overlayRestartBtn.addEventListener("click", () => {
  score = 0;
  completedTrades = 0;
  level2Unlocked = false;
  nextLevelBtn.style.display = "none";
  startLevel(1);
});

const TRADE_COST = 20;
const TRADE_GAIN = 2;

document.querySelectorAll(".trade-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (gameOver) return;
    const factionId = btn.dataset.faction;
    const faction = FACTIONS.find((f) => f.id === factionId);
    if (!faction) return;

    const key = faction.resource === "Gold" ? "gold" : faction.resource === "Food" ? "food" : "info";
    if (resources[key] < tradeCost) {
      statusMsg.textContent = `Need ${tradeCost} ${faction.resource} to trade with ${faction.name} (you have ${resources[key]}).`;
      return;
    }

    resources[key] -= tradeCost;
    let gainedInf = TRADE_GAIN;
    let tradeNote = "";
    if (currentLevel >= 2) {
      // Difficult trade-off: requires 10 secondary resource, or yields reduced influence
      const others = RESOURCE_TYPES.filter((t) => t.key !== key);
      const secondary = others.find((t) => resources[t.key] >= 10);
      if (secondary) {
        resources[secondary.key] -= 10;
        tradeNote = ` (plus 10 ${secondary.label} tariff)`;
      } else {
        gainedInf = 1;
        tradeNote = " (partial tariff: only +1 Inf)";
      }
    }
    influence += gainedInf;
    score += 100;
    completedTrades += 1;
    diplomat.targetX = faction.x;
    diplomat.targetY = faction.y;
    statusMsg.textContent = `Traded ${tradeCost} ${faction.resource}${tradeNote} with ${faction.name} for +${gainedInf} Influence and +100 pts!`;
    completeTutorialStep("traded");
    completeMissionStep(faction.id);
    updateHUD();
  });
});

const intelBtn = document.getElementById("intel-btn");
const INTEL_COST = 15;

intelBtn.addEventListener("click", () => {
  if (gameOver) return;
  if (resources.info < intelCost) {
    statusMsg.textContent = `Need ${intelCost} Info to share intel (you have ${resources.info}).`;
    return;
  }

  resources.info -= intelCost;
  rivalFreezeTurns += 1;
  score += 150;
  statusMsg.textContent = `Intel exchanged! +150 pts. Rival frozen for ${rivalFreezeTurns} turn${rivalFreezeTurns > 1 ? "s" : ""}.`;
  completeMissionStep("intel");
  updateHUD();
});

restartGame();
requestAnimationFrame(gameLoop);
