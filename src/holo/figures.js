// The 3D shapes, as lists of lines. Points are [x, y, z] in a -1..1 box.
// The number of fingers you hold up picks the entry. Edit or reorder freely.

const ring = (sides, y, r = 1, turn = -Math.PI / 2) =>
  Array.from({ length: sides + 1 }, (_, i) => {
    const a = turn + (i / sides) * Math.PI * 2;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });

// Two matching rings joined by posts
function prism(sides, posts = sides, h = 0.75, r = 0.9, turn) {
  const top = ring(sides, -h, r, turn);
  const bottom = ring(sides, h, r, turn);
  const joins = Array.from({ length: posts }, (_, i) => {
    const k = Math.round((i / posts) * sides);
    return [top[k], bottom[k]];
  });
  return [top, bottom, ...joins];
}

const upright = (points) => points.map(([x, , z]) => [x, z, 0]); // face the camera

export const FIGURES = [
  { name: "cylinder", color: "#cfe0ff", lines: prism(40, 4) },
  { name: "circle", color: "#4fd8ff", lines: [upright(ring(48, 0))] },
  { name: "square", color: "#52f2a0", lines: [upright(ring(4, 0, 1.1, -Math.PI / 4))] },
  { name: "triangle prism", color: "#ffd84d", lines: prism(3) },
  { name: "cube", color: "#ff9b4a", lines: prism(4, 4, 0.7, 0.99, Math.PI / 4) },
  { name: "pentagon prism", color: "#ff5fc4", lines: prism(5) },
];

/** Rotate by x, y, z angles, then apply a little perspective. */
export function project(point, rot, cx, cy, size) {
  let [x, y, z] = point;
  let c = Math.cos(rot.x), s = Math.sin(rot.x);
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(rot.y); s = Math.sin(rot.y);
  [x, z] = [x * c + z * s, z * c - x * s];
  c = Math.cos(rot.z); s = Math.sin(rot.z);
  [x, y] = [x * c - y * s, x * s + y * c];
  const depth = 4 / (4 + z);
  return [cx + x * size * depth, cy + y * size * depth];
}
