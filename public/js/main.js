import { animals } from './animals.js';
import { frameFor, cameraGuard, allowPan, obscuredByHouse } from './framing.js';
import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { clamp, vec, ease, shade, directLight } from './blocks.js';
import { BENCH, PIER, GROUND, HOUSE } from './layout.js';
import { landscape } from './world.js';
import { elevation } from './valley.js';
import { waterworks } from './waterworks.js';
import { aqueduct } from './aqueduct.js';
import { lighting } from './lighting.js';
import { createSky } from './sky.js';
import { makeRiver } from './river.js';
import { orchard } from './orchard.js';
import { garden, CROPS, GARDEN_KEY, GROW_MS, loadGarden, newGarden, stage, tend } from './garden.js';
export const gardenModel = { CROPS, GARDEN_KEY, GROW_MS, loadGarden, newGarden, stage, tend };
import { countryside } from './weather.js';
import { study } from './study.js';
import { scholar } from './scholar.js';

const CAMERA_LIMITS = {
  courtyard: [3.31, 56, Infinity, 0.051, 1.724],
  backyard: [2.87, 44, Infinity, 0.071, 1.73],
  river: [3.32, 48, Infinity, 0.064, 1.758],
  aqueduct: [15.9, 29.84, 0.52, 1.18, 1.798],
  room: [4.5, 8.65, 0.211, 1.414, 1.559],
  garden: [4.334, 13.625, 0.591, 0.167, 1.29],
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
    stopped = true;
    stopDrawing();
    api.fail();
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.06, 260);
  const orbit = camera.clone();
  const controls = new OrbitControls(orbit, canvas);
  controls.screenSpacePanning = false;
  controls.panSpeed = 0.868;
  controls.enableDamping = !state.reduce;
  controls.dampingFactor = 0.12;
  controls.rotateSpeed = 0.42;
  controls.zoomSpeed = 0.72;
  controls.minPolarAngle = 0.21;
  controls.maxPolarAngle = Math.PI * 0.497;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
  const sky = createSky(scene);
  const land = landscape(scene);
  const guard = cameraGuard(land.hills.sample);
  let handMoved = false;
  controls.addEventListener('start', () => {
    handMoved = true;
  });
  const conduit = aqueduct(scene);
  const canals = waterworks(scene);
  let room, books;
  const water = makeRiver(scene);
  const tree = orchard(scene);
  const weather = countryside(scene);
  const field = garden(scene);
  const person = scholar(scene);
  const visitors = animals(scene);
  const contact = shade(scene, 0, 0, 0, 1.16, 0.72, 0.44);
  const outdoor = [
    ...visitors.targets,
    land.hut.backWindow,
    land.estate.tea,
    land.estate.hall.hit,
    ...land.targets,
    field.hit,
    canals.hit,
    person.hit,
    water.boat.hit,
    tree.body,
    tree.crown,
    ...conduit.targets,
  ];
  const bobber = new THREE.Vector3();
  const pointer = new THREE.Vector2(),
    ray = new THREE.Raycaster();
  const seen = new Set();
  let riverPose, flight;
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
  let pending = 0,
    timer = 0,
    stopped = false;
  function stopDrawing() {
    clearTimeout(timer);
    cancelAnimationFrame(pending);
    pending = lastTime = 0;
  }
  function requestDraw() {
    if (pending || stopped || document.hidden) return;
    clearTimeout(timer);
    pending = requestAnimationFrame(animate);
  }
  function animate(now) {
    pending = 0;
    if (stopped || document.hidden || api.reading()) {
      lastTime = 0;
      return;
    }
    frame(now);
    if (!state.reduce || transition || flight) {
      requestDraw();
      return;
    }
    if (pending) return;
    const growing = state.garden.beds.some((b) => b?.watered && Date.now() - b.watered < 35000);
    const angling = active === 'fishing' && (state.fishing === 'wait' || state.fishing === 'bite');
    if (angling || growing || tree.hasDrops()) {
      timer = setTimeout(requestDraw, angling ? 100 : 500);
    } else {
      lastTime = 0;
      if (state.realtime) timer = setTimeout(requestDraw, 60100 - (Date.now() % 60000));
    }
  }
  controls.addEventListener('change', () => {
    if (state.reduce) water.invalidate();
    requestDraw();
  });
  function changed() {
    renderer.shadowMap.needsUpdate = true;
    water.invalidate();
    requestDraw();
  }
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
    guard.reset();
    handMoved = false;
    const f = frameFor(view, innerWidth, innerHeight);
    controls.enableDamping = false;
    controls.update();
    orbit.position.copy(f.eye);
    controls.target.copy(f.at);
    const [min, max, azimuth, lowAngle, highAngle] = CAMERA_LIMITS[view];
    controls.enablePan = view === 'river' || view === 'courtyard' || view === 'backyard';
    controls.touches.TWO = controls.enablePan ? THREE.TOUCH.DOLLY_PAN : THREE.TOUCH.DOLLY_ROTATE;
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
    poseCamera(0);
    changed();
  }
  function poseCamera(dt) {
    if (controls.enablePan) allowPan(orbit.position, controls.target);
    camera.position.copy(orbit.position);
    camera.quaternion.copy(orbit.quaternion);
    if (controls.enablePan) guard.constrain(camera.position, dt);
    if (active === 'aqueduct') {
      const p = camera.position;
      const focus = controls.target;
      let height = p.y;
      const side = ease(clamp((Math.abs(controls.getAzimuthalAngle() - 0.123) - 0.133) / 0.278, 0, 1));
      for (let i = 1; i <= 16; i++) {
        const a = i / 16;
        const h = elevation(focus.x + a * (p.x - focus.x), focus.z + a * (p.z - focus.z));
        const clearance = 1.829 + side * (a > 0.598 ? 4.012 : 1.376);
        height = Math.max(height, focus.y + (h + clearance - focus.y) / a);
      }
      p.y = height;
      camera.lookAt(focus);
    }
    if (flight) {
      const t = clamp((performance.now() - flight.start) / 1480, 0, 1);
      const u = ease(t);
      const lift = Math.sin(u * Math.PI);
      const stop = frameFor(active, innerWidth, innerHeight).fov;
      camera.fov = flight.fov + (stop - flight.fov) * u + lift * 4.5;
      camera.updateProjectionMatrix();
      camera.position.lerp(flight.eye, 1 - u);
      camera.position.y += lift * 8.9;
      const aim = camera
        .getWorldDirection(vec(0, 0, 0))
        .multiplyScalar(controls.getDistance())
        .add(camera.position);
      camera.lookAt(flight.focus.clone().lerp(aim, u));
      if (t >= 1) {
        flight = null;
        controls.enabled = true;
      }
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
    if (change && !handMoved) frameCamera(active);
    else projection(frameFor(active, innerWidth, innerHeight));
    requestDraw();
  }
  function goTo(view, restore) {
    active = view;
    field.indicator.visible = active === 'garden' && !state.quiet;
    lastMode = '';
    api.tip(null);
    controls.enabled = true;
    frameCamera(view);
    if (restore && riverPose) {
      controls.target.copy(riverPose.target);
      orbit.position
        .setFromSphericalCoords(riverPose.distance, riverPose.phi, riverPose.theta)
        .add(controls.target);
      controls.update();
      handMoved = riverPose.moved;
      guard.reset();
      poseCamera(0);
    }
    updateGarden();
  }
  function navigate(view, resetFrame) {
    if (active === 'river' && view !== 'river' && !flight)
      riverPose = {
        moved: handMoved,
        distance: controls.getDistance(),
        phi: controls.getPolarAngle(),
        theta: controls.getAzimuthalAngle(),
        target: controls.target.clone(),
      };
    if (resetFrame) riverPose = null;
    const restore = view === 'river' && active !== 'river' && !resetFrame;
    const travel =
      !flight &&
      !state.reduce &&
      !resetFrame &&
      ((active === 'river' && view === 'aqueduct') || (active === 'aqueduct' && view === 'river'));
    flight = null;
    if (view === 'room' && !room) {
      room = study();
      if (books) room.addBooks(books);
      new THREE.TextureLoader().load('/content/scroll.webp', (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        room.artwork.map = texture;
        room.artwork.needsUpdate = true;
        requestDraw();
      });
    }
    const throughDoor = view === 'room' || active === 'room';
    transition = null;
    opening = 0;
    canvas.style.opacity = '';
    if (resetFrame || !throughDoor || state.reduce || active === view) {
      if (travel) {
        flight = {
          eye: camera.position.clone(),
          focus: controls.target.clone(),
          fov: camera.fov,
          start: performance.now(),
        };
      }
      goTo(view, restore);
      if (flight) controls.enabled = false;
      return;
    }
    transition = { to: view, start: performance.now(), swapped: false, restore };
    controls.enabled = false;
    api.tip(null);
  }
  function crossing(now) {
    const f = clamp((now - transition.start) / 710, 0, 1);
    if (!transition.swapped && f >= 0.52) {
      transition.swapped = true;
      goTo(transition.to, transition.restore);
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
    if (mode === 'porch') person.place('stand', HOUSE.x + 0.31, GROUND + 0.856, HOUSE.z + 0.428, 0.256);
    if (mode === 'snow') person.place('snow', PIER.x, GROUND + 0.516, PIER.z - 0.681, 0.427);
    const { x, y, z } = person.root.position;
    contact.position.set(x, mode === 'fish' || mode === 'read' ? y - 0.012 : y - 0.509, z);
    changed();
  }
  const targetsAt = () => {
    if (active === 'room') return room.targets;
    if (active === 'aqueduct') return [];
    if (active === 'garden') return field.targets;
    const items = active === 'fishing' ? [person.hit] : outdoor;
    return person.rod.root.visible ? [...items, ...person.rod.targets] : items;
  };
  const cursor = vec(0, 0, 0);
  function clearLine(point, id) {
    const start = camera.position;
    if (controls.enablePan && id !== 'door' && obscuredByHouse(start, point)) return false;
    if (id !== 'aqueduct' && !controls.enablePan) return true;
    const range = start.distanceTo(point);
    const steps = Math.min(135, Math.ceil(range / 0.44));
    for (let i = 1; i < steps; i++) {
      cursor.lerpVectors(start, point, i / steps);
      if (Math.max(Math.abs(cursor.x), Math.abs(cursor.z)) >= 63.9) continue;
      if (land.hills.sample(cursor.x, cursor.z).y > cursor.y + 0.08) return false;
    }
    return true;
  }
  function hit(x, y, touch) {
    if (transition || flight) return null;
    pointer.set((2 * x) / realWidth - 1, 1 - (2 * y) / realHeight);
    ray.setFromCamera(pointer, camera);
    const fruit = controls.enablePan ? tree.fruitHits() : [];
    const objects = targetsAt();
    const hits = ray.intersectObjects(objects, false);
    if (fruit.length) ray.intersectObjects(fruit, false, hits);
    for (const item of hits) {
      const { id } = item.object.userData;
      if (!clearLine(item.point, id)) continue;
      if (id === 'rest' && visitors.cat.pose.rest > 0 && hits.some((h) => h.object.parent === visitors.cat.root))
        continue;
      if (touch && active === 'room' && id.startsWith('journal:')) return { id: 'diary' };
      return item.object.userData;
    }
    if (!touch) return null;
    let best = null,
      radius = 23;
    for (const mesh of [...objects, ...fruit]) {
      if (!['fruit', 'mail', 'boat', 'works', 'cast', 'natume', 'irrigate', 'animal'].includes(mesh.userData.id))
        continue;
      const point = mesh.getWorldPosition(new THREE.Vector3());
      const projected = point.clone().project(camera);
      if (projected.z < 0 || projected.z > 1) continue;
      const delta = Math.hypot(
        ((projected.x - pointer.x) * realWidth) / 2,
        ((projected.y - pointer.y) * realHeight) / 2,
      );
      if (delta >= radius || !clearLine(point, mesh.userData.id)) continue;
      radius = delta;
      best = mesh.userData;
    }
    return best;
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
    if (
      transition ||
      flight ||
      !p ||
      performance.now() - p.t > 640 ||
      Math.hypot(e.clientX - p.x, e.clientY - p.y) > 7
    )
      return;
    const item = hit(e.clientX, e.clientY, e.pointerType !== 'mouse');
    if (!item) {
      api.act('', null);
      return;
    }
    api.act(item?.id || '', item);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || e.buttons) return;
    const obj = hit(e.clientX, e.clientY, false);
    canvas.style.cursor = obj ? 'pointer' : 'grab';
    api.tip(obj?.label, e.clientX, e.clientY);
  });
  canvas.addEventListener('pointerleave', () => {
    api.tip(null);
  });
  function handle(id, item) {
    switch (id) {
      case 'animal':
        if (state.reduce) api.toast(item.label);
        else visitors.greet(item.index);
        return;
      case 'natume':
        (active === 'room' ? room.artist : person).greet();
        api.toast('你好，我是 Natume。欢迎来河边坐坐。');
        return;
      case 'tree':
        api.toast(tree.shakeTree(state.season, state.reduce));
        changed();
        return;
      case 'fruit':
        if (tree.collect(item?.date ?? tree.fruitHits()[0]?.userData.date)) {
          api.collect();
          changed();
        } else api.toast('先摇一摇枣树，等枣子落地。');
        return;
      case 'boat':
        if (water.tap(performance.now() / 1000, state.season === 'winter')) api.latest();
        else api.toast('再点一次纸船，读最新日记。');
        return;
    }
  }
  function frame(now) {
    const raw = lastTime ? Math.max(0, (now - lastTime) / 1000) : 0;
    const dt = Math.min(raw, 0.074);
    lastTime = now;
    if (state.quality === 'auto' && !state.reduce && !low && raw > 0 && !api.reading()) {
      sample += Math.min(raw, 0.25);
      frames++;
      if (sample > 7) {
        if (frames / sample < 27) quality('low');
        sample = frames = 0;
      }
    }
    const elapsed = state.reduce ? Math.min(raw, 1) : dt;
    t += elapsed;
    api.tick(now);
    if (transition) crossing(now);
    if (currentSeason !== state.season) setSeason();
    controls.enableDamping = !state.reduce;
    if (active === 'room') {
      controls.update();
      poseCamera(dt);
      room.update(state, camera, state.reduce ? 0 : t, dt);
      directLight(sky.direction, 0, 0);
      if (t - shadowTime > 0.42) {
        renderer.shadowMap.needsUpdate = true;
        shadowTime = t;
      }
      draw(room.scene, camera, low, null, 0);
      return;
    }
    const night = sky.update(state, state.reduce ? 0 : t);
    const vista = Math.max(0, controls.getDistance() - 17.52);
    scene.fog.near += vista * 1.18;
    scene.fog.far += vista;
    conduit.update(state, sky, night, state.reduce ? 0 : t);
    directLight(sky.direction, (1 - night) * (state.rain ? 0.42 : 1), state.rain ? 1 : 0.39);
    land.hills.update(night);
    land.bridge.update(night);
    canals.update(state, state.reduce ? 0 : t, night);
    if (Math.abs(oldHour - state.hour) > 0.06) {
      oldHour = state.hour;
      changed();
    }
    if (t - gardenStamp > 0.8 && state.garden.beds.some((b) => b?.watered && Date.now() - b.watered < 33500))
      updateGarden();
    positionScholar();
    visitors.update(dt, state, night);
    field.animate(dt, state.reduce, state.rain);
    weather(state, state.reduce ? 0 : t, night);
    person.update(t, dt, state.reduce);
    person.cast(active === 'fishing' ? state.fishing : null, t, state.reduce);
    land.hut.update(state, night, opening);
    tree.update(t, elapsed, state.reduce);
    person.rod.float.getWorldPosition(bobber);
    water.update(state, state.reduce ? 0 : t, state.reduce ? 0 : dt, night, bobber);
    controls.update();
    poseCamera(dt);
    land.estate.update(state.reduce ? 0 : t, night, camera.position);
    sky.dome.position.copy(camera.position);
    if (t - shadowTime > (low ? 0.48 : 0.133)) {
      renderer.shadowMap.needsUpdate = true;
      shadowTime = t;
    }
    water.reflect(renderer, camera, sky, dt, low);
    draw(scene, camera, low, sky.direction, state.rain ? 0 : (1 - night) * 1.24);
  }
  function reset() {
    transition = null;
    flight = null;
    controls.enabled = true;
    canvas.style.opacity = '';
    opening = 0;
    controls.reset();
    frameCamera(active);
  }
  function quiet() {
    field.indicator.visible = active === 'garden' && !state.quiet;
    projection(frameFor(active, innerWidth, innerHeight));
    changed();
  }
  function capture() {
    frame(performance.now());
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
    stopDrawing();
    if (!document.hidden) updateGarden();
  });
  frame(performance.now());
  function addBooks(entries) {
    books = entries;
    room?.addBooks(entries);
    requestDraw();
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
    selectBed(i) {
      field.select(i);
      requestDraw();
    },
    waterBed: field.water,
  };
}
