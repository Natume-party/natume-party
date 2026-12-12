import { aqueduct } from './aqueduct.js';
import * as THREE from '../vendor/three.module.js';
import { Blocks, group, lantern, lattice, pick, random, shade, target, tint, vec, TAU } from './blocks.js';
import { bamboo } from './bamboo.js';
import { Flora, leafSurface } from './flora.js';
import { scholar } from './scholar.js';
import { precipitation } from './weather.js';
import { createSky } from './sky.js';

const wood = 0x795337,
  edge = 0x543a2a,
  grain = 0x946749;
const paper = 0xead9ac,
  plaster = 0xf1e8d6,
  pale = 0xf2e4ca;
const porcelain = 0x87aa9f;
const windowX = -0.164,
  windowY = 2.222,
  radius = 1.117,
  wallZ = -1.478;
const colors = [0x394e65, 0x385562, 0x567274, 0x777358, 0x3e4a54, 0x755141];

function moonWindow(scene, b) {
  const x = windowX,
    y = windowY,
    z = wallZ,
    r = radius;
  const wall = new THREE.Shape();
  wall.moveTo(-3.26, 0);
  wall.lineTo(3.26, 0);
  wall.lineTo(3.26, 4.01);
  wall.lineTo(-3.26, 4.01);
  wall.closePath();
  const opening = new THREE.Path();
  opening.absarc(x, y, r, 0, TAU, true);
  wall.holes.push(opening);
  const shell = new THREE.Mesh(
    new THREE.ExtrudeGeometry(wall, { depth: 0.14, bevelEnabled: false, curveSegments: 54 }),
    new THREE.MeshLambertMaterial({ color: plaster }),
  );
  shell.position.z = z - 0.14;
  shell.receiveShadow = shell.castShadow = true;
  scene.add(shell);
  for (let i = 0; i < 112; i++) {
    const a = (i * TAU) / 112;
    b.add(x + r * Math.cos(a), y + r * Math.sin(a), z - 0.032, 0.077, 0.074, 0.237, wood, 0, 0, a);
    b.add(
      x + (r + 0.044) * Math.cos(a),
      y + (r + 0.044) * Math.sin(a),
      z + 0.073,
      0.039,
      0.077,
      0.037,
      grain,
      0,
      0,
      a,
    );
  }
  for (const flip of [-1, 1]) {
    for (const d of [-1, 1]) {
      const px = x + flip * (r - 0.201),
        py = y + d * (r - 0.201);
      b.add(px, y, z - 0.02, 0.032, 1.252, 0.047, wood);
      b.add(x, py, z - 0.02, 1.252, 0.032, 0.047, wood);
      b.add(x + flip * 0.708, y + d * 0.501, z - 0.023, 0.036, 0.694, 0.051, wood);
      b.add(x + flip * 0.507, y + d * 0.707, z - 0.023, 0.722, 0.036, 0.051, wood);
      b.add(x + flip * 0.889, y + d * 0.337, z - 0.023, 0.359, 0.029, 0.043, wood);
      b.add(x + flip * 0.348, y + d * 0.899, z - 0.023, 0.029, 0.378, 0.043, wood);
      b.add(x + flip * 1.221, y + d * 1.006, z + 0.067, 0.05, 0.522, 0.052, wood);
      b.add(x + flip * 1.016, y + d * 1.201, z + 0.067, 0.463, 0.05, 0.052, wood);
      lattice(b, x + flip * 1.134, y + d * 1.121, z + 0.068, 0.183, 0.18, wood, 1, 1, 0.035);
    }
    b.add(x + flip * 1.304, 1.84, z + 0.065, 0.15, 3.717, 0.193, wood);
    b.add(x + flip * 1.304, 1.801, z + 0.169, 0.098, 3.486, 0.018, 0x855b3e);
    for (let i = 0; i < 3; i++)
      b.add(x + flip * 1.304, 3.406 + i * 0.072, z + 0.125, 0.237 + 0.094 * i, 0.07, 0.267, grain);
    b.add(x + flip * 1.304, 0.085, z + 0.063, 0.214, 0.167, 0.225, 0xa19e94);
  }
}

