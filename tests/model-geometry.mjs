import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import * as THREE from '../public/vendor/three.module.js';
import { angling, VIEWS, paperLights } from '../public/js/activities.js';
import { clearPolarAngle, frameFor } from '../public/js/framing.js';
import { landscape, GROUND, PIER, shore, riverWidth } from '../public/js/world.js';
import { garden, loadGarden, newGarden, stage, tend, GROW_MS } from '../public/js/garden.js';
import { study } from '../public/js/study.js';
import { orchard } from '../public/js/orchard.js';
import { makeRiver } from '../public/js/river.js';
import { scholar } from '../public/js/scholar.js';
import { markdown } from '../public/js/hut.js';

const river = new THREE.Scene();
const yard = landscape(river);
const field = garden(river);
const person = scholar(river);
const tree = orchard(river);
const water = makeRiver(river);
const room = study();
const autumn = { season: 'autumn', rain: false, hour: 8.5, reduce: false, view: 'river' };
const sizes = [
  [320, 568],
  [360, 740],
  [390, 844],
  [430, 932],
  [667, 375],
  [768, 1024],
  [844, 390],
  [1024, 768],
  [1280, 720],
  [1920, 1080],
];

function lens(view, width, height) {
  const f = frameFor(view, width, height);
  const camera = new THREE.PerspectiveCamera(f.fov, width / height, 0.06, 260);
  if (f.dx || f.dy) camera.setViewOffset(width, height, f.dx, f.dy, width, height);
  camera.position.copy(f.eye);
  camera.lookAt(f.at);
  camera.updateMatrixWorld();
  return camera;
}
function at(camera, mesh) {
  const p = mesh.getWorldPosition(new THREE.Vector3()).project(camera);
  assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1, '目标在画面内 ' + mesh.userData.id);
  return p;
}
function pickAt(camera, mesh, objects) {
  const ray = new THREE.Raycaster();
  ray.setFromCamera(at(camera, mesh), camera);
  return ray.intersectObjects(objects, false)[0]?.object;
}

test('书斋门扇对称，门外保留信匣、长椅和路牌', () => {
  river.updateMatrixWorld(true);
  const [left, right] = yard.hut.doors;
  assert.equal(left.position.x, -right.position.x);
  yard.hut.update(autumn, 0, 1);
  assert.equal(left.rotation.y, -right.rotation.y);
  assert.ok(left.rotation.y > 1.4);
  assert.deepEqual(
    yard.targets.map((t) => t.userData.id),
    ['door', 'mail', 'rest', 'works'],
  );
  for (const [w, h] of sizes) {
    const camera = lens('river', w, h);
    const list = [...yard.targets, field.hit, tree.crown, tree.body];
    for (const mesh of [yard.hut.hit, field.hit, tree.body]) {
      assert.equal(pickAt(camera, mesh, list)?.userData.id, mesh.userData.id, w + '×' + h + ' ' + mesh.userData.id);
    }
  }
});

test('六畦互不重叠，房屋墙体和屋顶不遮挡选地', () => {
  field.update(newGarden(), Date.now(), false);
  river.updateMatrixWorld(true);
  const parts = [];
  yard.hut.root.traverse((m) => {
    if (m.isMesh && m.visible && !m.material.transparent) parts.push(m);
  });
  const bounds = field.targets.map((m) => new THREE.Box3().setFromObject(m));
  bounds.forEach((b, i) => {
    for (const a of bounds.slice(i + 1)) assert.ok(!b.intersectsBox(a));
    for (const p of parts) if (!p.isInstancedMesh) assert.ok(!b.intersectsBox(new THREE.Box3().setFromObject(p)));
  });
  for (const [w, h] of sizes) {
    const camera = lens('garden', w, h);
    for (const bed of field.targets) {
      const p = at(camera, bed);
      const picked = pickAt(camera, bed, [...field.targets, ...parts]);
      assert.equal(picked?.userData.id, bed.userData.id, w + '×' + h + ' ' + bed.userData.id);
      const x = ((p.x + 1) * w) / 2,
        y = ((1 - p.y) * h) / 2;
      assert.ok(y > 46, '顶部不会遮住第 ' + bed.userData.id + ' 畦');
      if (w > 540 && w / h >= 1.02) assert.ok(x < w - (h < 645 ? 274 : 348) - 14, '横屏选地 ' + w);
      else assert.ok(y < h - (h < 645 ? 261 : 337), '竖屏选地 ' + w);
    }
  }
});

