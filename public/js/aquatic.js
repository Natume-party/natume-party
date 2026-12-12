import { pick, TAU, vec } from './blocks.js';

const reeds = [0x86a053, 0x57764c, 0x61854d, 0x8c994a, 0x74965b];
const pads = [0x4c8462, 0x578754, 0x829e53, 0x39795a, 0x70995b];

export function cattails(f, x, y, z, count, size, rng) {
  const foot = y - 0.044;
  for (let i = 0; i < count; i++) {
    const angle = rng() * TAU;
    const dx = Math.cos(angle),
      dz = Math.sin(angle);
    const spread = rng();
    const rise = (0.27 + 0.46 * rng()) * size;
    const reach = (0.06 + 0.27 * rng()) * size;
    const bx = x + 0.14 * spread * dx * size,
      bz = z + 0.14 * spread * dz * size;
    const color = pick(rng, reeds);
    f.leaf(bx, foot, bz, angle, reach, rise, (0.034 + 0.035 * spread) * size, reach * 0.45, color);
    if (count < 8 || i % 9) continue;
    const point = (h) => vec(bx + dx * h * 0.138, foot + h, bz + dz * h * 0.138);
    const stem = 0.461 * size + rise * 0.38;
    const base = point(stem);
    const tip = point(stem + size * 0.195);
    f.stem(point(0), base, 0.029 * size, 0.018 * size, 0x73814a);
    f.stem(base, tip, 0.065 * size, 0.048 * size, 0xa56837);
    f.stem(tip, point(stem + size * 0.252), 0.048 * size, 0.009 * size, 0xd5aa68);
  }
}

function floatingLeaf(f, x, y, z, r, angle, color) {
  const hub = f.vertex(x, y, z, color, 0.77);
  const notch = 0.214;
  let last;
  for (let i = 0; i <= 12; i++) {
    const a = angle + notch + ((TAU - 2 * notch) * i) / 12;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const reach = r * (0.956 + 0.061 * Math.sin(a * 3));
    const rise = r * (0.086 + 0.063 * Math.cos(2 * a) + 0.016 * (i % 2));
    const edge = f.vertex(x + dx * reach, y + rise, z + dz * reach, color, i % 2 ? 1.19 : 0.94);
    if (i) f.triangle(hub, edge, last);
    last = edge;
    if (i % 2 === 0) continue;
    const vein = (t, side) =>
      f.vertex(
        x + dx * reach * t - dz * side * r,
        y + rise * t + r * 0.012,
        z + dz * reach * t + dx * side * r,
        0xa9bf72,
        1 - 0.42 * t,
      );
    f.triangle(vein(0.033, 0.022), vein(0.86, 0), vein(0.033, -0.022));
  }
}

function lotus(f, x, y, z, size, phase, bud, pink) {
  const height = (bud ? 0.284 : pink ? 0.192 : 0.102) * size;
  const root = vec(x + Math.cos(phase) * 0.058 * size, y + height, z + Math.sin(phase) * 0.058 * size);
  f.stem(vec(x, y - 0.002, z), root, 0.026 * size, 0.018 * size, 0x688744);
  const middle = pink ? 0xffd8d0 : 0xfff5d9,
    edge = pink ? 0xec8195 : 0xffcda5;
  for (let i = 0; i < (bud ? 5 : 12); i++) {
    const inner = i >= 7;
    const a = phase + (inner ? 0.371 + ((i - 7) * TAU) / 5 : (i * TAU) / (bud ? 5 : 7));
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const reach = bud ? 0 : inner ? 0.116 : 0.198;
    const rise = bud ? 0.176 : (inner ? 0.154 : 0.086) * (1 + 0.092 * Math.cos(4 * a));
    const width = bud ? 0.042 : inner ? 0.059 : 0.07;
    const point = (d, t, w, c) =>
      f.vertex(root.x + (dx * d - dz * w) * size, root.y + rise * t * size, root.z + (dz * d + dx * w) * size, c);
    const base = point(0, 0, 0, bud ? 0x9aab55 : 0xf1ae68);
    const mid = bud ? 0.049 : 0.61 * reach;
    const ridge = point(mid + 0.012, 0.246, 0, middle);
    const left = point(mid, 0.41, width, middle),
      right = point(mid, 0.41, -width, middle);
    const tip = point(reach, 1, 0, edge);
    const shoulder = bud ? 0.038 : 0.875 * reach;
    f.triangle(base, left, ridge);
    f.triangle(base, ridge, right);
    f.quad(left, point(shoulder, 0.734, width * 0.64, edge), tip, ridge);
    f.quad(ridge, tip, point(shoulder, 0.734, -width * 0.64, edge), right);
  }
  if (bud) return;
  const base = f.vertex(root.x, root.y, root.z, 0xf6993d);
  const center = f.vertex(root.x, root.y + 0.084 * size, root.z, 0xffed92);
  let last;
  for (let j = 0; j <= 10; j++) {
    const a = (j * TAU) / 10;
    const r = (j % 2 ? 0.053 : 0.037) * size;
    const rim = f.vertex(
      root.x + Math.cos(a) * r,
      root.y + (j % 2 ? 0.064 : 0.045) * size,
      root.z + Math.sin(a) * r,
      0xffae3f,
    );
    if (j) {
      f.triangle(center, rim, last);
      f.triangle(base, last, rim);
    }
    last = rim;
  }
}

export function lotusPatch(leaves, flowers, x, y, z, size, phase, rng) {
  for (let i = 0; i < 10; i++) {
    const angle = phase + 2.4 * i;
    const reach = (i === 1 ? 0.396 : 0.254 * Math.sqrt(i)) * size;
    const px = x + reach * Math.cos(angle),
      pz = z + reach * Math.sin(angle) * 0.743;
    const r = (i === 0 ? 0.184 : 0.094 + 0.091 * rng()) * size;
    const level = y + 0.003 + rng() * 0.007;
    floatingLeaf(leaves, px, level, pz, r, angle, pick(rng, pads));
    if (i === 0 || i === 3 || (i === 7 && size > 0.78))
      lotus(flowers, px, y, pz, i === 7 ? size * 0.72 : size, angle, i === 3, i !== 7);
  }
}
