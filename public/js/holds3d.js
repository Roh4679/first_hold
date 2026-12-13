// 3D 홀드 뷰어: 마네킹 손·발·전신이 홀드를 잡고 밟는다.
// WebGL이나 CDN을 쓸 수 없으면 글 목록으로 대신한다.
const viewer = $('#holds-viewer');

const MODES = [['hand', '손으로 잡기', 'grip'], ['foot', '발로 밟기', 'foot'], ['body', '전신', 'body']];

// 손 모양. pos/rot는 손목, arm은 팔뚝이 뻗는 방향, curl은 검지→새끼의 [첫째, 둘째, 끝 마디] 굽힘(라디안),
// thumb는 엄지 끝이 닿을 점, free는 홀드에 닿지 않고 접어 두는 손가락
const GRIPS = {
  jug: { // 오픈 그립: 손가락을 턱 너머 깊이 건다
    pos: [0, -0.42, 0.98], rot: [-0.12, 0, 0], arm: [0.08, -1, 0.42],
    curl: [[0.9, 1.2, 0.85], [0.92, 1.25, 0.85], [0.95, 1.22, 0.85], [1.05, 1.15, 0.8]], thumb: [-0.44, 0.28, 0.76],
  },
  crimp: { // 하프 크림프: 둘째 마디를 직각으로 세우고 끝마디는 편다
    pos: [0, -0.72, 0.72], rot: [-0.12, 0, 0], arm: [0.08, -1, 0.45],
    curl: [[0.3, 1.5, 0.25], [0.18, 1.65, 0.2], [0.22, 1.65, 0.2], [0.5, 1.4, 0.25]], thumb: [-0.42, -0.08, 0.42],
  },
  sloper: { // 손바닥 전체를 덮는 오픈 핸드
    pos: [0, -0.5, 0.91], rot: [-0.36, 0, 0], arm: [0.05, -1, 0.55],
    curl: [[1.3, 1.35, 1], [1.3, 1.35, 1], [1.35, 1.35, 1], [1.45, 1.35, 1]], thumb: [-0.56, -0.02, 0.38],
  },
  pinch: { // 엄지와 네 손가락이 마주 누른다. 팔꿈치는 아래로
    pos: [0.8, -0.1, 0.66], rot: [0, 0, 1.33], arm: [0.62, -0.72, 0.4],
    curl: [[0.9, 1.65, 1.1], [0.9, 1.7, 1.1], [0.95, 1.7, 1.1], [1.05, 1.65, 1]], thumb: [0.29, -0.24, 0.27],
  },
  pocket: { // 중지·약지 두 손가락만 넣는다
    pos: [0, -0.05, 1.32], rot: [-1.45, 0, 0], arm: [0.05, -0.72, 0.7],
    curl: [[1.35, 1.65, 1], [0.05, 0.3, 0.5], [0.08, 0.32, 0.5], [1.45, 1.65, 1]], free: [0, 3], thumb: [-0.42, -0.25, 0.62],
  },
  chip: { // 아주 작은 돌기: 손끝 두세 개만 겨우 걸린다
    pos: [0, -0.74, 0.66], rot: [-0.12, 0, 0], arm: [0.08, -1, 0.45],
    curl: [[0.35, 1.5, 0.3], [0.2, 1.65, 0.2], [0.25, 1.65, 0.2], [1.2, 1.5, 0.8]], free: [3], thumb: [-0.32, -0.1, 0.34],
  },
  microcrimp: { // 풀 크림프에 가깝게 마디를 세운다
    pos: [0, -0.73, 0.63], rot: [-0.12, 0, 0], arm: [0.08, -1, 0.45],
    curl: [[0.3, 1.6, 0.2], [0.18, 1.75, 0.15], [0.22, 1.75, 0.15], [0.5, 1.5, 0.2]], thumb: [-0.36, -0.04, 0.3],
  },
  mono: { // 중지 하나만 넣는다
    pos: [0.08, -0.12, 1.3], rot: [-1.45, 0, 0], arm: [0.05, -0.72, 0.7],
    curl: [[1.45, 1.65, 1], [0.05, 0.3, 0.5], [1.45, 1.65, 1], [1.45, 1.65, 1]], free: [0, 2, 3], thumb: [-0.34, -0.3, 0.6],
  },
};
// 손가락 뼈대 [뿌리 x, 뿌리 y, 마디 길이, 굵기, 편 손에서 벌어진 각, 잡을 때 벌어진 각]
const FINGERS = [
  [-0.255, 0.66, [0.3, 0.22, 0.17], 0.092, 0.22, 0.03],
  [-0.082, 0.71, [0.34, 0.25, 0.18], 0.095, 0.07, 0],
  [0.092, 0.69, [0.32, 0.23, 0.17], 0.09, -0.08, -0.02],
  [0.25, 0.61, [0.25, 0.18, 0.16], 0.08, -0.24, -0.07],
];
const THUMB = { base: [-0.17, 0.14, -0.03], dir: [-0.66, 0.72, -0.2], lengths: [0.36, 0.3], r: 0.125 };
// 발 배치. from에서 dir 방향으로 내려오다가 홀드에 닿으면 멈춘다. tilt > 0이면 뒤꿈치가 내려간다
const STEPS = {
  jug: { from: [0, 1.4, 0.56], dir: [0, -1, 0], tilt: 0.1 },
  crimp: { from: [0, 1.4, 0.12], dir: [0, -1, 0], tilt: 0.05 },
  sloper: { from: [0, 1.5, 0.12], dir: [0, -1, 0], tilt: 0.4 },
  pinch: { from: [0, 1.7, 0.3], dir: [0, -1, 0], tilt: -0.05 },
  pocket: { from: [0, -0.06, 1.5], dir: [0, 0, -1], tilt: -0.15 },
  chip: { from: [0, 1.4, 0.08], dir: [0, -1, 0], tilt: 0.02 },
  microcrimp: { from: [0, 1.4, 0.06], dir: [0, -1, 0], tilt: 0.03 },
  mono: { from: [0, -0.04, 1.5], dir: [0, 0, -1], tilt: -0.15 },
};
// 옆에서 본 단면 [z(벽에서 나온 거리), y]
const PROFILES = {
  jug: { width: 1.5, points: [[0, -0.5], [0.3, -0.45], [0.62, -0.14], [0.74, 0.28], [0.66, 0.38], [0.54, 0.34], [0.44, 0.02], [0.24, -0.05], [0.1, 0.12], [0, 0.16]] },
  crimp: { width: 1.3, points: [[0, -0.34], [0.08, -0.3], [0.2, -0.04], [0.24, 0.05], [0.2, 0.09], [0, 0.08]] },
  chip: { width: 0.34, points: [[0, -0.2], [0.07, -0.17], [0.16, -0.04], [0.18, 0.03], [0.12, 0.08], [0, 0.08]] },
  microcrimp: { width: 0.95, points: [[0, -0.22], [0.05, -0.19], [0.1, -0.02], [0.12, 0.04], [0.09, 0.07], [0, 0.06]] },
};
// 구멍 홀드 [고리 반지름, 고리 굵기, 벽에서의 높이]
const RINGS = { pocket: [0.48, 0.23, 0.18], mono: [0.29, 0.16, 0.13] };
const BEVEL = 0.03;

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

