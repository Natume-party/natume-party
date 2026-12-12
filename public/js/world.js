import { courtyard } from './courtyard.js';
import { shore, nearShore, fbm, valley, tributary } from './valley.js';
export { shore, riverZ, riverWidth, nearShore } from './valley.js';
import * as THREE from '../vendor/three.module.js';
import { Blocks, pick, random, shade, target, tint, vec, group } from './blocks.js';
import { banks } from './banks.js';
import { Flora, meadowSurface } from './flora.js';
import { bamboo, clearView } from './bamboo.js';
import { tuft, rosette, daisy, spike, dryGrass, planter, ivory, apricot, blush } from './wildflowers.js';
import { cottage, mailbox, stoneBridge } from './cottage.js';

import { onPath } from './walks.js';
import { GROUND, HOUSE, PIER, FIELD, BENCH, MAIL, SIGN, BANK } from './layout.js';
export { GROUND, TREE, PIER, FIELD, BENCH } from './layout.js';

const stones = [0xbabdb9, 0x9da19e, 0xaaa9a3, 0x969897, 0xb9b4ac, 0xb3afa5];
const pebbles = [0x999e8b, 0x738169, 0x888e7e, 0xbbbeb0, 0xa9ab99];
const shrubs = [0x668548, 0x739744, 0x8aa056, 0x546b38, 0x9dba57];
const turfColor = { spring: 0x97b26d, summer: 0x78965f, autumn: 0x899f69, winter: 0xf4f7fa };

function creeper(f, x, edge, side, rng) {
  const n = 3 + Math.floor(rng() * 5);
  const color = pick(rng, shrubs);
  const foot = vec(x, GROUND - 0.022, edge + side * 0.049);
  let base = vec(x, GROUND + 0.017, edge + side * 0.032);
  f.stem(foot, base, 0.025, 0.016, 0x607240);
  for (const direction of [-1, 1]) {
    const a = (side * Math.PI) / 2 + direction * (0.632 + rng() * 0.865);
    f.leaf(x, base.y, base.z, a, 0.075 + 0.082 * rng(), 0.013, 0.088, 0.025, color);
  }
  for (let i = 0; i < n; i++) {
    const end = vec(
      x + 0.034 * Math.sin(i * 1.347 + x),
      GROUND + 0.018 - i * 0.055,
      edge - side * (0.044 + i * 0.004),
    );
    f.stem(base, end, 0.016, 0.011, 0x66834b);
    const a = (i % 2 ? Math.PI : 0) - side * (i % 2 ? -1 : 1) * (0.167 + rng() * 0.667);
    const size = 0.104 + 0.055 * rng() - 0.006 * i;
    f.leaf(
      end.x,
      end.y,
      end.z,
      a,
      size * 0.806,
      -size * 0.622,
      size * 0.78,
      0.014,
      tint(color, 0.731 + 0.45 * rng()),
    );
    base = end;
  }
}