function structure(scene, b, rng) {
  moonWindow(scene, b);
  for (let j = 0; j < 17; j++)
    for (let i = -7; i <= 7; i++) {
      b.add(
        i * 0.521 + (j % 2 ? 0.247 : 0),
        -0.047,
        -1.317 + j * 0.404,
        0.519,
        0.094,
        0.403,
        tint(0xb0a599, 0.93 + 0.11 * rng()),
      );
    }
  b.add(0, -0.144, 1.51, 6.6, 0.158, 6.66, 0x81776a);
  b.add(0, 0.097, -1.436, 6.44, 0.182, 0.115, edge);
  for (let i = 0; i <= 4; i++) {
    b.add(0, 3.716, -1.339 + 1.3 * i, 6.44, 0.173, 0.16, wood);
    b.add(0, 3.629, -1.322 + 1.3 * i, 6.44, 0.052, 0.184, grain);
  }
  for (let j = 0; j < 34; j++)
    b.add(-3.25 + 0.198 * j, 3.964, 1.725, 0.1981, 0.12, 6.595, tint(wood, 0.71 + rng() * 0.33));
  for (const side of [-1, 1]) {
    if (side === -1) b.add(-3.159, 1.872, 2.246, 0.126, 3.85, 7.57, plaster);
    else {
      b.add(3.159, 0.482, 2.246, 0.126, 0.967, 7.57, plaster);
      b.add(3.159, 3.475, 2.246, 0.126, 0.955, 7.57, plaster);
      b.add(3.159, 1.999, -1.357, 0.126, 2.096, 0.392, plaster);
      b.add(3.159, 1.999, 3.251, 0.126, 2.096, 5.652, plaster);
    }
    b.add(3.051 * side, 0.107, 1.681, 0.139, 0.209, 6.188, wood);
    b.add(2.999 * side, 3.426, 1.66, 0.245, 0.277, 6.27, edge);
    for (let i = 0; i < 4; i++) {
      b.add(2.935 * side, 1.823, -1.28 + 1.817 * i, 0.172, 3.638, 0.189, wood);
      b.add(2.851 * side, 3.224, -1.28 + 1.817 * i, 0.416, 0.115, 0.194, grain, 0, 0, side * 0.763);
      b.add(2.828 * side, 3.324, -1.28 + 1.817 * i, 0.343, 0.121, 0.22, wood);
    }
    b.add(2.081 * side, 3.622, 1.745, 0.182, 0.182, 6.462, wood);
    b.add(2.098 * side, 3.497, 1.745, 0.251, 0.089, 6.462, grain);
  }
  const window = new Blocks();
  const lightwell = new THREE.Mesh(
    new THREE.PlaneGeometry(1.771, 2.131),
    new THREE.MeshBasicMaterial({ color: 0xffefc7 }),
  );
  lightwell.rotation.y = -Math.PI / 2;
  lightwell.position.set(3.174, 1.98, -0.369);
  scene.add(lightwell);
  lattice(window, 0, 1.98, 0.069, 1.65, 2.036, wood, 7, 4, 0.055);
  lattice(window, 0, 1.98, 0.068, 1.686, 2.126, edge, 1, 1, 0.087);
  const frame = window.build(scene);
  frame.rotation.y = -Math.PI / 2;
  frame.position.set(3.037, 0, -0.369);
  for (let i = 0; i < 6; i++) shade(scene, i - 2.5, 0, -1.265, 2.4, 1.128, 0.322);
  return lightwell;
}

