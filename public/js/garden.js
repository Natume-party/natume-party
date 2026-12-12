import { Blocks, group, pick, random, tint, target, shade, TAU, vec } from './blocks.js';
import { GROUND, FIELD } from './layout.js';

export const CROPS = ['小白菜', '胡萝卜', '番茄'];
export const GROW_MS = 30000;
export const GARDEN_KEY = 'natume.garden.v1';
export function newGarden() {
  return {
    basket: [0, 0, 0],
    beds: [0, 1, 2, 2, 0, null].map((crop, i) => (crop === null ? null : { crop, watered: i === 4 ? null : 0 })),
  };
}
export function loadGarden(value) {
  if (!value) return newGarden();
  const data = JSON.parse(value);
  if (
    !Array.isArray(data?.beds) ||
    data.beds.length !== 6 ||
    !Array.isArray(data.basket) ||
    data.basket.length !== 3 ||
    !data.basket.every((n) => Number.isSafeInteger(n) && n >= 0) ||
    !data.beds.every(
      (b) =>
        b === null ||
        (Number.isInteger(b?.crop) &&
          CROPS[b.crop] &&
          (b.watered === null || (Number.isSafeInteger(b.watered) && b.watered >= 0))),
    )
  )
    throw Error('菜园存档无法读取');
  return data;
}
export function stage(bed, now) {
  if (bed === null) return 'soil';
  if (bed.watered === null) return 'dry';
  return now - bed.watered >= GROW_MS ? 'ripe' : 'growing';
}
export function tend(data, i, action, now) {
  const bed = data.beds[i],
    phase = stage(bed, now);
  if (phase === 'soil' && Number.isInteger(action) && CROPS[action]) {
    data.beds[i] = { crop: action, watered: null };
    return '种下了' + CROPS[action] + '。';
  }
  if (phase === 'dry' && action === 'water') {
    bed.watered = now;
    return '浇好水了，半分钟后可以收菜。';
  }
  if (phase === 'ripe' && action === 'pick') {
    data.basket[bed.crop]++;
    data.beds[i] = null;
    return CROPS[bed.crop] + '已放进菜篮。';
  }
  return '';
}

function cropBlocks(kind, rng) {
  const b = new Blocks();
  const x = 0,
    z = 0;
  if (kind === 2) {
    b.add(x, 0.268, z, 0.025, 0.514, 0.025, 0x49723a);
    for (let i = 0; i < 6; i++) {
      const angle = i * 2.43;
      b.add(
        x + 0.069 * Math.cos(angle),
        0.177 + i * 0.058,
        z + Math.sin(angle) * 0.068,
        0.127,
        0.044,
        0.076,
        pick(rng, [0x549137, 0x659736, 0x437535]),
        0.23,
        -angle,
        0.43,
      );
      if (i % 2 === 0) {
        const px = x + 0.064 * Math.cos(angle),
          py = 0.135 + i * 0.061,
          pz = z + Math.sin(angle) * 0.064;
        b.add(px, py, pz, 0.096, 0.097, 0.094, 0xd84427);
        b.add(px, py + 0.058, pz, 0.044, 0.023, 0.062, 0x4a7d29);
      }
    }
    return b;
  }
  if (kind === 1) b.add(x, 0.015, z, 0.12, 0.132, 0.126, 0xee7f27, 0.07);
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8,
      r = kind === 1 ? 0.03 : 0.082;
    const h = kind === 1 ? 0.23 + rng() * 0.209 : 0.16 + rng() * 0.123;
    b.add(
      x + Math.cos(a) * r,
      h / 2 + 0.011,
      z + Math.sin(a) * r,
      kind === 1 ? 0.051 : 0.094,
      h,
      kind === 1 ? 0.049 : 0.096,
      kind === 1 ? pick(rng, [0x538930, 0x819e35, 0x6eaa44]) : pick(rng, [0x80b338, 0x69a347, 0x9ecb4f]),
      0,
      -a,
      -0.558,
    );
  }
  if (!kind) b.add(x, 0.151, z, 0.126, 0.18, 0.126, 0xd2dc7b);
  return b;
}

