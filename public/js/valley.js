import { margin, MOON } from './layout.js';
import * as THREE from '../vendor/three.module.js';
import { Blocks, random, clamp, TAU, tint, pick, ease, vec } from './blocks.js';
import { Flora, leafSurface } from './flora.js';
import { blades, daisy, spike, ivory, apricot } from './wildflowers.js';
export const shore = (x) => {
  if (x < -6) {
    const t = -x - 6;
    return 2.46 + 0.194 * t + 1.766 * Math.sin(t * 0.181) + 0.269 * Math.sin(t * 0.55);
  }
  if (x > 6) {
    const t = x - 6;
    return -3.72 - t * 0.69 - 2.123 * Math.sin(t * 0.289) + 0.467 * Math.sin(t * 0.59);
  }
  return -0.18 - 0.44 * x - Math.max(0, x) ** 2 * 0.025;
};
export const riverWidth = (x) =>
  5.41 - 0.079 * clamp(x, 0, 7) + Math.min(4.2, Math.max(0, Math.abs(x) - 6) * 0.273);
export const nearShore = (x) => shore(x) + riverWidth(x) + 9.154 * Math.exp(-((x - 0.18) ** 2) / 14.32);
export const riverZ = (x) => shore(x) + riverWidth(x) * 0.5;

const landingStart = nearShore(8.353) + 0.69;
export const landingZ = (index) => landingStart + index * 0.261 + 0.32 * Math.sin(index * 0.481);
export function onLanding(x, z) {
  return x > 7.542 && x < 18.471 && Math.abs(z - landingZ((x - 8.357) / 0.221)) < 1.356;
}

function hash2(x, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, z) {
  const xi = Math.floor(x),
    zi = Math.floor(z);
  const xf = x - xi,
    zf = z - zi;
  const u = xf * xf * (3 - 2 * xf),
    v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi),
    b = hash2(xi + 1, zi),
    c = hash2(xi, zi + 1),
    d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z) {
  let s = 0,
    amp = 0.5,
    f = 1;
  for (let i = 0; i < 4; i++) {
    s += amp * vnoise(x * f, z * f);
    f *= 2;
    amp *= 0.5;
  }
  return s / 0.9375;
}

export function tributary(x, z) {
  if (z > -8 || z < -48) return 50;
  const t = clamp((-z - 12) / 26, 0, 1);
  const center = 13.37 - 5.61 * t + 1.36 * Math.sin(6.283 * t);
  return Math.abs(x - center) - (2.07 + 2.71 * Math.sin(t * Math.PI));
}

export function elevation(x, z) {
  const d = Math.hypot(x, z);
  const shoreDist = Math.max(shore(x) - z, z - nearShore(x));
  const stream = tributary(x, z);
  const bank = Math.min(shoreDist - 0.822, stream);
  if (bank <= 0) {
    if (z <= -40 && stream <= 0) return 0.192 + clamp((-z - 40) / 7, 0, 1) * 3.24;
    return -0.813;
  }
  const t = ease(clamp((d - 15.82) / 10.5, 0, 1));
  const grass = ease(clamp((bank - 0.48) * 0.32, 0, 1));
  const crag = fbm(x * 0.111 - 10, z * 0.115 + 23);
  const rolling = 1.01 + 1.79 * crag + 0.38 * Math.sin(x * 0.59) + 0.29 * Math.cos(z * 1.14);
  const high = ease(clamp((d - 20) / 18, 0, 1));
  const ridges = 2.21 + 4.28 * fbm(0.051 * x, 0.061 * z) + 2.38 * crag;
  const peak = (cx, cz, sx, sz) => Math.exp(-(((x - cx) / sx) ** 2 + ((z - cz) / sz) ** 2));
  const abutment =
    7.98 * peak(-20.9, -37, 10.48, 9.63) +
    8.69 * peak(27.1, -24.9, 7.36, 9.91) +
    6.16 * peak(-32, -18, 5.14, 6.285) +
    5.3 * peak(22, 17, 7.57, 6.12);
  const stripe = 0.43 + 0.48 * crag + 0.23 * fbm(x * 0.477, z * 0.412);
  const outside = ease(clamp((-margin(x, z) - 0.571) / 7.97, 0, 1));
  const relief = (t * rolling + high * ridges + abutment * stripe) * outside;
  const streamWall = 0.38 + 0.62 * ease(clamp(bank / 5.8, 0, 1));
  return (0.516 + relief * grass * streamWall) * clamp((bank + 0.24) * 2.57, 0, 1);
}

