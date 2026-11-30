// hud.js — DOM readouts: bars, clock, inventory slots, build buttons, toast.
"use strict";

const $ = (id) => document.getElementById(id);

function refreshHud(state) {
  const p = state.player;
  $("hp-fill").style.width = `${p.hp}%`;
  $("hu-fill").style.width = `${p.hunger}%`;
  $("hp-num").textContent = Math.round(p.hp);
  $("hu-num").textContent = Math.round(p.hunger);
  $("clock").textContent = formatClock(state.hour, state.day);
  $("inv-wood").textContent = p.inv.wood;
  $("inv-stone").textContent = p.inv.stone;
  $("inv-berry").textContent = p.inv.berry;
  $("inv-axe").textContent = p.hasAxe ? "✔" : "—";
  $("inv-torch").textContent = p.hasTorch ? "✔" : "—";
  document.querySelectorAll(".build").forEach((btn) => {
    const kind = btn.dataset.build;
    btn.classList.toggle("sel", state.buildSel === kind);
    btn.classList.toggle("cant", !canAfford(p, kind));
  });
  const toast = $("toast");
  if (state.toast && performance.now() < state.toastUntil) {
    toast.textContent = state.toast;
    toast.style.opacity = "1";
  } else {
    toast.style.opacity = "0";
  }
}

function showGameOver(state) {
  $("go-stats").textContent =
    `You survived to Day ${state.day}, gathering ${state.stats.gathered} resources and building ${state.stats.built} structures.`;
  $("gameover").classList.remove("hidden");
}
function hideGameOver() {
  $("gameover").classList.add("hidden");
}

// On-canvas hints: nearest node label + build prompt.
function drawWorldHints(ctx, cam, state) {
  const p = state.player;
  const n = nearestNode(p, state.world);
  ctx.font = "13px Georgia";
  ctx.textAlign = "center";
  if (n) {
    const label = n.type === "tree" ? "🌲 Tree — E / click to chop"
      : n.type === "rock" ? "🪨 Rock — E / click to mine"
      : "🫐 Berries — E / click to pick";
    ctx.fillStyle = "rgba(10,14,8,.75)";
    const w = ctx.measureText(label).width + 18;
    ctx.fillRect(n.x - cam.x - w / 2, n.y - cam.y - 52, w, 20);
    ctx.fillStyle = "#ffe1a8";
    ctx.fillText(label, n.x - cam.x, n.y - cam.y - 38);
  }
  if (state.buildSel && RECIPES[state.buildSel].place) {
    ctx.fillStyle = "rgba(10,14,8,.75)";
    ctx.fillRect(p.x - cam.x - 110, p.y - cam.y - 58, 220, 20);
    ctx.fillStyle = "#ffe1a8";
    ctx.fillText(`Click to place ${RECIPES[state.buildSel].name}`, p.x - cam.x, p.y - cam.y - 44);
  }
  if (isNight(state.hour) && state.wolves.length) {
    ctx.fillStyle = "rgba(40,6,6,.8)";
    ctx.fillRect(ctx.canvas.width / 2 - 190, 10, 380, 24);
    ctx.fillStyle = "#ffb3a0";
    ctx.font = "15px Georgia";
    ctx.fillText("🌙 Night — emberwolves hunt! Stay in the firelight 🔥", ctx.canvas.width / 2, 27);
  }
}