function bank(scene, rng) {
  const stone = new Blocks(),
    grass = new Blocks(),
    plants = new Flora(),
    blades = new Flora(),
    stubble = new Flora(),
    frost = random(7601),
    detail = random(765);
  const { step: zStep, width: breadth, depth } = BANK;
  const a = -132,
    b = 132;
  for (let ix = a; ix <= b; ix++) {
    const x = ix * breadth;
    const line = Math.round(shore(x) / zStep) * zStep;
    const near = Math.round(nearShore(x) / zStep) * zStep;
    for (const side of [-1, 1]) {
      const edge = side === -1 ? line : near,
        yard = side === -1 && x > -9.8 && x < 5.5;
      if (side === -1 && tributary(x, edge) < 0.31) continue;
      const length = 2.23;
      const v = fbm(x * 0.36 + 9, 17 + side);
      grass.add(
        x,
        GROUND - 0.423,
        edge + side * (length / 2 + 0.181),
        breadth + 0.0005,
        0.817,
        length - 0.337,
        tint(0xe4e7dc, 0.759 + v * 0.33),
      );
      const lanes = yard ? 4 : 1;
      for (let i = 0; i < lanes; i++) {
        const surfY = GROUND + (rng() - 0.5) * 0.012;
        const isRock = yard && (i < 2 || (x < 0.4 && rng() > 0.39));
        const block = isRock || i === 0 ? stone : grass;
        block.add(
          x,
          surfY - 0.085,
          edge + side * (i + 0.5) * depth,
          breadth - 0.002,
          0.17,
          depth - 0.003,
          isRock ? pick(rng, stones) : i === 0 ? pick(rng, pebbles) : tint(0xffffff, 0.5 + 0.46 * rng()),
        );
        if (i === 0) {
          for (let k = 0; k < 3; k++) {
            stone.add(
              x,
              GROUND - 0.278 - k * 0.207,
              edge + side * (0.131 + 0.038 * rng()),
              breadth - 0.002,
              0.212,
              0.327,
              tint(pick(rng, stones), 0.98 - k * 0.18),
            );
          }
          if (Math.abs(x - PIER.x) < 0.64 && side === -1) continue;
          if (detail() < 0.46) {
            const n = Math.abs(x) < 14 ? 2 : 1;
            for (let k = 0; k < n; k++)
              creeper(blades, x + (k - 0.5) * 0.15 + 0.049 * detail(), edge, side, detail);
          }
        }
        if (isRock || (side === -1 && Math.abs(x - PIER.x) < 0.84)) continue;
        if (Math.abs(x) > 21 && detail() < 0.52) continue;
        const pz = edge + side * (i + 0.56) * depth;
        if (yard && onPath(x, pz, 0.17)) continue;
        tuft(blades, x + detail() * 0.103, surfY, pz, 0.087 + detail() * 0.167, detail);
      }
    }
  }
  for (let i = 0; i < 780; i++) {
    const x = rng() * 26 - 13,
      z = -12 + rng() * 16;
    if (
      z > shore(x) - (x < 0.4 ? 1.54 : 0.96) ||
      (Math.abs(x - FIELD.x) < 1.59 * FIELD.scale && Math.abs(z - FIELD.z) < 1.19 * FIELD.scale) ||
      (x > HOUSE.x - 4.48 && x < HOUSE.x + 2.63 && z < HOUSE.z + 0.7 && z > HOUSE.z - 4.54)
    )
      continue;
    const run =
      (x > -7 && x < -4.28 && z > -0.88 && z < 1.57) ||
      (x > 1.725 && x < 4.585 && z > -7.34 && z < -4.119) ||
      (x > -8.384 && x < -6.023 && z > -7.682 && z < -3.164);
    if (onPath(x, z, 0.19) || run) continue;
    const h = 0.091 + rng() * 0.215;
    tuft(blades, x, GROUND - 0.011, z, h, detail);
    if (h > 0.237 && frost() < 0.571) dryGrass(stubble, x, GROUND - 0.007, z, h * 1.187, frost);
    if (h < 0.183 || rng() < 0.61) continue;
    if (rng() < 0.28) spike(plants, x, GROUND - 0.012, z, h * 1.72, false, detail);
    else daisy(plants, x, GROUND - 0.012, z, h * 1.41, h * 0.252, pick(detail, ivory), detail);
  }
  stone.build(scene);
  const turf = grass.build(scene, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const groundCover = meadowSurface(GROUND);
  const leaves = blades.build(scene, false, groundCover),
    stalks = stubble.build(scene, false, groundCover),
    flowers = plants.build(scene, true, groundCover);
  return (season) => {
    turf.material.color.set(turfColor[season]);
    stalks.visible = season === 'winter';
    leaves.visible = flowers.visible = !stalks.visible;
  };
}

function yard(scene, rng) {
  const b = new Blocks(),
    flowers = new Flora(),
    ice = new Blocks();
  for (const [cx, cz, n, palette] of [
    [-3.694, -0.432, 18, ivory],
    [-5.47, -2.349, 16, apricot],
    [-1.148, -3.688, 13, ivory],
    [2.617, -4.384, 11, blush],
    [6.007, -8.723, 13, ivory],
  ]) {
    for (let i = 0; i < n; i++) {
      const rad = Math.sqrt((i + rng() * 0.4) / n);
      const x = cx + Math.cos(i * 2.4) * 0.549 * rad,
        z = cz + Math.sin(i * 2.4) * 0.37 * rad;
      if (z > shore(x) - 1.435 || onPath(x, z, 0.174)) continue;
      const height = 0.148 + 0.161 * rng() + (1 - rad) * 0.113;
      rosette(flowers, x, GROUND - 0.009, z, 0.752 * height, rng);
      if (i % 5 === 1) spike(flowers, x, GROUND, z, height + 0.174, true, rng);
      else if (i % 4 !== 3)
        daisy(flowers, x, GROUND, z, height + 0.094, 0.069 + rng() * 0.032, pick(rng, palette), rng);
    }
    shade(scene, cx, GROUND + 0.008, cz, 1.249, 0.929, 0.451);
  }
  for (let j = 0; j < 61; j++) {
    const x = -5.348 + 0.151 * j,
      z = Math.round(shore(Math.round(x / BANK.width) * BANK.width) / BANK.step) * BANK.step;
    if (Math.abs(x - PIER.x) < 0.663 || rng() < 0.471) continue;
    const w = 0.068 + 0.183 * rng();
    b.add(x, GROUND - 0.32 - rng() * 0.192, z - 0.052, w, 0.079 + rng() * 0.067, w + 0.055, pick(rng, pebbles));
    if (rng() < 0.64) creeper(flowers, x, z, -1, rng);
    ice.add(x, GROUND + 0.011, z - 0.12, w * 1.424, 0.029, 0.264, 0xe6edf3);
  }
  for (const x of [HOUSE.x - 1.271, HOUSE.x + 1.476]) {
    const z = HOUSE.z + 0.456;
    b.add(x, GROUND + 0.114, z, 0.72, 0.229, 0.367, 0x92938d);
    b.add(x, GROUND + 0.234, z, 0.787, 0.066, 0.406, 0xb5b4a7);
    planter(flowers, x, GROUND + 0.267, z, rng);
    ice.add(x, GROUND + 0.279, z, 0.771, 0.059, 0.404, 0xf1faf8);
  }
  b.build(scene);
  const flower = flowers.build(scene, true, meadowSurface(GROUND)),
    snow = ice.build(scene, undefined, false);
  return (s) => {
    flower.visible = s !== 'winter';
    snow.visible = s === 'winter';
  };
}

function bench(scene) {
  const b = new Blocks(),
    x = BENCH.x,
    z = BENCH.z,
    y = GROUND;
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) b.add(x + 0.572 * s, y + 0.239, z + 0.151 * d, 0.088, 0.478, 0.092, 0x714838);
    b.add(x + 0.572 * s, y + 0.627, z - 0.185, 0.087, 0.583, 0.08, 0x8a5b36, -0.165);
    b.add(x + 0.572 * s, y + 0.358, z, 0.098, 0.081, 0.479, 0x6c4a2f);
  }
  for (let i = -1; i <= 1; i++) b.add(x, y + 0.443, z + i * 0.151, 1.389, 0.072, 0.143, 0xc58d52);
  for (const h of [0.697, 0.861]) b.add(x, y + h, z - 0.148, 1.415, 0.135, 0.065, 0xbf8d58, -0.141);
  b.build(scene);
  shade(scene, x, y, z, 2.108, 0.862, 0.47);
  return target(scene, 'rest', '坐下看景', x, y + 0.431, z, 1.48, 1, 0.54);
}

