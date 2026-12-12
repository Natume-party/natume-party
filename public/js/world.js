import * as THREE from '../vendor/three.module.js';
import { Blocks, pick, random, shade, target, tint, vec, clamp, group, TAU } from './blocks.js';
import { cottage, mailbox, stoneBridge } from './cottage.js';

export const GROUND = 0.54;
export const BENCH = { x: 2.082, z: -2.314 };
export const TREE = { x: 2.97, z: -4.13 };
export const PIER = { x: -0.893, z: 0.345 };
export const FIELD = { x: 0.397, z: -4.396 };
export const shore = (x) => {
  const k = clamp(x, -6, 6);
  return -0.18 - 0.563 * k - Math.max(0, k) ** 2 * 0.058 + 0.25 * Math.sin((x - k) * 0.46);
};
export const riverWidth = (x) => 5.41 + 0.116 * clamp(x, 0, 7);
export const riverZ = (x) => shore(x) + riverWidth(x) * 0.5;

function hash2(x, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function hash3(x, y, z) {
  return hash2((hash2(x, y) * 1e6) | 0, z);
}
function vnoise(x, z) {
  const xi = Math.floor(x),
    zi = Math.floor(z);
  const xf = x - xi,
    zf = z - zi;
  const u = xf * xf * (3 - 2 * xf),
    v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi),
    b = hash2(xi + 1, zi),
    c = hash2(xi, zi + 1),
    d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z) {
  let s = 0,
    amp = 0.5,
    f = 1;
  for (let i = 0; i < 4; i++) {
    s += amp * vnoise(x * f, z * f);
    f *= 2;
    amp *= 0.5;
  }
  return s / 0.9375;
}

const stones = [0xbabdb9, 0x9da19e, 0xaaa9a3, 0x969897, 0xb9b4ac, 0xb3afa5];
const pebbles = [0x999e8b, 0x738169, 0x888e7e, 0xbbbeb0, 0xa9ab99];
const shrubs = [0x668548, 0x739744, 0x8aa056, 0x546b38, 0x9dba57];
const seasons = {
  spring: [0xc4dd84, 0x9bbf74, 0x71995b, 0x88af69, 0x90bb85],
  summer: [0x91ac58, 0x66894c, 0x518649, 0x486e41, 0x6ba073],
  autumn: [0xb6bc77, 0x8fa055, 0x668655, 0x9aab68, 0xb6ad63],
  winter: [0xf4f7fa, 0xdfecf4, 0xa8b5bb, 0x798e88, 0x8a897a],
};

