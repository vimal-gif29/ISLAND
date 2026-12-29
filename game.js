const COLS = 20;
const ROWS = 15;
const TILE_SIZE = 32;

const SURVEY_TYPES = {
  full: {
    name: "Full Island Survey",
    stamina: 100,
    vision: 2,
    landmarks: [
      { name: "Ancient Ruins", icon: "🏛️" },
      { name: "Volcanic Vent", icon: "🌋" },
      { name: "Rare Orchid Grove", icon: "🌺" },
      { name: "Shipwreck", icon: "⛵" },
      { name: "Lookout Cliff", icon: "🦅" },
      { name: "Crystal Cavern", icon: "💎" },
      { name: "Coral Lagoon", icon: "🐚" },
      { name: "Waterfall Basin", icon: "💧" },
    ],
  },
  geology: {
    name: "Geological Survey",
    stamina: 120,
    vision: 2,
    landmarks: [
      { name: "Volcanic Vent", icon: "🌋" },
      { name: "Crystal Cavern", icon: "💎" },
      { name: "Lookout Cliff", icon: "🦅" },
      { name: "Waterfall Basin", icon: "💧" },
    ],
  },
  coastal: {
    name: "Coastal & Ruins Survey",
    stamina: 90,
    vision: 3,
    landmarks: [
      { name: "Ancient Ruins", icon: "🏛️" },
      { name: "Shipwreck", icon: "⛵" },
      { name: "Coral Lagoon", icon: "🐚" },
      { name: "Rare Orchid Grove", icon: "🌺" },
    ],
  },
};

const TERRAIN = {
  WATER: { id: "water", name: "Deep Water", color: "#0369a1", passable: false, cost: 0 },
  SAND: { id: "sand", name: "Sandy Shore", color: "#eab308", passable: true, cost: 2 },
  GRASS: { id: "grass", name: "Meadow", color: "#22c55e", passable: true, cost: 2 },
  FOREST: { id: "forest", name: "Dense Forest", color: "#15803d", passable: true, cost: 4 },
  MOUNTAIN: { id: "mountain", name: "Rocky Peak", color: "#64748b", passable: true, cost: 6 },
};

const HAZARDS = [
  { name: "Thorny Thicket", icon: "🌿", penalty: 5 },
  { name: "Slippery Scree", icon: "🪨", penalty: 6 },
];

const LANDMARKS = [
  { name: "Ancient Ruins", icon: "🏛️" },
  { name: "Volcanic Vent", icon: "🌋" },
  { name: "Rare Orchid Grove", icon: "🌺" },
  { name: "Shipwreck", icon: "⛵" },
  { name: "Lookout Cliff", icon: "🦅" },
  { name: "Crystal Cavern", icon: "💎" },
  { name: "Coral Lagoon", icon: "🐚" },
  { name: "Waterfall Basin", icon: "💧" },
];

const BONUS_LANDMARKS = [
  { name: "Hidden Atoll", icon: "🏝️" },
  { name: "Ancient Monolith", icon: "🗿" },
];

const canvas = document.getElementById("map");
const ctx = canvas.getContext("2d");
const surveyPctEl = document.getElementById("survey-pct");
const landmarksCountEl = document.getElementById("landmarks-count");
const staminaEl = document.getElementById("stamina-val");
const timerEl = document.getElementById("timer-val");
const tileInfoEl = document.getElementById("tile-info");
const surveyLogEl = document.getElementById("survey-log");
const bannerEl = document.getElementById("status-banner");
const resetBtn = document.getElementById("reset-btn");
const safeRouteBtn = document.getElementById("safe-route-btn");
const routeChoiceWrap = document.getElementById("route-choice-wrap");
const chooseSafeBtn = document.getElementById("choose-safe-btn");
const chooseDirectBtn = document.getElementById("choose-direct-btn");
const finalResultEl = document.getElementById("final-result");
const finalSummaryEl = document.getElementById("final-summary");
const finalResetBtn = document.getElementById("final-reset-btn");
const tutorialToastEl = document.getElementById("tutorial-toast");
const tutorialStepEl = document.getElementById("tutorial-step");
const tutorialMsgEl = document.getElementById("tutorial-msg");
const tutorialDismissBtn = document.getElementById("tutorial-dismiss");
const dpadButtons = document.querySelectorAll(".dpad-btn");
const landmarkChecklistEl = document.getElementById("landmark-checklist");
const surveySelectEl = document.getElementById("survey-select");

