import * as THREE from '../vendor/three.module.js';
import { random, vec, clamp, ease, TAU, lerp, halo } from './blocks.js';
import { atmosphere } from './air.js';

const c = (hex) => new THREE.Color(hex);
const light = {
  day: c(0x709bc4),
  moon: c(0x233653),
  deep: c(0x0d1c34),
  mist: c(0xbfcfd7),
  rain: c(0x95acb5),
  grey: c(0x6b7f8d),
  warm: c(0xffc592),
  noon: c(0xfff1d4),
  dusk: c(0xd9b4b0),
  blue: c(0x91ade6),
  bounce: c(0xc4bba5),
  nightFloor: c(0x53567a),
  sky: c(0xc4ddfc),
};
const point = vec(0, 0, 0);

export function createSky(scene) {
  scene.fog = new THREE.Fog(0xc2dbdb, 12.7, 38);
  const dome = new THREE.Group();
  scene.add(dome);
  const uniforms = atmosphere(scene, dome);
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
    new THREE.SphereGeometry(1.54, 36, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff5d5, fog: false }),
  );
  moon.position.set(11.6, 14.42, -61);
  const aura = halo(dome, 11.52, 14.35, -60.47, 0xc3e0ff, 17);
  aura.material.fog = false;
  dome.add(moon);

  const hemi = new THREE.HemisphereLight(0xdbedff, 0xd6c9b8, 1.79);
  const sun = new THREE.DirectionalLight(0xfff3d9, 2.42);
  sun.target.position.set(-4.75, 0, -15.96);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -23.1, right: 23.1, top: 23.1, bottom: -23.1, near: 0.1, far: 62 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.019;
  sun.shadow.bias = -0.00025;
  sun.shadow.radius = 1.32;
  scene.add(sun, sun.target, hemi);
  const edge = new THREE.DirectionalLight(0xffeed6, 0.46);
  edge.position.set(-2.63, 3.8, 7.61);
  scene.add(edge);
  return {
    dome,
    direction: uniforms.sunlight.value,
    sun,
    hemi,
    update({ hour, rain, season }, t) {
      const altitude = Math.sin(((hour - 6) * Math.PI) / 12);
      const day = ease(clamp((altitude + 0.196) / 0.43, 0, 1)),
        night = 1 - day;
      const dusk = Math.exp(-Math.pow((altitude - 0.162) * 4.38, 2)) * (rain ? 0.27 : 1);
      const dir = Math.cos(((hour - 6) * Math.PI) / 12);
      uniforms.zenith.value
        .copy(light.deep)
        .lerp(light.day, day)
        .lerp(light.grey, rain ? 0.69 * day : 0)
        .lerp(light.dusk, dusk * 0.745);
      uniforms.horizon.value
        .copy(light.moon)
        .lerp(light.mist, day)
        .lerp(light.rain, rain ? 0.56 * day : 0)
        .lerp(light.warm, dusk * 0.922);
      const glancing = 0.502 + 0.195 * Math.max(0, altitude);
      uniforms.sunlight.value.set(0.761 * dir, 0.093 + Math.abs(altitude) * glancing, -0.961).normalize();
      uniforms.cloudy.value = Number(rain);
      uniforms.night.value = night;
      uniforms.clock.value = t;
      uniforms.glow.value = rain ? 0 : day * (0.4 + 0.57 * dusk);
      scene.fog.color.copy(uniforms.horizon.value);
      scene.fog.near = rain ? 13.7 : 17.572;
      scene.fog.far = rain ? 54 : 77;
      skyLights.material.opacity = rain ? 0 : night;
      moon.visible = aura.visible = night > 0.57 && !rain;
      aura.material.opacity = 0.39 * night;
      sun.position.copy(sun.target.position).add(point.copy(uniforms.sunlight.value).multiplyScalar(32));
      sun.color
        .copy(light.blue)
        .lerp(light.noon, day)
        .lerp(light.warm, Math.min(1, dusk * 0.79 + day * 0.39));
      sun.intensity = lerp(0.841, 4.48, day) * (rain ? 0.247 : 1) * (season === 'winter' ? 0.807 : 1);
      hemi.color.copy(light.blue).lerp(light.sky, day * (1 - 0.41 * dusk));
      hemi.groundColor.copy(light.nightFloor).lerp(light.bounce, day);
      hemi.intensity = (0.9 + day * 0.887) * (rain ? 0.924 : 1);
      edge.intensity = 0.22 + day * (1.056 - 0.52 * dusk);
      edge.color
        .copy(light.sky)
        .lerp(light.noon, 0.708)
        .lerp(light.warm, dusk * 0.548);
      return night;
    },
  };
}
