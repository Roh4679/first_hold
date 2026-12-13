const express = require('express');
const session = require('express-session');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const makeHash = require('./scripts/make-hash');

const SEED = path.join(__dirname, 'data', 'seed.json');
const DB = process.env.DB_PATH || path.join(__dirname, 'data', 'db.json');
const CONTENT_KEYS = ['types', 'grades', 'terms', 'gear', 'basics', 'techniqueCategories', 'techniques', 'holds', 'etiquette', 'quiz'];
const CATEGORIES = ['질문', '팁', '후기'];

// db.json이 없으면 seed.json을 복사한다 (배포 직후에도 기본 데이터와 계정이 있도록)
function ensureDb() {
  if (!fs.existsSync(DB)) fs.copyFileSync(SEED, DB);
}

// ponytail: 요청마다 파일 전체를 동기로 읽고 쓴다. 게시글이 수천 개를 넘으면 DB로 교체
function readDb() {
  ensureDb();
  const data = JSON.parse(fs.readFileSync(DB, 'utf8'));
  // 계정 기능 전에 만들어진 db.json은 글은 그대로 두고 계정만 채운다
  if (!data.users) data.users = JSON.parse(fs.readFileSync(SEED, 'utf8')).users;
  return data;
}

// 임시 파일에 쓴 뒤 바꿔치기: 쓰는 도중 종료돼도 db.json이 깨지지 않는다
function writeDb(data) {
  fs.writeFileSync(DB + '.tmp', JSON.stringify(data, null, 2));
  fs.renameSync(DB + '.tmp', DB);
}

const fail = (res, status, message) => res.status(status).json({ error: message });

// 응답에는 이 필드만 내보낸다 (salt, passwordHash는 절대 포함하지 않는다)
const publicUser = ({ id, username, role, nickname }) => ({ id, username, role, nickname });
// 누가 눌렀는지(likedBy)는 내보내지 않고, 보는 사람이 눌렀는지(liked)만 알려준다
const publicPost = ({ likedBy = [], ...post }, users, viewerId) => ({
  ...post,
  isAdmin: users.some((u) => u.id === post.userId && u.role === 'admin'),
  liked: likedBy.includes(viewerId),
});

const app = express();
app.set('trust proxy', 1); // Render 같은 프록시 뒤에서 HTTPS 여부를 알 수 있게
app.use(express.json({ limit: '10kb' }));
// ponytail: 세션을 메모리에 둔다. 서버가 재시작되면 로그아웃된다. 서버를 늘리면 저장소를 붙인다
app.use(session({
  secret: process.env.SESSION_SECRET || 'first-hold-dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: 'auto', maxAge: 1000 * 60 * 60 * 24 },
}));
app.use(express.static(path.join(__dirname, 'public')));

const currentUser = (req) => readDb().users.find((u) => u.id === req.session.userId);

// 로그인 안 했으면 401. 통과하면 req.user를 쓸 수 있다
function requireLogin(req, res, next) {
  req.user = currentUser(req);
  if (!req.user) return fail(res, 401, '로그인이 필요해요.');
  next();
}

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.get('/api/content/:key', (req, res) => {
  const { key } = req.params;
  if (!CONTENT_KEYS.includes(key)) return fail(res, 404, '없는 컨텐츠예요.');
  res.json(readDb()[key]);
});

app.get('/api/techniques/:id', (req, res) => {
  const item = readDb().techniques.find((t) => t.id === req.params.id);
  if (!item) return fail(res, 404, '없는 기술이에요.');
  res.json(item);
});

