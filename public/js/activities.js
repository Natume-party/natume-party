export const VIEWS = {
  spring: { label: '春雨', title: '窗前听雨', season: 'spring', rain: true, hour: 9, view: 'room' },
  summer: { label: '夏夜', title: '河畔流萤', season: 'summer', rain: false, hour: 20.5, view: 'river' },
  autumn: { label: '秋晨', title: '枣树与菜园', season: 'autumn', rain: false, hour: 8.5, view: 'river' },
  winter: { label: '冬雪', title: '灯下看雪', season: 'winter', rain: true, hour: 17.85, view: 'river' },
};

export function paperLights(date) {
  try {
    const calendar = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' });
    if (calendar.resolvedOptions().calendar !== 'chinese') return false;
    const parts = calendar.formatToParts(date);
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    return (month === '1' && day <= 15) || (month === '8' && day === 15);
  } catch {
    return false;
  }
}

export function angling(now, game) {
  if (!game) return 'ready';
  if (now < game.bite) return 'wait';
  if (now < game.end) return 'bite';
  return 'over';
}

export function fishing({ show, catchFish, signal }) {
  let game = null,
    phase = 'ready';
  function change(next) {
    phase = next;
    if (next === 'bite') signal();
    if (next === 'over') game = null;
    show(next);
  }
  function update(now) {
    if (!game) return;
    const next = angling(now, game);
    if (phase !== next) change(next);
  }
  function play(now, reduce) {
    update(now);
    if (phase === 'wait') {
      game = null;
      change('early');
      return;
    }
    if (phase === 'bite') {
      game = null;
      catchFish();
      change('caught');
      return;
    }
    const bite = now + 2250 + Math.random() * 2570;
    game = { bite, end: bite + (reduce ? 9000 : 4150) };
    change('wait');
  }
  return {
    play,
    update,
    reset() {
      game = null;
      change('ready');
    },
  };
}