let currentSurvey = SURVEY_TYPES.full;
let tutorialStep = 1;

let grid = [];
let revealed = [];
let player = { x: 10, y: 7, stamina: 100 };
let camp = { x: 10, y: 7 };
let totalLandTiles = 0;
let discoveredLandmarks = 0;
let totalLandmarks = 0;
let surveyedRoute = [];
let customConnections = [];
let selectedNode = null;
let safeRoute = [];
let directRoute = [];
let bonusAreaUnlocked = false;
let moveCount = 0;
let timeLeft = 120;
let timerInterval = null;
let gameOver = false;
let routeSelected = false;

function generateIsland() {
  grid = [];
  revealed = [];
  totalLandTiles = 0;
  discoveredLandmarks = 0;
  totalLandmarks = 0;
  surveyedRoute = [];
  customConnections = [];
  selectedNode = null;
  safeRoute = [];
  directRoute = [];
  bonusAreaUnlocked = false;
  moveCount = 0;
  timeLeft = 120;
  gameOver = false;
  routeSelected = false;
  routeChoiceWrap.classList.add("hidden");
  if (timerInterval) clearInterval(timerInterval);
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    if (gameOver) return;
    timeLeft--;
    updateTimerDisplay();
    if (timeLeft <= 0) {
      gameOver = true;
      clearInterval(timerInterval);
      bannerEl.textContent = "Time's Up! Survey Incomplete.";
      bannerEl.classList.remove("hidden");
      addLog("Time's up! Start a New Expedition to try again.");
    }
  }, 1000);
  surveyLogEl.innerHTML = "";
  bannerEl.classList.add("hidden");
  finalResultEl.classList.add("hidden");

  const cx = COLS / 2;
  const cy = ROWS / 2;

  for (let y = 0; y < ROWS; y++) {
    const row = [];
    const revRow = [];
    for (let x = 0; x < COLS; x++) {
      const dx = (x - cx) / (COLS * 0.45);
      const dy = (y - cy) / (ROWS * 0.45);
      const dist = Math.sqrt(dx * dx + dy * dy) + (Math.random() * 0.25 - 0.12);

      let terrain = TERRAIN.WATER;
      if (dist < 0.35) terrain = TERRAIN.MOUNTAIN;
      else if (dist < 0.58) terrain = TERRAIN.FOREST;
      else if (dist < 0.78) terrain = TERRAIN.GRASS;
      else if (dist < 0.92) terrain = TERRAIN.SAND;

      if (terrain.passable) totalLandTiles++;
      row.push({ terrain, landmark: null, surveyedLandmark: false, hazard: null });
      revRow.push(false);
    }
    grid.push(row);
    revealed.push(revRow);
  }

  // Place base camp near center
  camp = { x: Math.floor(cx), y: Math.floor(cy) };
  grid[camp.y][camp.x].terrain = TERRAIN.GRASS;
  player = { x: camp.x, y: camp.y, stamina: currentSurvey.stamina };
  surveyedRoute.push({ x: camp.x, y: camp.y });

  const activeLandmarks = currentSurvey.landmarks;

  // Place first landmark near Base Camp so it's immediately visible
  const nearbyOffsets = [
    [2, 0], [-2, 0], [0, 2], [0, -2],
    [1, 1], [-1, 1], [1, -1], [-1, -1],
  ];
  let firstPlaced = false;
  for (const [ox, oy] of nearbyOffsets) {
    const lx = camp.x + ox;
    const ly = camp.y + oy;
    if (lx >= 0 && lx < COLS && ly >= 0 && ly < ROWS && grid[ly][lx].terrain.passable) {
      grid[ly][lx].landmark = activeLandmarks[0];
      totalLandmarks++;
      firstPlaced = true;
      break;
    }
  }

  // Place remaining landmarks on random passable tiles away from camp
  const startIdx = firstPlaced ? 1 : 0;
  for (let i = startIdx; i < activeLandmarks.length; i++) {
    const lm = activeLandmarks[i];
    for (let tries = 0; tries < 50; tries++) {
      const lx = Math.floor(Math.random() * COLS);
      const ly = Math.floor(Math.random() * ROWS);
      const cell = grid[ly][lx];
      if (cell.terrain.passable && !cell.landmark && (lx !== camp.x || ly !== camp.y)) {
        cell.landmark = lm;
        totalLandmarks++;
        break;
      }
    }
  }

  // Place low-level environmental hazards on some passable tiles
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = grid[y][x];
      if (
        cell.terrain.passable &&
        !cell.landmark &&
        (x !== camp.x || y !== camp.y) &&
        Math.random() < 0.08
      ) {
        cell.hazard = HAZARDS[Math.floor(Math.random() * HAZARDS.length)];
      }
    }
  }

  revealAround(player.x, player.y);
  addLog(`${currentSurvey.name} started at Base Camp.`);
  updateUI();
  draw();
}