export function garden(scene) {
  const rng = random(396);
  const root = group(scene, FIELD.x, GROUND, FIELD.z);
  root.scale.set(FIELD.scale, 1, FIELD.scale);
  const front = 0.244;
  const rear = FIELD.terrace;
  const b = new Blocks(),
    snow = new Blocks(),
    straw = group(root, 0.766, rear, -1.033);
  straw.scale.set(1.21 / FIELD.scale, 1.16, 1.21 / FIELD.scale);
  const fence = 0x9a714a;
  b.add(0, 0.005, 0, 2.899, 0.044, 2.23, 0xb9a585);
  b.add(0, rear * 0.5, -0.58, 2.795, rear + 0.045, 1.06, 0x978260);
  for (let k = 0; k < 21; k++) {
    b.add((k - 10) * 0.132, rear * 0.5, -0.061, 0.129, rear, 0.072, tint(0x9b9181, 0.769 + rng() * 0.363));
  }
  for (const side of [-1, 1]) {
    for (let z = -0.826; z < 0.92; z += 0.222) {
      const h = z < 0 ? rear : 0;
      b.add(side * 0.418, h + 0.041, z, 0.086, 0.029, 0.181, tint(0xc4ae8e, 0.783 + rng() * 0.31));
    }
    for (let i = 0; i < 2; i++)
      b.add(side * 0.418, rear * (i + 0.5) * 0.25, 0.064 - i * 0.085, 0.127, rear * (i + 1) * 0.4, 0.093, 0xa89d84);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 5; i++) {
      b.add(
        1.394 * s,
        0.31 + (i < 3 ? rear / 2 : 0),
        -1.056 + i * 0.422,
        0.044,
        0.648 + (i < 3 ? rear : 0),
        0.045,
        tint(fence, rng() * 0.44 + 0.68),
      );
      if (i === 5) continue;
      if (s === 1 && i === 2) continue;
      b.add(
        -1.155 + i * 0.567,
        s < 0 ? 0.331 + rear : front,
        1.078 * s,
        0.046,
        s < 0 ? 0.694 : front * 2,
        0.047,
        fence,
      );
    }
    for (const y of [0.184, 0.409]) {
      b.add(1.407 * s, y + rear, -0.552, 0.033, 0.073, 1.136, fence);
      b.add(1.407 * s, y, 0.556, 0.033, 0.073, 1.119, fence);
      b.add(s * 0.958, y * 0.718, 1.091, 1.031, 0.054, 0.031, fence);
    }
  }
  for (const y of [0.184, 0.409]) b.add(0, y + rear, -1.09, 2.843, 0.067, 0.038, fence);
  const doll = new Blocks();
  doll.add(0, 0.681, 0, 0.068, 1.382, 0.057, 0x74512f);
  doll.add(0, 0.94, 0, 0.812, 0.034, 0.053, 0x5f4834);
  doll.add(0, 0.855, 0, 0.276, 0.423, 0.18, 0x536f79);
  doll.add(0, 0.691, 0, 0.288, 0.083, 0.19, 0x907242);
  doll.add(0, 1.141, 0, 0.235, 0.24, 0.227, 0xe2bd7c);
  for (const s of [-1, 1]) {
    doll.add(s * 0.188, 0.923, 0, 0.219, 0.175, 0.162, 0x4a6766, 0, 0, -s * 0.093);
    doll.add(s * 0.051, 1.149, 0.114, 0.024, 0.029, 0.019, 0x362d22);
  }
  for (let k = 0; k < 4; k++)
    doll.add(0, 1.273 + 0.048 * k, 0, 0.443 - 0.088 * k, 0.057, 0.446 - 0.087 * k, 0xc99d59);
  doll.add(0, 1.033, 0, 0.279, 0.068, 0.221, 0xac4934);
  doll.build(straw);
  const rotorArm = group(root, -1.292, 1.072 + rear, -1.071);
  rotorArm.scale.set(1 / FIELD.scale, 1, 1 / FIELD.scale);
  const rotor = group(rotorArm, 0, 0, 0);
  rotor.scale.setScalar(1.331);
  b.add(-1.292, 0.556 + rear / 2, -1.142, 0.024, 1.077 + rear, 0.024, 0x755338);
  b.add(-1.292, 1.072 + rear, -1.106, 0.031, 0.049, 0.096, 0x67533a);
  const paper = new Blocks();
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4;
    const u = Math.cos(a),
      v = Math.sin(a);
    paper.add(
      0.114 * u - 0.047 * v,
      0.114 * v + 0.047 * u,
      0,
      0.212,
      0.096,
      0.027,
      [0xd8b475, 0xe3d3ad, 0x9a5841, 0x8bb5ac][i],
      0,
      0,
      a,
    );
  }
  paper.add(0, 0, 0.025, 0.074, 0.074, 0.055, 0x8f5630);
  paper.build(rotor);
  const drops = new Blocks();
  for (let i = 0; i < 24; i++) drops.add(0, 0, 0, 0.024, 0.052, 0.024, 0x8cd5ec);
  const shower = drops.build(root, undefined, false);
  shower.frustumCulled = false;
  const dummy = group(root, 0, 0, 0);
  let poured = 0;
  shower.visible = false;
  for (let i = 0; i < 178; i++) {
    const x = rng() * 2.83 - 1.415,
      z = rng() * 2.16 - 1.08;
    if (Math.abs(x) < 1.238 && Math.abs(z) < 0.904) continue;
    const radius = 0.011 + 0.045 * rng();
    b.add(x, 0.031, z, radius, 0.015, radius * 0.76, pick(rng, [0xa68f74, 0x8b765a, 0xcab396]), 0, rng() * TAU);
  }
  for (let i = 0; i < 34; i++) {
    const x = rng() * 3.66 - 1.83,
      z = (rng() > 0.5 ? -1 : 1) * (1.16 + 0.164 * rng());
    if (Math.abs(x) < 0.49 || Math.abs(x) > 1.622) continue;
    for (const side of [-1, 1])
      b.add(
        x + side * 0.026,
        0.069,
        z,
        0.038,
        0.15 + rng() * 0.1,
        0.043,
        pick(rng, [0x64843c, 0x718a41, 0x79a94e]),
        rng() - 0.4,
        rng() * 0.326,
        side * 0.578,
      );
  }
  const crops = CROPS.map((_, id) => cropBlocks(id, rng));
  const beds = Array.from({ length: 6 }, (_, i) => {
    const x = ((i % 3) - 1) * 0.836,
      z = (i < 3 ? -1 : 1) * 0.483;
    const level = i < 3 ? rear : 0;
    const plant = group(root, x, level + 0.158, z);
    const frames = [];
    for (const dx of [-0.236, 0, 0.236])
      for (const dz of [-0.252, 0, 0.252]) {
        const sprout = group(plant, dx + (rng() - 0.5) * 0.032, 0, dz + (rng() - 0.5) * 0.042);
        sprout.rotation.y = rng() * TAU;
        frames.push(crops.map((c) => c.build(sprout)));
      }
    const mud = new Blocks();
    mud.add(x, 0.066, z, 0.734, 0.093, 0.77, 0x664734);
    for (let k = 0; k < 9; k++)
      for (let j = 0; j < 10; j++) {
        const px = x + 0.08 * (k - 4),
          pz = z + 0.076 * (j - 4.5);
        const crest = j === 2 || j === 3 || j === 6 || j === 7 ? 0.017 : 0;
        const height = 0.099 + crest + (rng() - 0.5) * 0.031;
        const soil = tint(0x865a3b, 0.795 + rng() * 0.377);
        mud.add(px, 0.039 + height * 0.5, pz, 0.084, height, 0.08, soil);
        if (rng() < 0.606) {
          const d = 0.016 + 0.027 * rng();
          mud.add(
            px + 0.043 * (rng() - 0.5),
            0.041 + height,
            pz,
            d,
            0.013,
            d * 0.788,
            pick(rng, [0xb48d64, 0x735237, 0x604031, 0x95603d]),
            0,
            rng() * TAU,
          );
        }
      }
    const soil = mud.build(root);
    soil.position.y = level;
    soil.material = soil.material.clone();
    const hit = target(root, 'bed:' + i, '', x, level + 0.332, z, 0.794, 0.649, 0.861);
    const snowcap = new Blocks();
    snowcap.add(x, level + 0.155, z, 0.75, 0.03, 0.787, 0xecf1f4);
    snow.add(x, level + 0.053, z + 0.418, 0.801, 0.047, 0.056, 0xf1f4fb);
    return { hit, level, plant, frames, soil, cap: snowcap.build(root, undefined, false) };
  });
  b.build(root);
  shade(root, 0, 0, 0, 3.873, 2.88, 0.19);
  const frost = snow.build(root, undefined, false);
  const hit = target(root, 'garden', '照看小菜园', 0, 0.577, 0, 2.91, 1.273, 2.254);
  function update(data, now, winter) {
    frost.visible = winter;
    beds.forEach(({ plant, frames, hit, cap, soil }, i) => {
      const bed = data.beds[i],
        phase = stage(bed, now);
      cap.visible = winter && phase === 'soil';
      soil.material.color.setScalar(phase === 'growing' ? 0.567 : 1);
      plant.visible = !!bed;
      hit.userData.label = '第 ' + (i + 1) + ' 畦 · ' + (bed ? CROPS[bed.crop] : '播种');
      if (!bed) return;
      for (const plants of frames)
        plants.forEach((f, j) => {
          f.visible = j === bed.crop;
        });
      const growth =
        phase === 'ripe'
          ? 1
          : phase === 'growing'
            ? 0.42 + Math.max(0, (now - bed.watered) / GROW_MS) * 0.56
            : 0.354;
      for (const sprout of plant.children)
        sprout.scale.set((growth * 1.18) / FIELD.scale, growth * 1.18, (growth * 1.18) / FIELD.scale);
    });
  }
  const outline = new Blocks();
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      outline.add(0.307 * x, 0.007, 0.385 * z, 0.178, 0.022, 0.03, 0xffeda1);
      outline.add(0.383 * x, 0.007, 0.314 * z, 0.031, 0.022, 0.168, 0xffeda1);
    }
  const indicator = outline.build(root, undefined, false);
  indicator.visible = false;
  function select(i) {
    const { x, z } = beds[i].hit.position;
    indicator.position.set(x, beds[i].level + 0.183, z);
  }
  const down = vec(0, -1, 0);
  function water(i) {
    const { x, z } = beds[i].hit.position;
    shower.position.set(x, beds[i].level + 0.153, z);
    poured = 1.18;
  }
  function animate(dt, reduce, rain) {
    if (!reduce) rotor.rotation.z -= dt * (rain ? 2.63 : 1.11);
    poured = Math.max(0, poured - dt);
    shower.visible = poured > 0 && !reduce;
    if (!shower.visible) return;
    for (let i = 0; i < shower.count; i++) {
      const k = (1.18 - poured) * 2.3 - i * 0.041;
      const f = k % 1,
        a = i * 2.399;
      dummy.position.set(0.291 * Math.cos(a) * f, 0.938 * (1 - f * f), 0.291 * Math.sin(a) * f);
      dummy.scale.setScalar(k > 0 && k < 2 ? 1 : 0.001);
      dummy.quaternion.setFromUnitVectors(
        down,
        vec(0.29 * Math.cos(a), -1.876 * f, 0.29 * Math.sin(a)).normalize(),
      );
      dummy.updateMatrix();
      shower.setMatrixAt(i, dummy.matrix);
    }
    shower.instanceMatrix.needsUpdate = true;
  }
  return { root, hit, targets: beds.map((b) => b.hit), beds, indicator, select, update, rotor, water, animate };
}
