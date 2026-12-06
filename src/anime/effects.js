// A different aura for each character, in the order of the files:
// 1st embers, 2nd petals, 3rd butterflies, 4th energy swirl (then repeats).
// Particles are worked out from the time alone, so there is no state to keep.

export const THEMES = [
  { kind: "ember", rgb: "255,122,42", title: "FLAME" },
  { kind: "petal", rgb: "255,142,194", title: "BLOSSOM" },
  { kind: "butterfly", rgb: "185,140,255", title: "BUTTERFLY" },
  { kind: "swirl", rgb: "255,184,40", title: "WHIRLWIND" },
];

const rand = (i, k) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function ember(ctx, rgb, size) {
  ctx.fillStyle = `rgb(${rgb})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.45, size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  ctx.arc(0, size * 0.25, size * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function petal(ctx, rgb, size) {
  ctx.fillStyle = `rgb(${rgb})`;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size, -size * 0.2, 0, size);
  ctx.quadraticCurveTo(-size, -size * 0.2, 0, -size);
  ctx.fill();
}

function butterfly(ctx, rgb, size, flap) {
  ctx.fillStyle = `rgb(${rgb})`;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * flap, 1);
    ctx.beginPath();
    ctx.ellipse(size * 0.65, -size * 0.35, size * 0.7, size * 0.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(size * 0.45, size * 0.4, size * 0.45, size * 0.35, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#fff";
  ctx.fillRect(-size * 0.07, -size * 0.55, size * 0.14, size * 1.1);
}

// Call with part "back" before the character and "front" after it.
export function drawAura(ctx, theme, cx, bottom, w, h, t, alpha, part) {
  const { kind, rgb } = theme;
  const front = part === "front";
  ctx.save();
  ctx.shadowColor = `rgb(${rgb})`;
  ctx.shadowBlur = 12;

  if (kind === "swirl") {
    // Streaks of light spiralling upwards
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const rise = (t * 0.28 + i / 9) % 1;
      const start = t * 3.2 + i * 2.1;
      const rx = w * (0.62 - rise * 0.16);
      for (let s = 0; s < 14; s++) {
        const a = start + s * 0.12;
        if (Math.sin(a) > 0 !== front) continue;
        const point = (angle, k) => [cx + Math.cos(angle) * rx, bottom - h * (rise + k * 0.004) + Math.sin(angle) * rx * 0.2];
        ctx.strokeStyle = `rgba(${rgb},${alpha * (s / 14) * (1 - rise * 0.7)})`;
        ctx.lineWidth = 1 + (s / 14) * 3;
        ctx.beginPath();
        ctx.moveTo(...point(a, s));
        ctx.lineTo(...point(a + 0.12, s + 1));
        ctx.stroke();
      }
    }
  } else {
    const count = kind === "butterfly" ? 11 : kind === "petal" ? 34 : 46;
    for (let i = 0; i < count; i++) {
      const speed = (kind === "ember" ? 0.35 : kind === "petal" ? 0.16 : 0.07) * (0.7 + rand(i, 1) * 0.6);
      const life = (t * speed + rand(i, 2)) % 1;
      const angle = rand(i, 3) * Math.PI * 2 + t * (kind === "ember" ? 0.5 : 0.9);
      if (Math.sin(angle) > 0 !== front) continue;
      const radius = w * (0.34 + rand(i, 4) * 0.34);
      const level = kind === "petal" ? 1 - life : life; // petals fall, the rest rise
      const x = cx + Math.cos(angle) * radius + Math.sin(t * 2 + i) * 6;
      const y = bottom - level * h * 1.05 + Math.sin(angle) * radius * 0.2;
      const size = h * (kind === "butterfly" ? 0.028 : kind === "petal" ? 0.016 : 0.013) * (0.6 + rand(i, 5) * 0.8);
      ctx.save();
      ctx.globalAlpha = alpha * Math.min(1, Math.sin(life * Math.PI) * 2.5);
      ctx.translate(x, y);
      if (kind === "ember") ember(ctx, rgb, size * (1 - life * 0.5));
      else if (kind === "petal") {
        ctx.rotate(t * 2 + i);
        petal(ctx, rgb, size);
      } else {
        ctx.rotate(Math.sin(t + i) * 0.35);
        butterfly(ctx, rgb, size, 0.25 + Math.abs(Math.sin(t * 9 + i * 1.7)) * 0.75);
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

// A magic circle that draws itself on the floor, with a beam of light.
// progress goes 0 to 1 while the character forms.
export function drawEntrance(ctx, theme, cx, bottom, w, h, progress, t, part) {
  if (progress >= 1) return;
  const fade = Math.min(1, (1 - progress) * 3);
  const drawn = Math.min(1, progress * 2);
  const r = w * 0.85;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  if (part === "front") {
    const beam = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    beam.addColorStop(0, `rgba(${theme.rgb},0)`);
    beam.addColorStop(0.5, `rgba(${theme.rgb},${0.7 * Math.sin(progress * Math.PI)})`);
    beam.addColorStop(1, `rgba(${theme.rgb},0)`);
    ctx.fillStyle = beam;
    const top = bottom - h * 1.35 * Math.min(1, progress * 2.5);
    ctx.fillRect(cx - w / 2, top, w, bottom - top);
  } else {
    ctx.translate(cx, bottom);
    ctx.scale(1, 0.24);
    ctx.rotate(t * 1.5);
    ctx.strokeStyle = `rgba(${theme.rgb},${fade})`;
    ctx.shadowColor = `rgb(${theme.rgb})`;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 4;
    for (const size of [1, 0.82, 0.45]) {
      ctx.beginPath();
      ctx.arc(0, 0, r * size, 0, Math.PI * 2 * drawn);
      ctx.stroke();
    }
    ctx.beginPath(); // six-pointed star: two triangles
    for (const turn of [0, Math.PI]) {
      for (let i = 0; i <= 3 * drawn; i++) {
        const a = turn + (i / 3) * Math.PI * 2;
        ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
      }
    }
    for (let i = 0; i < 24 * drawn; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
      ctx.lineTo(Math.cos(a + 0.06) * r * 0.96, Math.sin(a + 0.06) * r * 0.96);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Title card. Shows the file name too, unless it is just "image3".
export function drawNameCard(ctx, theme, name, cx, cy, h, alpha) {
  const own = /^(image|img|photo)?[\s_-]*\d*$/i.test(name) ? "" : name.replace(/[-_]/g, " ").toUpperCase();
  const title = own || theme.title;
  const size = Math.max(16, h * 0.05);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.letterSpacing = `${size * 0.2}px`;
  const width = ctx.measureText(title).width + size * 2;
  ctx.fillStyle = "rgba(10,8,18,0.7)";
  ctx.fillRect(cx - width / 2, cy - size, width, size * 2);
  ctx.fillStyle = `rgb(${theme.rgb})`;
  ctx.fillRect(cx - width / 2, cy + size - 3, width, 3);
  ctx.fillStyle = "#fff";
  ctx.fillText(title, cx + size * 0.1, cy);
  ctx.restore();
}

// The power move: a flash, a shock wave, then a burst across the whole screen.
export function drawPower(ctx, theme, cx, cy, width, height, age) {
  const { kind, rgb } = theme;
  const fade = Math.max(0, Math.min(1, (1.8 - age) * 1.6));
  const reach = Math.hypot(width, height) * 0.6;
  ctx.save();
  if (age < 0.25) {
    ctx.fillStyle = `rgba(${rgb},${0.45 * (1 - age / 0.25)})`;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.strokeStyle = `rgba(${rgb},${Math.max(0, 1 - age * 1.4)})`;
  ctx.lineWidth = 14 * Math.max(0.1, 1 - age);
  ctx.beginPath();
  ctx.arc(cx, cy, age * reach * 1.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowColor = `rgb(${rgb})`;
  ctx.shadowBlur = kind === "swirl" ? 14 : 0; // glow on 100+ particles would stutter

  if (kind === "swirl") {
    // Jagged bolts that change shape many times a second
    const flicker = Math.floor(age * 18);
    ctx.lineCap = ctx.lineJoin = "round";
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + age * 1.5;
      const length = reach * Math.min(1, age * 3) * (0.5 + rand(i, flicker) * 0.5);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 1; s <= 8; s++) {
        const bend = (rand(i * 13 + s, flicker) - 0.5) * 70;
        ctx.lineTo(cx + Math.cos(a) * (length * s) / 8 - Math.sin(a) * bend, cy + Math.sin(a) * (length * s) / 8 + Math.cos(a) * bend);
      }
      ctx.strokeStyle = `rgba(${rgb},${fade})`;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${fade})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else {
    const count = kind === "butterfly" ? 55 : 130;
    for (let i = 0; i < count; i++) {
      const life = age - rand(i, 7) * 0.5; // they leave one after another
      if (life <= 0) continue;
      const a = rand(i, 3) * Math.PI * 2 + life * (kind === "petal" ? 1.4 : 0.25);
      const d = reach * (1 - Math.exp(-life * (0.6 + rand(i, 4) * 1.8)));
      const size = height * (kind === "butterfly" ? 0.03 : 0.022) * (0.5 + rand(i, 5));
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
      if (kind === "ember") {
        ctx.rotate(a + Math.PI / 2);
        ember(ctx, rgb, size * 1.3);
      } else if (kind === "petal") {
        ctx.rotate(life * 5 + i);
        petal(ctx, rgb, size);
      } else {
        ctx.rotate(a + Math.PI / 2);
        butterfly(ctx, rgb, size, 0.25 + Math.abs(Math.sin(life * 18 + i)) * 0.75);
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
