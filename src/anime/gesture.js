// Reads the hands and decides when a character appears, vanishes or changes.

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const handSize = (p) => Math.max(1, dist(p[0], p[9]));

const extended = (p, tip, joint) => dist(p[tip], p[0]) > dist(p[joint], p[0]) * 1.12;

/** "L" = thumb and index out, other three folded. "fist" = everything folded. */
export function readPose(p) {
  const index = extended(p, 8, 6);
  const others = [[12, 10], [16, 14], [20, 18]].filter(([t, j]) => extended(p, t, j)).length;
  const thumbOut = dist(p[4], p[5]) > handSize(p) * 0.7;
  if (index && thumbOut && others === 0) return "L";
  if (!index && others === 0 && !thumbOut) return "fist";
  return "other";
}

const APPEAR_AFTER = 0.2; // s an L must be held
const VANISH_AFTER = 0.5; // s without the L before the character leaves
const SWIPE = 7; // hand sizes per second that counts as "moved it away"
export const FADE = 0.7; // s to form or dissolve

export function createSummoner(count) {
  const s = { phase: "hidden", progress: 0, index: 0, hand: null };
  let held = 0, lost = 0, cooldown = 0, fistFor = 0, last = null;
  let still = 0, speed = 0; // the camera is slower than the screen, so measure between real movements

  const dismiss = () => { s.phase = "vanishing"; s.progress = 0; held = 0; };

  s.reset = () => {
    s.phase = "hidden";
    s.progress = 0;
    held = 0;
    cooldown = 0.5;
  };

  s.update = (hands, dt) => {
    const poses = hands.map(readPose);
    // Stay with the same L hand: the one nearest to last frame
    const candidates = hands.filter((_, i) => poses[i] === "L");
    if (last) candidates.sort((a, b) => dist(a[5], last) - dist(b[5], last));
    const l = candidates[0] ?? null;
    still += dt;
    if (!l) { last = null; speed = 0; }
    else if (!last) { last = { ...l[5] }; still = 0; speed = 0; }
    else if (dist(l[5], last) > 0.5 || still > 0.1) {
      speed = dist(l[5], last) / Math.max(still, 1 / 30) / handSize(l);
      last = { ...l[5] };
      still = 0;
    }
    if (l) s.hand = l; // keep the last position so it can dissolve in place

    // A fist must last a moment, so a passing curl of the fingers is ignored
    const before = fistFor;
    fistFor = poses.includes("fist") ? fistFor + dt : 0;
    const newFist = before < 0.12 && fistFor >= 0.12;
    cooldown = Math.max(0, cooldown - dt);

    if (s.phase === "hidden") {
      held = l && !cooldown && speed < SWIPE / 2 ? held + dt : 0;
      if (held >= APPEAR_AFTER) { s.phase = "appearing"; s.progress = 0; lost = 0; }
    } else if (s.phase === "vanishing") {
      s.progress += dt / FADE;
      if (s.progress >= 1) {
        s.phase = "hidden";
        s.index = (s.index + 1) % count; // next one is waiting
        held = 0;
        cooldown = 0.25;
      }
    } else {
      if (s.phase === "appearing") {
        s.progress += dt / FADE;
        if (s.progress >= 1) { s.phase = "shown"; s.progress = 0; }
      }
      lost = l ? 0 : lost + dt;
      if (newFist || speed > SWIPE || lost > VANISH_AFTER) dismiss();
    }
    return s;
  };
  return s;
}
