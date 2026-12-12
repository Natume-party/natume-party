import { HOUSE } from './layout.js';
import * as THREE from '../vendor/three.module.js';
import { Blocks, box, group, halo, lantern, lattice, pick, random, shade, target, tint, vec } from './blocks.js';

const beam = 0x634332,
  timber = 0x866046,
  dark = 0x42312a;
const plaster = 0xf3eee1;
const stone = [0xbbb8ad, 0xb0aba3, 0xaaa9a5, 0xccc5b9];
const tile = [0x485765, 0x4a5360, 0x555e68, 0x47515a, 0x53606b];
const rng = random(513);
const tiled = () => pick(rng, tile);
const masonry = () => pick(rng, stone);

function roof(b, snow, x, y, z, width, depth, rise, eaveLift) {
  const cols = Math.ceil(width / 0.145),
    rows = Math.ceil(depth / 0.24);
  const moss = random(388 + cols);
  const dx = width / cols,
    dz = depth / rows;
  for (let i = 0; i < cols; i++) {
    const u = (i + 0.5) * dx - width / 2;
    const lift = eaveLift * Math.pow(Math.abs((u * 2) / width), 4);
    for (const side of [-1, 1]) {
      for (let k = 0; k < rows; k++) {
        const at = (k + 0.5) / rows;
        const slope = side * Math.atan((rise * (1.4 - 0.8 * at)) / depth);
        const h = y + lift + rise * (1 - at) * (1 - 0.4 * at);
        const p = z + side * at * depth;
        const len = dz / Math.cos(slope) + 0.052;
        b.add(x + u, h, p, dx + 0.006, 0.094, len, tiled(), slope);
        b.add(x + u - dx * 0.45, h + 0.056, p, dx * 0.32, 0.064, len, tint(tiled(), 1.22), slope);
        snow.add(x + u, h + 0.101, p, dx + 0.006, 0.045, len, 0xf5f9fe, slope);
        const damp = k === rows - 1 || k === 0 || Math.abs(u) > width * 0.372;
        if (moss() < (damp ? 0.174 : 0.012)) {
          for (let j = 0; j < 4; j++) {
            const offset = (moss() - 0.5) * dz;
            const color = pick(moss, [0x778041, 0x596637, 0x47563c, 0x757448]);
            b.add(
              x + u + (moss() - 0.5) * dx * 0.65,
              h + 0.061 - offset * Math.tan(slope),
              p + offset,
              0.036 + moss() * 0.05,
              0.033,
              0.042 + moss() * 0.055,
              color,
              slope,
            );
          }
        }
      }
      const h = y + lift;
      b.add(x + u, h - 0.043, z + side * (depth - 0.034), dx + 0.001, 0.11, 0.085, tiled());
      b.add(x + u, h - 0.137, z + side * (depth - 0.119), dx + 0.006, 0.096, 0.09, dark);
      if (i % 2 === 0) b.add(x + u, h - 0.186, z + side * (depth - 0.32), 0.092, 0.088, 0.46, timber, side * 0.08);
    }
    b.add(x + u, y + rise + 0.11 + lift * 1.3, z, dx + 0.005, 0.18, 0.21, tiled());
    b.add(x + u, y + rise + 0.2 + lift * 1.3, z, dx + 0.005, 0.045, 0.24, 0x313f50);
  }
}

function gable(b, x, base, z, half, rise) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const h = rise * (1 - i / 3) + 0.29;
      const w = half / 3;
      const mid = z + side * (i + 0.5) * w;
      b.add(x, base + h / 2 - 0.08, mid, 0.17, h + 0.16, w + 0.001, plaster);
      b.add(x, base + h - 0.04, mid, 0.234, 0.09, w + 0.08, 0xc1baad);
      for (let j = 0; j < 9; j++) {
        const piece = w / 9;
        const lift = j > 5 ? (j - 5) ** 2 * 0.014 : 0;
        const p = mid + side * (j - 4) * piece;
        b.add(x, base + h + lift + 0.057, p, 0.34, 0.12, piece + 0.01, tiled());
        b.add(x, base + h + lift + 0.127, p, 0.21, 0.07, piece + 0.01, 0x566370);
      }
      b.add(x, base + h + 0.29, mid + side * (w / 2 - 0.03), 0.31, 0.125, 0.13, tiled());
    }
  }
}

