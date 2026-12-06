// What a pinch does. A "pointer" is one pinching hand (or the mouse), so this
// file knows nothing about cameras and is easy to change.

import { SHAPES, COLORS } from "./shapes.js";

const MIN_SIZE = 18; // smaller than this is treated as an accidental pinch
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createScene() {
  const scene = {
    shapes: [], // {type, color, x, y, r, angle}
    type: "circle",
    color: COLORS[0],
    width: 1280,
    height: 720,
    buttons: [],
    bin: { x: 0, y: 0, r: 46 },
  };
  const holds = new Map(); // pointer id -> what it is doing

  // Toolbar: shapes, then colours, then actions. Wraps on narrow windows.
  scene.resize = (width, height) => {
    scene.width = width;
    scene.height = height;
    const items = [
      ...Object.keys(SHAPES).map((value) => ({ kind: "shape", value })),
      ...COLORS.map((value) => ({ kind: "color", value })),
      { kind: "action", value: "undo" },
      { kind: "action", value: "clear" },
    ];
    const step = 66;
    const perRow = Math.max(1, Math.floor((width - 20) / step));
    scene.buttons = items.map((item, i) => {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, items.length - row * perRow);
      return { ...item, x: width / 2 + ((i % perRow) - (inRow - 1) / 2) * step, y: 44 + row * step, r: 28 };
    });
    scene.bin = { x: width - 70, y: height - 70, r: 46 };
  };

  scene.undo = () => scene.shapes.pop();
  scene.clear = () => {
    scene.shapes.length = 0;
    holds.clear();
  };

  // Topmost shape under a point
  scene.shapeAt = (p) => [...scene.shapes].reverse().find((s) => dist(s, p) <= Math.max(s.r, 30));
  scene.isHeld = (shape) => [...holds.values()].some((h) => h.shape === shape);

  // Two hands on one shape: remember where they started
  function startPair(a, b) {
    const s = a.shape;
    a.pair = b.pair = {
      gap: Math.max(1, dist(a.at, b.at)),
      turn: Math.atan2(b.at.y - a.at.y, b.at.x - a.at.x),
      r: s.r,
      angle: s.angle,
      first: a,
      second: b,
      mid: { x: s.x - (a.at.x + b.at.x) / 2, y: s.y - (a.at.y + b.at.y) / 2 },
    };
  }

  scene.press = (id, p) => {
    const button = scene.buttons.find((b) => dist(b, p) <= b.r + 4);
    if (button) {
      if (button.kind === "shape") scene.type = button.value;
      else if (button.kind === "color") scene.color = button.value;
      else scene[button.value]();
      return;
    }
    const shape = scene.shapeAt(p);
    if (shape) {
      const other = [...holds.values()].find((h) => h.shape === shape);
      const hold = { mode: "move", shape, at: { ...p }, dx: shape.x - p.x, dy: shape.y - p.y };
      holds.set(id, hold);
      if (other) {
        other.mode = hold.mode = "move";
        startPair(other, hold);
      } else {
        scene.shapes.push(...scene.shapes.splice(scene.shapes.indexOf(shape), 1)); // bring to front
      }
      return;
    }
    const created = { type: scene.type, color: scene.color, x: p.x, y: p.y, r: 0, angle: 0 };
    scene.shapes.push(created);
    holds.set(id, { mode: "create", shape: created, at: { ...p } });
  };

  scene.move = (id, p) => {
    const hold = holds.get(id);
    if (!hold) return;
    hold.at = { ...p };
    const s = hold.shape;
    if (hold.pair) {
      const { first: a, second: b, gap, turn, r, angle, mid } = hold.pair;
      s.r = Math.max(MIN_SIZE, (r * dist(a.at, b.at)) / gap);
      s.angle = angle + Math.atan2(b.at.y - a.at.y, b.at.x - a.at.x) - turn;
      s.x = (a.at.x + b.at.x) / 2 + mid.x;
      s.y = (a.at.y + b.at.y) / 2 + mid.y;
    } else if (hold.mode === "create") {
      s.r = dist(s, p); // drag away from the start point to grow it
    } else {
      s.x = p.x + hold.dx;
      s.y = p.y + hold.dy;
    }
  };

  scene.release = (id) => {
    const hold = holds.get(id);
    if (!hold) return;
    holds.delete(id);
    const s = hold.shape;
    const remaining = [...holds.values()].find((h) => h.shape === s);
    if (remaining) {
      // One of two hands let go: the other keeps moving it without a jump
      remaining.pair = null;
      remaining.dx = s.x - remaining.at.x;
      remaining.dy = s.y - remaining.at.y;
      return;
    }
    const tooSmall = hold.mode === "create" && s.r < MIN_SIZE;
    const binned = hold.mode === "move" && dist(hold.at, scene.bin) <= scene.bin.r;
    if (tooSmall || binned) {
      const i = scene.shapes.indexOf(s);
      if (i >= 0) scene.shapes.splice(i, 1);
    }
  };

  return scene;
}
