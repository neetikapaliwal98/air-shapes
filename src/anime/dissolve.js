// Turns a character picture into coloured specks, for forming and dissolving.

export function makeSpecks(image) {
  const w = 90;
  const h = Math.max(1, Math.round((w * image.height) / image.width));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(image, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h).data;
  const specks = [];
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 128) continue;
      specks.push({
        u: x / w, v: y / h,
        color: `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`,
        a: Math.random() * Math.PI * 2,
        far: 0.2 + Math.random() * 0.8,
      });
    }
  }
  return specks;
}

/** amount: 0 = in place, 1 = fully scattered */
export function drawSpecks(ctx, specks, x, y, w, h, amount) {
  const size = (w / 36) * (1 - amount * 0.4);
  ctx.globalAlpha = 1 - amount * amount * amount;
  for (const s of specks) {
    const d = amount * s.far * h * 0.8;
    ctx.fillStyle = s.color;
    ctx.fillRect(x + s.u * w + Math.cos(s.a) * d, y + s.v * h + Math.sin(s.a) * d - amount * h * 0.3, size, size);
  }
  ctx.globalAlpha = 1;
}
