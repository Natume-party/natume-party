import { FIELD } from './layout.js';
import { onPath } from './walks.js';
import * as THREE from '../vendor/three.module.js';
import { Blocks, group, random, vec, tint, target, TAU, halo } from './blocks.js';
import { shore, tributary } from './valley.js';

const concrete = 0xa5aaa5,
  ash = 0x6e7a7b,
  dark = 0x24373e,
  metal = 0x46565e,
  brass = 0xb08347;
const rippleLevel = 0.085;
function flowUniforms() {
  return { time: { value: 0 }, light: { value: 1 }, rain: { value: 0 }, frozen: { value: 0 } };
}
function curtain(parent, uniforms, x, y, z, width, run) {
  const geometry = new THREE.PlaneGeometry(1, 1, 27, 14);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 pos;
      uniform float time,rain,frozen;
      void main(){
        pos=uv;
        float f=1.-uv.y;
        float t=time*(1.-frozen);
        vec3 p=position;
        p.z=sqrt(f)*(1.+rain*.16)+(.012+f*.066)*sin(uv.x*31.+f*32.-t*8.);
        p.x+=f*(uv.x-.5)*.15+f*.009*sin(t*4.+uv.y*18.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec2 pos;
      uniform float time,rain,light,frozen;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*.107);q+=dot(q,q.yzx+31.9);return fract((q.x+q.y)*q.z);
      }
      float n(vec2 p){
        vec2 f=fract(p),i=floor(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float t=time*(1.-frozen);
        float u=pos.x;
        float fall=sqrt(1.-pos.y);
        float stream=n(vec2(u*25.,1.+t*.51));
        float streak=n(vec2(u*96.,fall*4.-t*8.));
        float flow=n(vec2(u*37.,fall*8.-t*13.));
        float foam=pow(fall,4.8)*.65+streak*.26+stream*.31+flow*.22;
        vec3 col=mix(vec3(.071,.173,.217),vec3(.884,.961,.948),clamp(foam,0.,1.));
        col=mix(col,vec3(.664,.777,.8),frozen*.56);
        float edge=smoothstep(.003,.063,min(u,1.-u));
        gl_FragColor=vec4(col*light,clamp(.11+stream*.63+streak*.42+rain*.15+frozen*.24,0.,1.)*edge);
        #include <colorspace_fragment>
      }`,
  });
  mat.forceSinglePass = true;
  const sheet = new THREE.Mesh(geometry, mat);
  sheet.position.set(x, (y + rippleLevel) / 2, z);
  sheet.scale.set(width, y - rippleLevel, run);
  sheet.renderOrder = 5;
  parent.add(sheet);
  return sheet;
}
function foam(parent, uniforms, x, z, w, d) {
  const geometry = new THREE.PlaneGeometry(w, d);
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 q;
      void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 q;
      uniform float time,light,frozen;
      void main(){
        float t=time*(1.-frozen);
        float r=length(q);
        float v=fract(3.65*r-t*1.143+.018*sin(q.x*15.+t));
        float rings=(1.-smoothstep(.01,.061,v))*(1.-r);
        float swirl=.42+.17*cos(q.y*126.+t*3.)+.144*sin(q.x*93.+t*7.);
        float s=(1.-smoothstep(.06,.56,r))*swirl;
        gl_FragColor=vec4(vec3(.836,.957,.919)*light,max(0.,rings+s)*(1.-frozen*.81));
        #include <colorspace_fragment>
      }`,
  });
  const splash = new THREE.Mesh(geometry, material);
  splash.rotation.x = -Math.PI / 2;
  splash.position.set(x, rippleLevel + 0.016, z);
  splash.renderOrder = 6;
  parent.add(splash);
}
function spray(parent, uniforms, n, x, y, z, sx, sy, sz) {
  const rng = random(n + 927);
  const seeds = new Float32Array(n * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = rng();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const m = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying float fade;
      uniform float time,frozen;
      void main(){
        float age=fract(position.x+time*(.7+position.y*.391));
        vec3 p=vec3(position.y-.5,4.*age*(1.-age)*(.066+.43*position.z),age*(position.z-.181));
        vec4 v=modelViewMatrix*vec4(p,1.);
        fade=(1.-frozen)*(1.-age)*.5;
        gl_PointSize=clamp(3.58*length(modelMatrix[0].xyz)/-v.z*17.,1.,14.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying float fade;uniform float light;
      void main(){
        float radius=length(gl_PointCoord-.5);
        gl_FragColor=vec4(vec3(.8,.929,.934)*light,fade*(1.-smoothstep(.042,.51,radius)));
        #include <colorspace_fragment>
      }`,
  });
  const particles = new THREE.Points(g, m);
  particles.renderOrder = 7;
  particles.position.set(x, y, z);
  particles.scale.set(sx, sy, sz);
  particles.frustumCulled = false;
  parent.add(particles);
}

function walk(scene, lights) {
  const walkway = new Blocks();
  const edge = (z) => {
    let x = 21.704;
    for (let step = 0; step < 6; step++) x -= tributary(x, z);
    return x;
  };
  const path = (i, offset) => {
    const z = -37.665 + i * 0.66;
    return vec(edge(z) - 0.493 + offset, 1.66 + i * 0.026, z);
  };
  const h = 0.437;
  for (let i = 0; i <= 26; i++) {
    const p = path(i, 0);
    if (i < 26) {
      const q = path(i + 1, 0),
        angle = Math.atan2(q.x - p.x, q.z - p.z);
      walkway.add((q.x + p.x) / 2, p.y, (q.z + p.z) / 2, 1.027, 0.091, p.distanceTo(q) + 0.057, metal, 0, angle);
      for (const s of [-1, 1]) {
        for (const offset of [0.223, 0.433]) {
          const start = path(i, s * 0.472),
            end = path(i + 1, s * 0.472);
          start.y += offset;
          end.y += offset;
          walkway.beam(start, end, 0.029, 0.036, offset > 0.3 ? brass : metal);
        }
      }
      for (const [pos, r, paint] of [
        [0.238, 0.222, 0x78482d],
        [-0.14, 0.122, metal],
        [-0.413, 0.103, ash],
      ]) {
        const from = path(i, pos),
          to = path(i + 1, pos);
        from.y -= 0.231;
        to.y -= 0.231;
        walkway.beam(from, to, r, r, paint);
        walkway.add(from.x, from.y, from.z, r + 0.028, r + 0.028, 0.063, i % 2 ? metal : brass, 0, angle);
      }
    }
    for (const side of [-1, 1]) walkway.add(p.x + 0.472 * side, p.y + h / 2, p.z, 0.043, h, 0.04, metal);
    if (i % 3) continue;
    walkway.add(p.x, p.y - 0.374, p.z, 1.375, 0.104, 0.158, dark);
    walkway.add(p.x + 0.17, p.y * 0.5 - 0.63, p.z, 0.188, p.y + 1.334, 0.199, ash);
    walkway.beam(vec(p.x + 0.17, 0.386, p.z), vec(p.x - 0.551, p.y - 0.392, p.z), 0.074, 0.074, metal);
    if (i % 6) continue;
    const px = p.x + 0.351;
    walkway.add(px, p.y + 0.804, p.z, 0.041, 1.61, 0.041, dark);
    walkway.add(px - 0.135, p.y + 1.619, p.z, 0.334, 0.057, 0.135, metal);
    lights.add(px - 0.149, p.y + 1.571, p.z, 0.215, 0.041, 0.096, 0xffc780);
  }
  const quay = path(26, 0);
  const px = quay.x + 0.39,
    pz = quay.z + 0.809,
    y = quay.y;
  walkway.add(px, y - 0.087, pz, 2.013, 0.197, 1.756, ash);
  for (const side of [-1, 1])
    for (const other of [-1, 1]) {
      walkway.add(px + side * 0.831, (y - 0.444) * 0.5, pz + other * 0.691, 0.213, y + 0.664, 0.205, concrete);
      walkway.add(px + side * 0.813, y + 0.49, pz + other * 0.737, 0.042, 1.089, 0.051, metal);
    }
  walkway.add(px, y + 1.107, pz, 2.11, 0.12, 1.883, metal);
  walkway.add(px + 0.14, y + 0.437, pz + 0.115, 1.055, 0.921, 0.899, ash);
  for (const s of [-1, 1]) {
    walkway.add(px + 0.14, y + 0.665, pz + 0.115 + s * 0.455, 0.937, 0.308, 0.058, dark);
    lights.add(px + 0.14, y + 0.712, pz + 0.115 + s * 0.493, 0.777, 0.134, 0.043, 0xddac6c);
  }
  for (let k = 0; k < 10; k++)
    walkway.add(px + 1.078 + k * 0.184, y - 0.139 * k, pz, 0.221, 0.146, 0.821, concrete);
  const from = path(0, 0);
  walkway.beam(from, vec(11.473, 1.661, -37.509), 0.087, 0.927, metal);
  walkway.build(scene, undefined, false);
}
function outlet(scene, uniforms) {
  const works = group(scene, 7.826, 0, -39.314);
  works.rotation.y = -0.17;
  const stone = new Blocks(),
    beacons = new Blocks(),
    rng = random(3944);
  const glow = [],
    gates = [];
  stone.add(0, 1.137, -0.61, 9.119, 4.402, 1.562, ash);
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.697;
    stone.add(x, 1.893, 0.198, 1.557, 3.787, 0.205, dark);
    for (let j = 0; j < 9; j++) stone.add(x, 2.467 + j * 0.174, 0.288, 1.532, 0.114, 0.098, metal);
    stone.add(x, 2.581, 0.464, 1.421, 0.164, 0.493, ash);
    stone.add(x, 2.702, 0.647, 1.427, 0.087, 0.121, concrete);
    curtain(works, uniforms, x, 2.77, 0.639, 1.519, 0.898);
    foam(works, uniforms, x, 1.673, 3.61, 4.237);
    spray(works, uniforms, 151 + i, x, 0.091, 1.508, 1.512, 1.104, 1.275);
  }
  for (let j = -1; j <= 2; j++) {
    const x = (j - 0.5) * 1.697;
    stone.add(x, 1.884, 0.609, 0.273, 4.454, 0.913, concrete);
    stone.add(x, 3.376, 1.093, 0.19, 1.136, 0.083, metal);
    stone.add(x, 3.214, 1.155, 0.057, 1.001, 0.049, brass);
    stone.add(x, 1.043, 1.441, 0.332, 2.831, 0.442, ash, 0.368);
  }
  for (const s of [-1, 1]) {
    const x = s * 3.522;
    stone.add(x, 2.631, -0.29, 1.764, 6.087, 2.372, concrete);
    stone.add(x, 3.238, 0.937, 1.312, 4.29, 0.139, 0x394549);
    for (let k = 0; k < 8; k++)
      stone.add(x + (k - 3.5) * 0.159, 3.208, 1.032, 0.065, 4.391, 0.169, tint(metal, rng() * 0.388 + 0.82));
    for (const offset of [-1, 1]) {
      stone.add(x + 0.628 * offset, 3.116, 1.118, 0.118, 5.015, 0.263, brass);
      for (let k = 0; k < 8; k++)
        stone.add(x + 0.628 * offset, 0.756 + k * 0.665, 1.129, 0.169, 0.056, 0.312, metal);
    }
    stone.add(x, 5.743, -0.27, 1.976, 0.227, 2.57, ash);
    for (let k = 0; k < 15; k++) {
      stone.add(x + s * (0.246 + 0.25 * k), 5.162 - 0.146 * k, 0.295, 0.258, 0.115, 1.128, concrete);
      stone.add(x + s * (0.246 + 0.25 * k), 5.498 - 0.146 * k, 0.849, 0.042, 0.599, 0.043, dark);
    }
    stone.beam(vec(x + 0.13 * s, 5.82, 0.85), vec(x + 3.88 * s, 3.63, 0.85), 0.062, 0.066, metal);
    stone.add(x, 5.924, 0.816, 1.77, 0.103, 0.122, metal);
    beacons.add(x, 5.788, 1.022, 0.968, 0.085, 0.038, 0xffb453);
    glow.push(halo(works, x, 5.744, 1.145, 0xffb14e, 1.616));
    const lamp = new THREE.PointLight(0xffbf73, 0, 7.11, 1.92);
    lamp.position.set(x * 0.82, 4.963, 1.986);
    works.add(lamp);
    gates.push(lamp);
  }
  stone.add(0, 4.207, 0.491, 5.429, 0.299, 1.838, concrete);
  stone.add(0, 4.12, 1.437, 5.471, 0.114, 0.096, brass);
  for (let i = -9; i <= 9; i++) {
    stone.add(i * 0.292, 4.584, 1.329, 0.026, 0.559, 0.026, metal);
    stone.add(i * 0.292, 4.748, -0.587, 0.061, 0.849, 0.046, dark);
  }
  stone.add(0, 4.858, 1.329, 5.316, 0.035, 0.036, metal);
  stone.add(0, 4.66, 1.329, 5.316, 0.039, 0.035, metal);
  stone.add(0, 4.801, -0.621, 5.342, 0.796, 0.047, 0x506263);
  stone.add(0, 5.252, -0.394, 5.391, 0.142, 0.632, metal);
  const lightRow = new Blocks();
  walk(scene, lightRow);
  const safetyLights = lightRow.build(scene, new THREE.MeshBasicMaterial(), false);
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.697;
    stone.add(x, 3.614, 0.412, 0.527, 0.416, 0.173, 0x26343a);
    for (let digit = 0; digit <= 1; digit++) {
      const val = digit ? i + 2 : 0;
      const c = x - 0.113 + digit * 0.216;
      for (const [dx, dy, w, h] of [
        [0, 0.142, 0.152, 0.026],
        [0, 0, 0.152, 0.024],
        [0, -0.142, 0.152, 0.026],
        [-0.073, 0.068, 0.025, 0.126],
        [0.073, 0.068, 0.025, 0.126],
        [-0.073, -0.068, 0.025, 0.126],
        [0.073, -0.068, 0.025, 0.126],
      ].filter((_, k) =>
        [
          [0, 2, 3, 4, 5, 6],
          [4, 6],
          [0, 1, 2, 4, 5],
          [0, 1, 2, 4, 6],
        ][val].includes(k),
      )) {
        stone.add(c + dx, 3.614 + dy, 0.506, w, h, 0.018, 0xe7dfc9);
      }
    }
    stone.add(x, 3.934, 0.465, 0.567, 0.049, 0.228, dark);
    beacons.add(x, 3.891, 0.491, 0.418, 0.024, 0.093, 0xffce81);
  }
  for (const side of [-1, 1]) {
    const x = 3.51 * side;
    for (const q of [-1, 1]) {
      stone.add(x + q * 0.727, 5.991, 0.84, 0.037, 0.637, 0.037, metal);
      stone.add(x + q * 0.832, 2.749, 1.172, 0.057, 5.74, 0.1, dark);
    }
    stone.add(x, 6.282, 0.84, 1.458, 0.042, 0.048, metal);
    for (let i = 0; i < 5; i++) stone.add(x - 0.6 + i * 0.293, 6.058, 0.84, 0.025, 0.434, 0.029, metal);
    stone.add(x + side * 0.27, 6.48, -0.283, 0.097, 1.373, 0.087, metal);
    stone.add(x + side * 0.27, 7.17, -0.283, 0.381, 0.103, 0.094, dark);
  }
  stone.build(works, undefined, false);
  const lamps = beacons.build(works, new THREE.MeshBasicMaterial({ fog: false }), false);
  return (night) => {
    lamps.material.color.setScalar(1 + night);
    safetyLights.material.color.setScalar(0.72 + night * 0.794);
    glow.forEach((s) => (s.material.opacity = 0.153 + night * 0.333));
    gates.forEach((lamp) => (lamp.intensity = night * 13.6 + 0.539));
  };
}

function channel(scene, uniforms) {
  const b = new Blocks();
  const x = 1.536,
    z = shore(x) + 0.065;
  const run = 0.329;
  const fromX = FIELD.x + 0.197,
    fromZ = FIELD.z + 1.123 * FIELD.scale;
  const distance = Math.hypot(x - fromX, z - fromZ),
    angle = Math.atan2(x - fromX, z - fromZ);
  const count = Math.ceil(distance / 0.272),
    step = distance / count;
  for (let k = 0; k < count; k++) {
    const t = (k + 0.5) / count,
      px = fromX + t * (x - fromX),
      pz = fromZ + t * (z - fromZ);
    if (onPath(px, pz, 0.18)) b.add(px, 0.659, pz, 0.447, 0.051, step - 0.009, 0x918d81, 0, angle);
    b.add(px, 0.563, pz, 0.212, 0.076, step + 0.001, 0x605c50, 0, angle);
    b.add(px, 0.607, pz, 0.168, 0.016, step + 0.001, 0x69918d, 0, angle);
    for (const s of [-1, 1])
      b.add(
        px + 0.105 * s * Math.cos(angle),
        0.616,
        pz - 0.105 * s * Math.sin(angle),
        0.031,
        0.061,
        step - 0.002,
        0xa9a598,
        0,
        angle,
      );
  }
  for (const s of [-1, 1]) {
    b.add(x + s * 0.192, 0.282, z, 0.079, 0.556, 0.197, 0x939184);
    b.add(x + s * 0.193, 0.559, z, 0.123, 0.068, 0.244, 0xb1aaa0);
  }
  b.add(x, 0.532, z, 0.305, 0.203, 0.426, metal);
  b.add(x, 0.579, z + 0.215, 0.278, 0.072, 0.048, dark);
  b.add(x, 0.509, z + 0.133, 0.27, 0.038, 0.329, brass);
  for (const s of [-1, 1]) {
    b.add(x + s * 0.138, 0.569, z + 0.142, 0.026, 0.135, 0.306, brass);
    b.add(x + s * 0.127, 0.599, z - 0.02, 0.054, 0.189, 0.059, 0xab7e35);
    b.add(x + s * 0.126, 0.683, z - 0.021, 0.058, 0.053, 0.071, 0xe0be76);
  }
  b.add(x, 0.672, z - 0.015, 0.254, 0.039, 0.039, brass);
  b.add(x, 0.746, z - 0.015, 0.031, 0.15, 0.032, 0x554636);
  b.build(scene);
  const valve = group(scene, x, 0.809, z - 0.015);
  const wheel = new Blocks();
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12;
    wheel.add(0.108 * Math.cos(a), 0, 0.108 * Math.sin(a), 0.026, 0.025, 0.065, 0xb7813d, 0, -a);
    if (j % 3 === 0) wheel.add(0.058 * Math.cos(a), 0, 0.058 * Math.sin(a), 0.109, 0.016, 0.016, 0xb7813d, 0, -a);
  }
  wheel.build(valve);
  curtain(scene, uniforms, x, 0.545, z + 0.257, 0.178, run);
  foam(scene, uniforms, x, z + 0.581, 1.25, 1.181);
  spray(scene, uniforms, 29, x, 0.092, z + 0.546, 0.181, 0.229, 0.288);
  const hit = target(scene, 'irrigate', '去菜园浇水', x, 0.661, z + 0.124, 0.486, 0.543, 0.466);
  return { valve, hit };
}

export function waterworks(scene) {
  const uniforms = flowUniforms();
  const lamps = outlet(scene, uniforms);
  const { valve, hit } = channel(scene, uniforms);
  function update(state, t, night) {
    uniforms.time.value = t;
    uniforms.light.value = (1 - night * 0.858) * (state.rain ? 0.742 : 1);
    uniforms.rain.value = Number(state.rain);
    uniforms.frozen.value = Number(state.season === 'winter');
    if (!state.reduce && state.garden.beds.some((b) => b?.watered && Date.now() - b.watered < 1800))
      valve.rotation.y = t * 3.943;
    lamps(night);
  }
  return { update, hit };
}