const warningBox = (hold) => el('p', { class: 'warning' }, el('strong', {}, '⚠ 부상 주의'), ` ${hold.warning}`);

function showFallback(holds) {
  viewer.className = 'fallback';
  viewer.replaceChildren(...holds.map((hold) => el('article', {},
    el('h3', {}, hold.name, ' ', stars(hold.difficulty, 5)),
    el('p', {}, `손 · ${hold.grip}`),
    el('p', {}, `발 · ${hold.foot}`),
    hold.warning ? warningBox(hold) : null)));
}

// 2차원 다각형까지의 부호 있는 거리 (안쪽이 음수)
function polygonDistance(points, x, y) {
  let best = Infinity;
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[j];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? -best : best;
}

// 손가락과 발이 어디서 멈출지 정하는 홀드별 거리 함수
const SDF = {
  ...Object.fromEntries(Object.entries(PROFILES).map(([id, { width, points }]) => [id, (p) => {
    const side = polygonDistance(points, p.z, p.y);
    const end = Math.abs(p.x) - width / 2;
    return (side < 0 && end < 0 ? Math.max(side, end) : Math.hypot(Math.max(side, 0), Math.max(end, 0))) - BEVEL;
  }])),
  sloper(p) {
    const k0 = Math.hypot(p.x / 0.75, p.y / 0.62, p.z / 0.5);
    const k1 = Math.hypot(p.x / 0.75 ** 2, p.y / 0.62 ** 2, p.z / 0.5 ** 2);
    return k1 ? (k0 * (k0 - 1)) / k1 : -0.5;
  },
  pinch: (p) => Math.hypot(p.x, p.y - Math.max(-0.5, Math.min(0.5, p.y)), p.z - 0.3) - 0.24,
  ...Object.fromEntries(Object.entries(RINGS).map(([id, [r, tube, z]]) => [id,
    (p) => Math.hypot(Math.hypot(p.x, p.y) - r, p.z - z) - tube])),
};

