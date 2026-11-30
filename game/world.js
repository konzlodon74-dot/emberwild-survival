// world.js — terrain, resource nodes, day/night cycle and lighting.
"use strict";
const WORLD = { w: 1600, h: 1200 };

function seededRandom(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeWorld() {
  const rnd = seededRandom(20261130);
  const nodes = [];
  const add = (type, n, hp) => {
    for (let i = 0; i < n; i++) {
      nodes.push({
        type,
        x: 60 + rnd() * (WORLD.w - 120),
        y: 60 + rnd() * (WORLD.h - 120),
        hp,
        maxHp: hp,
        sway: rnd() * Math.PI * 2,
      });
    }
  };
  add("tree", 46, 5);
  add("rock", 26, 6);
  add("berry", 20, 3);
  const tufts = [];
  for (let i = 0; i < 260; i++)
    tufts.push({ x: rnd() * WORLD.w, y: rnd() * WORLD.h, r: 3 + rnd() * 9, t: rnd() });
  return { nodes, tufts, campfires: [], walls: [] };
}

// timeOfDay: 0..24. Returns darkness 0 (noon) .. 0.82 (deep night).
function darknessAt(hour) {
  if (hour >= 7 && hour <= 17) return 0;
  if (hour > 17 && hour < 20) return ((hour - 17) / 3) * 0.82;
  if (hour > 4 && hour < 7) return ((7 - hour) / 3) * 0.82;
  return 0.82;
}
function isNight(hour) {
  return hour >= 19 || hour < 5;
}
function formatClock(hour, day) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  const icon = isNight(hour) ? "🌙" : "☀";
  return `${icon} Day ${day} · ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function drawTerrain(ctx, cam, world, t) {
  ctx.fillStyle = "#3d6b35";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const tuft of world.tufts) {
    const x = tuft.x - cam.x, y = tuft.y - cam.y;
    if (x < -20 || y < -20 || x > 1060 || y > 600) continue;
    ctx.fillStyle = tuft.t > 0.5 ? "#47783c" : "#35602d";
    ctx.beginPath();
    ctx.ellipse(x, y, tuft.r, tuft.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // pond in the south-west
  ctx.fillStyle = "#2f6f8f";
  ctx.beginPath();
  ctx.ellipse(240 - cam.x, 980 - cam.y, 150, 80, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4b93b5";
  ctx.beginPath();
  ctx.ellipse(210 - cam.x, 960 - cam.y, 90, 42, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawNode(ctx, cam, n, t) {
  const x = n.x - cam.x, y = n.y - cam.y;
  if (x < -60 || y < -80 || x > 1090 || y > 640) return;
  if (n.type === "tree") {
    const sway = Math.sin(t / 900 + n.sway) * 2;
    ctx.fillStyle = "#6b4226";
    ctx.fillRect(x - 4, y - 6, 8, 20);
    ctx.fillStyle = "#245c2e";
    ctx.beginPath(); ctx.arc(x + sway, y - 26, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2f7439";
    ctx.beginPath(); ctx.arc(x - 10 + sway, y - 16, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 11 + sway, y - 17, 13, 0, Math.PI * 2); ctx.fill();
  } else if (n.type === "rock") {
    ctx.fillStyle = "#8a8d90";
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 8); ctx.lineTo(x - 8, y - 12); ctx.lineTo(x + 6, y - 16);
    ctx.lineTo(x + 17, y + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#a6a9ad";
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 12); ctx.lineTo(x + 6, y - 16); ctx.lineTo(x + 8, y - 2);
    ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = "#2c5e33";
    ctx.beginPath(); ctx.arc(x, y - 6, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7d3c98";
    for (const [dx, dy] of [[-7, -10], [4, -14], [8, -4], [-3, -3], [0, -9]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (n.hp < n.maxHp) {
    ctx.fillStyle = "#111";
    ctx.fillRect(x - 14, y + 12, 28, 4);
    ctx.fillStyle = "#ffb347";
    ctx.fillRect(x - 14, y + 12, (28 * n.hp) / n.maxHp, 4);
  }
}

function drawCampfire(ctx, cam, f, t) {
  const x = f.x - cam.x, y = f.y - cam.y;
  ctx.fillStyle = "#5a3a20";
  ctx.fillRect(x - 13, y + 2, 26, 5);
  ctx.fillRect(x - 11, y - 2, 22, 5);
  const flick = Math.sin(t / 90 + f.x) * 3;
  ctx.fillStyle = "#e67e22";
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 2); ctx.quadraticCurveTo(x + flick, y - 20, x + 8, y + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f9c74f";
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 1); ctx.quadraticCurveTo(x + flick * 0.5, y - 12, x + 4, y + 1);
  ctx.closePath(); ctx.fill();
}

function drawWall(ctx, cam, w) {
  const x = w.x - cam.x, y = w.y - cam.y;
  ctx.fillStyle = "#8b5a2b";
  ctx.fillRect(x - 18, y - 14, 36, 26);
  ctx.fillStyle = "#a06a35";
  ctx.fillRect(x - 18, y - 14, 36, 6);
  ctx.fillRect(x - 18, y - 2, 36, 4);
  ctx.strokeStyle = "#5a3a18";
  ctx.strokeRect(x - 18, y - 14, 36, 26);
}

// Night darkness with holes punched for fire / torch light.
function drawNightOverlay(ctx, cam, darkness, lights) {
  if (darkness <= 0.01) return;
  const off = drawNightOverlay._c || (drawNightOverlay._c = document.createElement("canvas"));
  off.width = ctx.canvas.width; off.height = ctx.canvas.height;
  const o = off.getContext("2d");
  o.clearRect(0, 0, off.width, off.height);
  o.fillStyle = `rgba(8,10,38,${darkness})`;
  o.fillRect(0, 0, off.width, off.height);
  o.globalCompositeOperation = "destination-out";
  for (const L of lights) {
    const g = o.createRadialGradient(L.x - cam.x, L.y - cam.y, 8, L.x - cam.x, L.y - cam.y, L.r);
    g.addColorStop(0, "rgba(0,0,0,0.95)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    o.fillStyle = g;
    o.beginPath(); o.arc(L.x - cam.x, L.y - cam.y, L.r, 0, Math.PI * 2); o.fill();
  }
  o.globalCompositeOperation = "source-over";
  ctx.drawImage(off, 0, 0);
}
