// [변경: 2026-12-04 17:13, 김병현 수정] 자기소개 목록·검색·작성·삭제 화면 동작 최초 작성
// [변경: 2026-12-04 17:40, 김병현 수정] 닉네임별 동물 아바타(avatar.js), MBTI·애인 태그, 전체 인원 표시 추가
'use strict';

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

/** 카드에 보여 줄 항목(작성 포맷 순서. MBTI·애인 유무는 닉네임 옆 태그로) */
const FIELDS = [
  ['💼 하고있는일', 'job'],
  ['📍 직장위치', 'workLocation'],
  ['🍻 주량/흡연', 'drinkSmoke'],
  ['💞 이상형', 'idealType'],
  ['🎮 취미', 'hobby'],
  ['😋 좋아하는 음식', 'favoriteFood'],
  ['🙅 싫어하는 음식', 'dislikedFood'],
];

const RELATIONSHIP_LABEL = { 유: '애인 있어요 💑', 무: '애인 없어요 🙋' };

const $ = (selector) => document.querySelector(selector);

const els = {
  listView: $('#list-view'),
  writeView: $('#write-view'),
  total: $('#total'),
  search: $('#search'),
  count: $('#count'),
  list: $('#list'),
  empty: $('#empty'),
  emptyText: $('#empty-text'),
  form: $('#intro-form'),
  formErrors: $('#form-errors'),
  submitBtn: $('#submit-btn'),
  deleteDialog: $('#delete-dialog'),
  deleteForm: $('#delete-form'),
  deleteTarget: $('#delete-target'),
  deletePassword: $('#delete-password'),
  deleteError: $('#delete-error'),
  deleteCancel: $('#delete-cancel'),
  deleteSubmit: $('#delete-submit'),
  toast: $('#toast'),
};

const state = {
  items: [],
  query: '',
  deletingId: null,
  freshId: null,
  loadSeq: 0,
};

const dateFormat = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' });

/* ---------- 공통 ---------- */

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const child of [].concat(children)) {
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

let toastTimer;
function toast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2200);
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, body };
}

/* ---------- 목록 ---------- */

function renderCard(item) {
  const info = el('dl', { className: 'info' });
  for (const [label, key] of FIELDS) {
    info.append(el('dt', {}, label), el('dd', {}, item[key]));
  }
  // 요일 칩은 좁은 화면에서 줄바꿈되지 않도록 표 아래 한 줄로 둔다
  const days = el('div', { className: 'days-row' }, [
    el('span', { className: 'days-label' }, '📅 참석 가능'),
    el(
      'span',
      { className: 'day-chips', ariaLabel: item.availableDays.join('') },
      WEEKDAYS.map((day) => el('span', { className: item.availableDays.includes(day) ? 'on' : '' }, day)),
    ),
  ]);

  const deleteBtn = el('button', { type: 'button', className: 'link-btn' }, '삭제');
  deleteBtn.addEventListener('click', () => openDelete(item));

  const card = el('li', { className: 'card' }, [
    el('div', { className: 'card-head' }, [
      window.Avatar.render(item.nickname),
      el('div', {}, [
        el('h2', {}, item.nickname),
        el('div', { className: 'tags' }, [
          el('span', { className: 'tag mbti' }, item.mbti),
          el('span', { className: 'tag love' }, RELATIONSHIP_LABEL[item.relationship] ?? item.relationship),
        ]),
      ]),
    ]),
    info,
    days,
    el('p', { className: 'message' }, item.message),
    el('div', { className: 'card-foot' }, [el('span', {}, dateFormat.format(new Date(item.createdAt))), deleteBtn]),
  ]);
  if (item.id === state.freshId) card.classList.add('fresh');
  return card;
}

function render() {
  els.list.replaceChildren(...state.items.map(renderCard));
  const n = state.items.length;
  if (!state.query) {
    els.total.hidden = n === 0;
    els.total.textContent = `지금까지 ${n}명이 소개했어요`;
  }
  els.count.textContent = state.query ? `'${state.query}' 찾은 결과 ${n}명` : '';
  els.empty.hidden = n > 0;
  els.emptyText.textContent = state.query
    ? `'${state.query}' 닉네임은 아직 없어요 🥲`
    : '아직 아무도 없어요. 첫 번째로 소개해 주세요!';
}

