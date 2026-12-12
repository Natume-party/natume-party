import * as THREE from '../vendor/three.module.js';
import { Blocks, blockSurface, group, random, shade, tint, pick, vec, TAU, halo } from './blocks.js';
import { GROUND } from './layout.js';
import { onPath } from './walks.js';
import { Flora, leafSurface, meadowSurface } from './flora.js';
import { ginkgoLeaves, mapleLeaves, pineNeedles } from './canopy.js';
import { rosette, tuft, spike, dryGrass, daisy, apricot, ivory, blush } from './wildflowers.js';

const crownColors = {
  spring: [0xa8c561, 0xf7c6b2, 0x93bc58, 0x46745b],
  summer: [0x76a453, 0x49794d, 0x649743, 0x306353],
  autumn: [0xf2be48, 0xd66a37, 0x93a649, 0x3c6551],
  winter: [0xd2e1ea, 0xe4eef6, 0xc5d0cb, 0x416252],
};
const slate = [0x667072, 0x8a908a, 0x707a73, 0x969989];
const bark = [0x594331, 0x65503e, 0x4f4032];

function branch(b, start, end, width, depth, color) {
  const overlap = vec(0, 0, 0)
    .subVectors(end, start)
    .setLength(Math.min(width, depth) * 0.417);
  b.beam(start.clone().sub(overlap), end.clone().add(overlap), width, depth, color);
}

function shadeTree(b, leaves, snow, rng, x, z, height) {
  const scale = height / 4.25;
  const point = (u, y, v) => vec(x + scale * u, scale * y, z + scale * v);
  const trunk = [
    point(0, -0.08, 0),
    point(-0.089, 0.76, 0.059),
    point(0.069, 1.56, 0.037),
    point(0.013, 2.48, -0.084),
    point(0.302, 3.39, -0.13),
  ];
  for (let j = 1; j < trunk.length; j++) {
    const width = (0.359 - j * 0.062) * scale;
    branch(b, trunk[j - 1], trunk[j], width, width, pick(rng, bark));
  }
  for (let j = 0; j < 12; j++) {
    const angle = 2.4 * j + rng() * 0.384;
    const h = 2.081 + j * 0.151 + rng() * 0.28;
    const reach = (0.951 + 0.908 * rng()) * (1 - (j / 12) ** 3);
    const attach = trunk[j < 4 ? 2 : 3];
    const joint = point(Math.cos(angle) * reach * 0.623, h - 0.468, Math.sin(angle) * reach * 0.565);
    const end = point(Math.cos(angle) * reach, h, Math.sin(angle) * reach);
    branch(b, attach, joint, 0.101 * scale, 0.11 * scale, pick(rng, bark));
    branch(b, joint, end, 0.052 * scale, 0.057 * scale, pick(rng, bark));
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + angle;
      const tip = end.clone().addScaledVector(vec(0.48 * Math.cos(a), rng() * 0.44, 0.5 * Math.sin(a)), scale);
      branch(b, end, tip, 0.033 * scale, 0.034 * scale, pick(rng, bark));
      for (let k = 0; k < 6; k++) {
        const theta = a + 2.4 * k;
        const r = Math.sqrt(k / 5) * (0.405 + rng() * 0.16) * scale;
        const y = (0.312 + 0.165 * rng()) * scale - 0.63 * r;
        const fork = tip.clone().add(vec(r * Math.cos(theta), y, r * Math.sin(theta)));
        branch(b, tip, fork, 0.019 * scale, 0.017 * scale, 0x735e3c);
        const w = (0.568 + rng() * 0.319) * scale;
        const light = 0.583 + 0.427 * y + 0.316 * rng() + 0.045 * (h - 2);
        leaves.add(
          fork.x,
          fork.y,
          fork.z,
          w,
          w * 0.962,
          w * 0.94,
          tint(0xffffff, light),
          rng() * 0.8 - 0.4,
          theta,
          rng() * 0.85 - 0.431,
        );
      }
      snow.add(tip.x, tip.y + 0.022, tip.z, scale * 0.17, 0.054, scale * 0.157, 0xe4edf3);
    }
  }
}

