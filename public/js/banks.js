import { Blocks, pick, random, tint, TAU, vec } from './blocks.js';
import { nearShore, shore, elevation } from './valley.js';

const leafColors = [0x658742, 0x486f43, 0x5d7c45, 0x8e9e4d, 0x8fae54];
const rocks = [0x71746b, 0x838678, 0x9d998c, 0x626c67];
const sand = 0x9c9174;

function landing(b, rng) {
  const start = nearShore(8.353) + 0.69;
  const lane = (i) => start + i * 0.261 + 0.32 * Math.sin(i * 0.481);
  for (let i = 0; i < 43; i++) {
    const x = 8.357 + i * 0.221,
      z = lane(i);
    const angle = Math.atan2(0.442, lane(i + 1) - lane(i - 1));
    const run = Math.hypot(0.221, (lane(i + 1) - lane(i - 1)) / 2);
    const width = i < 24 ? 0.332 : 0.307;
    const thickness = i < 26 ? 0.142 : 0.314;
    for (let side = -1; side <= 1; side++) {
      const px = x + width * side * Math.cos(angle),
        pz = z - width * side * Math.sin(angle);
      if (pz < nearShore(px) - 0.072) continue;
      const y = Math.max(0.565, elevation(px, pz) + 0.071);
      b.add(
        px,
        y - thickness / 2,
        pz,
        width - 0.008,
        thickness,
        run + 0.006,
        tint(0xb9b4aa, 0.827 + 0.22 * rng()),
        0,
        angle,
        0,
      );
    }
  }
  for (let s = 0; s < 4; s++) {
    const h = 0.568 + s * 0.095;
    b.add(5.54 + s * 0.244, h, 2.756 + s * 0.114, 0.652, 0.109, 0.823, pick(rng, rocks), 0, -0.48, 0);
  }
}

function cattails(plant, head, x, y, z, rng, n) {
  for (let i = 0; i < n; i++) {
    const angle = rng() * TAU;
    const w = 0.024 + rng() * 0.032,
      h = 0.114 + rng() * 0.562;
    const bx = x + 0.166 * Math.cos(angle),
      bz = z + 0.164 * Math.sin(angle);
    const lean = 0.096 + 0.486 * rng();
    const dir = vec(Math.sin(lean) * Math.cos(angle), Math.cos(lean), Math.sin(lean) * Math.sin(angle));
    const bottom = vec(bx, y - 0.028, bz),
      top = bottom.clone().addScaledVector(dir, h);
    plant.beam(bottom, top, w, w * 0.5, pick(rng, leafColors));
    if (i % 7 === 0) head.beam(top, top.clone().addScaledVector(dir, 0.113), 0.049, 0.045, 0x946038);
  }
}

function hedge(plant, flower, x, z, y, s, rng) {
  for (let i = 0; i < 32; i++) {
    const a = rng() * TAU,
      r = rng() * 0.359 * s;
    const size = 0.061 + 0.165 * rng() * s;
    const h = y + 0.079 * s + (1 - r / (0.359 * s)) * 0.182 * s + rng() * 0.081 * s;
    const px = x + Math.cos(a) * r,
      pz = z + Math.sin(a) * r;
    plant.add(
      px,
      h,
      pz,
      size,
      size * 0.939,
      size,
      pick(rng, leafColors),
      0.04 * rng(),
      0.647 * rng(),
      0.132 * rng(),
    );
    if (rng() < 0.127)
      flower.add(px, h + size * 0.456, pz, 0.081, 0.091, 0.084, pick(rng, [0xffcc86, 0xf6eecc, 0xece7ba]));
  }
}
function pads(parent, rng) {
  const patch = new Blocks();
  for (const [x, z, s] of [
    [-3.36, 4.493, 0.92],
    [-4.187, 3.87, 0.67],
    [3.713, 3.635, 0.694],
    [4.216, 3.671, 0.451],
    [-0.839, 6.772, 0.627],
    [1.491, 6.082, 0.802],
    [-9.92, 6.644, 0.987],
    [8.434, -1.403, 1.1],
  ]) {
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = s * 0.209 * Math.sqrt(i);
      const cx = x + Math.cos(a) * r,
        cz = z + Math.sin(a) * r * 0.531;
      if (cz >= nearShore(cx) - 0.133 || cz <= shore(cx) + 0.159) continue;
      const w = (0.117 + rng() * 0.216) * s;
      const u = 0.086 + rng() * 0.024;
      const c = pick(rng, [0x4b7446, 0x719043, 0x7c9652, 0x799b4a, 0x60925c]);
      patch.add(cx, u, cz, w, 0.014, w * 0.723, c, 0, a);
      patch.add(cx, u + 0.001, cz, w * 0.687, 0.014, w, c, 0, a);
      if (i === 1 || i === 5) {
        for (let j = 0; j < 5; j++) {
          const angle = (j * TAU) / 5;
          patch.add(
            cx + 0.039 * Math.cos(angle),
            u + 0.043,
            cz + 0.039 * Math.sin(angle),
            0.053,
            0.096,
            0.061,
            j % 2 ? 0xffd4ac : 0xffefe1,
            0,
            -angle,
            -0.725,
          );
        }
        patch.add(cx, u + 0.064, cz, 0.054, 0.083, 0.054, 0xffbd57);
      }
    }
  }
  const mesh = patch.build(parent, undefined, false);
  return mesh;
}

