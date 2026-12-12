import * as THREE from '../vendor/three.module.js';
import { Blocks, group, random, pick, TAU, vec } from './blocks.js';
import { Flora, leafSurface } from './flora.js';
import { cattails, lotusPatch } from './aquatic.js';

const stone = [0x767f7d, 0x9d9e91, 0x87918d, 0x616f70, 0x9c9f94];
const surfaceY = 0.059;

function basin(root, outline) {
  const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(p.x, -p.z)));
  const surface = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  const bottom = new THREE.Mesh(surface, new THREE.MeshLambertMaterial({ color: 0x154747 }));
  bottom.position.y = 0.005;
  bottom.receiveShadow = true;
  root.add(bottom);

  const material = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false });
  const clock = { value: 0 },
    glint = { value: 1 },
    wakes = { value: Array.from({ length: 4 }, () => new THREE.Vector2()) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { pondTime: clock, pondGlint: glint, koi: wakes });
    const vary = 'varying vec2 poolPoint;\n';
    shader.vertexShader =
      vary +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n poolPoint=position.xz;');
    shader.fragmentShader =
      vary +
      `uniform float pondTime,pondGlint;
       uniform vec2 koi[4];
       float pondHash(vec2 p){
         vec3 n=fract(p.xyx*vec3(.113,.168,.097));
         n+=dot(n,n.yxz+21.38);
         return fract((n.x+n.y)*n.z);
       }
       float ripple(vec2 p){
         vec2 f=fract(p),base=floor(p);
         f=f*f*(3.-2.*f);
         return mix(mix(pondHash(base),pondHash(base+vec2(1.,0.)),f.x),mix(pondHash(base+vec2(0.,1.)),pondHash(base+1.),f.x),f.y);
       }
      ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     {
     float t=pondTime;
     vec2 p=poolPoint;
     float wash=ripple(p*1.47+vec2(t*.073,0.));
     vec2 q=p*vec2(5.46,13.84);
     float wind=ripple(q+vec2(.54*t,-.398*t)+wash);
     float wave=ripple(q*1.69+vec2(-.628*t,.123*t)+wind);
     float sparkle=smoothstep(.695,.917,wave)*smoothstep(.476,.879,wind);
     float tails=0.;
     for(int i=0;i<4;i++){
       float d=length(p-koi[i]);
       float ring=fract(d*3.24-.75*t+.105*wind+.23*float(i));
       tails+=smoothstep(.85,.977,ring)*(1.-smoothstep(.12,.72,d));
     }
     outgoingLight*=.753+.28*wash+.196*wind+.073*wave;
     outgoingLight+=vec3(.713,.866,.811)*(sparkle+.29*tails)*pondGlint;
     }
     #include <opaque_fragment>
   `,
      );
  };
  const water = new THREE.Mesh(surface, material);
  water.position.y = surfaceY;
  water.receiveShadow = true;
  water.renderOrder = 2;
  root.add(water);
  return { material, clock, glint, wakes };
}

function rocks(parent, outline, rng) {
  const b = new Blocks(),
    frost = new Blocks();
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i - 1],
      d = outline[i];
    const x = (a.x + d.x) * 0.5,
      z = (a.z + d.z) * 0.5;
    const yaw = -Math.atan2(d.z - a.z, d.x - a.x);
    const w = a.distanceTo(d) + 0.073,
      h = 0.12 + rng() * 0.146,
      depth = 0.29 + rng() * 0.181;
    b.add(x, h * 0.5 - 0.029, z, w, h, depth, pick(rng, stone), 0, yaw, rng() * 0.095);
    frost.add(x, h - 0.013, z, w * 0.95, 0.049, depth * 0.91, 0xe3ebef, 0, yaw);
    for (const side of [-1, 1]) {
      const size = 0.091 + rng() * 0.125;
      const reach = side * (depth * 0.49 + rng() * 0.107);
      b.add(
        x + reach * Math.sin(yaw),
        size * 0.384,
        z + reach * Math.cos(yaw),
        size * 1.22,
        size,
        size,
        pick(rng, stone),
        0.16,
        rng() * TAU,
        0.11,
      );
    }
  }
  for (const [x, z, s] of [
    [-1.63, -2.26, 1.22],
    [-0.83, -1.93, 0.81],
    [2.32, -1.6, 0.69],
  ]) {
    for (let i = 0; i < 17; i++) {
      const a = (TAU * i) / 17;
      const h = 0.753 + Math.sin(a) * 0.446 + Math.cos(3 * a) * 0.056;
      const u = 0.29 * Math.cos(a) + h * 0.158 + 0.045 * Math.sin(4 * a);
      const w = 0.18 + rng() * 0.172;
      b.add(x + s * u, h * s, z + 0.074 * rng(), w * s, 0.277 * s, w * s, pick(rng, stone), 0.097, 0.34, -0.23);
    }
    b.add(x, s * 0.178, z, 0.697 * s, 0.439 * s, 0.461 * s, 0x646d69, 0, 0.211, -0.12);
    b.add(x - 0.278 * s, 0.464 * s, z + 0.038, 0.195 * s, 0.861 * s, 0.245 * s, 0x7a847d, 0.07, -0.226, 0.318);
    b.add(x - 0.364 * s, 0.768 * s, z + 0.112, 0.208 * s, 0.118 * s, 0.258 * s, 0x75804e, 0.142, -0.128, 0.179);
    b.add(x + s * 0.366, s * 1.103, z, 0.261 * s, 0.715 * s, 0.326 * s, 0x8b928c, 0.07, 0.214, -0.354);
    frost.add(x + s * 0.47, s * 1.446, z, 0.258 * s, 0.052, 0.316 * s, 0xd6e4eb, 0, 0.214, -0.337);
  }
  b.build(parent);
  return frost.build(parent, undefined, false);
}