const stone = [0x586468, 0x626264, 0x778083, 0x455456, 0x78827f];
const seasonTint = {
  spring: [0x799454, 0x789762, 0x637b4e, 0x8ca555],
  summer: [0x547956, 0x417667, 0x537e49, 0x68904f],
  autumn: [0x546e4b, 0x37604d, 0x587755, 0x9f943d],
  winter: [0x698176, 0xb8c7c4, 0xe1e7e7, 0xabb4ae],
};

function groundMaterial() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.userData.snow = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.frost = mat.userData.snow;
    shader.vertexShader =
      'varying vec3 hillside;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n hillside=position;');
    shader.fragmentShader =
      `varying vec3 hillside;
      uniform float frost;
      float rockHash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.173,.212,.731));q+=dot(q,q.yzx+31.59);
        return fract((q.x+q.y)*q.z);
      }
      float roughnessAt(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(rockHash(i),rockHash(i+vec2(1.,0.)),f.x),mix(rockHash(i+vec2(0.,1.)),rockHash(i+1.),f.x),f.y);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 l=vec2(hillside.z*.8-hillside.x*.62,hillside.y+.089*hillside.z+.047*hillside.x);
      float stone=roughnessAt(l*vec2(2.41,5.64));
      float grain=roughnessAt(l*44.);
      float cracks=smoothstep(.118,.181,roughnessAt(l*vec2(2.33,.47))*.681+stone*.319);
      float ledge=smoothstep(.0,.12,fract(l.y*2.8+roughnessAt(l*.41)*2.13+grain*.07));
      float detail=.52+.279*stone+.227*grain+.17*cracks+.129*ledge;
      float cover=smoothstep(.37,.86,abs(normalize(cross(dFdx(hillside),dFdy(hillside))).y));
      vec3 snow=vec3(.69,.802,.881)*(.653+diffuseColor.g*.746);
      diffuseColor.rgb=mix(diffuseColor.rgb,snow,frost*cover);
      float fleck=rockHash(floor(hillside.xz*vec2(11.,16.)));
      float grass=.896+.149*roughnessAt(hillside.xz*2.1)+.097*fleck;
      diffuseColor.rgb*=mix(grass,detail,smoothstep(.61,3.,hillside.y));
    `,
      );
  };
  return mat;
}

const SIZE = 128,
  SEGMENTS = 256,
  CELL = SIZE / SEGMENTS;
const innerRadius = 49,
  outerScale = 4.5;
function scaleOuter(value, scale) {
  return Math.abs(value) <= innerRadius
    ? value
    : Math.sign(value) * (innerRadius + (Math.abs(value) - innerRadius) * scale);
}
function terrain(scene) {
  const g = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(),
    slate = new THREE.Color(0x536164);
  for (let i = 0; i < pos.count; i++) {
    const x = scaleOuter(pos.getX(i), outerScale),
      z = scaleOuter(pos.getZ(i), outerScale);
    pos.setXYZ(i, x, elevation(x, z), z);
  }
  g.computeVertexNormals();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      y = pos.getY(i);
    const slope = 1 - g.attributes.normal.getY(i);
    const stone = ease(clamp((slope - 0.061) * 3.57, 0, 1));
    c.setHex(y < 2.3 ? 0x9bab75 : 0x728562)
      .lerp(slate, stone)
      .multiplyScalar(0.575 + fbm(x * 0.28, z * 0.29) * 0.68);
    c.toArray(col, 3 * i);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const hill = new THREE.Mesh(g, groundMaterial());
  hill.receiveShadow = true;
  scene.add(hill);
  function sample(x, z) {
    const u = (scaleOuter(x, 1 / outerScale) + SIZE * 0.5) / CELL,
      v = (scaleOuter(z, 1 / outerScale) + SIZE * 0.5) / CELL;
    const i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j;
    const k = (SEGMENTS + 1) * j + i;
    const ul = pos.getY(k),
      ur = pos.getY(k + 1);
    const bl = pos.getY(k + SEGMENTS + 1),
      br = pos.getY(k + SEGMENTS + 2);
    const width = pos.getX(k + 1) - pos.getX(k),
      depth = pos.getZ(k + SEGMENTS + 1) - pos.getZ(k);
    if (a + b < 1) return { y: ul + (ur - ul) * a + (bl - ul) * b, dx: (ur - ul) / width, dz: (bl - ul) / depth };
    return {
      y: br + (bl - br) * (1 - a) + (ur - br) * (1 - b),
      dx: (br - bl) / width,
      dz: (br - ur) / depth,
    };
  }
  return { hill, sample };
}

