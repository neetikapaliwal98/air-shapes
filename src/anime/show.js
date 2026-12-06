// The two open-palm moves:
//   power  - a character is out and you open your other palm
//   finale - both palms open; everyone appears until you make a fist
import { handSize, readPose } from "./gesture.js";

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** All four fingers straight and the thumb out. */
export function isOpen(p) {
  const fingers = [[8, 6], [12, 10], [16, 14], [20, 18]];
  return fingers.every(([tip, joint]) => dist(p[tip], p[0]) > dist(p[joint], p[0]) * 1.12) && dist(p[4], p[5]) > handSize(p) * 0.6;
}

export const POWER_TIME = 1.8; // seconds

export function createShow() {
  const s = { finale: null, power: null }; // seconds since each began, or null
  let both = 0, one = 0, fist = 0, armed = false, rest = 0;

  s.update = (hands, characterOut, dt) => {
    const open = hands.filter(isOpen).length;
    if (s.power !== null && (s.power += dt) > POWER_TIME) s.power = null;
    rest = Math.max(0, rest - dt);

    if (s.finale !== null) {
      s.finale += dt;
      fist = hands.some((h) => readPose(h) === "fist") ? fist + dt : 0;
      if (fist > 0.12) {
        s.finale = null;
        rest = 1;
        both = 0;
      }
      return s;
    }

    both = open >= 2 && !rest ? both + dt : 0;
    if (both > 0.6) {
      s.finale = 0;
      s.power = null;
      fist = 0;
      return s;
    }

    // The palm has to open while the character is out, not already be open
    if (!characterOut) armed = false;
    else if (open === 0) armed = true;
    one = characterOut && armed && open === 1 ? one + dt : 0;
    if (one > 0.2 && s.power === null) {
      s.power = 0;
      armed = false;
    }
    return s;
  };
  return s;
}
