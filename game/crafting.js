// crafting.js — build & craft menu: campfire, wall, torch, stone axe.
"use strict";

const RECIPES = {
  campfire: { name: "Campfire", cost: { wood: 5, stone: 3 }, place: true },
  wall: { name: "Wall", cost: { wood: 3 }, place: true },
  torch: { name: "Torch", cost: { wood: 2, stone: 1 }, place: false },
  axe: { name: "Stone Axe", cost: { wood: 3, stone: 2 }, place: false },
};

function canAfford(player, kind) {
  const c = RECIPES[kind].cost;
  return Object.entries(c).every(([k, v]) => player.inv[k] >= v);
}
function payCost(player, kind) {
  for (const [k, v] of Object.entries(RECIPES[kind].cost)) player.inv[k] -= v;
}

// Craft an item into the player's hands. Returns a toast message.
function craftItem(state, kind) {
  const p = state.player;
  if (kind === "axe" && p.hasAxe) return "You already carry a stone axe 🪓";
  if (kind === "torch" && p.hasTorch) return "Your torch is already lit 🔦";
  if (!canAfford(p, kind)) return `Not enough materials for ${RECIPES[kind].name}`;
  payCost(p, kind);
  if (kind === "axe") { p.hasAxe = true; return "Crafted a Stone Axe 🪓 — gather twice as fast!"; }
  p.hasTorch = true;
  return "Crafted a Torch 🔦 — wolves keep their distance";
}

// Place a structure at world position (wx, wy). Returns a toast message.
function placeStructure(state, kind, wx, wy) {
  const p = state.player;
  if (Math.hypot(wx - p.x, wy - p.y) > 130) return "Too far — stand closer to build";
  if (!canAfford(p, kind)) return `Not enough materials for ${RECIPES[kind].name}`;
  payCost(p, kind);
  if (kind === "campfire") {
    state.world.campfires.push({ x: wx, y: wy });
    return "Campfire lit 🔥 — its light repels emberwolves";
  }
  state.world.walls.push({ x: wx, y: wy });
  return "Wall built 🧱";
}

// Ghost preview of the selected structure under the cursor.
function drawBuildGhost(ctx, cam, kind, wx, wy, ok) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  if (kind === "campfire") drawCampfire(ctx, cam, { x: wx, y: wy }, performance.now());
  else if (kind === "wall") drawWall(ctx, cam, { x: wx, y: wy });
  ctx.strokeStyle = ok ? "#7CFC00" : "#e74c3c";
  ctx.lineWidth = 2;
  ctx.strokeRect(wx - cam.x - 20, wy - cam.y - 20, 40, 40);
  ctx.restore();
}
