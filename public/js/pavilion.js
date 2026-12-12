import * as THREE from '../vendor/three.module.js';
import { Blocks, group, lantern, pick, random, shade, target, tint, vec } from './blocks.js';

const walnut = 0x5c4033,
  cedar = 0x896044,
  lacquer = 0x70412d,
  bronze = 0xb58a50;
const tiles = [0x4b5761, 0x566670, 0x47515a, 0x4e5d68, 0x42515b];
const frost = 0xeff5f7;
const column = 1.33;
const radius = 2.12;

function roofHeight(r, u) {
  return 2.63 + 1.116 * Math.max(0, 1 - r / radius) ** 1.72 + 0.411 * (u / radius) ** 4;
}

function roofFace(b, snow, rng, place, point) {
  const count = 12,
    step = radius / count;
  for (let i = 1; i <= count; i++) {
    const r = i * step;
    const rise = roofHeight(r - step * 0.5, 0) - roofHeight(r + step * 0.5, 0);
    const pitch = Math.atan2(rise, step);
    const run = Math.hypot(step, rise) + 0.042;
    for (let j = 1 - i; j < i; j++) {
      const u = j * step,
        y = roofHeight(r, u);
      const slate = pick(rng, tiles);
      place(b, u, y, r, step + 0.004, 0.105, run, slate, pitch);
      place(b, u, y + 0.059, r, 0.055, 0.055, run, tint(slate, 1.28), pitch);
      place(snow, u, y + 0.103, r, step + 0.006, 0.042, run, frost, pitch);
      if (i !== count) continue;
      place(b, u, y - 0.042, r + 0.074, step + 0.001, 0.118, 0.079, 0x384552, 0);
      place(b, u, y - 0.123, r + 0.014, step + 0.002, 0.085, 0.135, walnut, 0);
      place(b, u, y - 0.157, r - 0.231, 0.061, 0.091, 0.553, cedar, 0.11);
    }
    const prev = (i - 1) * step;
    const a = point(prev, roofHeight(prev, prev) + 0.05, prev);
    const c = point(r, roofHeight(r, r) + 0.05, r);
    b.beam(a, c, 0.249, 0.249, 0x3d4951);
    b.beam(a.clone().setY(a.y - 0.169), c.clone().setY(c.y - 0.169), 0.213, 0.209, walnut);
    a.y += 0.133;
    c.y += 0.133;
    b.beam(a, c, 0.115, 0.112, 0x63727a);
    a.y += 0.075;
    c.y += 0.075;
    snow.beam(a, c, 0.156, 0.13, frost);
  }
  place(b, radius, 3.237, radius, 0.178, 0.18, 0.178, 0x344453, 0);
  place(b, radius + 0.069, 3.348, radius + 0.069, 0.109, 0.136, 0.109, 0x52616a, 0);
  place(snow, radius + 0.069, 3.43, radius + 0.069, 0.125, 0.041, 0.124, frost, 0);
}

function frame(b, snow, place, facing) {
  for (const [y, w, h, c] of [
    [0.36, 0.266, 0.182, 0x898881],
    [0.46, 0.221, 0.082, 0xb9b7ab],
    [1.36, 0.164, 1.796, walnut],
    [2.127, 0.216, 0.092, cedar],
    [2.227, 0.344, 0.113, lacquer],
    [2.341, 0.424, 0.115, cedar],
    [2.466, 0.524, 0.139, walnut],
    [2.575, 0.62, 0.085, cedar],
  ])
    place(b, column, y, column, w, h, w, c, 0);
  place(b, 0, 2.34, column, 2.49, 0.193, 0.135, walnut, 0);
  place(b, 0, 2.365, column + 0.073, 2.27, 0.077, 0.025, 0x536d64, 0);
  place(b, 0, 2.339, column + 0.09, 0.116, 0.109, 0.029, bronze, 0);
  place(b, 0, 2.606, 1.611, 3.472, 0.143, 0.153, lacquer, 0);
  place(b, column, 2.687, column, 0.246, 0.228, 0.246, walnut, 0);
  place(b, column, 2.806, column, 0.313, 0.127, 0.313, cedar, 0);
  for (const sign of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      place(b, sign * (1.176 - 0.13 * k), 2.031 + 0.087 * k, column, 0.193, 0.096, 0.096, cedar, 0);
      place(b, sign * column, 2.31 + 0.083 * k, 1.491 + 0.133 * k, 0.103, 0.141, 0.238, cedar, 0);
    }
  }
  if (facing === 1) {
    place(b, 0, 0.049, 2.064, 1.792, 0.106, 0.291, 0xbab7aa, 0);
    place(b, 0, 0.102, 1.848, 1.642, 0.204, 0.248, 0xa19e94, 0);
    return;
  }
  const seatWidth = facing === -1 ? 2.092 : 2.604;
  place(b, 0, 0.718, column - 0.093, seatWidth, 0.093, 0.38, cedar, 0);
  place(b, 0, 0.638, column - 0.079, seatWidth - 0.045, 0.082, 0.226, walnut, 0);
  place(b, 0, 1.161, column + 0.144, 2.707, 0.088, 0.14, cedar, 0);
  for (let i = -3; i <= 3; i++) {
    place(b, i * 0.381, 0.948, column + 0.056, 0.049, 0.429, 0.061, walnut, 0.376);
    if (i % 2 === 0) place(b, i * 0.381, 0.467, column - 0.106, 0.106, 0.407, 0.198, lacquer, 0);
  }
  place(snow, 0, 1.215, column + 0.149, 2.7, 0.039, 0.143, frost, 0);
}

