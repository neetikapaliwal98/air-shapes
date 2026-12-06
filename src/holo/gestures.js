// Hand landmarks in, shape / size / spin out. No camera or drawing here.
// First hand seen = "shape hand". The other = "control hand".

import { FIGURES } from "./figures.js";

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const toward = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const handSize = (p) => Math.max(1, dist(p[0], p[9]));

export function countFingers(p) {
  const long = [[8, 6], [12, 10], [16, 14], [20, 18]].filter(([tip, joint]) => dist(p[tip], p[0]) > dist(p[joint], p[0]) * 1.12).length;
  const thumb = dist(p[4], p[17]) > dist(p[3], p[17]) * 1.12 && dist(p[4], p[5]) > handSize(p) * 0.55;
  return long + (thumb ? 1 : 0);
}

export function createHologram() {
  const state = { visible: false, figure: 4, x: 0, y: 0, size: 100, rot: { x: -0.4, y: 0.6, z: 0 }, lead: null, control: null };
  const spin = { x: 0, y: 0 };
  let vx = 0, vy = 0;
  let wanted = 100, roll = 0;
  let pending = null, pendingFor = 0;
  let lastLead = null, lastControl = null; // palm positions from the previous frame
  let lastTip = null, lastTwist = null;
  let missing = 0;

  /** @param hands array of 21-point hands in canvas pixels. @param dt seconds */
  function update(hands, dt, height) {
    // Keep each role on the same physical hand: the nearest one to last time
    const rest = [...hands];
    const take = (previous) => {
      if (!rest.length) return null;
      if (!previous) return rest.shift();
      rest.sort((a, b) => dist(a[9], previous) - dist(b[9], previous));
      return dist(rest[0][9], previous) < handSize(rest[0]) * 3 ? rest.shift() : null;
    };
    let lead = lastLead ? take(lastLead) : null;
    const control = lastControl ? take(lastControl) : null;
    if (!lead && !lastLead) lead = take(null);
    const other = control ?? (lead ? take(null) : null);
    state.lead = lead;
    state.control = other;

    if (lead) {
      missing = 0;
      lastLead = lead[9];
      // A new finger count must hold briefly, so the shape doesn't flicker
      const count = Math.min(FIGURES.length - 1, countFingers(lead));
      if (count !== pending) { pending = count; pendingFor = 0; }
      pendingFor += dt;
      if (!state.visible || pendingFor > 0.2) state.figure = count;

      // Float above the hand on a spring
      const target = { x: lead[9].x, y: lead[9].y - handSize(lead) * 2 };
      if (!state.visible) Object.assign(state, target, { visible: true });
      vx += ((target.x - state.x) * 60 - vx * 11) * dt;
      vy += ((target.y - state.y) * 60 - vy * 11) * dt;
      state.x += vx * dt;
      state.y += vy * dt;
    } else {
      missing += dt;
      if (missing > 0.5) { state.visible = false; lastLead = null; vx = vy = 0; }
    }

    if (other) {
      lastControl = other[9];
      const s = handSize(other);
      // Pinched = small, wide open = big
      const open = clamp((dist(other[4], other[8]) / s - 0.2) / 1.2, 0, 1);
      wanted = height * (0.05 + 0.28 * open);

      // Flick: the index tip moving fast relative to the palm
      const tip = { x: (other[8].x - other[9].x) / s, y: (other[8].y - other[9].y) / s };
      const twist = Math.atan2(other[9].y - other[0].y, other[9].x - other[0].x);
      if (lastTip) {
        const fx = (tip.x - lastTip.x) / dt, fy = (tip.y - lastTip.y) / dt;
        if (Math.hypot(fx, fy) > 5) { spin.y = clamp(spin.y + fx * 0.12, -9, 9); spin.x = clamp(spin.x - fy * 0.12, -9, 9); }
      }
      // Twisting the wrist rolls the shape
      if (lastTwist !== null) {
        const turn = angleDiff(twist, lastTwist);
        if (Math.abs(turn) < 0.6) roll += turn * 1.5;
      }
      lastTip = tip;
      lastTwist = twist;
    } else {
      lastControl = null;
      lastTip = lastTwist = null;
    }

    state.size = toward(state.size, wanted, 8, dt);
    spin.x *= Math.exp(-1.2 * dt);
    spin.y *= Math.exp(-1.2 * dt);
    state.rot.x += spin.x * dt;
    state.rot.y += (spin.y + 0.5) * dt; // always turning a little
    state.rot.z = toward(state.rot.z, roll, 10, dt);
    return state;
  }

  return { state, update };
}
