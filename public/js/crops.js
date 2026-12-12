import { TAU, vec } from './blocks.js';
import { Flora, revolve } from './flora.js';

function cabbage(f, full) {
  f.stem(vec(0, -0.105, 0), vec(0, 0.104, 0), 0.028, 0.063, 0xc3d88b);
  const count = full ? 13 : 7;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1),
      a = i * 2.4,
      u = Math.cos(a),
      v = Math.sin(a);
    const length = 0.14 - 0.11 * t,
      h = 0.13 + 0.109 * t + 0.006 * Math.sin(3.71 * i),
      width = 0.076 - 0.046 * t;
    const blade = t < 0.36 ? 0x478343 : t < 0.72 ? 0x81ad3e : 0xbacf59;
    const row = (r, y, w, fold, rib, wing, light) => {
      const point = (side, lift, color) => {
        const reach = r - 0.203 * Math.abs(side);
        return f.vertex(u * reach - v * side, y + lift, v * reach + u * side, color, light);
      };
      return [
        point(-w, fold, blade),
        point(-w * 0.37, 0, wing),
        point(0, 0.005, rib),
        point(w * 0.37, 0, wing),
        point(w, fold, blade),
      ];
    };
    const sections = [
      row(0.003, -0.025, 0.015, 0.002, 0xd9dfad, 0xc3d88b, 0.78),
      row(length * 0.46, h * 0.47, width * 0.49, 0.009, 0xf2edbc, 0xd4de85, 0.98),
      row(length * 0.82, h * 0.78, width, 0.014, 0xc5d47d, blade, 1),
      row(length, h, width * 0.74, -0.017, blade, blade, 1.17),
    ];
    for (let k = 1; k < sections.length; k++) {
      const p = sections[k - 1],
        q = sections[k];
      for (let j = 0; j < p.length - 1; j++) f.quad(p[j], p[j + 1], q[j + 1], q[j]);
    }
  }
}

const shoulder = [
  [-2, 0.5, 0.52],
  [-0.05, 1, 0.87],
  [0.68, 0.89, 1.08],
  [1, 0.44, 1.34],
];
function carrot(f, full) {
  if (full) revolve(f, 0, 0, 0, 0.065, 0xf5842b, shoulder);
  else f.stem(vec(0, -0.11, 0), vec(0, 0.073, 0), 0.022, 0.032, 0xb3c261);
  for (let i = 0; i < (full ? 6 : 4); i++) {
    const a = 2.4 * i,
      u = Math.cos(a),
      v = Math.sin(a);
    const span = 0.109 - i * 0.014,
      h = 0.181 + i * 0.026;
    const leaf = [0x568d35, 0x87a93f, 0x649737][i % 3];
    const base = vec(0, 0.055, 0),
      tip = vec(u * span, base.y + h, v * span);
    f.stem(base, tip, 0.015, 0.006, 0x799e44);
    for (let j = 0; j < 3; j++) {
      const fork = base.clone().lerp(tip, 0.33 + j * 0.204);
      for (const side of [-1, 1]) {
        f.leaf(fork.x, fork.y, fork.z, a + side * 0.93, 0.081 - 0.013 * j, 0.053, 0.032, 0.018, leaf);
      }
    }
    f.leaf(tip.x, tip.y, tip.z, a, 0.042, 0.057, 0.033, 0.017, leaf);
  }
}

const berry = [
  [-0.92, 0.42, 0.58],
  [-0.43, 0.92, 0.79],
  [0.26, 1, 1.03],
  [0.78, 0.69, 1.16],
  [0.84, 0.24, 0.99],
];
function tomato(f, full) {
  const base = vec(0, -0.11, 0),
    crown = vec(0.02, 0.47, -0.004);
  const branch = (ratio) => base.clone().lerp(crown, ratio);
  f.stem(base, crown, 0.028, 0.011, 0x527631);
  for (let i = 0; i < 6; i++) {
    const a = 2.4 * i,
      leaf = i % 2 ? 0x619636 : 0x477f40;
    const node = branch(0.346 + i * 0.129);
    const end = node.clone().add(vec(Math.cos(a) * 0.079, 0.034, Math.sin(a) * 0.079));
    f.stem(node, end, 0.014, 0.007, 0x6b8d37);
    const fork = node.clone().lerp(end, 0.74);
    for (const side of [-1, 1]) {
      f.leaf(node.x, node.y, node.z, a + side * 1.49, 0.077, 0.018, 0.047, 0.023, leaf);
      f.leaf(fork.x, fork.y, fork.z, a + side * 0.97, 0.087, -0.011, 0.056, 0.025, leaf);
    }
    f.leaf(end.x, end.y, end.z, a, 0.061, 0.009, 0.063, 0.026, leaf);
  }
  for (let i = 0; i < 4; i++) {
    const blossom = i === 3;
    if (!full && !blossom) continue;
    const a = 2.4 * i + 1.21;
    const node = branch(0.518 + i * 0.135);
    const x = node.x + Math.cos(a) * 0.092,
      z = node.z + Math.sin(a) * 0.092;
    const y = node.y - 0.032;
    const r = 0.054 - 0.005 * i;
    f.stem(node, vec(x, y, z), 0.013, 0.008, 0x648039);
    if (!blossom) revolve(f, x, y - r * 0.82, z, r, [0xdc3f25, 0xec5323, 0xe34428][i], berry);
    for (let j = 0; j < 5; j++) {
      const angle = (j * TAU) / 5;
      f.leaf(
        x,
        y,
        z,
        angle,
        0.034,
        blossom ? 0.018 : -0.004,
        blossom ? 0.023 : 0.016,
        0.008,
        blossom ? 0xffcd43 : 0x67852d,
      );
    }
  }
}

export function cropModels() {
  return [cabbage, carrot, tomato].map((draw) => {
    const young = new Flora(),
      full = new Flora();
    draw(young, false);
    draw(full, true);
    return { young: young.mesh(true), full: full.mesh(true) };
  });
}
