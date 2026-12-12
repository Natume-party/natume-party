import * as THREE from '../vendor/three.module.js';
import { vec, ease, clamp, lerp } from './blocks.js';
import { FIELD, HOUSE, GROUND, TREE, PAVILION } from './layout.js';

export function frameFor(view, w, h) {
  const a = w / h;
  const narrow = a < 0.82;
  if (view === 'room')
    return {
      at: vec(narrow ? -0.288 : -0.017, narrow ? 1.59 : 1.624, -0.476),
      eye: vec(0, 1.974, narrow ? 6.573 : 7.53),
      fov: clamp((2 * Math.atan((narrow ? 0.371 : 0.46) / a) * 180) / Math.PI, 34.25, 89),
    };
  if (view === 'garden') {
    const side = w > 540 && a >= 1.02;
    const compact = h < 645;
    const panelWidth = compact ? Math.min(320, Math.max(274, w * 0.365)) : 348;
    const below = side ? 0 : compact ? 207 : 282;
    const width = w - (side ? panelWidth + 30 : 0);
    const height = Math.max(165, h - below - (compact ? 117 : 146));
    const spread = Math.max((0.386 * h) / width, (0.282 * h) / height);
    return {
      at: vec(FIELD.x, 1.109, FIELD.z),
      eye: vec(FIELD.x + 0.18, 1.109 + 3.154 * FIELD.scale, FIELD.z + 3.672 * FIELD.scale),
      fov: clamp((2 * Math.atan(spread) * 180) / Math.PI, 38, 97),
      dx: (w - width) * 0.5,
      dy: below * 0.5,
    };
  }
  if (view === 'fishing')
    return { at: vec(-0.23, 0.85, 0.74), eye: vec(1.26, 2.293, 5.854), fov: narrow ? 64 : 32 };
  if (view === 'backyard')
    return {
      at: vec(-4.812, 1.247, -23.771),
      eye: vec(1.727, narrow ? 6.879 : 5.474, -13.391),
      fov: clamp((2 * Math.atan(0.732 / a) * 180) / Math.PI, 51.8, 127.4),
    };
  if (view === 'courtyard') {
    if (a >= 2.02 || (a >= 1.58 && w > 540 && h <= 550)) {
      const at = vec(-3.98, 0.5, -13.37);
      return { at, eye: at.clone().add(vec(25.528, 29.2, 4.936)), fov: clamp(48 + (390 - h) * 0.061, 46, 56) };
    }
    const controlsHeight = w <= 540 ? 141 : h <= 510 ? 73 : 91;
    const halfHeight = Math.max(0.442 / a, 0.3824 / Math.max(0.33, 1 - (2 * controlsHeight) / h));
    return {
      at: vec(-3.584, 0.524, -11.892),
      eye: vec(2.105, 33.578, 13.695),
      fov: clamp((2 * Math.atan(halfHeight) * 180) / Math.PI, 51.08, 104),
    };
  }
  if (view === 'aqueduct') {
    return {
      at: vec(7.25, 7.78, -40.48),
      eye: vec(11.317, 3.414, -16.66),
      fov: clamp((2 * Math.atan(0.551 / a) * 180) / Math.PI, 50, 81),
    };
  }
  const portrait = ease(clamp((1.26 - a) / 0.78, 0, 1));
  const halfWidth = lerp(0.59, 0.505, portrait);
  const halfHeight = Math.max(halfWidth / a, 0.309 / Math.max(0.53, 1 - 136 / h));
  const fov = clamp((2 * Math.atan(halfHeight) * 180) / Math.PI, 39.4, 112);
  const lift = clamp((920 - h) / 460, 0, 1) * (1 - portrait);
  return {
    at: vec(lerp(-0.18, -0.383, portrait), lerp(2.783, 2.13, portrait) - lift * 0.46, -5.71),
    eye: vec(lerp(0.377, -0.221, portrait), lerp(5.149, 6.824, portrait), lerp(14.338, 15.13, portrait)),
    fov,
  };
}

