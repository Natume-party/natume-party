import { fishing, VIEWS, paperLights } from './activities.js';
import { initHut, diaryEntries } from './hut.js';
import { Ambience } from './audio.js';
import { scenes, seasons as SEASONS, readScene, sceneAddress } from './address.js';

const $ = (s) => document.querySelector(s);
const all = (s) => document.querySelectorAll(s);
const body = document.body;
const params = new URLSearchParams(location.search);
const local = () => new Date();
const monthSeason = () => Object.keys(SEASONS)[Math.floor(((local().getMonth() + 10) % 12) / 3)];
const storage = {
  read(name) {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  write(name, val) {
    try {
      localStorage.setItem(name, String(val));
      return true;
    } catch {
      return false;
    }
  },
};
const follows = storage.read('natume.clock') === 'local';
const defaults = { season: follows ? monthSeason() : 'autumn', realtime: follows };
const state = {
  ...readScene(params, defaults),
  festive: paperLights(local()),
  reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
  quality: ['low', 'high'].includes(params.get('quality')) ? params.get('quality') : 'auto',
  view: 'river',
  garden: null,
  quiet: params.get('ui') === '0',
};
let world,
  garden,
  canSave = true,
  bed = 0,
  visiblePanel = null;
let fruits = Number(storage.read('natume.jujubes')) || 0,
  fish = Number(storage.read('natume.fish')) || 0;
let messageTimer,
  quietTimer,
  lastTick = -Infinity;
const card = $('#card'),
  toastEl = $('#toast'),
  toolTip = $('#tip');
const audio = new Ambience();
let loadingWorld, shelf;
const hut = initHut(() => {
  if (!world) startWorld();
  else world.changed();
});
const cast = fishing({
  signal: () => audio.pop(),
  catchFish() {
    $('#fish-count').textContent = ++fish;
    storage.write('natume.fish', fish);
    audio.pop();
  },
  show(phase) {
    const [action, message] = {
      ready: ['抛竿', '等鱼漂下沉时提竿。'],
      wait: ['提竿', '鱼漂很稳，再等一等。'],
      bite: ['现在提竿', '鱼漂下沉了！'],
      early: ['再抛一竿', '提早了，鱼还没咬钩。'],
      over: ['再抛一竿', '鱼游走了。'],
      caught: ['再抛一竿', '鱼儿已放回河里。共钓到 ' + fish + ' 尾。'],
    }[phase];
    state.fishing = phase;
    world?.changed();
    if (state.view !== 'fishing') return;
    $('#journey').textContent = action;
    $('#journey').classList.toggle('bite', phase === 'bite');
    $('#fish-status').textContent = message;
  },
});
function toast(msg) {
  clearTimeout(messageTimer);
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  messageTimer = setTimeout(() => toastEl.classList.remove('show'), 2650);
}
function tip(message, x, y) {
  toolTip.hidden = !message || visiblePanel !== null || body.classList.contains('quiet');
  if (toolTip.hidden) return;
  toolTip.textContent = message;
  toolTip.style.left = Math.max(8, Math.min(x + 14, innerWidth - toolTip.offsetWidth - 8)) + 'px';
  toolTip.style.top = Math.max(y - toolTip.offsetHeight - 15, 8) + 'px';
}
function button(label, handler) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.addEventListener('click', handler);
  return b;
}
function setIcon(s, id) {
  $(s + ' use').setAttribute('href', '#i-' + id);
}
function toggle(s, attr, value) {
  $(s).setAttribute('aria-' + attr, String(value));
}
const clock = (h) => {
  const m = Math.min(1439, Math.floor(h * 60 + 0.00001));
  return [Math.floor(m / 60), m % 60].map((v) => String(v).padStart(2, '0')).join(':');
};
function refreshClock() {
  if (state.realtime) {
    const now = local();
    state.hour = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  }
  const value = clock(state.hour);
  const night = state.hour < 6 || state.hour >= 18;
  const winter = state.season === 'winter';
  body.classList.toggle('dark', night);
  $('#clock').textContent = $('#hour').textContent = value;
  $('#season-name').textContent = SEASONS[state.season];
  $('#rain-btn').textContent = winter ? '雪' : '雨';
  $('#weather').setAttribute(
    'aria-label',
    '季节与时间，' + SEASONS[state.season] + '，' + (state.rain ? $('#rain-btn').textContent : '晴') + '，' + value,
  );
  setIcon('#weather', state.rain ? (winter ? 'snow' : 'rain') : night ? 'moon' : 'sun');
  $('#time').value = Math.floor(state.hour * 60 + 0.00001);
  $('#time').setAttribute('aria-valuetext', value);
  toggle('#realtime', 'pressed', state.realtime);
  all('[data-season]').forEach((b) => b.setAttribute('aria-pressed', String(state.season === b.dataset.season)));
  all('[data-weather]').forEach((b) =>
    b.setAttribute('aria-pressed', String(state.rain === (b.dataset.weather === 'rain'))),
  );
  all('[data-quality]').forEach((b) => b.setAttribute('aria-pressed', String(state.quality === b.dataset.quality)));
  toggle('#motion', 'pressed', state.reduce);
  audio.update({
    rain: state.rain,
    winter,
    night,
    birds: !night && !winter && !state.rain,
    crickets: night && !winter && !state.rain,
  });
}
function tick(now) {
  if (state.view === 'fishing') cast.update(now);
  if (now - lastTick < 400) return;
  lastTick = now;
  if (state.realtime) {
    const now = local();
    if (now.getHours() * 60 + now.getMinutes() !== Math.floor(state.hour * 60 + 0.00001)) refreshClock();
  }
  if (visiblePanel === 'field') refreshBed();
}
function showPanel(id) {
  tip(null);
  visiblePanel = id;
  for (const el of all('.popup')) el.hidden = el.id !== id;
  if (id === 'explore') listPlaces();
  for (const [key, section] of [
    ['#settings', 'explore'],
    ['#weather', 'panel'],
    ['#menu', 'links'],
  ])
    toggle(key, 'expanded', section === id);
  $('#field-open').hidden = state.view !== 'garden' || !!id;
}
function swap(id) {
  showPanel(visiblePanel === id ? null : id);
}
function quiet(show) {
  state.quiet = show || params.get('ui') === '0';
  showPanel(null);
  world?.quiet();
  body.classList.toggle('quiet', show);
  $('#quiet-actions').hidden = !show;
  $('#field-open').hidden = state.view !== 'garden' || show;
  if (show) {
    toastEl.classList.remove('show');
    reveal();
  }
}
function reveal() {
  const tools = $('#quiet-actions');
  if (tools.hidden) return;
  tools.classList.remove('asleep');
  clearTimeout(quietTimer);
  quietTimer = setTimeout(() => tools.classList.add('asleep'), 2800);
}
function refreshBed(force = false) {
  const { beds, basket } = state.garden,
    current = beds[bed],
    now = Date.now();
  const phase = garden.stage(current, now);
  const rest = phase === 'growing' ? Math.ceil((current.watered + garden.GROW_MS - now) / 1000) : 0;
  const crop = current ? garden.CROPS[current.crop] : '';
  const status = {
    soil: '空地，选一种菜播种。',
    dry: crop + '已种下，等你浇水。',
    growing: crop + '还需 ' + rest + ' 秒成熟。',
    ripe: crop + '可以收了。',
  };
  const msg = '第 ' + (bed + 1) + ' 畦 · ' + status[phase];
  if (!force && $('#plant-info').textContent === msg) return;
  $('#plant-info').textContent = msg;
  $('#basket').textContent = '菜篮　' + basket.map((n, i) => garden.CROPS[i] + ' ' + n).join('　');
  if (!force && phase === 'growing') return;
  const choose = (id) => {
    bed = id;
    world.selectBed(id);
    refreshBed(true);
    $('#patches').children[id].focus({ preventScroll: true });
  };
  $('#patches').replaceChildren(
    ...beds.map((b, i) => {
      const el = button(b ? garden.CROPS[b.crop] : '空地', () => choose(i));
      el.dataset.index = String(i + 1);
      el.setAttribute('aria-label', '第 ' + (i + 1) + ' 畦，' + el.textContent);
      el.setAttribute('aria-pressed', String(bed === i));
      return el;
    }),
  );
  const care = (action) => {
    const text = garden.tend(state.garden, bed, action, Date.now());
    if (text) {
      if (canSave && !storage.write(garden.GARDEN_KEY, JSON.stringify(state.garden))) canSave = false;
      toast(canSave ? text : text + ' 本次进度仅在当前页面保留。');
      world.updateGarden();
      if (action === 'water') world.waterBed(bed);
      audio.pop();
    }
    refreshBed(true);
    ($('#plant-actions button') || $('#patches').children[bed]).focus({ preventScroll: true });
  };
  const actions = $('#plant-actions');
  actions.replaceChildren();
  if (phase === 'soil') garden.CROPS.forEach((name, i) => actions.append(button(name, () => care(i))));
  if (phase === 'dry') actions.append(button('浇水', () => care('water')));
  if (phase === 'ripe') actions.append(button('收菜', () => care('pick')));
}
function selectBed(i) {
  bed = i;
  world.selectBed(i);
  showPanel('field');
  refreshBed(true);
}
function listPlaces() {
  const places =
    state.view === 'garden' || state.view === 'fishing' || state.view === 'aqueduct'
      ? [
          ['river', '回到河边'],
          ['door', '走进书斋'],
          state.view === 'garden' ? ['fishing', '河边垂钓'] : ['irrigate', '去菜园浇水'],
          ['art', '四时山水'],
        ]
      : state.view === 'room'
        ? [
            ['diary', '书架 · 日记'],
            ['works', '书案 · 作品'],
            ['art', '画轴 · 山水'],
            ['rest', '茶席 · 静赏'],
          ]
        : [
            ['garden', '照看小菜园'],
            ['fishing', '河边垂钓'],
            ['tree', '摇枣树'],
            ['fruit', '拾枣子'],
            ['aqueduct', '远眺渡槽'],
            ['courtyard', '全院俯览'],
            ['backyard', '后院茶亭'],
            ['latest', '纸船 · 日记'],
            ['rest', '长椅 · 静赏'],
            ['natume', '打招呼'],
          ];
  $('#places').replaceChildren(...places.map(([id, label]) => button(label, () => act(id))));
}
function navigate(view, resetFrame = false) {
  const url = sceneAddress(location.href, { ...state, view });
  if (url.href !== location.href) history.pushState(null, '', url);
  if (card.open) card.close();
  if (world) enterView(view, resetFrame);
  else startWorld();
}
function enterView(view, resetFrame) {
  const last = state.view;
  quiet(false);
  state.view = view;
  audio.update({ indoors: view === 'room' });
  body.dataset.view = view;
  body.classList.toggle('inside', view === 'room');
  $('#angling').hidden = view !== 'fishing';
  $('#journey').classList.remove('bite');
  $('#journey').textContent = view === 'river' ? '走进书斋' : '回到河边';
  $('#garden-entry').hidden = view === 'garden';
  $('#lookout').hidden = view !== 'river';
  $('#shelf-entry').hidden = view !== 'room';
  const overview = $('#overview');
  const rear = view === 'courtyard';
  overview.hidden = !['river', 'courtyard', 'backyard'].includes(view);
  overview.querySelector('span').textContent = rear ? '后院' : '全院';
  overview.setAttribute('aria-label', rear ? '后院' : '全院');
  overview.title = rear ? '去后院看茶亭与荷池' : '从上方查看全院';
  cast.reset();
  world.navigate(view, resetFrame);
  if (view === 'garden') {
    selectBed(bed);
    $('#patches').children[bed].focus({ preventScroll: true });
  } else showPanel(null);
  listPlaces();
  if (view === 'room')
    shelf ??= diaryEntries()
      .then((entries) => world.addBooks(entries))
      .catch(() => {
        shelf = null;
      });
  if (!resetFrame && (view === 'aqueduct' || view === 'courtyard' || view === 'backyard'))
    $('#journey').focus({ preventScroll: true });
  else if (last === 'aqueduct' && view === 'river') $('#lookout').focus({ preventScroll: true });
}
function syncLink() {
  const next = sceneAddress(location.href, state);
  if (next.href !== location.href) history.replaceState(null, '', next);
  world?.changed();
}
function restoreLocation() {
  const { view, ...settings } = readScene(new URLSearchParams(location.search), defaults);
  Object.assign(state, settings);
  refreshClock();
  if (world && state.view !== view) enterView(view, true);
  const reading = hut.sync();
  if (!reading) startWorld();
  world?.changed();
}
function preset(key) {
  const v = VIEWS[key];
  if (!v) return;
  state.season = v.season;
  state.rain = v.rain;
  state.hour = v.hour;
  state.realtime = false;
  refreshClock();
  navigate(v.view, true);
}
for (const [key, v] of Object.entries(VIEWS)) {
  const choice = button(v.title, () => preset(key));
  const tag = document.createElement('b');
  tag.textContent = v.label;
  choice.prepend(tag);
  $('#pictures').append(choice);
}
function act(id, item) {
  if (body.classList.contains('quiet')) {
    reveal();
    return;
  }
  if (visiblePanel && visiblePanel !== 'field' && item !== undefined) {
    showPanel(null);
    return;
  }
  if (id.startsWith('bed:')) {
    selectBed(+id.slice(4));
    return;
  }
  if (visiblePanel) showPanel(null);
  if (!id) return;
  if (id.startsWith('journal:')) {
    hut.open('diary', id.slice(8));
    return;
  }
  if (id === 'latest') {
    hut.latestDiary().then((post) => hut.open('diary', post?.slug));
    return;
  }
  if (id === 'irrigate') {
    const dry = state.garden.beds.findIndex((b) => b && b.watered === null);
    if (dry !== -1) bed = dry;
    navigate('garden');
    return;
  }
  if (id === 'aqueduct' || id === 'courtyard' || id === 'backyard') {
    navigate(id);
    return;
  }
  if (id === 'river') {
    navigate('river');
    return;
  }
  if (id === 'art') {
    showPanel('gallery');
    return;
  }
  if (id === 'cast') {
    if (state.view !== 'fishing') navigate('fishing');
    cast.play(performance.now(), state.reduce);
    return;
  }
  if (id === 'door') {
    audio.knock();
    navigate('room');
    return;
  }
  if (id === 'garden' || id === 'fishing') {
    navigate(id);
    return;
  }
  if (id === 'rest') {
    quiet(true);
    return;
  }
  if (id === 'mail') {
    audio.knock();
    hut.open('guestbook');
    return;
  }
  if (['works', 'about', 'diary'].includes(id)) {
    hut.open(id);
    return;
  }
  if (id === 'tree') audio.rustle();
  if (id === 'boat') audio.pop();
  world?.handle(id, item);
}
function collect() {
  $('#count').textContent = ++fruits;
  storage.write('natume.jujubes', fruits);
  audio.pop();
  toast('拾到一颗' + (state.season === 'summer' ? '青枣' : '红枣') + '，共 ' + fruits + ' 颗。');
}
function fail() {
  $('#loading').hidden = true;
  $('#fallback').hidden = false;
  body.classList.add('failed');
  body.classList.remove('ready', 'quiet', 'no-ui');
  body.dataset.view = 'fallback';
  $('#angling').hidden = true;
  $('#quiet-actions').hidden = true;
  showPanel(null);
  $('#field-open').hidden = true;
}
$('#card-content').addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="/?"]');
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  const query = new URL(a.href).searchParams;
  const scene = query.get('view'),
    season = query.get('season');
  if (!Object.hasOwn(VIEWS, season) && !scenes.includes(scene)) return;
  e.preventDefault();
  const { view, ...settings } = readScene(query, { season: state.season, realtime: state.realtime });
  if (Object.hasOwn(VIEWS, season)) {
    Object.assign(state, settings);
    refreshClock();
  }
  navigate(view, !!season);
});
$('#brand').onclick = () => {
  showPanel(null);
  hut.open('about');
};
$('#card-close').onclick = () => card.close();
$('#links').onclick = () => showPanel(null);
$('#menu').onclick = () => swap('links');
$('#weather').onclick = () => swap('panel');
$('#settings').onclick = () => swap('explore');
$('#journey').onclick = () => {
  if (state.view === 'fishing') {
    showPanel(null);
    cast.play(performance.now(), state.reduce);
    return;
  }
  if (state.view === 'river' || state.view === 'room') audio.knock();
  navigate(state.view === 'river' ? 'room' : 'river');
};
$('#return').onclick = () => navigate('river');
$('#garden-entry').onclick = () => navigate('garden');
$('#lookout').onclick = () => navigate('aqueduct');
$('#shelf-entry').onclick = () => hut.open('diary');
$('#overview').onclick = () => navigate(state.view === 'courtyard' ? 'backyard' : 'courtyard');
$('#field-open').onclick = () => selectBed(bed);
$('#quiet').onclick = () => quiet(true);
$('#resume').onclick = () => quiet(false);
$('#snap').onclick = () => world.capture();
$('#retry').onclick = () => location.reload();
$('#reset').onclick = () => {
  world.reset();
  showPanel(null);
};
all('[data-close]').forEach((b) => (b.onclick = () => showPanel(null)));
all('[data-season]').forEach(
  (b) =>
    (b.onclick = () => {
      state.season = b.dataset.season;
      refreshClock();
      syncLink();
    }),
);
all('[data-weather]').forEach(
  (b) =>
    (b.onclick = () => {
      state.rain = b.dataset.weather === 'rain';
      refreshClock();
      syncLink();
    }),
);
all('[data-quality]').forEach(
  (b) =>
    (b.onclick = () => {
      state.quality = b.dataset.quality;
      world.quality(state.quality);
      refreshClock();
    }),
);
$('#motion').onclick = () => {
  state.reduce = !state.reduce;
  world.changed();
  body.classList.toggle('reduced', state.reduce);
  refreshClock();
};
$('#time').oninput = (e) => {
  state.realtime = false;
  storage.write('natume.clock', 'manual');
  state.hour = Number(e.currentTarget.value) / 60;
  world.changed();
  refreshClock();
};
$('#time').onchange = syncLink;
$('#realtime').onclick = () => {
  state.realtime = !state.realtime;
  if (state.realtime) state.season = monthSeason();
  storage.write('natume.clock', state.realtime ? 'local' : 'manual');
  refreshClock();
  syncLink();
};
$('#sound').onclick = async () => {
  $('#sound').disabled = true;
  try {
    const on = await audio.toggle();
    toggle('#sound', 'pressed', on);
    setIcon('#sound', on ? 'volume' : 'mute');
    refreshClock();
  } catch {
    toast('声音暂时无法播放，请检查浏览器的音频设置。');
  } finally {
    $('#sound').disabled = false;
  }
};
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.isComposing || card.open) return;
  if (visiblePanel) {
    const opener = {
      explore: '#settings',
      field: '#field-open',
      links: '#menu',
      gallery: '#settings',
      panel: '#weather',
    }[visiblePanel];
    showPanel(null);
    $(opener)?.focus({ preventScroll: true });
    return;
  }
  if (body.classList.contains('quiet')) {
    quiet(false);
    return;
  }
  if (state.view !== 'river' && world) navigate('river');
});
addEventListener('storage', (e) => {
  if (!garden || e.key !== garden.GARDEN_KEY) return;
  try {
    state.garden = garden.loadGarden(e.newValue);
    canSave = true;
    world.updateGarden();
    if (visiblePanel === 'field') refreshBed(true);
  } catch {
    canSave = false;
    toast('菜园存档暂时无法读取，本次不会覆盖。');
  }
});
document.addEventListener('pointermove', reveal, { passive: true });
document.addEventListener('keydown', reveal);
$('#count').textContent = fruits;
$('#fish-count').textContent = fish;
addEventListener('popstate', restoreLocation);
addEventListener('hashchange', restoreLocation);
body.classList.toggle('no-ui', params.get('ui') === '0');
body.classList.toggle('reduced', state.reduce);
refreshClock();
listPlaces();
function startWorld() {
  if (!loadingWorld)
    loadingWorld = loadWorld().catch((err) => {
      console.error('场景初始化失败', err);
      fail();
    });
}
async function loadWorld() {
  const engine = await import('./main.js');
  garden = engine.gardenModel;
  try {
    state.garden = garden.loadGarden(storage.read(garden.GARDEN_KEY));
  } catch {
    state.garden = garden.newGarden();
    canSave = false;
    toast('原有菜园存档暂时无法读取，本次不会覆盖。');
  }
  world = engine.createWorld(state, {
    act,
    toast,
    tip,
    collect,
    tick,
    fail,
    reading: () => card.open,
    latest: async () => {
      const d = await hut.latestDiary();
      hut.open('diary', d?.slug);
    },
  });
  body.classList.add('ready');
  $('#loading').hidden = true;
  const { view } = readScene(new URLSearchParams(location.search), defaults);
  if (view !== 'river') enterView(view, true);
}
if (!hut.sync()) startWorld();