function windowPanel(parent, b, x, y, z, w, h, glass) {
  box(parent, w, h, 0.034, glass, x, y, z);
  lattice(b, x, y, z + 0.042, w, h, timber, 2, 1, 0.082);
  lattice(b, x, y, z + 0.041, w - 0.064, h - 0.064, dark, 8, 4, 0.029);
  for (const side of [-1, 1]) {
    b.add(x, y + side * h * 0.28, z + 0.053, w, 0.035, 0.04, beam);
    b.add(x, y + side * h * 0.395, z + 0.053, w, 0.03, 0.04, beam);
    b.add(x, y + side * (h / 2 + 0.07), z, w + 0.24, 0.105, 0.2, timber);
    b.add(x + side * (w / 2 + 0.07), y, z, 0.075, h + 0.16, 0.12, beam);
  }
}

function doorPanel(parent, side, glass) {
  const pivot = group(parent, side * 0.69, 0.86, 0.07);
  const b = new Blocks(),
    x = -side * 0.341;
  b.add(x, 0.39, 0, 0.69, 0.78, 0.1, beam);
  b.add(x, 0.366, 0.05, 0.51, 0.53, 0.044, timber);
  b.add(x, 0.4, 0.074, 0.425, 0.41, 0.02, 0x785039);
  box(pivot, 0.58, 1.08, 0.044, glass, x, 1.297, 0);
  lattice(b, x, 1.288, 0.035, 0.592, 1.11, beam, 4, 5, 0.034);
  for (const edge of [-1, 1]) b.add(x + edge * 0.304, 0.94, 0, 0.074, 1.88, 0.12, timber);
  for (const h of [0.08, 0.665, 0.774, 1.82]) b.add(x, h, 0, 0.69, 0.085, 0.127, beam);
  b.add(x - side * 0.224, 0.86, 0.084, 0.055, 0.13, 0.048, 0xc7a466);
  b.build(pivot);
  return pivot;
}

