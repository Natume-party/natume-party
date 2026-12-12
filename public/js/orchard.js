import * as THREE from '../vendor/three.module.js';
import { Blocks, group, pick, random, shade, target, tint, vec, clamp } from './blocks.js';
import { GROUND, TREE, shore } from './world.js';
import { Flora, leafSurface, revolve } from './flora.js';
import { blossom } from './wildflowers.js';

const foliage = {
  spring: [0x76a352, 0xa7c766, 0xcbda7b],
  summer: [0x3d743e, 0x60943f, 0x89ae48],
  autumn: [0x859441, 0xa6b43e, 0xc7bd47],
  winter: [0xebf3f8, 0xb9d2dd, 0xf3f7ff],
};
const fruits = [0xaa3022, 0xc23e24, 0xb8291d, 0xbd4227];

function fruitModels() {
  const fruit = new Flora(),
    stem = new Flora();
  revolve(fruit, 0, 0, 0, 0.083, 0xfff9e7, [
    [-1.22, 0.39, 0.632],
    [-0.796, 0.921, 0.771],
    [0.424, 1, 1.14],
    [1.024, 0.727, 1.13],
    [1.073, 0.219, 0.792],
  ]);
  stem.stem(vec(0, 0.087, 0), vec(0, 0.194, -0.038), 0.016, 0.025, 0x684326);
  stem.leaf(0, 0.158, -0.022, 0.364, 0.167, -0.035, 0.087, 0.045, 0x7f9c44);
  return { fruit: fruit.geometry(), stem: stem.mesh(true) };
}

