// player.js — the survivor: movement, gathering, eating, drawing.
"use strict";

function makePlayer() {
  return {
    x: WORLD.w / 2, y: WORLD.h / 2, r: 13,
    hp: 100, hunger: 100,
    speed: 175, face: 1, walkPhase: 0, swing: 0,
    inv: { wood: 0, stone: 0, berry: 0 },
    hasAxe: false, hasTorch: false,
    hurtCooldown: 0,
  };
}

function updatePlayer(p, keys, dt) {
  let dx = 0, dy = 0;
  if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
  if (keys.has("d") || keys.has("arrowright")) dx += 1;
  if (keys.has("w") || keys.has("arrowup")) dy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) dy += 1;
  if (dx || dy) {
    const len = Math.hypot(dx, dy);
    p.x += (dx / len) * p.speed * dt;
    p.y += (dy / len) * p.speed * dt;
    p.walkPhase += dt * 11;
    if (dx) p.face = dx > 0 ? 1 : -1;
  }
  p.x = Math.max(16, Math.min(WORLD.w - 16, p.x));
  p.y = Math.max(16, Math.min(WORLD.h - 16, p.y));
  p.swing = Math.max(0, p.swing - dt * 4);
  p.hurtCooldown = Math.max(0, p.hurtCooldown - dt);
  // Hunger drains slowly; starving hurts.
  p.hunger = Math.max(0, p.hunger - dt * 0.55);
  if (p.hunger <= 0) p.hp = Math.max(0, p.hp - dt * 2.2);
  else if (p.hunger > 65 && p.hp < 100) p.hp = Math.min(100, p.hp + dt * 1.1);
}

// Nearest gatherable node within reach, or null.
function nearestNode(p, world) {
  let best = null, bestD = 56;
  for (const n of world.nodes) {
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

// One gather swing. Returns a message for the HUD toast.
function gatherSwing(p, world) {
  p.swing = 1;
  const n = nearestNode(p, world);
  if (!n) return null;
  const power = p.hasAxe && n.type !== "berry" ? 2 : 1;
  n.hp -= power;
  p.face = n.x >= p.x ? 1 : -1;
  if (n.hp > 0) return null;
  world.nodes.splice(world.nodes.indexOf(n), 1);
  if (n.type === "tree") { p.inv.wood += 3; return "+3 wood 🪵"; }
  if (n.type === "rock") { p.inv.stone += 3; return "+3 stone 🪨"; }
  p.inv.berry += 2; return "+2 berries 🫐 (press F to eat)";
}

function eatBerry(p) {
  if (p.inv.berry <= 0) return "No berries! Pick a purple bush.";
  p.inv.berry -= 1;
  p.hunger = Math.min(100, p.hunger + 34);
  return "Ate a berry 🫐 hunger restored";
}

function drawPlayer(ctx, cam, p, t) {
  const x = p.x - cam.x, y = p.y - cam.y;
  const bob = Math.abs(Math.sin(p.walkPhase)) * 2;
  // shadow
  ctx.fillStyle = "rgba(0,0,0,.25)";
  ctx.beginPath(); ctx.ellipse(x, y + 13, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
  // legs
  ctx.strokeStyle = "#3b2d20"; ctx.lineWidth = 4; ctx.lineCap = "round";
  const step = Math.sin(p.walkPhase) * 5;
  ctx.beginPath(); ctx.moveTo(x - 3, y + 4 - bob); ctx.lineTo(x - 3 + step, y + 13); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 3, y + 4 - bob); ctx.lineTo(x + 3 - step, y + 13); ctx.stroke();
  // body (rust-red tunic)
  ctx.fillStyle = "#b84a32";
  ctx.beginPath(); ctx.ellipse(x, y - 2 - bob, 9, 10, 0, 0, Math.PI * 2); ctx.fill();
  // head
  ctx.fillStyle = "#f0c297";
  ctx.beginPath(); ctx.arc(x, y - 15 - bob, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5a3a1e";
  ctx.beginPath(); ctx.arc(x, y - 18 - bob, 7, Math.PI, Math.PI * 2); ctx.fill();
  // tool in hand: axe swings, torch glows
  const hx = x + p.face * 11, hy = y - 4 - bob;
  if (p.hasAxe) {
    const ang = p.swing > 0 ? -1.2 + (1 - p.swing) * 1.8 : 0.4;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(p.face * ang);
    ctx.strokeStyle = "#7a4a22"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14); ctx.stroke();
    ctx.fillStyle = "#9aa0a4"; ctx.fillRect(-2, -19, 9, 6);
    ctx.restore();
  } else if (p.hasTorch) {
    ctx.strokeStyle = "#7a4a22"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx, hy + 4); ctx.lineTo(hx, hy - 8); ctx.stroke();
    const fl = Math.sin(t / 80) * 1.5;
    ctx.fillStyle = "#f9c74f";
    ctx.beginPath(); ctx.arc(hx + fl * 0.4, hy - 12, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e67e22";
    ctx.beginPath(); ctx.arc(hx, hy - 10, 3, 0, Math.PI * 2); ctx.fill();
  }
  if (p.hurtCooldown > 0.25) {
    ctx.strokeStyle = "rgba(231,76,60,.8)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y - 4, 16, 0, Math.PI * 2); ctx.stroke();
  }
}