function plants(root, rng) {
  const sedge = new Flora(),
    leaves = new Flora(),
    blooms = new Flora();
  for (const [x, z] of [
    [-2.58, -1.37],
    [-1.14, -2.24],
    [1.43, -2.76],
    [2.83, 0.92],
    [-1.53, 2.275],
  ])
    cattails(sedge, x, 0.04, z, 27, 1.23, rng);
  for (const [x, z, size, phase] of [
    [-1.455, 0.685, 1.04, 0.6],
    [1.344, -1.19, 0.956, 1.7],
    [1.94, -0.24, 0.665, -0.25],
    [1.148, 1.45, 1.05, 1.4],
  ])
    lotusPatch(leaves, blooms, x, surfaceY, z, size, phase, rng);
  const reeds = sedge.build(root, true, leafSurface()),
    pads = leaves.build(root, true, leafSurface());
  return { reeds, pads, flowers: blooms.build(root, true) };
}

function carp(root, i, wake) {
  const b = new Blocks(),
    tail = new Blocks(),
    fish = group(root, 0, 0.031, 0);
  const red = i === 2 ? 0xff9a43 : 0xda5030;
  const ivory = 0xfff1d2;
  b.add(0, 0, 0, 0.128, 0.032, 0.287, i % 2 ? red : ivory);
  b.add(0, 0, 0.15, 0.106, 0.028, 0.101, i % 2 ? ivory : red);
  b.add(0.009, 0.016, -0.012, 0.091, 0.007, 0.103, i % 2 ? ivory : red);
  b.add(0, 0, -0.146, 0.076, 0.024, 0.132, red);
  for (const side of [-1, 1]) {
    b.add(side * 0.091, 0, 0.026, 0.073, 0.014, 0.053, ivory, 0, side * 0.414);
    tail.add(side * 0.031, 0, -0.05, 0.06, 0.016, 0.126, red, 0, -side * 0.46);
  }
  b.build(fish, undefined, false);
  const fin = tail.build(fish, undefined, false);
  fin.position.z = -0.194;
  return (t) => {
    const a = t * 0.206 + (i * TAU) / 4 + 0.23 * Math.sin(0.386 * t + 2.6 * i);
    const rx = i % 2 ? 1.65 : 1.22,
      rz = i % 2 ? 0.77 : 1.22;
    fish.position.x = rx * Math.cos(a);
    fish.position.z = 0.197 + rz * Math.sin(a);
    wake.set(fish.position.x, fish.position.z);
    fish.rotation.y = Math.atan2(-rx * Math.sin(a), rz * Math.cos(a));
    fin.rotation.y = 0.514 * Math.sin(t * 5.7 + i);
  };
}

export function pond(parent, x, z) {
  const root = group(parent, x, 0, z),
    rng = random(294);
  const rim = new THREE.CatmullRomCurve3(
    [
      [-3.06, -0.11],
      [-2.776, -1.91],
      [-1.84, -2.623],
      [-0.248, -1.51],
      [1.404, -2.671],
      [2.598, -2.116],
      [3.043, -1.16],
      [2.716, 0.407],
      [2.86, 1.43],
      [1.913, 2.487],
      [0.72, 2.71],
      [-0.436, 1.815],
      [-1.69, 2.071],
      [-2.59, 1.275],
    ].map(([u, v]) => vec(u, 0, v)),
    true,
  ).getSpacedPoints(54);
  const water = basin(root, rim);
  const frost = rocks(root, rim, rng);
  const { reeds, pads, flowers } = plants(root, rng);
  const school = group(root, 0, 0, 0);
  const swimmers = Array.from({ length: 4 }, (_, i) => carp(school, i, water.wakes.value[i]));
  function season(s) {
    const winter = s === 'winter';
    school.visible = pads.visible = !winter;
    frost.visible = winter;
    flowers.visible = s === 'summer' || s === 'autumn';
    pads.material.color.set(s === 'autumn' ? 0xffdeaa : 0xffffff);
    reeds.material.color.set(winter ? 0xc4a59e : s === 'autumn' ? 0xffdb97 : 0xffffff);
    water.material.color.set(winter ? 0xc8e1e9 : 0x589d98);
    water.material.opacity = winter ? 0.926 : 0.516;
  }
  function update(t, night) {
    water.clock.value = school.visible ? t : 0;
    water.glint.value = school.visible ? 0.737 * (1 - 0.89 * night) : 0;
    if (school.visible) for (const swim of swimmers) swim(t);
  }
  return { root, school, reeds, pads, flowers, season, update };
}
