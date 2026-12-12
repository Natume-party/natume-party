import { courtyard } from './courtyard.js';
import { shore, nearShore, fbm, valley, tributary } from './valley.js';
export { shore, riverZ, riverWidth, nearShore } from './valley.js';
import * as THREE from '../vendor/three.module.js';
import { Blocks, pick, random, shade, target, tint, vec, group } from './blocks.js';
import { banks } from './banks.js';
import { cottage, mailbox, stoneBridge } from './cottage.js';

import { GROUND, HOUSE, PIER, FIELD, BENCH } from './layout.js';
export { GROUND, TREE, PIER, FIELD, BENCH } from './layout.js';

const stones = [0xbabdb9, 0x9da19e, 0xaaa9a3, 0x969897, 0xb9b4ac, 0xb3afa5];
const pebbles = [0x999e8b, 0x738169, 0x888e7e, 0xbbbeb0, 0xa9ab99];
const shrubs = [0x668548, 0x739744, 0x8aa056, 0x546b38, 0x9dba57];
const turfColor = { spring: 0x97b26d, summer: 0x78965f, autumn: 0x899f69, winter: 0xf4f7fa };

function bank(scene, rng) {
  const stone = new Blocks(),
    grass = new Blocks(),
    plants = new Blocks(),
    petals = new Blocks();
  const zStep = 0.178,
    breadth = 0.324;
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
        const depth = 0.343;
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
          if (rng() < 0.45) {
            for (let j = 0; j < 3; j++) {
              const p = x + (rng() - 0.5) * 0.24;
              for (let l = 0; l < rng() * 6 + 1; l++)
                plants.add(p, GROUND - 0.084 * l, edge - side * 0.072, 0.101, 0.097, 0.093, pick(rng, shrubs));
            }
          }
        }
        if ((isRock && rng() < 0.87) || (side === -1 && Math.abs(x - PIER.x) < 0.84)) continue;
        for (let j = 0; j < 4; j++) {
          const height = 0.035 + rng() * (isRock ? 0.097 : 0.225);
          plants.add(
            x + rng() * 0.16,
            surfY + 0.35 * height,
            edge + side * (i + 0.6) * depth,
            0.035,
            height,
            0.035,
            pick(rng, shrubs),
            rng() * 0.4,
            0,
            rng() - 0.5,
          );
        }
      }
    }
  }
  for (let i = 0; i < 780; i++) {
    const x = rng() * 26 - 13,
      z = -12 + rng() * 16;
    if (
      z > shore(x) - 0.93 ||
      (Math.abs(x - FIELD.x) < 1.59 * FIELD.scale && Math.abs(z - FIELD.z) < 1.19 * FIELD.scale) ||
      (x > HOUSE.x - 4.48 && x < HOUSE.x + 2.63 && z < HOUSE.z + 0.7 && z > HOUSE.z - 4.54)
    )
      continue;
    const path = Math.abs(x + 2.22 - z * 0.532) < 0.84 || (Math.abs(z + 2.37) < 0.51 && x > -4.35 && x < 4.61);
    if (path || (x > -6.98 && x < -4.66 && z > -0.88 && z < 1.57)) continue;
    const s = 0.36 + rng() * 0.65;
    for (let j = 0; j < 3; j++) {
      const h = (0.125 + rng() * 0.224) * s;
      plants.add(
        x + rng() * 0.142,
        GROUND + 0.41 * h,
        z + rng() * 0.15,
        0.053,
        h,
        0.042,
        pick(rng, shrubs),
        rng() * 0.67,
        0,
        rng() - 0.5,
      );
    }
    if (rng() < 0.28) {
      const h = s * 0.422;
      plants.add(x, GROUND + h / 2, z, 0.021, h, 0.02, 0x739245);
      petals.add(x, GROUND + h, z, 0.084, 0.067, 0.074, pick(rng, [0xfff9de, 0xfff9e4, 0xeab868, 0xffcf94]));
    }
  }
  for (let i = 0; i < 13; i++) {
    const z = HOUSE.z + 1.18 + i * 0.371;
    for (let j = -1; j <= 1; j++) {
      const x = -2.338 + z * 0.534 + j * 0.439;
      if (z > shore(x) - 1.32) continue;
      stone.add(x, GROUND - 0.022, z, 0.431, 0.089, 0.359, pick(rng, stones), 0, -0.064, 0);
    }
  }
  for (let j = 0; j < 18; j++) {
    stone.add(
      -3.221 + j * 0.415,
      GROUND - 0.011,
      -2.156 - 0.056 * Math.sin(j * 0.54) - j * 0.033,
      0.402,
      0.078,
      0.698,
      pick(rng, stones),
      0,
      rng() * 0.13,
      0,
    );
  }
  stone.build(scene);
  const turf = grass.build(scene, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const leaves = plants.build(scene);
  const flower = petals.build(scene);
  return (season) => {
    turf.material.color.set(turfColor[season]);
    leaves.visible = flower.visible = season !== 'winter';
  };
}

