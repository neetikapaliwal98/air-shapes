import { openCamera, loadHandModel } from "../hands.js";
import { coverBox } from "../draw.js";
import { createSummoner, handSize } from "./gesture.js";
import { makeSpecks, drawSpecks } from "./dissolve.js";
import { characters } from "./characters.js";
import { demoHands } from "./demo.js";
import { createShow } from "./show.js";
import { THEMES, drawAura, drawEntrance, drawNameCard, drawPower } from "./effects.js";
import { createRecorder, reelFrame } from "./recorder.js";

// The character art is not in the repo, so the public site opens the 3D shapes instead.
if (!characters.length && import.meta.env.PROD) location.replace("./shapes.html");

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const welcome = document.getElementById("welcome");
const status = document.getElementById("status");
const startButton = document.getElementById("start");
const summoner = createSummoner(Math.max(1, characters.length));

let video = null;
let model = null;
let demo = false;
let hands = [];
let seenFrame = -1;
let last = null;
let place = null; // smoothed {x, y, h}: bottom centre and height of the character
let specks = null; // pieces of the character while it forms or dissolves
let specksFor = "";
const view = { reel: false, lines: true, clean: false };
const recorder = createRecorder(canvas);
let countdown = null; // timer while counting down to a recording
const show = createShow();
let shownFor = 0; // how long the current character has been fully out

let W = 0; // screen size in CSS pixels; the canvas itself has more, to stay sharp
let H = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingQuality = "high";
}
window.addEventListener("resize", resize);
resize();

// Camera coordinates -> mirrored canvas pixels
function toCanvas(found) {
  const box = coverBox(video, W, H);
  return found.map((lm) => lm.map((l) => ({ x: W - (box.x + l.x * box.w), y: box.y + l.y * box.h })));
}

// The character stands level with your thumb, inside the L
function follow(hand, dt) {
  const width = W;
  const height = H;
  const area = view.reel ? reelFrame(width, height) : { x: 0, w: width };
  const h = Math.min(height * 0.76, area.w * 1.2, handSize(hand) * 5);
  const target = {
    x: Math.min(area.x + area.w - h * 0.46, Math.max(area.x + h * 0.34, hand[4].x)),
    y: Math.min(height - 10, Math.max(h + 10, hand[4].y)),
    h,
  };
  if (!place) place = target;
  const k = 1 - Math.exp(-14 * dt);
  for (const key of ["x", "y", "h"]) place[key] += (target[key] - place[key]) * k;
}

const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];