function cottages(scene, rng) {
  const buildings = new Blocks(),
    lights = new Blocks(),
    sites = [];
  for (let i = 0; i < 31; i++) {
    const a = (TAU * (i + 0.33)) / 31;
    const r = 23.9 + 5.27 * rng(),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (margin(x, z) > -3.2 || Math.abs(z - riverZ(x)) < 9.5 || tributary(x, z) < 3.6) continue;
    const y = elevation(x, z),
      h = 0.468 + rng() * 0.482;
    sites.push({ x, z });
    buildings.add(x, y + h * 0.5 - 0.398, z, 1.786, h + 0.798, 1.115, 0xc2bba8);
    for (let k = 0; k < 6; k++) buildings.add(x, y + h + k * 0.097, z, 2.025, 0.114, 1.569 - k * 0.251, 0x303d49);
    for (const offset of [-1, 0, 1])
      for (const side of [-1, 1]) {
        const wx = x + offset * 0.567;
        buildings.add(wx, y + h - 0.348, z + side * 0.566, 0.216, 0.365, 0.049, 0x4e413b);
        lights.add(wx, y + h - 0.348, z + side * 0.599, 0.149, 0.265, 0.019, 0xffc972);
      }
  }
  buildings.build(scene, undefined, false);
  const windows = lights.build(scene, new THREE.MeshBasicMaterial(), false);
  return { windows, sites };
}

function beyondGate(z) {
  const d = MOON.z - z;
  return MOON.x + 0.139 * d + 0.26 * Math.max(0, d - 0.874) ** 2;
}

function nearSteps(x, z) {
  return z <= MOON.z && z > MOON.z - 4.616 && Math.abs(x - beyondGate(z)) < 1.032;
}

function hillSteps(scene, sample) {
  const b = new Blocks();
  for (let j = 0; j < 21; j++) {
    const z = MOON.z - 0.302 - j * 0.197,
      x = beyondGate(z);
    const angle = -Math.atan2(beyondGate(z - 0.1) - beyondGate(z + 0.1), 0.2);
    const height = Math.max(0.574, sample(x, z).y + 0.114);
    const depth = 0.221 / Math.cos(angle);
    b.add(x, height - 0.195, z, 1.013, 0.39, depth, stone[j % stone.length], 0, angle);
    b.add(x, height + 0.016, z, 1.021, 0.042, depth - 0.009, 0xaaa893, 0, angle);
  }
  b.build(scene, undefined, false);
}