function vase(b, x, y, z, s, glaze) {
  b.add(x, y + 0.036 * s, z, s * 0.211, 0.072 * s, s * 0.211, glaze);
  b.add(x, y + 0.14 * s, z, s * 0.256, 0.171 * s, s * 0.256, glaze);
  b.add(x, y + 0.24 * s, z, s * 0.196, 0.056 * s, s * 0.196, glaze);
  b.add(x, y + 0.29 * s, z, s * 0.127, 0.085 * s, s * 0.127, glaze);
  b.add(x, y + 0.33 * s, z, s * 0.151, 0.031 * s, s * 0.151, tint(glaze, 1.2));
  b.add(x, y + 0.348 * s, z, s * 0.113, 0.009 * s, s * 0.113, 0x392e24);
}

function bookcase(scene, rng, targets) {
  const shelf = group(scene, -2.319, 0, -0.109);
  shelf.rotation.y = 0.938;
  const b = new Blocks();
  b.add(0, 1.561, -0.222, 1.666, 3.122, 0.072, edge);
  for (const dx of [-0.824, 0, 0.824]) b.add(dx, 1.604, 0, 0.072, 3.207, 0.461, wood);
  for (let i = 0; i <= 6; i++) {
    const y = 0.214 + i * 0.482;
    b.add(0, y, 0, 1.734, 0.067, 0.516, grain);
    b.add(0, y - 0.056, 0.173, 1.731, 0.052, 0.051, edge);
    if (i === 6) break;
    for (let side = 0; side < 2; side++) {
      const x = side === 0 ? -0.411 : 0.411;
      if ((i === 3 && side === 0) || (i === 5 && side === 1)) {
        vase(b, x - 0.1, y + 0.033, 0.035, 1.115, porcelain);
        vase(b, x + 0.186, y + 0.033, 0.058, 0.625, 0xd3c6a7);
      } else if ((i + side) % 3 === 0) {
        for (let j = 0; j < 5; j++) {
          const w = 0.374 + rng() * 0.124;
          b.add(x - 0.052, y + 0.064 + j * 0.057, 0.009, w, 0.049, 0.281, paper);
          b.add(x - 0.052, y + 0.089 + j * 0.057, 0.009, w + 0.017, 0.012, 0.293, pick(rng, colors));
          for (const offset of [-0.126, 0.126])
            b.add(x + offset - 0.044, y + 0.068 + j * 0.057, 0.159, 0.017, 0.055, 0.009, 0x8c754f);
        }
      } else {
        const bookColor = pick(rng, colors);
        for (let j = 0; j < 8; j++) {
          const bx = x - 0.314 + j * 0.089,
            h = 0.305 + rng() * 0.084,
            d = 0.19 + rng() * 0.039;
          b.add(bx, y + 0.036 + h / 2, d - 0.128, 0.081, h, 0.226, tint(bookColor, 0.72 + rng() * 0.43));
          b.add(bx, y + h - 0.06, d - 0.009, 0.042, 0.136, 0.011, 0xf3dcb0);
          b.add(bx, y + 0.088, d - 0.011, 0.077, 0.011, 0.012, 0xc2a568);
        }
      }
    }
  }
  b.build(shelf);
  shade(shelf, 0, 0, 0, 2.38, 0.996, 0.594);
  targets.push(target(shelf, 'diary', '书架 · 日记', 0, 1.61, 0, 1.77, 3.2, 0.62));
  return shelf;
}

function woodTable(b, x, z, w, h, d) {
  b.add(x, h - 0.066, z, w, 0.123, d, wood);
  b.add(x, h - 0.022, z, w + 0.031, 0.047, d + 0.022, grain);
  b.add(x, h - 0.166, z, w - 0.19, 0.105, d - 0.12, edge);
  for (const side of [-1, 1])
    for (const dir of [-1, 1]) {
      const lx = x + (w / 2 - 0.135) * side,
        lz = z + (d / 2 - 0.114) * dir;
      b.add(lx, h / 2, lz, 0.107, h, 0.104, wood);
      b.add(lx, 0.075, lz, 0.132, 0.124, 0.128, edge);
      b.add(lx - side * 0.078, h - 0.232, lz, 0.282, 0.079, 0.067, wood, 0, 0, side * 0.659);
    }
}

