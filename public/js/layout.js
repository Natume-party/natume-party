export const HOUSE = { x: -5.66, z: -10.18, angle: 0.054 };
export const BENCH = { x: 4.628, z: -6.347 };
export const TREE = { x: 5.17, z: -8.296 };
export const PIER = { x: -0.893, z: 0.345 };
export const FIELD = { x: 0.776, z: -10.426, scale: 1.87, terrace: 0.315 };
export const PAVILION = { x: -10.145, z: -23.55 };
export const POND = { x: -1.286, z: -23.86 };
export const TEA = { x: -2.555, z: -17.356 };
export const MAIL = { x: -4.443, z: -2.146 };
export const SIGN = { x: -1.808, z: -3.051 };
export const GROUND = 0.54;
export const WATER = 0.073;
export const BANK = { width: 0.324, step: 0.178, depth: 0.343 };

export const BOUNDARY = [
  [-10.68, 0.08],
  [-14.48, -1.52],
  [-16.59, -6.3],
  [-17.38, -14.75],
  [-16.563, -22.656],
  [-12.088, -30.226],
  [-8.372, -32.742],
  [-2.683, -33.86],
  [0.427, -32.216],
  [2.468, -29.12],
  [4.503, -24.85],
  [6.998, -18.839],
  [8.462, -14.91],
  [8.175, -11.35],
  [6.847, -8.142],
  [5.613, -5.756],
];
export const MOON = { x: (BOUNDARY[6][0] + BOUNDARY[7][0]) / 2, z: (BOUNDARY[6][1] + BOUNDARY[7][1]) / 2 };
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