function boulders(scene, rng, sample) {
  const stones = new Blocks(),
    moss = new Blocks();
  const outcrop = (x, z, w, d) => {
    if (nearSteps(x, z)) return;
    const { y, dx, dz } = sample(x, z);
    const slope = Math.hypot(dx, dz);
    if (y < 0.12 || slope < 0.61 || (Math.abs(z + 39) < 2.2 && Math.abs(x - 7.71) < 5.2)) return;
    const az = Math.atan2(dx, dz);
    const scale = clamp(slope * 0.77, 0.53, 1.73);
    const h = d * scale * 0.782;
    const c = pick(rng, stone);
    const angle = (rng() - 0.51) * 0.086;
    stones.add(x, y - h * 0.17, z, w, h, d, tint(c, 0.71 + rng() * 0.38), angle, az, angle);
    if (rng() < 0.446 && slope < 2.5)
      moss.add(
        x,
        y + h * 0.316,
        z,
        w * 0.822,
        0.087,
        d * 0.769,
        pick(rng, [0x666b3e, 0x566844, 0x555b30, 0x77834c]),
        angle,
        az,
        angle,
      );
  };
  for (let i = 0; i < 1216; i++) {
    const x = 9.32 + (rng() - 0.5) * 36.428,
      z = -12.6 - 33.1 * rng();
    const { y, dx, dz } = sample(x, z);
    if (y < 0.4 || Math.hypot(dx, dz) < 0.605) continue;
    const angle = Math.atan2(dx, dz);
    const size = 0.237 + rng() * 0.707;
    for (let k = -2; k <= 2; k++) {
      const q = k * size * 0.727;
      outcrop(
        x + q * Math.cos(angle),
        z - q * Math.sin(angle),
        size * (0.794 + 0.535 * rng()),
        size * (0.441 + rng() * 0.561),
      );
    }
  }
  for (let i = 0; i < 284; i++) {
    const x = -7.85 - rng() * 17.5,
      z = -26.3 - rng() * 12.71;
    const h = fbm(x * 0.267, z * 0.39);
    if (h < 0.465) continue;
    const size = 0.32 + h * 0.657;
    outcrop(x, z, size * 1.243, size * 0.77);
    if (h > 0.592) outcrop(x + 0.573, z + 0.184, size * 0.914, size * 0.844);
  }
  const stoneMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  stoneMat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 blockPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n blockPosition=(instanceMatrix*vec4(position,1.)).xyz;',
      );
    shader.fragmentShader =
      'varying vec3 blockPosition;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
       #include <color_fragment>
       vec3 p=blockPosition;
       float strataAxis=p.y+.074*p.z+.067*p.x;
       float colorVar=fract(sin(dot(floor(p*29.),vec3(.332,7.84,35.27)))*118.465);
       float strata=fract(strataAxis*6.+.102*sin(p.z*3.86)+colorVar*.113);
       float water=fract(sin(dot(floor(p*vec3(9.6,.53,7.3)),vec3(.332,7.84,35.27)))*118.465);
       diffuseColor.rgb*=.72+.264*colorVar+.156*water+.127*smoothstep(.036,.091,strata);
    `,
      );
  };
  const base = stones.build(scene, stoneMat, false);
  const lichen = moss.build(scene, undefined, false);
  return (s) => {
    base.material.color.set(s === 'winter' ? 0xd6e4eb : 0xffffff);
    lichen.visible = s !== 'winter';
  };
}

function understory() {
  const tuft = new Flora();
  blades(tuft, 0, 0, 0, 1, -5 * 2.4, 0xf5f8e3, random(4401));
  return tuft.geometry();
}

function pineTier() {
  const tier = new Flora();
  const top = tier.vertex(0.049, 0.68, -0.055, 0xffffff);
  const foot = tier.vertex(0, -0.16, 0, 0x9fb8ad);
  const skirt = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10;
    const r = (i % 2 ? 0.36 : 0.645) + 0.061 * Math.sin(3 * a);
    const y = (i % 2 ? -0.23 : -0.45) + 0.077 * Math.cos(2 * a);
    skirt.push(tier.vertex(r * Math.cos(a), y, r * Math.sin(a), i % 2 ? 0xc2d4c9 : 0xffffff));
  }
  for (let i = 0; i < skirt.length; i++) {
    const next = skirt[(i + 1) % skirt.length];
    tier.triangle(top, next, skirt[i]);
    tier.triangle(foot, skirt[i], next);
  }
  return tier.geometry();
}

function woodlandSurface(vertexColors) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors });
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 canopyPos; varying float tip;\n';
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      tip=clamp(position.y+.49,.0,1.);
      canopyPos=(instanceMatrix*vec4(position,1.)).xyz;
      transformed+=normal*(.024*sin(canopyPos.x*52.+canopyPos.y*32.));
    `,
      );
    shader.fragmentShader =
      varying +
      `
      float needles(vec3 p){
        vec3 h=fract(p*vec3(.311,.741,.253));
        h+=dot(h,h.xzy+31.79);
        return fract(h.x*h.z+.23*h.y);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float clumps=needles(floor(canopyPos*6.7));
      float leaf=needles(floor(canopyPos*23.4));
      if(leaf+.41*clumps<.115)discard;
      float shine=smoothstep(.561,1.,tip)*(.71+.64*clumps);
      diffuseColor.rgb*=.52+.22*leaf+.471*clumps+shine*.518;
      diffuseColor.rgb+=vec3(.088,.061,.017)*shine;
    `,
      );
  };
  return mat;
}

