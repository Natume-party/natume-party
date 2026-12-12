import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import * as THREE from '../public/vendor/three.module.js';
import { angling, VIEWS, paperLights } from '../public/js/activities.js';
import { cameraGuard, allowPan, frameFor, obscuredByHouse } from '../public/js/framing.js';
import { landscape, GROUND, PIER, shore, riverWidth } from '../public/js/world.js';
import { garden, loadGarden, newGarden, stage, tend, GROW_MS } from '../public/js/garden.js';
import { study } from '../public/js/study.js';
import { orchard } from '../public/js/orchard.js';
import { makeRiver } from '../public/js/river.js';
import { scholar } from '../public/js/scholar.js';
import { animals } from '../public/js/animals.js';
import { aqueduct, piers, route, LEDGE } from '../public/js/aqueduct.js';
import { onPath } from '../public/js/walks.js';
import {
  BOUNDARY,
  margin,
  FIELD,
  WATER,
  HOUSE,
  TREE,
  BENCH,
  MOON,
  PAVILION,
  POND,
  TEA,
} from '../public/js/layout.js';
import { nearShore, tributary } from '../public/js/valley.js';
import { waterworks } from '../public/js/waterworks.js';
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
  for (const distance of [3.32, 5.3, 7.32, 12.64, 16.5, 20, 28]) {
    const guard = cameraGuard(yard.hills.sample);
    for (let i = 0; i <= 360; i += 2) {
      const az = (i * Math.PI) / 180;
      const eye = new THREE.Vector3().setFromSphericalCoords(distance, 1.559, az).add(frame.at);
      guard.constrain(eye, 1 / 60);
      assert.ok(eye.y > GROUND);
      assert.ok(
        blocks.every((b) => !b.containsPoint(eye)),
        '镜头接触屋顶 ' + i,
      );
    }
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
  assert.ok(Math.hypot(p.x - TREE.x, p.z - TREE.z) < 3.45 && shore(p.x) - p.z > 1.8);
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

test('竿身与菜园在画面中重叠时，点鱼竿或鱼漂都能垂钓', () => {
  person.place('fish', PIER.x, GROUND + 0.139, PIER.z + 0.076, 0.611);
  person.cast(null, 0, false);
  const pack = animals(river);
  pack.update(0, autumn, 0);
  river.updateMatrixWorld(true);
  const items = [person.hit, ...person.rod.targets, ...pack.targets, ...yard.targets, field.hit];
  for (const [w, h] of [...sizes, [1600, 1000]]) {
    const camera = lens('river', w, h);
    for (const part of person.rod.targets) {
      assert.equal(pickAt(camera, part, items)?.userData.id, 'cast', w + '×' + h);
    }
    for (const obj of [person.hit, field.hit, ...pack.targets]) assert.equal(pickAt(camera, obj, items), obj);
  }
  for (const phase of ['ready', 'caught', 'early', 'over']) {
    person.cast(phase, 0, false);
    assert.ok(person.rod.root.visible && person.rod.float.position.y > 0.5);
    assert.ok(person.rod.targets.every((part) => part.userData.label === '抛竿'));
  }
  person.place('read', 0, 0, 0, 0);
  assert.equal(person.rod.root.visible, false);
});

test('实景书架、书案、挂轴和茶席均可点选，书册来自真实日记索引', async () => {
  const index = JSON.parse(await readFile(new URL('../public/content/diary/index.json', import.meta.url), 'utf8'));
  room.addBooks(index);
  const camera = lens('room', 1280, 720);
  room.update(autumn, camera, 1, 1 / 60);
  room.scene.updateMatrixWorld(true);
  const journals = index.slice(0, 9).map((post) => 'journal:' + post.slug);
  for (const [w, h] of [...sizes, [360, 800], [375, 812], [412, 915], [393, 852]]) {
    const view = lens('room', w, h);
    for (const id of journals) {
      const book = room.targets.find((m) => m.userData.id === id);
      const point = at(view, book);
      assert.ok(((point.x + 1) * w) / 2 >= 16, w + ' 书脊出界 ' + id);
      assert.equal(pickAt(view, book, room.targets)?.userData.id, id);
    }
  }
  for (const id of ['diary', 'works', 'art', 'rest', 'natume', ...journals]) {
    const obj = room.targets.find((m) => m.userData.id === id);
    assert.ok(obj, id);
    assert.equal(pickAt(camera, obj, room.targets)?.userData.id, id);
  }
  for (const entry of index) {
    const src = await readFile(new URL('../public/content/diary/' + entry.slug + '.md', import.meta.url), 'utf8');
    assert.ok(markdown(src).includes(entry.title));
  }
  const html = markdown(await readFile(new URL('../public/content/works.md', import.meta.url), 'utf8'));
  for (const view of ['room', 'garden', 'fishing', 'aqueduct', 'courtyard', 'backyard'])
    assert.ok(html.includes('/?view=' + view));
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
  assert.equal(field.beds[4].soil.material.color.r, 1);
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

test('水平环绕从正门到屋后不强制改变俯仰，室外平移保留相对方向', () => {
  const { at: focus } = frameFor('river', 1440, 900);
  const guard = cameraGuard(yard.hills.sample);
  for (const radius of [12.61, 16.69, 17.26, 20]) {
    for (let degree = 0; degree <= 360; degree++) {
      const requested = new THREE.Vector3()
        .setFromSphericalCoords(radius, 1.535, (degree * Math.PI) / 180)
        .add(focus);
      const eye = requested.clone();
      guard.constrain(eye, 1 / 60);
      if (degree > 154 && degree < 208) assert.ok(Math.abs(eye.y - requested.y) < 0.075, '屋后眼高改变 ' + degree);
    }
  }
  const eye = new THREE.Vector3(43, 4.2, 59),
    pan = new THREE.Vector3(32, 3.1, 41);
  const before = eye.clone().sub(pan);
  allowPan(eye, pan);
  assert.ok(eye.sub(pan).distanceTo(before) < 1e-8);
});

test('前后院隔着书斋时不透墙选择信箱和茶席', () => {
  const mail = yard.targets[1].getWorldPosition(new THREE.Vector3());
  const tea = yard.estate.tea.getWorldPosition(new THREE.Vector3());
  const front = new THREE.Vector3(HOUSE.x, 2.1, 3.15);
  const rear = new THREE.Vector3(HOUSE.x, 2.1, -18);
  assert.ok(!obscuredByHouse(front, mail) && !obscuredByHouse(rear, tea));
  assert.ok(obscuredByHouse(front, tea) && obscuredByHouse(rear, mail));
  assert.ok(!obscuredByHouse(frameFor('courtyard', 750, 897).eye, mail));
});

test('全院平面覆盖参考红线，后墙至月门保留五个以上屋身进深', () => {
  const area =
    Math.abs(
      BOUNDARY.reduce((sum, [x, z], i) => {
        const [u, v] = BOUNDARY[(i + 1) % BOUNDARY.length];
        return sum + x * v - u * z;
      }, 0),
    ) * 0.5;
  assert.ok(area >= 627.4);
  const rear = Math.min(...BOUNDARY.map(([, z]) => z));
  assert.ok(HOUSE.z - 3.568 - rear >= 5 * 3.568);
  for (const [x, z] of [
    [-10.42, -13.65],
    [-6.84, -24.63],
    [-5.12, -26.59],
    [3.73, -25.24],
    [8.21, -14.62],
  ])
    assert.ok(margin(x, z) > 0);
  for (let x = -9; x <= 1; x += 0.5)
    for (let z = -24; z <= -13; z += 0.5) {
      assert.ok(margin(x, z) > 0.81);
      assert.ok(Math.abs(yard.hills.sample(x, z).y - GROUND) < 0.05);
    }
  for (const [width, height] of [...sizes, [750, 897]]) {
    const camera = lens('courtyard', width, height);
    for (const [x, z] of BOUNDARY) {
      const p = new THREE.Vector3(x, GROUND, z).project(camera);
      assert.ok(
        Math.abs(p.x) < 0.99 && Math.abs(p.y) < 0.99,
        width + '×' + height + ' 全院取景 ' + p.x + ',' + p.y,
      );
    }
  }
});

test('书斋与菜地内退，院墙与两侧水面之间都留出河岸', () => {
  const distance = (x, z) => {
    let d = Infinity;
    for (let u = -21; u < 19; u += 0.02) d = Math.min(d, Math.hypot(u - x, shore(u) - z));
    return d;
  };
  const bounds = new THREE.Box3().setFromObject(field.hit);
  assert.ok(distance(HOUSE.x, HOUSE.z) > 11);
  assert.ok(distance(bounds.max.x, bounds.max.z) > 4.75);
  assert.ok(distance(TREE.x, TREE.z) > 3.5);
  for (let i = 0; i < BOUNDARY.length; i++) {
    const [x, z] = BOUNDARY[i],
      [u, v] = BOUNDARY[(i + 1) % BOUNDARY.length];
    for (let j = 0; j <= 20; j++) {
      const p = x + ((u - x) * j) / 20,
        q = z + ((v - z) * j) / 20;
      assert.ok(shore(p) - q > 2 && tributary(p, q) > 1.015, '河岸不足 ' + p + ',' + q);
    }
  }
});

test('石径连接钓台、桥头、书斋、茶桌和月门，不穿过房屋与池面', () => {
  for (const [x, z] of [
    [PIER.x, PIER.z - 0.75],
    [5.686, -3.878],
    [HOUSE.x, HOUSE.z + 1.17],
    [FIELD.x, FIELD.z + 2.989],
    [TEA.x, TEA.z + 1.979],
    [PAVILION.x, PAVILION.z + 2.226],
    [MOON.x, MOON.z],
  ])
    assert.ok(onPath(x, z, 0.12), x + ',' + z);
  for (const [x, z] of [
    [HOUSE.x, HOUSE.z - 1.6],
    [FIELD.x, FIELD.z],
    [POND.x, POND.z],
    [PAVILION.x, PAVILION.z],
  ])
    assert.ok(!onPath(x, z, 1.014));
});

test('后院近景可见茶亭、荷池、月门和茶桌，镜头接近亭顶时不穿瓦', () => {
  const { hall, tea } = yard.estate;
  river.updateMatrixWorld(true);
  for (const [width, height] of [...sizes, [750, 897], [1366, 768]]) {
    const camera = lens('backyard', width, height);
    for (const m of [hall.hit, tea]) {
      assert.equal(pickAt(camera, m, [hall.hit, tea, ...yard.targets]), m);
      assert.ok(!obscuredByHouse(camera.position, m.getWorldPosition(new THREE.Vector3())));
    }
    for (const [x, y, z] of [
      [PAVILION.x, 4.8, PAVILION.z],
      [MOON.x, 2, MOON.z],
      [POND.x + 3, 0.6, POND.z + 1.1],
      [POND.x, 0.6, POND.z - 2.4],
    ]) {
      const p = new THREE.Vector3(x, y, z).project(camera);
      assert.ok(Math.abs(p.x) < 0.99 && Math.abs(p.y) < 0.94, width + '×' + height + ' ' + [p.x, p.y]);
    }
  }
  const guard = cameraGuard(yard.hills.sample);
  for (let z = PAVILION.z + 5; z > PAVILION.z - 5; z -= 0.05) {
    const eye = new THREE.Vector3(PAVILION.x, GROUND + 3, z);
    guard.constrain(eye, 1 / 60);
    assert.ok(Math.abs(eye.z - PAVILION.z) > 2.24);
    assert.ok(Math.abs(eye.y - GROUND - 3) < 1e-7);
  }
});

test('荷池内四尾锦鲤独立游动，冬季结冰后隐去，春季恢复', () => {
  const estate = yard.estate;
  const { school } = estate.water;
  assert.equal(school.children.length, 4);
  yard.season('summer');
  const { eye } = frameFor('backyard', 1366, 768);
  estate.update(0, 0, eye);
  const starts = school.children.map((f) => f.position.clone());
  for (let i = 0; i < 1200; i++) {
    estate.update(i / 24, 0, eye);
    school.children.forEach((fish, j) => {
      const pos = fish.position;
      assert.ok(Math.hypot(pos.x, pos.z) < 1.92 && pos.y > 0 && pos.y < 0.059);
      for (const other of school.children.slice(j + 1)) assert.ok(pos.distanceTo(other.position) > 0.7);
    });
  }
  assert.ok(school.children.every((f, i) => f.position.distanceTo(starts[i]) > 0.2));
  yard.season('winter');
  estate.update(53, 1, eye);
  assert.equal(school.visible, false);
  yard.season('spring');
  estate.update(54, 0, eye);
  assert.equal(school.visible, true);
});

test('菜园扩建后种植面积至少为原来的三倍，后排抬高，成熟蔬菜互不遮挡选区', () => {
  const crop = newGarden();
  crop.beds = Array.from({ length: 6 }, () => ({ crop: 2, watered: 0 }));
  field.update(crop, Date.now(), false);
  field.root.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(field.hit).getSize(new THREE.Vector3());
  assert.ok(size.x * size.z > 3 * 2.97 * 2.3);
  for (const b of field.beds) assert.equal(b.plant.children.length, 9);
  assert.equal(field.beds[0].level - field.beds[3].level, FIELD.terrace);
  for (const [w, h] of sizes) {
    const camera = lens('garden', w, h);
    for (const bed of field.targets) assert.equal(pickAt(camera, bed, field.targets)?.userData.id, bed.userData.id);
  }
});
test('狗、三花猫、两只鸡始终在岸上，三只鸭子在河道内游动并能停在冰面', () => {
  const pack = animals(river);
  const pets = [pack.puppy, pack.cat, ...pack.hens];
  assert.equal(pack.hens.length, 2);
  assert.equal(pack.ducks.length, 3);
  assert.equal(new Set([...pets, ...pack.ducks].map((m) => m.root)).size, 7);
  const screens = [...sizes, [1366, 768], [360, 960], [1200, 630], [750, 897]].map(([w, h]) => ({
    w,
    h,
    camera: lens('river', w, h),
    bottom: w <= 540 ? 126 : h <= 510 ? 62 : 78,
  }));
  let smallest = Infinity;
  for (let i = 0; i < 3600; i++) {
    pack.update(1 / 30, autumn, 0);
    if (i % 6 === 0)
      for (const { w, h, camera, bottom } of screens) {
        for (const animal of pack.targets) {
          const pos = at(camera, animal);
          assert.ok(
            Math.abs(pos.x) < 0.93 && ((1 + pos.y) * h) / 2 > bottom,
            animal.userData.label + ' ' + w + '×' + h,
          );
        }
      }
    for (const animal of pets) {
      const { x, z } = animal.root.position;
      assert.ok(z < shore(x) - 0.206, '进入河面 ' + x + ',' + z);
      assert.ok(Math.abs(x - FIELD.x) > 1.45 * FIELD.scale || Math.abs(z - FIELD.z) > 1.115 * FIELD.scale);
      assert.ok(x < HOUSE.x - 4.08 || x > HOUSE.x + 2.52 || z > HOUSE.z + 0.615 || z < HOUSE.z - 4.14);
    }
    for (const bird of pack.ducks) {
      const { x, y, z } = bird.root.position;
      assert.equal(y, WATER);
      assert.ok(z > shore(x) + 0.4 && z < nearShore(x) - 0.4);
      for (const other of pack.ducks)
        if (other !== bird) smallest = Math.min(smallest, bird.root.position.distanceTo(other.root.position));
    }
  }
  assert.ok(smallest > 0.553, String(smallest));
  pack.update(1 / 30, VIEWS.winter, 1);
  assert.ok(pack.ducks.every((d) => d.contact.visible && !d.wake.visible && d.root.position.y > WATER));
  const frozen = pack.ducks.map((d) => d.root.position.clone());
  for (let i = 0; i < 240; i++) pack.update(1 / 30, VIEWS.winter, 1);
  pack.ducks.forEach((d, i) => assert.ok(d.root.position.equals(frozen[i])));
  const rest = pets.map((p) => p.root.position.clone());
  pack.update(1 / 30, { ...autumn, reduce: true }, 0);
  pets.forEach((a, i) => assert.ok(a.root.position.equals(rest[i])));
});
test('全院取景给鸭群游动和底部返回按钮留出间距', () => {
  const pack = animals(new THREE.Scene());
  const views = [...sizes, [540, 644], [1280, 720], [1200, 630], [1440, 900]].map(([w, h]) => ({
    camera: lens('courtyard', w, h),
    height: h,
    reserved: w <= 540 ? 124 : h <= 510 ? 62 : 78,
  }));
  for (let step = 0; step < 420; step++) {
    pack.update(1 / 15, autumn, 0);
    for (const { camera, height, reserved } of views)
      for (const duck of pack.targets.slice(4)) {
        const position = at(camera, duck);
        assert.ok(height * (1 + position.y) * 0.5 >= reserved + 7, duck.userData.label + ' ' + height);
      }
  }
});

test('河边七只动物可以分别点选，响应只作用在选中的动物身上', () => {
  const pack = animals(river);
  pack.update(0, autumn, 0);
  water.update(autumn, 0, 0, 0, new THREE.Vector3());
  river.updateMatrixWorld(true);
  const targets = [...pack.targets, ...yard.targets, field.hit, tree.body, tree.crown, water.boat.hit];
  assert.deepEqual(
    pack.targets.map((t) => t.userData.label),
    ['小黄狗', '三花猫', '黄鸡', '白鸡', '白鸭', '黄鸭', '花鸭'],
  );
  for (const [w, h] of [...sizes, [360, 960], [1200, 630], [1366, 768]]) {
    const camera = lens('river', w, h);
    for (const animal of pack.targets) assert.equal(pickAt(camera, animal, targets), animal);
  }
  function pose(model) {
    const state = [];
    model.traverse((m) => {
      if (!m.isInstancedMesh) return;
      m.updateMatrix();
      state.push(...m.matrix.elements, ...m.instanceMatrix.array);
    });
    return state;
  }
  pack.targets.forEach((t, i) => {
    const touched = animals(new THREE.Scene());
    const others = animals(new THREE.Scene());
    touched.greet(t.userData.index);
    for (let k = 0; k < 19; k++) {
      touched.update(1 / 30, autumn, 0);
      others.update(1 / 30, autumn, 0);
    }
    touched.targets.forEach((part, j) => {
      const one = pose(part.parent),
        two = pose(others.targets[j].parent);
      assert.ok(one.length > 0 && one.every(Number.isFinite));
      assert.equal(
        one.some((v, k) => v !== two[k]),
        i === j,
        part.userData.label,
      );
    });
  });
});

test('小黄狗会在门前休息，三花猫跳上椅面并在读书或雨雪时让位', () => {
  const pets = animals(new THREE.Scene());
  for (let frame = 0; frame < 300; frame++) {
    pets.update(1 / 30, autumn, 0);
    if (frame === 49) assert.ok(pets.puppy.pose.rest > 0.99);
  }
  const cat = pets.cat;
  assert.equal(cat.pose.rest, 1);
  assert.ok(Math.abs(cat.root.position.x - BENCH.x) < 1e-5);
  assert.ok(Math.abs(cat.root.position.y - GROUND - 0.479) < 1e-5);
  const resting = cat.root.position.clone();
  pets.update(1 / 30, { ...autumn, reduce: true }, 0);
  assert.ok(resting.equals(cat.root.position));
  pets.update(1 / 30, { ...autumn, hour: 12 }, 0);
  assert.ok(cat.root.position.y < GROUND + 0.055);
  for (const state of [
    { ...autumn, hour: 13 },
    { ...autumn, rain: true },
    { ...autumn, season: 'winter' },
  ]) {
    for (let i = 0; i < 550; i++) {
      pets.update(1 / 30, state, 0);
      assert.ok(cat.root.position.y < GROUND + 0.055);
    }
  }
});
test('减少动态下摇枣可立即拾取，倒计时结束后落枣复位', () => {
  const fruit = orchard(new THREE.Scene());
  fruit.season('autumn');
  fruit.shakeTree('autumn', true);
  assert.equal(fruit.fruitHits().length, 2);
  assert.ok(fruit.collect(fruit.fruitHits()[0].userData.date));
  assert.ok(fruit.hasDrops());
  for (let i = 0; i < 40; i++) fruit.update(i / 2, 0.5, true);
  assert.equal(fruit.hasDrops(), false);
});

test('渡槽主跨与阀门从首页可点按，闸室高点和跌水在独立镜头中可见', () => {
  const span = aqueduct(river),
    gate = waterworks(river);
  river.updateMatrixWorld(true);
  assert.equal(gate.hit.userData.id, 'irrigate');
  for (const [w, h] of sizes) {
    const camera = lens('river', w, h);
    const view = lens('aqueduct', w, h);
    for (const x of [piers[5], piers[6]]) {
      const top = new THREE.Vector3(x, LEDGE + 2, route(x)).project(view);
      assert.ok(Math.abs(top.x) < 1 && Math.abs(top.y) < 1, w + '×' + h + ' ' + top.x + ' ' + top.y);
    }
    const mid = span.targets[0];
    assert.equal(pickAt(camera, mid, span.targets)?.userData.id, 'aqueduct');
    assert.equal(pickAt(camera, gate.hit, [gate.hit, field.hit, tree.body])?.userData.id, 'irrigate');
  }
});

test('林下草丛沿真实山坡分布，根部贴地，叶片露出地面', () => {
  const { bush, sample } = yard.hills;
  const point = new THREE.Vector3(),
    placement = new THREE.Matrix4();
  const { position } = bush.geometry.attributes;
  assert.ok(bush.count > 0);
  let roots = 0;
  for (let i = 0; i < bush.count; i++) {
    bush.getMatrixAt(i, placement);
    for (let j = 0; j < position.count; j++) {
      point.fromBufferAttribute(position, j).applyMatrix4(placement);
      const ground = sample(point.x, point.z).y;
      if (position.getY(j) < 0) {
        roots++;
        assert.ok(point.y <= ground && ground - point.y < 0.142);
      } else assert.ok(point.y > ground);
    }
  }
  assert.ok(roots >= bush.count * 4);
});

test('荷池与山野各自切换四季，重新开花时颜色恢复', () => {
  const { reeds, pads, flowers } = yard.estate.water;
  const { bush, wild } = yard.hills;
  assert.notEqual(reeds.material, pads.material);
  assert.notEqual(bush.material, wild.material);
  for (const season of ['summer', 'autumn', 'winter', 'spring', 'summer']) {
    yard.season(season);
    assert.equal(pads.visible, season !== 'winter');
    assert.equal(reeds.visible, true);
    assert.equal(flowers.visible, season === 'summer' || season === 'autumn');
    assert.equal(bush.visible, season !== 'winter');
    assert.equal(wild.visible, bush.visible);
    assert.equal(wild.material.color.getHex(), 0xffffff);
    if (season === 'summer') {
      assert.equal(pads.material.color.getHex(), 0xffffff);
      assert.equal(reeds.material.color.getHex(), 0xffffff);
    }
  }
});

test('六畦作物独立生长与采收，重复种植复用相同的幼苗和成熟模型', () => {
  const plot = garden(new THREE.Scene());
  const data = { basket: [0, 0, 0], beds: Array(6).fill(null) };
  const models = new Set();
  const materials = new Set();
  for (let cycle = 0; cycle < 2; cycle++) {
    const time = 1 + cycle * GROW_MS;
    for (let i = 0; i < 6; i++) {
      tend(data, i, i % 3, time);
      tend(data, i, 'water', time);
    }
    plot.update(data, time, false);
    const seedlings = plot.beds.map(({ plant }) => plant.children[0].geometry);
    plot.update(loadGarden(JSON.stringify(data)), time + GROW_MS, false);
    plot.root.updateMatrixWorld(true);
    for (const [i, { plant }] of plot.beds.entries()) {
      assert.equal(plant.visible, true);
      const full = plant.children[0].geometry;
      assert.notEqual(full, seedlings[i]);
      models.add(full);
      models.add(seedlings[i]);
      assert.equal(plant.children.length, 9);
      const bounds = [];
      for (const sprout of plant.children) {
        assert.equal(sprout.geometry, full);
        const box = new THREE.Box3().setFromObject(sprout, true);
        assert.ok(bounds.every((b) => !b.intersectsBox(box)));
        bounds.push(box);
        materials.add(sprout.material);
      }
      tend(data, i, 'pick', time + GROW_MS);
    }
    plot.update(data, time + GROW_MS, false);
    assert.ok(plot.beds.every((bed) => !bed.plant.visible));
  }
  assert.equal(models.size, 6);
  assert.equal(materials.size, 1);
  assert.deepEqual(data.basket, [4, 4, 4]);
});