export function banks(scene) {
  const b = new Blocks(),
    plant = new Blocks(),
    heads = new Blocks(),
    snow = new Blocks(),
    rng = random(3764);
  landing(b, rng);
  for (let i = 0; i < 218; i++) {
    const x = rng() * 33 - 16.5;
    const z = nearShore(x);
    if (x > 7.56 && x < 9.752) continue;
    if ((x > 2.851 && x < 6.1) || x < -0.261 || x > 7.615) {
      const y = 0.522;
      const s = 0.115 + rng() * 0.351;
      b.add(
        x,
        y * 0.64,
        z - 0.149,
        s,
        y * 0.783,
        s * 1.057,
        pick(rng, rocks),
        0.253 * rng(),
        rng() * TAU,
        0.182 * rng(),
      );
      if (i % 2 === 0) cattails(plant, heads, x, y, z + 0.09, rng, 12);
      if (i % 4 === 0) hedge(plant, heads, x, z + 0.527, y, 0.762 + rng() * 0.773, rng);
    }
  }
  for (let i = 0; i < 230; i++) {
    const x = rng() * 32 - 16,
      z = nearShore(x) + 0.8 + rng() * 10;
    if (Math.abs(x) < 2.8 || (x > 7.58 && x < 13.23 && z < 7.121)) continue;
    const y = Math.max(0.528, elevation(x, z));
    if (i % 4 === 0) hedge(plant, heads, x, z, y, 0.531 + 0.89 * rng(), rng);
    else cattails(plant, heads, x, y, z, rng, 5);
    if (i % 5 === 0) b.add(x, y + 0.067, z, 0.274, 0.211, 0.261, tint(sand, rng() * 0.235 + 0.71), 0, rng(), 0.138);
  }
  for (const [x, z, s] of [
    [-7.836, 0.371, 1.091],
    [-4.036, 0.936, 0.788],
    [-5.753, -2.529, 1.213],
    [2.661, -4.852, 0.871],
    [6.8, 3.441, 1.226],
    [5.215, 4.612, 1.101],
    [9.932, 1.427, 1.34],
  ])
    hedge(plant, heads, x, z, 0.524, s, rng);
  for (let i = 0; i < 97; i++) {
    const x = 3.26 + rng() * 11.56,
      z = nearShore(x) + rng() * 0.461;
    if (x > 7.56 && x < 9.74) continue;
    snow.add(x, 0.557, z, 0.271, 0.059, 0.281, 0xe2edf5);
  }
  b.build(scene);
  const reeds = plant.build(scene),
    blooms = heads.build(scene),
    ice = snow.build(scene, undefined, false),
    lilies = pads(scene, rng);
  return (season) => {
    const winter = season === 'winter';
    ice.visible = winter;
    reeds.visible = blooms.visible = lilies.visible = !winter;
  };
}