function canopy(scene, rng, sites, sample) {
  const trunks = new Blocks(),
    clusters = seasonTint.summer.map(() => new Blocks());
  const allowed = (x, z) => !sites.some((p) => Math.hypot(p.x - x, p.z - z) < 1.19);
  for (let i = 0; i < 6150; i++) {
    const theta = TAU * rng(),
      r = 18.77 + 30 * Math.pow(rng(), 0.798);
    const x = Math.cos(theta) * r,
      z = Math.sin(theta) * r;
    const parts = sample(x, z),
      bottom = parts.y;
    const edge = margin(x, z);
    if (nearSteps(x, z) || edge > -0.816 || Math.hypot(parts.dx, parts.dz) > 0.797) continue;
    if (Math.hypot(x, z + 3.36) < 21.74) continue;
    if (
      bottom < 0.48 ||
      tributary(x, z) < 0.73 ||
      Math.max(shore(x) - z, z - nearShore(x)) < 0.85 ||
      !allowed(x, z)
    )
      continue;
    if (z > -23.3 && z < -10 && x > 8 && x < 19.5) continue;
    if (z < -35 && Math.abs(x - 7.8) < 5.31) continue;
    if (z > 4 && z < 20 && Math.abs(x) < 7) continue;
    const density = fbm(x * 0.113, z * 0.108);
    if (density < 0.262) continue;
    const kind = i % 4;
    const size = (0.516 + rng() * 0.814) * (1.367 - density * 0.682) * (r > 25 ? 0.943 : 1);
    const base = bottom - 0.074;
    trunks.add(x, base + 0.357 * size, z, 0.079 * size, 1.315 * size, 0.071 * size, 0x584f42);
    const close = edge > -12 || Math.hypot(x - 10, z + 32) < 12;
    const conifer = kind === 1,
      tiers = conifer ? 4 : 5;
    const count = close ? tiers : tiers - 1;
    for (let j = 0; j < tiers; j++) {
      const level = j / (count - 1);
      const h = conifer ? 0.56 + level * 0.66 : j === 0 ? 1.153 : 0.762 + 0.287 * rng() + 0.086 * (j % 2);
      const w = size * (conifer ? 0.78 - level * 0.36 : 0.53 + 0.294 * rng());
      const light = 0.628 + rng() * 0.352;
      const lean = rng() - 0.5;
      // 远处少一层树冠，保留随机数序列以固定后续树木和山石的落点。
      if (j >= count) continue;
      const a = theta + TAU * level + lean * 0.52;
      const offset = size * (conifer || !j ? 0.044 : 0.317 + lean * 0.138);
      const cx = x + Math.cos(a) * offset,
        cy = base + h * size,
        cz = z + Math.sin(a) * offset;
      if (close && j && !conifer) {
        const start = vec(x, base + (0.426 + 0.16 * level) * size, z);
        trunks.beam(start, vec(cx, cy, cz), 0.041 * size, 0.034 * size, 0x594937);
      }
      const height = conifer ? 0.912 + level * 0.266 : kind === 0 ? 0.806 : kind === 2 ? 0.933 : 1.11;
      const lightness = conifer ? 0.842 + 0.218 * level : j === 0 ? 1.096 : 0.943;
      clusters[kind].add(
        cx,
        cy,
        cz,
        w,
        w * height,
        w * 0.881,
        tint(0xffffff, light * lightness),
        lean * 0.384,
        theta + j * 1.83,
        0.095 * Math.sin(a),
      );
    }
  }
  trunks.build(scene, undefined, false);
  const crown = new THREE.IcosahedronGeometry(0.612);
  const { normal, position } = crown.attributes;
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  return clusters.map((cluster, j) =>
    cluster.build(scene, woodlandSurface(j === 1), false, j === 1 ? pineTier() : crown),
  );
}
export function valley(scene) {
  const rng = random(931),
    { hill, sample } = terrain(scene);
  const { sites, windows } = cottages(scene, rng);
  const undergrowth = new Blocks(),
    flowers = new Flora();
  const groundLeaves = understory(),
    accents = random(868);
  hillSteps(scene, sample);
  function patch(x, z, draw) {
    const edge = margin(x, z);
    if (
      nearSteps(x, z) ||
      edge > -0.19 ||
      (Math.abs(x) < 10.6 && z > -14.3) ||
      tributary(x, z) < 0.44 ||
      (Math.abs(z + 39) < 2.28 && Math.abs(x - 7.72) < 5.26)
    )
      return;
    const { y, dx, dz } = sample(x, z);
    if (y < 0.3 || Math.hypot(dx, dz) > 1.64 || fbm(x * 0.67, z * 0.36) < 0.428) return;
    const factor = draw() * 0.42 + 0.177;
    const leaf = pick(draw, [0x6a8956, 0x607f5a, 0x84954c, 0x88924b, 0x91a757]);
    const flowerPatch = y < 4.72 && factor > 0.349 && accents() < 0.224;
    const near = edge > -8.6;
    const hue = x < -9 ? ivory : apricot;
    for (let j = 0; j < 4; j++) {
      const u = x + (draw() - 0.5) * factor,
        v = z + (draw() - 0.5) * factor;
      const ground = sample(u, v);
      const w = (0.332 + draw() * 0.721) * factor;
      const color = tint(leaf, 0.828 + 0.37 * draw());
      const yaw = (draw() - 0.5) * TAU;
      if (ground.y < 0.21 || (j > 1 && !near) || onLanding(u, v)) continue;
      const slope = Math.hypot(ground.dx, ground.dz);
      const angle = slope < 0.15 ? yaw : Math.atan2(ground.dz, -ground.dx) - 0.826 + yaw * 0.14;
      const height = w * (0.694 + 0.122 * j);
      const span = (w * 1.021) / (1 + 0.742 * slope);
      undergrowth.add(u, ground.y, v, span, height, span, color, 0, angle);
      if (!flowerPatch || slope > 0.46 || ground.y < 0.467 || j > 1 || nearSteps(u, v)) continue;
      const h = factor * (0.834 + accents() * 0.27);
      if (j === 0 && accents() < 0.586) spike(flowers, u, ground.y - 0.005, v, h, x < -9, accents);
      else daisy(flowers, u, ground.y - 0.005, v, h, h * 0.216, pick(accents, hue), accents);
    }
  }
  const verge = random(741);
  for (let k = 0; k < 550; k++) patch(-12.86 - verge() * 10.95, 5.374 - verge() * 11.3, verge);
  for (let k = 0; k < 6100; k++) patch((rng() - 0.41) * 55.5, -5.63 - rng() * 34.24, rng);
  for (let k = 0; k < 615; k++) {
    const x = verge() * 40 - 17;
    const z = nearShore(x) + 2.191 + 6.718 * verge();
    patch(x, z, verge);
  }
  const bush = undergrowth.build(scene, leafSurface(), false, groundLeaves);
  const wild = flowers.build(scene, false);
  const trees = canopy(scene, rng, sites, sample),
    banks = boulders(scene, rng, sample);
  return {
    hill,
    trees,
    bush,
    wild,
    sample,
    season(s) {
      trees.forEach((mesh, i) => mesh.material.color.set(seasonTint[s][i]));
      hill.material.color.set(
        s === 'winter' ? 0xfafefe : s === 'spring' ? 0xd9e3c4 : s === 'summer' ? 0xb7d2bf : 0xc9d9c5,
      );
      hill.material.userData.snow.value = Number(s === 'winter');
      banks(s);
      bush.visible = wild.visible = s !== 'winter';
      bush.material.color.set(s === 'autumn' ? 0xffe7bd : s === 'spring' ? 0xecffdc : 0xe4f6f1);
    },
    update(night) {
      windows.visible = night > 0.355;
    },
  };
}