test('绕院一整圈，镜头始终高于地面且不进入任何房屋实体', () => {
  const frame = frameFor('river', 1280, 720),
    inverse = new THREE.Matrix4(),
    matrix = new THREE.Matrix4();
  const blocks = [];
  yard.hut.root.traverse((m) => {
    if (!m.isInstancedMesh || !m.visible) return;
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, matrix);
      blocks.push(
        new THREE.Box3()
          .setFromCenterAndSize(new THREE.Vector3(), new THREE.Vector3(1, 1, 1))
          .applyMatrix4(inverse.multiplyMatrices(m.matrixWorld, matrix)),
      );
    }
  });
  assert.ok(blocks.length > 100);
  for (const distance of [7.32, 12.64, 20])
    for (let i = -180; i < 180; i += 5) {
      const az = (i * Math.PI) / 180;
      const eye = new THREE.Vector3()
        .setFromSphericalCoords(distance, clearPolarAngle(az, distance, 1.559), az)
        .add(frame.at);
      assert.ok(eye.y > GROUND);
      assert.ok(
        blocks.every((b) => !b.containsPoint(eye)),
        '镜头接触屋顶 ' + i,
      );
    }
});

test('枣子落在岸上，一颗只能拾取一次，切季清除未拾果实', () => {
  tree.season('autumn');
  tree.shakeTree('autumn', false);
  for (let i = 0; i < 198; i++) tree.update(i / 60, 1 / 60, false);
  assert.equal(tree.fruitHits().length, 2);
  const d = tree.fruitHits()[0].userData.date;
  const p = d.root.position;
  assert.ok(p.y > GROUND && p.z < shore(p.x));
  assert.equal(tree.collect(d), true);
  assert.equal(tree.collect(d), false);
  tree.season('winter');
  tree.shakeTree('winter', true);
  assert.equal(tree.fruitHits().length, 0);
  assert.ok(tree.dates.every((d) => !d.root.visible));
});

test('纸船沿河移动，轻推后第二次打开日记，结冰后静止', () => {
  const bobber = new THREE.Vector3();
  water.update(autumn, 0, 0, 0, bobber);
  const start = water.boat.root.position.x;
  assert.equal(water.tap(1, false), false);
  water.update(autumn, 0.12, 0.12, 0, bobber);
  assert.ok(water.boat.root.position.x > start + 0.1);
  assert.equal(water.tap(3, false), true);
  const end = water.boat.root.position.x;
  water.update(VIEWS.winter, 1, 0.85, 0.8, bobber);
  assert.equal(water.boat.root.position.x, end);
  assert.ok(water.fishes.every((f) => !f.root.visible));
  assert.equal(water.tap(10, true), false);
  assert.equal(water.tap(16, true), false);
  assert.equal(water.tap(17, true), true);
});

test('播种、浇水、存档恢复、成熟、收获及重复操作', () => {
  const game = newGarden(),
    t = Date.now();
  assert.ok(!tend(game, 5, 'water', t));
  assert.ok(tend(game, 5, 1, t));
  assert.equal(stage(game.beds[5], t), 'dry');
  assert.ok(!tend(game, 5, 2, t));
  assert.ok(tend(game, 5, 'water', t));
  const restored = loadGarden(JSON.stringify(game));
  field.update(restored, t + 1000, false);
  const scale = field.beds[5].plant.children[0].scale.x;
  assert.equal(stage(restored.beds[5], t + GROW_MS - 1), 'growing');
  assert.ok(!tend(restored, 5, 'pick', t + GROW_MS - 1));
  field.update(restored, t + GROW_MS, false);
  assert.ok(field.beds[5].plant.children[0].scale.x > scale);
  assert.ok(tend(restored, 5, 'pick', t + GROW_MS));
  assert.ok(!tend(restored, 5, 'pick', t + GROW_MS));
  assert.deepEqual(restored.basket, [0, 1, 0]);
  field.select(5);
  assert.equal(field.indicator.position.x, field.targets[5].position.x);
  assert.throws(() => loadGarden('{"beds":[]}'));
});

