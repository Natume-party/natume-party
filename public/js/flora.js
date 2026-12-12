import * as THREE from '../vendor/three.module.js';
import { TAU, vec } from './blocks.js';

function transmitLight(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    #if NUM_DIR_LIGHTS > 0
      vec3 sunlight = directionalLights[0].color;
      float back = max(0.,-dot(normal,directionalLights[0].direction));
      outgoingLight += diffuseColor.rgb * sunlight * (.025 + .12 * back) * vec3(1.,.948,.801);
    #endif
    #include <opaque_fragment>
  `,
  );
}

export function leafSurface() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = transmitLight;
  return material;
}

const wind = { value: 0 };
export function setBreeze(time) {
  wind.value = time;
}

export function meadowSurface(base) {
  const material = leafSurface();
  material.onBeforeCompile = (shader) => {
    transmitLight(shader);
    shader.uniforms.ground = { value: base };
    shader.uniforms.wind = wind;
    shader.vertexShader =
      'uniform float wind, ground;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float flex = clamp(position.y-ground,0.,.86);
      float phase = position.x*.823 + position.z*.547;
      float drift = sin(wind*1.263-phase) + .318*sin(2.047*wind+phase*2.798);
      transformed.xz += vec2(.054,.022)*drift*flex*flex*min(1.,wind);
    `,
      );
  };
  return material;
}

const surface = leafSurface();
const pigment = new THREE.Color();
const axis = vec(0, 0, 0);
const across = vec(0, 0, 0);
const along = vec(0, 0, 0);

export class Flora {
  positions = [];
  colors = [];
  indices = [];

  vertex(x, y, z, color, light = 1) {
    const index = this.positions.length / 3;
    this.positions.push(x, y, z);
    pigment.set(color).multiplyScalar(light * 255);
    this.colors.push(
      Math.min(255, Math.round(pigment.r)),
      Math.min(255, Math.round(pigment.g)),
      Math.min(255, Math.round(pigment.b)),
    );
    return index;
  }

  triangle(a, b, c) {
    this.indices.push(a, b, c);
  }

  quad(a, b, c, d) {
    this.indices.push(a, b, d, b, c, d);
  }

  leaf(x, y, z, angle, reach, rise, width, arch, color) {
    const dx = Math.cos(angle),
      dz = Math.sin(angle);
    const fold = (width * 0.16) / Math.hypot(reach, rise);
    const side = (t, w, bend, light) =>
      this.vertex(
        x + reach * t * dx - w * width * dz,
        y + rise * t + arch * bend,
        z + reach * t * dz + w * width * dx,
        color,
        light,
      );
    const base = this.vertex(x, y, z, color, 0.49);
    const left = side(0.32, 0.5, 0.87, 0.85);
    const right = side(0.32, -0.5, 0.87, 0.72);
    const ridge = this.vertex(
      x + (reach * 0.49 - rise * fold) * dx,
      y + rise * 0.49 + arch + reach * fold,
      z + (reach * 0.49 - rise * fold) * dz,
      color,
      1.18,
    );
    const nearTip = side(0.73, 0.32, 0.78, 1.09);
    const farTip = side(0.73, -0.32, 0.78, 0.94);
    const tip = side(1, 0, 0, 1.24);
    this.triangle(base, left, ridge);
    this.triangle(base, ridge, right);
    this.quad(left, nearTip, tip, ridge);
    this.triangle(ridge, tip, farTip);
    this.triangle(ridge, farTip, right);
  }

  stem(start, end, diameter, tipDiameter, color) {
    axis.subVectors(end, start).normalize();
    if (Math.abs(axis.y) > 0.99) across.set(1, 0, 0);
    else across.set(axis.z, 0, -axis.x);
    along.crossVectors(axis, across).normalize();
    across.crossVectors(along, axis);
    const first = this.positions.length / 3;
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3;
      const u = Math.cos(a) * 0.5,
        v = Math.sin(a) * 0.5;
      const dx = across.x * u + along.x * v,
        dy = across.y * u + along.y * v,
        dz = across.z * u + along.z * v;
      this.vertex(start.x + dx * diameter, start.y + dy * diameter, start.z + dz * diameter, color, 0.7);
      this.vertex(end.x + dx * tipDiameter, end.y + dy * tipDiameter, end.z + dz * tipDiameter, color);
    }
    for (let i = 0; i < 3; i++) {
      const a = first + 2 * i,
        b = first + 2 * ((i + 1) % 3);
      this.quad(a, b, b + 1, a + 1);
    }
  }

  geometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Uint8BufferAttribute(this.colors, 3, true));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    const normals = geometry.attributes.normal.array;
    const packed = new Int8Array(normals.length);
    for (let i = 0; i < normals.length; i++) packed[i] = Math.round(normals[i] * 127);
    geometry.setAttribute('normal', new THREE.BufferAttribute(packed, 3, true));
    geometry.computeBoundingSphere();
    return geometry;
  }

  mesh(cast, material = surface) {
    const mesh = new THREE.Mesh(this.geometry(), material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    return mesh;
  }

  build(parent, cast, material = surface) {
    const mesh = this.mesh(cast, material);
    parent.add(mesh);
    return mesh;
  }
}

export function revolve(f, x, y, z, radius, color, profile) {
  const sides = 8;
  let prior = [];
  for (const [height, width, light] of profile) {
    const row = [];
    for (let i = 0; i < sides; i++) {
      const a = (TAU * i) / sides;
      row.push(
        f.vertex(
          x + radius * width * Math.cos(a),
          y + radius * height,
          z + radius * width * Math.sin(a),
          color,
          light * (i % 2 ? 1 : 0.91),
        ),
      );
    }
    if (!prior.length) {
      for (let i = 1; i < sides - 1; i++) f.triangle(row[0], row[i], row[i + 1]);
    } else {
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        f.quad(prior[i], row[i], row[j], prior[j]);
      }
    }
    prior = row;
  }
  for (let i = 1; i < sides - 1; i++) f.triangle(prior[0], prior[i + 1], prior[i]);
}