function writingDesk(scene, b, targets) {
  const x = -0.307,
    z = -0.415;
  woodTable(b, x, z, 2.762, 0.953, 0.814);
  for (const side of [-1, 1]) {
    b.add(x + side * 0.586, 0.683, z + 0.292, 1.105, 0.161, 0.098, wood);
    b.add(x + side * 0.586, 0.683, z + 0.344, 0.136, 0.047, 0.024, 0xc29752);
  }
  shade(scene, x, 0, z, 4.35, 2.29, 0.571);
  const p = 0xead2a0;
  b.add(-0.739, 0.969, -0.315, 0.696, 0.019, 0.687, pale);
  b.add(-0.739, 0.866, 0.026, 0.696, 0.216, 0.023, 0xe1d5b2);
  b.add(-0.739, 0.754, 0.029, 0.754, 0.027, 0.028, 0x6d4b30);
  b.add(-1.104, 1.002, -0.311, 0.075, 0.076, 0.752, p);
  b.add(-0.362, 1.002, -0.311, 0.075, 0.076, 0.752, p);
  for (let j = 0; j < 42; j++) {
    const h = 0.025 + 0.093 * Math.sin(j * 0.057 + 0.53) ** 2 * (0.513 + 0.443 * Math.sin(j * 0.409 + 0.137));
    b.add(-1.041 + 0.0146 * j, 0.801 + h / 2, 0.042, 0.015, h, 0.006, 0x788678);
  }
  b.add(-0.031, 0.981, -0.456, 0.271, 0.057, 0.14, 0x383632);
  b.add(-0.041, 1.009, -0.454, 0.175, 0.012, 0.108, 0x201f20);
  b.add(-0.264, 1.011, -0.147, 0.06, 0.111, 0.055, 0xa83d2f);
  const rackX = -0.858;
  for (const side of [-1, 1]) {
    b.add(rackX + 0.232 * side, 1.156, -0.68, 0.029, 0.395, 0.038, edge);
    b.add(rackX + 0.232 * side, 0.968, -0.68, 0.082, 0.033, 0.092, grain);
  }
  b.add(rackX, 1.371, -0.68, 0.538, 0.029, 0.042, edge);
  for (let i = 0; i < 4; i++) {
    const x0 = rackX - 0.157 + i * 0.104;
    b.add(x0, 1.245, -0.66, 0.015, 0.257, 0.018, 0x956334);
    b.add(x0, 1.124, -0.66, 0.026, 0.055, 0.026, 0x322822);
    b.add(x0, 1.062, -0.66, 0.025, 0.07, 0.024, 0xe4d4ae);
    b.add(x0, 1.022, -0.66, 0.015, 0.018, 0.015, 0x25211e);
  }
  for (let i = 0; i < 3; i++) {
    b.add(0.743, 0.984 + i * 0.054, -0.367, 0.389, 0.047, 0.256, 0xeadbb1);
    b.add(0.743, 1.009 + i * 0.054, -0.367, 0.397, 0.012, 0.269, 0x364957);
  }
  targets.push(target(scene, 'works', '书案 · 作品', -0.33, 0.93, -0.387, 2.726, 0.928, 0.852));
  const seat = group(scene, 0.696, 0, 0.372);
  seat.rotation.y = -1.416;
  const chair = new Blocks();
  chair.add(0, 0.456, 0, 0.59, 0.091, 0.539, grain);
  for (const side of [-1, 1]) {
    chair.add(0.214 * side, 0.215, 0.201, 0.068, 0.429, 0.066, wood);
    chair.add(0.214 * side, 0.578, -0.217, 0.071, 1.167, 0.071, wood);
    chair.add(0.221 * side, 0.232, 0, 0.038, 0.048, 0.438, edge);
  }
  chair.add(0, 1.119, -0.229, 0.585, 0.089, 0.077, grain);
  lattice(chair, 0, 0.862, -0.227, 0.376, 0.421, wood, 3, 2, 0.038);
  chair.build(seat);
  shade(scene, 0.696, 0, 0.372, 1.24, 1.104, 0.49);
}