function yard(scene, rng) {
  const b = new Blocks(),
    leaves = new Blocks(),
    flowers = new Blocks(),
    ice = new Blocks();
  for (const [cx, cz, n] of [
    [-3.64, 0.525, 22],
    [-4.958, -1.503, 19],
    [-2.405, -3.461, 13],
    [3.874, -4.524, 11],
    [5.926, -6.72, 11],
  ]) {
    const size = 0.808;
    for (let i = 0; i < n; i++) {
      const x = cx + (rng() - 0.5) * size,
        z = cz + (rng() - 0.5) * size * 0.692;
      const h = 0.093 + rng() * 0.352;
      for (let j = 0; j < 4; j++) {
        const a = j * 1.57;
        leaves.add(
          x + 0.068 * Math.cos(a),
          GROUND + h * 0.36,
          z + 0.081 * Math.sin(a),
          0.076,
          h * 0.81,
          0.079,
          pick(rng, shrubs),
          0,
          -a,
          -0.58,
        );
      }
      if (rng() < 0.49) {
        leaves.add(x, GROUND + h / 2 + 0.012, z, 0.016, h + 0.032, 0.014, 0x61883a);
        flowers.add(
          x,
          GROUND + h + 0.041,
          z,
          0.069,
          0.061,
          0.067,
          pick(rng, [0xffe1a7, 0xffe9cb, 0xf5f1e7, 0xe8b676]),
        );
      }
    }
    shade(scene, cx, GROUND + 0.008, cz, 1.249, 0.929, 0.451);
  }
  for (let j = 0; j < 61; j++) {
    const x = -5.348 + 0.151 * j,
      z = Math.round(shore(x) / 0.178) * 0.178;
    if (Math.abs(x - PIER.x) < 0.663 || rng() < 0.471) continue;
    const w = 0.068 + 0.183 * rng();
    b.add(x, GROUND - 0.32 - rng() * 0.192, z - 0.052, w, 0.079 + rng() * 0.067, w + 0.055, pick(rng, pebbles));
    for (let l = 0; l < 4; l++) {
      const s = 0.037 + rng() * 0.109;
      leaves.add(x + rng() * 0.174, GROUND - 0.098 * rng(), z - 0.015, s, 0.12, s, pick(rng, shrubs));
    }
    ice.add(x, GROUND + 0.011, z - 0.12, w * 1.424, 0.029, 0.264, 0xe6edf3);
  }
  for (const x of [HOUSE.x - 1.271, HOUSE.x + 1.476]) {
    const z = HOUSE.z + 0.456;
    b.add(x, GROUND + 0.114, z, 0.72, 0.229, 0.367, 0x92938d);
    b.add(x, GROUND + 0.234, z, 0.787, 0.066, 0.406, 0xb5b4a7);
    for (let j = 0; j < 16; j++) {
      const px = x + (rng() - 0.5) * 0.72,
        pz = z + (rng() - 0.5) * 0.273;
      const h = 0.357 + rng() * 0.254;
      leaves.add(
        px,
        GROUND + 0.315,
        pz,
        0.117,
        0.17 + rng() * 0.148,
        0.113,
        pick(rng, shrubs),
        rng() - 0.462,
        0,
        rng() - 0.5,
      );
      leaves.add(px, GROUND + (h + 0.177) / 2, pz, 0.028, h - 0.177, 0.028, 0x647f3e);
      flowers.add(px, GROUND + h, pz, 0.119, 0.091, 0.121, pick(rng, [0xffd178, 0xffedc2, 0xffebe6]));
    }
    ice.add(x, GROUND + 0.279, z, 0.771, 0.059, 0.404, 0xf1faf8);
  }
  b.build(scene);
  const plant = leaves.build(scene),
    flower = flowers.build(scene),
    snow = ice.build(scene, undefined, false);
  return (s) => {
    plant.visible = flower.visible = s !== 'winter';
    snow.visible = s === 'winter';
  };
}

