import { vec, ease, clamp } from './blocks.js';
import { FIELD } from './world.js';

export function frameFor(view, w, h) {
  const a = w / h;
  const narrow = a < 0.82;
  if (view === 'room')
    return {
      at: vec(-0.017, narrow ? 1.523 : 1.624, -0.476),
      eye: vec(0, 1.974, narrow ? 6.381 : 7.53),
      fov: clamp((2 * Math.atan(0.433 / Math.max(a, 0.698)) * 180) / Math.PI, 31.7, 63.7),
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
      at: vec(FIELD.x, 0.962, FIELD.z),
      eye: vec(FIELD.x + 0.1, 4.116, -0.724),
      fov: clamp((2 * Math.atan(spread) * 180) / Math.PI, 38, 97),
      dx: (w - width) * 0.5,
      dy: below * 0.5,
    };
  }
  if (view === 'fishing')
    return { at: vec(-0.23, 0.85, 0.74), eye: vec(1.26, 2.293, 5.854), fov: narrow ? 64 : 32 };
  const fov = Math.max(32.2, (2 * Math.atan((narrow ? 0.392 : 0.47) / a) * 180) / Math.PI);
  return {
    at: vec(-0.043, narrow ? 1.18 : 1.961, -1.969),
    eye: vec(0, narrow ? 4.85 : 2.634, 10.64),
    fov: Math.min(94, fov),
  };
}

export function clearPolarAngle(theta, distance, desired) {
  const rise = ease(clamp((Math.abs(theta) - 0.181) / (theta < 0 ? 0.599 : 0.857), 0, 1));
  const high = ease(clamp((Math.abs(theta) - 1.048) / 0.794, 0, 1));
  const zoom = ease(clamp((distance - 12.81) / 4.26, 0, 1));
  const clearance = Math.max(0.671 * zoom, 0.752 * rise + 0.334 * high);
  return Math.min(Math.PI / 2 - clearance, desired);
}