function teaCorner(scene, b, targets) {
  const root = group(scene, 2.05, 0, 0.032);
  const set = new Blocks();
  woodTable(set, 0.371, 0.042, 0.918, 0.46, 1.95);
  set.add(0.377, 0.517, 0.049, 0.903, 0.122, 1.903, 0xd4bb8c);
  set.add(0.374, 0.72, -0.828, 0.89, 0.606, 0.114, wood);
  for (let j = 0; j < 3; j++) {
    set.add(0.694, 0.75, -0.439 + j * 0.52, 0.186, 0.405, 0.515, j === 1 ? 0x789488 : 0xe4d9bc, 0, 0, -0.25);
  }
  woodTable(set, -0.498, -0.134, 0.734, 0.667, 0.746);
  set.add(-0.498, 0.694, -0.134, 0.587, 0.038, 0.563, 0x4b3529);
  set.add(-0.495, 0.793, -0.172, 0.203, 0.158, 0.165, 0x914d34);
  set.add(-0.495, 0.89, -0.172, 0.154, 0.039, 0.144, 0x7a3526);
  set.add(-0.495, 0.923, -0.172, 0.055, 0.038, 0.049, 0x6d3425);
  set.add(-0.629, 0.833, -0.172, 0.136, 0.043, 0.051, 0x924e34, 0, 0, -0.45);
  set.add(-0.363, 0.829, -0.172, 0.106, 0.092, 0.054, 0x633b2b);
  for (const x of [-0.655, -0.365]) {
    set.add(x, 0.758, 0.024, 0.087, 0.082, 0.09, porcelain);
    set.add(x, 0.802, 0.024, 0.068, 0.008, 0.068, 0x904d23);
  }
  set.build(root);
  shade(root, 0.137, 0, 0, 2.465, 2.747, 0.426);
  targets.push(target(root, 'rest', '茶席 · 静赏', -0.029, 0.563, 0.068, 1.764, 1.19, 1.29));
  vase(b, 2.192, 0.617, -1.04, 1.244, porcelain);
  b.add(2.192, 0.305, -1.04, 0.344, 0.61, 0.334, wood);
  const rng = random(549);
  const branches = new Flora();
  for (let i = 0; i < 4; i++)
    bamboo(
      b,
      branches,
      2.19 + 0.037 * Math.cos(i * 2.4),
      1.027,
      -1.044 + 0.037 * Math.sin(i * 2.4),
      1.141 + rng() * 0.523,
      0.427,
      rng,
    );
  branches.build(scene, true);
  const vapour = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({
      color: 0xfffbea,
      transparent: true,
      opacity: 0.285,
      depthWrite: false,
    }),
    6,
  );
  vapour.frustumCulled = false;
  const dummy = new THREE.Object3D();
  root.add(vapour);
  return (t) => {
    for (let i = 0; i < 6; i++) {
      const f = (t * 0.37 + i / 6) % 1;
      dummy.scale.setScalar(0.015 + 0.035 * Math.sin(f * Math.PI));
      dummy.position.set(-0.595 + 0.037 * Math.sin(f * 10), 0.89 + 0.34 * f, -0.157);
      dummy.rotation.set(1.2 * f, 0.8 * f, f * 5);
      dummy.updateMatrix();
      vapour.setMatrixAt(i, dummy.matrix);
    }
    vapour.instanceMatrix.needsUpdate = true;
  };
}

