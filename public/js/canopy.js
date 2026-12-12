import { vec, TAU } from './blocks.js';
import { Flora } from './flora.js';

const fan = [0.56, 0.884, 1, 0.828, 1, 0.867, 0.54];
const maple = [0.613, 0.428, 0.937, 0.642, 1.09, 0.659, 0.899, 0.438, 0.574];

function spray(shape, spread) {
  const batch = new Flora(),
    base = vec(0, 0, 0);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.126;
    const branch = vec(Math.cos(a) * 0.328, 0.123 * i - 0.064, Math.sin(a) * 0.328);
    batch.stem(base, branch, 0.029, 0.012, 0x9a8568);
    for (let j = 0; j < 3; j++) {
      const node = branch.clone().multiplyScalar(0.414 + j * 0.293);
      const root = batch.vertex(node.x, node.y, node.z, 0xc9ba92);
      const dir = a + [1.017, -1.19, 0.285][j];
      const size = 0.423 + 0.074 * Math.sin(a + 2.3 * j);
      const tilt = 0.468 * Math.cos(2.04 * j + 1.721 * i);
      let last;
      for (let k = 0; k < shape.length; k++) {
        const t = (2 * k) / (shape.length - 1) - 1;
        const angle = dir + t * spread;
        const r = size * shape[k];
        const lift = r * (tilt + 0.224 * t * t + 0.085 * Math.sin(a + 3.2 * k));
        const tone = 0.764 + 0.106 * i + 0.101 * Math.cos(3.2 * k + dir);
        const tip = batch.vertex(
          node.x + r * Math.cos(angle),
          node.y + lift,
          node.z + r * Math.sin(angle),
          k % 2 ? 0xffefda : 0xffffff,
          tone,
        );
        if (k) batch.triangle(root, tip, last);
        last = tip;
      }
    }
  }
  return batch.geometry();
}

function needles() {
  const batch = new Flora();
  for (let i = 0; i < 15; i++) {
    const a = (i * TAU) / 5 + Math.floor(i / 5) * 0.723;
    const s = 0.636 - 0.161 * Math.floor(i / 5);
    const d = -0.12 + i * 0.031;
    const root = batch.vertex(0, -0.092, 0, 0x8d9e8f);
    const point = (angle, r, y, color) => batch.vertex(Math.cos(angle) * r, y, Math.sin(angle) * r, color);
    const l = point(a + 0.541, 0.68 * s, d + 0.072, 0xbfd4ca);
    const r = point(a - 0.541, 0.68 * s, d + 0.072, 0xc9d4b9);
    const tip = point(a, s, d, 0xf5ffe5);
    const top = point(a, 0.71 * s, d + 0.179, 0xf3ffe4);
    batch.quad(root, l, tip, top);
    batch.quad(root, top, tip, r);
  }
  return batch.geometry();
}

export const ginkgoLeaves = spray(fan, 0.726);
export const mapleLeaves = spray(maple, 1.361);
export const pineNeedles = needles();
