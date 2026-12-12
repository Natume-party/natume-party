import * as THREE from '../vendor/three.module.js';
import { random, TAU, vec } from './blocks.js';
import { fbm } from './valley.js';

const noise = (() => {
  const rng = random(7107),
    size = 256;
  const pixels = new Uint8Array(size * size);
  for (let i = 0; i < pixels.length; i++) pixels[i] = Math.floor(rng() * 256);
  const tex = new THREE.DataTexture(pixels, size, size, THREE.RedFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
})();

const turbulence = `
  uniform sampler2D grain;
  uniform float clock;
  uniform vec3 sunlight, horizon, zenith;
  uniform float night,cloudy,glow;
  float noise(vec2 p){
    vec2 f=fract(p);
    return texture2D(grain,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
  }
  float fbm(vec2 p){
    mat2 m=mat2(1.71,1.21,-1.21,1.71);
    return .53*noise(p)+.26*noise(m*p)+.14*noise(m*m*p)+.07*noise(m*m*m*p);
  }
`;
const position = `
  varying vec3 p;
  void main(){
    p=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const skyFragment =
  turbulence +
  `
  varying vec3 p;
  void main(){
    vec3 dir=normalize(p);
    float h=pow(clamp(dir.y*1.92,0.,1.),.54);
    vec3 sky=mix(horizon,zenith,h);
    float lum=max(dot(dir,sunlight),0.);
    float height=max(.043,dir.y);
    vec2 uv=dir.xz*1.03/(height+.083)+vec2(clock*.019,0.);
    float base=fbm(uv);
    float shape=fbm(uv*2.07+vec2(-clock*.023,base*1.207));
    float amount=smoothstep(.483-.168*cloudy,.72,mix(base,shape,.33))*smoothstep(.012,.21,dir.y);
    vec3 cloud=mix(horizon*.82,horizon*1.37,shape);
    cloud+=glow*pow(lum,8.)*vec3(.589,.371,.164);
    sky=mix(sky,cloud,amount*.867);
    float halo=.29*pow(lum,5.)+.44*pow(lum,38.)+1.35*pow(lum,255.);
    vec3 light=vec3(1.,.79,.482);
    sky+=glow*light*(halo+smoothstep(.99972,.99991,lum)*2.1);
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
  }`;

function ridge(uniforms, radius, level, layer) {
  const points = [],
    indices = [],
    treeHeight = [];
  const N = 1200,
    rows = 9;
  for (let j = 0; j <= N; j++) {
    const theta = (j * TAU) / N,
      x = Math.sin(theta),
      z = -Math.cos(theta);
    const f = (n, seed) => fbm(n * x + seed, n * z - seed);
    const style = 28 + layer * 19;
    const peaks =
      0.47 * f(3.57, style) + 0.36 * f(8.3, style + 3) + 0.14 * f(26.7, style + 4) + 0.03 * f(132, style);
    const wave = Math.pow(peaks, 1.83);
    const opening = z < 0 ? 0.056 * Math.exp(-(((x - 0.102) / 0.27) ** 2)) : 0;
    const mass = level * (0.494 + 1.542 * wave) - opening * 0.836;
    const top = Math.max(0.09, mass) * radius;
    for (let k = 0; k <= rows; k++) {
      const t = k / rows;
      const bulge = radius * (0.81 + t * 0.19 + f(6.73, style + 44) * 0.13);
      const y = -2.3 + (top + 2.3) * t;
      points.push(x * bulge, y, z * bulge);
      treeHeight.push(t);
      if (j < N && k < rows) {
        const q = j * (rows + 1) + k;
        indices.push(q, q + 1, q + rows + 1, q + 1, q + rows + 2, q + rows + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('slope', new THREE.Float32BufferAttribute(treeHeight, 1));
  g.setIndex(indices);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, layer: { value: layer } },
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 p;
      attribute float slope;
      varying float height;
      void main(){
        p=position;
        height=slope;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:
      turbulence +
      `
      varying vec3 p;
      varying float height;
      uniform float layer;
      void main(){
        vec3 d=normalize(p-cameraPosition);
        vec2 q=vec2(p.x-p.z*.62,p.y);
        float side=max(dot(d,sunlight),.0001);
        float ravine=fbm(q*vec2(.32,.19));
        float noon=1.-night;
        vec3 hills=mix(vec3(.066,.157,.155),vec3(.136,.224,.284),layer*.51);
        float canopy=noise(floor(q*7.7));
        hills*=(.514+.726*ravine+.22*canopy)*noon;
        hills+=vec3(.006,.014,.029)*night;
        float wisps=fbm(vec2(q.x*.076+clock*.005,q.y*.51));
        float fog=clamp(.17+layer*.162+cloudy*.19+(1.-smoothstep(.20,.975,height))*.627+(wisps-.49)*.224,.13,1.);
        vec3 sky=horizon*(.85+.23*wisps);
        vec3 col=mix(hills,sky,fog)+pow(side,21.)*glow*vec3(.323,.2,.097);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat);
  return m;
}

function bankMist(uniforms, radius, y, height, opacity) {
  const g = new THREE.CylinderGeometry(radius, radius, height, 100, 1, true);
  g.translate(0, y, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { ...uniforms, belt: { value: new THREE.Vector3(y, height, opacity) } },
    vertexShader: position,
    fragmentShader:
      turbulence +
      `
      uniform vec3 belt;
      varying vec3 p;
      void main(){
        float dist=distance(p,cameraPosition);
        float h=(p.y-belt.x)/belt.y;
        vec2 q=vec2((p.x-p.z*.64)*.079+clock*.015,p.y*.35+3.1);
        float detail=fbm(q+fbm(q*.718));
        float beltHeight=h+(detail-.5)*.462;
        float alpha=(1.-smoothstep(.027,.372,abs(beltHeight)))*(.258+1.13*detail)*smoothstep(.301,.642,detail);
        float nearFade=smoothstep(4.5,20.,dist)*(1.-smoothstep(.36,.494,abs(h)));
        float sun=pow(max(dot(normalize(p-cameraPosition),sunlight),0.),18.);
        vec3 color=horizon*(.792+.39*detail)+glow*vec3(.42,.228,.117)*sun;
        gl_FragColor=vec4(color,alpha*nearFade*(1.-smoothstep(11.,28.,cameraPosition.y))*belt.z*(1.+.39*cloudy));
        #include <colorspace_fragment>
      }`,
  });
  material.forceSinglePass = true;
  const m = new THREE.Mesh(g, material);
  m.renderOrder = -radius;
  return m;
}

export function atmosphere(scene, dome) {
  const uniforms = {
    grain: { value: noise },
    horizon: { value: new THREE.Color() },
    zenith: { value: new THREE.Color() },
    sunlight: { value: vec(0, 1, 0) },
    clock: { value: 0 },
    glow: { value: 0 },
    night: { value: 0 },
    cloudy: { value: 0 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(177, 32, 16),
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: position,
      fragmentShader: skyFragment,
    }),
  );
  sky.renderOrder = -90;
  dome.add(sky);
  scene.add(ridge(uniforms, 68, 0.264, 0), ridge(uniforms, 96, 0.304, 1), ridge(uniforms, 133, 0.338, 2));
  scene.add(
    bankMist(uniforms, 23, 3.16, 6.3, 0.182),
    bankMist(uniforms, 31, 5.658, 8.62, 0.24),
    bankMist(uniforms, 39, 9.38, 7.725, 0.193),
    bankMist(uniforms, 46, 6.42, 10.71, 0.522),
    bankMist(uniforms, 57, 11.44, 11.67, 0.531),
  );
  return uniforms;
}
