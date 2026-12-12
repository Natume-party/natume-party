import * as THREE from '../vendor/three.module.js';
import { dog, calico } from './pets.js';
import { duck, chicken } from './birds.js';
import { shade, vec, clamp, ease, target } from './blocks.js';
import { GROUND, WATER } from './layout.js';

function trail(nodes) {
  return new THREE.CatmullRomCurve3(
    nodes.map(([x, z]) => vec(x, 0, z)),
    true,
    'centripetal',
  );
}

function walker(model, path, speed, pause, length, phase) {
  const line = trail(path);
  const perimeter = line.getLength();
  const pos = vec(0, 0, 0),
    direction = vec(0, 0, 0);
  let travel = 0;
  return {
    update(t, dt, reduce, response) {
      const cycle = (t + phase) % length;
      const ramp = Math.min(cycle - pause, length - cycle);
      const pace = reduce ? 0 : speed * ease(clamp(ramp / 0.862, 0, 1)) * (1 - response);
      travel = (travel + pace * dt) % perimeter;
      line.getPointAt(travel / perimeter, pos);
      line.getTangentAt(travel / perimeter, direction);
      const d = Math.abs(pos.x + 2.338 - pos.z * 0.534);
      const lane = Math.abs(pos.z + 2.401 - 0.08 * pos.x);
      const paving = (d < 0.661 && pos.z < -0.28) || (lane < 0.363 && pos.x > -3.31 && pos.x < 3.932);
      model.root.position.set(pos.x, GROUND + (paving ? 0.031 : 0), pos.z);
      model.root.rotation.y = Math.atan2(direction.x, direction.z);
      model.update(t + phase, dt, pace, reduce, response);
    },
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
        [-3.67, -1.802],
        [-3.1, -0.706],
        [-2.262, -0.569],
        [-2.012, -1.197],
        [-2.868, -1.892],
        [-4.028, -2.748],
        [-5.494, -2.628],
        [-7.19, -2.619],
        [-8.029, -1.981],
        [-7.185, -1.547],
        [-6.022, -1.864],
        [-4.949, -2.141],
      ],
      0.963,
      4.83,
      12.79,
      0.04,
    ),
    walker(
      cat,
      [
        [2.348, -1.943],
        [2.983, -2.339],
        [3.265, -2.654],
        [3.028, -3.078],
        [2.311, -3.036],
        [2.032, -2.37],
      ],
      0.416,
      5.751,
      10.278,
      2.48,
    ),
    walker(
      hens[0],
      [
        [-5.249, -0.272],
        [-5.502, 0.417],
        [-5.637, 0.944],
        [-5.071, 1.113],
        [-4.854, 0.476],
      ],
      0.392,
      4.28,
      7.61,
      0.63,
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
    walkers.forEach((pet, i) => pet.update(localTime, dt, state.reduce, selected === i ? response : 0));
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
