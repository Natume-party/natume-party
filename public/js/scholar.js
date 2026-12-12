import { Blocks, group, target, vec, tint, random, clamp } from './blocks.js';

const teal = 0x275853,
  deep = 0x203e3b,
  soft = 0x40756b,
  linen = 0xf2e5cb,
  cord = 0x97372c;
const hair = 0x302726,
  lock = 0x413332,
  skin = 0xffd9b8;

function hairstyle(head) {
  const b = new Blocks(),
    rng = random(941);
  b.add(0, 0, -0.021, 0.546, 0.478, 0.521, hair);
  b.add(0, -0.077, 0.074, 0.474, 0.344, 0.422, skin);
  b.add(0, 0.226, -0.011, 0.468, 0.097, 0.436, lock);
  b.add(-0.013, 0.353, -0.064, 0.252, 0.191, 0.248, hair);
  b.add(-0.013, 0.449, -0.064, 0.193, 0.043, 0.169, lock);
  b.add(0, 0.283, -0.057, 0.309, 0.065, 0.281, cord, -0.028, 0.048, 0.01);
  for (const s of [-1, 1]) {
    b.add(s * 0.236, -0.139, 0.018, 0.071, 0.111, 0.101, skin);
    b.add(s * 0.223, -0.14, 0.182, 0.076, 0.17, 0.142, lock);
    b.add(s * 0.207, -0.188, 0.291, 0.038, 0.02, 0.013, 0xe4ac91);
    for (let k = 0; k < 6; k++) {
      const h = 0.234 + rng() * 0.201;
      b.add(s * 0.263, 0.178 - h * 0.5, -0.219 + k * 0.087, 0.057, h, 0.095, tint(lock, 0.58 + rng() * 0.42));
    }
  }
  for (let k = -3; k <= 3; k++) {
    const h = 0.115 + rng() * 0.072 + 0.158 * (Math.abs(k) / 3) ** 3;
    b.add(k * 0.071, 0.183 - h * 0.5, 0.264, 0.072, h, 0.082, tint(lock, 0.69 + rng() * 0.44), 0, 0, -0.036);
    b.add(k * 0.071, 0.177, 0.198, 0.079, 0.09, 0.142, tint(lock, 0.74 + rng() * 0.39));
    b.add(k * 0.072, -0.016, -0.254, 0.075, 0.355 + rng() * 0.125, 0.076, tint(hair, 0.82 + rng() * 0.23));
  }
  b.add(-0.122, 0.279, -0.23, 0.109, 0.096, 0.102, 0xb2422c, 0, 0, 0.35);
  b.add(0.122, 0.279, -0.23, 0.109, 0.096, 0.102, cord, 0, 0, -0.35);
  b.build(head);
}

function sleeve(arm, side) {
  const b = new Blocks();
  b.add(0, -0.113, 0, 0.159, 0.261, 0.159, teal);
  b.add(0, -0.195, 0.115, 0.193, 0.218, 0.263, soft, 0.083);
  b.add(0, -0.194, 0.245, 0.195, 0.219, 0.064, linen);
  b.add(-side * 0.021, -0.151, 0.317, 0.113, 0.125, 0.113, skin);
  b.build(arm);
}

function legs(parent, seated) {
  const b = new Blocks();
  for (const s of [-1, 1]) {
    const x = s * 0.098,
      z = seated ? 0.366 : 0;
    if (seated) b.add(x, 0.063, 0.183, 0.182, 0.177, 0.447, teal);
    b.add(x, -0.169, z + 0.024, 0.162, 0.43, 0.153, linen);
    b.add(x, -0.438, z + 0.093, 0.165, 0.133, 0.249, 0x45342c);
    b.add(x, -0.498, z + 0.11, 0.171, 0.038, 0.262, 0x302b2a);
    b.add(x, -0.151, z, 0.209, 0.322, 0.227, s === 1 ? teal : 0x35625c);
  }
  if (seated) {
    b.add(0, 0.113, 0.215, 0.411, 0.158, 0.478, teal);
    b.add(0, -0.066, 0.422, 0.417, 0.312, 0.085, teal, 0.07, 0, -0.042);
  } else b.add(0, 0.043, 0, 0.43, 0.381, 0.356, teal);
  return b.build(parent);
}