async function start(holds) {
  const THREE = await import('three');
  const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); // WebGL이 없으면 여기서 예외

  const material = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
  const SKIN = material(0xdca882);
  const JOINT = material(0xb8936b);
  const SHOE = material(0xff5a1f, 0.5);
  const SOLE = material(0x17181a, 0.9);
  const SHIRT = material(0xb9c0ca, 0.8);
  const PANTS = material(0x8a929e, 0.85);
  const BELT = material(0x22252a, 0.8);
  const CHALK = material(0xf5f7fa, 1);
  const WALL = material(0x555a63, 0.95);
  const Y = new THREE.Vector3(0, 1, 0);
  const vec = (a) => new THREE.Vector3(...a);

  function mesh(parent, geometry, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geometry, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const ball = (parent, r, mat, x, y, z) => mesh(parent, new THREE.SphereGeometry(r, 20, 14), mat, x, y, z);

  // 두 점을 잇는 막대. 반환한 함수로 위치를 다시 잡는다
  function bone(parent, r1, r2, mat) {
    const m = mesh(parent, new THREE.CylinderGeometry(r2, r1, 1, 16), mat);
    return (a, b) => {
      const d = b.clone().sub(a);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.scale.set(1, d.length(), 1);
      m.quaternion.setFromUnitVectors(Y, d.normalize());
    };
  }

  function extrude(points, width, mat) {
    const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: width, bevelSize: BEVEL, bevelThickness: BEVEL, bevelSegments: 3,
    });
    geometry.rotateY(-Math.PI / 2);
    geometry.translate(width / 2, 0, 0);
    return new THREE.Mesh(geometry, mat);
  }

  function makeHold(hold) {
    const group = new THREE.Group();
    const mat = material(hold.color, 0.75);
    if (PROFILES[hold.id]) {
      group.add(extrude(PROFILES[hold.id].points, PROFILES[hold.id].width, mat));
    } else if (hold.id === 'sloper') {
      const dome = mesh(group, new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat);
      dome.rotation.x = Math.PI / 2;
      dome.scale.set(0.75, 0.5, 0.62);
    } else if (hold.id === 'pinch') {
      mesh(group, new THREE.CapsuleGeometry(0.24, 1, 8, 24), mat, 0, 0, 0.3);
      mesh(group, new THREE.BoxGeometry(0.3, 1, 0.2), mat, 0, 0, 0.1);
    } else {
      const [r, tube, z] = RINGS[hold.id];
      mesh(group, new THREE.TorusGeometry(r, tube, 24, 48), mat, 0, 0, z);
      mesh(group, new THREE.CircleGeometry(r - tube + 0.05, 32), SOLE, 0, 0, 0.02);
    }
    return group;
  }

  // ── 마네킹 손: 손바닥·손가락을 하나의 이어진 피부로 만들고 뼈(Bone)로 굽힌다 ──
  const smin = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - (h * h * k) / 4;
  };
  // 양 끝 굵기가 다른 캡슐까지의 거리
  function capsule(x, y, z, { a, b, ra, rb }) {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz)));
    return Math.hypot(x - a[0] - t * bx, y - a[1] - t * by, z - a[2] - t * bz) - (ra + (rb - ra) * t);
  }

  // 거리 함수의 표면을 삼각형으로 (surface nets)
  function mesher(sdf, min, max, step) {
    const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / step) + 1);
    const at = (x, y, z) => x + n[0] * (y + n[1] * z);
    const field = new Float32Array(n[0] * n[1] * n[2]);
    for (let z = 0; z < n[2]; z += 1) for (let y = 0; y < n[1]; y += 1) for (let x = 0; x < n[0]; x += 1) {
      field[at(x, y, z)] = sdf(min[0] + x * step, min[1] + y * step, min[2] + z * step);
    }
    const cell = new Int32Array(field.length).fill(-1);
    const positions = [];
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]);
    const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let z = 0; z < n[2] - 1; z += 1) for (let y = 0; y < n[1] - 1; y += 1) for (let x = 0; x < n[0] - 1; x += 1) {
      const v = corners.map(([i, j, k]) => field[at(x + i, y + j, z + k)]);
      const sum = [0, 0, 0];
      let count = 0;
      for (const [a, b] of edges) {
        if ((v[a] < 0) === (v[b] < 0)) continue;
        const t = v[a] / (v[a] - v[b]);
        for (let d = 0; d < 3; d += 1) sum[d] += corners[a][d] + t * (corners[b][d] - corners[a][d]);
        count += 1;
      }
      if (!count) continue;
      cell[at(x, y, z)] = positions.length / 3;
      positions.push(...[x, y, z].map((p, d) => min[d] + (p + sum[d] / count) * step));
    }
    const index = [];
    const stride = [1, n[0], n[0] * n[1]];
    for (let z = 1; z < n[2] - 1; z += 1) for (let y = 1; y < n[1] - 1; y += 1) for (let x = 1; x < n[0] - 1; x += 1) {
      const p = at(x, y, z);
      for (let d = 0; d < 3; d += 1) {
        if ((field[p] < 0) === (field[p + stride[d]] < 0)) continue;
        const u = stride[(d + 1) % 3];
        const v = stride[(d + 2) % 3];
        const [a, b, c, e] = [cell[p], cell[p - u], cell[p - u - v], cell[p - v]];
        if (field[p] < 0) index.push(a, b, c, a, c, e);
        else index.push(a, c, b, a, e, c);
      }
    }
    return { positions, index };
  }

  const skinCache = new Map();
  // 편 손 모양의 피부 + 정점마다 어느 뼈를 따라갈지
  function skinGeometry(key, prims, chainOf) {
    if (skinCache.has(key)) return skinCache.get(key);
    const palm = prims.filter((p) => p.bone === 0);
    const chains = [...new Set(chainOf.slice(1))].map((id) => prims.filter((p) => p.bone && chainOf[p.bone] === id));
    const sdf = (x, y, z) => {
      let body = Infinity;
      for (const p of palm) body = smin(body, capsule(x, y, z, p), 0.09);
      let best = body;
      // 손가락은 손바닥과만 부드럽게 잇는다 (손가락끼리 들러붙지 않게)
      chains.forEach((chain, i) => {
        let d = Infinity;
        for (const p of chain) d = smin(d, capsule(x, y, z, p), 0.03);
        best = Math.min(best, smin(body, d, i === chains.length - 1 ? 0.12 : 0.06));
      });
      return best;
    };
    const min = [0, 1, 2].map((i) => Math.min(...prims.map((p) => Math.min(p.a[i] - p.ra, p.b[i] - p.rb))) - 0.05);
    const max = [0, 1, 2].map((i) => Math.max(...prims.map((p) => Math.max(p.a[i] + p.ra, p.b[i] + p.rb))) + 0.05);
    const { positions, index } = mesher(sdf, min, max, 0.022);

    const normals = [], colors = [], skinIndex = [], skinWeight = [];
    const skin = new THREE.Color(0xdca882);
    const pink = new THREE.Color(0xc4776a);
    const color = new THREE.Color();
    const creases = prims.filter((p) => p.bone).map((p) => p.a);
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = positions.slice(i, i + 3);
      const e = 0.006;
      const normal = vec([sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)]).normalize();
      normals.push(normal.x, normal.y, normal.z);
      // 관절 주변은 살짝 붉게
      const flush = Math.max(...creases.map((c) => Math.exp(-((Math.hypot(x - c[0], y - c[1], z - c[2]) / 0.1) ** 2))));
      color.copy(skin).lerp(pink, flush * 0.45);
      colors.push(color.r, color.g, color.b);

      const dist = chainOf.map(() => Infinity);
      for (const p of prims) dist[p.bone] = Math.min(dist[p.bone], capsule(x, y, z, p));
      const nearest = (from) => dist.reduce((best, d, b) => (b >= from && d < dist[best] ? b : best), from);
      const primary = nearest(0);
      const chain = chainOf[primary || nearest(1)];
      const lowest = dist[primary];
      const weights = dist
        .map((d, bone) => [bone, bone === 0 || chainOf[bone] === chain ? Math.exp(-(d - lowest) / 0.03) : 0])
        .sort((a, b) => b[1] - a[1]).slice(0, 4);
      const total = weights.reduce((sum, [, w]) => sum + w, 0);
      weights.forEach(([bone, w]) => { skinIndex.push(bone); skinWeight.push(w / total); });
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(index);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
    skinCache.set(key, geometry);
    return geometry;
  }

  // 손등이 보이는 오른손. +y가 손가락 방향, -z가 손바닥 쪽
  function makeHand(id, grip, withArm) {
    const hand = new THREE.Group();
    const root = new THREE.Bone();
    hand.add(root);
    const bones = [root];
    const chainOf = [0]; // 뼈 번호 → 손가락 번호 (0은 손바닥)
    const prims = [];
    const solid = (a, b, ra, rb, bone = 0) => prims.push({ a, b, ra, rb, bone });

    solid([-0.08, -0.02, 0], [-0.08, 0.2, -0.01], 0.15, 0.15);
    solid([0.09, -0.02, 0], [0.09, 0.2, -0.01], 0.14, 0.14);
    for (const [x, y, , r] of FINGERS) solid([x * 0.45, 0.08, 0], [x, y - 0.02, 0], 0.12, r * 1.05); // 손등뼈
    solid([-0.13, 0.1, -0.07], [-0.27, 0.34, -0.07], 0.15, 0.09); // 엄지 두덩
    solid([0.17, 0.08, -0.05], [0.25, 0.46, -0.03], 0.11, 0.08); // 새끼 두덩
    if (withArm) {
      const out = vec(grip.arm).normalize().applyQuaternion(
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...grip.rot)).invert());
      solid([0, 0.02, 0], out.multiplyScalar(1.2).toArray(), 0.165, 0.25);
    }

    // 마디가 부모-자식으로 이어진 뼈 사슬
    function chain(base, dir, lengths, r, number) {
      let parent = root;
      let at = vec(base);
      const along = vec(dir).normalize();
      const joints = lengths.map((length, i) => {
        const joint = new THREE.Bone();
        if (i) joint.position.y = lengths[i - 1];
        else {
          joint.position.copy(at);
          joint.quaternion.setFromUnitVectors(Y, along);
        }
        parent.add(joint);
        parent = joint;
        const end = at.clone().addScaledVector(along, length);
        const ra = r * (1 - i * 0.14);
        const rb = r * (1 - (i + 1) * 0.11);
        solid(at.toArray(), end.toArray(), ra, rb, bones.length);
        bones.push(joint);
        chainOf.push(number);
        at = end;
        return joint;
      });
      return { joints, lengths, r: r * 0.85, angles: lengths.map(() => 0) };
    }

    const fingers = FINGERS.map(([x, y, lengths, r, open], i) => ({
      ...chain([x, y, 0], [-Math.sin(open), Math.cos(open), 0], lengths, r, i + 1),
      open,
      closed: FINGERS[i][5],
    }));
    const thumb = chain(THUMB.base, THUMB.dir, THUMB.lengths, THUMB.r, 5);

    const skin = new THREE.SkinnedMesh(
      skinGeometry(`${id}:${withArm}`, prims, chainOf),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
    skin.frustumCulled = false;
    hand.add(skin);
    hand.updateMatrixWorld(true);
    skin.bind(new THREE.Skeleton(bones));

    hand.position.set(...grip.pos);
    hand.rotation.set(...grip.rot);
    return { group: hand, fingers, thumb };
  }

  // amount: 0 = 편 손, 1 = 다 굽힌 손
  function bend(finger, amount = 1) {
    finger.joints.forEach((joint, i) => {
      joint.rotation.set(-finger.angles[i] * amount, 0, i ? 0 : finger.open + (finger.closed - finger.open) * amount);
    });
  }

  // 목표 각도까지 조금씩 굽히다가, 홀드에 닿은 마디의 위쪽은 멈춘다
  function curl(hand, grip, sdf) {
    const point = new THREE.Vector3();
    hand.fingers.forEach((finger, index) => {
      const goal = grip.curl[index];
      if (grip.free?.includes(index)) {
        finger.angles = goal;
        bend(finger);
        return;
      }
      let frozen = 0;
      for (let step = 1; step <= 40 && frozen < finger.joints.length; step += 1) {
        finger.angles = finger.angles.map((a, i) => (i < frozen ? a : (goal[i] * step) / 40));
        bend(finger);
        hand.group.updateMatrixWorld(true);
        for (let k = finger.joints.length - 1; k >= frozen; k -= 1) {
          const touches = [0.35, 0.7, 1].some((t) =>
            sdf(finger.joints[k].localToWorld(point.set(0, finger.lengths[k] * t, 0))) < finger.r * 0.8);
          if (touches) { frozen = k + 1; break; }
        }
      }
    });
  }

  // 엄지는 끝이 닿을 점을 정해 두 마디를 맞춘다. 반환값: amount(0~1)로 굽히는 함수
  function placeThumb(hand, grip) {
    const [first, second] = hand.thumb.joints;
    const [l1, l2] = THUMB.lengths;
    const rest = [first.quaternion.clone(), second.quaternion.clone()];
    const turn = (joint, from, to) => {
      const world = joint.getWorldQuaternion(new THREE.Quaternion());
      const next = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize()).multiply(world);
      joint.quaternion.copy(joint.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(next));
      hand.group.updateMatrixWorld(true);
    };
    hand.group.updateMatrixWorld(true);
    const base = first.getWorldPosition(new THREE.Vector3());
    const target = vec(grip.thumb);
    if (base.distanceTo(target) > l1 + l2) target.sub(base).setLength(l1 + l2 - 0.001).add(base);
    const knuckle = elbowAt(base, target, l1, l2, [-0.7, -0.2, 0.7]);
    turn(first, second.getWorldPosition(new THREE.Vector3()).sub(base), knuckle.clone().sub(base));
    const bent = second.getWorldPosition(new THREE.Vector3());
    turn(second, second.localToWorld(new THREE.Vector3(0, l2, 0)).sub(bent), target.clone().sub(bent));
    const posed = [first.quaternion.clone(), second.quaternion.clone()];
    return (amount) => [first, second].forEach((joint, i) => joint.quaternion.copy(rest[i]).slerp(posed[i], amount));
  }

  // 원점이 발끝, +z가 뒤꿈치인 암벽화
  function makeFoot() {
    const foot = new THREE.Group();
    foot.add(extrude([[0.02, 0.05], [0.2, 0.04], [0.92, 0.06], [1, 0.2], [0.93, 0.38], [0.66, 0.42], [0.48, 0.28], [0.18, 0.21], [0.04, 0.13]], 0.3, SHOE));
    foot.add(extrude([[0, 0.02], [0.3, 0], [0.96, 0.03], [0.98, 0.09], [0.02, 0.08]], 0.32, SOLE));
    const leg = new THREE.Group();
    foot.add(leg);
    ball(leg, 0.15, JOINT, 0, 0.42, 0.78);
    bone(leg, 0.14, 0.22, SKIN)(vec([0, 0.42, 0.78]), vec([0, 1.6, 1.15]));
    return { group: foot, leg };
  }

  // 발바닥이 처음 닿는 위치를 찾는다
  function land(foot, step, sdf) {
    const position = vec(step.from);
    const dir = vec(step.dir);
    const soles = [];
    for (const x of [-0.13, 0, 0.13]) for (const z of [0.02, 0.18, 0.36, 0.55]) soles.push([x, 0, z]);
    foot.group.rotation.x = step.tilt;
    for (let i = 0; i < 250; i += 1) {
      foot.group.position.copy(position);
      foot.group.updateMatrixWorld(true);
      if (soles.some((s) => sdf(foot.group.localToWorld(vec(s))) < 0.015)) break;
      position.addScaledVector(dir, 0.015);
    }
    return position;
  }

  // 홀드 + 손(또는 발) 한 벌. place(p)로 0(떨어짐) → 1(잡음)
  function gripRig(hold, withArm = true) {
    const grip = GRIPS[hold.id];
    const sdf = (p) => Math.min(SDF[hold.id](p), p.z);
    const group = new THREE.Group();
    group.add(makeHold(hold));
    const hand = makeHand(hold.id, grip, withArm);
    curl(hand, grip, sdf);
    const thumb = placeThumb(hand, grip);
    group.add(hand.group);
    const target = vec(grip.pos);
    const from = target.clone().add(vec([0, -0.3, 0.8]));
    return {
      group, hand,
      place(p) {
        hand.group.position.lerpVectors(from, target, ease(p * 1.7));
        const amount = ease((p - 0.35) / 0.65);
        hand.fingers.forEach((finger, i) => bend(finger, grip.free?.includes(i) ? Math.max(amount, 0.4) : amount));
        thumb(amount);
      },
    };
  }
  function stepRig(hold) {
    const step = STEPS[hold.id];
    const group = new THREE.Group();
    group.add(makeHold(hold));
    const foot = makeFoot();
    const target = land(foot, step, (p) => Math.min(SDF[hold.id](p), p.z));
    const from = target.clone().add(vec([0, 0.45, 0.7]));
    group.add(foot.group);
    return { group, foot, place(p) { foot.group.position.lerpVectors(from, target, ease(p)); } };
  }

  function wallPanel(scene, width, height, y) {
    mesh(scene, new THREE.BoxGeometry(width, height, 0.3), WALL, 0, y, -0.18);
  }

  // 3차원 2관절 역운동학: 팔꿈치·무릎은 pole 쪽으로 굽는다
  function elbowAt(root, target, l1, l2, pole) {
    const dir = target.clone().sub(root);
    const d = Math.min(dir.length(), l1 + l2 - 0.001);
    dir.normalize();
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const out = vec(pole).addScaledVector(dir, -vec(pole).dot(dir)).normalize();
    return root.clone().addScaledVector(dir, a).addScaledVector(out, Math.sqrt(Math.max(0, l1 * l1 - a * a)));
  }

  function buildBody(scene, hold) {
    const SCALE = 0.42;
    wallPanel(scene, 5, 6, -0.4);
    const sides = [-1, 1].map((side) => {
      const hand = gripRig(hold, false);
      hand.place(1);
      hand.group.scale.set(side * SCALE, SCALE, SCALE); // 왼손은 좌우 반전
      hand.group.position.set(side * 0.62, 1.55, 0);
      const foot = stepRig(hold);
      foot.place(1);
      foot.foot.leg.visible = false;
      foot.group.scale.setScalar(SCALE);
      foot.group.position.set(side * 0.68, -2.25, 0);
      scene.add(hand.group, foot.group);
      scene.updateMatrixWorld(true);
      return {
        side,
        wrist: hand.hand.group.getWorldPosition(new THREE.Vector3()),
        ankle: foot.foot.group.localToWorld(vec([0, 0.42, 0.78])),
        upper: bone(scene, 0.12, 0.09, SKIN), fore: bone(scene, 0.095, 0.075, SKIN),
        thigh: bone(scene, 0.17, 0.12, PANTS), shin: bone(scene, 0.12, 0.085, PANTS),
        elbow: ball(scene, 0.09, SKIN), knee: ball(scene, 0.12, PANTS),
        shoulder: ball(scene, 0.14, SHIRT), hip: ball(scene, 0.17, PANTS),
      };
    });
    const torso = bone(scene, 0.21, 0.34, SHIRT);
    const neck = bone(scene, 0.08, 0.08, SKIN);
    const head = ball(scene, 0.26, SKIN);
    const belt = mesh(scene, new THREE.TorusGeometry(0.225, 0.028, 10, 32), BELT);
    belt.rotation.x = Math.PI / 2;
    // 초크통은 오른쪽 허리에 (벽을 보고 있으므로 화면에서도 오른쪽)
    const chalkBag = new THREE.Group();
    mesh(chalkBag, new THREE.CylinderGeometry(0.13, 0.1, 0.26, 20), SHOE);
    mesh(chalkBag, new THREE.CylinderGeometry(0.11, 0.11, 0.02, 20), CHALK, 0, 0.135, 0);
    mesh(chalkBag, new THREE.TorusGeometry(0.13, 0.022, 8, 24), BELT, 0, 0.13, 0).rotation.x = Math.PI / 2;
    chalkBag.scale.setScalar(1.3);
    scene.add(chalkBag);

    return (time) => {
      const hips = vec([Math.sin(time * 0.8) * 0.16, -1.02 + Math.cos(time * 1.6) * 0.05, 0.66]);
      const chest = hips.clone().add(vec([-hips.x * 0.4, 1.12, -0.06]));
      torso(hips, chest);
      const top = chest.clone().add(vec([0, 0.42, -0.03]));
      neck(chest, top);
      head.position.copy(top);
      belt.position.copy(hips).add(vec([0, 0.08, 0]));
      chalkBag.position.copy(hips).add(vec([0.4, -0.1, 0.16]));
      chalkBag.rotation.z = 0.15;
      for (const s of sides) {
        const shoulder = chest.clone().add(vec([s.side * 0.34, -0.04, 0]));
        const elbow = elbowAt(shoulder, s.wrist, 0.66, 0.64, [s.side, -0.5, 0.5]);
        s.upper(shoulder, elbow);
        s.fore(elbow, s.wrist);
        const hip = hips.clone().add(vec([s.side * 0.17, 0, 0]));
        const knee = elbowAt(hip, s.ankle, 0.8, 0.76, [s.side, 0.15, 0.55]);
        s.thigh(hip, knee);
        s.shin(knee, s.ankle);
        s.shoulder.position.copy(shoulder);
        s.elbow.position.copy(elbow);
        s.hip.position.copy(hip);
        s.knee.position.copy(knee);
      }
    };
  }

  // ── 화면 ──
  const stage = el('div', { class: 'viewer-canvas' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.append(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.style.touchAction = 'pan-y'; // 모바일에서 세로 스크롤은 유지

  const caption = el('div', { class: 'viewer-caption', 'aria-live': 'polite' });
  const toggleGroup = (label, items, onPick) => {
    const buttons = items.map(([value, text]) => el('button', {
      type: 'button', 'aria-pressed': 'false', onclick: () => onPick(value),
    }, text));
    const group = el('div', { class: 'seg', role: 'group', 'aria-label': label }, buttons);
    return [group, (value) => buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i][0] === value)))];
  };
  let holdIndex = 0;
  let mode = 'hand';
  let view = 'front';
  const [modeBar, markMode] = toggleGroup('보기 방식', MODES, (v) => { mode = v; show(); });
  const [viewBar, markView] = toggleGroup('보는 방향', [['front', '뒤에서'], ['side', '옆에서']], (v) => { view = v; aim(); });
  const picker = holds.map((hold, i) => {
    const button = el('button', { type: 'button', class: 'blob', 'aria-pressed': 'false', onclick: () => { holdIndex = i; show(); } }, hold.name);
    button.style.setProperty('--blob', hold.color);
    if (hold.color.toUpperCase() === '#8338EC') button.style.setProperty('--ink', '#fff'); // 보라 위의 검은 글씨는 대비가 낮다
    return button;
  });
  viewer.replaceChildren(
    el('div', { class: 'blob-row', role: 'group', 'aria-label': '홀드 선택' }, picker),
    el('div', { class: 'viewer-stage' }, stage, modeBar, viewBar, caption));

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minDistance = 2;
  controls.maxDistance = 16;
  controls.minAzimuthAngle = -1.55;
  controls.maxAzimuthAngle = 1.55;

  // 방식과 방향별 카메라 [위치, 바라보는 점]
  const CAMERAS = {
    hand: { front: [[1.7, 0.9, 4.3], [0, -0.1, 0.35]], side: [[4.4, 0.5, 1.0], [0, -0.1, 0.45]] },
    foot: { front: [[2.8, 1.4, 3.9], [0, 0.35, 0.4]], side: [[4.8, 0.7, 0.9], [0, 0.35, 0.55]] },
    body: { front: [[2.2, 0.3, 8.2], [0, -0.35, 0.3]], side: [[7.8, 0, 2.2], [0, -0.35, 0.3]] },
  };
  function aim() {
    markView(view);
    const [position, target] = CAMERAS[mode][view];
    controls.target.set(...target);
    // 좁은 화면에서는 조금 더 멀리서
    const far = Math.max(1, 1.15 / camera.aspect);
    camera.position.set(...position).sub(controls.target).multiplyScalar(far).add(controls.target);
    controls.update();
  }

  let scene;
  let animate;
  let startedAt = performance.now();

  function show() {
    const hold = holds[holdIndex];
    scene?.traverse((o) => o.geometry?.dispose());
    scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2e36, 1.7));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(3, 4, 5);
    scene.add(sun);

    if (mode === 'body') {
      animate = buildBody(scene, hold);
    } else {
      const rig = mode === 'hand' ? gripRig(hold) : stepRig(hold);
      wallPanel(scene, 4.4, 4.4, 0);
      scene.add(rig.group);
      // 1.5초 동안 다가가 잡고, 잠깐 유지한 뒤 반복
      animate = (time) => rig.place(reducedMotion ? 1 : Math.min(1, (time % 4.5) / 1.5));
    }
    startedAt = performance.now();
    animate(reducedMotion ? 2 : 0);
    markMode(mode);
    picker.forEach((b, i) => b.setAttribute('aria-pressed', String(i === holdIndex)));
    const [, label, key] = MODES.find(([value]) => value === mode);
    caption.replaceChildren(
      el('h3', {}, hold.name, ' ', stars(hold.difficulty, 5)),
      el('p', {}, hold[key]),
      ...(hold.warning ? [warningBox(hold)] : []));
    renderer.domElement.setAttribute('aria-label', `3D ${label}: ${hold.name}. ${hold[key]}`);
    aim();
  }

  function render(now) {
    animate(reducedMotion ? 2 : (now - startedAt) / 1000);
    controls.update();
    renderer.render(scene, camera);
  }

  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return; // 다른 탭에 가려진 상태
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    aim();
  }).observe(stage);
  new IntersectionObserver(([entry]) => {
    renderer.setAnimationLoop(entry.isIntersecting ? render : null);
  }).observe(stage);
  show();
}

load(viewer, async () => {
  const holds = await api('/content/holds');
  try {
    await start(holds);
  } catch (err) {
    console.warn('3D 뷰어를 쓸 수 없어 목록으로 보여줘요.', err);
    showFallback(holds);
  }
});