function scroll(scene, b, targets) {
  const x = 1.658,
    y = 2.156,
    z = wallZ + 0.059;
  b.add(x, y, z, 0.683, 1.624, 0.033, 0xb69162);
  b.add(x, y, z + 0.026, 0.607, 1.273, 0.032, 0xf0e1bb);
  for (const s of [-1, 1]) {
    b.add(x, y + 0.816 * s, z, 0.805, 0.041, 0.071, edge);
    b.beam(vec(x + s * 0.299, y + 0.82, z), vec(x, y + 1.044, z), 0.012, 0.011, edge);
  }
  const artwork = new THREE.MeshBasicMaterial({ color: 0xfff5dc });
  const scrollFace = new THREE.Mesh(new THREE.PlaneGeometry(0.594, 1.248), artwork);
  scrollFace.position.set(x, y, z + 0.046);
  scene.add(scrollFace);
  b.add(x - 0.213, y - 0.482, z + 0.064, 0.049, 0.064, 0.01, 0x9c3a26);
  targets.push(target(scene, 'art', '画轴 · 四时山水', x, y, z, 0.79, 1.753, 0.168));
  return artwork;
}

function scenery(scene, rng) {
  const tree = new Blocks(),
    foliage = new Flora(),
    forest = new Blocks(),
    fruit = new Blocks(),
    towers = new Blocks();
  const path = [
    [-2.34, 1.12],
    [-1.951, 2.515],
    [-1.316, 2.788],
    [-1.087, 3.057],
    [-0.57, 3.265],
    [-0.03, 3.211],
    [0.29, 3.419],
  ];
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i],
      [x0, y0] = path[i - 1];
    const radius = 0.122 - i * 0.016;
    tree.beam(vec(x0, y0, -2.224), vec(x, y, -2.224), radius, radius, edge);
    if (i > 1) {
      tree.beam(vec(x, y, -2.224), vec(x + 0.221, y - 0.126, -2.225), 0.027, 0.032, wood);
      fruit.add(x + 0.186, y - 0.191, -2.212, 0.088, 0.139, 0.097, 0xac3420);
      fruit.add(x + 0.266, y - 0.175, -2.23, 0.068, 0.123, 0.09, 0xc83c24);
    }
    for (let k = 0; k < 6; k++) {
      const a = k * 2.39;
      const base = vec(x, y, -2.224);
      const tip = vec(x + Math.cos(a) * 0.274, y + rng() * 0.312 - 0.057, -2.224 + Math.sin(a) * 0.174);
      tree.beam(base, tip, 0.015, 0.012, wood);
      for (let j = 0; j < 7; j++) {
        const p = base.clone().lerp(tip, 0.251 + 0.124 * j);
        foliage.leaf(
          p.x,
          p.y,
          p.z,
          a + (j % 2 ? 1.181 : -1.181),
          0.087 + rng() * 0.115,
          rng() * 0.14 - 0.081,
          0.084,
          0.029,
          tint(0xffffff, 0.682 + 0.3 * rng()),
        );
      }
    }
  }
  tree.build(scene);
  const greens = foliage.build(scene, true, leafSurface());
  const berries = fruit.build(scene, new THREE.MeshLambertMaterial({ vertexColors: true }));
  for (let i = 0; i < 28; i++) {
    const x = rng() * 26 - 13,
      z = -11 - rng() * 4;
    const w = 0.63 + rng() * 0.828,
      h = 0.361 + rng() * 0.61;
    towers.add(x, 0.909 + h / 2, z, w, h, 1.2, 0xe8e4d7);
    for (let k = 0; k < 5; k++) towers.add(x, 0.92 + h + 0.099 * k, z, w + 0.25, 0.11, 1.56 - k * 0.316, 0x3e4d55);
    for (const s of [-1, 1]) towers.add(x + w * 0.251 * s, 0.91 + h * 0.605, z + 0.611, 0.144, 0.247, 0.044, edge);
  }
  for (let i = 0; i < 487; i++) {
    const x = rng() * 33 - 16.5,
      z = -11.53 - rng() * 11.86;
    const h = (rng() * 1.21 + 0.224 + (Math.sin(x * 1.216) + 1) * 0.208) * Math.min(1, (-z - 10.8) / 4);
    towers.add(x, h / 2 + 0.813, z, 0.122, h, 0.132, pick(rng, [0x476450, 0x8d9254, 0x698662]));
    for (let j = 0; j < 5; j++)
      forest.add(
        x + rng() * 0.441 - 0.217,
        h + 0.799 + rng() * 0.227,
        z + rng() * 0.56,
        0.423,
        0.398,
        0.491,
        pick(rng, [0x5e7959, 0x7f9954, 0x7e934d]),
      );
  }
  towers.build(scene, undefined, false);
  forest.build(scene, new THREE.MeshLambertMaterial(), false, new THREE.IcosahedronGeometry(0.621));
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(62, 35), new THREE.MeshBasicMaterial({ color: 0x8ab5b8 }));
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(0, 0.938, -19.2);
  scene.add(pond);
  const shimmer = new Blocks();
  for (let i = 0; i < 726; i++)
    shimmer.add(rng() * 10 - 5, 0.959, -2 - rng() * 12, 0.041 + rng() * 0.323, 0.005, 0.052, 0xffffff);
  const glint = shimmer.build(scene, new THREE.MeshBasicMaterial({ color: 0xcfddcc }), false);
  return (state, night, t) => {
    greens.visible = state.season !== 'winter';
    greens.material.color.set({ spring: 0xa0c46b, summer: 0x58914c, autumn: 0xa5b34b }[state.season] || 0xffffff);
    berries.visible = state.season === 'autumn' || state.season === 'summer';
    berries.material.color.set(state.season === 'summer' ? 0x3ce341 : 0xffffff);
    const f = 1 - 0.868 * night;
    pond.material.color.set(state.season === 'winter' ? 0xc5d9e3 : 0x7cafb3).multiplyScalar(f);
    glint.material.color.set(0xe4f2ea).multiplyScalar(f * 0.895);
    glint.position.x = Math.sin(0.423 * t) * 0.221;
  };
}

