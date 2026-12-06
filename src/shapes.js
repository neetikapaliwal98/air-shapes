// Every object you can create lives here. To add a new one, add one entry:
// give it a path of radius `r` centred on (0, 0). The toolbar, drawing and
// grabbing all pick it up automatically.

function polygon(ctx, corners, radiusAt) {
  for (let i = 0; i < corners; i++) {
    const angle = -Math.PI / 2 + (i / corners) * Math.PI * 2;
    const r = radiusAt(i);
    ctx[i ? "lineTo" : "moveTo"](Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
}

export const SHAPES = {
  circle: (ctx, r) => ctx.arc(0, 0, r, 0, Math.PI * 2),
  square: (ctx, r) => ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7),
  triangle: (ctx, r) => polygon(ctx, 3, () => r),
  star: (ctx, r) => polygon(ctx, 10, (i) => (i % 2 ? r * 0.46 : r)),
  heart: (ctx, r) => {
    ctx.moveTo(0, r * 0.9);
    ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.7, -r * 1.2, 0, -r * 0.4);
    ctx.bezierCurveTo(r * 0.7, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.9);
    ctx.closePath();
  },
};

export const COLORS = ["#ff5a5f", "#ffb400", "#22b573", "#2f80ed", "#8e5bd9", "#ffffff"];
