// 모든 페이지 공통: 헤더/푸터, fetch 헬퍼, DOM 헬퍼, 스크롤 등장 효과
const MENU = [
  ['index.html', '홈'],
  ['learn.html', '알아보기'],
  ['gear.html', '장비'],
  ['technique.html', '기술'],
  ['etiquette.html', '매너'],
  ['community.html', '게시판'],
];

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (selector) => document.querySelector(selector);

// 요소 만들기. 문자열 자식은 항상 텍스트 노드가 되므로 XSS에 안전하다
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'class') node.className = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== false));
  return node;
}

async function api(path, options) {
  let res;
  try {
    res = await fetch('/api' + path, options);
  } catch {
    throw new Error('서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    throw Object.assign(new Error((data && data.error) || '불러오지 못했어요.'), { status: res.status });
  }
  return data;
}

// container를 채우는 작업을 실행하고, 실패하면 안내 문구를 보여준다
async function load(container, task) {
  try {
    await task(container);
  } catch (err) {
    console.error(err);
    container.replaceChildren(el('p', { class: 'error', role: 'alert' }, err.message));
  }
}

const revealObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('visible');
    revealObserver.unobserve(entry.target);
  }
}, { threshold: 0.08 });

function reveal(node) {
  node.classList.add('reveal');
  revealObserver.observe(node);
  return node;
}

const stars = (level, max) => el('span', { class: 'stars', role: 'img', 'aria-label': `난이도 ${level} / ${max}` },
  '★'.repeat(level) + '☆'.repeat(max - level));

const youtubeLink = (query) => el('a', {
  class: 'btn btn-ghost',
  href: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query),
  target: '_blank',
  rel: 'noopener noreferrer',
}, '▶ YouTube에서 영상 보기');

(function renderLayout() {
  const current = location.pathname.split('/').pop() || 'index.html';

  const nav = el('nav', { id: 'menu', 'aria-label': '주 메뉴' }, MENU.map(([href, label]) =>
    el('a', current === href ? { href, 'aria-current': 'page' } : { href }, label)));

  const toggle = el('button', {
    class: 'menu-toggle', type: 'button', 'aria-label': '메뉴 열기', 'aria-expanded': 'false', 'aria-controls': 'menu',
    onclick: () => toggle.setAttribute('aria-expanded', String(nav.classList.toggle('open'))),
  }, '☰');

  document.body.prepend(el('header', { class: 'site-header' },
    el('a', { class: 'logo', href: 'index.html' }, el('span', { class: 'logo-hold' }), '첫 홀드'),
    toggle, nav));

  document.body.append(el('footer', { class: 'site-footer' },
    el('p', {}, '첫 홀드 · 클라이밍 입문자 가이드'),
    el('p', {}, '안전이 최우선이에요. 처음이라면 암장 직원의 안내를 꼭 들어 주세요.')));

  document.querySelectorAll('.reveal').forEach(reveal);
})();

// data-panels 안의 섹션을 한 번에 하나만 보여준다 (긴 스크롤 대신)
(function setupPanels() {
  const root = $('[data-panels]');
  if (!root) return;
  const panels = [...root.children];
  const buttons = panels.map((panel) => el('button', {
    type: 'button', class: 'blob', 'aria-controls': panel.id,
    onclick: () => { show(panel.id); history.replaceState(null, '', '#' + panel.id); },
  }, panel.dataset.tab));
  function show(id) {
    const active = panels.find((p) => p.id === id) || panels[0];
    panels.forEach((panel, i) => {
      panel.hidden = panel !== active;
      buttons[i].setAttribute('aria-pressed', String(panel === active));
    });
  }
  root.before(el('div', { class: 'switch wrap', role: 'group', 'aria-label': '내용 전환' }, buttons));
  show(location.hash.slice(1));
  addEventListener('hashchange', () => show(location.hash.slice(1)));
})();