export function study() {
  const scene = new THREE.Scene();
  const crossing = group(scene, 0, -2.446, -6.1);
  crossing.scale.setScalar(0.676);
  const conduit = aqueduct(scene, crossing);
  const sky = createSky(scene),
    weather = precipitation(scene, true);
  const rng = random(11),
    b = new Blocks(),
    targets = [];
  const lightwell = structure(scene, b, rng);
  const shelf = bookcase(scene, rng, targets);
  writingDesk(scene, b, targets);
  const artwork = scroll(scene, b, targets);
  const steam = teaCorner(scene, b, targets);
  const windowView = scenery(scene, rng);
  const artist = scholar(scene);
  artist.place('read', 0.692, 0.518, 0.332, -1.39);
  artist.root.scale.setScalar(0.936);
  targets.push(artist.hit);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffdb9b });
  const lamps = [];
  for (const [x, y, z, s] of [
    [-1.429, 1.265, -0.453, 0.686],
    [1.209, 1.146, -0.813, 0.655],
  ]) {
    const foot = x < 0 ? 0.953 : 0,
      top = y - 0.352 * s;
    b.add(x, foot + 0.042, z, 0.329, 0.082, 0.283, edge);
    b.add(x, (top + foot) / 2, z, 0.061, top - foot, 0.058, wood);
    const glow = lantern(scene, b, x, y, z, s, lampMat);
    const light = new THREE.PointLight(0xffac53, 1.2, 3.68, 1.55);
    light.position.set(x, y, z + 0.241);
    scene.add(light);
    lamps.push({ light, glow });
  }
  const stand = group(scene, -2.231, 0, 1.258);
  const bonsai = new Blocks(),
    needles = new Flora();
  woodTable(bonsai, 0, 0, 0.699, 0.587, 0.519);
  bonsai.add(0, 0.675, 0, 0.491, 0.143, 0.326, 0x71877e);
  bonsai.add(0, 0.76, 0, 0.534, 0.048, 0.371, 0x99ac9a);
  bonsai.add(0, 0.793, 0, 0.443, 0.029, 0.295, 0x544032);
  bonsai.beam(vec(0, 0.795, 0), vec(-0.079, 0.969, 0), 0.074, 0.07, edge);
  bonsai.beam(vec(-0.079, 0.969, 0), vec(0.057, 1.159, 0), 0.062, 0.056, edge);
  for (const [x, y] of [
    [-0.164, 1.108],
    [0.185, 1.171],
    [0, 1.302],
  ]) {
    bonsai.beam(vec(-0.026, 1.025, 0), vec(x, y, 0), 0.043, 0.038, edge);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        spread = 0.126 * Math.sqrt(i / 10);
      const end = vec(x + Math.cos(a) * spread, y + (0.117 - spread * 0.669), Math.sin(a) * spread);
      bonsai.beam(vec(x, y, 0), end, 0.012, 0.014, edge);
      for (let j = 0; j < 10; j++) {
        needles.leaf(
          end.x,
          end.y,
          end.z,
          a + j * 2.4,
          0.047 + rng() * 0.066,
          0.014 + 0.056 * rng(),
          0.041,
          0.012,
          pick(rng, [0x6c985b, 0x497c52, 0x7ca458, 0x39634b]),
        );
      }
    }
  }
  needles.build(stand, true);
  bonsai.build(stand);
  shade(stand, 0, 0, 0, 1.07, 0.937, 0.37);
  b.build(scene);
  const windowLight = new THREE.DirectionalLight(0xffe7bf, 2.49);
  windowLight.position.set(5.19, 3.55, -1.34);
  windowLight.target.position.set(-0.268, 0, 1.3);
  windowLight.castShadow = true;
  Object.assign(windowLight.shadow.camera, {
    left: -4.43,
    right: 4.43,
    bottom: -3.72,
    top: 3.72,
    near: 0.03,
    far: 9.11,
  });
  windowLight.shadow.mapSize.set(1536, 1536);
  windowLight.shadow.normalBias = 0.004;
  windowLight.shadow.bias = -0.00009;
  windowLight.shadow.radius = 3.3;
  scene.add(windowLight, windowLight.target);
  sky.sun.castShadow = false;
  const bounce = new THREE.PointLight(0xffdfb2, 4.2, 9.9, 1.4);
  bounce.position.set(1.928, 2.006, 1.016);
  scene.add(bounce);
  const warm = new THREE.Color(0xffdfb4);
  function update(state, camera, t, dt) {
    const night = sky.update(state, t);
    conduit.update(state, sky, night, t);
    sky.sun.intensity *= 0.468;
    artwork.color.setScalar(1 - 0.591 * night);
    sky.hemi.intensity *= 0.861;
    scene.fog.near = state.rain ? 10 : 15.29;
    scene.fog.far = state.rain ? 25 : 32;
    sky.hemi.color.lerp(warm, 0.232);
    sky.dome.position.copy(camera.position);
    sky.sun.position.set(3.562, 4.93, 4.219);
    windowLight.intensity = (state.rain ? 0.593 : 4.126) * (1 - night * 0.953);
    lightwell.material.color.set(state.rain ? 0xe0e8eb : 0xfff6dd).multiplyScalar(1 - night * 0.946);
    bounce.intensity = 1.238 + night * 0.978;
    for (const { light, glow } of lamps) {
      light.intensity = 0.56 + night * 2.593;
      glow.material.opacity = 0.282 + 0.295 * night;
    }
    windowView(state, night, t);
    artist.update(t, dt, state.reduce);
    steam(t);
    weather(state, t, night);
  }
  function addBooks(entries) {
    const editions = new Blocks();
    entries.slice(0, 9).forEach((post, i) => {
      const x = 0.656 - i * 0.14;
      editions.add(x, 3.305, 0, 0.129, 0.297, 0.24, colors[(i + 2) % colors.length]);
      editions.add(x, 3.359, 0.125, 0.059, 0.125, 0.013, 0xf8eaca);
      targets.push(target(shelf, 'journal:' + post.slug, post.title, x, 3.305, 0.127, 0.14, 0.3, 0.021));
    });
    if (entries.length) editions.build(shelf);
  }
  return { scene, update, artist, targets, artwork, addBooks };
}