function rod(parent) {
  const b = new Blocks();
  const point = (t) => vec(0.11 + t * 0.94, 0.304 + 1.149 * t - 0.44 * t * t, 0.342 + 1.051 * t);
  for (let i = 0; i < 10; i++) {
    const d = 0.026 - (0.016 * i) / 10;
    b.beam(point(i / 10), point((i + 1) / 10), d, d, i % 2 === 0 ? 0xae7943 : 0xc69258);
  }
  const root = group(parent, 0, 0, 0);
  b.build(root);
  const tip = point(1);
  const float = group(root, tip.x, -0.576, tip.z);
  const colour = new Blocks();
  colour.add(0, 0, 0, 0.079, 0.075, 0.075, 0xc9442a);
  colour.add(0, 0.043, 0, 0.056, 0.032, 0.054, 0xffedcf);
  colour.build(float);
  const line = new Blocks();
  line.add(0, 0, 0, 0.005, 1, 0.005, 0xf5e3ba);
  const thread = line.build(root, undefined, false);
  function setDepth(y) {
    float.position.y = y;
    thread.position.set(tip.x, (tip.y + y) / 2, tip.z);
    thread.scale.y = tip.y - y;
  }
  setDepth(float.position.y);
  const targets = [target(float, 'cast', '抛竿', 0, 0, 0, 0.53, 0.46, 0.53)];
  const up = vec(0, 1, 0);
  for (let i = 0; i < 3; i++) {
    const start = point(0.1 + 0.3 * i);
    const end = point(0.4 + 0.3 * i);
    const segment = target(root, 'cast', '抛竿', 0, 0, 0, 0.165, start.distanceTo(end) + 0.024, 0.165);
    segment.position.lerpVectors(start, end, 0.5);
    segment.quaternion.setFromUnitVectors(up, end.sub(start).normalize());
    targets.push(segment);
  }
  return { root, float, targets, setDepth };
}

function book(parent) {
  const b = new Blocks();
  for (const side of [-1, 1]) {
    const a = -side * 0.583;
    b.add(side * 0.093, 0, 0, 0.198, 0.274, 0.031, 0x456374, 0, a);
    b.add(side * 0.092, 0, -0.011, 0.18, 0.251, 0.035, 0xffebc2, 0, a);
    b.add(side * 0.126, 0.07, 0.051, 0.047, 0.089, 0.008, 0xf1dba5, 0, a);
    for (let i = 0; i < 4; i++)
      b.add(side * (0.039 + i * 0.031), 0.015, -0.063 + i * 0.013, 0.009, 0.167, 0.006, 0x785b3b, 0, a);
  }
  return b.build(parent);
}