function goTable(b) {
  b.add(0, 0.607, 0, 0.398, 0.689, 0.398, 0x93928a);
  b.add(0, 0.881, 0, 0.786, 0.121, 0.786, 0xb1aca2);
  b.add(0, 0.981, 0, 0.712, 0.082, 0.712, 0xbd8b58);
  for (let i = -4; i <= 4; i++) {
    b.add(i * 0.076, 1.022, 0, 0.008, 0.004, 0.616, 0x563629);
    b.add(0, 1.022, i * 0.076, 0.616, 0.004, 0.008, 0x563629);
  }
  const moves = [
    [-2, -2],
    [2, 2],
    [-1, 1],
    [2, -2],
    [1, -1],
    [0, -2],
    [-2, 1],
    [-2, 2],
    [1, 0],
    [2, -1],
    [-1, -2],
  ];
  moves.forEach(([x, z], i) =>
    b.add(x * 0.076, 1.038, z * 0.076, 0.059, 0.029, 0.059, i % 2 ? 0xeae6dc : 0x242d2f),
  );
  for (const s of [-1, 1]) {
    b.add(0.801 * s, 0.491, 0, 0.297, 0.415, 0.297, 0x8f8c7f);
    b.add(0.801 * s, 0.697, 0, 0.392, 0.104, 0.392, 0xc5bcae);
  }
}

export function pavilion(parent, x, z) {
  const root = group(parent, x, 0, z);
  const rng = random(2136),
    b = new Blocks(),
    snow = new Blocks();
  b.add(0, 0.103, 0, 3.436, 0.22, 3.436, 0x88877f);
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++)
      b.add(i * 0.506, 0.246, j * 0.506, 0.502, 0.092, 0.502, tint(0xbab8ac, 0.832 + 0.146 * rng()));
  for (const [cos, sin] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    const point = (u, y, v) => vec(u * cos + v * sin, y, v * cos - u * sin);
    const place = (batch, u, y, v, w, h, d, color, pitch) => {
      const p = point(u, y, v);
      batch.add(p.x, y, p.z, sin ? d : w, h, sin ? w : d, color, pitch * cos, 0, -pitch * sin);
    };
    frame(b, snow, place, cos);
    roofFace(b, snow, rng, place, point);
  }
  b.add(0, 3.741, 0, 0.443, 0.155, 0.443, 0x3a474e);
  b.add(0, 3.862, 0, 0.321, 0.107, 0.321, 0x71808a);
  b.add(0, 3.94, 0, 0.212, 0.074, 0.212, bronze);
  b.add(0, 4.034, 0, 0.246, 0.147, 0.246, 0x3c5256);
  b.add(0, 4.158, 0, 0.079, 0.131, 0.079, bronze);
  goTable(b);
  shade(root, 0, 0.292, 0, 3.517, 3.517, 0.489);
  const paper = new THREE.MeshBasicMaterial({ color: 0xffe7bf });
  const glow = [-0.92, 0.92].map((u) => {
    b.add(u, 2.288, 1.546, 0.024, 0.524, 0.024, walnut);
    b.add(u, 1.619, 1.546, 0.043, 0.116, 0.043, 0xac4428);
    return lantern(root, b, u, 1.856, 1.546, 0.551, paper);
  });
  b.build(root);
  const cap = snow.build(root, undefined, false);
  cap.visible = false;
  const warm = new THREE.PointLight(0xffb76c, 0, 5.65, 1.9);
  warm.position.set(0, 1.972, 0.709);
  root.add(warm);
  const daylight = new THREE.Color(0xffe7bf),
    evening = new THREE.Color(0xffbd68);
  return {
    root,
    hit: target(root, 'rest', '茶亭 · 静赏', 0, 1.591, 0, 3.411, 3.134, 3.411),
    season(s) {
      cap.visible = s === 'winter';
    },
    update(night) {
      paper.color.copy(daylight).lerp(evening, night);
      warm.intensity = 0.286 + 5.48 * night;
      for (const light of glow) light.material.opacity = 0.184 + night * 0.602;
    },
  };
}