function willow(trunk, leaves, snow, rng, x, z, h) {
  const point = (dx, f, dz) => vec(x + dx, h * f, z + dz);
  const stem = [
    point(0, -0.03, 0),
    point(-0.13, 0.183, 0.044),
    point(-0.38, 0.41, -0.047),
    point(-0.296, 0.638, 0.028),
    point(-0.616, 0.821, -0.038),
  ];
  for (let i = 1; i < stem.length; i++) {
    const w = 0.393 - i * 0.057;
    branch(trunk, stem[i - 1], stem[i], w, w * 0.96, pick(rng, bark));
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      r = 0.63 + rng() * 1.34;
    const y = 0.616 + rng() * 0.297;
    const base = stem[(i % 2) + 2],
      joint = point(-0.37 + Math.cos(a) * r * 0.52, y, Math.sin(a) * r * 0.48);
    const tip = point(-0.665 + Math.cos(a) * r, y + 0.134, Math.sin(a) * r);
    branch(trunk, base, joint, 0.108, 0.12, 0x584839);
    branch(trunk, joint, tip, 0.069, 0.074, 0x67533e);
    snow.beam(joint.clone().add(vec(0, 0.04, 0)), tip.clone().add(vec(0, 0.04, 0)), 0.075, 0.07, 0xe1ebed);
    for (let k = 0; k < 9; k++) {
      const th = a + (rng() - 0.5) * 2.61;
      const spread = 0.22 + rng() * 0.655;
      const start = joint.clone().lerp(tip, 0.47 + 0.53 * rng());
      const end = start.clone().add(vec(spread * Math.cos(th), 0.115 + rng() * 0.322, spread * Math.sin(th)));
      branch(trunk, start, end, 0.032, 0.032, 0x75683c);
      const length = 0.792 + rng() * 1.91;
      const n = Math.ceil(length / 0.147);
      let last = end;
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        const bend = 0.517 * Math.sin(t * 2.08) + 0.224 * t;
        const node = end.clone().add(vec(Math.cos(th) * bend, -length * t, Math.sin(th) * bend));
        if (j) leaves.stem(last, node, 0.021 - t * 0.011, 0.019 - t * 0.011, 0xc6be95);
        const count = j < 3 ? 4 : 2;
        for (let m = 0; m < count; m++) {
          const dir = th + m * 2.4 - 0.64 + 0.405 * Math.sin(j * 1.142);
          const len = 0.223 + 0.146 * rng();
          const reach = len * (j < 3 ? 0.955 : 0.386 + rng() * 0.338);
          const rise = len * (0.192 - 1.076 * Math.min(j / 3.2, 1) - rng() * 0.31);
          const width = len * (0.43 - 0.221 * t);
          leaves.leaf(
            node.x,
            node.y,
            node.z,
            dir,
            reach,
            rise,
            width,
            0.053,
            tint(0xffffff, 0.625 + 0.198 * t + 0.369 * rng()),
          );
        }
        last = node;
      }
    }
  }
}

function pine(trunk, leaves, snow, rng, x, z, h) {
  let base = vec(x, -0.066, z);
  for (let i = 0; i < 7; i++) {
    const tip = vec(x + 0.427 * Math.sin(i * 1.27) + i * 0.13, (h * (i + 1)) / 7, z + 0.278 * Math.cos(i));
    const w = 0.311 - i * 0.032;
    branch(trunk, base, tip, w, w, pick(rng, bark));
    base = tip;
    if (i < 2) continue;
    const a = i * 2.4,
      reach = (7 - i) * 0.337;
    const elbow = tip.clone().add(vec(reach * Math.cos(a), 0.194, reach * Math.sin(a)));
    branch(trunk, tip, elbow, w * 0.63, w * 0.67, 0x524738);
    for (let j = 0; j < 4; j++) {
      const u = elbow.x + 0.635 * Math.cos(j * 1.573),
        v = elbow.z + 0.635 * Math.sin(j * 1.573);
      const fork = vec(u, elbow.y + 0.284, v);
      branch(trunk, elbow, fork, 0.067, 0.067, 0x524738);
      for (let k = 0; k < 9; k++) {
        const r = Math.sqrt(k / 8) * 0.634,
          theta = 2.4 * k + j;
        const px = u + Math.cos(theta) * r,
          pz = v + Math.sin(theta) * r;
        const y = elbow.y + 0.457 - 0.368 * r + rng() * 0.123;
        const w = 0.627 + 0.351 * rng();
        branch(trunk, fork, vec(px, y, pz), 0.032, 0.028, 0x614b35);
        leaves.add(px, y, pz, w, 0.622, w * 0.865, tint(0xffffff, 0.676 + 0.394 * rng()), 0.174, theta, -0.093);
        if (k % 2 === 0) snow.add(px, y + 0.196, pz, 0.354, 0.081, 0.339, 0xe5edf3, 0.119, theta, -0.041);
      }
    }
  }
}

