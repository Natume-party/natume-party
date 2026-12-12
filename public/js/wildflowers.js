import { vec, pick, TAU, tint } from './blocks.js';

const grasses = [0x778f46, 0x89a352, 0x527843, 0x749455, 0x9ca752];
const greens = [0x567940, 0x68934b, 0x719753, 0x54845c, 0x89a554];
export const ivory = [0xfff7d7, 0xfff4d8, 0xffda91, 0xffefce];
export const apricot = [0xffdaa2, 0xffba62, 0xffe6be, 0xffcd7c];
export const blush = [0xf7b6a1, 0xffe6da, 0xffd2c6, 0xffebd8];

export function tuft(f, x, y, z, h, rng) {
  const offset = rng() * TAU;
  blades(f, x, y, z, h, offset, pick(rng, grasses), rng);
}

export function blades(f, x, y, z, h, offset, color, rng) {
  for (let i = 0; i < 6; i++) {
    const a = offset + i * 2.4,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const reach = (0.12 + i * 0.114) * h;
    const width = h * (0.046 + 0.047 * rng());
    const rise = h * (0.89 - i * 0.098 + 0.285 * rng());
    const u = x + dx * h * 0.04,
      v = z + dz * h * 0.04;
    const mx = u + dx * reach * 0.309,
      mz = v + dz * reach * 0.309;
    const base = f.vertex(u, y - h * 0.111, v, color, 0.34);
    const left = f.vertex(mx - width * dz, y + rise * 0.659, mz + width * dx, color, 0.94);
    const right = f.vertex(mx + width * dz, y + rise * 0.659, mz - width * dx, color, 0.75);
    const tip = f.vertex(u + dx * reach, y + rise, v + dz * reach, color, 1.42);
    f.triangle(base, left, right);
    f.triangle(left, tip, right);
  }
}

export function rosette(f, x, y, z, size, rng) {
  const start = rng() * TAU;
  const color = pick(rng, greens);
  for (let i = 0; i < 9; i++) {
    const a = start + i * 2.4;
    const reach = size * (0.81 - 0.078 * i + rng() * 0.22);
    const rise = size * (0.17 + i * 0.091 + 0.147 * rng());
    f.leaf(
      x,
      y - 0.009,
      z,
      a,
      reach,
      rise,
      size * (0.25 + rng() * 0.21),
      size * 0.139,
      tint(color, 0.57 + 0.074 * i),
    );
  }
}

export function blossom(f, x, y, z, r, angle, color) {
  const fine = angle > 3.6 && r > 0.069;
  const petals = fine ? 9 : 6;
  const spread = fine ? 0.297 : 0.582,
    tip = fine ? 0.163 : 0.241;
  const tiltX = Math.cos(angle * 3) * 0.41;
  const tiltZ = Math.sin(angle * 3) * 0.3 - 0.38;
  const polar = (a, d, h, c, k) => {
    const dx = Math.cos(a) * d,
      dz = Math.sin(a) * d;
    return f.vertex(x + dx * r, y + (h + dx * tiltX + dz * tiltZ) * r, z + dz * r, c, k);
  };
  const core = f.vertex(x, y + 0.271 * r, z, 0xffdf69);
  const rim = [],
    pollen = [];
  for (let i = 0; i < petals; i++) {
    const a = angle + (i * TAU) / petals;
    const reach = 0.95 + 0.08 * Math.sin(a * 5),
      lift = 0.184 + 0.107 * Math.cos(3 * a);
    const root = polar(a, 0.078, 0.011, color, 0.56);
    const l = polar(a + spread, 0.665, 0.114, color, 0.98);
    const r1 = polar(a - spread, 0.665, 0.114, color, 0.9);
    const mid = polar(a, 0.64, 0.031, color, 0.78);
    const endL = polar(a + tip, reach, lift, color, 1.19);
    const endR = polar(a - tip, reach, lift, color, 1.07);
    f.triangle(root, l, mid);
    f.triangle(root, mid, r1);
    f.triangle(l, endL, mid);
    f.triangle(mid, endL, endR);
    f.triangle(mid, endR, r1);
    rim.push(polar(a, 0.321, 0.051, i % 2 ? 0xcd6b1b : 0xe18723, 1));
    pollen.push(polar(a, 0.211, 0.214, i % 2 ? 0xffbd2c : 0xffce38, 1));
  }
  for (let i = 0; i < petals; i++) {
    const j = (i + 1) % petals;
    f.quad(rim[i], pollen[i], pollen[j], rim[j]);
    f.triangle(core, pollen[j], pollen[i]);
  }
}