async function load() {
  // 빠르게 타이핑할 때 늦게 도착한 이전 응답이 최신 결과를 덮지 않게 한다
  const seq = ++state.loadSeq;
  const params = state.query ? `?q=${encodeURIComponent(state.query)}` : '';
  try {
    const { ok, body } = await api(`/api/intros${params}`);
    if (seq !== state.loadSeq) return;
    if (!ok) throw new Error('load failed');
    state.items = body.items;
    render();
  } catch {
    if (seq !== state.loadSeq) return;
    els.count.textContent = '';
    els.list.replaceChildren();
    els.empty.hidden = false;
    els.emptyText.textContent = '목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
}

let searchTimer;
els.search.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = els.search.value.trim();
    load();
  }, 250);
});

/* ---------- 작성 ---------- */

function showErrors(messages) {
  if (!messages.length) {
    els.formErrors.hidden = true;
    return;
  }
  els.formErrors.replaceChildren(el('ul', {}, messages.map((m) => el('li', {}, m))));
  els.formErrors.hidden = false;
  els.formErrors.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

els.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(els.form);
  const payload = Object.fromEntries(data.entries());
  payload.availableDays = data.getAll('availableDays');

  if (payload.availableDays.length === 0) {
    showErrors(['모임참석 가능한 요일을 하나 이상 골라 주세요.']);
    return;
  }

  els.submitBtn.disabled = true;
  els.submitBtn.textContent = '등록 중...';
  try {
    const { ok, body } = await api('/api/intros', { method: 'POST', body: JSON.stringify(payload) });
    if (!ok) {
      showErrors(body?.errors ?? [body?.error ?? '등록하지 못했어요. 잠시 후 다시 시도해 주세요.']);
      return;
    }
    showErrors([]);
    els.form.reset();
    state.freshId = body.item.id;
    state.query = '';
    els.search.value = '';
    location.hash = '';
    toast('🎉 등록 완료! 반가워요');
    await load();
  } catch {
    showErrors(['네트워크 오류로 등록하지 못했어요. 잠시 후 다시 시도해 주세요.']);
  } finally {
    els.submitBtn.disabled = false;
    els.submitBtn.textContent = '🎉 등록하기';
  }
});

/* ---------- 삭제 ---------- */

function openDelete(item) {
  state.deletingId = item.id;
  els.deleteTarget.textContent = item.nickname;
  els.deletePassword.value = '';
  els.deleteError.hidden = true;
  els.deleteDialog.showModal();
  els.deletePassword.focus();
}

els.deleteCancel.addEventListener('click', () => els.deleteDialog.close());

els.deleteForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const id = state.deletingId;
  els.deleteSubmit.disabled = true;
  try {
    const { ok, status, body } = await api(`/api/intros/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ password: els.deletePassword.value }),
    });
    if (!ok && status !== 404) {
      els.deleteError.textContent = body?.error ?? '삭제하지 못했어요.';
      els.deleteError.hidden = false;
      els.deletePassword.select();
      return;
    }
    els.deleteDialog.close();
    toast(status === 404 ? '이미 삭제된 자기소개예요' : '삭제되었어요');
    await load();
  } catch {
    els.deleteError.textContent = '네트워크 오류로 삭제하지 못했어요.';
    els.deleteError.hidden = false;
  } finally {
    els.deleteSubmit.disabled = false;
  }
});

/* ---------- 화면 전환(#write) ---------- */

function route() {
  const writing = location.hash === '#write';
  els.writeView.hidden = !writing;
  els.listView.hidden = writing;
  window.scrollTo(0, 0);
  if (!writing && location.hash === '#') history.replaceState(null, '', location.pathname + location.search);
}

window.addEventListener('hashchange', route);
route();
load();
