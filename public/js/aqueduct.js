import * as THREE from '../vendor/three.module.js';
import { Blocks, vec, random, tint, target } from './blocks.js';

export const LEDGE = 13.084;
export const route = (x) => -44.6 + 0.537 * x + 0.0024 * x * x;
export const piers = [-56, -44.4, -32.8, -21.2, -9.6, 2, 13.6, 25.2, 36.8, 48.4, 60];

function finish(uniforms) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexColors: true,
    vertexShader: `
      varying vec3 p,base,n;
      void main(){
        mat4 model=modelMatrix*instanceMatrix;
        vec4 v=model*vec4(position,1.);
        p=v.xyz;
        n=normalize(mat3(model)*normal);
        base=color*instanceColor;
        gl_Position=projectionMatrix*viewMatrix*v;
      }`,
    fragmentShader: `
      varying vec3 p,base,n;
      uniform vec3 haze,sun;
      uniform float night,rain,clock,snow;
      float random(vec2 q){
        vec3 p=fract(q.xyx*.1431);p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float noise(vec2 q){
        vec2 f=fract(q);vec2 k=f*f*(3.-2.*f);vec2 a=floor(q);
        return mix(mix(random(a),random(a+vec2(1.,0.)),k.x),mix(random(a+vec2(0.,1.)),random(a+1.),k.x),k.y);
      }
      void main(){
        float d=distance(p,cameraPosition);
        float side=abs(n.x)>.76?p.z:p.x;
        float weather=noise(vec2(side*9.31,p.y*.217));
        float stain=noise(vec2(side*.89,p.y*.24))+weather*.32;
        vec2 plate=vec2(side*.947+p.z*.093,p.y*.826);
        vec2 seams=abs(fract(plate)-.5);
        float joint=1.-smoothstep(.463,.499,max(seams.x,seams.y));
        float mark=step(.051,distance(seams,vec2(.383)));
        float trace=1.-.251*(1.-joint)-.215*(1.-mark);
        float grain=noise(vec2(side+p.z*.337,p.y)*41.25);
        vec3 finish=mix(base,vec3(.84,.86,.87),snow*.67*max(0.,n.y));
        float diffuse=clamp(dot(n,sun),0.,1.);
        vec3 dayTint=mix(vec3(.39,.46,.53),vec3(.96,1.,1.04),n.y*.5+.5);
        vec3 light=dayTint*.79+vec3(1.,.84,.62)*diffuse*(1.23-rain*.96);
        vec3 col=finish*light*(.597+.256*stain+.218*weather+.134*grain)*mix(1.,trace,1.-smoothstep(11.,53.,d));
        float occlusion=1.-.34*smoothstep(11.1,12.36,p.y)*(1.-smoothstep(12.07,12.61,p.y));
        col*=occlusion;
        col+=vec3(.21,.142,.054)*pow(diffuse,2.)*(1.-night)*(.31+.4*grain);
        col*=mix(vec3(1.),vec3(.082,.146,.26),night);
        float deck=smoothstep(6.8,13.6,p.y);
        float silhouette=1.-smoothstep(32.,94.,d);
        float wind=noise(vec2(p.x*.125-clock*.018,p.y*.8));
        float clouds=1.-smoothstep(.13,1.3,abs(p.y-(6.9+sin(p.x*.23)*.82+wind*.84)));
        float fog=clamp(.158+(1.-silhouette)*.516+(1.-deck)*.319+clouds*(.156+.121*rain)+rain*.154,.0,.918);
        fog*=smoothstep(6.,43.,d);
        vec3 sky=haze*(.682+wind*.092+.124*clouds);
        col=mix(col,sky,fog);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

const concrete = 0xb3b2a5,
  topStone = 0xc4c5b9,
  rail = 0x354548,
  steel = 0x45575c,
  shadow = 0x313c3c;
const pipe = 0x7d6c59,
  ochre = 0xb5803e;
function tower(b, lamp, x, i) {
  const a = -Math.atan(0.537 + 0.0048 * x),
    z = route(x);
  const add = (u, y, v, w, h, d, c) =>
    b.add(x + u * Math.cos(a) + v * Math.sin(a), y, z - u * Math.sin(a) + v * Math.cos(a), w, h, d, c, 0, a);
  const portal = i === 5 || i === 6;
  const w = portal ? 1.79 : 1.36;
  add(0, 3.94, 0, w + 0.3, 12.44, 2.959, 0x818b8b);
  add(0, 10.854, 0, w + 0.461, 2.45, 3.119, concrete);
  for (const side of [-1, 1]) {
    const sideW = w * 0.489;
    add(side * sideW, 5.09, 0, 0.336, 14.693, 3.197, concrete);
    add(side * (sideW + 0.126), 7.986, 1.602, 0.143, 8.47, 0.122, topStone);
    add(side * (sideW - 0.218), 7.492, 1.529, 0.084, 9.168, 0.088, steel);
    add(side * (sideW + 0.182), 10.943, 0, 0.163, 1.216, 3.52, 0x626e6d);
  }
  add(0, 7.09, 1.514, w * 0.634, 9.273, 0.153, 0x536367);
  for (let k = -2; k <= 2; k++) add(k * 0.138, 7.54, 1.598, 0.056, 8.555, 0.149, k % 2 ? shadow : steel);
  for (let j = 0; j < 3; j++) {
    const y = 5.66 + j * 2.096;
    add(0, y, 0, w + 0.534, 0.158, 3.433, 0x63716e);
    add(0, y + 0.132, 1.72, w + 0.314, 0.034, 0.043, steel);
    for (let col = -2; col < 3; col++) add(col * 0.286, y + 0.104, 1.716, 0.027, 0.246, 0.036, steel);
  }
  add(0, 11.896, 0, w + 0.985, 0.443, 3.592, 0x626d6c);
  add(0, 12.161, 0, w + 1.221, 0.17, 3.756, topStone);
  for (const side of [-1, 1]) {
    const px = x + side * 0.718;
    b.beam(vec(px, 9.36, route(px)), vec(x + side * 2.981, 12.057, route(x + side * 2.981)), 0.39, 0.938, 0x747f7f);
  }
  if (!portal) return;
  add(0, 12.823, 1.648, 1.321, 2.016, 0.93, concrete);
  add(0, 13.932, 1.652, 1.448, 0.216, 0.99, steel);
  add(0, 13.642, 2.137, 0.984, 0.259, 0.054, shadow);
  add(0, 13.347, 2.141, 1.316, 0.111, 0.095, ochre);
  add(0.499, 13.139, 2.144, 0.077, 1.79, 0.061, pipe);
  add(-0.293, 14.49, 1.689, 0.049, 1.082, 0.046, rail);
  const serviceSide = i === 5 ? -1 : 1;
  for (let k = 0; k < 13; k++) {
    const y = k * 0.729 + 1.011;
    add(0.815 * serviceSide, y, 1.72, 0.403, 0.071, 0.451, steel);
    add(0.817 * serviceSide, y + 0.065, 1.868, 0.351, 0.059, 0.165, ochre);
    if (k > 5) {
      add(-0.493 * serviceSide, y + 0.212, 1.704, 0.192, 0.324, 0.141, rail);
      add(-0.493 * serviceSide, y + 0.212, 1.785, 0.104, 0.227, 0.051, 0xdbc8a6);
    }
  }
  add(1.002 * serviceSide, 5.44, 1.769, 0.167, 10.87, 0.154, pipe);
  add(0.736 * serviceSide, 5.44, 1.757, 0.096, 10.87, 0.111, 0x788181);
  for (let k = 0; k < 2; k++) {
    const run = serviceSide * (1.207 + k * 0.32);
    add(run, 7.205, 1.549, 0.043, 9.67, 0.047, rail);
  }
  for (let k = 0; k < 32; k++) add(1.367 * serviceSide, 2.496 + 0.285 * k, 1.548, 0.326, 0.044, 0.052, steel);
  for (const y of [4.658, 10.239]) {
    add(0, y, 1.981, 2.97, 0.131, 0.583, rail);
    add(0, y + 0.541, 2.237, 2.982, 0.036, 0.05, ochre);
    for (let j = -5; j <= 5; j++) add(j * 0.281, y + 0.273, 2.237, 0.031, 0.536, 0.036, steel);
  }
  const p = vec(x + Math.sin(a) * 2.158, 13.689, z + Math.cos(a) * 2.158);
  lamp.add(p.x, p.y, p.z, 0.483, 0.131, 0.163, 0xffbd5a, 0, a);
  lamp.add(x - 0.239 + Math.sin(a) * 1.694, 15.055, z + Math.cos(a) * 1.694, 0.088, 0.104, 0.091, 0xff6138);
}

function span(b, lights, scene, x0, x1, i, rng) {
  const length = Math.hypot(x1 - x0, route(x1) - route(x0));
  const a = -Math.atan2(route(x1) - route(x0), x1 - x0);
  const at = (f, y, offset) =>
    vec(
      x0 + (x1 - x0) * f + Math.sin(a) * offset,
      y,
      route(x0) + (route(x1) - route(x0)) * f + Math.cos(a) * offset,
    );
  const bar = (f, y, offset, w, h, d, c) => {
    const p = at(f, y, offset);
    b.add(p.x, p.y, p.z, w, h, d, c, 0, a);
  };
  bar(0.5, LEDGE - 0.677, 0, length + 0.033, 0.73, 2.71, 0x6a7777);
  bar(0.5, LEDGE - 0.989, 0, length + 0.037, 0.133, 2.879, shadow);
  bar(0.5, LEDGE - 0.277, 0, length + 0.032, 0.313, 2.84, concrete);
  bar(0.5, LEDGE - 0.139, 0, length - 0.013, 0.049, 1.527, 0x5c929a);
  for (const s of [-1, 1]) {
    bar(0.5, LEDGE - 0.069, 1.19 * s, length + 0.014, 0.318, 0.474, topStone);
    bar(0.5, LEDGE + 0.198, 1.386 * s, length + 0.011, 0.046, 0.049, shadow);
    bar(0.5, LEDGE - 0.494, 1.483 * s, length + 0.016, 0.059, 0.193, pipe);
    bar(0.5, LEDGE - 0.712, 1.573 * s, length + 0.022, 0.067, 0.386, steel);
    if (i > 1 && i < 9) bar(0.5, LEDGE - 0.82, 1.584 * s, length + 0.01, 0.027, 0.071, 0xdda15e);
  }
  const count = 18;
  for (let k = 0; k < count; k++) {
    const f = (k + 0.5) / count;
    bar(f, LEDGE + 0.097, 1.384, 0.041, 0.259, 0.036, rail);
    bar(f, LEDGE - 0.403, 1.432, 0.111, 0.612, 0.158, tint(0x738185, 0.74 + 0.43 * rng()));
    if (k % 3 === 0) bar(f, LEDGE + 0.044, 1.42, 0.209, 0.19, 0.052, ochre);
    if (k % 6 === 1) {
      const p = at(f, LEDGE - 0.426, 1.623);
      lights.add(p.x, p.y, p.z, 0.148, 0.108, 0.148, 0xf1be65, 0, a);
    }
    if (k === 0 || k === count - 1) continue;
    const u = (f - 0.5) * 2;
    const bottom = LEDGE - 1.412 - 2.419 * (1 - Math.sqrt(Math.max(0, 1 - u * u)));
    const y0 = i === 5 ? bottom - 1.094 - 1.735 * Math.sin(f * Math.PI) : bottom;
    bar(f, (12 + y0) * 0.5, 0.179, 0.171, Math.max(0.19, 12 - y0), 1.465, tint(steel, 0.812 + 0.311 * rng()));
    if (i === 5) {
      bar(f, (y0 + 11.98) * 0.5, 1.006, 0.043, 12 - y0, 0.062, 0x7d8b8b);
      bar(f, y0 + 0.419, 0.943, 0.178, 0.069, 0.137, 0x31393d);
      bar(f, y0 - 0.018, 0.206, 0.088, 1.65, 0.626, rail);
      bar(f, y0 + 0.176, 0.99, 0.093, 0.175, 0.059, ochre);
    }
  }
  for (const side of [-1, 1]) {
    let prev, cable;
    for (let j = 0; j <= 24; j++) {
      const f = j / 24,
        u = (f - 0.5) * 2;
      const bow = at(f, LEDGE - 1.317 - 2.842 * (1 - Math.sqrt(Math.max(0, 1 - u * u))), side * 1.073);
      const knot = at(f, LEDGE - (i === 5 ? 5.814 : 3.017) * Math.sin(f * Math.PI) - 0.756, side * 1.582);
      if (prev) b.beam(prev, bow, 0.202, 0.361, 0x737b77);
      if (cable && i >= 3 && i <= 7) b.beam(cable, knot, 0.046, 0.046, rail);
      if (i >= 3 && i <= 7 && j % 4 === 0 && j > 0 && j < 24)
        b.beam(knot, at(f, LEDGE - 0.638, side * 1.582), 0.025, 0.025, steel);
      prev = bow;
      cable = knot;
    }
  }
  const center = at(0.5, LEDGE - 0.813, 0);
  const hit = target(scene, 'aqueduct', '远眺云中渡槽', center.x, center.y, center.z, length, 2.673, 3.162);
  hit.rotation.y = a;
  return hit;
}

export function aqueduct(scene, parent = scene) {
  const b = new Blocks(),
    lamps = new Blocks(),
    rng = random(8807);
  const targets = [5, 6].map((i) => {
    const marker = target(parent, 'aqueduct', '远眺云中渡槽', piers[i], 8.515, route(piers[i]), 2.63, 8.639, 3.97);
    marker.rotation.y = -Math.atan(0.537 + 0.0048 * piers[i]);
    return marker;
  });
  for (let i = 0; i < piers.length; i++) {
    tower(b, lamps, piers[i], i);
    if (i > 0) targets.push(span(b, lamps, parent, piers[i - 1], piers[i], i - 1, rng));
  }
  const uniforms = {
    sun: { value: vec(1, 1, 0).normalize() },
    haze: { value: new THREE.Color(0xc0d0d6) },
    clock: { value: 0 },
    night: { value: 0 },
    rain: { value: 0 },
    snow: { value: 0 },
  };
  const structure = b.build(parent, finish(uniforms), false);
  structure.receiveShadow = false;
  const amber = lamps.build(parent, new THREE.MeshBasicMaterial({ fog: false }), false);
  function update(state, sky, night, t) {
    uniforms.sun.value.copy(sky.sun.position).sub(sky.sun.target.position).normalize();
    uniforms.haze.value.copy(scene.fog.color);
    uniforms.night.value = night;
    uniforms.rain.value = Number(state.rain);
    uniforms.clock.value = t;
    uniforms.snow.value = state.season === 'winter' ? 1 : 0;
    amber.material.color.setScalar(0.971 + night * 0.492);
  }
  return { structure, targets, update };
}