export function bamboo(batch, x, y, z, height, scale, rng) {
  const segs = Math.ceil(height / (0.417 * scale));
  const drift = (rng() - 0.5) * 0.246;
  for (let i = 0; i < segs; i++) {
    const s = height / segs,
      r = i / segs;
    const px = x + r * drift * height;
    const d = scale * (0.091 - 0.039 * r);
    const py = y + s * (i + 0.5);
    batch.add(px, py, z, d, s * 1.04, d, tint(0x6c864a, 0.6 + r * 0.77), 0, 0, -drift);
    batch.add(px + (drift * s) / 2, py + s / 2, z, d * 1.27, scale * 0.033, d * 1.27, 0x9ba75d, 0, 0, -drift);
    if (r < 0.32 || rng() < 0.4) continue;
    const side = rng() < 0.5 ? 1 : -1;
    const arm = (0.37 + rng() * 0.43) * scale;
    batch.beam(
      vec(px, py, z),
      vec(px + side * arm, py + arm * 0.4, z + 0.106),
      0.019 * scale,
      0.019 * scale,
      0x60763f,
    );
    for (let j = 0; j < 8; j++) {
      const f = rng();
      batch.add(
        px + side * (0.059 + arm * f),
        py + arm * 0.4 * f - 0.041,
        z + 0.135 + (rng() - 0.5) * 0.187,
        0.089 * scale,
        scale * (0.18 + 0.135 * rng()),
        0.042 * scale,
        pick(rng, shrubs),
        rng(),
        rng(),
        side * (rng() + 0.28),
      );
    }
  }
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
    snow = new Blocks();
  for (let i = 0; i < 26; i++)
    bamboo(grove, -10.562 - rng() * 1.798, GROUND, 3.57 - rng() * 2.645, 1.626 + rng() * 2.866, 1.02, rng);
  for (let i = 0; i < 13; i++)
    bamboo(grove, -13.795 - rng() * 0.496, GROUND, -10.68 - rng() * 2.035, 1.479 + rng() * 1.821, 0.77, rng);
  for (let i = 0; i < 8; i++)
    bamboo(grove, -6.184 - rng() * 0.664, GROUND, 2.051 + rng() * 0.35, 1.642 + rng() * 0.947, 0.633, rng);
  const rear = random(6711);
  for (const [x, z, count, height] of [
    [-8.84, -28.13, 9, 3.66],
    [-13.64, -18.36, 11, 4.04],
    [3.78, -24.32, 7, 2.92],
  ]) {
    for (let i = 0; i < count; i++) {
      const u = x + (rear() - 0.5) * 1.18,
        v = z + (rear() - 0.5) * 1.64;
      bamboo(grove, u, GROUND, v, height * (0.43 + 0.61 * rear()), 0.83, rear);
    }
  }
  const stalks = grove.build(scene);
  const foliageMat = stalks.material;
  stalks.material = foliageMat.clone();
  stalks.material.onBeforeCompile = (shader) => {
    foliageMat.onBeforeCompile(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphatest_fragment>',
      `
      if(length(vViewPosition)<5.481)discard;
      #include <alphatest_fragment>
    `,
    );
  };
  const shoreLife = banks(scene);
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
  const mail = mailbox(scene, HOUSE.x + 0.345, GROUND, -0.862);
  const post = group(scene, -2.514, GROUND, -2.936);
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
