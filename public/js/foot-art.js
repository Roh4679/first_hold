// 발 기술 그림: 옆에서 본 암벽화(벽은 오른쪽)와 바닥에서 본 밑창. 색: 안쪽 날 = 라임, 바깥쪽 날 = 주황
// 여기의 SVG 문자열은 모두 고정값이라 innerHTML로 넣어도 안전하다.
const FootArt = (() => {
  const IN = '#C6FF00';
  const OUT = '#FF5A1F';

  // 원점은 발끝 밑. edge 색이 홀드에 닿는 앞부분에 칠해진다
  const shoe = (body, edge) => `<path d="M-96 -52 L-108 -118" stroke="#9AA3AE" stroke-width="22" stroke-linecap="round"/>
    <path d="M-118 -28 Q-118 -56 -94 -60 L-72 -58 Q-58 -36 -36 -32 L-6 -22 Q8 -16 2 -8 L-112 -8 Q-122 -12 -118 -28 Z" fill="${body}"/>
    <path d="M-114 -8 H4 Q2 2 -10 2 H-104 Q-114 2 -114 -8 Z" fill="#17181A" stroke="#9AA3AE" stroke-width="1.5"/>
    ${edge ? `<path d="M-42 -8 H4 Q2 2 -10 2 H-42 Z" fill="${edge}"/>` : ''}`;

  const wall = (x, y) => `<rect x="${x + 16}" y="0" width="14" height="${y + 60}" fill="#3A3F48"/>
    <path d="M${x - 30} ${y + 3} H${x + 16} V${y + 22} Q${x - 14} ${y + 22} ${x - 30} ${y + 3} Z" fill="#3A86FF"/>`;

  const text = (x, y, value, color = '#F5F7FA', size = 15) =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="900" text-anchor="middle">${value}</text>`;

  // 오른발 밑창을 바닥에서 본 모양. 엄지 쪽(안쪽)은 왼쪽
  const SOLE = 'M22 4 C44 0 56 22 52 48 C50 68 40 80 42 100 C43 118 20 122 14 104 C8 86 14 70 8 50 C0 26 4 8 22 4 Z';
  const sole = (x, y, { inner, outer }) => `<g transform="translate(${x} ${y})">
    <path d="${SOLE}" fill="#2A2F37" stroke="#9AA3AE" stroke-width="2"/>
    ${inner ? `<path d="M22 4 C4 8 0 26 8 50" fill="none" stroke="${IN}" stroke-width="7" stroke-linecap="round"/>` : ''}
    ${outer ? `<path d="M22 4 C44 0 56 22 52 48" fill="none" stroke="${OUT}" stroke-width="7" stroke-linecap="round"/>` : ''}
  </g>`;

  const step = (x, color, label) => `${wall(x, 130)}<g transform="translate(${x - 4} 130)">${shoe('#6B737E', color)}</g>${text(x - 50, 180, label, color)}`;

  const slide = (values) => `<animateTransform attributeName="transform" type="translate" values="${values}" keyTimes="0;0.3;0.55;0.75;1" dur="4s" repeatCount="indefinite"/>`;

  const ART = {
    edges: ['인사이드 엣지는 엄지 쪽, 아웃사이드 엣지는 새끼 쪽 날이에요', () => `
      ${step(140, IN, '안쪽 날')}
      ${step(300, OUT, '바깥쪽 날')}
      ${sole(132, 204, { inner: true, outer: true })}
      ${text(96, 250, '엄지 쪽', IN, 14)}${text(224, 250, '새끼 쪽', OUT, 14)}
      ${text(160, 346, '오른발 밑창', '#9AA3AE', 13)}`],
    outside: ['새끼 쪽 날로 딛고 골반을 벽 쪽으로 돌려요', () => `
      ${wall(214, 160)}<g transform="translate(210 160)">${shoe('#6B737E', OUT)}</g>
      <path d="M62 34 Q150 6 214 58" fill="none" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>
      <path d="M196 60 L220 63 L214 40 Z" fill="${OUT}"/>
      ${text(162, 94, '골반 → 벽')}
      ${sole(132, 206, { outer: true })}
      ${text(232, 252, '새끼 쪽', OUT, 14)}
      ${text(160, 346, '오른발 밑창', '#9AA3AE', 13)}`],
    // 주황(딛고 있던 발)이 뒤로 비켜나는 동안 라임(새 발)이 위에서 들어온다
    swap: ['딛고 있던 발이 비켜 주고, 새 발이 그 자리에 들어와요', () => `
      ${wall(250, 200)}
      <g transform="translate(246 200)"><g>${slide('0 0;0 0;-70 -40;-70 -40;0 0')}${shoe(OUT)}</g></g>
      <g transform="translate(246 200)"><g transform="translate(-70 -78)">${slide('-70 -78;-70 -78;0 0;0 0;-70 -78')}${shoe(IN)}</g></g>
      ${text(70, 262, '● 먼저 딛던 발', OUT)}${text(230, 262, '● 새로 올릴 발', IN)}`],
  };

  return {
    create(type) {
      const [label, draw] = ART[type];
      const box = document.createElement('div');
      box.innerHTML = `<svg viewBox="0 0 320 ${type === 'swap' ? 290 : 360}" role="img" aria-label="${label}">${draw()}</svg>`;
      const svg = box.firstElementChild;
      if (reducedMotion) svg.pauseAnimations();
      return el('figure', { class: 'foot-art' }, svg, el('figcaption', {}, label));
    },
  };
})();