function revealAround(px, py) {
  const r = currentSurvey.vision;
  for (let y = Math.max(0, py - r); y <= Math.min(ROWS - 1, py + r); y++) {
    for (let x = Math.max(0, px - r); x <= Math.min(COLS - 1, px + r); x++) {
      revealed[y][x] = true;
    }
  }
}

function updateTimerDisplay() {
  const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secs = String(timeLeft % 60).padStart(2, "0");
  timerEl.textContent = `${mins}:${secs}`;
  timerEl.classList.toggle("warning", timeLeft <= 20);
}

function movePlayer(dx, dy) {
  if (gameOver) return;
  if (!routeSelected) {
    addLog("Click 'Compare Routes' and choose a route before departing!");
    return;
  }
  const nx = player.x + dx;
  const ny = player.y + dy;
  if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return;

  const target = grid[ny][nx];
  if (!target.terrain.passable) {
    addLog("Blocked by deep water.");
    return;
  }

  if (player.stamina < target.terrain.cost) {
    addLog("Too exhausted! Return to Base Camp or start a new expedition.");
    return;
  }

  player.x = nx;
  player.y = ny;
  player.stamina -= target.terrain.cost;
  moveCount++;

  if (moveCount % 10 === 0) {
    shiftIslandGeometry();
  }

  if (target.hazard) {
    player.stamina = Math.max(0, player.stamina - target.hazard.penalty);
    addLog(`Encountered ${target.hazard.icon} ${target.hazard.name} (-${target.hazard.penalty} stamina).`);
  }

  if (nx === camp.x && ny === camp.y) {
    player.stamina = currentSurvey.stamina;
    addLog(`Rested at Base Camp. Stamina restored to ${currentSurvey.stamina}.`);
  }

  if (target.landmark && !target.surveyedLandmark) {
    target.surveyedLandmark = true;
    discoveredLandmarks++;
    surveyedRoute.push({ x: nx, y: ny });
    safeRoute = [];
    directRoute = [];
    addLog(`Discovered ${target.landmark.icon} ${target.landmark.name} and connected it to the survey route!`);

    if (!bonusAreaUnlocked && discoveredLandmarks === totalLandmarks) {
      unlockNewArea();
    }
  }

  // Place low-level environmental hazards on some passable tiles
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = grid[y][x];
      if (
        cell.terrain.passable &&
        !cell.landmark &&
        (x !== camp.x || y !== camp.y) &&
        Math.random() < 0.08
      ) {
        cell.hazard = HAZARDS[Math.floor(Math.random() * HAZARDS.length)];
      }
    }
  }

  revealAround(player.x, player.y);
  updateUI();
  advanceTutorial();
  draw();
}