function shrubBed(rocks, foliage, stubble, rng, x, z, radius) {
  const winter = random(Math.round((x + z * 17) * 573));
  const outcrops = [];
  const palette = pick(rng, [ivory, apricot, blush]);
  const shade = palette !== apricot;
  for (let i = 0; i < 6; i++) {
    const u = x + (rng() - 0.5) * radius * 0.847,
      v = z + (rng() - 0.5) * radius * 0.574;
    if (onPath(u, v, 0.44)) continue;
    const w = 0.217 + rng() * 0.484;
    rocks.add(
      u,
      w * 0.279,
      v,
      w,
      w * (0.51 + rng() * 0.402),
      w * 0.819,
      pick(rng, slate),
      rng() * 0.345,
      rng() * TAU,
      0.13,
    );
    outcrops.push([u, v, w * 0.642]);
  }
  for (let i = 0; i < 43; i++) {
    const angle = 2.4 * i + 0.473 * rng();
    const r = radius * Math.sqrt((i + rng()) / 43);
    const u = x + Math.cos(angle) * r,
      v = z + Math.sin(angle) * r * 0.754;
    if (onPath(u, v, 0.234)) continue;
    if (outcrops.some(([px, pz, w]) => Math.hypot(u - px, v - pz) < w)) continue;
    const height = 0.218 + 0.243 * (1 - r / radius) + 0.167 * rng();
    if (i % 8 === 0) dryGrass(stubble, u, 0, v, height * 0.862, winter);
    if (i % 4 === 0) tuft(foliage, u, -0.006, v, height, rng);
    else rosette(foliage, u, -0.009, v, height, rng);
    if (i % 6 === 1) spike(foliage, u, -0.004, v, height * 1.768, shade, rng);
    else if (i % 3 === 2 || (i % 4 === 0 && i < 30))
      daisy(foliage, u, -0.004, v, height + 0.102, 0.072 + 0.052 * rng(), pick(rng, palette), rng);
  }
}

function gardenLight(b, lights, x, z) {
  b.add(x, 0.085, z, 0.364, 0.17, 0.364, 0x989889);
  b.add(x, 0.302, z, 0.205, 0.394, 0.205, 0x898b7e);
  b.add(x, 0.509, z, 0.389, 0.086, 0.389, 0x656e69);
  lights.add(x, 0.693, z, 0.243, 0.296, 0.24, 0xffdf9b);
  for (const u of [-1, 1])
    for (const v of [-1, 1]) b.add(x + u * 0.13, 0.695, z + v * 0.131, 0.042, 0.324, 0.042, 0x544838);
  for (let i = 0; i < 4; i++) {
    const w = 0.49 - 0.107 * i;
    b.add(x, 0.86 + i * 0.061, z, w, 0.071, w, i === 0 ? 0x46545a : 0x6d787b);
  }
  b.add(x, 1.098, z, 0.089, 0.108, 0.089, 0x5d6360);
}