export function landscape(scene) {
  const rng = random(8812);
  const changeGround = bank(scene, rng),
    hills = valley(scene),
    changeYard = yard(scene, rng);
  const grove = new Blocks(),
    foliage = new Flora(),
    snow = new Blocks();
  for (let i = 0; i < 26; i++)
    bamboo(grove, foliage, -10.562 - rng() * 1.798, GROUND, 3.57 - rng() * 2.645, 1.626 + rng() * 2.866, 1.02, rng);
  for (let i = 0; i < 13; i++)
    bamboo(
      grove,
      foliage,
      -15.39 - rng() * 0.573,
      GROUND,
      -9.804 - rng() * 3.941,
      1.479 + rng() * 1.821,
      0.77,
      rng,
    );
  for (let i = 0; i < 8; i++)
    bamboo(grove, foliage, -7.117 - rng() * 0.435, GROUND, 2.141 + rng() * 0.35, 1.642 + rng() * 0.947, 0.633, rng);
  const rear = random(6711);
  for (const [x, z, count, height] of [
    [-9.263, -30.928, 9, 3.66],
    [-15.25, -18.38, 11, 4.04],
    [3.49, -23.9, 7, 2.92],
    [-12.95, -25.412, 11, 3.775],
    [6.837, -14.233, 8, 2.883],
  ]) {
    for (let i = 0; i < count; i++) {
      const u = x + (rear() - 0.5) * 1.18,
        v = z + (rear() - 0.5) * 1.64;
      bamboo(grove, foliage, u, GROUND, v, height * (0.43 + 0.61 * rear()), 0.83, rear);
    }
  }
  const bankBamboo = random(204);
  for (let j = 0; j < 34; j++) {
    const x = 13.624 + bankBamboo() * 5.27;
    const z = 5.96 + (x - 13.624) * 1.126 + (j % 2 ? 1 : -1) * (1.55 + bankBamboo() * 1.827);
    const height = hills.sample(x, z).y;
    bamboo(grove, foliage, x, height - 0.074, z, 2.073 + bankBamboo() * 2.562, 0.917, bankBamboo);
  }
  clearView(grove.build(scene));
  clearView(foliage.build(scene, true));
  const shoreLife = banks(scene, hills.sample);
  const estate = courtyard(scene);
  const hut = cottage(scene, GROUND);
  const bridge = stoneBridge(
    scene,
    vec(5.657, 0, shore(5.657) - 0.304),
    vec(8.353, 0, nearShore(8.353) + 0.637),
    GROUND,
  );
  for (let i = 0; i < 6; i++)
    shade(scene, HOUSE.x + 1.282 - i * 0.487, GROUND + 0.025, HOUSE.z + 0.514, 1.739, 2.31, 0.226);
  const chair = bench(scene);
  const mail = mailbox(scene, MAIL.x, GROUND, MAIL.z);
  const post = group(scene, SIGN.x, GROUND, SIGN.z);
  const sign = new Blocks();
  sign.add(0, 0.33, 0, 0.086, 0.66, 0.073, 0x6d4934);
  sign.add(0, 0.639, 0, 0.528, 0.237, 0.083, 0x97734a);
  sign.add(0, 0.639, 0.047, 0.362, 0.033, 0.021, 0x342c25);
  for (const s of [-1, 1])
    sign.add(0.186, s * 0.041 + 0.639, 0.046, 0.134, 0.032, 0.023, 0x342c25, 0, 0, -s * 0.732);
  sign.build(post);
  const signHit = target(post, 'works', '查看作品', 0, 0.493, 0, 0.72, 0.784, 0.491);
  const step = new Blocks();
  for (let i = -1; i <= 1; i++) {
    step.add(PIER.x + i * 0.356, GROUND + 0.046, PIER.z - 0.15, 0.354, 0.134, 0.678, masonryColor(i));
    step.add(PIER.x + i * 0.356, GROUND - 0.224, PIER.z - 0.15, 0.354, 0.425, 0.639, 0x9e9b8e);
  }
  step.build(scene);
  snow.add(BENCH.x, GROUND + 0.498, BENCH.z, 1.391, 0.051, 0.435, 0xf4f6f5);
  const frost = snow.build(scene, undefined, false);
  return {
    hut,
    hills,
    bridge,
    estate,
    targets: [hut.hit, mail, chair, signHit],
    season(s) {
      changeGround(s);
      hills.season(s);
      changeYard(s);
      shoreLife(s);
      estate.season(s);
      frost.visible = bridge.frost.visible = s === 'winter';
    },
  };
}

function masonryColor(i) {
  return stones[i + 1];
}