function bank(scene, rng) {
  const stone = new Blocks(),
    grass = new Blocks(),
    plants = new Blocks(),
    petals = new Blocks();
  const zStep = 0.178,
    breadth = 0.324;
  const a = -78,
    b = 78;
  for (let ix = a; ix <= b; ix++) {
    const x = ix * breadth;
    const line = Math.round(shore(x) / zStep) * zStep;
    const near =
      Math.round((shore(x) + riverWidth(x) + 5.14 * Math.exp(-((x - 0.38) ** 2) / 11.94)) / zStep) * zStep;
    for (const side of [-1, 1]) {
      const edge = side === -1 ? line : near,
        yard = side === -1 && x > -8 && x < 3.8;
      const length = 29 + Math.sin(x * 0.14) * 2;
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
      (x > -1.4 && x < 2.3 && z < -2.6 && z > -6.6) ||
      (x > -5.8 && x < -1.22 && z < -3.2 && z > -7.6)
    )
      continue;
    const path = Math.abs(x + 2.22 - z * 0.3) < 0.814 || (Math.abs(z + 2.17) < 0.51 && x > -2.9 && x < 2.23);
    if (path) continue;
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
  for (let i = 0; i < 9; i++) {
    const z = -2.565 + i * 0.385;
    for (let j = -1; j <= 1; j++) {
      const x = -2.43 + z * 0.34 + j * 0.419;
      if (z > shore(x) - 1.32) continue;
      stone.add(x, GROUND - 0.022, z, 0.412, 0.089, 0.371, pick(rng, stones), 0, -0.064, 0);
    }
  }
  for (let j = 0; j < 10; j++) {
    stone.add(
      -2.317 + j * 0.426,
      GROUND - 0.011,
      -2.072 - 0.07 * Math.sin(j),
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
    turf.material.color.set(seasons[season][0]);
    leaves.visible = flower.visible = season !== 'winter';
  };
}

function treeLine(scene, rng) {
  const crowns = Array.from({ length: 4 }, () => new Blocks()),
    trunks = new Blocks();
  const geo = new THREE.PlaneGeometry(59, 60, 160, 120);
  geo.rotateX(-Math.PI / 2);
  const xyz = geo.attributes.position;
  const baseHeight = (x, z) => {
    const radius = Math.hypot(x, z);
    const shoreDistance = Math.abs(z - riverZ(x));
    const cover = clamp((radius - 10) / 8, 0, 1) * clamp((shoreDistance - 6) / 3, 0, 1);
    return (
      GROUND -
      0.13 +
      cover *
        (0.93 + 2.3 * fbm(x * 0.179 - 10, z * 0.171 + 23) + 0.47 * Math.sin(x * 0.56) + 0.301 * Math.cos(z * 1.28))
    );
  };
  for (let i = 0; i < xyz.count; i++) {
    const x = xyz.getX(i),
      z = xyz.getZ(i);
    const y = baseHeight(x, z);
    xyz.setY(i, Math.abs(z - riverZ(x)) < 6.9 ? -0.808 : y);
  }
  geo.computeVertexNormals();
  const hill = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x729264 }));
  hill.receiveShadow = true;
  scene.add(hill);
  const village = new Blocks();
  const sites = [];
  for (let i = 0; i < 15; i++) {
    const a = (TAU * (i + 0.31)) / 15;
    const r = 18.4 + 1.62 * rng(),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (Math.abs(z - riverZ(x)) < 8) continue;
    const y = baseHeight(x, z),
      h = 0.741 + rng() * 0.761;
    sites.push({ x, z });
    village.add(x, (y + h) / 2, z, 2.113, y + h, 1.634, 0xeeeade);
    for (let k = 0; k <= 5; k++) village.add(x, y + h + k * 0.113, z, 2.371, 0.116, 1.992 - k * 0.311, 0x384857);
    for (const offset of [-1, 0, 1])
      village.add(x + offset * 0.656, y + h - 0.38, z + 0.822, 0.26, 0.513, 0.05, 0x584435);
  }
  village.build(scene, undefined, false);
  for (let i = 0; i < 960; i++) {
    const angle = TAU * rng(),
      r = 10.21 + rng() * 14.89,
      x = Math.cos(angle) * r,
      z = Math.sin(angle) * r;
    if (Math.abs(z - riverZ(x)) < 6.71 || sites.some((p) => Math.hypot(p.x - x, p.z - z) < 1.871)) continue;
    const v = fbm(x * 0.211, z * 0.281);
    const h = (0.33 + rng() * 1.331) * (0.384 + v * 1.423);
    const batch = crowns[i % 4],
      base = baseHeight(x, z);
    const width = 0.343 + h * 0.276;
    trunks.add(x, base + h * 0.375, z, 0.086, h * 0.91, 0.094, 0x675941);
    for (let j = 0; j < 14; j++) {
      const a = rng() * TAU,
        f = rng(),
        s = width * (0.32 + rng() * 0.53);
      batch.add(
        x + Math.cos(a) * f * width,
        base + h * (0.842 + 0.264 * rng() - 0.276 * f),
        z + Math.sin(a) * f * width,
        s,
        s * 0.83,
        s,
        tint(0xffffff, 0.61 + 0.377 * rng()),
      );
    }
  }
  trunks.build(scene, undefined, false);
  const groves = crowns.map((b) => b.build(scene, new THREE.MeshLambertMaterial({ vertexColors: true }), false));
  return (season) => {
    groves.forEach((m, i) => m.material.color.set(seasons[season][i + 1]));
    hill.material.color.set(season === 'winter' ? 0xc7dbe7 : 0x637d55);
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
    [-1.242, -3.256, 13],
    [2.943, -3.05, 11],
    [4.47, -5.327, 11],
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
  for (const x of [-4.721, -2.174]) {
    const z = -3.324;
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
    changeTrees = treeLine(scene, rng),
    changeYard = yard(scene, rng);
  const grove = new Blocks(),
    snow = new Blocks();
  for (let i = 0; i < 26; i++)
    bamboo(grove, -6.51 - rng() * 2.04, GROUND, rng() * 6 - 5, 2.59 + rng() * 3.92, 1.02, rng);
  for (let i = 0; i < 13; i++)
    bamboo(grove, 0.236 - rng() * 1.86, GROUND, -8.22 - rng() * 1.27, 1.944 + rng() * 2.71, 0.77, rng);
  for (let i = 0; i < 8; i++)
    bamboo(grove, -4.129 - rng() * 0.62, GROUND, 2.151 + rng() * 0.263, 2.146 + rng() * 1.091, 0.692, rng);
  grove.build(scene);
  const hut = cottage(scene, GROUND);
  const bridge = stoneBridge(
    scene,
    vec(3.798, 0, shore(3.798) - 0.251),
    vec(6.345, 0, shore(6.345) + riverWidth(6.345) + 0.216),
    GROUND,
  );
  for (let i = 0; i < 6; i++) shade(scene, -2.368 - i * 0.289, GROUND + 0.025, -3.266, 1.739, 2.31, 0.226);
  const chair = bench(scene);
  const mail = mailbox(scene, -3.143, GROUND, -0.591);
  const post = group(scene, -1.706, GROUND, -2.767);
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
    targets: [hut.hit, mail, chair, signHit],
    season(s) {
      changeGround(s);
      changeTrees(s);
      changeYard(s);
      frost.visible = bridge.visible = s === 'winter';
    },
  };
}

function masonryColor(i) {
  return stones[i + 1];
}
