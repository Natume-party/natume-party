import { Blocks, pick, random, tint, TAU } from './blocks.js';
import { Flora } from './flora.js';
import { cattails, lotusPatch } from './aquatic.js';
import { BANK, WATER } from './layout.js';
import { rosette, spike, daisy, ivory } from './wildflowers.js';
import { nearShore, elevation, landingZ, onLanding } from './valley.js';

const rocks = [0x71746b, 0x838678, 0x9d998c, 0x626c67];
const sand = 0x9c9174;

function landing(b, rng) {
  for (let i = 0; i < 43; i++) {
    const x = 8.357 + i * 0.221,
      z = landingZ(i);
    const angle = Math.atan2(0.442, landingZ(i + 1) - landingZ(i - 1));
    const run = Math.hypot(0.221, (landingZ(i + 1) - landingZ(i - 1)) / 2);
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

function hedge(f, x, z, y, s, rng) {
  const angle = TAU * rng();
  for (let j = 0; j < 5; j++) {
    const a = angle + j * 2.4;
    const reach = 0.129 * Math.sqrt(j) * s;
    const u = x + Math.cos(a) * reach,
      v = z + Math.sin(a) * reach;
    const h = s * (0.303 + 0.095 * rng() - 0.036 * j);
    rosette(f, u, y, v, h, rng);
    if (j === 0) spike(f, u, y, v, h * 1.582, false, rng);
    if (j === 2 || j === 3) daisy(f, u, y, v, h * 1.404, 0.078 * s, pick(rng, ivory), rng);
  }
}

function pads(patch, rng) {
  for (const [x, z, size, phase] of [
    [-3.24, 4.66, 0.924, 0.3],
    [-4.48, 5.24, 0.674, 2.3],
    [3.44, 3.78, 0.837, 3.4],
    [4.5, 3.53, 0.478, 0.92],
    [-0.839, 6.772, 0.627, 2.14],
    [1.491, 6.082, 0.802, 4.4],
    [-9.92, 6.644, 0.987, 0.45],
    [8.92, -2.7, 0.93, 1.94],
  ])
    lotusPatch(patch, patch, x, WATER, z, size, phase, rng);
}

export function banks(scene, sample) {
  const b = new Blocks(),
    patch = new Flora(),
    shrubs = new Flora(),
    herb = random(2381),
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
      if (i % 2 === 0) {
        const bx = Math.round(x / BANK.width) * BANK.width;
        const bz = Math.round(nearShore(bx) / BANK.step) * BANK.step;
        cattails(patch, bx, y, bz + BANK.depth * 0.57 + (x - bx) * 0.23, 12, 0.95, rng);
        if (i % 4 === 0) hedge(shrubs, bx, bz + 0.644, y, 0.783 + herb() * 0.636, herb);
      }
    }
  }
  for (let i = 0; i < 230; i++) {
    const x = rng() * 32 - 16,
      z = nearShore(x) + 0.8 + rng() * 10;
    if (Math.abs(x) < 2.8 || onLanding(x, z)) continue;
    const y = Math.max(0.514, sample(x, z).y - 0.012);
    if (i % 4 === 0) hedge(shrubs, x, z, y, 0.531 + 0.89 * herb(), herb);
    else cattails(patch, x, y, z, 5, 0.642, rng);
    if (i % 5 === 0) b.add(x, y + 0.067, z, 0.274, 0.211, 0.261, tint(sand, rng() * 0.235 + 0.71), 0, rng(), 0.138);
  }
  for (const [x, z, s] of [
    [-7.836, 0.371, 1.091],
    [-4.291, -0.373, 0.788],
    [-5.753, -2.529, 1.213],
    [2.661, -4.852, 0.871],
    [6.8, 3.441, 1.226],
    [5.215, 4.612, 1.101],
    [9.932, 1.427, 1.34],
  ])
    hedge(shrubs, x, z, 0.524, s, herb);
  for (let i = 0; i < 97; i++) {
    const x = 3.26 + rng() * 11.56,
      z = nearShore(x) + rng() * 0.461;
    if (x > 7.56 && x < 9.74) continue;
    snow.add(x, 0.557, z, 0.271, 0.059, 0.281, 0xe2edf5);
  }
  pads(patch, rng);
  b.build(scene);
  const thickets = shrubs.build(scene, true),
    ice = snow.build(scene, undefined, false),
    lilies = patch.build(scene, false);
  return (season) => {
    const winter = season === 'winter';
    ice.visible = winter;
    thickets.visible = lilies.visible = !winter;
  };
}
