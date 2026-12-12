import * as THREE from '../vendor/three.module.js';
import { Blocks, group, pick, random, shade, target, tint, TAU, clamp, ease } from './blocks.js';
import { GROUND, HOUSE, BOUNDARY, margin } from './layout.js';
import { fbm, shore } from './valley.js';

const granite = [0xb4afa1, 0xada998, 0xbfb9ad, 0xa7a79c, 0xc6c1af];
const tile = [0x5d6668, 0x46515b, 0x4f5f69, 0x536270];
const grass = { spring: 0xb2cd82, summer: 0x91b36b, autumn: 0xa7b874, winter: 0xf1f6f8 };
const lightLeaves = [0x6c8946, 0x566f40, 0x829247, 0x506c43, 0xa2a352];

function meadow(root) {
  const n = 136;
  const g = new THREE.PlaneGeometry(27.9, 37.6, n, n);
  g.rotateX(-Math.PI / 2);
  g.translate(-3.01, -0.005, -14.4);
  const positions = g.attributes.position,
    colors = new Float32Array(positions.count * 3);
  const indices = [];
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      z = positions.getZ(i);
    const inside = margin(x, z);
    const bank = shore(x) - z;
    const edge = ease(clamp((inside + 0.45) * 0.41, 0, 1));
    const patch = fbm(x * 0.237 + 16, z * 0.259) * 0.72 + fbm(x * 1.16, z * 1.135) * 0.28;
    const variation = ease(clamp((patch - 0.226) * 1.94, 0, 1));
    const value = (0.608 + variation * 0.461) * (0.755 + edge * 0.245);
    colors.set([value * (0.749 + 0.391 * variation), value, value * (1.129 - variation * 0.33)], 3 * i);
    if (i % (n + 1) === n || i >= positions.count - n - 1 || bank < 1.135 || inside < -0.58) continue;
    indices.push(i, i + n + 1, i + 1, i + n + 1, i + n + 2, i + 1);
  }
  g.setIndex(indices);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const surface = new THREE.MeshLambertMaterial({ vertexColors: true });
  surface.onBeforeCompile = (shader) => {
    const vary = 'varying vec2 grassPos;\n';
    shader.vertexShader =
      vary +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n grassPos=position.xz;');
    shader.fragmentShader =
      vary +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 cell=floor(grassPos*vec2(15.,19.));
      vec3 seed=fract(cell.xyx*vec3(.113,.342,.683));
      seed+=dot(seed,seed.yzx+17.17);
      float speckle=fract((seed.x+seed.y)*seed.z)-.5;
      float grain=1.-smoothstep(.04,.139,length(fwidth(grassPos)));
      diffuseColor.rgb*=1.+.261*grain*speckle;
    `,
      );
  };
  const lawn = new THREE.Mesh(g, surface);
  lawn.receiveShadow = true;
  root.add(lawn);
  return lawn;
}

function edgeWall(root, rng, snow) {
  const b = new Blocks(),
    hedge = new Blocks();
  for (let i = 1; i < BOUNDARY.length; i++) {
    const [x, z] = BOUNDARY[i - 1],
      [u, v] = BOUNDARY[i];
    const len = Math.hypot(u - x, v - z),
      dx = (u - x) / len,
      dz = (v - z) / len;
    const angle = -Math.atan2(dz, dx),
      bays = Math.ceil(len / 2.18),
      size = len / bays;
    const wall = i >= 3 && i <= 10;
    const top = wall ? 0.871 : 0.536;
    for (let j = 0; j < bays; j++) {
      const center = (j + 0.5) * size;
      const cx = x + center * dx,
        cz = z + center * dz;
      if ((i === 7 && j === 1) || (i === 2 && j === 0) || (i === 13 && j === 1)) continue;
      b.add(cx, 0.097, cz, size + 0.016, 0.228, 0.27, pick(rng, granite), 0, angle);
      if (wall) {
        b.add(cx, 0.497, cz, size + 0.036, 0.673, 0.171, 0xf1ead7, 0, angle);
        b.add(cx, top - 0.029, cz, size + 0.027, 0.092, 0.297, 0x60615a, 0, angle);
        for (let k = 0; k < 17; k++) {
          const distance = ((k + 0.5) / 17 - 0.5) * size;
          const p = cx + dx * distance,
            q = cz + dz * distance;
          b.add(p, top + 0.038, q, size / 17 + 0.002, 0.096, 0.366, pick(rng, tile), 0, angle);
          b.add(p, top + 0.113, q, size / 17 + 0.002, 0.058, 0.197, 0x414950, 0, angle);
        }
        snow.add(cx, top + 0.16, cz, size, 0.057, 0.341, 0xe5edf4, 0, angle);
      } else {
        for (const h of [0.322, 0.567]) b.add(cx, h, cz, size + 0.027, 0.072, 0.086, 0x806342, 0, angle);
        for (let k = -2; k <= 2; k++) {
          b.add(cx + (dx * k * size) / 5, 0.387, cz + (dz * k * size) / 5, 0.054, 0.362, 0.064, 0x957b55, 0, angle);
        }
      }
      for (const s of [-1, 1]) {
        const p = cx + (s * dx * size) / 2,
          q = cz + (s * dz * size) / 2;
        b.add(p, top * 0.52, q, 0.119, top + 0.184, 0.181, wall ? 0x999586 : 0x755938, 0, angle);
      }
      if (rng() < 0.38) continue;
      for (let k = 0; k < 12; k++) {
        const t = rng() * size - size * 0.5;
        const w = 0.16 + rng() * 0.371;
        const p = cx + dx * t + dz * (0.234 + 0.12 * rng()),
          q = cz + dz * t - dx * (0.234 + rng() * 0.12);
        hedge.add(p, w * 0.51, q, w, w * 1.257, w, pick(rng, lightLeaves), 0.046, rng() * 0.94, 0.045);
      }
    }
  }
  b.build(root);
  return hedge.build(root);
}

function moonGate(parent, snow) {
  const [x, z] = BOUNDARY[6],
    [u, v] = BOUNDARY[7];
  const a = -Math.atan2(v - z, u - x);
  const gate = group(parent, (x + u) / 2, 0, (z + v) / 2);
  gate.rotation.y = a;
  const wall = new Blocks();
  const radius = 1.207;
  for (let i = -21; i <= 21; i++) {
    const x = i * 0.087;
    const half = Math.abs(x) >= radius ? 0 : Math.sqrt(radius * radius - x * x);
    const top = 2.596 + 0.255 * (Math.abs(i) / 21) ** 4;
    const lo = 1.17 + half;
    wall.add(x, (top + lo) / 2, 0, 0.088, top - lo, 0.37, 0xe4ddc9);
    wall.add(x, (1.17 - half) / 2, 0, 0.088, Math.max(0.001, 1.17 - half), 0.369, 0xe7e2d7);
    wall.add(x, top, 0, 0.09, 0.134, 0.618, pick(random(231 + i), tile));
    wall.add(x, top + 0.11, 0, 0.091, 0.117, 0.323, 0x34434e);
    snow.add(
      (u + x * 2 * Math.cos(a) + BOUNDARY[6][0]) / 2,
      top + 0.186,
      (v - x * 2 * Math.sin(a) + z) / 2,
      0.094,
      0.043,
      0.497,
      0xe1ecf4,
      0,
      a,
    );
  }
  for (let i = 0; i < 68; i++) {
    const a = (i * TAU) / 68;
    if (Math.sin(a) < -0.94) continue;
    wall.add(radius * Math.cos(a), 1.17 + radius * Math.sin(a), 0, 0.154, 0.119, 0.433, 0x6c706d, 0, 0, a);
  }
  for (const s of [-1, 1]) {
    wall.add(s * 1.826, 1.311, 0, 0.204, 2.656, 0.481, 0xc6c4b9);
    wall.add(s * 1.826, 0.205, 0, 0.285, 0.409, 0.522, 0x807e73);
  }
  wall.build(gate);
}

function gardenPath(b, route, width, rng) {
  for (let i = 1; i < route.length; i++) {
    const [x, z] = route[i - 1],
      [u, v] = route[i];
    const length = Math.hypot(u - x, v - z);
    const n = Math.max(1, Math.round(length / 0.431));
    const angle = Math.atan2(u - x, v - z);
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      for (let k = 0; k < 2; k++) {
        const d = (k - 0.5) * width * 0.5;
        const cx = x + (u - x) * t + d * Math.cos(angle),
          cz = z + (v - z) * t - d * Math.sin(angle);
        b.add(
          cx,
          0.008 + rng() * 0.004,
          cz,
          width * 0.5 - 0.012,
          0.054,
          length / n - 0.012,
          pick(rng, granite),
          0,
          angle + (rng() - 0.5) * 0.047,
        );
      }
    }
  }
}

function terrace(parent, stone, rng) {
  const x = HOUSE.x,
    z = HOUSE.z - 6.543;
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      if (Math.abs(i) + Math.abs(j) > 5) continue;
      stone.add(x + i * 0.556, 0.015, z + j * 0.556, 0.552, 0.062, 0.552, tint(pick(rng, granite), 0.892));
    }
  const circular = (px, py, pz, r, h, c) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r * 1.029, h, 12),
      new THREE.MeshLambertMaterial({ color: c }),
    );
    m.position.set(px, py, pz);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
  };
  for (let k = 0; k < 4; k++) {
    const a = ((k + 0.5) * TAU) / 4;
    const u = x + Math.cos(a) * 0.978,
      v = z + Math.sin(a) * 0.978;
    circular(u, 0.237, v, 0.174, 0.38, 0x888982);
    circular(u, 0.435, v, 0.227, 0.103, 0xa7a59a);
    shade(parent, u, 0.049, v, 0.958, 0.928, 0.388);
  }
  circular(x, 0.432, z, 0.224, 0.774, 0x7d817a);
  circular(x, 0.821, z, 0.663, 0.111, 0xb8b7a9);
  shade(parent, x, 0.049, z, 2.11, 1.81, 0.41);
  stone.add(x, 0.914, z, 0.747, 0.067, 0.434, 0x684931);
  stone.add(x, 0.996, z, 0.208, 0.144, 0.19, 0x915537);
  stone.add(x, 1.087, z, 0.142, 0.045, 0.147, 0x773d27);
  stone.add(x - 0.136, 1.039, z, 0.122, 0.057, 0.044, 0x864e31, 0, 0, -0.564);
  for (const side of [-1, 1]) stone.add(x + side * 0.272, 1.009, z + 0.062, 0.098, 0.123, 0.098, 0xa5c0b5);
  return target(parent, 'rest', '后院 · 稍坐', x, 0.65, z, 1.539, 1.294, 1.532);
}

export function courtyard(scene) {
  const root = group(scene, 0, GROUND, 0);
  const rng = random(899),
    b = new Blocks(),
    snow = new Blocks(),
    meadowPlants = new Blocks();
  const lawn = meadow(root);
  const hedges = edgeWall(root, rng, snow);
  moonGate(root, snow);
  const tea = terrace(root, b, rng);
  const path = [
    [-3.43, -2.47],
    [-1.977, -3.601],
    [-2.047, -8.444],
    [-2.711, -10.076],
    [-3.67, -10.902],
  ];
  gardenPath(b, path, 0.626, rng);
  gardenPath(
    b,
    [
      [-4.212, -2.818],
      [-9.78, -3.25],
      [-10.78, -6.271],
      [-10.624, -9.8],
      [-8.887, -11.665],
      [-6.583, -11.665],
    ],
    0.94,
    rng,
  );
  gardenPath(
    b,
    [
      [-6.013, -12.888],
      [-9.403, -14.138],
      [-11.211, -17.464],
      [-10.916, -21.072],
      [-8.311, -26.611],
      [-5.251, -29.523],
      [-5.251, -31.66],
    ],
    0.941,
    rng,
  );
  gardenPath(
    b,
    [
      [-2.104, -8.588],
      [3.15, -8.856],
      [6.404, -10.851],
      [6.97, -13.486],
      [5.667, -17.57],
      [2.808, -23.019],
      [0.354, -26.843],
      [-5.251, -29.523],
    ],
    0.743,
    rng,
  );
  for (let i = 0; i < 1810; i++) {
    const x = rng() * 24.8 - 15.55,
      z = -8.03 - rng() * 23.6;
    const inside = margin(x, z);
    if (inside < 0.12) continue;
    const flowers = fbm(x * 0.381 + 4.1, z * 0.459 - 5.17);
    if (inside > 2.41 && rng() > 0.142 + 1.7 * Math.max(0, flowers - 0.475)) continue;
    if (z > -13.876 && x < -0.98 && x > -9.804) continue;
    const s = inside < 1.67 ? 0.209 + rng() * 0.439 : 0.051 + rng() * (0.074 + flowers * 0.158);
    const y = s * 0.311;
    for (let j = 0; j < 3; j++) {
      const a = j * 2.095;
      meadowPlants.add(
        x + Math.cos(a) * s * 0.23,
        y,
        z + Math.sin(a) * s * 0.23,
        s * 0.369,
        s * 0.781,
        s * 0.221,
        pick(rng, lightLeaves),
        0.487,
        a,
        0.277,
      );
    }
    if (flowers > 0.563 && rng() < 0.46) {
      meadowPlants.add(x, y * 2, z, 0.019, 0.174, 0.021, 0x66834c);
      meadowPlants.add(x, y * 2 + 0.091, z, 0.087, 0.062, 0.071, pick(rng, [0xfff4cf, 0xffedcc, 0xf4b656]));
    }
  }
  b.build(root);
  const plant = meadowPlants.build(root);
  const frost = snow.build(root, undefined, false);
  return {
    tea,
    root,
    season(s) {
      lawn.material.color.set(grass[s]);
      hedges.visible = plant.visible = s !== 'winter';
      frost.visible = s === 'winter';
    },
  };
}
