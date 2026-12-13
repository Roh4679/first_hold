// 클라이밍 종류별 움직이는 그림 (SVG + SMIL). 땅은 y=400, 1m ≈ 22.
// 여기의 SVG 문자열은 모두 고정값이라 innerHTML로 넣어도 안전하다.
const TypeScenes = (() => {
  // 엉덩이가 원점인 막대 인형
  const limbs = (poses, color) => poses[0].map((points, i) =>
    `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${
      poses.length > 1 ? `<animate attributeName="points" values="${[...poses, poses[0]].map((p) => p[i]).join(';')}" dur="1s" repeatCount="indefinite"/>` : ''
    }</polyline>`).join('');

  const CLIMB = [
    ['0,0 0,-15', '0,-13 -9,-16 -9,-29', '0,-13 9,-8 11,-19', '0,0 -10,4 -8,17', '0,0 11,-4 9,10'],
    ['0,0 0,-15', '0,-13 -9,-8 -11,-19', '0,-13 9,-16 9,-29', '0,0 -11,-4 -9,10', '0,0 10,4 8,17'],
  ];
  const BELAY = [['0,0 0,-15', '0,-13 -9,-5 -6,-11', '0,-13 -4,-2 -7,-7', '0,0 -5,8 -6,16', '0,0 5,8 6,16']];

  const person = (poses, color = '#F5F7FA') =>
    `${limbs(poses, color)}<circle cx="0" cy="-22" r="6" fill="#C6FF00"/>`;

  const move = (values, times, dur) =>
    `<animateTransform attributeName="transform" type="translate" values="${values.join(';')}" keyTimes="${times}" dur="${dur}" repeatCount="indefinite"/>`;

  const wall = (x, y, width) => `<path d="M${x} 400 L${x} ${y + 14} Q${x + 2} ${y} ${x + 18} ${y} L${x + width - 10} ${y + 4} L${x + width} 400 Z" fill="#2A2F37"/>`;
  const dots = (x, y, width, height, count) => Array.from({ length: count }, (_, i) =>
    `<ellipse cx="${x + 14 + ((i * 47) % (width - 28))}" cy="${y + 20 + ((i * height) / count)}" rx="6" ry="4.5" fill="${['#E63946', '#3A86FF', '#FFBE0B', '#2EC4B6', '#8338EC'][i % 5]}" transform="rotate(${i * 37} ${x + 14 + ((i * 47) % (width - 28))} ${y + 20 + ((i * height) / count)})"/>`).join('');
  const ruler = (y, label) => `<path d="M12 400 V${y} M6 ${y} H18 M6 400 H18" stroke="#FF5A1F" stroke-width="2" fill="none"/>
    <text x="4" y="${y - 9}" fill="#FF5A1F" font-size="17" font-weight="900" font-style="italic">${label}</text>`;
  const ground = '<rect x="0" y="400" width="220" height="6" rx="3" fill="#4A505A"/>';

  // 로프가 있는 두 장면: 클라이머 높이에 맞춰 줄이 함께 움직인다
  const rope = (rows, times, dur) =>
    `<polyline points="${rows[0]}" fill="none" stroke="#FF5A1F" stroke-width="2.5"><animate attributeName="points" values="${rows.join(';')}" keyTimes="${times}" dur="${dur}" repeatCount="indefinite"/></polyline>`;

  return {
    bouldering(height) {
      return `${wall(36, 278, 160)}${dots(36, 278, 160, 90, 8)}${ruler(278, height)}
        <rect x="24" y="384" width="190" height="18" rx="9" fill="#3A86FF"/>
        <g>${move(['110 367', '104 342', '112 316', '112 316', '138 367', '138 367'], '0;0.22;0.46;0.64;0.76;1', '5s')}${person(CLIMB)}</g>`;
    },
    toprope(height) {
      const hips = [383, 190, 190, 383];
      const times = '0;0.55;0.68;1';
      return `${wall(36, 140, 130)}${dots(36, 140, 130, 220, 12)}${ruler(140, height)}${ground}
        <circle cx="100" cy="150" r="7" fill="none" stroke="#F5F7FA" stroke-width="3"/>
        ${rope(hips.map((h) => `178,372 100,146 92,${h - 10}`), times, '7s')}
        <g>${move(hips.map((h) => `92 ${h}`), times, '7s')}${person(CLIMB)}</g>
        <g transform="translate(186 383)">${person(BELAY, '#9AA3AE')}</g>`;
    },
    lead(height) {
      const draws = [326, 258, 190, 122];
      const hips = [383, 300, 232, 164, 100, 100, 383];
      const times = '0;0.14;0.28;0.42;0.58;0.72;1';
      return `${wall(36, 58, 136)}${dots(36, 58, 136, 310, 16)}${ruler(58, height)}${ground}
        ${draws.map((y) => `<path d="M118 ${y} v10" stroke="#9AA3AE" stroke-width="3"/><circle cx="118" cy="${y + 13}" r="4" fill="none" stroke="#F5F7FA" stroke-width="2"/>`).join('')}
        ${rope(hips.map((h) => ['178,372', ...draws.map((y) => (y + 13 > h ? `118,${y + 13}` : `96,${h - 2}`)), `96,${h - 2}`].join(' ')), times, '9s')}
        <g>${move(hips.map((h) => `96 ${h}`), times, '9s')}${person(CLIMB)}</g>
        <g transform="translate(188 383)">${person(BELAY, '#9AA3AE')}</g>`;
    },
    speed(height) {
      const lane = (x, arrive) => `<rect x="${x + 10}" y="30" width="14" height="14" rx="3" fill="#FF5A1F"/>
        <polyline points="${x + 17},44 ${x + 3},371" fill="none" stroke="#FF5A1F" stroke-width="2.5">
          <animate attributeName="points" values="${x + 17},44 ${x + 3},371;${x + 17},44 ${x + 3},92;${x + 17},44 ${x + 3},92" keyTimes="0;${arrive};1" dur="4s" repeatCount="indefinite"/></polyline>
        <circle cx="${x}" cy="66" r="9" fill="#2A2F37" stroke="#F5F7FA" stroke-width="2">
          <animate attributeName="fill" values="#2A2F37;#C6FF00;#C6FF00" keyTimes="0;${arrive};1" calcMode="discrete" dur="4s" repeatCount="indefinite"/></circle>
        <g>${move([`${x} 383`, `${x} 104`, `${x} 104`], `0;${arrive};1`, '4s')}${person(CLIMB)}</g>`;
      return `${wall(36, 42, 170)}<path d="M121 46 V400" stroke="#4A505A" stroke-width="3"/>
        ${dots(36, 70, 78, 300, 10)}${dots(128, 70, 72, 300, 10)}${ruler(42, height)}${ground}
        ${lane(78, 0.55)}${lane(164, 0.72)}`;
    },
  };
})();
