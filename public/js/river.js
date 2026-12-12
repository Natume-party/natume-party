import * as THREE from '../vendor/three.module.js';
import { group, vec, Blocks, TAU, clamp, random, target } from './blocks.js';
import { riverZ, shore } from './world.js';

import { WATER as level } from './layout.js';
const swatches = { spring: 0x4c9b95, summer: 0x388b83, autumn: 0x365e63, winter: 0xc5dce1 };
const vertexShader = `
  uniform mat4 projection;
  varying vec4 reflection;
  varying vec3 pos;
  void main(){
    pos=(modelMatrix*vec4(position,1.)).xyz;
    reflection=projection*vec4(pos,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`;
const fragmentShader = `
  uniform sampler2D mirror;
  uniform vec3 tint;
  uniform vec3 sunDirection,haze;
  uniform vec2 floatPos;
  uniform float hole;
  uniform float light,storm,ice,time;
  varying vec4 reflection;
  varying vec3 pos;
  float hash(vec2 uv){
    vec3 p=fract(vec3(uv.xyx)*0.1031);
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float noise(vec2 uv){
    vec2 f=fract(uv),i=floor(uv);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec2 uv=reflection.xy/reflection.w*.5+.5;
    vec2 p=pos.xz*vec2(5.,16.);
    float t=time*(1.+storm*.56);
    float v=noise(p-vec2(t*.8,t*.4))*.75+noise(p*1.84+vec2(0.,t*.7))*.25;
    vec2 r=p+vec2(t*.54,0.);
    float d=noise(r*.62+2.3*v);
    vec2 shift=vec2(d-.5,v-.5)*vec2(.007,.022)*(1.-ice*.94)*(1.+storm*.7);
    vec3 reflectionColor=texture2D(mirror,clamp(uv+shift,.001,.999)).rgb;
    vec3 eye=normalize(cameraPosition-pos);
    float edge=pow(clamp(1.-eye.y,0.,1.),3.);
    float sparkle=smoothstep(.775,.87,d)*smoothstep(.31,.666,v);
    vec3 reflected=reflect(-eye,vec3(0.,1.,0.));
    float streak=pow(max(dot(sunDirection,reflected),0.),51.);
    float gloss=pow(max(dot(sunDirection,reflected),0.),15.);
    float shaft=pow(max(dot(normalize(sunDirection.xz),normalize(reflected.xz)),0.),47.)*max(0.,1.-abs(reflected.y-sunDirection.y));
    float flicker=smoothstep(.63,.868,noise(p*vec2(1.,1.77)+t*1.08+d*.572));
    vec3 base=tint*(.69+noise(pos.xz*1.522)*.265+v*.16);
    float sunset=(1.-smoothstep(.154,.406,sunDirection.y))*(1.-storm)*light;
    float reflectedSky=.131+edge*.642+sunset*.116;
    vec3 col=mix(base,reflectionColor,clamp(reflectedSky*(1.-ice*.67),.08,.84));
    if(ice>.5 && hole>.5)col=mix(vec3(.049,.121,.133)*light,col,smoothstep(.252,.282,length(pos.xz-floatPos)));
    vec3 sunlight=mix(vec3(1.,.859,.682),vec3(1.,.488,.188),sunset);
    col+=(sparkle*(.102+2.85*streak)+gloss*(.088+.197*sunset)+flicker*(2.46*shaft+.044))*light*(1.-ice)*sunlight;
    col=mix(col,haze,smoothstep(21.,81.,distance(cameraPosition,pos)));
    gl_FragColor=vec4(col,.801+.14*ice);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function paperBoat(parent) {
  const root = group(parent, 0, 0, 0);
  const p = [];
  const bow = vec(-0.34, 0.184, 0),
    stern = vec(0.34, 0.184, 0),
    tip = vec(0, 0.239, 0);
  for (const side of [-1, 1]) {
    const a = vec(-0.18, 0, side * 0.072),
      b = vec(0.18, 0, side * 0.072);
    const center = vec(0, 0.081, side * 0.135);
    for (const pt of [a, b, center, bow, a, center, b, stern, center, a, tip, b]) p.push(pt.x, pt.y, pt.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  const paper = new THREE.Mesh(
    g,
    new THREE.MeshLambertMaterial({ color: 0xfffbeb, emissive: 0x413c30, side: THREE.DoubleSide }),
  );
  paper.castShadow = true;
  root.add(paper);
  return { root, hit: target(root, 'boat', '轻推纸船', 0, 0.095, 0, 0.83, 0.57, 0.49) };
}

function createFish(scene, i) {
  const root = group(scene, 0, 0, 0);
  const tail = group(root, -0.149, 0, 0);
  const body = new Blocks(),
    fin = new Blocks();
  const orange = i % 3 === 0 ? 0xff9f47 : 0xf6602e;
  const white = 0xfff5d7;
  body.add(0, 0, 0, 0.27, 0.112, 0.121, white);
  body.add(0.11, 0.01, 0, 0.116, 0.097, 0.113, orange);
  body.add(-0.021, 0.032, 0, 0.076, 0.062, 0.129, orange);
  for (const side of [-1, 1]) {
    body.add(0.129, 0.032, side * 0.055, 0.018, 0.02, 0.017, 0x382f25);
    body.add(-0.014, 0.013, side * 0.085, 0.055, 0.015, 0.075, white, 0, -side * 0.55);
    fin.add(-0.068, 0, side * 0.022, 0.116, 0.042, 0.043, orange, 0, side * 0.36);
  }
  body.build(root, new THREE.MeshBasicMaterial(), false);
  fin.build(tail, new THREE.MeshBasicMaterial(), false);
  root.scale.setScalar(0.8 + i * 0.089);
  return { root, tail };
}

export function makeRiver(scene) {
  const mirror = new THREE.WebGLRenderTarget(760, 450, { type: THREE.UnsignedByteType });
  const view = new THREE.PerspectiveCamera();
  const projection = new THREE.Matrix4(),
    tint = new THREE.Color(0x5e9692);
  const uniforms = {
    sunDirection: { value: vec(0, 1, 0) },
    haze: { value: scene.fog?.color ?? new THREE.Color() },
    hole: { value: 0 },
    floatPos: { value: new THREE.Vector2() },
    mirror: { value: mirror.texture },
    projection: { value: projection },
    tint: { value: tint },
    time: { value: 0 },
    light: { value: 1 },
    storm: { value: 0 },
    ice: { value: 0 },
  };
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(242, 242),
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = level;
  water.renderOrder = 2;
  scene.add(water);
  const bottom = new THREE.Mesh(
    new THREE.PlaneGeometry(242, 242),
    new THREE.MeshBasicMaterial({ color: 0x457268 }),
  );
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = -0.63;
  scene.add(bottom);
  const fishes = Array.from({ length: 7 }, (_, i) => createFish(scene, i));
  const boat = paperBoat(scene);
  const ripples = new THREE.InstancedMesh(
    new THREE.RingGeometry(0.932, 1, 28),
    new THREE.MeshBasicMaterial({
      color: 0xd8faff,
      opacity: 0.27,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    65,
  );
  ripples.renderOrder = 3;
  ripples.frustumCulled = false;
  scene.add(ripples);
  const rand = random(877);
  const drops = Array.from({ length: 65 }, () => {
    const x = rand() * 16 - 8;
    return [x, shore(x) + rand() * 4.7, rand()];
  });
  const instance = new THREE.Object3D();
  instance.rotation.x = -Math.PI / 2;
  const mirrorDir = vec(0, 0, 0),
    lastCamera = new THREE.Matrix4();
  let elapsed = 10,
    boatX = 1.865,
    push = 0,
    nextTap = -1,
    interrupted = false;
  function tap(t, frozen) {
    if (t < nextTap) {
      nextTap = -1;
      boat.hit.userData.label = '轻推纸船';
      return true;
    }
    nextTap = t + 5;
    boat.hit.userData.label = '读最新日记';
    if (!frozen) push = 0.893;
    return false;
  }
  function update(state, t, dt, night, bobber) {
    const fishing = state.view === 'fishing';
    uniforms.hole.value = fishing ? 1 : 0;
    uniforms.floatPos.value.set(bobber.x, bobber.z);
    const ice = state.season === 'winter';
    if (nextTap < performance.now() / 1000) boat.hit.userData.label = ice ? '冰上的纸船' : '轻推纸船';
    const factor = 1 - night * 0.846;
    tint.set(swatches[state.season]).multiplyScalar(factor * (state.rain ? 0.681 : 1));
    bottom.material.color.copy(tint).multiplyScalar(0.64);
    uniforms.time.value = ice ? 0 : t;
    uniforms.storm.value = Number(state.rain);
    uniforms.light.value = factor * (state.rain ? 0.24 : 1);
    uniforms.ice.value = Number(ice);
    if (!ice && !state.reduce) {
      boatX += dt * (0.242 + push);
      push = Math.max(0, push - 0.54 * dt);
      if (boatX > 7.19) boatX = -5.86;
    }
    boat.root.position.set(boatX, level + (ice ? 0.004 : 0.017 * Math.sin(t * 2.2)), riverZ(boatX) - 0.583);
    boat.root.rotation.set(
      0,
      Math.atan((riverZ(boatX - 0.1) - riverZ(boatX + 0.1)) * 5),
      ice ? 0 : 0.047 * Math.sin(t * 1.85),
    );
    boat.root.scale.setScalar(clamp(Math.min(7.19 - boatX, boatX + 5.86), 0, 1));
    const bite = fishing && state.fishing === 'bite';
    ripples.count = ice ? (bite ? 1 : 0) : state.rain ? drops.length : 1;
    for (let i = 0; i < ripples.count; i++) {
      const [x, z, seed] = drops[i],
        v = (seed + t * 1.33) % 1;
      const radius = i ? 0.152 * v : 0.225 + 0.045 * Math.sin(t * 2.37) + 0.272 * push;
      instance.position.set(
        i ? x : bite ? bobber.x : boatX,
        level + 0.011,
        i ? z : bite ? bobber.z : boat.root.position.z,
      );
      instance.scale.set(radius, i ? radius : radius * 0.67, 1);
      instance.updateMatrix();
      ripples.setMatrixAt(i, instance.matrix);
    }
    ripples.instanceMatrix.needsUpdate = true;
    fishes.forEach(({ root, tail }, i) => {
      root.visible = !ice;
      const a = (i * TAU) / fishes.length + t * (0.093 + i * 0.004);
      const x = 4.084 * Math.sin(a);
      root.position.set(
        x,
        -0.064 + 0.063 * Math.sin(2 * a + i),
        riverZ(x) + 1.178 * Math.cos(a) + 0.09 * Math.sin(9 * a),
      );
      const dx = 4.084 * Math.cos(a);
      root.rotation.y = Math.atan2((riverZ(x - 0.1) - riverZ(x + 0.1)) * 5 * dx + 1.178 * Math.sin(a), dx);
      tail.rotation.y = 0.45 * Math.sin(t * 6 + i);
    });
  }
  function reflect(renderer, camera, sky, dt, low) {
    uniforms.sunDirection.value.copy(sky.direction);
    elapsed += dt;
    const moving = !camera.matrixWorld.equals(lastCamera);
    if (!interrupted && elapsed < (moving ? (low ? 0.104 : 0.033) : low ? 1 : 0.22)) return;
    interrupted = false;
    elapsed = 0;
    lastCamera.copy(camera.matrixWorld);
    const w = Math.round((low ? 320 : 690) * Math.min(1, camera.aspect / 1.2));
    mirror.setSize(w, Math.min(670, Math.round(w / camera.aspect)));
    view.copy(camera, false);
    view.position.y = 2 * level - camera.position.y;
    camera.getWorldDirection(mirrorDir);
    mirrorDir.y *= -1;
    view.lookAt(mirrorDir.add(view.position));
    view.updateMatrixWorld();
    projection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse);
    water.visible = bottom.visible = ripples.visible = false;
    const previous = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    const clip = renderer.clippingPlanes[0];
    clip.constant = -level;
    sky.dome.position.copy(view.position);
    renderer.setRenderTarget(mirror);
    renderer.render(scene, view);
    renderer.setRenderTarget(null);
    sky.dome.position.copy(camera.position);
    renderer.shadowMap.autoUpdate = previous;
    clip.constant = 99;
    water.visible = bottom.visible = ripples.visible = true;
  }
  return {
    update,
    reflect,
    tap,
    boat,
    fishes,
    invalidate: () => {
      interrupted = true;
    },
  };
}
