import * as THREE from '../vendor/three.module.js';
import { Blocks, group, pick, random, shade, target, tint, TAU, clamp, ease } from './blocks.js';
import { GROUND, HOUSE, FIELD, BOUNDARY, POND, PAVILION, TEA, margin } from './layout.js';
import { pave, onPath } from './walks.js';
import { pavilion } from './pavilion.js';
import { pond } from './pond.js';
import { plantings } from './plantings.js';
import { Flora, meadowSurface, setBreeze } from './flora.js';
import { tuft, rosette, spike, daisy, ivory } from './wildflowers.js';
import { fbm, shore } from './valley.js';

const granite = [0xb4afa1, 0xada998, 0xbfb9ad, 0xa7a79c, 0xc6c1af];
const tile = [0x5d6668, 0x46515b, 0x4f5f69, 0x536270];
const grass = { spring: 0xb2cd82, summer: 0x91b36b, autumn: 0xa7b874, winter: 0xf1f6f8 };
function meadow(root) {
  const n = 136;
  const g = new THREE.PlaneGeometry(28.82, 40.4, n, n);
  g.rotateX(-Math.PI / 2);
  g.translate(-4.33, -0.005, -15.34);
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
    if (
      i % (n + 1) === n ||
      i >= positions.count - n - 1 ||
      bank < 1.135 ||
      (inside < -0.58 && !(z > -5.882 && x > -10.77 && x < 5.7))
    )
      continue;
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
    hedge = new Flora(),
    hedgeRng = random(853);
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
      if (i === 7 || (i === 2 && j === 0)) continue;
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
        if (k % 3 === 0) tuft(hedge, p, -0.009, q, w * 1.26, hedgeRng);
        else rosette(hedge, p, -0.008, q, w * 1.03, hedgeRng);
      }
    }
  }
  b.build(root);
  return hedge.build(root, true, meadowSurface(0));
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
  const halfWidth = Math.hypot(v - BOUNDARY[6][1], u - BOUNDARY[6][0]) / 2;
  const wing = halfWidth - 1.804;
  for (const side of [-1, 1]) {
    const mid = side * (halfWidth - wing * 0.5);
    wall.add(mid, 0.12, 0, wing, 0.24, 0.282, 0x999586);
    wall.add(mid, 0.532, 0, wing, 0.67, 0.172, 0xf1ead7);
    wall.add(mid, 0.897, 0, wing, 0.139, 0.366, tile[3]);
    wall.add(mid, 0.981, 0, wing, 0.061, 0.19, tile[1]);
  }
  wall.build(gate);
}

function riverFence(b, snow) {
  const [left, z0] = BOUNDARY[0],
    [right, z1] = BOUNDARY.at(-1);
  const slope = (z1 - z0) / (right - left),
    angle = -Math.atan(slope);
  const position = (x) => z0 + (x - left) * slope;
  for (const [from, to] of [
    [left, -4.676],
    [-1.521, 0.946],
    [1.604, 2.824],
    [5.167, right],
  ]) {
    const n = Math.ceil((to - from) / 1.58);
    const step = (to - from) / n,
      length = step / Math.cos(angle);
    for (let i = 0; i <= n; i++) {
      const x = from + i * step,
        z = position(x);
      b.add(x, 0.17, z, 0.174, 0.369, 0.186, 0x948d7f, 0, angle);
      b.add(x, 0.39, z, 0.091, 0.46, 0.109, 0x6b5037, 0, angle);
      b.add(x, 0.63, z, 0.135, 0.079, 0.153, 0x584632, 0, angle);
      if (i === n) break;
      const cx = x + step * 0.5,
        cz = position(cx);
      b.add(cx, 0.081, cz, length, 0.173, 0.176, 0xaaa592, 0, angle);
      for (const h of [0.234, 0.487]) b.add(cx, h, cz, length, 0.055, 0.068, 0x9d7953, 0, angle);
      for (let k = 1; k <= 5; k++) {
        const px = x + (k * step) / 6;
        b.add(px, 0.355, position(px), 0.047, 0.335, 0.052, 0x876944, 0, angle);
      }
      snow.add(cx, 0.537, cz, length, 0.047, 0.076, 0xf4f6f6, 0, angle);
    }
  }
}

function terrace(parent, stone, rng) {
  const { x, z } = TEA;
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
    meadowPlants = new Flora(),
    meadowRng = random(3924);
  const lawn = meadow(root);
  const hedges = edgeWall(root, rng, snow);
  moonGate(root, snow);
  const tea = terrace(root, b, rng);
  riverFence(b, snow);
  pave(b);
  const hall = pavilion(root, PAVILION.x, PAVILION.z);
  const water = pond(root, POND.x, POND.z);
  const plants = plantings(root);
  for (let i = 0; i < 1810; i++) {
    const x = rng() * 26.7 - 17.935,
      z = -9.86 - rng() * 24.03;
    const inside = margin(x, z);
    if (inside < 0.12) continue;
    const flowers = fbm(x * 0.381 + 4.1, z * 0.459 - 5.17);
    if (inside > 2.41 && rng() > 0.142 + 1.7 * Math.max(0, flowers - 0.475)) continue;
    if (onPath(x, z, 0.22)) continue;
    if (x > HOUSE.x - 4.32 && x < HOUSE.x + 2.65 && z > HOUSE.z - 4.12 && z < HOUSE.z + 1.1) continue;
    if (Math.abs(x - FIELD.x) < 1.58 * FIELD.scale && Math.abs(z - FIELD.z) < 1.25 * FIELD.scale) continue;
    if (Math.abs(x - PAVILION.x) < 2.012 && Math.abs(z - PAVILION.z) < 2.286) continue;
    if (Math.abs(x - TEA.x) < 2.04 && Math.abs(z - TEA.z) < 2.04) continue;
    if (Math.abs(x - POND.x) < 3.56 && Math.abs(z - POND.z) < 3.29) continue;
    const s = inside < 1.67 ? 0.209 + rng() * 0.439 : 0.051 + rng() * (0.074 + flowers * 0.158);
    tuft(meadowPlants, x, -0.004, z, s, meadowRng);
    if (inside > 1.67 && s > 0.12) {
      for (let j = 0; j < 3; j++) {
        const a = j * 2.4 + flowers * 4;
        const u = x + s * Math.cos(a),
          v = z + s * Math.sin(a);
        if (!onPath(u, v, 0.13)) tuft(meadowPlants, u, -0.006, v, s * (0.327 + 0.455 * meadowRng()), meadowRng);
      }
    }
    if (inside < 1.67 && rng() < 0.36) spike(meadowPlants, x, -0.004, z, s * 1.19, flowers < 0.46, meadowRng);
    else if (flowers > 0.563 && rng() < 0.46)
      daisy(
        meadowPlants,
        x,
        -0.004,
        z,
        0.118 + s * 0.9,
        0.043 + Math.min(0.03, s * 0.11),
        pick(meadowRng, ivory),
        meadowRng,
      );
  }
  b.build(root);
  const plant = meadowPlants.build(root, false, meadowSurface(0));
  const frost = snow.build(root, undefined, false);
  return {
    tea,
    hall,
    water,
    root,
    update(t, night, eye) {
      setBreeze(t);
      water.update(t, night);
      hall.update(night);
      plants.update(night, eye);
    },
    season(s) {
      hall.season(s);
      water.season(s);
      plants.season(s);
      lawn.material.color.set(grass[s]);
      hedges.visible = plant.visible = s !== 'winter';
      frost.visible = s === 'winter';
    },
  };
}