const protectedHouse = new THREE.Box3(vec(-4.28, -0.67, -4.16), vec(2.874, 4.792, 0.762));
const pavilionRoof = new THREE.Box3(
  vec(PAVILION.x - 2.34, GROUND + 2.284, PAVILION.z - 2.34),
  vec(PAVILION.x + 2.34, GROUND + 4.346, PAVILION.z + 2.34),
);
const up = vec(0, 1, 0),
  origin = vec(HOUSE.x, GROUND, HOUSE.z);
const axes = ['x', 'z', 'y'];
const walls = [
  new THREE.Box3(vec(-2.38, 0, -3.568), vec(2.38, 2.68, 0)),
  new THREE.Box3(vec(-3.96, 0, -3.42), vec(-2.4, 2.085, -0.76)),
  new THREE.Box3(vec(-2.38, 2.68, -2.8), vec(2.38, 3.47, -0.74)),
];
const sight = new THREE.Ray(),
  entry = vec(0, 0, 0);
export function obscuredByHouse(eye, point) {
  sight.origin.copy(eye).sub(origin).applyAxisAngle(up, -HOUSE.angle);
  sight.direction.subVectors(point, eye).applyAxisAngle(up, -HOUSE.angle).normalize();
  const range = eye.distanceToSquared(point);
  return walls.some((box) => sight.intersectBox(box, entry) && entry.distanceToSquared(sight.origin) < range);
}

export function cameraGuard(sample) {
  const last = vec(0, 0, 0),
    local = vec(0, 0, 0),
    offset = vec(0, 0, 0),
    raw = vec(0, 0, 0);
  let fresh = true;
  function reset() {
    fresh = true;
    offset.set(0, 0, 0);
  }
  function avoidBox(pos, previous, box) {
    if (box.containsPoint(pos)) {
      let normal = 'x',
        boundary = 0,
        nearest = Infinity;
      for (const axis of axes)
        for (const side of [-1, 1]) {
          const face = side === 1 ? box.max[axis] : box.min[axis];
          const from = side * (previous[axis] - face);
          const penetration = side * (face - pos[axis]);
          const rank = fresh ? penetration : from >= 0 ? from / (from + penetration) : Infinity;
          if (rank < nearest) {
            normal = axis;
            boundary = face + side * 0.021;
            nearest = rank;
          }
        }
      if (Number.isFinite(nearest)) pos[normal] = boundary;
      else pos.z = box.max.z + 0.02;
    }
  }
  const lastEye = vec(0, 0, 0);
  function constrain(eye, dt) {
    raw.copy(eye);
    local
      .copy(eye)
      .addScaledVector(offset, Math.exp(-dt * 12))
      .sub(origin)
      .applyAxisAngle(up, -HOUSE.angle);
    avoidBox(local, last, protectedHouse);
    eye.copy(local).applyAxisAngle(up, HOUSE.angle).add(origin);
    avoidBox(eye, lastEye, pavilionRoof);
    const dx = eye.x - TREE.x,
      dz = eye.z - TREE.z,
      r = Math.hypot(dx, dz);
    if (eye.y < 3.32 && r < 0.651) {
      eye.x = TREE.x + 0.651 * (r ? dx / r : 1);
      eye.z = TREE.z + 0.651 * (r ? dz / r : 0);
    }
    const { y } = sample(clamp(eye.x, -63, 63), clamp(eye.z, -63, 63));
    eye.y = Math.max(eye.y, y + 0.826, 1.086);
    offset.copy(eye).sub(raw);
    lastEye.copy(eye);
    last.copy(eye).sub(origin).applyAxisAngle(up, -HOUSE.angle);
    fresh = false;
  }
  return { reset, constrain };
}

export function allowPan(eye, focus) {
  const x = clamp(focus.x, -16.17, 9.37),
    z = clamp(focus.z, -33.28, 4.26);
  eye.x += x - focus.x;
  eye.z += z - focus.z;
  focus.x = x;
  focus.z = z;
}
