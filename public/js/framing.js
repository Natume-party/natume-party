import * as THREE from '../vendor/three.module.js';
import { vec, ease, clamp, lerp } from './blocks.js';
import { FIELD, HOUSE, GROUND, TREE } from './layout.js';

export function frameFor(view, w, h) {
  const a = w / h;
  const narrow = a < 0.82;
  if (view === 'room')
    return {
      at: vec(-0.017, narrow ? 1.523 : 1.624, -0.476),
      eye: vec(0, 1.974, narrow ? 6.381 : 7.53),
      fov: clamp((2 * Math.atan(0.46 / Math.max(a, 0.676)) * 180) / Math.PI, 34.25, 68.6),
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
  if (view === 'courtyard')
    return {
      at: vec(-2.702, 0.524, -10.694),
      eye: vec(2.813, 31.624, 13.663),
      fov: clamp((2 * Math.atan(0.438 / a) * 180) / Math.PI, 51.08 + 7.6 * clamp((650 - h) / 280, 0, 1), 104),
    };
  if (view === 'aqueduct') {
    return {
      at: vec(7.25, 7.78, -40.48),
      eye: vec(11.317, 3.414, -16.66),
      fov: clamp((2 * Math.atan(0.551 / a) * 180) / Math.PI, 50, 81),
    };
  }
  const portrait = ease(clamp((1.26 - a) / 0.78, 0, 1));
  const halfWidth = lerp(0.613, 0.529, portrait);
  const halfHeight = Math.max(halfWidth / a, 0.309 / Math.max(0.53, 1 - 136 / h));
  const fov = clamp((2 * Math.atan(halfHeight) * 180) / Math.PI, 39.4, 112);
  const lift = clamp((920 - h) / 460, 0, 1) * (1 - portrait);
  return {
    at: vec(lerp(0.156, -0.156, portrait), lerp(2.966, 2.489, portrait) - lift * 0.52, -3.36),
    eye: vec(lerp(0.288, -0.149, portrait), lerp(4.312, 6.122, portrait), lerp(13.1, 13.96, portrait)),
    fov,
  };
}

const protectedHouse = new THREE.Box3(vec(-4.28, -0.67, -4.16), vec(2.874, 4.792, 0.762));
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
  function constrain(eye, dt) {
    raw.copy(eye);
    local
      .copy(eye)
      .addScaledVector(offset, Math.exp(-dt * 12))
      .sub(origin)
      .applyAxisAngle(up, -HOUSE.angle);
    if (protectedHouse.containsPoint(local)) {
      let normal = 'x',
        boundary = 0,
        nearest = Infinity;
      for (const axis of axes)
        for (const side of [-1, 1]) {
          const face = side === 1 ? protectedHouse.max[axis] : protectedHouse.min[axis];
          const from = side * (last[axis] - face);
          const penetration = side * (face - local[axis]);
          const rank = fresh ? penetration : from >= 0 ? from / (from + penetration) : Infinity;
          if (rank < nearest) {
            normal = axis;
            boundary = face + side * 0.021;
            nearest = rank;
          }
        }
      if (Number.isFinite(nearest)) local[normal] = boundary;
      else local.z = protectedHouse.max.z + 0.02;
    }
    eye.copy(local).applyAxisAngle(up, HOUSE.angle).add(origin);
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
    last.copy(eye).sub(origin).applyAxisAngle(up, -HOUSE.angle);
    fresh = false;
  }
  return { reset, constrain };
}

export function allowPan(eye, focus) {
  const x = clamp(focus.x, -14.22, 9.37),
    z = clamp(focus.z, -30.96, 4.26);
  eye.x += x - focus.x;
  eye.z += z - focus.z;
  focus.x = x;
  focus.z = z;
}
