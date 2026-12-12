import * as THREE from '../vendor/three.module.js';

export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;
export const TAU = 2 * Math.PI;
export const ease = (t) => t * t * (3 - 2 * t);

export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function group(parent, x, y, z) {
  const root = new THREE.Group();
  root.position.set(x, y, z);
  parent.add(root);
  return root;
}

const cube = new THREE.BoxGeometry();
function grainMap() {
  const rng = random(499),
    n = 48,
    data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = Math.floor(i / n);
    const streak = 4 * Math.cos(y * 0.792 + Math.sin(x * 0.131)) + 3 * Math.cos(x * 1.7 + y * 0.38);
    const value = clamp(Math.round(241 + 17 * (rng() - 0.5) + streak), 216, 255);
    data.fill(value, 4 * i, 4 * i + 3);
    data[4 * i + 3] = 255;
  }
  const map = new THREE.DataTexture(data, n, n);
  map.generateMipmaps = true;
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}
const white = new THREE.MeshLambertMaterial({ map: grainMap() });
const up = new THREE.Vector3(0, 1, 0);
const transform = new THREE.Object3D();
const colour = new THREE.Color();
const shades = [];
for (let i = 0; i < cube.attributes.normal.count; i++) {
  const k = cube.attributes.normal.getY(i);
  const value = k === 1 ? 1 : k === -1 ? 0.68 : cube.attributes.position.getY(i) > 0 ? 0.98 : 0.82;
  shades.push(value, value, value);
}
cube.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
white.vertexColors = true;

