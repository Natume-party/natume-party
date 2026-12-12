import * as THREE from '../vendor/three.module.js';
import { Blocks, blockSurface, group, random, shade, tint, pick, vec, TAU, halo } from './blocks.js';
import { GROUND } from './layout.js';
import { onPath } from './walks.js';

const crownColors = {
  spring: [0xa8c561, 0xf7c6b2, 0x93bc58, 0x46745b],
  summer: [0x76a453, 0x49794d, 0x649743, 0x306353],
  autumn: [0xe5b544, 0xbf6336, 0x93a649, 0x3c6551],
  winter: [0xd2e1ea, 0xe4eef6, 0xc5d0cb, 0x416252],
};
const slate = [0x667072, 0x8a908a, 0x707a73, 0x969989];
const bark = [0x594331, 0x65503e, 0x4f4032];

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
    b.beam(trunk[j - 1], trunk[j], width, width, pick(rng, bark));
  }
  for (let j = 0; j < 12; j++) {
    const angle = 2.4 * j + rng() * 0.384;
    const h = 2.081 + j * 0.151 + rng() * 0.28;
    const reach = (0.951 + 0.908 * rng()) * (1 - (j / 12) ** 3);
    const attach = trunk[j < 4 ? 2 : 3];
    const joint = point(Math.cos(angle) * reach * 0.623, h - 0.468, Math.sin(angle) * reach * 0.565);
    const end = point(Math.cos(angle) * reach, h, Math.sin(angle) * reach);
    b.beam(attach, joint, 0.101 * scale, 0.11 * scale, pick(rng, bark));
    b.beam(joint, end, 0.052 * scale, 0.057 * scale, pick(rng, bark));
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + angle;
      const tip = end.clone().addScaledVector(vec(0.48 * Math.cos(a), rng() * 0.44, 0.5 * Math.sin(a)), scale);
      b.beam(end, tip, 0.033 * scale, 0.034 * scale, pick(rng, bark));
      for (let k = 0; k < 19; k++) {
        const r = Math.sqrt(rng()) * 0.65 * scale;
        const theta = rng() * TAU;
        const u = tip.x + r * Math.cos(theta),
          v = tip.z + r * Math.sin(theta);
        const y = tip.y + (0.18 + rng() * 0.377) * scale - r * 0.532;
        const w = (0.113 + rng() * 0.249) * scale;
        const light = 0.381 + (y - tip.y) * 0.849 + 0.495 * rng() + 0.104 * (h - 2);
        leaves.add(
          u,
          y,
          v,
          w,
          w * 0.584,
          w * 0.841,
          tint(0xffffff, light),
          0.112,
          rng() * TAU,
          rng() * 0.411 - 0.186,
        );
      }
      snow.add(tip.x, tip.y + 0.038, tip.z, scale * 0.17, 0.054, scale * 0.157, 0xe4edf3);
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
    trunk.beam(stem[i - 1], stem[i], w, w * 0.96, pick(rng, bark));
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      r = 0.63 + rng() * 1.34;
    const y = 0.616 + rng() * 0.297;
    const base = stem[(i % 2) + 2],
      joint = point(-0.37 + Math.cos(a) * r * 0.52, y, Math.sin(a) * r * 0.48);
    const tip = point(-0.665 + Math.cos(a) * r, y + 0.134, Math.sin(a) * r);
    trunk.beam(base, joint, 0.108, 0.12, 0x584839);
    trunk.beam(joint, tip, 0.069, 0.074, 0x67533e);
    snow.beam(joint.clone().add(vec(0, 0.04, 0)), tip.clone().add(vec(0, 0.04, 0)), 0.075, 0.07, 0xe1ebed);
    for (let k = 0; k < 9; k++) {
      const th = a + (rng() - 0.5) * 2.61;
      const spread = 0.22 + rng() * 0.655;
      const start = joint.clone().lerp(tip, 0.47 + 0.53 * rng());
      const end = start.clone().add(vec(spread * Math.cos(th), 0.115 + rng() * 0.322, spread * Math.sin(th)));
      trunk.beam(start, end, 0.032, 0.032, 0x75683c);
      const length = 0.792 + rng() * 1.91;
      const n = Math.ceil(length / 0.174);
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          bend = 0.586 * Math.sin(t * 2.08) + 0.228 * t;
        const u = end.x + Math.cos(th) * bend,
          v = end.z + Math.sin(th) * bend;
        const w = (0.062 + rng() * 0.057) * (1 - 0.48 * t);
        leaves.add(
          u,
          end.y - length * t,
          v,
          w,
          0.193,
          w * 0.61,
          tint(0xffffff, 0.676 + 0.469 * t + rng() * 0.35),
          -0.172,
          th,
          0.21 * Math.sin(th + j),
        );
        if (j > 2 && j % 2)
          leaves.add(
            u + 0.042 * Math.cos(th + j),
            end.y - length * t - 0.031,
            v + 0.045 * Math.sin(th + j),
            w * 0.74,
            0.162,
            w * 0.417,
            0xbec8a3,
            0.312,
            th + j,
            0.539,
          );
        if (j < 4)
          leaves.add(
            u - 0.054,
            end.y + 0.044 - length * t,
            v,
            0.277,
            0.108,
            0.205,
            tint(0xffffff, 0.61 + rng() * 0.432),
            0.329,
            th,
            0,
          );
      }
    }
  }
}