function rear(root, b, glass) {
  const z = -3.702;
  const pane = new THREE.Mesh(new THREE.CircleGeometry(0.787, 72), glass);
  pane.position.set(0, 1.479, z);
  pane.rotation.y = Math.PI;
  root.add(pane);
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI) / 32;
    for (const [r, d, c] of [
      [0.792, 0.076, beam],
      [0.847, 0.047, timber],
    ]) {
      b.add(r * Math.cos(a), 1.479 + r * Math.sin(a), z - 0.037, d, 0.09, 0.107, c, 0, 0, a);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const offset = i * 0.21,
      span = Math.sqrt(0.765 ** 2 - offset ** 2);
    for (const side of [-1, 1]) {
      const length = Math.abs(i) >= 2 ? span : span - 0.42;
      const mid = side * (span - length / 2);
      b.add(offset, 1.479 + mid, z - 0.053, 0.029, length, 0.042, timber);
      b.add(mid, 1.479 + offset, z - 0.054, length, 0.029, 0.042, timber);
    }
  }
  b.add(0, 1.012, z - 0.035, 1.116, 0.094, 0.053, dark);
  b.add(-0.386, 1.204, z - 0.028, 0.056, 0.359, 0.055, dark);
  b.add(-0.386, 1.36, z - 0.027, 0.231, 0.22, 0.057, 0x9f6543);
  for (let k = 0; k < 3; k++) b.add(0.262, 1.077 + 0.052 * k, z - 0.03, 0.245 + 0.029 * k, 0.049, 0.064, 0x755139);
  b.add(0, 2.364, z, 4.982, 0.141, 0.231, beam);
  b.add(0, 0.499, z, 4.886, 0.068, 0.155, timber);
  const rng = random(256);
  for (let k = -6; k <= 6; k++) {
    b.add(0.371 * k, 0.391, z, 0.359, 0.167, 0.124, pick(rng, stone));
    b.add(0.371 * k, 0.212, z, 0.359, 0.178, 0.124, pick(rng, stone));
    b.add(0.371 * k, 2.52, z - 0.191, 0.106, 0.119, 0.537, timber, -0.19);
  }
  for (const side of [-1, 1]) {
    b.add(side * 2.308, 1.526, z, 0.168, 2.29, 0.171, beam);
    b.add(side * 1.104, 1.47, z, 0.087, 1.911, 0.125, timber);
    b.add(side * 2.031, 2.082, z, 0.706, 0.104, 0.091, timber, 0, 0, 0.785 * side);
    b.add(side * 1.744, 0.637, z - 0.171, 0.721, 0.347, 0.414, 0x907658);
    b.add(side * 1.744, 0.774, z - 0.171, 0.771, 0.065, 0.46, beam);
    for (let k = 0; k < 18; k++) {
      const px = side * 1.741 + (rng() - 0.5) * 0.726,
        py = 0.855 + rng() * 0.217,
        pz = z - 0.062 - rng() * 0.237;
      b.add(
        px,
        py,
        pz,
        0.163,
        0.141,
        0.145,
        pick(rng, [0x64833e, 0x446c47, 0x7b953e]),
        rng() * 0.58,
        0,
        rng() - 0.5,
      );
      if (k % 4 === 1) b.add(px, py + 0.092, pz, 0.093, 0.091, 0.092, pick(rng, [0xfef1c8, 0xe29759]));
    }
  }
  const wing = new Blocks();
  const west = group(root, -3.975, 0, -2.09);
  west.rotation.y = -Math.PI / 2;
  windowPanel(west, wing, 0, 1.146, 0, 1.071, 1.14, glass);
  wing.build(west);
  const back = group(root, -3.16, 0, -3.449);
  back.rotation.y = Math.PI;
  const frame = new Blocks();
  windowPanel(back, frame, 0, 1.14, 0, 0.787, 0.916, glass);
  frame.build(back);
  return target(root, 'door', '走进书斋', 0, 1.451, z, 1.867, 1.817, 0.25);
}
export function cottage(scene, ground) {
  const root = group(scene, HOUSE.x, ground, HOUSE.z);
  root.rotation.y = HOUSE.angle;
  const b = new Blocks(),
    snow = new Blocks(),
    lights = [];
  const glass = new THREE.MeshBasicMaterial({ color: 0xffe3ab });
  const paper = new THREE.MeshBasicMaterial({ color: 0xffe7bc });
  const room = new THREE.MeshBasicMaterial({ color: 0x52311d });
  const eaveY = 2.68,
    base = 0.32;
  b.add(0, 0.15, -1.76, 4.87, 0.3, 3.65, 0x979793);
  for (const side of [-1, 1]) {
    b.add(side * 1.57, 1.47, -0.12, 1.61, 2.34, 0.19, plaster);
    b.add(side * 2.285, 1.45, -1.82, 0.19, 2.42, 3.54, plaster);
    for (let j = 0; j < 5; j++) {
      b.add(side * 2.299, 0.39, -0.36 - j * 0.711, 0.222, 0.21, 0.701, masonry());
    }
    for (let k = 0; k < 2; k++) {
      const z = -0.97 - k * 1.73;
      b.add(side * 2.4, 1.43, z, 0.105, 1.255, 1.09, beam);
      box(root, 0.06, 1.05, 0.94, glass, side * 2.455, 1.43, z);
      for (let j = -3; j <= 3; j++) b.add(side * 2.493, 1.43, z + j * 0.123, 0.045, 1.07, 0.039, dark);
      for (let j = -2; j <= 2; j++) b.add(side * 2.495, 1.43 + j * 0.2, z, 0.052, 0.039, 1.01, timber);
    }
    for (const x of [0.78, 2.32]) {
      b.add(side * x, 1.47, 0.04, 0.145, 2.35, 0.17, beam);
      b.add(side * x, 0.365, 0.04, 0.23, 0.23, 0.22, masonry());
      for (let i = 0; i < 3; i++)
        b.add(side * x, 2.24 + i * 0.084, 0.08 + i * 0.052, 0.22 + i * 0.082, 0.09, 0.31 + i * 0.096, timber);
    }
    windowPanel(root, b, side * 1.588, 1.425, 0.012, 0.995, 1.155, glass);
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 4; k++)
        b.add(side * (1.001 + k * 0.393), 0.083 + j * 0.17, 0, 0.39, 0.164, 0.21, masonry());
    gable(b, side * 2.363, eaveY, -1.77, 1.92, 1.26);
    const lx = side * 0.956;
    b.add(lx, 2.231, 0.49, 0.031, 0.297, 0.031, dark);
    lights.push(lantern(root, b, lx, 1.79, 0.49, 0.84, paper));
    b.add(lx, 1.391, 0.49, 0.026, 0.24, 0.026, 0xb76c41);
  }
  b.add(0, 1.46, -3.568, 4.74, 2.32, 0.17, plaster);
  const backWindow = rear(root, b, glass);
  b.add(0, 1.46, -0.5, 1.54, 2.33, 0.055, 0x493326);
  box(root, 1.48, 1.94, 0.06, room, 0, 1.212, -0.4);
  b.add(0, 2.55, -1.73, 4.792, 0.12, 3.64, timber);
  b.add(0, 2.38, 0, 4.79, 0.17, 0.22, beam);
  b.add(0, 2.335, 0.204, 4.88, 0.068, 0.088, 0x98704b);
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.313;
    b.add(x, 2.476, 0.258, 0.118, 0.188, 0.198, 0x563829, 0.23);
    b.add(x, 2.472, 0.364, 0.084, 0.081, 0.018, 0xa8794d, 0.23);
  }
  b.add(0, 2.244, 0.06, 1.91, 0.124, 0.261, timber);
  b.add(0, 0.265, 0.079, 1.56, 0.094, 0.252, 0x785233);
  for (let i = 0; i < 3; i++) {
    const w = 2.09 - i * 0.13;
    for (let j = -1; j <= 1; j++)
      b.add((j * w) / 3, 0.05 + i * 0.099, 0.817 - i * 0.276, w / 3 - 0.008, 0.114, 0.329, masonry());
  }
  roof(b, snow, 0, eaveY, -1.77, 5.53, 2.436, 1.24, 0.293);
  for (let i = 0; i < 17; i++) b.add(-2.28 + i * 0.285, 2.455, 0.226, 0.075, 0.12, 0.58, timber, 0.18);
  {
    const wing = -3.18;
    b.add(wing, 1.083, -2.09, 1.56, 2.12, 2.66, plaster);
    b.add(wing, 0.177, -2.09, 1.58, 0.354, 2.71, 0x9c9a95);
    windowPanel(root, b, wing, 1.136, -0.729, 0.78, 0.922, glass);
    roof(b, snow, wing, 2.085, -2.09, 1.96, 1.675, 0.619, 0.101);
  }
  b.build(root);
  const cap = snow.build(root, undefined, false);
  const doors = [-1, 1].map((s) => doorPanel(root, s, glass));
  for (const door of doors) door.position.y = base - 0.036;
  const porchLight = new THREE.PointLight(0xffaa59, 3, 5.7, 1.75);
  porchLight.position.set(0, 1.7, 1.19);
  root.add(porchLight);
  shade(root, 0, 0, 0.01, 8.6, 1.56, 0.46);
  const hit = target(root, 'door', '走进书斋', 0, 1.411, 0, 4.86, 2.93, 0.92);
  const warm = new THREE.Color(0xffba5d);
  const cool = new THREE.Color(0xffe5b6);
  return {
    hit,
    backWindow,
    root,
    doors,
    update({ season, festive }, night, opening) {
      cap.visible = season === 'winter';
      glass.color.copy(cool).lerp(warm, night);
      if (festive) paper.color.set(0xf35935);
      else paper.color.copy(glass.color);
      room.color.setHex(0x8b613d).lerp(warm, night);
      porchLight.intensity = 1.567 + night * 2.86;
      lights.forEach((s) => {
        s.material.opacity = 0.342 + night * 0.419;
      });
      doors[0].rotation.y = opening * 1.48;
      doors[1].rotation.y = -opening * 1.48;
    },
  };
}

