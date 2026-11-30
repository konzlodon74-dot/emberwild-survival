// enemies.js — emberwolves: night hunters repelled by firelight.
"use strict";

function makeWolf(x, y) {
  return { x, y, hp: 4, speed: 118, biteCd: 0, phase: Math.random() * 9, flee: 0 };
}

// Wolves spawn at the treeline once night falls.
function spawnWolvesAtNight(state) {
  if (!isNight(state.hour)) return;
  const want = Math.min(2 + state.day, 7);
  while (state.wolves.length < want) {
    const a = Math.random() * Math.PI * 2;
    state.wolves.push(makeWolf(
      state.player.x + Math.cos(a) * 520,
      state.player.y + Math.sin(a) * 420,
    ));
  }
}

function wolfRepelled(w, world, player) {
  for (const f of world.campfires)
    if (Math.hypot(f.x - w.x, f.y - w.y) < 150) return true;
  if (player.hasTorch && Math.hypot(player.x - w.x, player.y - w.y) < 95) return true;
  return false;
}

function updateWolves(state, dt) {
  const { player, world } = state;
  for (const w of state.wolves) {
    w.phase += dt * 9;
    w.biteCd = Math.max(0, w.biteCd - dt);
    const dx = player.x - w.x, dy = player.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    if (wolfRepelled(w, world, player)) {
      // Firelight: back away, snarling.
      w.x -= (dx / d) * w.speed * 0.7 * dt;
      w.y -= (dy / d) * w.speed * 0.7 * dt;
      w.flee = 1;
    } else {
      w.flee = 0;
      w.x += (dx / d) * w.speed * dt;
      w.y += (dy / d) * w.speed * dt;
      if (d < 26 && w.biteCd <= 0 && player.hurtCooldown <= 0) {
        player.hp = Math.max(0, player.hp - 9);
        player.hurtCooldown = 0.7;
        w.biteCd = 1.1;
        state.toast = "An emberwolf bites you! 🔥 Light a campfire!";
        state.toastUntil = performance.now() + 2200;
      }
    }
    w.x = Math.max(10, Math.min(WORLD.w - 10, w.x));
    w.y = Math.max(10, Math.min(WORLD.h - 10, w.y));
  }
  // Dawn scatters the pack.
  if (!isNight(state.hour)) state.wolves.length = 0;
}

// Clicking near a wolf swings at it. Returns true if a wolf was hit.
function attackWolves(state, wx, wy) {
  const { player } = state;
  for (const w of [...state.wolves]) {
    if (Math.hypot(w.x - wx, w.y - wy) < 34 && Math.hypot(w.x - player.x, w.y - player.y) < 70) {
      w.hp -= player.hasAxe ? 2 : 1;
      player.swing = 1;
      if (w.hp <= 0) {
        state.wolves.splice(state.wolves.indexOf(w), 1);
        player.inv.berry += 1;
        state.toast = "Emberwolf driven off! +1 berry 🫐";
        state.toastUntil = performance.now() + 2000;
      }
      return true;
    }
  }
  return false;
}

function drawWolf(ctx, cam, w, t) {
  const x = w.x - cam.x, y = w.y - cam.y;
  if (x < -50 || y < -50 || x > 1080 || y > 620) return;
  const run = Math.sin(w.phase) * 3;
  ctx.fillStyle = "rgba(0,0,0,.25)";
  ctx.beginPath(); ctx.ellipse(x, y + 10, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
  // body
  ctx.fillStyle = "#3a3f4a";
  ctx.beginPath(); ctx.ellipse(x, y, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
  // legs
  ctx.strokeStyle = "#2c3038"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - 9, y + 5); ctx.lineTo(x - 9 + run, y + 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 9, y + 5); ctx.lineTo(x + 9 - run, y + 12); ctx.stroke();
  // head + snout toward travel
  ctx.fillStyle = "#454b58";
  ctx.beginPath(); ctx.arc(x + 15, y - 4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x + 18, y - 5, 8, 4);
  // ears
  ctx.beginPath(); ctx.moveTo(x + 11, y - 9); ctx.lineTo(x + 13, y - 15); ctx.lineTo(x + 16, y - 9); ctx.fill();
  // tail
  ctx.strokeStyle = "#3a3f4a"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 15, y - 2); ctx.quadraticCurveTo(x - 24, y - 8, x - 26, y - 2 + run * 0.4); ctx.stroke();
  // glowing ember eyes
  ctx.fillStyle = "#ff9f1c";
  ctx.beginPath(); ctx.arc(x + 17, y - 5, 1.8, 0, Math.PI * 2); ctx.fill();
  if (w.flee) {
    ctx.fillStyle = "#ffd166"; ctx.font = "11px Georgia"; ctx.textAlign = "center";
    ctx.fillText("🔥 repelled", x, y - 20);
  }
}
