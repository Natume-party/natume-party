import * as THREE from '../vendor/three.module.js';
import { random, vec, clamp, ease, TAU, lerp, halo } from './blocks.js';
import { fbm } from './world.js';

const c = (hex) => new THREE.Color(hex);
const light = {
  day: c(0x88b0d9),
  cloud: c(0xf5f5eb),
  moon: c(0x233653),
  deep: c(0x0d1c34),
  haze: c(0xd0dfdf),
  mist: c(0xd3e2e8),
  rain: c(0x95acb5),
  grey: c(0x6b7f8d),
  warm: c(0xffc592),
  noon: c(0xfff6e7),
  dusk: c(0xd9b4b0),
  blue: c(0x91ade6),
  bounce: c(0xe0cfb6),
  nightFloor: c(0x53567a),
  sky: c(0xe1edff),
};
const nightColor = c(0x162943);
const ridgeColors = [0x68928a, 0x7395a0, 0x7793ad, 0x7e9abc].map(c);
const point = vec(0, 0, 0);

function ridge(radius, seed, height) {
  const vertices = [],
    colors = [],
    indices = [];
  const N = 1536;
  for (let j = 0; j <= N; j++) {
    const angle = (j * TAU) / N,
      x = Math.cos(angle),
      z = Math.sin(angle);
    const band = (n, q) => fbm(x * n + q + seed * 0.82, z * n - q - seed * 0.59);
    const noise = band(3, 3) * 0.68 + band(7, 7) * 0.23 + band(23, 1) * 0.071 + band(119, 8) * 0.036;
    const altitude = radius * height * (0.321 + Math.pow(noise, 1.43) * 1.654);
    for (let i = 0; i <= 6; i++) {
      const y = (i / 6) * (altitude + 1.8) - 1.8;
      vertices.push(x * radius, y, z * radius);
      const t = 0.9 + 0.158 * band(177, i * 0.63) + 0.013 * Math.sin(j * 2.73 + i * 4);
      colors.push(t, t, t, (0.12 + 0.88 * Math.pow(i / 6, 2.74)) * (0.95 + 0.043 * Math.cos(j * 0.043)));
      if (j === N || i === 6) continue;
      const k = j * 7 + i;
      indices.push(k, k + 1, k + 7, k + 7, k + 1, k + 8);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  g.setIndex(indices);
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      fog: false,
      depthWrite: false,
      transparent: true,
    }),
  );
  m.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 coordinate;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n coordinate=position;');
    shader.fragmentShader =
      'varying vec3 coordinate;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 p=floor(coordinate*12.)*.781;
      float a=fract(sin(dot(p,vec3(.157,4.418,2.634)))*429.31);
      vec3 q=floor(coordinate*3.);
      float n=fract(sin(dot(q,vec3(1.19,4.531,.13)))*981.42);
      diffuseColor.rgb*=.825+.14*n+.204*a;
      diffuseColor.a*=.83+.14*n+.151*a;
    `,
      );
  };
  m.material.forceSinglePass = true;
  m.renderOrder = -20 - seed;
  return m;
}

export function createSky(scene) {
  scene.fog = new THREE.Fog(0xc2dbdb, 12.7, 38);
  const dome = new THREE.Group();
  scene.add(dome);
  const uniforms = {
    high: { value: c(0xffffff) },
    low: { value: c(0xffffff) },
    sun: { value: vec(0, 0, 0) },
    glow: { value: 0 },
    time: { value: 0 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(164, 48, 24),
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `varying vec3 dir;
      uniform vec3 high,low,sun;
      uniform float glow,time;
      float hash(vec2 p){vec3 k=fract(vec3(p.xyx)*0.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
      float noise(vec2 p){
        vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(dir);
        float k=pow(clamp(d.y*2.15,0.,1.),0.69);
        vec3 sky=mix(low,high,k);
        vec2 p=d.xz*2.1/max(0.027,d.y)+vec2(time*0.024,0.);
        float n=noise(p)*.53+noise(p*2.3)*.29+noise(p*5.7)*.18;
        sky=mix(sky,low,smoothstep(0.52,0.78,n)*smoothstep(0.05,0.4,d.y)*0.95);
        float lum=max(dot(d,sun),0.);
        gl_FragColor=vec4(sky+vec3(1.,.74,.43)*glow*(pow(lum,18.)*.46+pow(lum,360.)*1.35+smoothstep(.99971,.99985,lum)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.renderOrder = -90;
  dome.add(sky);
  const hills = [0.096, 0.14, 0.19, 0.212].map((h, i) => {
    const mesh = ridge(34 + i * 8, i + 1, h);
    scene.add(mesh);
    return mesh;
  });
  const rng = random(770),
    stars = [];
  for (let i = 0; i < 1666; i++) {
    const a = rng() * TAU,
      y = rng() * 1.3;
    stars.push(92 * Math.cos(a), 92 * y, 92 * Math.sin(a));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
  const skyLights = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: 0xfff4d0,
      size: 1.7,
      transparent: true,
      sizeAttenuation: false,
      depthWrite: false,
      fog: false,
    }),
  );
  skyLights.renderOrder = -51;
  dome.add(skyLights);
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(2.25, 36, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff5d5, fog: false }),
  );
  moon.position.set(30, 14, -86);
  const aura = halo(dome, 30, 14, -85, 0xc2daff, 24);
  aura.material.fog = false;
  dome.add(moon);

  const hemi = new THREE.HemisphereLight(0xdbedff, 0xd6c9b8, 1.79);
  const sun = new THREE.DirectionalLight(0xfff3d9, 2.42);
  sun.target.position.set(0, 0, -2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: 0.1, far: 48 });
  sun.shadow.normalBias = 0.019;
  sun.shadow.bias = -0.00025;
  sun.shadow.radius = 2.1;
  scene.add(sun, sun.target, hemi);
  const edge = new THREE.DirectionalLight(0xffeed6, 0.46);
  edge.position.set(-4, 3, -6);
  scene.add(edge);
  return {
    dome,
    sun,
    hemi,
    update({ hour, rain, season }, t) {
      const altitude = Math.sin(((hour - 6) * Math.PI) / 12);
      const day = ease(clamp((altitude + 0.196) / 0.43, 0, 1)),
        night = 1 - day;
      const dusk = Math.exp(-Math.pow((altitude - 0.128) * 4.55, 2)) * (rain ? 0.27 : 1);
      const dir = Math.cos(((hour - 6) * Math.PI) / 12);
      uniforms.high.value
        .copy(light.deep)
        .lerp(light.day, day)
        .lerp(light.grey, rain ? 0.69 * day : 0)
        .lerp(light.dusk, dusk * 0.52);
      uniforms.low.value
        .copy(light.moon)
        .lerp(light.mist, day)
        .lerp(light.rain, rain ? 0.56 * day : 0)
        .lerp(light.warm, dusk * 0.88);
      uniforms.sun.value.set(0.32 * dir, 0.13 + altitude * 0.58, -0.95).normalize();
      uniforms.time.value = t;
      uniforms.glow.value = rain ? 0 : day * (0.4 + 0.57 * dusk);
      scene.fog.color.copy(uniforms.low.value);
      scene.fog.near = rain ? 10.9 : 14.448;
      scene.fog.far = rain ? 30 : 38;
      hills.forEach((hill, i) => {
        hill.material.color
          .copy(nightColor)
          .lerp(ridgeColors[i], day)
          .lerp(light.dusk, dusk * 0.29);
        hill.material.opacity = (rain ? 0.48 : 1) * (0.872 - 0.079 * i);
      });
      skyLights.material.opacity = rain ? 0 : night;
      moon.visible = aura.visible = night > 0.57 && !rain;
      aura.material.opacity = 0.39 * night;
      sun.position.copy(sun.target.position).add(
        point
          .set(0.94 * dir, 0.36 + Math.abs(altitude), 0.647)
          .normalize()
          .multiplyScalar(19),
      );
      sun.color
        .copy(light.blue)
        .lerp(light.noon, day)
        .lerp(light.warm, Math.min(1, dusk + day * 0.11));
      sun.intensity = lerp(0.77, 2.754, day) * (rain ? 0.16 : 1) * (season === 'winter' ? 0.83 : 1);
      hemi.color.copy(light.blue).lerp(light.sky, day);
      hemi.groundColor.copy(light.nightFloor).lerp(light.bounce, day);
      hemi.intensity = (0.81 + day * 1.202) * (rain ? 0.91 : 1);
      edge.intensity = 0.102 + day * 0.62;
      return night;
    },
  };
}
