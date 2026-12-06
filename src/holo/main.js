import { openCamera, loadHandModel } from "../hands.js";
import { coverBox } from "../draw.js";
import { FIGURES, project } from "./figures.js";
import { createHologram } from "./gestures.js";
import { demoHands } from "./demo.js";

const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const echoes = []; // where the shape was in the last few frames = light trails
const welcome = document.getElementById("welcome");
const status = document.getElementById("status");
const startButton = document.getElementById("start");

const hologram = createHologram();
let video = null;
let model = null;
let demo = false;
let hands = [];
let seenFrame = -1;
let last = null;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resize);
resize();

// Camera coordinates -> mirrored canvas pixels, with light smoothing
function toCanvas(found) {
  const box = coverBox(video, canvas.width, canvas.height);
  return found.map((landmarks) => {
    const points = landmarks.map((l) => ({ x: canvas.width - (box.x + l.x * box.w), y: box.y + l.y * box.h }));
    const before = hands.find((h) => Math.hypot(h[0].x - points[0].x, h[0].y - points[0].y) < 120);
    return before ? points.map((p, i) => ({ x: before[i].x + (p.x - before[i].x) * 0.6, y: before[i].y + (p.y - before[i].y) * 0.6 })) : points;
  });
}

export function render(list, dt) {
  const { width, height } = canvas;
  const state = hologram.update(list, dt, height);

  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#0c0e14";
  ctx.fillRect(0, 0, width, height);
  if (video?.videoWidth) {
    const box = coverBox(video, width, height);
    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, box.x, box.y, box.w, box.h);
    ctx.restore();
    ctx.fillStyle = "rgba(8,10,18,0.45)"; // dim the room so the light stands out
    ctx.fillRect(0, 0, width, height);
  }

  // Hand outlines
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 1.5;
  for (const h of [state.lead, state.control]) {
    if (!h) continue;
    ctx.beginPath();
    for (const [a, b] of BONES) {
      ctx.moveTo(h[a].x, h[a].y);
      ctx.lineTo(h[b].x, h[b].y);
    }
    ctx.stroke();
  }

  if (state.visible) {
    const figure = FIGURES[state.figure];
    const path = new Path2D();
    for (const line of figure.lines) {
      line.forEach((point, i) => path[i ? "lineTo" : "moveTo"](...project(point, state.rot, state.x, state.y, state.size)));
    }
    echoes.push(path);
    if (echoes.length > 12) echoes.shift();

    ctx.globalCompositeOperation = "lighter";
    ctx.lineJoin = "round";
    ctx.strokeStyle = ctx.shadowColor = figure.color;
    ctx.lineWidth = 1.5;
    echoes.forEach((echo, i) => {
      ctx.globalAlpha = (i / echoes.length) * 0.35;
      ctx.stroke(echo);
    });
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 22;
    ctx.lineWidth = 5;
    ctx.stroke(path);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke(path);
    ctx.globalCompositeOperation = "source-over";
  } else {
    echoes.length = 0;
  }

  ctx.fillStyle = "rgba(238,241,248,0.9)";
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.textAlign = "center";
  const hint = state.visible ? FIGURES[state.figure].name : "show one hand and hold up some fingers";
  ctx.fillText(hint, width / 2, height - 28);
  return state;
}

function frame(now) {
  const dt = last === null ? 1 / 60 : Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  if (model && video.currentTime !== seenFrame) {
    seenFrame = video.currentTime;
    hands = toCanvas(model.detectForVideo(video, now).landmarks);
  }
  if (demo) hands = demoHands(now / 1000, canvas.width, canvas.height);
  render(hands, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

startButton.addEventListener("click", async () => {
  startButton.disabled = true;
  status.textContent = "Starting camera and hand model…";
  try {
    video = await openCamera();
    model = await loadHandModel();
    welcome.hidden = true;
  } catch (err) {
    video?.srcObject.getTracks().forEach((t) => t.stop());
    video = null;
    status.textContent = `${err.message}. You can still watch the demo.`;
    startButton.disabled = false;
  }
});
document.getElementById("demo").addEventListener("click", () => {
  demo = true;
  welcome.hidden = true;
});
window.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "f") document.documentElement.requestFullscreen?.();
});