export function mailbox(scene, x, y, z) {
  const root = group(scene, x, y, z),
    b = new Blocks();
  b.add(0, 0.37, 0, 0.114, 0.74, 0.12, beam);
  b.add(0, 0.068, 0, 0.214, 0.136, 0.214, masonry());
  b.add(0, 0.817, 0, 0.446, 0.342, 0.325, timber);
  b.add(0, 0.69, 0, 0.49, 0.056, 0.354, beam);
  for (const s of [-1, 1]) b.add(s * 0.139, 1.019, 0, 0.336, 0.068, 0.43, beam, 0, 0, -s * 0.48);
  b.add(0, 0.872, 0.165, 0.271, 0.049, 0.027, 0x291b18);
  b.add(0, 0.751, 0.174, 0.066, 0.061, 0.042, 0xd3a15b);
  b.build(root);
  shade(root, 0, 0, 0, 0.59, 0.43, 0.44);
  return target(root, 'mail', '打开信匣 · 留言', 0, 0.738, 0, 0.784, 1.54, 0.752);
}

export function stoneBridge(scene, start, end, ground) {
  const root = group(scene, start.x, ground, start.z);
  const len = start.distanceTo(end);
  root.rotation.y = -Math.atan2(end.z - start.z, end.x - start.x);
  const b = new Blocks(),
    snow = new Blocks();
  const y = (x) => 0.81 * Math.sin((Math.PI * x) / len);
  const width = 1.337,
    n = 32;
  for (let i = 0; i < n; i++) {
    const x = (len * (i + 0.5)) / n,
      h = y(x);
    const dx = len / n,
      angle = Math.atan2(y(x + dx / 2) - y(x - dx / 2), dx);
    const gap = Math.abs(x - len / 2);
    const base = 0.988 * Math.sqrt(Math.max(0, 1 - (gap / (len * 0.39)) ** 2)) - 0.681;
    b.add(x, (base + h) / 2 - 0.045, 0, dx + 0.003, h - base, width - 0.096, masonry());
    b.add(x, h + 0.015, 0, dx + 0.063, 0.108, width + 0.09, masonry(), 0, 0, angle);
    snow.add(x, h + 0.084, 0, dx + 0.04, 0.034, width + 0.1, 0xe7f0f5, 0, 0, angle);
    for (const s of [-1, 1]) {
      b.add(x, base + 0.033, s * (width / 2 - 0.016), dx - 0.003, 0.185, 0.14, masonry(), 0, 0, angle);
      b.add(x, h - 0.119, s * (width / 2 - 0.032), dx, 0.17, 0.143, masonry(), 0, 0, angle);
      if (gap > len * 0.32 && rng() < 0.58)
        b.add(x, base + 0.051, s * (width / 2 + 0.064), 0.166, 0.135, 0.043, 0x7c8856);
    }
  }
  const steps = 8;
  for (let i = 0; i <= steps; i++)
    for (const side of [-1, 1]) {
      const x = (i * len) / steps,
        h = y(x),
        z = side * (width / 2 - 0.039);
      b.add(x, h + 0.423, z, 0.145, 0.772, 0.147, masonry());
      b.add(x, h + 0.79, z, 0.208, 0.063, 0.2, 0xbabdb7);
      b.add(x, h + 0.846, z, 0.158, 0.061, 0.158, 0xd0cec1);
      if (i === steps) continue;
      const x2 = x + len / steps;
      for (const v of [0.22, 0.605]) b.beam(vec(x, h + v, z), vec(x2, y(x2) + v, z), 0.122, 0.119, 0xa0a09e);
    }
  const lamp = new THREE.MeshBasicMaterial({ color: 0xfff2d2 });
  const points = [];
  for (const [x, side] of [
    [0, -1],
    [len, 1],
  ]) {
    const z = side * (width / 2 - 0.039);
    b.add(x, 0.91, z, 0.267, 0.069, 0.268, 0x7b7973);
    box(root, 0.187, 0.246, 0.187, lamp, x, 1.059, z).castShadow = false;
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        b.add(x + 0.085 * u, 1.058, z + 0.085 * v, 0.018, 0.245, 0.018, 0x685b47);
      }
    b.add(x, 1.202, z, 0.288, 0.066, 0.29, 0x68777c);
    b.add(x, 1.257, z, 0.201, 0.057, 0.224, 0x899497);
    b.add(x, 1.306, z, 0.085, 0.052, 0.086, 0xb3b1a9);
    const flare = halo(root, x, 1.061, z + 0.132, 0xffab55, 0.869);
    const bulb = new THREE.PointLight(0xffb261, 0, 3.87, 1.64);
    bulb.position.set(x, 1.043, z * 0.689);
    root.add(bulb);
    points.push({ bulb, flare });
  }
  b.build(root);
  const frost = snow.build(root, undefined, false);
  return {
    frost,
    points,
    update(night) {
      lamp.color.set(night > 0.4 ? 0xffc46d : 0xffedca);
      points.forEach(({ bulb, flare }) => {
        flare.material.opacity = 0.124 + night * 0.615;
        bulb.intensity = 0.044 + night * 3.38;
      });
    },
  };
}