// Red lines and dots over every hand the camera sees
function drawHands(list) {
  ctx.save();
  ctx.strokeStyle = ctx.shadowColor = "#ff2d3f";
  ctx.fillStyle = "#ff5a68";
  ctx.shadowBlur = 8;
  ctx.lineWidth = 3;
  for (const hand of list) {
    ctx.beginPath();
    for (const [a, b] of BONES) {
      ctx.moveTo(hand[a].x, hand[a].y);
      ctx.lineTo(hand[b].x, hand[b].y);
    }
    ctx.stroke();
    for (const p of hand) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Pool of light the character stands on
function drawFloor(x, y, w, alpha, rgb) {
  ctx.save();
  ctx.translate(x, y - 6);
  ctx.scale(1, 0.18);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.65);
  glow.addColorStop(0, `rgba(${rgb},${0.7 * alpha})`);
  glow.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// White wireframe box with dots on its corners. Draw "back" before the
// character and "front" after it, so the character sits inside.
function drawBox(x, y, w, h, alpha, part, rgb) {
  const dx = w * 0.2, dy = -h * 0.07;
  const front = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const back = front.map(([px, py]) => [px + dx + (x + w / 2 - px) * 0.08, py + dy + (y + h / 2 - py) * 0.08]);
  const face = part === "back" ? back : front;
  ctx.save();
  ctx.globalAlpha = alpha * (part === "back" ? 0.6 : 1);
  ctx.strokeStyle = ctx.fillStyle = "#fff";
  ctx.shadowColor = `rgb(${rgb})`;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  face.forEach(([px, py], i) => ctx[i ? "lineTo" : "moveTo"](px, py));
  ctx.closePath();
  if (part === "back") front.forEach(([px, py], i) => { ctx.moveTo(px, py); ctx.lineTo(...back[i]); });
  ctx.stroke();
  for (const [px, py] of face) {
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Everyone at once, circling. Further ones are smaller and drawn first.
function drawFinale(age, dt, t) {
  const area = view.reel ? reelFrame(W, H) : { x: 0, w: W };
  const centre = area.x + area.w / 2;
  const ring = characters.map((character, i) => {
    const angle = t * 0.7 + (i / characters.length) * Math.PI * 2;
    return { character, i, angle, depth: Math.sin(angle) };
  });
  ring.sort((a, b) => a.depth - b.depth);
  const grow = Math.min(1, age / 0.9);
  for (const { character, i, angle, depth } of ring) {
    const picture = character.picture(t + i * 1.3, dt / characters.length);
    if (!picture) continue;
    const h = Math.min(H * 0.5, area.w * 0.7) * (0.82 + depth * 0.18) * (0.6 + grow * 0.4);
    const w = (h * picture.width) / picture.height;
    const x = centre + Math.cos(angle) * Math.min(area.w * 0.34, H * 0.55);
    const y = H * 0.8 + depth * H * 0.08;
    const theme = THEMES[i % THEMES.length];
    drawFloor(x, y, w, grow, theme.rgb);
    drawEntrance(ctx, theme, x, y, w, h, grow, t, "back");
    drawAura(ctx, theme, x, y, w, h, t, grow, "back");
    ctx.save();
    ctx.globalAlpha = grow;
    ctx.shadowColor = `rgba(${theme.rgb},0.8)`;
    ctx.shadowBlur = 22;
    ctx.drawImage(picture, x - w / 2, y - h, w, h);
    ctx.restore();
    drawAura(ctx, theme, x, y, w, h, t, grow, "front");
    drawEntrance(ctx, theme, x, y, w, h, grow, t, "front");
  }
}

export function render(list, dt, t) {
  const width = W;
  const height = H;
  const moves = show.update(list, summoner.phase === "shown", dt);
  if (moves.finale !== null) summoner.reset();
  const state = moves.finale !== null ? summoner : summoner.update(list, dt);
  shownFor = state.phase === "shown" ? shownFor + dt : 0;

  ctx.fillStyle = "#17121f";
  ctx.fillRect(0, 0, width, height);
  if (video?.videoWidth) {
    const box = coverBox(video, width, height);
    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, box.x, box.y, box.w, box.h);
    ctx.restore();
  }

  const character = characters[state.index];
  if (state.phase === "hidden") place = null;
  else if (state.hand) follow(state.hand, dt);

  const picture = place && character && moves.finale === null ? character.picture(t, dt) : null;
  if (moves.finale !== null) drawFinale(moves.finale, dt, t);
  if (picture) {
    const h = place.h;
    const w = (h * picture.width) / picture.height;
    const x = place.x - w / 2;
    const y = place.y - h;
    const p = Math.min(1, state.progress);
    const fade = state.phase === "vanishing" ? 1 - p : 1;
    const theme = THEMES[state.index % THEMES.length];
    const glow = state.phase === "appearing" ? p : fade;
    drawFloor(place.x, place.y, w, fade, theme.rgb);
    drawBox(x, y, w, h, fade, "back", theme.rgb);
    const arriving = state.phase === "appearing" ? p : null;
    if (arriving !== null) drawEntrance(ctx, theme, place.x, place.y, w, h, arriving, t, "back");
    drawAura(ctx, theme, place.x, place.y, w, h, t, glow, "back");
    if (state.phase === "shown") {
      specksFor = "";
      ctx.save();
      ctx.shadowColor = `rgba(${theme.rgb},0.8)`; // soft light around the edges
      ctx.shadowBlur = 28;
      ctx.drawImage(picture, x, y, w, h);
      ctx.restore();
    } else {
      const key = `${state.index}-${state.phase}`;
      if (specksFor !== key) {
        specks = makeSpecks(picture);
        specksFor = key;
      }
      const forming = state.phase === "appearing";
      drawSpecks(ctx, specks, x, y, w, h, forming ? Math.pow(1 - p, 2) : p);
      // Cross-fade between specks and the clean picture
      ctx.globalAlpha = forming ? Math.max(0, (p - 0.6) / 0.4) : Math.max(0, 1 - p * 4);
      ctx.drawImage(picture, x, y, w, h);
      ctx.globalAlpha = 1;
    }
    drawAura(ctx, theme, place.x, place.y, w, h, t, glow, "front");
    drawBox(x, y, w, h, fade, "front", theme.rgb);
    if (arriving !== null) drawEntrance(ctx, theme, place.x, place.y, w, h, arriving, t, "front");
    if (moves.power !== null) drawPower(ctx, theme, place.x, y + h * 0.45, width, height, moves.power);
    const card = arriving !== null ? p : state.phase === "shown" ? Math.min(1, (2.2 - shownFor) / 0.4) : 0;
    if (card > 0) drawNameCard(ctx, theme, character.name, place.x, place.y - h * 0.1, h, card);
  }
  if (view.lines) drawHands(list);

  const hint = !characters.length ? "add models to src/models"
    : place && character.failed ? `could not load ${character.name} (fist for the next one)`
    : place && !picture && moves.finale === null ? `loading ${character.name}…`
    : moves.finale !== null ? "finale  ·  make a fist to end"
    : state.phase === "hidden" ? "make an L with your hand  ·  both palms for the finale"
    : `fist for the next one  ·  open your other palm for power`;
  if (!view.clean && !recorder.active) {
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 8;
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(hint, width / 2, height - 28);
    ctx.shadowBlur = 0;
  }
  return state;
}

function frame(now) {
  const dt = last === null ? 1 / 60 : Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  if (model && video.currentTime !== seenFrame) {
    seenFrame = video.currentTime;
    hands = toCanvas(model.detectForVideo(video, now).landmarks);
  }
  if (demo) hands = demoHands(now / 1000, W, H);
  render(hands, dt, now / 1000);
  recorder.update();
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
// Toolbar and keys. Everything here is an overlay, so it is never recorded.
const toolbar = document.getElementById("toolbar");
const guide = document.getElementById("guide");
const count = document.getElementById("count");
const recordButton = document.getElementById("record");

function refresh() {
  const f = reelFrame(W, H);
  guide.hidden = !view.reel;
  Object.assign(guide.style, { left: `${f.x}px`, top: `${f.y}px`, width: `${f.w}px`, height: `${f.h}px` });
  toolbar.hidden = view.clean || !welcome.hidden;
  recordButton.textContent = recorder.active ? "Stop (R)" : countdown ? "Cancel (R)" : "Record (R)";
}

function record() {
  if (recorder.active) recorder.stop();
  else if (countdown) {
    clearInterval(countdown);
    countdown = null;
    count.textContent = "";
  } else {
    view.reel = true;
    let left = 3;
    count.textContent = left;
    countdown = setInterval(() => {
      count.textContent = --left || "";
      if (left) return;
      clearInterval(countdown);
      countdown = null;
      recorder.start();
      refresh();
    }, 1000);
  }
  refresh();
}

const actions = {
  r: record,
  v: () => !recorder.active && !countdown && (view.reel = !view.reel),
  l: () => (view.lines = !view.lines),
  h: () => (view.clean = !view.clean),
  f: () => document.documentElement.requestFullscreen?.(),
};
function act(key) {
  if (!welcome.hidden || !actions[key]) return;
  actions[key]();
  refresh();
}
window.addEventListener("keydown", (e) => !e.repeat && !e.ctrlKey && !e.metaKey && act(e.key.toLowerCase()));
toolbar.addEventListener("click", (e) => {
  act(e.target.dataset.key);
  e.target.blur();
});
window.addEventListener("resize", refresh);
new MutationObserver(refresh).observe(welcome, { attributes: true });
refresh();