export function orchard(scene) {
  const root = group(scene, TREE.x, GROUND, TREE.z);
  root.scale.set(0.947, 0.921, 1);
  const rng = random(324),
    bark = new Blocks(),
    buds = new Flora(),
    caps = new Blocks();
  const green = Array.from({ length: 3 }, () => new Flora());
  const positions = [];
  function limb(nodes) {
    for (let j = 0; j < nodes.length - 1; j++) {
      const [x, y, z, r] = nodes[j],
        [x1, y1, z1, r1] = nodes[j + 1];
      if (r < 0.157) {
        bark.beam(
          vec(x, y, z),
          vec(x1, y1, z1),
          (r + r1) * 0.5,
          (r + r1) * 0.458,
          pick(rng, [0x634631, 0x76543b, 0x58402e]),
        );
        if (r > 0.052)
          caps.beam(vec(x, y + r * 0.39, z), vec(x1, y1 + r1 * 0.44, z1), r * 0.812, r * 0.682, 0xe1edf3);
        continue;
      }
      const segs = Math.ceil(Math.hypot(x1 - x, y1 - y, z1 - z) / Math.max(0.055, r * 0.32));
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const w = r + (r1 - r) * t,
          h = (y1 - y) / segs;
        const a = x + (x1 - x) * t,
          c = z + (z1 - z) * t;
        const col = pick(rng, [0x604634, 0x76543b, 0x634631, 0x654733, 0x70533c]);
        bark.add(a, y + (y1 - y) * t, c, w, Math.max(w * 0.88, h + 0.012), w * 0.936, col, 0, 0.142);
        if (w > 0.28)
          bark.add(a - w * 0.25, y + (y1 - y) * t, c + w * 0.48, w * 0.196, w * 1.17, w * 0.121, tint(col, 0.786));
      }
    }
  }
  limb([
    [0, 0, 0, 0.52],
    [-0.148, 0.741, -0.091, 0.386],
    [0.084, 1.682, 0.024, 0.31],
    [0.715, 2.327, 0.135, 0.28],
    [0.834, 2.84, 0.14, 0.247],
    [0.794, 3.364, 0.226, 0.18],
    [1.311, 3.761, 0.122, 0.128],
    [2.121, 4.123, -0.03, 0.091],
    [2.682, 4.518, 0, 0.025],
  ]);
  for (let i = 0; i < 6; i++)
    limb([
      [0, 0.43, 0, 0.222],
      [0.46 * Math.cos(i), 0, 0.51 * Math.sin(i), 0.119],
    ]);
  const arms = [
    [
      [0.72, 2.47, 0.14, 0.219],
      [0.16, 2.98, 0.31, 0.172],
      [-0.612, 3.06, 0.592, 0.145],
      [-1.57, 2.91, 0.38, 0.092],
      [-2.25, 2.68, 0.4, 0.035],
    ],
    [
      [-0.702, 3.025, 0.571, 0.103],
      [-1.16, 3.48, 0.612, 0.074],
      [-1.92, 3.747, 0.59, 0.034],
    ],
    [
      [0.784, 3.36, 0.24, 0.151],
      [0.458, 3.92, 0.034, 0.104],
      [0.162, 4.447, 0.199, 0.059],
      [-0.642, 4.582, 0.026, 0.025],
    ],
    [
      [0.762, 2.852, 0.106, 0.154],
      [1.653, 3.097, 0.453, 0.122],
      [2.22, 3.02, 0.624, 0.091],
      [3.021, 3.478, 0.774, 0.021],
    ],
    [
      [0.765, 2.69, 0.113, 0.124],
      [1.585, 2.725, -0.661, 0.091],
      [2.314, 2.58, -1.018, 0.049],
      [2.755, 2.67, -0.932, 0.027],
    ],
    [
      [0.781, 3.116, 0.023, 0.155],
      [0.62, 3.669, -0.526, 0.116],
      [0.135, 4.016, -1.035, 0.07],
      [-0.6, 3.986, -1.383, 0.029],
    ],
    [
      [1.302, 3.762, 0.117, 0.091],
      [1.642, 4.25, 0.09, 0.059],
      [1.66, 4.896, 0.18, 0.03],
    ],
  ];
  arms.push([
    [1.312, 3.761, 0.122, 0.093],
    [2.12, 4.123, -0.03, 0.077],
    [2.689, 4.501, -0.058, 0.049],
  ]);
  for (const arm of arms) {
    limb(arm);
    for (let j = 1; j < arm.length; j++) {
      const [x, y, z] = arm[j];
      const sign = x > 0.83 ? 1 : -1;
      if (j > 1) positions.push([x, y - 0.196, z + 0.041]);
      for (let i = 0; i < 5; i++) {
        const p = x + sign * (rng() * 0.59 - 0.172),
          q = y - 0.043 + rng() * 0.426,
          s = z + (rng() - 0.5) * 1.04;
        limb([
          [x, y, z, 0.046],
          [p, q, s, 0.024],
        ]);
        const theta = Math.atan2(s - z, p - x);
        for (let k = 0; k < 15; k++) {
          const t = 0.213 + 0.056 * k;
          const u = x + (p - x) * t,
            v = z + (s - z) * t,
            h = y + (q - y) * t;
          const angle = theta + (k % 2 ? 1 : -1) * (0.561 + rng() * 1.225);
          const reach = 0.163 + rng() * 0.159;
          const rise = -0.102 + rng() * 0.289;
          const leaf = green[Math.floor(rng() * green.length)];
          leaf.leaf(
            u,
            h,
            v,
            angle,
            reach,
            rise,
            reach * 0.566,
            reach * 0.258,
            tint(0xffffff, 0.656 + rng() * 0.344),
          );
          if (k === 11) blossom(buds, u, h + 0.013, v, 0.068, angle, pick(rng, [0xffe6a1, 0xfff3cd, 0xfff7db]));
        }
      }
    }
  }
  bark.build(root);
  const flowers = buds.build(root, false),
    frost = caps.build(root);
  const leaves = green.map((p) => p.build(root, true, leafSurface()));
  const models = fruitModels();
  const dates = positions.map(([x, y, z], i) => {
    const branch = group(root, x, y, z);
    const fruit = new THREE.Mesh(models.fruit, leafSurface());
    fruit.castShadow = fruit.receiveShadow = true;
    branch.add(fruit, models.stem.clone());
    return { root: branch, fruit, home: vec(x, y, z), color: fruits[i % fruits.length], delay: 0 };
  });
  const body = target(root, 'tree', '摇一摇枣树', 0.241, 1.591, 0, 0.972, 3.39, 0.99);
  const crown = target(root, 'tree', '摇一摇枣树', 0.45, 3.741, 0.22, 5.773, 2.568, 2.252);
  shade(scene, TREE.x, GROUND, TREE.z, 2.4, 1.315, 0.53);
  const dropped = [],
    flakes = new Flora();
  flakes.leaf(-0.612, 0, 0, 0, 1.224, 0.021, 0.824, 0.156, 0xffffff);
  const litter = new THREE.InstancedMesh(flakes.geometry(), leafSurface(), 46);
  scene.add(litter);
  litter.frustumCulled = false;
  litter.count = 0;
  const marker = new THREE.Object3D();
  let shake = 0,
    streak = 0;
  function reset(d) {
    d.root.removeFromParent();
    root.add(d.root);
    d.root.position.copy(d.home);
    d.root.scale.setScalar(1);
    d.root.rotation.set(0, 0, 0);
    d.delay = 0;
    if (d.hit) d.hit.visible = false;
  }
  function season(s) {
    leaves.forEach((leaf, i) => {
      leaf.visible = s !== 'winter';
      leaf.material.color.set(foliage[s][i]);
    });
    frost.visible = s === 'winter';
    flowers.visible = s === 'spring';
    dropped.length = 0;
    dates.forEach((d) => {
      reset(d);
      d.root.visible = s === 'autumn' || s === 'summer';
      d.fruit.material.color.set(s === 'autumn' ? d.color : 0x9ebd4e);
    });
    litter.material.color.set(s === 'spring' ? 0xffe1c7 : s === 'winter' ? 0xffffff : foliage[s][1]);
    streak = 0;
  }
  function shakeTree(s, reduce) {
    shake = reduce ? 0 : 0.91;
    streak = reduce ? 0 : 2.12;
    if (s === 'spring') return '枣花开了，夏天就会结青枣。';
    if (s === 'winter') return '枝头落了雪，等春天再来。';
    const ready = dates.filter((d) => d.root.parent === root);
    if (!ready.length) return '枣子已经摇完了，稍后再来。';
    for (let i = 0; i < 2 && ready.length; i++) {
      const d = ready.splice(Math.floor(rng() * ready.length), 1)[0];
      scene.attach(d.root);
      d.hit ||= target(d.root, 'fruit', '拾起枣子', 0, 0, 0, 0.624, 0.542, 0.646);
      d.hit.userData.date = d;
      const x = TREE.x - 1.114 + i * 0.703 + rng() * 0.166;
      const flight = (0.85 + Math.sqrt(1.13 + 20 * (d.root.position.y - GROUND))) / 10;
      d.vx = (x - d.root.position.x) / (flight * 1.192);
      d.vz = (TREE.z + 2.984 - d.root.position.z) / (flight * 1.173);
      d.vy = 0.84;
      d.rest = reduce;
      if (reduce) {
        d.root.position.set(x, GROUND + 0.093, TREE.z + 2.984);
        d.root.rotation.z = Math.PI / 2;
        d.root.scale.setScalar(1.16);
      }
      d.delay = 18;
      dropped.push(d);
    }
    return '枣子落地后，点一下就能拾起。';
  }
  function collect(d) {
    if (!d || !d.rest || !d.root.visible) return false;
    d.root.visible = false;
    d.delay = 7;
    return true;
  }
  function update(t, dt, reduce) {
    shake = Math.max(0, shake - dt);
    root.rotation.z = shake * Math.sin(32 * t) * 0.051 + (reduce ? 0 : Math.sin(t * 1.71) * 0.0021);
    streak = Math.max(0, streak - dt);
    litter.count = streak ? 46 : 0;
    if (streak) {
      for (let i = 0; i < 46; i++) {
        const age = (2.12 - streak) / (1.512 + (i % 6) * 0.119);
        const y = GROUND + Math.max(0.04, 3.52 + (i % 7) * 0.18 - 4.93 * age * age);
        marker.position.set(
          TREE.x + 0.31 + Math.sin(2.43 * i) * 2.317 + Math.sin(t * 3 + i) * 0.21,
          y,
          TREE.z + 1.05 * Math.sin(i),
        );
        marker.rotation.set(t + i, t - i, t * 3);
        marker.scale.set(0.096, 0.044, 0.087).multiplyScalar(clamp(streak * 3, 0, 1));
        marker.updateMatrix();
        litter.setMatrixAt(i, marker.matrix);
      }
      litter.instanceMatrix.needsUpdate = true;
    }
    for (let i = dropped.length - 1; i >= 0; i--) {
      const d = dropped[i];
      d.delay -= dt;
      if (d.delay <= 0) {
        reset(d);
        d.root.visible = true;
        dropped.splice(i, 1);
        continue;
      }
      if (d.rest) continue;
      const p = d.root.position;
      d.vy -= 10 * dt;
      p.x += d.vx * dt;
      p.z = Math.min(shore(p.x) - 0.133, p.z + d.vz * dt);
      p.y += d.vy * dt;
      d.root.rotation.z += dt * 4.4;
      if (p.y < GROUND + 0.093) {
        p.y = GROUND + 0.093;
        d.vy = -0.263 * d.vy;
        d.vx *= 0.38;
        d.vz *= 0.3;
        if (d.vy < 0.56) {
          d.rest = true;
          d.root.rotation.z = 1.57;
          d.root.scale.setScalar(1.16);
        }
      }
    }
  }
  return {
    root,
    body,
    crown,
    dates,
    season,
    shakeTree,
    collect,
    update,
    hasDrops: () => dropped.length > 0,
    fruitHits: () => dropped.filter((d) => d.rest && d.root.visible).map((d) => d.hit),
  };
}