function advanceTutorial() {
  if (tutorialToastEl.classList.contains("hidden")) return;
  if (tutorialStep === 1) {
    tutorialStep = 2;
    tutorialStepEl.textContent = "Step 2/3:";
    tutorialMsgEl.innerHTML = "Great! Moving clears fog of war. Rough terrain costs more <strong>Stamina</strong>.";
  } else if (tutorialStep === 2) {
    tutorialStep = 3;
    tutorialStepEl.textContent = "Step 3/3:";
    tutorialMsgEl.innerHTML = "Find all <strong>Landmarks</strong> and return to <strong>Base Camp (⛺)</strong> to rest.";
  } else if (tutorialStep === 3) {
    tutorialToastEl.classList.add("hidden");
  }
}

function updateUI() {
  let revealedLand = 0;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (revealed[y][x] && grid[y][x].terrain.passable) revealedLand++;
    }
  }

  const pct = totalLandTiles > 0 ? Math.round((revealedLand / totalLandTiles) * 100) : 0;
  surveyPctEl.textContent = `${pct}%`;
  landmarksCountEl.textContent = `${discoveredLandmarks} / ${totalLandmarks}`;
  staminaEl.textContent = player.stamina;

  const current = grid[player.y][player.x];
  let info = `<strong>${current.terrain.name}</strong> (Move cost: ${current.terrain.cost})`;
  if (player.x === camp.x && player.y === camp.y) {
    info += `<br>⛺ Base Camp`;
  } else if (current.landmark) {
    info += `<br>${current.landmark.icon} ${current.landmark.name}`;
  } else if (current.hazard) {
    info += `<br>⚠️ ${current.hazard.name} (-${current.hazard.penalty} stamina)`;
  }
  tileInfoEl.innerHTML = info;

  if (discoveredLandmarks === totalLandmarks && totalLandmarks > 0 && bonusAreaUnlocked) {
    gameOver = true;
    if (timerInterval) clearInterval(timerInterval);
    finalSummaryEl.innerHTML =
      `<strong>${currentSurvey.name}</strong><br>` +
      `Landmarks Surveyed: <strong>${discoveredLandmarks} / ${totalLandmarks}</strong><br>` +
      `Map Coverage: <strong>${pct}%</strong><br>` +
      `Time Remaining: <strong>${timerEl.textContent}</strong><br>` +
      `Stamina Remaining: <strong>${player.stamina}</strong> | Moves: <strong>${moveCount}</strong>`;
    finalResultEl.classList.remove("hidden");
    addLog("Expedition completed successfully!");
  }

  renderChecklist();
}

function renderChecklist() {
  const foundNames = new Set();
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = grid[y][x];
      if (cell.landmark && cell.surveyedLandmark) {
        foundNames.add(cell.landmark.name);
      }
    }
  }

  const activeChecklist = bonusAreaUnlocked
    ? [...currentSurvey.landmarks, ...BONUS_LANDMARKS]
    : currentSurvey.landmarks;

  landmarkChecklistEl.innerHTML = activeChecklist.map((lm) => {
    const found = foundNames.has(lm.name);
    return `<li class="${found ? "found" : ""}">${found ? "✓" : "•"} ${lm.icon} ${lm.name}</li>`;
  }).join("");
}

