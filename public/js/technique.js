const LEVELS = { 1: '입문', 2: '초급', 3: '중급' };

function videoArea(tech) {
  if (!tech.videoId) return youtubeLink(tech.youtubeQuery);
  return el('iframe', {
    class: 'video', loading: 'lazy', title: `${tech.name} 영상`, allowfullscreen: '',
    src: `https://www.youtube.com/embed/${encodeURIComponent(tech.videoId)}`,
  });
}

// 누른 버튼 하나만 aria-pressed="true"
function segment(label, items, onPick) {
  const buttons = items.map(({ text, ...props }, i) => el('button', {
    type: 'button', 'aria-pressed': String(i === 0), ...props,
    onclick: () => {
      buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
      onPick(i);
    },
  }, text));
  return el('div', { class: 'seg', role: 'group', 'aria-label': label }, buttons);
}

// 막대 인형 애니메이션. outsideCaption을 주면 자막을 그 자리에 쓴다
function climberArea(animation, outsideCaption) {
  const stage = el('div', { class: 'anim-stage', 'data-mode': 'good' });
  const caption = outsideCaption || el('p', { class: 'caption' });
  const player = createClimber(stage, caption, animation);
  const modes = ['good', 'bad'];
  return el('div', { class: 'tech-anim' },
    stage,
    outsideCaption ? null : caption,
    segment('자세 선택', [{ text: '✅ 올바른 자세', class: 'good' }, { text: '❌ 잘못된 자세', class: 'bad' }], (i) => {
      player.setMode(modes[i]);
      stage.dataset.mode = modes[i];
    }));
}

function detailBody(tech) {
  const media = tech.animation ? climberArea(tech.animation)
    : tech.footArt ? el('div', { class: 'tech-anim' }, FootArt.create(tech.footArt))
      : null;
  return el('div', { class: media ? 'tech-body' : 'tech-body text-only' },
    media,
    el('div', { class: 'tech-text' },
      el('h4', {}, '순서'),
      el('ol', {}, tech.steps.map((step) => el('li', {}, step))),
      el('div', { class: 'mistakes' },
        el('h4', {}, '흔한 실수'),
        el('ul', {}, tech.mistakes.map((m) => el('li', {}, m)))),
      videoArea(tech)));
}

function techniqueCard(tech, category) {
  const details = el('details', { name: 'tech' },
    el('summary', {},
      el('span', { class: 'tech-badges' },
        el('span', { class: 'badge' }, `${category.icon} ${category.name}`),
        el('span', { class: `badge level-${tech.level}` }, LEVELS[tech.level])),
      el('h3', {}, tech.name),
      el('span', { class: 'dim tech-en' }, tech.en),
      el('span', { class: 'tech-summary' }, tech.summary),
      tech.warning ? el('span', { class: 'warning' }, el('strong', {}, '⚠ 부상 주의'), ` ${tech.warning}`) : null));

  // 상세는 처음 펼칠 때 만든다 (애니메이션 19개를 한꺼번에 만들지 않게)
  details.addEventListener('toggle', () => {
    if (!details.open) return;
    if (details.children.length === 1) details.append(detailBody(tech));
    details.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  return el('article', { class: 'tech', id: tech.id, 'data-category': tech.category }, details);
}

// 기본 동작: 한 번에 하나씩, 위의 홀드를 눌러 바꾼다
function basicCard(tech) {
  const caption = el('p', { class: 'caption' });
  return el('article', { class: 'basic', id: `basic-${tech.id}` },
    climberArea(tech.animation, caption),
    el('div', { class: 'tech-text' },
      el('h3', {}, tech.name, ' ', stars(tech.level, 3)),
      caption,
      el('details', {},
        el('summary', {}, '순서 보기'),
        el('ol', {}, tech.steps.map((step) => el('li', {}, step)))),
      el('details', { class: 'mistakes' },
        el('summary', {}, '흔한 실수'),
        el('ul', {}, tech.mistakes.map((m) => el('li', {}, m)))),
      videoArea(tech)));
}

load($('#basics'), async (box) => {
  const basics = await api('/content/basics');
  const colors = ['red', 'yellow', 'green', 'blue', 'purple'];
  const cards = basics.map(basicCard);
  const picker = basics.map((tech, i) => {
    const button = el('button', { type: 'button', class: 'blob', onclick: () => show(i) }, tech.name);
    const color = colors[i % colors.length];
    button.style.setProperty('--blob', `var(--hold-${color})`);
    if (color === 'purple') button.style.setProperty('--ink', '#fff');
    return button;
  });
  function show(index) {
    cards.forEach((card, i) => {
      card.hidden = i !== index;
      picker[i].setAttribute('aria-pressed', String(i === index));
    });
  }
  box.replaceChildren(el('div', { class: 'blob-row', role: 'group', 'aria-label': '동작 선택' }, picker), ...cards);
  show(0);
});

// 기술: 분류 탭 + 접히는 카드
load($('#techniques'), async (box) => {
  const [categories, techniques] = await Promise.all([
    api('/content/techniqueCategories'), api('/content/techniques'),
  ]);
  const byId = Object.fromEntries(categories.map((c) => [c.id, c]));
  const cards = techniques.map((tech) => techniqueCard(tech, byId[tech.category]));
  const about = el('p', { class: 'tech-about', 'aria-live': 'polite' });

  const options = [{ id: '', name: '전체', desc: '카드를 누르면 자세한 방법이 펼쳐져요.' }, ...categories];
  const buttons = options.map((option, i) => el('button', {
    type: 'button', 'aria-pressed': 'false', onclick: () => filter(i),
  }, option.name));

  function filter(index) {
    const { id, desc } = options[index];
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    about.textContent = desc;
    for (const card of cards) {
      card.hidden = Boolean(id) && card.dataset.category !== id;
      if (card.hidden) card.querySelector('details').open = false;
    }
  }

  box.replaceChildren(
    el('div', { class: 'tabs', role: 'group', 'aria-label': '기술 분류' }, buttons),
    about,
    el('div', { class: 'tech-list' }, cards));
  filter(0);
});