function pine(trunk, leaves, snow, rng, x, z, h) {
  let base = vec(x, -0.066, z);
  for (let i = 0; i < 7; i++) {
    const tip = vec(x + 0.427 * Math.sin(i * 1.27) + i * 0.13, (h * (i + 1)) / 7, z + 0.278 * Math.cos(i));
    const w = 0.311 - i * 0.032;
    trunk.beam(base, tip, w, w, pick(rng, bark));
    base = tip;
    if (i < 2) continue;
    const a = i * 2.4,
      reach = (7 - i) * 0.337;
    const elbow = tip.clone().add(vec(reach * Math.cos(a), 0.194, reach * Math.sin(a)));
    trunk.beam(tip, elbow, w * 0.63, w * 0.67, 0x524738);
    for (let j = 0; j < 4; j++) {
      const u = elbow.x + 0.635 * Math.cos(j * 1.573),
        v = elbow.z + 0.635 * Math.sin(j * 1.573);
      trunk.beam(elbow, vec(u, elbow.y + 0.284, v), 0.067, 0.067, 0x524738);
      for (let k = 0; k < 30; k++) {
        const r = rng() * 0.811,
          theta = rng() * TAU;
        const px = u + Math.cos(theta) * r,
          pz = v + Math.sin(theta) * r;
        const y = elbow.y + 0.518 - 0.34 * r + rng() * 0.156;
        leaves.add(px, y, pz, 0.352, 0.214, 0.339, tint(0xffffff, 0.729 + 0.62 * rng()), 0.119, theta, -0.041);
        if (k % 3 === 0) snow.add(px, y + 0.123, pz, 0.354, 0.081, 0.339, 0xe5edf3, 0.119, theta, -0.041);
      }
    }
  }
}

function shrubBed(rocks, foliage, blooms, rng, x, z, radius) {
  for (let i = 0; i < 8; i++) {
    const u = x + (rng() - 0.5) * radius,
      v = z + (rng() - 0.5) * radius;
    if (onPath(u, v, 0.38)) continue;
    const w = 0.256 + rng() * 0.456;
    rocks.add(
      u,
      w * 0.284,
      v,
      w,
      w * (0.53 + rng() * 0.33),
      w * 0.915,
      pick(rng, slate),
      rng() * 0.345,
      rng() * TAU,
      0.13,
    );
  }
  for (let i = 0; i < 52; i++) {
    const angle = rng() * TAU,
      r = radius * Math.sqrt(rng());
    const u = x + Math.cos(angle) * r,
      v = z + Math.sin(angle) * r * 0.671;
    if (onPath(u, v, 0.259)) continue;
    const h = 0.16 + 0.26 * (1 - r / radius) + 0.294 * rng();
    const color = pick(rng, [0x608049, 0x608637, 0x879c4a, 0x567449, 0x4d713c]);
    foliage.add(u, h * 0.369, v, h * 0.658, h * 0.9, h * 0.64, color, 0.117, angle, -0.193);
    if (i % 3 !== 0) continue;
    for (let j = 0; j < 3; j++)
      blooms.add(
        u + 0.092 * Math.cos(j * 2),
        h * 0.84 + 0.08 * rng(),
        v + 0.092 * Math.sin(j * 2),
        0.086,
        0.094,
        0.091,
        pick(rng, [0xf5e8be, 0xf7e1ca, 0xdf9846]),
      );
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
    foliage = new Blocks(),
    blooms = new Blocks(),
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
      leaves = new Blocks(),
      snow = new Blocks();
    const drawTree = palette === 2 ? willow : palette === 3 ? pine : shadeTree;
    drawTree(trunk, leaves, snow, rng, x, z, h);
    const model = group(root, 0, 0, 0);
    const wood = blockSurface();
    trunk.build(model, wood);
    const crown = leaves.build(model, blockSurface());
    const frost = snow.build(model, wood, false);
    const shadow = shade(model, x, 0.008, z, 3.72, 3.66, 0.476);
    trees.push({ model, crown, frost, palette, wood, shadow, center: vec(x, GROUND + h * 0.707, z) });
    shrubBed(b, foliage, blooms, rng, x, z, 1.293);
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
    shrubBed(b, foliage, blooms, rng, x, z, r);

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
  const bushes = foliage.build(root),
    flowers = blooms.build(root);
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
      bushes.visible = flowers.visible = !winter;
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
