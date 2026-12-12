import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { markdown } from '../public/js/hut.js';
import { readScene, sceneAddress, scenes } from '../public/js/address.js';

const defaults = { season: 'autumn', realtime: false };
const root = 'https://natume.party/';
const content = (path) => readFile(new URL('../public/content/' + path, import.meta.url), 'utf8');

test('场景链接可往返恢复地点、时令、天气和时间，去掉原文章片段并保留画质', () => {
  for (const view of scenes)
    for (const rain of [true, false]) {
      const state = { view, rain, hour: 17.25, realtime: false, season: 'summer' };
      const address = sceneAddress(root + '?quality=low#/works', state);
      assert.equal(address.hash, '');
      assert.equal(address.searchParams.get('quality'), 'low');
      assert.deepEqual(readScene(address.searchParams, defaults), state);
      assert.equal(sceneAddress(address, state).href, address.href);
      assert.equal(address.searchParams.has('view'), view !== 'river');
    }
});

test('默认值、跟随当地时间、无效链接和边界时刻', () => {
  const read = (text) => readScene(new URLSearchParams(text), defaults);
  assert.deepEqual(read(''), { ...defaults, view: 'river', hour: 8.5, rain: false });
  assert.deepEqual(read('view=missing&season=other&hour=bad'), read(''));
  assert.equal(read('hour=-1').hour, 0);
  assert.equal(read('hour=35').hour, 1439 / 60);
  const local = read('hour=local&season=spring&weather=rain&view=room');
  assert.ok(local.realtime && local.rain && local.view === 'room');
  assert.equal(sceneAddress(root, local).searchParams.get('hour'), 'local');
  assert.equal(readScene(new URLSearchParams('hour=0'), { season: 'winter', realtime: true }).realtime, false);
});

test('真实日记与作品中的内链、场景和图片均有对应内容', async () => {
  const list = JSON.parse(await content('diary/index.json'));
  const slugs = new Set(list.map((p) => p.slug));
  assert.equal(slugs.size, list.length);
  const entries = ['about.md', 'works.md', ...list.map((p) => 'diary/' + p.slug + '.md')];
  for (const file of entries) {
    const html = markdown(await content(file));
    for (const [, path] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const url = new URL(path.replaceAll('&amp;', '&'), root);
      if (url.origin !== new URL(root).origin) continue;
      if (url.hash.startsWith('#/diary/')) assert.ok(slugs.has(url.hash.slice(8)), file + ' ' + path);
      if (url.searchParams.has('view')) assert.ok(scenes.includes(url.searchParams.get('view')));
      if (url.pathname.startsWith('/content/'))
        assert.ok((await readFile(new URL('../public' + url.pathname, import.meta.url))).length > 0);
    }
  }
  const works = markdown(await content('works.md'));
  assert.match(works, /href="https:\/\/github.com\/Natume-party\/NatuStack"/);
  assert.ok(works.includes('2026-12-12-five-steps'));
});