export function scholar(scene) {
  const root = group(scene, 0, 0, 0),
    body = group(root, 0, 0, 0);
  const b = new Blocks();
  b.add(0, 0.324, 0, 0.375, 0.456, 0.289, teal);
  b.add(0, 0.531, 0, 0.149, 0.167, 0.133, skin);
  b.add(0, 0.478, 0.013, 0.265, 0.084, 0.278, linen);
  b.add(0, 0.206, 0, 0.382, 0.071, 0.336, deep);
  b.add(0, 0.214, 0.177, 0.072, 0.045, 0.023, 0xc99350);
  b.add(0.08, 0.456, 0.148, 0.054, 0.203, 0.032, linen, 0, 0, -0.66);
  b.add(-0.01, 0.414, 0.162, 0.064, 0.365, 0.037, linen, 0, 0, 0.771);
  b.add(-0.053, 0.376, 0.171, 0.03, 0.357, 0.021, 0x63917c, 0, 0, 0.771);
  b.build(body);
  const head = group(body, 0, 0.822, 0.017);
  hairstyle(head);
  const eyes = new Blocks();
  for (const side of [-1, 1]) {
    eyes.add(side * 0.116, 0, 0, 0.034, 0.073, 0.016, 0x251e1c);
    eyes.add(side * 0.116 - 0.007, 0.019, 0.009, 0.01, 0.014, 0.005, 0xe9d7bd);
  }
  const gaze = eyes.build(head);
  gaze.position.set(0, -0.117, 0.29);
  const tail = group(head, 0, 0.289, -0.223);
  const scarf = new Blocks();
  for (const dir of [-1, 1]) {
    scarf.add(0.072 * dir, -0.121, -0.07, 0.079, 0.302, 0.027, cord, 0.55, 0, dir * 0.177);
    scarf.add(0.152 * dir, -0.332, -0.144, 0.071, 0.249, 0.028, 0xa8362d, 0.059, 0, dir * 0.417);
    scarf.add(0.209 * dir, -0.539, -0.182, 0.071, 0.207, 0.025, cord, 0.32, 0, dir * 0.082);
  }
  scarf.build(tail);
  const arms = [-1, 1].map((side) => {
    const arm = group(body, 0.242 * side, 0.461, 0);
    sleeve(arm, side);
    return arm;
  });
  const sitting = legs(root, true),
    standing = legs(root, false),
    fishing = rod(root),
    reading = book(body);
  reading.position.set(0, 0.469, 0.479);
  reading.rotation.x = 0.391;
  const hit = target(root, 'natume', '和 Natume 打招呼', 0, 0.49, 0.077, 0.82, 1.63, 0.69);
  let wave = 0,
    pose = 'fish',
    base = 0;
  function place(action, x, y, z, angle) {
    pose = action;
    root.position.set(x, y, z);
    base = root.rotation.y = angle;
    standing.visible = action === 'stand' || action === 'snow';
    sitting.visible = !standing.visible;
    fishing.root.visible = action === 'fish';
    reading.visible = action === 'read';
  }
  function update(t, dt, reduce) {
    const breathe = reduce ? 0 : Math.sin(t * 2.28);
    wave = Math.max(0, wave - dt);
    const hello = clamp(Math.min(1.94 - wave, wave) * 3.68, 0, 1);
    head.rotation.y = pose === 'read' ? 0.094 : 0.121;
    head.rotation.y += hello * -base * 0.59 + breathe * 0.043;
    head.rotation.x = (pose === 'read' ? 0.091 : 0.062) * (1 - hello) + breathe * 0.028;
    body.position.y = 0.007 * breathe;
    body.rotation.x = (pose === 'read' ? 0.018 : 0.023) * (1 - hello);
    gaze.scale.y = Math.sin(t * 1.633) > 0.997 && !reduce ? 0.15 : 1;
    tail.rotation.x = 0.1 + 0.137 * breathe;
    tail.rotation.z = reduce ? 0 : 0.067 * Math.sin(t * 1.71);
    const gesture = pose === 'read' ? -0.631 : pose === 'fish' ? -0.212 : 0.824;
    arms[1].rotation.set(gesture, pose === 'fish' ? -0.21 : -0.23, 0.061);
    arms[0].rotation.set(
      gesture * (1 - hello) - hello * 0.28,
      0.19,
      -0.033 - hello * (2.197 + (reduce ? 0 : 0.327 * Math.sin(t * 13))),
    );
  }
  function cast(phase, t, reduce) {
    if (pose !== 'fish') return;
    const inWater = phase === null || phase === 'wait' || phase === 'bite';
    const lift = phase === 'bite' ? 0.089 : 0;
    const bob = reduce ? 0 : 0.011 * Math.sin(t * (lift ? 16 : 2.45));
    fishing.setDepth((inWater ? -0.571 - lift : 0.557) + bob);
    const label = phase === null ? '河边垂钓' : inWater ? '提竿' : '抛竿';
    for (const part of fishing.targets) part.userData.label = label;
  }
  return {
    root,
    hit,
    place,
    update,
    cast,
    rod: fishing,
    greet() {
      wave = 1.94;
    },
  };
}
