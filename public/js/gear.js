const STORE = 'first-hold-checklist';

// 장비 그림 (고정 SVG)
const ART = {
  shoes: '<path d="M10 58 Q12 40 34 38 L50 22 Q62 16 66 30 L70 48 Q92 52 90 62 Q88 70 70 68 L18 68 Q10 68 10 58Z" fill="#FF5A1F"/><path d="M12 68 H88" stroke="#121417" stroke-width="6"/><path d="M40 38 L52 48 M46 31 L60 42" stroke="#121417" stroke-width="4"/>',
  chalk: '<rect x="22" y="44" width="56" height="30" rx="8" fill="#F5F7FA"/><circle cx="34" cy="30" r="9" fill="#F5F7FA"/><circle cx="55" cy="22" r="6" fill="#F5F7FA"/><circle cx="70" cy="34" r="4" fill="#F5F7FA"/>',
  'chalk-bag': '<path d="M24 32 H76 L70 78 Q50 90 30 78Z" fill="#8338EC"/><ellipse cx="50" cy="32" rx="26" ry="9" fill="#F5F7FA"/><path d="M26 28 Q50 -4 74 28" fill="none" stroke="#9AA3AE" stroke-width="5"/>',
  clothes: '<path d="M34 16 L14 30 L24 46 L32 40 V80 H68 V40 L76 46 L86 30 L66 16 Q50 32 34 16Z" fill="#3A86FF"/>',
  brush: '<rect x="44" y="34" width="12" height="54" rx="6" fill="#FFBE0B"/><rect x="28" y="24" width="44" height="14" rx="5" fill="#FFBE0B"/><path d="M32 24 V8 M41 24 V8 M50 24 V8 M59 24 V8 M68 24 V8" stroke="#F5F7FA" stroke-width="5" stroke-linecap="round"/>',
  nails: '<path d="M18 30 Q50 40 76 62 L68 72 Q44 50 14 44Z" fill="#2EC4B6"/><path d="M18 70 Q50 60 76 38 L68 28 Q44 50 14 56Z" fill="#2EC4B6"/><circle cx="66" cy="50" r="7" fill="#121417" stroke="#F5F7FA" stroke-width="3"/>',
};
const BAG = `<svg viewBox="0 0 200 220" aria-hidden="true">
  <defs><clipPath id="bag-shape"><path d="M34 74 Q100 46 166 74 L178 196 Q100 224 22 196Z"/></clipPath></defs>
  <path d="M62 66 Q62 14 100 14 T138 66" fill="none" stroke="#9AA3AE" stroke-width="12" stroke-linecap="round"/>
  <g clip-path="url(#bag-shape)"><rect width="200" height="220" fill="#2A2F37"/><rect id="bag-fill" y="220" width="200" height="180" fill="#C6FF00"/></g>
  <path d="M34 74 Q100 46 166 74 L178 196 Q100 224 22 196Z" fill="none" stroke="#F5F7FA" stroke-width="5"/>
</svg>`;

// 사생활 보호 모드 등에서 localStorage가 막혀도 페이지는 동작해야 한다
function readChecked() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}
function saveChecked(set) {
  try { localStorage.setItem(STORE, JSON.stringify([...set])); } catch { /* 저장 없이 사용 */ }
}

load($('#gear'), async (box) => {
  const gear = await api('/content/gear');
  const checked = readChecked();
  let selected = gear[0];
  $('#bag-art').innerHTML = BAG;

  const buttons = gear.map((item) => {
    const icon = el('span', { class: 'gear-icon', 'aria-hidden': 'true' });
    icon.innerHTML = `<svg viewBox="0 0 100 100">${ART[item.id] ?? ''}</svg>`;
    return el('button', { type: 'button', class: 'gear-item', onclick: () => toggle(item) }, icon, el('span', {}, item.name));
  });

  // 누르면 담고, 다시 누르면 뺀다. 설명은 말풍선에 하나만 보여준다
  function toggle(item) {
    selected = item;
    checked[checked.has(item.id) ? 'delete' : 'add'](item.id);
    saveChecked(checked);
    update();
  }

  function update() {
    const done = gear.filter((item) => checked.has(item.id)).length;
    gear.forEach((item, i) => buttons[i].setAttribute('aria-pressed', String(checked.has(item.id))));
    $('#progress').max = gear.length;
    $('#progress').value = done;
    $('#progress-text').textContent = done === gear.length ? '준비 끝! 다녀오세요' : `${done} / ${gear.length} 담음`;
    $('#bag-fill').setAttribute('y', 220 - (done / gear.length) * 170);
    $('#gear-info').replaceChildren(
      el('h3', {}, selected.name),
      el('span', { class: selected.required ? 'badge badge-accent' : 'badge' }, selected.required ? '필수' : '선택'),
      selected.rentable && el('span', { class: 'badge badge-primary' }, '대여 가능'),
      el('p', {}, selected.tip));
  }

  box.replaceChildren(...buttons);
  update();
});
