const form = $('#post-form');
const loginForm = $('#login-form');
const list = $('#posts');
const message = $('#form-message');
const authMessage = $('#auth-message');
let me = null; // 로그인한 사용자. 화면 표시용이며 권한은 서버가 다시 확인한다
let category = '';
let request = 0;

function renderAuth() {
  loginForm.hidden = Boolean(me);
  $('#welcome').hidden = !me;
  $('#welcome-text').textContent = me ? `${me.nickname}님 환영해요` : '';
  $('#writer').hidden = !me;
  $('#login-hint').hidden = Boolean(me);
  authMessage.textContent = '';
}

async function setUser(user) {
  me = user;
  renderAuth();
  await showPosts(); // 삭제 버튼 표시가 사용자에 따라 달라진다
}

function askLogin(text) {
  authMessage.textContent = text;
  loginForm.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' });
  loginForm.elements.username.focus({ preventScroll: true });
}

// 세션이 끝난 경우(401)에는 로그인 화면으로 돌린다
async function handleError(err) {
  if (err.status !== 401) return alert(err.message);
  await setUser(null);
  askLogin(err.message);
}

function postCard(post) {
  const count = el('span', {}, String(post.likes));
  const like = el('button', {
    type: 'button', class: 'like', 'aria-label': '좋아요',
    onclick: async () => {
      if (!me) return askLogin('로그인하면 좋아요를 누를 수 있어요.');
      like.disabled = true;
      try {
        const updated = await api(`/posts/${encodeURIComponent(post.id)}/like`, { method: 'POST' });
        count.textContent = updated.likes;
        markLiked();
      } catch (err) {
        like.disabled = false;
        await handleError(err);
      }
    },
  }, '👍 ', count);
  // 이미 누른 글은 눌린 모양으로 두고 다시 못 누른다
  const markLiked = () => {
    like.disabled = true;
    like.setAttribute('aria-pressed', 'true');
    like.setAttribute('aria-label', '좋아요 누름');
  };
  if (post.liked) markLiked();

  const canDelete = me && (me.role === 'admin' || post.userId === me.id);
  const remove = canDelete && el('button', {
    type: 'button', class: 'like',
    onclick: async () => {
      if (!confirm('이 글을 삭제할까요?')) return;
      try {
        await api(`/posts/${encodeURIComponent(post.id)}`, { method: 'DELETE' });
        await showPosts();
      } catch (err) {
        await handleError(err);
      }
    },
  }, '삭제');

  return el('article', { class: 'note' },
    el('div', { class: 'post-head' },
      el('span', { class: 'badge' }, post.category),
      el('strong', {}, post.nickname),
      post.isAdmin && el('span', { class: 'badge badge-accent' }, '관리자'),
      el('time', { class: 'dim', datetime: post.createdAt }, new Date(post.createdAt).toLocaleDateString('ko-KR'))),
    el('p', { class: 'post-content' }, post.content),
    el('div', { class: 'post-actions' }, like, remove));
}

const showPosts = () => load(list, async () => {
  const current = ++request;
  const posts = await api('/posts' + (category ? `?category=${encodeURIComponent(category)}` : ''));
  if (current !== request) return; // 탭을 빠르게 바꾼 경우 늦게 온 응답은 버린다
  list.replaceChildren(...(posts.length ? posts.map(postCard) : [el('p', {}, '아직 글이 없어요.')]));
});

function selectCategory(value) {
  category = value;
  for (const button of $('#tabs').children) {
    button.setAttribute('aria-pressed', String(button.dataset.category === value));
  }
  return showPosts();
}

$('#tabs').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) selectCategory(button.dataset.category);
});

const sendJson = (path, body) => api(path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = loginForm.querySelector('[type=submit]');
  submit.disabled = true;
  try {
    const { user } = await sendJson('/auth/login', Object.fromEntries(new FormData(loginForm)));
    loginForm.reset();
    await setUser(user);
  } catch (err) {
    authMessage.textContent = err.message;
  }
  submit.disabled = false;
});

$('#logout').addEventListener('click', async () => {
  try {
    await api('/auth/logout', { method: 'POST' });
    message.textContent = '';
    form.reset();
    updateCount();
    await setUser(null);
  } catch (err) {
    authMessage.textContent = err.message;
  }
});

const updateCount = () => { $('#count').textContent = `${form.elements.content.value.length} / 300`; };
form.elements.content.addEventListener('input', updateCount);

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = form.querySelector('[type=submit]');
  submit.disabled = true;
  message.className = '';
  message.textContent = '';
  try {
    await sendJson('/posts', Object.fromEntries(new FormData(form)));
    form.elements.content.value = '';
    updateCount();
    message.className = 'good-text';
    message.textContent = '등록했어요!';
    await selectCategory('');
  } catch (err) {
    message.className = 'bad-text';
    message.textContent = err.message;
    if (err.status === 401) await handleError(err);
  }
  submit.disabled = false;
});

api('/auth/me')
  .then(({ user }) => user)
  .catch(() => null)
  .then(setUser);
