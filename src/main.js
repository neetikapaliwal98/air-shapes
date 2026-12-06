import { createScene } from "./scene.js";
import { createPointerTracker, openCamera, loadHandModel } from "./hands.js";
import { draw, coverBox } from "./draw.js";

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const welcome = document.getElementById("welcome");
const status = document.getElementById("status");
const startButton = document.getElementById("start");

const scene = createScene();
const track = createPointerTracker();
const down = new Set(); // pointers that are currently pinching
let video = null;
let model = null;
let lastFrame = -1;
let hands = [];
let pointers = [];

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  scene.resize(canvas.width, canvas.height);
}
window.addEventListener("resize", resize);
resize();

// Turn pinch changes into press / move / release
function apply(list) {
  const present = new Set(list.map((p) => p.id));
  for (const id of down) {
    if (!present.has(id)) {
      scene.release(id);
      down.delete(id);
    }
  }
  for (const p of list) {
    if (p.pinching && !down.has(p.id)) {
      down.add(p.id);
      scene.press(p.id, p);
    } else if (p.pinching) {
      scene.move(p.id, p);
    } else if (down.delete(p.id)) {
      scene.release(p.id);
    }
  }
}

// 0..1 camera coordinates -> mirrored canvas pixels, matching the video on screen
function toCanvas(landmarks) {
  const box = coverBox(video, canvas.width, canvas.height);
  return landmarks.map((l) => ({ x: canvas.width - (box.x + l.x * box.w), y: box.y + l.y * box.h }));
}

function frame(now) {
  if (model && video.currentTime !== lastFrame) {
    lastFrame = video.currentTime;
    hands = model.detectForVideo(video, now).landmarks.map(toCanvas);
  }
  if (model) {
    pointers = track(hands, now);
    apply(pointers);
  }
  draw(ctx, scene, video, pointers);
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
    status.textContent = `${err.message}. You can still try it with the mouse.`;
    startButton.disabled = false;
  }
});
document.getElementById("mouse").addEventListener("click", () => (welcome.hidden = true));

// Mouse works like a pinch: hold the button down
const at = (e) => ({ x: e.clientX, y: e.clientY });
canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId);
  scene.press("mouse", at(e));
});
canvas.addEventListener("pointermove", (e) => scene.move("mouse", at(e)));
for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => scene.release("mouse"));

window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (key === "z") scene.undo();
  if (key === "c") scene.clear();
  if (key === "f") document.documentElement.requestFullscreen?.();
});

// For testing without a camera
window.airShapes = { scene, track, apply, show: (list) => (pointers = list) };
