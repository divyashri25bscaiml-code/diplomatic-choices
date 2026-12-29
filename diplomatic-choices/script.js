const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const hudTurn = document.getElementById("hud-turn");
const hudInfluence = document.getElementById("hud-influence");
const hudPlayer = document.getElementById("hud-player");
const hudRival = document.getElementById("hud-rival");
const statusMsg = document.getElementById("status-msg");
const restartBtn = document.getElementById("restart-btn");
const skipBtn = document.getElementById("skip-btn");

const MAX_TURNS = 12;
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
let influence = 3;
let gameOver = false;
let hoveredId = null;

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
  hudTurn.textContent = `${Math.min(turn, MAX_TURNS)} / ${MAX_TURNS}`;
  hudInfluence.textContent = influence;
  hudPlayer.textContent = countByOwner(OWNER.PLAYER);
  hudRival.textContent = countByOwner(OWNER.RIVAL);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle background grid
  ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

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

function advanceTurn(messagePrefix) {
  const rivalMsg = rivalTurn();
  turn += 1;
  influence += 1;

  if (turn > MAX_TURNS || countByOwner(OWNER.RIVAL) === 0 || countByOwner(OWNER.PLAYER) === 0) {
    gameOver = true;
    const p = countByOwner(OWNER.PLAYER);
    const r = countByOwner(OWNER.RIVAL);
    if (p > r) statusMsg.textContent = `Victory! You control ${p} regions vs ${r}.`;
    else if (r > p) statusMsg.textContent = `Defeat! Rival controls ${r} regions vs ${p}.`;
    else statusMsg.textContent = `Stalemate! Both nations control ${p} regions.`;
  } else {
    statusMsg.textContent = `${messagePrefix} ${rivalMsg}`;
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
  advanceTurn(`You claimed ${node.name}.`);
});

skipBtn.addEventListener("click", () => {
  if (gameOver) return;
  influence += 1; // +1 extra on top of the +1 in advanceTurn
  advanceTurn("You gathered extra Influence.");
});

function restartGame() {
  turn = 1;
  influence = 3;
  gameOver = false;
  hoveredId = null;
  createMap();
  statusMsg.textContent = "Select a neutral or rival region connected to yours.";
  updateHUD();
  draw();
}

restartBtn.addEventListener("click", restartGame);

restartGame();
