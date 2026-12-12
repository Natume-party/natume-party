import { frameFor, clearPolarAngle } from './framing.js';
import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { clamp, vec, ease, shade } from './blocks.js';
import { BENCH, PIER, GROUND, landscape } from './world.js';
import { lighting } from './lighting.js';
import { createSky } from './sky.js';
import { makeRiver } from './river.js';
import { orchard } from './orchard.js';
import { garden } from './garden.js';
import { countryside } from './weather.js';
import { study } from './study.js';
import { scholar } from './scholar.js';

const CAMERA_LIMITS = {
  river: [7.32, 20, Infinity, 0.163, 1.559],
  room: [4.5, 8.65, 0.211, 1.414, 1.559],
  garden: [3.2, 7.22, 0.361, 0.284, 1.108],
  fishing: [3.5, 8, 0.825, 0.163, 1.469],
};

function activity(view, { rain, season, hour }) {
  if (view === 'fishing') return 'fish';
  if (rain) return 'porch';
  if (season === 'winter') return 'snow';
  if (hour >= 12 && hour < 17) return 'read';
  if (hour >= 18 || hour < 6) return 'porch';
  return 'fish';
}

export function createWorld(state, api) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.clippingPlanes = [new THREE.Plane(vec(0, 1, 0), 99)];
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const draw = lighting(renderer);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', '江南河畔与书斋，使用探索与设置可选择场景中的物件');
  document.getElementById('app').append(canvas);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    renderer.setAnimationLoop(null);
    api.fail();
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.06, 260);
  const orbit = camera.clone();
  const controls = new OrbitControls(orbit, canvas);
  controls.enablePan = false;
  controls.enableDamping = !state.reduce;
  controls.dampingFactor = 0.12;
  controls.rotateSpeed = 0.42;
  controls.zoomSpeed = 0.72;
  controls.minPolarAngle = 0.21;
  controls.maxPolarAngle = Math.PI * 0.497;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
  const sky = createSky(scene);
  const land = landscape(scene);
  let room, books;
  const water = makeRiver(scene);
  const tree = orchard(scene);
  const weather = countryside(scene);
  const field = garden(scene);
  const person = scholar(scene);
  const contact = shade(scene, 0, 0, 0, 1.16, 0.72, 0.44);
  const outdoor = [...land.targets, field.hit, person.hit, water.boat.hit, tree.body, tree.crown];
  const bobber = new THREE.Vector3();
  const pointer = new THREE.Vector2(),
    ray = new THREE.Raycaster();
  const seen = new Set();
  let transition = null,
    active = 'river',
    currentSeason = '',
    lastMode = '',
    shadowTime = 0,
    oldHour = -1;
  let lastTime = 0,
    t = 0,
    low = false,
    sample = 0,
    frames = 0,
    opening = 0;
  let gardenStamp = 0,
    realWidth = 0,
    realHeight = 0,
    pointerStart = null;
  const changed = () => {
    renderer.shadowMap.needsUpdate = true;
    water.invalidate();
  };
  function quality(mode) {
    low = mode === 'low';
    const rate = low ? 1 : mode === 'high' ? 2 : 1.55;
    renderer.setPixelRatio(Math.min(devicePixelRatio, rate));
    renderer.setSize(innerWidth, innerHeight);
    const resolution = low ? 1024 : 2048;
    if (sky.sun.shadow.mapSize.x !== resolution) {
      sky.sun.shadow.mapSize.set(resolution, resolution);
      sky.sun.shadow.map?.dispose();
      sky.sun.shadow.map = null;
    }
    sample = frames = 0;
    changed();
  }
  function projection(f) {
    orbit.fov = camera.fov = f.fov;
    if ((f.dx || f.dy) && !state.quiet)
      camera.setViewOffset(innerWidth, innerHeight, f.dx, f.dy, innerWidth, innerHeight);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function frameCamera(view) {
    const f = frameFor(view, innerWidth, innerHeight);
    controls.enableDamping = false;
    controls.update();
    orbit.position.copy(f.eye);
    controls.target.copy(f.at);
    const [min, max, azimuth, lowAngle, highAngle] = CAMERA_LIMITS[view];
    controls.minDistance = min;
    controls.maxDistance = max;
    controls.minAzimuthAngle = -azimuth;
    controls.maxAzimuthAngle = azimuth;
    controls.minPolarAngle = lowAngle;
    controls.maxPolarAngle = highAngle;
    projection(f);
    controls.update();
    controls.saveState();
    controls.enableDamping = !state.reduce;
    poseCamera();
    changed();
  }
  function poseCamera() {
    camera.position.copy(orbit.position);
    camera.quaternion.copy(orbit.quaternion);
    if (active === 'river') {
      const theta = controls.getAzimuthalAngle();
      const distance = controls.getDistance();
      const phi = clearPolarAngle(theta, distance, controls.getPolarAngle());
      camera.position.setFromSphericalCoords(distance, phi, theta).add(controls.target);
      camera.lookAt(controls.target);
    }
    camera.updateMatrixWorld();
  }
  function fit() {
    const w = innerWidth,
      h = innerHeight;
    if (w === realWidth && h === realHeight) return;
    const turned = Math.sign(w - h) !== Math.sign(realWidth - realHeight);
    const change = !realWidth || Math.abs(w - realWidth) > 60 || turned;
    realWidth = w;
    realHeight = h;
    orbit.aspect = camera.aspect = w / h;
    renderer.setSize(w, h);
    if (change) frameCamera(active);
    else projection(frameFor(active, innerWidth, innerHeight));
  }
  function goTo(view) {
    active = view;
    field.indicator.visible = active === 'garden' && !state.quiet;
    lastMode = '';
    api.tip(null);
    controls.enabled = true;
    frameCamera(view);
    updateGarden();
  }
  function navigate(view) {
    if (view === 'room' && !room) {
      room = study();
      if (books) room.addBooks(books);
      new THREE.TextureLoader().load('/content/scroll.webp', (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        room.artwork.map = texture;
        room.artwork.needsUpdate = true;
      });
    }
    const throughDoor = view === 'room' || active === 'room';
    transition = null;
    opening = 0;
    canvas.style.opacity = '';
    if (!throughDoor || state.reduce || active === view) {
      goTo(view);
      return;
    }
    transition = { to: view, start: performance.now(), swapped: false };
    controls.enabled = false;
    api.tip(null);
  }
  function crossing(now) {
    const f = clamp((now - transition.start) / 710, 0, 1);
    if (!transition.swapped && f >= 0.52) {
      transition.swapped = true;
      goTo(transition.to);
      controls.enabled = false;
    }
    const progress = ease(clamp(f < 0.52 ? f / 0.52 : (1 - f) / 0.48, 0, 1));
    opening = progress;
    canvas.style.opacity = String(1 - Math.pow(progress, 2));
    camera.fov = frameFor(active, innerWidth, innerHeight).fov * (1 - progress * 0.115);
    camera.updateProjectionMatrix();
    changed();
    if (f >= 1) {
      transition = null;
      controls.enabled = true;
      canvas.style.opacity = '';
    }
  }
  function updateGarden() {
    field.update(state.garden, Date.now(), state.season === 'winter');
    gardenStamp = t;
    changed();
  }
  function setSeason() {
    currentSeason = state.season;
    land.season(currentSeason);
    tree.season(currentSeason);
    updateGarden();
    changed();
  }
  function positionScholar() {
    const mode = activity(active, state);
    if (mode === lastMode) return;
    lastMode = mode;
    if (mode === 'fish') person.place(mode, PIER.x, GROUND + 0.139, PIER.z + 0.076, 0.611);
    if (mode === 'read') person.place(mode, BENCH.x, GROUND + 0.486, BENCH.z, 0.26);
    if (mode === 'porch') person.place('stand', -3.34, GROUND + 0.856, -3.352, 0.256);
    if (mode === 'snow') person.place('snow', PIER.x, GROUND + 0.516, PIER.z - 0.681, 0.427);
    const { x, y, z } = person.root.position;
    contact.position.set(x, mode === 'fish' || mode === 'read' ? y - 0.012 : y - 0.509, z);
    changed();
  }
  const targetsAt = () => {
    if (active === 'room') return room.targets;
    if (active === 'garden') return field.targets;
    if (active === 'fishing') return [person.rod.hit, person.hit];
    return outdoor;
  };
  function hit(x, y) {
    pointer.set((2 * x) / realWidth - 1, 1 - (2 * y) / realHeight);
    ray.setFromCamera(pointer, camera);
    const closest = (meshes) => ray.intersectObjects(meshes, false)[0]?.object;
    const float = active === 'river' && person.rod.root.visible && closest([person.rod.hit]);
    const obj = (active === 'river' && closest(tree.fruitHits())) || float || closest(targetsAt());
    if (obj) return obj.userData;
    return null;
  }
  canvas.addEventListener('pointerdown', (e) => {
    seen.add(e.pointerId);
    pointerStart = seen.size === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
    api.tip(null);
  });
  function clearPointer(e) {
    seen.delete(e.pointerId);
    pointerStart = null;
  }
  canvas.addEventListener('pointercancel', clearPointer);
  canvas.addEventListener('pointerup', (e) => {
    const p = pointerStart;
    clearPointer(e);
    if (transition || !p || performance.now() - p.t > 640 || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 7)
      return;
    const item = hit(e.clientX, e.clientY);
    if (!item) {
      api.act('', null);
      return;
    }
    api.act(item?.id || '', item);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || e.buttons) return;
    const obj = hit(e.clientX, e.clientY);
    canvas.style.cursor = obj ? 'pointer' : 'grab';
    api.tip(obj?.label, e.clientX, e.clientY);
  });
  canvas.addEventListener('pointerleave', () => {
    api.tip(null);
  });
  function handle(id, item) {
    switch (id) {
      case 'natume':
        (active === 'room' ? room.artist : person).greet();
        api.toast('你好，我是 Natume。欢迎来河边坐坐。');
        return;
      case 'tree':
        api.toast(tree.shakeTree(state.season, state.reduce));
        changed();
        return;
      case 'fruit':
        if (tree.collect(item?.date ?? tree.fruitHits()[0]?.userData.date)) api.collect();
        else api.toast('先摇一摇枣树，等枣子落地。');
        return;
      case 'boat':
        if (water.tap(performance.now() / 1000, state.season === 'winter')) api.latest();
        else api.toast('再点一次纸船，读最新日记。');
        return;
    }
  }
  function frame(now, force = false) {
    if (!force && api.reading() && now - lastTime < 100) return;
    const raw = lastTime ? Math.max(0, (now - lastTime) / 1000) : 0;
    const dt = Math.min(raw, 0.074);
    lastTime = now;
    if (state.quality === 'auto' && !low && raw > 0 && !api.reading()) {
      sample += Math.min(raw, 0.25);
      frames++;
      if (sample > 7) {
        if (frames / sample < 27) quality('low');
        sample = frames = 0;
      }
    }
    t += dt;
    api.tick(now);
    if (transition) crossing(now);
    if (currentSeason !== state.season) setSeason();
    controls.enableDamping = !state.reduce;
    if (active === 'room') {
      controls.update();
      poseCamera();
      room.update(state, camera, state.reduce ? 0 : t, dt);
      if (t - shadowTime > 0.42) {
        renderer.shadowMap.needsUpdate = true;
        shadowTime = t;
      }
      draw(room.scene, camera, low, true);
      return;
    }
    const night = sky.update(state, state.reduce ? 0 : t);
    if (Math.abs(oldHour - state.hour) > 0.06) {
      oldHour = state.hour;
      changed();
    }
    if (t - gardenStamp > 0.8 && state.garden.beds.some((b) => b?.watered && Date.now() - b.watered < 33500))
      updateGarden();
    positionScholar();
    field.animate(dt, state.reduce, state.rain);
    weather(state, state.reduce ? 0 : t, night);
    person.update(t, dt, state.reduce);
    person.cast(active === 'fishing' ? state.fishing : null, t, state.reduce);
    if (active === 'river') person.rod.hit.userData.label = '河边垂钓';
    land.hut.update(state, night, opening);
    tree.update(t, dt, state.reduce);
    person.rod.float.getWorldPosition(bobber);
    water.update(state, state.reduce ? 0 : t, state.reduce ? 0 : dt, night, bobber);
    controls.update();
    poseCamera();
    sky.dome.position.copy(camera.position);
    if (t - shadowTime > (low ? 0.48 : 0.133)) {
      renderer.shadowMap.needsUpdate = true;
      shadowTime = t;
    }
    water.reflect(renderer, camera, sky, dt, low);
    draw(scene, camera, low, false);
  }
  function reset() {
    controls.reset();
    frameCamera(active);
  }
  function quiet() {
    field.indicator.visible = active === 'garden' && !state.quiet;
    projection(frameFor(active, innerWidth, innerHeight));
    changed();
  }
  function capture() {
    frame(performance.now(), true);
    canvas.toBlob((blob) => {
      if (!blob) {
        api.toast('画面保存失败，请重试。');
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'Natume-' + active + '-' + Date.now() + '.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    });
  }
  quality(state.quality);
  fit();
  addEventListener('resize', fit);
  document.addEventListener('visibilitychange', () => {
    lastTime = 0;
    renderer.setAnimationLoop(document.hidden ? null : frame);
    if (!document.hidden) updateGarden();
  });
  frame(performance.now());
  renderer.setAnimationLoop(frame);
  function addBooks(entries) {
    books = entries;
    room?.addBooks(entries);
  }
  return {
    navigate,
    handle,
    reset,
    updateGarden,
    quality,
    capture,
    quiet,
    changed,
    addBooks,
    selectBed: field.select,
    waterBed: field.water,
  };
}