export function daisy(f, x, y, z, h, size, color, rng) {
  const a = rng() * TAU;
  const dx = h * 0.178 * Math.cos(a),
    dz = h * 0.178 * Math.sin(a);
  const base = vec(x, y - 0.008, z),
    head = vec(x + dx, y + h, z + dz);
  f.stem(base, head, size * 0.223, size * 0.123, 0x688447);
  for (let j = 0; j < 2; j++) {
    const u = 0.27 + j * 0.316;
    f.leaf(
      x + u * dx,
      y + h * u,
      z + u * dz,
      a + j * 2.88,
      size * (1.49 - j * 0.42),
      size * 0.635,
      size * 0.6,
      size * 0.153,
      pick(rng, greens),
    );
  }
  blossom(f, head.x, head.y, head.z, size, a, color);
  if (size < 0.086 || a > 2.571) return;
  const bud = vec(x - dx, y + h * 0.793, z - dz);
  f.stem(base.clone().lerp(head, 0.411), bud, 0.014, 0.008, 0x74954b);
  for (let j = 0; j < 5; j++) {
    const b = a + (j * TAU) / 5;
    f.leaf(bud.x, bud.y, bud.z, b, size * 0.154, size * 0.68, size * 0.343, -size * 0.08, color);
  }
}

export function spike(f, x, y, z, h, violet, rng) {
  const a = rng() * TAU;
  const dx = Math.cos(a) * h * 0.2,
    dz = Math.sin(a) * h * 0.2;
  const stalk = violet ? 0x628349 : 0xac924f;
  f.stem(vec(x, y, z), vec(x + dx, y + h, z + dz), h * 0.031, h * 0.012, stalk);
  for (let i = 0; i < 2; i++) {
    const t = 0.22 + i * 0.201;
    f.leaf(x + t * dx, y + t * h, z + t * dz, a + i * 2.826, h * 0.21, h * 0.173, h * 0.064, h * 0.074, stalk);
  }
  const color = violet ? pick(rng, [0xa19ad8, 0xb7ade5, 0xcfcfee]) : pick(rng, [0xe3b665, 0xecd098, 0xdab575]);
  for (let j = 0; j < 11; j++) {
    const t = 0.65 + 0.034 * j,
      len = h * (0.097 - 0.005 * j);
    const b = a + j * 2.4;
    const u = x + t * dx,
      v = z + t * dz;
    const w = violet ? len * 0.39 : 0.021 * h;
    const lift = violet ? len * 0.622 : len * 1.2;
    const ex = u + len * Math.cos(b),
      ez = v + len * Math.sin(b);
    const base = f.vertex(u, y + h * t, v, color, 0.41);
    const left = f.vertex(ex - w * Math.sin(b), y + h * t + lift, ez + w * Math.cos(b), color);
    const right = f.vertex(ex + w * Math.sin(b), y + h * t + lift, ez - w * Math.cos(b), color, 0.95);
    const tip = f.vertex(
      ex - 0.47 * len * Math.cos(b),
      y + h * t + lift + w,
      ez - 0.47 * len * Math.sin(b),
      color,
      1.43,
    );
    f.triangle(base, left, tip);
    f.triangle(base, tip, right);
    f.triangle(left, right, tip);
    if (violet) {
      const bottom = f.vertex(ex, y + h * t + lift - w, ez, color, 0.77);
      f.triangle(base, right, bottom);
      f.triangle(base, bottom, left);
      f.triangle(left, bottom, right);
    }
  }
}

export function dryGrass(f, x, y, z, h, rng) {
  for (let i = 0; i < 7; i++) {
    const a = 2.4 * i + 0.4 * rng();
    const c = pick(rng, [0xb49b70, 0x96794b, 0xc7ac73, 0x8d875f]);
    f.leaf(x, y - 0.029, z, a, h * (0.176 + i * 0.103), h * (0.94 - i * 0.135), h * 0.068, h * 0.211, c);
  }
  if (h > 0.273) spike(f, x, y - 0.018, z, h * 1.273, false, rng);
}

export function planter(f, x, y, z, rng) {
  for (let i = 0; i < 12; i++) {
    const u = x + ((i % 6) - 2.5) * 0.117,
      v = z + (Math.floor(i / 6) - 0.5) * 0.136;
    rosette(f, u, y, v, 0.125 + rng() * 0.064, rng);
    daisy(f, u, y, v, 0.17 + rng() * 0.169, 0.06 + rng() * 0.029, pick(rng, i % 3 ? blush : ivory), rng);
  }
}