function unlockNewArea() {
  bonusAreaUnlocked = true;
  const bridgeY = Math.floor(ROWS / 2);

  // Build a sandbar bridge to the eastern Outer Atoll
  for (let x = COLS - 5; x < COLS - 1; x++) {
    if (!grid[bridgeY][x].terrain.passable) {
      grid[bridgeY][x].terrain = TERRAIN.SAND;
      totalLandTiles++;
    }
    revealed[bridgeY][x] = true;
  }

  // Create a small 2x2 Outer Atoll at the eastern edge
  const atollTiles = [
    [COLS - 2, bridgeY - 1],
    [COLS - 1, bridgeY - 1],
    [COLS - 2, bridgeY],
    [COLS - 1, bridgeY],
  ];

  atollTiles.forEach(([x, y], idx) => {
    if (!grid[y][x].terrain.passable) {
      grid[y][x].terrain = idx % 2 === 0 ? TERRAIN.GRASS : TERRAIN.SAND;
      totalLandTiles++;
    }
    revealed[y][x] = true;
  });

  // Place the 2 bonus survey points
  grid[bridgeY - 1][COLS - 1].landmark = BONUS_LANDMARKS[0];
  grid[bridgeY][COLS - 1].landmark = BONUS_LANDMARKS[1];
  totalLandmarks += BONUS_LANDMARKS.length;

  addLog("New area unlocked: Outer Atoll! 2 additional survey points added.");
}

function shiftIslandGeometry() {
  let shifted = 0;
  for (let i = 0; i < 6; i++) {
    const rx = Math.floor(Math.random() * COLS);
    const ry = Math.floor(Math.random() * ROWS);
    const cell = grid[ry][rx];

    if (
      (rx === player.x && ry === player.y) ||
      (rx === camp.x && ry === camp.y) ||
      cell.landmark
    ) {
      continue;
    }

    if (cell.terrain === TERRAIN.WATER) {
      cell.terrain = TERRAIN.SAND;
      totalLandTiles++;
      shifted++;
    } else if (cell.terrain === TERRAIN.SAND) {
      cell.terrain = TERRAIN.WATER;
      cell.hazard = null;
      totalLandTiles = Math.max(1, totalLandTiles - 1);
      shifted++;
    } else if (cell.terrain === TERRAIN.GRASS) {
      cell.terrain = TERRAIN.FOREST;
      shifted++;
    } else if (cell.terrain === TERRAIN.FOREST) {
      cell.terrain = TERRAIN.GRASS;
      shifted++;
    }
  }

  if (shifted > 0) {
    const hadSafeRoute = safeRoute.length > 0;
    safeRoute = [];
    directRoute = [];
    addLog("Tidal shift! The island's geometry and coastlines have changed.");
    if (hadSafeRoute) {
      addLog("Adapting your safe route to the new terrain...");
      plotSafeRoute();
    }
  }
}