const surfaceLight = { sun: { value: new THREE.Vector3() }, day: { value: 1 }, wet: { value: 0 } };
export function directLight(dir, day, wet) {
  surfaceLight.sun.value.copy(dir);
  surfaceLight.day.value = day;
  surfaceLight.wet.value = wet;
}
white.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, surfaceLight);
  const vary = 'varying vec3 pWorld,pLocal,face,extent; varying vec3 axisX,axisY,axisZ;\n';
  shader.vertexShader =
    vary +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    mat4 basis=modelMatrix*instanceMatrix;
    pWorld=(basis*vec4(position,1.)).xyz;
    pLocal=position;
    face=normal;
    extent=vec3(length(basis[0].xyz),length(basis[1].xyz),length(basis[2].xyz));
    axisX=basis[0].xyz/extent.x;
    axisY=basis[1].xyz/extent.y;
    axisZ=basis[2].xyz/extent.z;
  `,
    );
  shader.fragmentShader =
    vary +
    `
    uniform float day,wet;
    uniform vec3 sun;
    float temper(vec2 q){
      vec3 v=fract(q.xyx*vec3(.103,.312,.693));
      v+=dot(v,v.yzx+18.13);
      return fract((v.x+v.y)*v.z);
    }
    float fleck(vec2 q){
      vec2 i=floor(q),f=fract(q);
      f=f*f*(3.-2.*f);
      return mix(mix(temper(i),temper(i+vec2(1,0)),f.x),mix(temper(i+vec2(0,1)),temper(i+1.),f.x),f.y);
    }
  ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 border=(.5-abs(pLocal))*extent+abs(face);
    vec3 grad=clamp(fwidth(pLocal)*extent,.0001,.1);
    float radius=clamp(min(extent.x,min(extent.y,extent.z))*.14,.003,.014);
    vec3 roundoff=(1.-smoothstep(vec3(.0),grad+radius,border))*radius/(radius+grad*.65);
    mat3 axes=mat3(axisX,axisY,axisZ);
    vec3 facet=normalize(axes*(face+sign(pLocal)*roundoff*.926));
    vec3 eye=normalize(cameraPosition-pWorld);
    vec3 halfAngle=normalize(eye+sun);
    float flash=max(dot(facet,halfAngle),0.);
    float incident=max(dot(sun,facet),0.);
    float edge=length(roundoff);
    float lightness=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    float mineral=1.-smoothstep(.017,.116,abs(diffuseColor.g-diffuseColor.r)+abs(diffuseColor.g-diffuseColor.b));
    vec2 uvWorld=vec2(pWorld.x+pWorld.z*.878,pWorld.y+pWorld.z*.261);
    float mottle=fleck(uvWorld*vec2(24.,37.));
    float wood=fleck(uvWorld*vec2(6.28,121.));
    float rough=mix(wood,mottle,mineral);
    float stain=.26*(rough-.5)+.121*(fleck(uvWorld*6.)-.5);
    vec3 yellow=vec3(1.,.795,.459);
    float trim=incident*edge*day;
    float gleam=pow(flash,26.)*(.068+wet*.294)*(.39+rough)*(.29+mineral)*day;
    outgoingLight*=1.+stain-edge*.148;
    float glancing=pow(1.-clamp(dot(facet,eye),0.,1.),3.);
    float rim=glancing*smoothstep(.13,.82,incident)*day;
    outgoingLight+=yellow*(trim*.317+.104*rim+gleam)*(1.-lightness*.24);
    float bounced=clamp(facet.x*.56+facet.y*.731+facet.z*.417,.0,1.);
    outgoingLight+=diffuseColor.rgb*bounced*(.265+.126*facet.y)*day;
    #include <opaque_fragment>
  `,
    );
};

export function blockSurface() {
  const result = white.clone();
  result.onBeforeCompile = white.onBeforeCompile;
  return result;
}

export class Blocks {
  matrices = [];
  colors = [];

  add(x, y, z, w, h, d, c, rx, ry, rz) {
    transform.position.set(x, y, z);
    transform.rotation.set(rx || 0, ry || 0, rz || 0);
    transform.scale.set(w, h, d);
    this.record(c);
  }

  beam(a, b, w, d, c) {
    const delta = new THREE.Vector3().subVectors(b, a);
    const len = delta.length();
    if (!len) return;
    transform.position.lerpVectors(a, b, 0.5);
    transform.quaternion.setFromUnitVectors(up, delta.normalize());
    transform.scale.set(w, len, d);
    this.record(c);
  }

  record(c) {
    transform.updateMatrix();
    transform.matrix.toArray(this.matrices, this.matrices.length);
    colour.set(c).toArray(this.colors, this.colors.length);
  }

  build(parent, material = white, cast = true, geometry = cube) {
    const mesh = new THREE.InstancedMesh(geometry, material, this.matrices.length / 16);
    mesh.instanceMatrix.array.set(this.matrices);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.colors), 3);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
    return mesh;
  }
}

export const vec = (x, y, z) => new THREE.Vector3(x, y, z);
export const pick = (rng, choices) => choices[Math.floor(rng() * choices.length)];
export function tint(base, factor) {
  return colour.set(base).multiplyScalar(factor).getHex();
}

export function box(parent, w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(cube, material);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
export function target(parent, id, label, x, y, z, w, h, d) {
  const mesh = box(parent, w, h, d, hitMaterial, x, y, z);
  mesh.castShadow = mesh.receiveShadow = mesh.visible = false;
  mesh.userData = { id, label };
  return mesh;
}

function radialTexture() {
  const size = 64,
    data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const distance = Math.hypot(((i % size) - 31.5) / 32, (Math.floor(i / size) - 31.5) / 32);
    data.fill(255, i * 4, i * 4 + 3);
    data[i * 4 + 3] = Math.round(255 * Math.pow(Math.max(0, 1 - distance * distance), 3.2));
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
const radial = radialTexture();
const plane = new THREE.PlaneGeometry(1, 1);
export function shade(parent, x, y, z, w, d, opacity) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0x1f1715,
    transparent: true,
    depthWrite: false,
    map: radial,
    opacity,
  });
  const mesh = new THREE.Mesh(plane, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(w, d, 1);
  mesh.position.set(x, y + 0.005, z);
  parent.add(mesh);
  return mesh;
}

export function halo(parent, x, y, z, color, size) {
  const material = new THREE.SpriteMaterial({
    map: radial,
    color,
    opacity: 0.32,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Sprite(material);
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  parent.add(sprite);
  return sprite;
}

export function lattice(b, x, y, z, w, h, c, cols, rows, thickness) {
  for (let i = 0; i <= cols; i++) b.add(x - w / 2 + (w * i) / cols, y, z, thickness, h, thickness, c);
  for (let j = 0; j <= rows; j++) b.add(x, y - h / 2 + (h * j) / rows, z, w, thickness, thickness, c);
}

export function lantern(parent, b, x, y, z, s, paper) {
  const wood = 0x61422c;
  for (const side of [-1, 1]) {
    b.add(x, y + side * 0.32 * s, z, 0.39 * s, 0.07 * s, 0.39 * s, wood);
    b.add(x, y + side * 0.28 * s, z, 0.46 * s, 0.038 * s, 0.46 * s, 0xaf7949);
    for (const other of [-1, 1])
      b.add(x + side * 0.221 * s, y, z + other * 0.221 * s, 0.026 * s, 0.55 * s, 0.026 * s, wood);
  }
  for (let i = -2; i <= 2; i++) b.add(x, y + i * 0.1 * s, z, 0.45 * s, 0.009 * s, 0.45 * s, 0xcd9a5c);
  box(parent, 0.44 * s, 0.55 * s, 0.44 * s, paper, x, y, z).castShadow = false;
  return halo(parent, x, y, z + 0.25 * s, 0xffad50, 1.6 * s);
}
