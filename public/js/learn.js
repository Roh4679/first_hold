load($('#type-scenes'), async (box) => {
  const types = await api('/content/types');
  box.replaceChildren(...types.map((type) => {
    const art = el('div', { class: 'scene-art', role: 'img', 'aria-label': `${type.name}: ${type.tagline}, 높이 ${type.height}` });
    art.innerHTML = `<svg viewBox="0 0 220 410">${TypeScenes[type.id]?.(type.height) ?? ''}</svg>`;
    if (reducedMotion) art.firstChild.pauseAnimations();
    return el('figure', { class: 'scene' },
      art,
      el('figcaption', {},
        el('h3', {}, type.name),
        el('p', {}, type.tagline),
        el('span', { class: 'badge' }, type.rope ? '로프 있음' : '로프 없음'),
        type.forBeginner && el('span', { class: 'badge badge-primary' }, '입문 추천')));
  }));
});

load($('#grades'), async (box) => {
  const grades = await api('/content/grades');
  const info = $('#grade-info');
  box.replaceChildren(...grades.map((grade, i) => {
    const show = () => info.replaceChildren(
      el('strong', {}, `${grade.label} · ${grade.vGrade}`), ' ', grade.desc);
    const bar = el('span', { class: 'bar' });
    bar.style.background = grade.color;
    bar.style.height = `${((i + 1) / grades.length) * 100}%`;
    return el('button', {
      type: 'button', class: 'grade', 'aria-label': `${grade.label} ${grade.vGrade}: ${grade.desc}`,
      onmouseenter: show, onfocus: show, onclick: show,
    }, el('span', { class: 'bar-area' }, bar), el('span', {}, grade.label), el('small', {}, grade.vGrade));
  }));
});

load($('#terms'), async (box) => {
  const terms = await api('/content/terms');
  const cards = terms.map((t) => {
    const front = el('span', { class: 'face front' }, el('strong', {}, t.term), el('small', {}, t.en));
    const back = el('span', { class: 'face back', 'aria-hidden': 'true' }, t.meaning);
    const card = el('button', {
      type: 'button', class: 'flip', 'aria-pressed': 'false',
      onclick: () => {
        const flipped = card.classList.toggle('flipped');
        card.setAttribute('aria-pressed', String(flipped));
        front.setAttribute('aria-hidden', String(flipped));
        back.setAttribute('aria-hidden', String(!flipped));
      },
    }, el('span', { class: 'flip-inner' }, front, back));
    return { card, text: `${t.term} ${t.en} ${t.meaning}`.toLowerCase() };
  });
  const empty = el('p', {}, '검색 결과가 없어요.');
  empty.hidden = true;
  box.replaceChildren(...cards.map((c) => c.card), empty);

  const search = $('#term-search');
  const filter = () => {
    const query = search.value.trim().toLowerCase();
    cards.forEach((c) => { c.card.hidden = !c.text.includes(query); });
    empty.hidden = cards.some((c) => !c.card.hidden);
  };
  search.addEventListener('input', filter);
  filter();
});

for (const button of document.querySelectorAll('[data-scroll]')) {
  button.addEventListener('click', () => {
    const deck = $('#terms');
    deck.scrollBy({ left: deck.clientWidth * 0.8 * Number(button.dataset.scroll), behavior: reducedMotion ? 'auto' : 'smooth' });
  });
}
