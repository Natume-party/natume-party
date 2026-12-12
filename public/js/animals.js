import { onPath } from './walks.js';
import * as THREE from '../vendor/three.module.js';
import { dog, calico } from './pets.js';
import { duck, chicken } from './birds.js';
import { shade, vec, clamp, ease, target } from './blocks.js';
import { BENCH, GROUND, WATER } from './layout.js';

function trail(nodes) {
  return new THREE.CatmullRomCurve3(
    nodes.map(([x, z]) => vec(x, 0, z)),
    true,
    'centripetal',
  );
}

function walker(model, path, speed, pause, length, phase, stop) {
  const line = trail(path);
  const perimeter = line.getLength();
  const pos = vec(0, 0, 0),
    direction = vec(0, 0, 0);
  let travel = 0;
  return {
    update(t, dt, state, response) {
      const { reduce } = state;
      const cycle = (t + phase) % length;
      const ramp = Math.min(cycle - pause, length - cycle);
      const pace = reduce ? 0 : speed * ease(clamp(ramp / 0.862, 0, 1)) * (1 - response);
      travel = (travel + pace * dt) % perimeter;
      line.getPointAt(travel / perimeter, pos);
      line.getTangentAt(travel / perimeter, direction);
      model.root.position.set(pos.x, GROUND + (onPath(pos.x, pos.z, 0) ? 0.037 : 0), pos.z);
      model.root.rotation.y = Math.atan2(direction.x, direction.z);
      if (stop) stop(model, cycle, pause, state);
      model.update(t + phase, dt, pace, reduce, response);
    },
  };
}

function restAtDoor({ root, pose }, cycle, pause) {
  const { x, z } = root.position;
  const inYard = z < -4.19 && x < -3.06;
  pose.rest = inYard ? ease(clamp(Math.min(cycle - 0.39, pause - cycle) / 0.757, 0, 1)) : 0;
}

function visitBench() {
  let visiting = false;
  const arrival = 0.436,
    duration = 0.624;
  return ({ root, pose }, cycle, pause, state) => {
    const p = root.position;
    const dz = p.z - BENCH.z;
    const allowed = !state.rain && state.season !== 'winter' && !(state.hour >= 12 && state.hour < 17);
    if (!allowed || cycle >= pause) visiting = false;
    else if (cycle < 0.128) visiting = p.x > BENCH.x - 0.814 && dz > 0.89 && dz < 2.08;
    pose.rest = pose.crouch = pose.air = 0;
    if (!visiting) return;

    const edge = Math.min(cycle, pause - cycle);
    const dx = BENCH.x - p.x;
    const run = 0.116 - dz;
    const u = clamp((edge - arrival) / duration, 0, 1);
    const jumpHeight = 4.905 * duration * duration * u * (1 - u);
    const toward = cycle < pause / 2 ? Math.atan2(dx, run) : Math.atan2(-dx, -run);
    const turn = ease(clamp(edge / arrival, 0, 1));
    const delta = toward - root.rotation.y;
    root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * turn;
    root.rotation.y += (Math.PI / 2 - toward) * ease(clamp((u - 0.27) / 0.49, 0, 1));
    p.x += dx * u;
    p.z += run * u;
    p.y += (GROUND + 0.479 - p.y) * u + jumpHeight;
    pose.air = 4 * u * (1 - u);
    pose.crouch =
      ease(clamp(1 - Math.abs(edge - arrival + 0.052) / 0.208, 0, 1)) +
      0.72 * ease(clamp(1 - Math.abs(edge - arrival - duration - 0.043) / 0.16, 0, 1));
    pose.rest = ease(clamp((edge - arrival - duration - 0.191) / 0.427, 0, 1));
  };
}