function addLog(message) {
  const li = document.createElement("li");
  li.textContent = message;
  surveyLogEl.prepend(li);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;

      if (!revealed[y][x]) {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = "#1e293b";
        ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        continue;
      }

      const cell = grid[y][x];
      ctx.fillStyle = cell.terrain.color;
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

      ctx.font = "18px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (x === camp.x && y === camp.y) {
        ctx.fillText("⛺", px + TILE_SIZE / 2, py + TILE_SIZE / 2);
      } else if (cell.landmark) {
        // Highlight unsurveyed vs surveyed landmarks
        ctx.save();
        ctx.beginPath();
        ctx.arc(px + TILE_SIZE / 2, py + TILE_SIZE / 2, TILE_SIZE * 0.42, 0, Math.PI * 2);
        if (cell.surveyedLandmark) {
          ctx.strokeStyle = "#34d399";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();

        ctx.fillText(cell.landmark.icon, px + TILE_SIZE / 2, py + TILE_SIZE / 2);

        if (cell.surveyedLandmark) {
          ctx.fillStyle = "#34d399";
          ctx.font = "bold 11px sans-serif";
          ctx.fillText("✓", px + TILE_SIZE - 6, py + 7);
        }
      } else if (cell.hazard) {
        ctx.fillStyle = "rgba(248, 113, 113, 0.22)";
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillText(cell.hazard.icon, px + TILE_SIZE / 2, py + TILE_SIZE / 2);
      }
    }
  }

  // Draw survey route connections
  if (surveyedRoute.length > 1) {
    ctx.save();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    surveyedRoute.forEach((pt, idx) => {
      const cx = pt.x * TILE_SIZE + TILE_SIZE / 2;
      const cy = pt.y * TILE_SIZE + TILE_SIZE / 2;
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Draw custom player connections
  if (customConnections.length > 0) {
    ctx.save();
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 2.5;
    customConnections.forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo(a.x * TILE_SIZE + TILE_SIZE / 2, a.y * TILE_SIZE + TILE_SIZE / 2);
      ctx.lineTo(b.x * TILE_SIZE + TILE_SIZE / 2, b.y * TILE_SIZE + TILE_SIZE / 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  // Draw direct/fast route (magenta dotted) for comparison
  if (directRoute.length > 1) {
    ctx.save();
    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    directRoute.forEach((pt, idx) => {
      const cx = pt.x * TILE_SIZE + TILE_SIZE / 2;
      const cy = pt.y * TILE_SIZE + TILE_SIZE / 2;
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Draw suggested safe route (yellow dashed)
  if (safeRoute.length > 1) {
    ctx.save();
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    safeRoute.forEach((pt, idx) => {
      const cx = pt.x * TILE_SIZE + TILE_SIZE / 2;
      const cy = pt.y * TILE_SIZE + TILE_SIZE / 2;
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Draw player
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(
    player.x * TILE_SIZE + TILE_SIZE / 2,
    player.y * TILE_SIZE + TILE_SIZE / 2,
    TILE_SIZE * 0.32,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2;
  ctx.stroke();
}

window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (key === "arrowup" || key === "w") {
    e.preventDefault();
    movePlayer(0, -1);
  } else if (key === "arrowdown" || key === "s") {
    e.preventDefault();
    movePlayer(0, 1);
  } else if (key === "arrowleft" || key === "a") {
    e.preventDefault();
    movePlayer(-1, 0);
  } else if (key === "arrowright" || key === "d") {
    e.preventDefault();
    movePlayer(1, 0);
  }
});

resetBtn.addEventListener("click", generateIsland);
finalResetBtn.addEventListener("click", generateIsland);
safeRouteBtn.addEventListener("click", plotSafeRoute);

function findPath(targetX, targetY, avoidHazards) {
  const dist = Array.from({ length: ROWS }, () => Array(COLS).fill(Infinity));
  const prev = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  const queue = [{ x: player.x, y: player.y, cost: 0 }];
  dist[player.y][player.x] = 0;

  const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > dist[cur.y][cur.x]) continue;
    if (cur.x === targetX && cur.y === targetY) break;

    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
      const cell = grid[ny][nx];
      if (!cell.terrain.passable) continue;

      const hazardPenalty = avoidHazards && cell.hazard ? cell.hazard.penalty * 10 : 0;
      const stepCost = (avoidHazards ? cell.terrain.cost : 1) + hazardPenalty;
      const nextCost = cur.cost + stepCost;

      if (nextCost < dist[ny][nx]) {
        dist[ny][nx] = nextCost;
        prev[ny][nx] = { x: cur.x, y: cur.y };
        queue.push({ x: nx, y: ny, cost: nextCost });
      }
    }
  }

  if (dist[targetY][targetX] === Infinity) return null;
  const path = [];
  let cur = { x: targetX, y: targetY };
  while (cur) {
    path.unshift(cur);
    cur = prev[cur.y][cur.x];
  }
  return path;
}

function summarizeRoute(path) {
  let stamina = 0;
  let hazards = 0;
  for (let i = 1; i < path.length; i++) {
    const cell = grid[path[i].y][path[i].x];
    stamina += cell.terrain.cost + (cell.hazard ? cell.hazard.penalty : 0);
    if (cell.hazard) hazards++;
  }
  return { steps: path.length - 1, stamina, hazards };
}

function plotSafeRoute() {
  const targets = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = grid[y][x];
      if (cell.landmark && !cell.surveyedLandmark) {
        targets.push({ x, y, landmark: cell.landmark });
      }
    }
  }

  if (targets.length === 0) {
    safeRoute = [];
    directRoute = [];
    addLog("All survey locations are already complete!");
    draw();
    return;
  }

  let bestTarget = null;
  let bestSafePath = null;
  let bestSafeStamina = Infinity;

  for (const t of targets) {
    const path = findPath(t.x, t.y, true);
    if (path) {
      const stats = summarizeRoute(path);
      if (stats.stamina < bestSafeStamina) {
        bestSafeStamina = stats.stamina;
        bestTarget = t;
        bestSafePath = path;
      }
    }
  }

  if (!bestTarget || !bestSafePath) {
    addLog("No reachable unsurveyed location found.");
    return;
  }

  safeRoute = bestSafePath;
  directRoute = findPath(bestTarget.x, bestTarget.y, false) || [];

  const safeStats = summarizeRoute(safeRoute);
  const directStats = summarizeRoute(directRoute);

  addLog(
    `Routes to ${bestTarget.landmark.icon} ${bestTarget.landmark.name}: ` +
    `Yellow (Safe) = ${safeStats.steps} steps, ${safeStats.stamina} stamina, ${safeStats.hazards} hazards | ` +
    `Pink (Direct) = ${directStats.steps} steps, ${directStats.stamina} stamina, ${directStats.hazards} hazards.`
  );
  routeChoiceWrap.classList.remove("hidden");
  draw();
}

function validateSelectedRoute(path, label) {
  if (!path || path.length < 2) {
    addLog(`Route check: No valid ${label} found.`);
    return;
  }
  const stats = summarizeRoute(path);
  if (player.stamina >= stats.stamina) {
    addLog(
      `Route check passed: ${label} meets survey requirements (${stats.stamina} stamina needed, ${player.stamina} available, ${stats.hazards} hazards).`
    );
  } else {
    addLog(
      `Route warning: ${label} needs ${stats.stamina} stamina, but you have ${player.stamina}. Rest at Base Camp (⛺) along the way.`
    );
  }
}

chooseSafeBtn.addEventListener("click", () => {
  routeSelected = true;
  directRoute = [];
  routeChoiceWrap.classList.add("hidden");
  validateSelectedRoute(safeRoute, "Safe Route (Yellow)");
  draw();
});

chooseDirectBtn.addEventListener("click", () => {
  routeSelected = true;
  safeRoute = [];
  routeChoiceWrap.classList.add("hidden");
  validateSelectedRoute(directRoute, "Direct Route (Pink)");
  draw();
});
surveySelectEl.addEventListener("change", (e) => {
  currentSurvey = SURVEY_TYPES[e.target.value] || SURVEY_TYPES.full;
  generateIsland();
});
tutorialDismissBtn.addEventListener("click", () => {
  tutorialToastEl.classList.add("hidden");
});

const DIR_MAP = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

dpadButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const [dx, dy] = DIR_MAP[btn.dataset.dir];
    movePlayer(dx, dy);
  });
});

canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const gx = Math.floor(((e.clientX - rect.left) * scaleX) / TILE_SIZE);
  const gy = Math.floor(((e.clientY - rect.top) * scaleY) / TILE_SIZE);

  if (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) return;
  const cell = grid[gy][gx];
  const isCamp = gx === camp.x && gy === camp.y;
  const isSurveyed = cell.landmark && cell.surveyedLandmark;

  if (!isCamp && !isSurveyed) return;

  if (!selectedNode) {
    selectedNode = { x: gx, y: gy };
    addLog("Selected survey point. Click another surveyed site to connect.");
  } else if (selectedNode.x === gx && selectedNode.y === gy) {
    selectedNode = null;
  } else {
    const existingIdx = customConnections.findIndex(
      ([a, b]) =>
        (a.x === selectedNode.x && a.y === selectedNode.y && b.x === gx && b.y === gy) ||
        (b.x === selectedNode.x && b.y === selectedNode.y && a.x === gx && a.y === gy)
    );
    if (existingIdx >= 0) {
      customConnections.splice(existingIdx, 1);
      addLog("Removed custom survey connection.");
    } else {
      customConnections.push([selectedNode, { x: gx, y: gy }]);
      addLog("Connected two survey locations!");
    }
    selectedNode = null;
    draw();
  }
});

generateIsland();
