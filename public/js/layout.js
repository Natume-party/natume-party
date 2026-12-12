export const HOUSE = { x: -4.82, z: -5.184, angle: 0.054 };
export const BENCH = { x: 4.232, z: -3.235 };
export const TREE = { x: 4.905, z: -5.45 };
export const PIER = { x: -0.893, z: 0.345 };
export const FIELD = { x: 0.896, z: -5.728, scale: 1.87, terrace: 0.315 };
export const GROUND = 0.54;
export const WATER = 0.073;

export const BOUNDARY = [
  [-8.862, 2.316],
  [-12.639, 0.712],
  [-14.683, -5.588],
  [-15.542, -14.54],
  [-14.558, -21.853],
  [-11.723, -27.845],
  [-7.864, -30.627],
  [-2.633, -31.538],
  [1.62, -30.707],
  [3.67, -27.637],
  [5.55, -23.48],
  [7.64, -18.38],
  [9.209, -14.66],
  [9.184, -10.838],
  [7.901, -7.212],
  [5.813, -4.283],
];
const sides = BOUNDARY.map(([x, z], index) => {
  const [u, v] = BOUNDARY[(index + 1) % BOUNDARY.length];
  const length = Math.hypot(u - x, v - z);
  return { x, z, dx: (u - x) / length, dz: (v - z) / length };
});
export function margin(x, z) {
  if (z > 4.3 || z < -45 || x < -28 || x > 22) return -20;
  let min = Infinity;
  for (const edge of sides) min = Math.min(min, (z - edge.z) * edge.dx - (x - edge.x) * edge.dz);
  return min;
}
