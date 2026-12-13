const showTip = () => load($('#tip'), async (box) => {
  const { tip } = await api('/tips/random');
  box.replaceChildren(el('p', { class: 'tip' }, tip));
});
$('#tip-refresh').addEventListener('click', showTip);
showTip();

function countUp(node, target) {
  if (reducedMotion) { node.textContent = target; return; }
  const start = performance.now();
  requestAnimationFrame(function tick(now) {
    const p = Math.max(0, Math.min((now - start) / 1200, 1));
    node.textContent = Math.round(target * p);
    if (p < 1) requestAnimationFrame(tick);
  });
}

// 홀드마다 내용 개수를 배지로. 실패해도 링크는 그대로 쓸 수 있다
for (const badge of document.querySelectorAll('[data-count]')) {
  api('/content/' + badge.dataset.count)
    .then((list) => countUp(badge, list.length))
    .catch((err) => console.error(err));
}

load($('#recent'), async (box) => {
  const posts = (await api('/posts')).slice(0, 3);
  if (!posts.length) return box.replaceChildren(el('p', {}, '아직 글이 없어요. 첫 글을 남겨 보세요!'));
  box.replaceChildren(...posts.map((post) => reveal(el('article', { class: 'note' },
    el('span', { class: 'badge' }, post.category),
    el('p', { class: 'post-content' }, post.content),
    el('p', { class: 'dim' }, `${post.nickname} · 좋아요 ${post.likes}`)))));
});
