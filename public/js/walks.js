import * as THREE from '../vendor/three.module.js';
import { vec, random, pick, tint } from './blocks.js';
import { HOUSE, FIELD, PIER, PAVILION, TEA, MOON } from './layout.js';

const colors = [0xbabab1, 0xada99b, 0xa7a594, 0xbdb9ad, 0xc5bfae, 0xa8aaa1];
const routes = [
  [
    1.38,
    [
      [HOUSE.x, HOUSE.z + 1.015],
      [-5.58, -7.33],
      [-4.97, -5.931],
      [-3.573, -4.24],
      [-3.094, -2.66],
      [-2.441, -1.764],
      [PIER.x - 0.118, -0.977],
      [PIER.x, PIER.z - 0.707],
    ],
  ],
  [
    1.02,
    [
      [-5.58, -7.33],
      [-2.4, -7.26],
      [FIELD.x, -7.428],
      [2.993, -7.098],
      [3.648, -5.785],
      [4.636, -4.559],
      [5.731, -3.733],
    ],
  ],
  [
    0.895,
    [
      [-2.4, -7.26],
      [-2.534, -10.635],
      [-2.612, -13.4],
      [TEA.x, TEA.z + 1.806],
    ],
  ],
  [
    0.926,
    [
      [-5.58, -7.33],
      [-8.94, -7.492],
      [-11.41, -9.194],
      [-12.08, -12.492],
      [-10.546, -15.797],
      [-8.393, -17.256],
      [TEA.x - 1.81, TEA.z],
    ],
  ],
  [
    0.903,
    [
      [-10.546, -15.797],
      [-11.37, -18.093],
      [-10.375, -20.268],
      [PAVILION.x, PAVILION.z + 1.949],
    ],
  ],
  [
    0.874,
    [
      [TEA.x - 1.281, TEA.z - 1.28],
      [-5.597, -20.112],
      [-6.317, -22.965],
      [-5.5, -25.578],
      [-5.78, -28.298],
      [-6.149, -30.289],
      [MOON.x, MOON.z - 0.528],
    ],
  ],
  [
    0.86,
    [
      [PAVILION.x + 1.72, PAVILION.z],
      [-6.317, -22.965],
    ],
  ],
  [
    0.759,
    [
      [PAVILION.x, PAVILION.z - 1.936],
      [-9.84, -27.297],
      [-8.59, -29.242],
      [-6.149, -30.289],
    ],
  ],
  [
    0.841,
    [
      [TEA.x + 1.827, TEA.z],
      [1.556, -17.734],
      [4.311, -16.139],
      [5.404, -13.712],
      [5.307, -11.19],
      [4.037, -9.108],
      [3.692, -7.742],
      [2.993, -7.098],
    ],
  ],
];

const ribbons = routes.map(([width, points]) => {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => vec(x, 0, z)));
  const distance = curve.getLength();
  const count = Math.round(distance / 0.451);
  return {
    width,
    stones: Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5) / count,
        pos = curve.getPointAt(t),
        dir = curve.getTangentAt(t);
      return { x: pos.x, z: pos.z, dx: dir.x, dz: dir.z, length: distance / count };
    }),
  };
});

export function onPath(x, z, margin) {
  for (const { width, stones } of ribbons)
    for (const tile of stones) {
      const u = x - tile.x,
        v = z - tile.z;
      if (Math.abs(u) > 1.5 + margin || Math.abs(v) > 1.5 + margin) continue;
      if (
        Math.abs(u * tile.dz - v * tile.dx) <= width / 2 + margin &&
        Math.abs(u * tile.dx + v * tile.dz) <= tile.length / 2 + margin
      )
        return true;
    }
  return false;
}

export function pave(blocks) {
  const rng = random(466);
  for (const { width, stones } of ribbons) {
    const n = width > 1.23 ? 3 : 2;
    for (const { x, z, dx, dz, length } of stones) {
      const angle = Math.atan2(dx, dz);
      for (let i = 0; i < n; i++) {
        const d = ((i + 0.5) / n - 0.5) * width;
        blocks.add(
          x + d * dz,
          0.007 + rng() * 0.005,
          z - d * dx,
          width / n - 0.012,
          0.054,
          length - 0.008,
          tint(pick(rng, colors), 0.9 + rng() * 0.15),
          0,
          angle + (rng() - 0.5) * 0.048,
        );
      }
    }
  }
}
