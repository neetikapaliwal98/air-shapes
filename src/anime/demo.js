// Pretend hands, so you can see the effect without a camera.

export function hand(cx, cy, s, pose) {
  const p = [{ x: cx, y: cy }];
  const add = (x, y) => p.push({ x: cx + x * s, y: cy + y * s });
  const thumb = pose === "fist" || pose === "rest"
    ? [[-0.4, -0.3], [-0.55, -0.7], [-0.35, -0.95], [-0.1, -0.95]]
    : [[-0.45, -0.3], [-0.9, -0.5], [-1.3, -0.6], [-1.65, -0.65]];
  thumb.forEach(([x, y]) => add(x, y));
  [-0.4, -0.05, 0.28, 0.58].forEach((x, i) => {
    const up = pose === "open" || (pose === "L" && i === 0) || (pose === "rest" && i < 2);
    (up ? [-1, -1.45, -1.75, -2.05] : [-1, -1.35, -1.1, -0.85]).forEach((y) => add(x, y));
  });
  return p;
}

// 18 seconds: summon, power, next, power, next, then the finale
export function demoHands(t, width, height) {
  const s = height * 0.1;
  const beat = t % 18;
  const during = (from, to) => beat >= from && beat < to;
  const finale = during(13, 17);
  const ending = during(17, 17.5);
  const right = finale ? "open" : ending ? "rest" : "L";
  const left = finale || during(2, 2.8) || during(8, 8.8) ? "open" : during(5, 5.5) || during(11, 11.5) || ending ? "fist" : "rest";
  return [hand(width * 0.72, height * 0.75, s, right), hand(width * 0.28, height * 0.72, s, left)];
}
