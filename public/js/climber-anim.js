// SVG 막대 인형 클라이머. 좌표계는 320×420.
(function () {
  const ARM = [52, 50];   // 위팔, 아래팔
  const LEG = [62, 60];   // 허벅지, 정강이
  const TORSO = 75;
  const HEAD_R = 14;
  const HOLD_TIME = 1200;
  const MOVE_TIME = 800;

  // 키프레임: hip(골반), lean(몸통 기울기, +는 오른쪽), lh/rh(손), lf/rf(발), text(자막)
  // 선택: red(빨갛게 칠할 부위), shake(흔들림), k(다리 길이 비율: 무릎을 바깥으로 벌려 짧아 보이는 효과),
  //       knee/elbow(굽는 방향), lk/rk(왼·오른 무릎만), burst(충격 표시 위치),
  //       twist(몸을 옆으로 돌린 정도 0~1), turn(문 열림처럼 도는 각도)
  // 시퀀스 선택: hold/move(정지·이동 시간), pivot(흔들림·회전의 중심이 되는 손)
  // base는 모든 프레임의 공통값이다.
  const frames = (base, list) => list.map((f) => ({ lean: 0, red: [], k: 1, twist: 0, turn: 0, ...base, ...f }));

  const SEQUENCES = {};

  // ── 팔 펴고 매달리기 (정면) ──
  {
    const hands = { lh: [130, 80], rh: [190, 80] };
    const feet = { lf: [115, 325], rf: [205, 325] };
    SEQUENCES['straight-arm'] = {
      view: 'front',
      holds: [[130, 80], [190, 80], [115, 325], [205, 325]],
      good: frames({ ...hands, ...feet }, [
        { hip: [160, 240], text: '손을 홀드에 걸고, 발을 올려요' },
        { hip: [160, 255], text: '팔을 쭉 펴요. 뼈로 매달려요' },
        { hip: [152, 252], rh: [222, 205], text: '쉴 땐 한 손씩 털어 줘요' },
        { hip: [168, 252], lh: [98, 205], text: '골반은 낮게, 팔은 길게!' },
      ]),
      bad: frames({ ...hands, ...feet, red: ['arms'] }, [
        { hip: [160, 205], text: '팔을 굽혀 몸을 끌어올려요' },
        { hip: [160, 190], lf: [142, 308], rf: [178, 308], text: '발이 떨어져 대롱대롱…' },
        { hip: [160, 196], lf: [150, 312], rf: [188, 305], shake: true, text: '팔 힘만 쓰니 금방 펌핑돼요 (팔에 피로가 꽉 차요)' },
      ]),
    };
  }

  // ── 발 먼저 옮기기 (정면) ──
  {
    const start = { lh: [130, 115], rh: [190, 115], lf: [135, 350], rf: [195, 350] };
    SEQUENCES['feet-first'] = {
      view: 'front',
      holds: [[130, 115], [190, 115], [190, 58], [135, 350], [195, 350], [200, 310]],
      good: frames(start, [
        { hip: [160, 275], text: '위쪽 홀드를 잡고 싶어요' },
        { hip: [155, 275], rf: [200, 310], text: '먼저 오른발을 한 칸 올려요' },
        { hip: [176, 232], rf: [200, 310], text: '다리로 일어서요' },
        { hip: [176, 232], rf: [200, 310], rh: [190, 58], text: '그다음 손을 뻗으면 쉽게 닿아요' },
      ]),
      bad: frames(start, [
        { hip: [164, 262], rh: [200, 88], red: ['arms'], text: '발은 그대로 두고 손부터 뻗어요' },
        { hip: [168, 246], rh: [190, 58], red: ['arms'], text: '몸만 길게 늘어나고 닿지 않아요' },
        { hip: [168, 246], rh: [190, 58], red: ['arms'], shake: true, text: '버티느라 팔에 힘이 다 빠져요' },
      ]),
    };
  }

  // ── 몸을 벽에 붙이기 (측면, 벽은 오른쪽) ──
  {
    const on = { lh: [258, 80], rh: [258, 80], lf: [258, 330], rf: [258, 330] };
    SEQUENCES['hip-to-wall'] = {
      view: 'side',
      wall: 270,
      holds: [[258, 80], [258, 330]],
      good: frames({ ...on, k: 0.66 }, [
        { hip: [226, 256], lean: 12, text: '발을 홀드에 확실히 올려요' },
        { hip: [242, 254], lean: 5, text: '골반을 벽 가까이 밀어요. 상체는 곧게!' },
        { hip: [240, 250], lean: 6, text: '체중이 발에 실려 팔이 편해요' },
      ]),
      bad: frames(on, [
        { hip: [200, 245], lean: 25, red: ['arms'], text: '엉덩이가 뒤로 빠져요' },
        { hip: [182, 235], lean: 35, red: ['arms'], text: '팔이 몸무게를 다 받아요' },
        { hip: [182, 236], lean: 35, red: ['arms'], shake: true, text: '팔이 후들후들, 오래 못 버텨요' },
      ]),
    };
  }

  // ── 3점 지지 (정면) ──
  {
    const start = { lh: [118, 110], rh: [205, 110], lf: [125, 345], rf: [195, 345] };
    SEQUENCES['three-point'] = {
      view: 'front',
      holds: [[118, 110], [205, 110], [125, 345], [195, 345], [120, 300], [200, 300], [120, 60], [200, 60]],
      good: frames(start, [
        { hip: [160, 255], text: '네 곳이 모두 붙어 있어요' },
        { hip: [165, 255], lf: [120, 300], text: '왼발 하나만 옮겨요' },
        { hip: [160, 255], lf: [120, 300], rf: [200, 300], text: '이번엔 오른발만' },
        { hip: [160, 220], lf: [120, 300], rf: [200, 300], text: '다리로 일어나요' },
        { hip: [165, 220], lf: [120, 300], rf: [200, 300], lh: [120, 60], text: '왼손만 옮겨요' },
        { hip: [160, 220], lf: [120, 300], rf: [200, 300], lh: [120, 60], rh: [200, 60], text: '오른손만. 늘 3곳은 붙어 있어요' },
      ]),
      bad: frames(start, [
        { hip: [160, 255], text: '네 곳이 붙어 있는 상태에서…' },
        { hip: [170, 245], lh: [105, 75], rf: [225, 300], shake: true, red: ['lh', 'rf'], text: '손과 발을 동시에 옮겨요' },
        { hip: [188, 250], lean: 14, lh: [95, 140], rf: [240, 320], shake: true, red: ['all'], text: '몸이 문처럼 휙 돌아가요!' },
      ]),
    };
  }

  // ── 안전하게 내려오기·떨어지기 (측면) ──
  SEQUENCES['safe-fall'] = {
    view: 'side',
    wall: 270,
    floor: 378,
    holds: [[258, 42], [258, 80], [258, 125], [258, 197], [258, 300], [258, 345]],
    good: frames({}, [
      { hip: [228, 225], lean: 10, k: 0.66, lh: [258, 80], rh: [258, 80], lf: [258, 300], rf: [258, 300], text: '힘이 빠지면 먼저 아래를 살펴요' },
      { hip: [228, 270], lean: 10, k: 0.66, lh: [258, 125], rh: [258, 125], lf: [258, 345], rf: [258, 345], text: '홀드를 밟고 낮은 곳까지 내려와요' },
      { hip: [180, 275], lean: 8, lh: [225, 215], rh: [225, 215], lf: [192, 372], rf: [192, 372], text: '벽에서 살짝 떨어지며 뛰어요' },
      { hip: [162, 320], lean: 25, lh: [245, 285], rh: [245, 285], lf: [188, 378], rf: [188, 378], text: '두 발로, 무릎을 굽혀 착지해요' },
      { hip: [135, 355], lean: -45, lh: [155, 310], rh: [155, 310], lf: [195, 350], rf: [195, 350], knee: [0, -1], text: '엉덩이 → 등 순서로 뒤로 굴러요' },
      { hip: [145, 362], lean: -86, lh: [105, 320], rh: [105, 320], lf: [200, 320], rf: [200, 320], knee: [0, -1], text: '손은 바닥을 짚지 말고 가슴 앞에!' },
    ]),
    bad: frames({}, [
      { hip: [222, 122], lean: 8, k: 0.66, lh: [258, 42], rh: [258, 42], lf: [258, 197], rf: [258, 197], text: '높은 곳에서 그냥 손을 놓아요' },
      { hip: [175, 195], lh: [205, 95], rh: [205, 95], lf: [180, 316], rf: [180, 316], red: ['legs'], text: '다리를 편 채로 떨어져요' },
      { hip: [168, 258], lean: 8, lh: [210, 180], rh: [210, 180], lf: [178, 378], rf: [178, 378], red: ['legs'], burst: [178, 376], shake: true, text: '무릎이 충격을 그대로 받아요' },
      { hip: [142, 325], lean: -40, lh: [72, 374], rh: [72, 374], lf: [230, 374], rf: [230, 374], red: ['arms'], burst: [72, 374], text: '손으로 바닥을 짚으면 손목을 다쳐요!' },
    ]),
  };

  // ── 체중 이동 (정면) ──
  {
    const start = { lh: [110, 120], rh: [170, 125], lf: [122, 340], rf: [215, 335] };
    SEQUENCES['weight-shift'] = {
      view: 'front',
      holds: [[110, 120], [170, 125], [235, 75], [122, 340], [215, 335]],
      good: frames(start, [
        { hip: [145, 268], text: '오른쪽 위 홀드를 잡고 싶어요' },
        { hip: [192, 262], lean: 6, text: '먼저 골반을 오른발 위로 옮겨요' },
        { hip: [186, 240], lean: 6, rh: [235, 75], text: '다리로 밀며 뻗으면 닿아요' },
      ]),
      bad: frames(start, [
        { hip: [145, 268], text: '중심은 왼쪽에 둔 채로' },
        { hip: [145, 262], rh: [215, 105], red: ['arms'], text: '손만 오른쪽으로 뻗어요' },
        { hip: [143, 262], rh: [235, 75], red: ['arms'], shake: true, text: '몸이 안 따라가서 닿지 않아요' },
      ]),
    };
  }

  // ── 플래깅 (정면) ──
  {
    const start = { lh: [140, 105], rh: [190, 105], lf: [155, 335], rf: [190, 340] };
    SEQUENCES.flagging = {
      view: 'front',
      pivot: 'rh',
      holds: [[140, 105], [190, 105], [118, 68], [190, 340]],
      good: frames(start, [
        { hip: [175, 250], text: '디딜 발 홀드가 하나뿐이에요' },
        { hip: [175, 248], lf: [76, 315], text: '남는 다리를 옆으로 길게 뻗어요' },
        { hip: [172, 232], lean: -4, lf: [76, 315], lh: [118, 68], text: '몸이 안 돌아가서 손이 편해요' },
      ]),
      bad: frames(start, [
        { hip: [175, 250], text: '다리를 그냥 늘어뜨린 채' },
        { hip: [173, 248], lh: [118, 90], lf: [165, 345], text: '왼손을 떼는 순간…' },
        { hip: [172, 250], lh: [85, 160], lf: [150, 340], turn: 22, shake: true, red: ['all'], text: '몸이 문처럼 휙 열려요!' },
      ]),
    };
  }

  // ── 백스텝 (정면, 몸을 옆으로 돌리면 어깨·골반이 좁아 보인다) ──
  {
    const start = { lh: [140, 110], rh: [185, 135], lf: [110, 325], rf: [185, 335] };
    SEQUENCES.backstep = {
      view: 'front',
      holds: [[140, 110], [185, 135], [196, 62], [110, 325], [185, 335], [150, 335]],
      good: frames(start, [
        { hip: [160, 255], text: '오른쪽 위 홀드를 노려요' },
        { hip: [158, 250], rf: [150, 335], rk: [-1, 0.1], twist: 0.7, text: '오른발 바깥쪽으로 딛고 골반을 벽으로' },
        { hip: [158, 232], rf: [150, 335], rk: [-1, 0.3], twist: 0.7, rh: [196, 62], text: '같은 쪽 손이 멀리 뻗어져요' },
      ]),
      bad: frames(start, [
        { hip: [160, 255], text: '몸은 정면을 본 채로' },
        { hip: [150, 262], rh: [195, 90], red: ['arms'], text: '팔 힘으로만 당겨요' },
        { hip: [150, 262], rh: [196, 62], red: ['arms'], shake: true, text: '골반이 멀어 손이 모자라요' },
      ]),
    };
  }

  // ── 데드포인트 (정면) ──
  {
    const start = { lh: [135, 110], rh: [185, 110], lf: [140, 335], rf: [195, 335] };
    SEQUENCES.deadpoint = {
      view: 'front',
      hold: 800,
      move: 500,
      holds: [[135, 110], [185, 110], [205, 45], [140, 335], [195, 335]],
      good: frames(start, [
        { hip: [160, 262], text: '잡을 홀드를 먼저 봐요' },
        { hip: [160, 282], text: '골반을 살짝 내렸다가' },
        { hip: [168, 220], rh: [205, 45], text: '가장 높이 뜬 순간에 잡아요!' },
        { hip: [168, 222], rh: [205, 45], text: '짧게 끊어서 딱!' },
      ]),
      bad: frames(start, [
        { hip: [160, 262], text: '같은 준비 자세에서' },
        { hip: [160, 282], text: '골반을 내렸다가 올라가요' },
        { hip: [166, 222], rh: [190, 90], text: '손을 늦게 내밀어요' },
        { hip: [165, 275], rh: [228, 85], red: ['arms'], shake: true, text: '몸이 떨어지는 중이라 놓쳐요' },
      ]),
    };
  }

  // ── 다이노 (정면) ──
  {
    const start = { lh: [135, 135], rh: [185, 135], lf: [125, 370], rf: [195, 370] };
    const up = { lh: [140, 50], rh: [180, 50] };
    SEQUENCES.dyno = {
      view: 'front',
      hold: 700,
      move: 450,
      holds: [[135, 135], [185, 135], [140, 50], [180, 50], [125, 370], [195, 370], [125, 300], [195, 300]],
      good: frames(start, [
        { hip: [160, 290], text: '낮게 앉아 위를 봐요' },
        { hip: [160, 308], text: '반동! 무릎을 더 굽혀요' },
        { ...up, hip: [160, 195], lf: [138, 310], rf: [182, 310], text: '두 발이 떨어지며 점프!' },
        { ...up, hip: [160, 226], lf: [142, 345], rf: [178, 345], shake: true, text: '두 손으로 잡고 버텨요' },
        { ...up, hip: [160, 226], lf: [125, 300], rf: [195, 300], text: '발을 다시 벽에 올려요' },
      ]),
      bad: frames(start, [
        { hip: [160, 262], text: '다리를 편 채로' },
        { hip: [160, 240], lh: [138, 70], rh: [182, 70], lf: [128, 360], rf: [192, 360], red: ['arms'], text: '팔만 휘둘러 뛰어요' },
        { hip: [160, 255], lh: [125, 90], rh: [195, 90], lf: [132, 372], rf: [188, 372], red: ['arms'], text: '힘이 모자라 못 미쳐요' },
        { hip: [160, 320], lh: [115, 195], rh: [205, 195], lf: [135, 405], rf: [185, 405], red: ['all'], shake: true, text: '그대로 떨어져요' },
      ]),
    };
  }

  // ── 코디네이션 (정면, 정지를 짧게 해서 리듬을 보여준다) ──
  {
    const start = { lh: [120, 150], rh: [190, 130], lf: [120, 350], rf: [195, 330] };
    const step1 = { lf: [135, 290] };
    const step2 = { ...step1, lh: [135, 75] };
    const step3 = { ...step2, rf: [205, 270] };
    SEQUENCES.coordination = {
      view: 'front',
      hold: 300,
      move: 450,
      holds: [[120, 150], [190, 130], [135, 75], [210, 55], [120, 350], [195, 330], [135, 290], [205, 270]],
      good: frames(start, [
        { hip: [155, 262], text: '순서를 정하고, 시작!' },
        { ...step1, hip: [158, 255], text: '하나, 왼발' },
        { ...step2, hip: [160, 225], text: '둘, 왼손' },
        { ...step3, hip: [166, 220], text: '셋, 오른발' },
        { ...step3, rh: [210, 55], hip: [172, 200], text: '넷, 오른손! 쭉 이어서' },
      ]),
      bad: frames(start, [
        { hip: [155, 262], text: '한 동작씩 끊어서' },
        { ...step1, hip: [155, 262], red: ['arms'], text: '왼발… 멈칫' },
        { ...step1, hip: [155, 262], red: ['arms'], shake: true, text: '고민하는 동안 팔이 지쳐요' },
        { ...step2, hip: [155, 262], red: ['arms'], shake: true, text: '리듬이 끊겨 손이 모자라요' },
      ]),
    };
  }

  // ── 계산 ──
  const add = ([x, y], [dx, dy]) => [x + dx, y + dy];

  // 2관절 역운동학. prefer 방향에 가까운 쪽으로 관절을 굽힌다
  function solve(root, target, [l1, l2], prefer) {
    const dx = target[0] - root[0];
    const dy = target[1] - root[1];
    const dist = Math.hypot(dx, dy);
    const d = Math.min(Math.max(dist, Math.abs(l1 - l2) + 0.01), l1 + l2);
    const base = Math.atan2(dy, dx);
    const bend = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const joint = [base + bend, base - bend]
      .map((a) => [root[0] + l1 * Math.cos(a), root[1] + l1 * Math.sin(a)])
      .sort((a, b) => (b[0] - a[0]) * prefer[0] + (b[1] - a[1]) * prefer[1])[0];
    return [root, joint, add(root, [d * Math.cos(base), d * Math.sin(base)])];
  }

  function pose(f, view) {
    const rad = (f.lean * Math.PI) / 180;
    const up = [Math.sin(rad), -Math.cos(rad)];
    const across = [Math.cos(rad), Math.sin(rad)];
    const chest = add(f.hip, [up[0] * TORSO, up[1] * TORSO]);
    const head = add(chest, [up[0] * 24, up[1] * 24]);
    const front = view === 'front';
    // 정면은 좌우로 벌어지고, 측면은 먼 쪽 팔다리를 살짝 비껴 그린다
    const off = (point, side, width) => (front
      ? add(point, [across[0] * side * width, across[1] * side * width])
      : add(point, [side < 0 ? -5 : 0, 0]));
    const elbow = (side) => f.elbow || (front ? [side, 0.3] : [-0.2, 1]);
    const knee = (side) => f[side < 0 ? 'lk' : 'rk'] || f.knee || (front ? [side, -0.2] : [1, -0.1]);
    const wide = 1 - f.twist;
    const shoulder = (side) => off(chest, side, 18 * wide);
    const hip = (side) => off(f.hip, side, 11 * wide);
    const leg = [LEG[0] * f.k, LEG[1] * f.k];
    return {
      head,
      torso: [f.hip, chest],
      shoulders: [shoulder(-1), shoulder(1)],
      hips: [hip(-1), hip(1)],
      lh: solve(shoulder(-1), f.lh, ARM, elbow(-1)),
      rh: solve(shoulder(1), f.rh, ARM, elbow(1)),
      lf: solve(hip(-1), f.lf, leg, knee(-1)),
      rf: solve(hip(1), f.rf, leg, knee(1)),
    };
  }

  const mix = (a, b, t) => a + (b - a) * t;
  const mixPoint = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  function between(a, b, t) {
    const out = { ...a };
    for (const key of ['lean', 'k', 'twist', 'turn']) out[key] = mix(a[key], b[key], t);
    for (const key of ['hip', 'lh', 'rh', 'lf', 'rf']) out[key] = mixPoint(a[key], b[key], t);
    return out;
  }
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

  // ── 그리기 ──
  function svg(tag, attrs, parent) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.append(node);
    return node;
  }
  const points = (list) => list.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

  window.CLIMBER = { SEQUENCES, pose }; // npm test가 자세를 검사할 때 쓴다

  window.createClimber = function (container, captionNode, name) {
    const seq = SEQUENCES[name];
    if (!seq) return { setMode() {} };

    const root = svg('svg', { viewBox: '0 0 320 420', role: 'img' }, container);
    if (seq.wall) {
      svg('rect', { x: seq.wall, y: 0, width: 320 - seq.wall, height: 420, class: 'wall' }, root);
    } else {
      svg('rect', { x: 50, y: 10, width: 220, height: 400, rx: 12, class: 'wall' }, root);
    }
    if (seq.floor) svg('rect', { x: 0, y: seq.floor + 4, width: seq.wall, height: 30, rx: 6, class: 'mat' }, root);
    seq.holds.forEach(([x, y], i) => {
      if (seq.wall) svg('rect', { x: x - 6, y: y - 4, width: seq.wall - x + 6, height: 12, rx: 5, class: `hold h${i % 4}` }, root);
      else svg('circle', { cx: x, cy: y, r: 10, class: `hold h${i % 4}` }, root);
    });

    const body = svg('g', { class: 'climber' }, root);
    const limb = (cls) => svg('polyline', { class: cls }, body);
    const parts = {
      lh: limb('far'), lf: limb('far'),
      shoulders: limb(''), hips: limb(''), torso: limb('torso'),
      rf: limb(''), rh: limb(''),
    };
    if (seq.view === 'front') { parts.lh.classList.remove('far'); parts.lf.classList.remove('far'); }
    const head = svg('circle', { r: HEAD_R, class: 'head' }, body);
    const burst = svg('path', { d: 'M0-24 6-8 22-14 12 0 24 10 7 9 8 25-2 12-14 22-11 6-25 2-10-5-18-18-4-10Z', class: 'burst' }, root);

    let mode = 'good';
    let elapsed = 0;
    let last = 0;
    let raf = 0;
    let shown = -1;

    function draw() {
      const list = seq[mode];
      const wait = seq.hold || HOLD_TIME;
      const travel = seq.move || MOVE_TIME;
      const step = Math.floor(elapsed / (wait + travel));
      const i = step % list.length;
      const into = elapsed - step * (wait + travel);
      const moving = into > wait;
      const isLast = i === list.length - 1;
      const t = moving ? ease((into - wait) / travel) : 0;
      // 마지막 → 처음은 보간하지 않고 잠깐 흐려졌다가 다시 시작한다
      const frame = moving && !isLast ? between(list[i], list[i + 1], t) : list[i];
      body.style.opacity = moving && isLast ? String(1 - t) : '1';

      const p = pose(frame, seq.view);
      for (const [key, node] of Object.entries(parts)) {
        node.setAttribute('points', points(p[key]));
        const group = key === 'lh' || key === 'rh' ? 'arms' : key === 'lf' || key === 'rf' ? 'legs' : '';
        node.classList.toggle('red', [key, group, 'all'].some((r) => frame.red.includes(r)));
      }
      head.setAttribute('cx', p.head[0]);
      head.setAttribute('cy', p.head[1]);

      const sway = frame.shake ? Math.sin(elapsed / 60) * 2.5 : 0;
      const [px, py] = frame[seq.pivot || 'lh'];
      body.setAttribute('transform', `rotate(${frame.turn + sway} ${px} ${py})`);

      burst.style.display = frame.burst ? '' : 'none';
      if (frame.burst) burst.setAttribute('transform', `translate(${frame.burst})`);

      if (shown !== i) {
        shown = i;
        captionNode.textContent = list[i].text;
        root.setAttribute('aria-label', `${mode === 'good' ? '올바른' : '잘못된'} 자세 애니메이션: ${list[i].text}`);
      }
    }

    function tick(now) {
      elapsed += Math.max(0, Math.min(now - last, 100)); // rAF 시각이 last보다 이를 수 있다
      last = now;
      draw();
      raf = requestAnimationFrame(tick);
    }

    draw();
    if (!reducedMotion) {
      new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(raf);
        if (!entry.isIntersecting) return;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }).observe(container);
    }

    return {
      setMode(next) {
        mode = next;
        elapsed = 0;
        shown = -1;
        draw();
      },
    };
  };
})();
