// main.js — boot, input, game loop and screenshot staging (?shot=day|night|craft).
"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const keys = new Set();
const mouse = { x: 512, y: 280 };

function freshState() {
  return {
    world: makeWorld(),
    player: makePlayer(),
    wolves: [],
    hour: 8, day: 1,
    buildSel: null,
    toast: "Welcome to Emberwild! Chop trees, mine rocks, pick berries. 🌲",
    toastUntil: performance.now() + 5000,
    stats: { gathered: 0, built: 0 },
    over: false,
  };
}
let state = freshState();

function say(msg, ms = 2400) {
  if (!msg) return;
  state.toast = msg;
  state.toastUntil = performance.now() + ms;
}

function camera() {
  return {
    x: Math.max(0, Math.min(WORLD.w - canvas.width, state.player.x - canvas.width / 2)),
    y: Math.max(0, Math.min(WORLD.h - canvas.height, state.player.y - canvas.height / 2)),
  };
}

function doGather() {
  const before = { ...state.player.inv };
  const msg = gatherSwing(state.player, state.world);
  const gained = Object.keys(before).reduce((s, k) => s + state.player.inv[k] - before[k], 0);
  state.stats.gathered += gained;
  say(msg);
}

function selectBuild(kind) {
  if (!RECIPES[kind].place) {
    say(craftItem(state, kind));
    state.buildSel = null;
    return;
  }
  state.buildSel = state.buildSel === kind ? null : kind;
  if (state.buildSel) say(`Placing ${RECIPES[kind].name} — click near you to build`);
}

canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
  mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
});
canvas.addEventListener("click", () => {
  if (state.over) return;
  const cam = camera();
  const wx = mouse.x + cam.x, wy = mouse.y + cam.y;
  if (state.buildSel && RECIPES[state.buildSel].place) {
    const msg = placeStructure(state, state.buildSel, wx, wy);
    if (msg.includes("built") || msg.includes("lit")) state.stats.built += 1;
    say(msg);
    return;
  }
  if (!attackWolves(state, wx, wy)) doGather();
});
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  if (state.over) return;
  if (k === "e") doGather();
  if (k === "f") say(eatBerry(state.player));
  const order = ["campfire", "wall", "torch", "axe"];
  if (["1", "2", "3", "4"].includes(k)) selectBuild(order[Number(k) - 1]);
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
document.querySelectorAll(".build").forEach((btn) =>
  btn.addEventListener("click", () => selectBuild(btn.dataset.build)),
);
document.getElementById("restart").addEventListener("click", () => {
  state = freshState();
  hideGameOver();
});

// Screenshot staging: deterministic scenes that show every system at once.
function stageShot(mode) {
  const p = state.player;
  const camNodes = state.world.nodes;
  if (mode === "day") {
    state.hour = 10.2;
    p.inv = { wood: 7, stone: 4, berry: 3 };
    p.hasAxe = true;
    const tree = camNodes.find((n) => n.type === "tree");
    if (tree) { p.x = tree.x - 30; p.y = tree.y + 16; tree.hp = 3; }
    p.swing = 0.6;
    say("🌲 Chopping a pine — +3 wood per tree", 60000);
  } else if (mode === "night") {
    state.hour = 22.4;
    state.day = 2;
    p.inv = { wood: 4, stone: 2, berry: 5 };
    p.hasTorch = true;
    p.hp = 78; p.hunger = 62;
    state.world.campfires.push({ x: p.x + 44, y: p.y + 10 });
    state.world.walls.push({ x: p.x - 70, y: p.y - 30 }, { x: p.x - 70, y: p.y + 8 });
    state.wolves.push(makeWolf(p.x + 210, p.y - 60), makeWolf(p.x - 240, p.y + 90));
    say("🔥 Campfire light holds the emberwolves back", 60000);
  } else if (mode === "craft") {
    state.hour = 16.6;
    p.inv = { wood: 12, stone: 8, berry: 4 };
    p.hasAxe = true;
    state.world.campfires.push({ x: p.x + 60, y: p.y + 26 });
    state.world.walls.push(
      { x: p.x - 90, y: p.y - 40 }, { x: p.x - 52, y: p.y - 40 }, { x: p.x - 14, y: p.y - 40 },
    );
    state.buildSel = "wall";
    mouse.x = canvas.width / 2 + 24; mouse.y = canvas.height / 2 - 40;
    say("🧱 Building a wall — 3 wood each · keys 1–4 craft & build", 60000);
  }
}
const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.over) {
    // One full day ≈ 4 minutes.
    state.hour += dt * 0.1;
    if (state.hour >= 24) { state.hour -= 24; state.day += 1; say(`☀ Day ${state.day} dawns — you survived the night!`, 4000); }
    updatePlayer(state.player, keys, dt);
    spawnWolvesAtNight(state);
    updateWolves(state, dt);
    if (state.player.hp <= 0) { state.over = true; showGameOver(state); }
  }
  const cam = camera();
  drawTerrain(ctx, cam, state.world, now);
  const sorted = [...state.world.nodes].sort((a, b) => a.y - b.y);
  for (const n of sorted) drawNode(ctx, cam, n, now);
  for (const w of state.world.walls) drawWall(ctx, cam, w);
  for (const f of state.world.campfires) drawCampfire(ctx, cam, f, now);
  for (const w of state.wolves) drawWolf(ctx, cam, w, now);
  drawPlayer(ctx, cam, state.player, now);
  if (state.buildSel && RECIPES[state.buildSel].place) {
    const wx = mouse.x + cam.x, wy = mouse.y + cam.y;
    drawBuildGhost(ctx, cam, state.buildSel, wx, wy, canAfford(state.player, state.buildSel));
  }
  const lights = state.world.campfires.map((f) => ({ x: f.x, y: f.y, r: 190 }));
  if (state.player.hasTorch) lights.push({ x: state.player.x, y: state.player.y, r: 120 });
  lights.push({ x: state.player.x, y: state.player.y, r: 60 });
  drawNightOverlay(ctx, cam, darknessAt(state.hour), lights);
  drawWorldHints(ctx, cam, state);
  refreshHud(state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
