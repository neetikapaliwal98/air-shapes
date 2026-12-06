// Two pretend hands, so you can see the effect without a camera.

function hand(cx, cy, s, fingers, gap = null, twist = 0) {
  const p = [{ x: 0, y: s }];
  const raised = (n) => n < fingers;
  // thumb (counted last, as when you show five)
  const thumb = fingers >= 5 ? [[-0.5, 0.6], [-0.85, 0.3], [-1.1, 0.05], [-1.35, -0.2]] : [[-0.45, 0.6], [-0.65, 0.2], [-0.4, 0], [-0.1, -0.05]];
  thumb.forEach(([x, y]) => p.push({ x: x * s, y: y * s }));
  [-0.45, -0.12, 0.2, 0.5].forEach((x, i) => {
    const up = raised(i);
    const ys = up ? [0, -0.45, -0.75, -1.05] : [0, -0.35, -0.1, 0.15];
    ys.forEach((y, j) => p.push({ x: (x + (up ? x * j * 0.12 : 0)) * s, y: y * s }));
  });
  if (gap !== null) p[4] = { x: p[8].x - gap * s, y: p[8].y };
  const c = Math.cos(twist), n = Math.sin(twist);
  return p.map((q) => ({ x: cx + q.x * c - q.y * n, y: cy + q.x * n + q.y * c }));
}

export function demoHands(t, width, height) {
  const s = height * 0.09;
  const fingers = [4, 2, 3, 5, 0, 1][Math.floor(t / 3) % 6];
  const lead = hand(width * 0.66 + Math.sin(t * 0.9) * width * 0.05, height * 0.74, s, fingers);
  const gap = 0.8 + Math.sin(t * 1.4) * 0.6;
  const control = hand(width * 0.3, height * 0.68, s, 5, gap, Math.sin(t * 0.7) * 0.4);
  return [lead, control];
}