export function plantings(root) {
  const rng = random(7213),
    b = new Blocks(),
    foliage = new Flora(),
    stubble = new Flora(),
    understory = random(947),
    lights = new Blocks();
  const trees = [];
  for (const [x, z, h, palette] of [
    [-12.76, -5.636, 4.535, 0],
    [-14.264, -13.454, 4.376, 3],
    [-8.115, -27.352, 4.942, 1],
    [-0.368, -29.351, 4.226, 0],
    [4.357, -18.81, 3.51, 0],
    [10.354, -0.896, 4.127, 2],
  ]) {
    const trunk = new Blocks(),
      leaves = palette === 2 ? new Flora() : new Blocks(),
      snow = new Blocks();
    const drawTree = palette === 2 ? willow : palette === 3 ? pine : shadeTree;
    drawTree(trunk, leaves, snow, rng, x, z, h);
    const model = group(root, 0, 0, 0);
    const wood = blockSurface();
    trunk.build(model, wood);
    const geometry = palette === 0 ? ginkgoLeaves : palette === 1 ? mapleLeaves : pineNeedles;
    const crown =
      palette === 2 ? leaves.build(model, true, leafSurface()) : leaves.build(model, leafSurface(), true, geometry);
    const frost = snow.build(model, wood, false);
    const shadow = shade(model, x, 0.008, z, 3.72, 3.66, 0.476);
    trees.push({ model, crown, frost, palette, wood, shadow, center: vec(x, GROUND + h * 0.707, z) });
    shrubBed(b, foliage, stubble, understory, x, z, 1.293);
  }
  for (const [x, z, r] of [
    [-9.575, -3.175, 1.385],
    [-10.351, -6.375, 1.04],
    [-1.462, -5.527, 0.854],
    [-12.891, -8.917, 1.39],
    [-13.617, -16.234, 1.029],
    [-13.814, -22.137, 1.331],
    [-7.826, -20.393, 0.945],
    [-7.561, -25.317, 0.854],
    [-2.458, -28.946, 1.284],
    [-3.544, -31.733, 0.961],
    [1.057, -19.645, 1.003],
    [5.924, -16.323, 0.879],
    [0.71, -13.892, 1.095],
    [6.141, -10.466, 0.718],
  ])
    shrubBed(b, foliage, stubble, understory, x, z, r);

  const glows = [],
    pools = [];
  for (const [x, z] of [
    [-9.156, -8.417],
    [4.545, -7.498],
    [-7.291, -21.786],
    [-4.574, -26.99],
    [-4.57, -31.945],
    [-0.475, -18.692],
  ]) {
    gardenLight(b, lights, x, z);
    glows.push(halo(root, x, 0.713, z, 0xffbd6a, 1.371));
    const spot = shade(root, x, 0.046, z, 3.34, 3.34, 0);
    spot.material.color.set(0xffad54);
    spot.material.blending = THREE.AdditiveBlending;
    pools.push(spot);
  }
  b.build(root);
  const groundCover = meadowSurface(0);
  const bushes = foliage.build(root, true, groundCover),
    stalks = stubble.build(root, false, groundCover);
  const lamps = lights.build(root, new THREE.MeshBasicMaterial(), false);
  const ivory = new THREE.Color(0xfff2e2),
    amber = new THREE.Color(0xffad58);
  return {
    season(s) {
      const winter = s === 'winter';
      for (const { crown, frost, palette } of trees) {
        crown.visible = !winter || palette === 3;
        frost.visible = winter;
        crown.material.color.set(crownColors[s][palette]);
      }
      bushes.visible = !winter;
      stalks.visible = winter;
    },
    update(night, eye) {
      for (const { model, center, wood, crown, shadow } of trees) {
        const opacity = THREE.MathUtils.smoothstep(eye.distanceTo(center), 5.48, 6.68);
        model.visible = opacity > 0;
        if (!model.visible || wood.opacity === opacity) continue;
        shadow.material.opacity = 0.476 * opacity;
        for (const surface of [wood, crown.material]) {
          surface.opacity = opacity;
          const fading = opacity < 1;
          if (surface.transparent === fading) continue;
          surface.transparent = fading;
          surface.needsUpdate = true;
        }
      }
      lamps.material.color.copy(ivory).lerp(amber, night);
      for (const glow of glows) glow.material.opacity = 0.064 + night * 0.319;
      for (const spot of pools) {
        spot.visible = night > 0.01;
        spot.material.opacity = night * 0.36;
      }
    },
  };
}
