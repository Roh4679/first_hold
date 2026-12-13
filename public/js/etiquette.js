// 매너마다 그림 한 장면 (고정 SVG). do: true는 "이렇게", false는 "이러면 안 돼요"
const SCENES = (() => {
  const man = (x, y, limbs, color = '#F5F7FA') => `<g transform="translate(${x} ${y})" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M0 0 V-38 ${limbs}"/><circle cy="-56" r="14" fill="#C6FF00" stroke="none"/></g>`;
  const STAND = 'M0 0 L-14 44 M0 0 L14 44 M0 -32 L-20 -8 M0 -32 L20 -8';
  const CLIMB = 'M0 0 L-26 8 L-22 44 M0 0 L26 -6 L24 32 M0 -32 L-28 -50 L-24 -82 M0 -32 L30 -40 L32 -74';
  const UP = 'M0 0 L-14 44 M0 0 L14 44 M0 -32 L-28 -68 M0 -32 L28 -68';
  const hold = (x, y, color) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="10" fill="${color}"/>`;
  const wall = `<path d="M20 20 H200 L190 244 H20Z" fill="#2A2F37"/>${hold(60, 70, '#E63946')}${hold(150, 56, '#3A86FF')}${hold(72, 190, '#FFBE0B')}${hold(150, 168, '#2EC4B6')}`;
  const mat = (x = 10, width = 380) => `<rect x="${x}" y="240" width="${width}" height="26" rx="13" fill="#3A86FF"/>`;
  const floor = '<rect x="10" y="262" width="380" height="8" rx="4" fill="#4A505A"/>';
  const bubble = (x, y, width, text) => `<rect x="${x}" y="${y}" width="${width}" height="44" rx="22" fill="#F5F7FA"/><path d="M${x + 26} ${y + 42} l-6 18 24-18Z" fill="#F5F7FA"/><text x="${x + width / 2}" y="${y + 30}" font-size="20" font-weight="900" text-anchor="middle" fill="#121417">${text}</text>`;

  return {
    'fall-zone': { do: false, art: `${wall}${mat()}${man(82, 100, CLIMB)}${man(154, 198, STAND, '#EF4444')}<ellipse cx="154" cy="248" rx="80" ry="18" fill="none" stroke="#EF4444" stroke-width="5" stroke-dasharray="12 9"/>` },
    'one-by-one': { do: true, art: `${wall}${mat(10, 220)}${floor}${man(110, 130, CLIMB)}${man(310, 218, STAND, '#9AA3AE')}` },
    'clean-mat': { do: false, art: `${mat()}<rect x="130" y="180" width="30" height="62" rx="10" fill="#2EC4B6"/><rect x="137" y="164" width="16" height="18" rx="3" fill="#F5F7FA"/><rect x="210" y="218" width="76" height="34" rx="8" fill="#121417" stroke="#F5F7FA" stroke-width="5" transform="rotate(-10 248 235)"/>` },
    'rest-outside': { do: true, art: `${mat(10, 180)}${floor}<path d="M236 218 H356 M252 218 V262 M340 218 V262" stroke="#FFBE0B" stroke-width="12" stroke-linecap="round"/>${man(280, 208, 'M0 0 L40 4 L44 52 M0 -32 L24 -8 M0 -32 L-18 -6')}` },
    'no-spray': { do: false, art: `${wall}${mat()}${man(100, 130, CLIMB)}${man(290, 196, 'M0 0 L-14 44 M0 0 L14 44 M0 -32 L-34 -46 M0 -32 L16 -6', '#9AA3AE')}${bubble(230, 60, 140, '거기 왼발!')}` },
    'brush-hold': { do: true, art: `${mat()}<path d="M40 20 H200 L190 244 H40Z" fill="#2A2F37"/><ellipse cx="130" cy="100" rx="42" ry="32" fill="#FF5A1F"/>${man(270, 196, 'M0 0 L-14 44 M0 0 L14 44 M0 -32 L-40 -52 M0 -32 L-34 -30')}<path d="M236 148 L164 108" stroke="#FFBE0B" stroke-width="9" stroke-linecap="round"/><rect x="140" y="86" width="26" height="38" rx="8" fill="#FFBE0B" transform="rotate(28 153 105)"/>` },
    'chalk-care': { do: false, art: `${mat()}${man(120, 196, STAND)}<g fill="#F5F7FA"><circle cx="232" cy="226" r="30"/><circle cx="272" cy="212" r="22" opacity=".85"/><circle cx="196" cy="200" r="14" opacity=".65"/><circle cx="300" cy="234" r="14" opacity=".75"/><circle cx="254" cy="170" r="11" opacity=".5"/><circle cx="296" cy="176" r="7" opacity=".4"/></g>` },
    'ask-before-film': { do: true, art: `${floor}${man(100, 218, STAND, '#9AA3AE')}${man(300, 218, 'M0 0 L-14 44 M0 0 L14 44 M0 -32 L-36 -34 M0 -32 L-36 -46')}<rect x="244" y="164" width="24" height="40" rx="5" fill="#121417" stroke="#F5F7FA" stroke-width="4"/>${bubble(190, 50, 150, '찍어도 돼요?')}` },
    'return-gear': { do: true, art: `${floor}<path d="M232 130 H360 M232 196 H360 M242 100 V262 M350 100 V262" stroke="#9AA3AE" stroke-width="8"/><path d="M262 124 q6-28 30-18 l28 12 v10 h-58Z M262 190 q6-28 30-18 l28 12 v10 h-58Z" fill="#FF5A1F"/>${man(120, 218, 'M0 0 L-14 44 M0 0 L14 44 M0 -32 L40 -40 M0 -32 L-18 -8')}<path d="M162 160 q6-26 28-17 l24 11 v9 h-52Z" fill="#FF5A1F"/>` },
    cheer: { do: true, art: `${wall}${mat()}${man(110, 108, CLIMB)}${man(300, 196, UP)}<text x="296" y="74" font-size="40" font-weight="900" font-style="italic" text-anchor="middle" fill="#C6FF00">나이스!</text>` },
  };
})();

load($('#rule-stage'), async (box) => {
  const rules = await api('/content/etiquette');
  let index = 0;
  const art = el('div', { class: 'rule-art' });
  const text = el('div', { class: 'rule-text', 'aria-live': 'polite' });
  const dots = rules.map((rule, i) => el('button', {
    type: 'button', class: 'dot', 'aria-label': rule.title, onclick: () => show(i),
  }, String(i + 1)));
  const arrow = (step, label, name) => el('button', {
    type: 'button', class: 'round', 'aria-label': name, onclick: () => show((index + step + rules.length) % rules.length),
  }, label);

  function show(next) {
    index = next;
    const rule = rules[index];
    const scene = SCENES[rule.id] ?? { do: true, art: '' };
    art.innerHTML = `<svg viewBox="0 0 400 280" role="img">${scene.art}</svg>`;
    art.firstChild.setAttribute('aria-label', `${rule.title} 그림`);
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === index)));
    text.replaceChildren(
      el('span', { class: scene.do ? 'badge badge-primary' : 'badge badge-accent' }, scene.do ? 'O 이렇게 해요' : 'X 이러면 안 돼요'),
      el('h3', {}, rule.title),
      el('p', {}, rule.desc),
      el('details', {}, el('summary', {}, '왜?'), el('p', {}, rule.why)));
  }

  box.replaceChildren(
    el('div', { class: 'rule' }, arrow(-1, '←', '이전 매너'), art, arrow(1, '→', '다음 매너')),
    text,
    el('div', { class: 'dots', role: 'group', 'aria-label': '매너 고르기' }, dots));
  show(0);
});

load($('#quiz'), async (box) => {
  const quiz = await api('/content/quiz');
  let index = 0;
  let score = 0;

  function showQuestion() {
    const item = quiz[index];
    const result = el('div', { 'aria-live': 'polite' });
    const buttons = [true, false].map((value) => el('button', {
      type: 'button', class: 'ox', 'aria-label': value ? '맞아요(O)' : '틀려요(X)',
      onclick: (event) => answer(value, event.currentTarget),
    }, value ? 'O' : 'X'));

    function answer(value, button) {
      const correct = value === item.answer;
      if (correct) score += 1;
      buttons.forEach((b) => { b.disabled = true; });
      button.classList.add(correct ? 'correct' : 'wrong');
      const next = el('button', {
        type: 'button', class: 'btn',
        onclick: () => { index += 1; (index < quiz.length ? showQuestion : showScore)(); },
      }, index + 1 < quiz.length ? '다음 문제' : '점수 보기');
      result.replaceChildren(
        el('p', { class: correct ? 'good-text' : 'bad-text' }, correct ? '정답이에요!' : '아쉬워요!'),
        el('p', {}, item.explain),
        next);
      next.focus();
    }

    box.replaceChildren(
      el('p', { class: 'label' }, `QUESTION ${index + 1} / ${quiz.length}`),
      el('p', { class: 'question' }, item.q),
      el('div', { class: 'ox-row' }, buttons),
      result);
  }

  function showScore() {
    box.replaceChildren(
      el('p', { class: 'label' }, 'SCORE'),
      el('p', { class: 'score' }, `${score} / ${quiz.length}`),
      el('p', {}, score === quiz.length ? '완벽해요! 매너왕이네요 👑' : '카드를 한 번 더 읽고 도전해 보세요.'),
      el('button', {
        type: 'button', class: 'btn',
        onclick: () => { index = 0; score = 0; showQuestion(); },
      }, '다시 하기'));
  }

  showQuestion();
});