test('钓鱼区分提前、咬钩与超时，人物和鱼漂位于河畔', () => {
  const game = { bite: 42, end: 69 };
  assert.equal(angling(41, game), 'wait');
  assert.equal(angling(42, game), 'bite');
  assert.equal(angling(69, game), 'over');
  person.place('fish', PIER.x, GROUND + 0.139, PIER.z + 0.076, 0.611);
  person.cast('wait', 0, false);
  const pos = person.rod.float.getWorldPosition(new THREE.Vector3());
  assert.ok(pos.z > shore(pos.x) && pos.z < shore(pos.x) + riverWidth(pos.x));
  person.cast('bite', 0, false);
  assert.ok(person.rod.float.getWorldPosition(new THREE.Vector3()).y < pos.y);
});

test('实景书架、书案、挂轴和茶席均可点选，书册来自真实日记索引', async () => {
  const index = JSON.parse(await readFile(new URL('../public/content/diary/index.json', import.meta.url), 'utf8'));
  room.addBooks(index);
  const camera = lens('room', 1280, 720);
  room.update(autumn, camera, 1, 1 / 60);
  room.scene.updateMatrixWorld(true);
  for (const id of ['diary', 'works', 'art', 'rest', 'natume', 'journal:' + index[0].slug]) {
    const obj = room.targets.find((m) => m.userData.id === id);
    assert.ok(obj, id);
    assert.equal(pickAt(camera, obj, room.targets)?.userData.id, id);
  }
  for (const entry of index) {
    const src = await readFile(new URL('../public/content/diary/' + entry.slug + '.md', import.meta.url), 'utf8');
    assert.ok(markdown(src).includes(entry.title));
  }
  const html = markdown(await readFile(new URL('../public/content/works.md', import.meta.url), 'utf8'));
  for (const view of ['room', 'garden', 'fishing']) assert.ok(html.includes('/?view=' + view));
});

test('浇水后土地变深，成熟后复原，减少动态效果时风车停止', () => {
  const data = newGarden();
  const now = Date.now();
  assert.ok(tend(data, 4, 'water', now));
  field.water(4);
  field.update(data, now, false);
  assert.ok(field.beds[4].soil.material.color.r < 1);
  field.animate(0.22, false, true);
  const angle = field.rotor.rotation.z;
  assert.ok(angle < 0);
  field.animate(0.14, true, true);
  assert.equal(angle, field.rotor.rotation.z);
  field.update(data, now + GROW_MS, false);
  assert.equal(field.beds[4].soil.material.color.r,1);
  field.update(data, now + GROW_MS, true);
  assert.equal(field.beds[5].cap.visible, true);
  assert.equal(field.beds[0].cap.visible, false);
});

test('节日纸灯与普通日期分开，四时画轴的时令各不相同', () => {
  assert.equal(paperLights(new Date(2026, 1, 17, 12)), true);
  assert.equal(paperLights(new Date(2026, 8, 25, 12)), true);
  assert.equal(paperLights(new Date(2026, 11, 12, 12)), false);
  for (const [season, v] of Object.entries(VIEWS)) {
    assert.equal(v.season, season);
    yard.season(season);
    tree.season(season);
    yard.hut.update(v, 0, 0);
    room.update(v, lens('room', 390, 844), 1, 1 / 60);
    assert.equal(
      tree.dates.some((d) => d.root.visible),
      season === 'autumn' || season === 'summer',
    );
  }
});

test('菜园存档在异常输入时不接受非法作物和负库存', () => {
  const data = newGarden();
  assert.equal(tend(data, 5, -1, Date.now()), '');
  assert.equal(tend(data, 5, '0', Date.now()), '');
  data.basket[0] = -1;
  assert.throws(() => loadGarden(JSON.stringify(data)));
  data.basket[0] = 0;
  data.beds[2].crop = 999;
  assert.throws(() => loadGarden(JSON.stringify(data)));
});
