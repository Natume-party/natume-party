// 小屋里的内容：关于我 / 作品 / 日记。内容放在 /content 下的 Markdown 文件里。
// 地址栏路由：#/about、#/works、#/diary、#/diary/<slug>，可以直接分享某一篇。

const TABS = { about: '关于 Natume', works: '作品', diary: '日记', guestbook: '留言' };

const esc = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const safeUrl = (u) => (/^(https?:|mailto:|\/|#|\.\/)/i.test(u) ? u : '#');

function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(
      /!\[([^\]]*)\]\(([^)\s]+)\)/g,
      (_, alt, src) =>
        `<a class="photo" href="${safeUrl(src)}" target="_blank" rel="noopener"><img alt="${alt}" src="${safeUrl(src)}" loading="lazy" decoding="async"></a>`,
    )
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, href) => {
      const url = safeUrl(href);
      const ext = /^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : '';
      return `<a href="${url}"${ext}>${text}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

// 够用的小型 Markdown：标题、段落、列表、引用、分隔线、代码块、粗斜体、链接、图片
export function markdown(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [];
  let para = [],
    list = null,
    quote = [],
    code = null;
  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${inline(para.join(' '))}</p>`);
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`);
      list = null;
    }
  };
  const flushQuote = () => {
    if (quote.length) {
      out.push(`<blockquote>${inline(quote.join(' '))}</blockquote>`);
      quote = [];
    }
  };
  const flushAll = () => {
    flushPara();
    flushList();
    flushQuote();
  };
  for (const line of lines) {
    if (code !== null) {
      if (line.startsWith('```')) {
        out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
        code = null;
      } else code.push(line);
      continue;
    }
    let m;
    if (line.startsWith('```')) {
      flushAll();
      code = [];
    } else if ((m = line.match(/^(#{1,3})\s+(.*)$/))) {
      flushAll();
      const n = m[1].length + 1;
      out.push(`<h${n}>${inline(m[2])}</h${n}>`);
    } else if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      flushAll();
      out.push('<hr>');
    } else if ((m = line.match(/^\s*[-*]\s+(.*)$/))) {
      flushPara();
      flushQuote();
      if (!list || list.tag !== 'ul') {
        flushList();
        list = { tag: 'ul', items: [] };
      }
      list.items.push(m[1]);
    } else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) {
      flushPara();
      flushQuote();
      if (!list || list.tag !== 'ol') {
        flushList();
        list = { tag: 'ol', items: [] };
      }
      list.items.push(m[1]);
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      flushPara();
      flushList();
      quote.push(m[1]);
    } else if (!line.trim()) flushAll();
    else {
      flushList();
      flushQuote();
      para.push(line.trim());
    }
  }
  if (code !== null) out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
  flushAll();
  return out.join('\n');
}

const cache = new Map();
async function load(path) {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(path, { cache: 'no-cache' })
        .then((r) => {
          if (!r.ok) throw new Error(`${r.status}`);
          return path.endsWith('.json') ? r.json() : r.text();
        })
        .catch((e) => {
          cache.delete(path);
          throw e;
        }),
    );
  }
  return cache.get(path);
}

export async function diaryEntries() {
  const list = await load('/content/diary/index.json');
  return [...list].sort((a, b) => b.date.localeCompare(a.date));
}

export function initHut(onClose) {
  const dialog = document.getElementById('card');
  const content = document.getElementById('card-content');
  const tabs = [...dialog.querySelectorAll('[data-tab]')];
  const title = document.title;
  let token = 0,
    shownHash = '';
  const parse = (hash) => {
    const m = hash.match(/^#\/(about|works|diary|guestbook)(?:\/([^/]+))?$/);
    if (!m) return null;
    try {
      const slug = m[2] ? decodeURIComponent(m[2]) : null;
      return { tab: m[1], slug };
    } catch {
      return null;
    }
  };
  const back = '<p class="back"><a href="#/diary">← 全部日记</a></p>';
  async function render(route) {
    const my = ++token;
    const { tab, slug } = route;
    const selected = tabs.find((item) => item.dataset.tab === tab);
    dialog.dataset.tab = tab;
    tabs.forEach((t) => {
      t.setAttribute('aria-selected', String(t === selected));
      t.tabIndex = t === selected ? 0 : -1;
    });
    content.setAttribute('aria-labelledby', selected.id);
    content.setAttribute('aria-busy', 'true');
    content.scrollTop = 0;
    content.textContent = '正在读取…';
    document.title = TABS[tab] + ' · ' + title;
    let html,
      caption = TABS[tab];
    try {
      if (tab === 'guestbook') {
        const { renderGuestbook } = await import('./guestbook.js');
        if (my !== token) return;
        content.removeAttribute('aria-busy');
        await renderGuestbook(content);
        return;
      }
      if (tab !== 'diary') html = markdown(await load('/content/' + tab + '.md'));
      else {
        const entries = await diaryEntries();
        if (!slug) {
          html =
            '<h2>日记</h2>' +
            (entries.length
              ? '<ul class="posts">' +
                entries
                  .map(
                    (p) =>
                      '<li><a href="#/diary/' +
                      encodeURIComponent(p.slug) +
                      '"><time class="date">' +
                      esc(p.date) +
                      '</time><span class="title">' +
                      esc(p.title) +
                      '</span></a></li>',
                  )
                  .join('') +
                '</ul>'
              : '<p>还没有日记。</p>');
        } else {
          const post = entries.find((p) => p.slug === slug);
          if (!post) throw Error('404');
          const article = await load('/content/diary/' + encodeURIComponent(post.slug) + '.md');
          caption = post.title;
          html = back + '<time class="date">' + esc(post.date) + '</time>' + markdown(article);
        }
      }
    } catch (error) {
      html =
        tab === 'diary' && slug && error.message === '404'
          ? '<p>没有找到这篇日记。</p>' + back
          : '<p>暂时无法读取内容，请检查网络后重试。</p><button type="button" data-retry>重新加载</button>';
    }
    if (my !== token) return;
    document.title = caption + ' · ' + title;
    content.innerHTML = html;
    content.removeAttribute('aria-busy');
    content.querySelector('[data-retry]')?.addEventListener('click', () => render(route));
  }

  function sync() {
    const route = parse(location.hash);
    if (!route) {
      if (dialog.open) dialog.close();
      return false;
    }
    if (dialog.open && shownHash === location.hash) return true;
    shownHash = location.hash;
    if (!dialog.open) dialog.showModal();
    render(route);
    return true;
  }
  function open(tab, slug) {
    const hash = '#/' + tab + (slug ? '/' + encodeURIComponent(slug) : '');
    if (location.hash !== hash) history.pushState(null, '', hash);
    sync();
  }
  tabs.forEach((tab, i) => {
    tab.id = 'tab-' + tab.dataset.tab;
    tab.setAttribute('aria-controls', content.id);
    tab.addEventListener('click', () => {
      if (tab.getAttribute('aria-selected') !== 'true' || parse(location.hash)?.slug) open(tab.dataset.tab);
    });
    tab.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      const next = {
        ArrowLeft: (i + tabs.length - 1) % tabs.length,
        ArrowRight: (i + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[e.key];
      if (!Number.isInteger(next)) return;
      e.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    token++;
    shownHash = '';
    document.title = title;
    if (parse(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    onClose();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  async function latestDiary() {
    try {
      return (await diaryEntries())[0] || null;
    } catch {
      return null;
    }
  }
  return { open, latestDiary, sync };
}
