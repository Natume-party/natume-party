export const scenes = ['river', 'garden', 'room', 'fishing', 'aqueduct', 'courtyard', 'backyard'];
export const seasons = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };

export function readScene(params, defaults) {
  const view = params.get('view');
  const season = params.get('season');
  const clock = params.get('hour');
  const hour = clock === null ? NaN : Number(clock);
  return {
    view: scenes.includes(view) ? view : 'river',
    season: Object.hasOwn(seasons, season) ? season : defaults.season,
    hour: Number.isFinite(hour) ? Math.min(1439 / 60, Math.max(0, hour)) : 8.5,
    realtime: clock === 'local' || (clock === null && defaults.realtime),
    rain: params.get('weather') === 'rain',
  };
}

export function sceneAddress(url, { view, season, rain, hour, realtime }) {
  const next = new URL(url);
  next.hash = '';
  if (view === 'river') next.searchParams.delete('view');
  else next.searchParams.set('view', view);
  next.searchParams.set('season', season);
  if (rain) next.searchParams.set('weather', 'rain');
  else next.searchParams.delete('weather');
  next.searchParams.set('hour', realtime ? 'local' : String(Math.round(hour * 60000) / 60000));
  return next;
}
