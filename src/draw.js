import { SHAPES } from "./shapes.js";

function path(ctx, type, x, y, r, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  SHAPES[type](ctx, r);
  ctx.restore();
}

// Where the mirrored camera picture sits when it covers the whole window
export function coverBox(video, width, height) {
  const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
  const w = video.videoWidth * scale;
  const h = video.videoHeight * scale;
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}

export function draw(ctx, scene, video, pointers) {
  const { width, height } = scene;
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, width, height);
  if (video?.videoWidth) {
    const box = coverBox(video, width, height);
    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1); // mirror
    ctx.drawImage(video, box.x, box.y, box.w, box.h);
    ctx.restore();
  }

  // Your objects
  for (const s of scene.shapes) {
    path(ctx, s.type, s.x, s.y, s.r, s.angle);
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = s.color;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = scene.isHeld(s) ? 8 : 4;
    ctx.strokeStyle = scene.isHeld(s) ? "#1f2430" : "#fff";
    ctx.stroke();
  }

  // Toolbar
  for (const b of scene.buttons) {
    const on = (b.kind === "shape" && b.value === scene.type) || (b.kind === "color" && b.value === scene.color);
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.kind === "color" ? b.value : "#fffffff0";
    ctx.fill();
    ctx.lineWidth = on ? 5 : 2;
    ctx.strokeStyle = on ? "#1f2430" : "#1f243040";
    ctx.stroke();
    if (b.kind === "shape") {
      path(ctx, b.value, b.x, b.y, 15);
      ctx.fillStyle = scene.color === "#ffffff" ? "#1f2430" : scene.color;
      ctx.fill();
    } else if (b.kind === "action") {
      label(ctx, b.value, b.x, b.y, 13);
    }
  }

  // Bin: drop a shape here to delete it
  const { bin } = scene;
  ctx.beginPath();
  ctx.arc(bin.x, bin.y, bin.r, 0, Math.PI * 2);
  ctx.fillStyle = "#fffffff0";
  ctx.fill();
  label(ctx, "bin", bin.x, bin.y, 18);

  // Hands: fingertip dots and a ring that fills when you pinch
  for (const p of pointers) {
    if (p.points) {
      ctx.fillStyle = "#fff";
      for (const i of [4, 8]) {
        ctx.beginPath();
        ctx.arc(p.points[i].x, p.points[i].y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.pinching ? 10 : 20, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1f2430";
    ctx.stroke();
    if (p.pinching) {
      ctx.fillStyle = scene.color;
      ctx.fill();
    }
  }
}

function label(ctx, text, x, y, size) {
  ctx.fillStyle = "#1f2430";
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}