app.get('/api/tips/random', (req, res) => {
  const { tips } = readDb();
  res.json({ tip: tips[Math.floor(Math.random() * tips.length)] });
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password || password.length > 100) {
    return fail(res, 400, '아이디와 비밀번호를 입력해 주세요.');
  }
  const user = readDb().users.find((u) => u.username === username);
  // 없는 아이디여도 해시를 계산해 응답 시간으로 아이디를 알아낼 수 없게 한다
  const { passwordHash } = await makeHash(password, user ? user.salt : 'no-user');
  if (!user || !crypto.timingSafeEqual(Buffer.from(passwordHash, 'hex'), Buffer.from(user.passwordHash, 'hex'))) {
    return fail(res, 401, '아이디나 비밀번호가 맞지 않아요.');
  }
  // 로그인할 때 세션 ID를 새로 발급한다 (세션 고정 공격 방지)
  req.session.regenerate((err) => {
    if (err) return fail(res, 500, '서버에서 문제가 생겼어요.');
    req.session.userId = user.id;
    res.json({ user: publicUser(user) });
  });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) return fail(res, 500, '서버에서 문제가 생겼어요.');
    res.clearCookie('connect.sid').json({ ok: true });
  });
});

app.get('/api/auth/me', (req, res) => {
  const user = currentUser(req);
  res.json({ user: user ? publicUser(user) : null });
});

app.get('/api/posts', (req, res) => {
  const { category } = req.query;
  if (category !== undefined && !CATEGORIES.includes(category)) {
    return fail(res, 400, '카테고리는 질문, 팁, 후기 중 하나예요.');
  }
  const { posts, users } = readDb();
  res.json(posts
    .filter((p) => !category || p.category === category)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => publicPost(p, users, req.session.userId)));
});

app.post('/api/posts', requireLogin, (req, res) => {
  const body = req.body || {};
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const { category } = body;

  if (!CATEGORIES.includes(category)) return fail(res, 400, '카테고리는 질문, 팁, 후기 중 하나예요.');
  if (content.length < 5 || content.length > 300) return fail(res, 400, '내용은 5~300자로 써 주세요.');

  // 작성자는 요청 본문이 아니라 로그인 정보에서 가져온다. 원문 저장, 프론트는 textContent로만 출력
  const post = {
    id: crypto.randomUUID(), userId: req.user.id, nickname: req.user.nickname,
    category, content, likes: 0, createdAt: new Date().toISOString(),
  };
  const db = readDb();
  db.posts.push(post);
  writeDb(db);
  res.status(201).json(publicPost(post, db.users, req.user.id));
});

app.post('/api/posts/:id/like', requireLogin, (req, res) => {
  const db = readDb();
  const post = db.posts.find((p) => p.id === req.params.id);
  if (!post) return fail(res, 404, '없는 글이에요.');
  // 한 사람당 한 번만. 이미 눌렀으면 숫자를 그대로 돌려준다
  post.likedBy ??= [];
  if (!post.likedBy.includes(req.user.id)) {
    post.likedBy.push(req.user.id);
    post.likes += 1;
    writeDb(db);
  }
  res.json(publicPost(post, db.users, req.user.id));
});

app.delete('/api/posts/:id', requireLogin, (req, res) => {
  const db = readDb();
  const post = db.posts.find((p) => p.id === req.params.id);
  if (!post) return fail(res, 404, '없는 글이에요.');
  if (req.user.role !== 'admin' && post.userId !== req.user.id) return fail(res, 403, '내가 쓴 글만 지울 수 있어요.');
  db.posts = db.posts.filter((p) => p !== post);
  writeDb(db);
  res.json({ ok: true });
});

app.use('/api', (req, res) => fail(res, 404, '없는 주소예요.'));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return fail(res, 400, '요청 형식(JSON)이 잘못됐어요.');
  if (err.type === 'entity.too.large') return fail(res, 413, '요청이 너무 커요.');
  console.error(err);
  fail(res, 500, '서버에서 문제가 생겼어요.');
});

ensureDb();

if (require.main === module) {
  const port = process.env.PORT || 3000;
  // Express 5는 포트 사용 중 같은 오류를 콜백으로 넘긴다. 던지지 않으면 성공처럼 보이고 조용히 끝난다
  app.listen(port, (err) => {
    if (err) throw err;
    console.log(`첫 홀드 서버 실행: http://localhost:${port}`);
  });
}

module.exports = app;
