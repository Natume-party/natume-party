import { pick, tint, vec, TAU } from './blocks.js';

const colors = [0x54824a, 0x7ba051, 0x87a453, 0x618948, 0x476d49];

export function bamboo(stalks, foliage, x, y, z, height, scale, rng) {
  const count = Math.ceil(height / (0.417 * scale));
  const drift = (rng() - 0.5) * 0.248;
  const forward = (rng() - 0.5) * 0.121;
  const phase = rng() * TAU;
  const point = (t) => vec(x + drift * t * height, y + t * height, z + forward * t * height);
  let base = point(0);
  for (let i = 1; i <= count; i++) {
    const t = i / count,
      top = point(t);
    const width = scale * (0.092 - 0.043 * t);
    stalks.beam(base, top, width, width, tint(0x729051, 0.61 + 0.64 * t));
    stalks.add(top.x, top.y, top.z, width * 1.21, 0.028 * scale, width * 1.21, 0xa4b372, forward, 0, -drift);
    base = top;
    if (t < 0.36 || (i < count && rng() < 0.39)) continue;
    const angle = phase + i * 2.68;
    const arm = scale * (0.372 + rng() * 0.488) * (1.16 - t * 0.364);
    const tip = top.clone().add(vec(arm * Math.cos(angle), arm * 0.38, arm * Math.sin(angle)));
    foliage.stem(top, tip, scale * 0.027, scale * 0.008, 0x76894d);
    for (let k = 0; k < 3; k++) {
      const a = angle + (k === 2 ? 0 : k === 0 ? 1.072 : -1.02);
      const start = top.clone().lerp(tip, 0.4 + k * 0.3);
      const end = start.clone().add(vec(0.193 * Math.cos(a), 0.126, 0.193 * Math.sin(a)).multiplyScalar(scale));
      foliage.stem(start, end, scale * 0.016, scale * 0.006, 0x769557);
      const length = scale * (0.346 + 0.189 * rng());
      const shade = pick(rng, colors);
      for (let j = -1; j <= 1; j++) {
        const b = a + j * (0.43 + rng() * 0.54);
        const p = j ? start.clone().lerp(end, 0.6) : end;
        const s = j ? length * 0.797 : length;
        foliage.leaf(
          p.x,
          p.y,
          p.z,
          b,
          s * 0.78,
          s * (0.143 - rng() * 0.935),
          s * 0.235,
          s * 0.148,
          tint(shade, 0.84 + 0.36 * rng()),
        );
      }
    }
  }
}

export function clearView(mesh) {
  const original = mesh.material;
  mesh.material = original.clone();
  mesh.material.onBeforeCompile = (shader) => {
    original.onBeforeCompile(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphatest_fragment>',
      `
      float proximity=length(vViewPosition);
      if(proximity < 2.65) {
        float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(dither > smoothstep(.86,2.65,proximity))discard;
      }
      #include <alphatest_fragment>
    `,
    );
  };
}