function wake(parent) {
  const shade = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { clock: { value: 0 }, strength: { value: 1 } },
    vertexShader: `
      varying vec2 p;
      void main(){
        p=vec2(uv.x-.5,1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform float clock,strength;
      void main(){
        vec2 q=vec2(abs(p.x),p.y);
        float side=q.x-.096-.442*max(0.,q.y-.235);
        float small=1.-smoothstep(.004,.019,abs(side-.026*sin(31.*q.y-clock*4.)));
        float across=1.-smoothstep(.004,.014,abs(side+.106));
        float front=1.-smoothstep(.009,.023,abs(length(vec2(p.x,(p.y-.256)*.58))-.121));
        float a=max((small+.45*across)*smoothstep(.176,.376,q.y),front*(1.-smoothstep(.19,.291,q.y)));
        gl_FragColor=vec4(vec3(.818,.943,.924),a*strength*(1.-smoothstep(.211,.94,p.y)));
        #include <colorspace_fragment>
      }`,
  });
  shade.forceSinglePass = true;
  const wave = new THREE.Mesh(new THREE.PlaneGeometry(1.293, 1.593), shade);
  wave.rotation.x = -Math.PI / 2;
  wave.position.set(0, 0.014, -0.381);
  wave.renderOrder = 4;
  parent.add(wave);
  return wave;
}
function flock(scene) {
  const path = trail([
    [1.684, 2.348],
    [2.19, 1.752],
    [3.636, 0.778],
    [4.382, 0.673],
    [4.66, 1.322],
    [3.921, 2.036],
    [2.947, 2.497],
    [2.142, 2.827],
  ]);
  const perimeter = path.getLength();
  const birds = [0, 1, 2].map((i) => {
    const bird = duck(scene, i);
    bird.root.scale.setScalar(i === 0 ? 1.068 : 1.031);
    const contact = shade(bird.root, 0, -0.041, -0.035, 0.622, 0.866, 0.493);
    contact.renderOrder = 4;
    return { ...bird, wake: wake(bird.root), contact };
  });
  let distance = 3.474,
    swimTime = 0;
  const pos = vec(0, 0, 0),
    heading = vec(0, 0, 0);
  return {
    birds,
    update(t, dt, reduce, winter, night, selected, response) {
      const speed = reduce || winter ? 0 : 0.438 + 0.061 * Math.sin(t * 0.56);
      distance = (distance + speed * dt) % perimeter;
      if (!winter && !reduce) swimTime += dt;
      birds.forEach((bird, i) => {
        const u =
          ((distance - i * 0.98 + perimeter + 0.064 * Math.sin(swimTime * 0.628 + i)) % perimeter) / perimeter;
        path.getPointAt(u, pos);
        path.getTangentAt(u, heading);
        const offset = Math.sin(i * 3.984 + swimTime * 0.409) * 0.088;
        bird.root.position.set(
          pos.x + offset * heading.z,
          WATER + (winter ? 0.046 : 0),
          pos.z - offset * heading.x,
        );
        bird.root.rotation.y = Math.atan2(heading.x, heading.z);
        bird.wake.visible = !winter;
        bird.contact.visible = winter;
        bird.wake.material.uniforms.clock.value = swimTime;
        const dip = selected === i ? response : 0;
        bird.wake.material.uniforms.strength.value = (0.471 + 0.348 * dip) * (1 - 0.53 * night);
        bird.update(t, dt, speed, reduce, dip);
      });
    },
  };
}
export function animals(scene) {
  const puppy = dog(scene),
    cat = calico(scene);
  const hens = [chicken(scene, 0), chicken(scene, 1)];
  for (const bird of hens) {
    shade(bird.root, 0, 0, 0, 0.536, 0.612, 0.461);
    bird.root.scale.setScalar(1.134);
  }
  const walkers = [
    walker(
      puppy,
      [
        [-4.151, -5.009],
        [-3.426, -4.272],
        [-2.94, -2.674],
        [-2.624, -1.793],
        [-2.107, -2.318],
        [-2.988, -3.477],
        [-3.547, -5.861],
        [-4.768, -6.977],
        [-6.346, -7.366],
        [-7.844, -6.315],
        [-8.051, -4.39],
        [-6.643, -3.393],
        [-5.691, -4.55],
      ],
      0.963,
      4.83,
      12.79,
      0.04,
      restAtDoor,
    ),
    walker(
      cat,
      [
        [3.49, -5.227],
        [3.55, -4.444],
        [4.268, -4.531],
        [3.963, -5.211],
        [3.594, -5.827],
        [3.454, -6.582],
        [2.851, -7.174],
        [1.842, -6.934],
        [2.16, -6.579],
        [2.938, -6.4],
      ],
      0.416,
      5.751,
      10.278,
      2.48,
      visitBench(),
    ),
    walker(
      hens[0],
      [
        [-5.249, -0.272],
        [-5.502, 0.417],
        [-5.667, 0.728],
        [-5.223, 0.741],
        [-4.952, 0.297],
      ],
      0.392,
      4.28,
      7.61,
      0.63,
      null,
    ),
    walker(
      hens[1],
      [
        [-6.214, 0.186],
        [-6.128, 0.773],
        [-6.616, 0.669],
        [-6.672, -0.208],
        [-6.278, -0.509],
      ],
      0.329,
      5.612,
      9.432,
      2.21,
      null,
    ),
  ];
  const ducks = flock(scene);
  const boxes = [
    [puppy, '小黄狗', 0.52, 0.838, 1.047],
    [cat, '三花猫', 0.337, 0.532, 0.674],
    [hens[0], '黄鸡', 0.312, 0.514, 0.545],
    [hens[1], '白鸡', 0.312, 0.514, 0.545],
    ...ducks.birds.map((bird, i) => [bird, ['白鸭', '黄鸭', '花鸭'][i], 0.336, 0.44, 0.645]),
  ];
  const targets = boxes.map(([model, label, width, height, length], index) => {
    const box = target(model.root, 'animal', label, 0, height / 2, 0, width, height, length);
    box.userData.index = index;
    return box;
  });
  let localTime = 0,
    selected = -1,
    start = 0;
  function greet(index) {
    selected = index;
    start = localTime;
  }
  function update(dt, state, night) {
    if (!state.reduce) localTime += dt;
    const u = clamp((localTime - start) / 1.26, 0, 1);
    const response = state.reduce ? 0 : ease(Math.sin(Math.PI * u));
    walkers.forEach((pet, i) => pet.update(localTime, dt, state, selected === i ? response : 0));
    targets[0].scale.y = 0.838 - 0.29 * puppy.pose.rest * (selected === 0 ? 1 - response : 1);
    targets[0].position.y = 0.5 * targets[0].scale.y;
    ducks.update(
      localTime,
      dt,
      state.reduce,
      state.season === 'winter',
      night,
      selected - walkers.length,
      response,
    );
  }
  return { puppy, cat, hens, ducks: ducks.birds, targets, greet, update };
}
