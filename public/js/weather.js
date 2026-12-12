import * as THREE from '../vendor/three.module.js';
import { Blocks, group, random, shade, TAU } from './blocks.js';
import { GROUND, POND } from './layout.js';

export function precipitation(scene, indoors) {
  const rand = random(1331);
  const count = indoors ? 357 : 2480;
  const box = indoors ? [12, 8, 8] : [32, 13, 46];
  const points = Array.from({ length: count }, () => [
    (rand() - 0.5) * box[0],
    rand() * box[1],
    (rand() - 0.5) * box[2] + (indoors ? -6.53 : -13.1),
    rand(),
  ]);
  const streams = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(count * 6), 3);
  const flakes = new THREE.BufferGeometry();
  const snowflake = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  streams.setAttribute('position', position);
  flakes.setAttribute('position', snowflake);
  const rain = new THREE.LineSegments(
    streams,
    new THREE.LineBasicMaterial({ color: 0xd7e7ed, transparent: true, opacity: 0.41, depthWrite: false }),
  );
  const snow = new THREE.Points(
    flakes,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.052, transparent: true, opacity: 0.86, depthWrite: false }),
  );
  rain.frustumCulled = snow.frustumCulled = false;
  rain.renderOrder = snow.renderOrder = 4;
  scene.add(rain, snow);
  return (state, t, night) => {
    if (!indoors) {
      const far = state.view === 'aqueduct';
      rain.position.set(far ? 10 : -3.16, 0, far ? -14.2 : 0);
      snow.position.copy(rain.position);
    }
    rain.visible = state.rain && state.season !== 'winter';
    snow.visible = state.rain && !rain.visible;
    if (!state.rain) return;
    const size = box[1];
    if (snow.visible) {
      snow.material.opacity = 0.85 - 0.41 * night;
      for (let i = 0; i < count; i++) {
        const [x, y, z, v] = points[i],
          h = size - ((y + t * (0.61 + v * 0.62)) % size);
        snowflake.setXYZ(i, x + Math.cos(i + t * 1.442) * 0.314, h, z + Math.sin(t + i * 4.56) * 0.23);
      }
      snowflake.needsUpdate = true;
    } else {
      rain.material.opacity = 0.49 - night * 0.29;
      for (let i = 0; i < count; i++) {
        const [x, y, z, v] = points[i],
          h = size - ((y + t * (7.621 + v * 2.69)) % size);
        position.setXYZ(i * 2, x - h * 0.135, h, z);
        position.setXYZ(i * 2 + 1, x - h * 0.135 - 0.034, h + 0.188 + 0.087 * v, z);
      }
      position.needsUpdate = true;
    }
  };
}

function snowman(scene) {
  const root = group(scene, -1.585, GROUND, -0.694);
  const b = new Blocks();
  for (const [h, w] of [
    [0.108, 0.499],
    [0.275, 0.541],
    [0.435, 0.451],
    [0.603, 0.362],
    [0.721, 0.421],
    [0.835, 0.316],
  ])
    b.add(0, h, 0, w, 0.179, w, 0xf3f7fb);
  for (const s of [-1, 1]) {
    b.add(0.091 * s, 0.759, 0.212, 0.039, 0.049, 0.023, 0x433b34);
    b.add(0.334 * s, 0.394, 0.024, 0.307, 0.046, 0.048, 0x554739, 0, 0, s * 0.382);
  }
  b.add(0, 0.706, 0.25, 0.049, 0.053, 0.134, 0xd0681c);
  b.add(0, 0.549, 0, 0.499, 0.077, 0.463, 0xb42c24);
  b.add(-0.121, 0.398, 0.249, 0.091, 0.294, 0.057, 0xa02924);
  b.build(root);
  shade(root, 0, 0, 0, 1.067, 0.776, 0.51);
  return root;
}

export function countryside(scene) {
  const rng = random(127),
    rain = precipitation(scene, false);
  const butterflies = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 20);
  const fireflies = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({
      color: 0xffdf71,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    90,
  );
  const seeds = Array.from({ length: fireflies.count }, (_, i) => {
    const rear = i % 3 === 1;
    return [
      (rng() - 0.5) * (rear ? 11.36 : 10) + (rear ? POND.x - 2.3 : 0),
      0.93 + rng() * 1.625,
      rear ? POND.z + 0.73 + (rng() - 0.5) * 8.41 : rng() * 7.4 - 6.67,
      TAU * rng(),
    ];
  });
  for (let i = 0; i < 20; i++)
    butterflies.setColorAt(i, new THREE.Color([0xfcc965, 0xf6e2d0, 0xe3b9c8, 0x98bef5][Math.floor(i / 2) % 4]));
  butterflies.frustumCulled = fireflies.frustumCulled = false;
  const tail = new THREE.BufferGeometry();
  tail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 2.38, 0.949, 0], 3));
  const star = new THREE.Line(
    tail,
    new THREE.LineBasicMaterial({ fog: false, color: 0xffefd9, transparent: true, opacity: 0 }),
  );
  const snow = snowman(scene);
  const obj = new THREE.Object3D();
  scene.add(butterflies, fireflies, star);
  return (state, t, night) => {
    rain(state, t, night);
    snow.visible = state.season === 'winter';
    butterflies.visible = !state.rain && night < 0.32 && state.season !== 'winter';
    if (butterflies.visible) {
      butterflies.count = state.season === 'spring' ? 20 : 8;
      for (let i = 0; i < butterflies.count; i++) {
        const [x, y, z, v] = seeds[Math.floor(i / 2)],
          a = t * 1.12 + v,
          dir = i % 2 ? 1 : -1;
        obj.position.set(
          x + Math.cos(a) * 0.561 + dir * 0.034,
          y + 0.239 * Math.sin(2 * a),
          z + Math.sin(a) * 0.821,
        );
        obj.rotation.set(0.11, 0, dir * (0.711 + 0.694 * Math.cos(t * 22.8 + v)));
        obj.scale.set(0.072, 0.014, 0.079);
        obj.updateMatrix();
        butterflies.setMatrixAt(i, obj.matrix);
      }
      butterflies.instanceMatrix.needsUpdate = true;
    }
    fireflies.visible = night > 0.35 && !state.rain && state.season !== 'winter';
    if (fireflies.visible) {
      seeds.forEach(([x, y, z, v], i) => {
        const a = t * (0.17 + v * 0.083) + v;
        obj.position.set(x + Math.cos(a) * 0.863, y + 0.387 * Math.sin(2.31 * a), z + Math.sin(a) * 0.938);
        obj.scale.setScalar((0.019 + 0.017 * Math.cos(t * 2.33 + v)) * night);
        obj.updateMatrix();
        fireflies.setMatrixAt(i, obj.matrix);
      });
      fireflies.instanceMatrix.needsUpdate = true;
    }
    const age = (t + 14.5) % 19;
    star.visible = state.season === 'summer' && night > 0.65 && !state.rain && age < 1.6;
    if (star.visible) {
      star.position.set(1.2 - age * 3.49, 6.5 - age * 1.479, -8);
      star.material.opacity = 0.91 * Math.sin((Math.PI * age) / 1.6);
    }
  };
}
