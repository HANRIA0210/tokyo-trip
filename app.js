/* 도쿄 여행 2026 — 가족 전용 */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mapUrl = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const KEY_STORE = 'tokyo2026.key';
const ITER = 250000;
let DATA = null;

/* ---------------- 잠금 · 복호화 ---------------- */
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const toB64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));

async function deriveKey(pw, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:ITER, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, true, ['decrypt']);
}
async function loadCipher() {
  const r = await fetch('data.enc', {cache:'no-cache'});
  const raw = b64((await r.text()).trim());
  return {salt: raw.slice(0,16), iv: raw.slice(16,28), ct: raw.slice(28)};
}
async function decryptWith(key, c) {
  const plain = new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:c.iv}, key, c.ct));
  if (plain[0] === 0x1f && plain[1] === 0x8b) {
    const txt = await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    return JSON.parse(txt);
  }
  return JSON.parse(new TextDecoder().decode(plain));
}
async function tryRemembered() {
  const saved = localStorage.getItem(KEY_STORE);
  if (!saved) return false;
  try {
    const c = await loadCipher();
    const key = await crypto.subtle.importKey('raw', b64(saved), {name:'AES-GCM'}, false, ['decrypt']);
    DATA = await decryptWith(key, c);
    return true;
  } catch (e) { localStorage.removeItem(KEY_STORE); return false; }
}
$('#lockForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = e.target.querySelector('button'); const msg = $('#lockMsg');
  btn.disabled = true; msg.textContent = '';
  try {
    const c = await loadCipher();
    const key = await deriveKey($('#pw').value, c.salt);
    DATA = await decryptWith(key, c);
    if ($('#remember').checked) localStorage.setItem(KEY_STORE, toB64(await crypto.subtle.exportKey('raw', key)));
    start();
  } catch (err) {
    msg.textContent = '비밀번호가 맞지 않아요';
    const card = $('.lock-card'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
  } finally { btn.disabled = false; }
});
$('#lockBtn').addEventListener('click', () => {
  if (!confirm('이 폰에 저장된 비밀번호를 지우고 잠글까요?')) return;
  localStorage.removeItem(KEY_STORE); location.reload();
});

/* ---------------- 공통 ---------------- */
const ICON = {
  pin:'<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  arrow:'<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
  chev:'<svg viewBox="0 0 24 24" class="chev"><path d="M6 9l6 6 6-6"/></svg>',
  'plane-in':'<svg viewBox="0 0 24 24"><path d="M3 20h18M4.5 13.5l13.4 3.6a1.6 1.6 0 0 0 .8-3.1L14 12.7 10.3 5 8.5 4.5l1.6 7-4.3-1.2L4.5 8 3 7.6l1.5 5.9z"/></svg>',
  'plane-out':'<svg viewBox="0 0 24 24"><path d="M3 20h18M4 15.5l13.6-3.6a1.6 1.6 0 1 0-.8-3.1l-4.6 1.2L6.6 4.6l-1.8.5 3.3 6.4-4.3 1.1-1.7-1.3-1.5.4 2.4 3.8z"/></svg>',
  train:'<svg viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="14" rx="4"/><path d="M6 11h12M9 21l1.5-4M15 21l-1.5-4"/><circle cx="9" cy="14" r=".6"/><circle cx="15" cy="14" r=".6"/></svg>',
  bus:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16M7 20v-3M17 20v-3"/><circle cx="8" cy="14" r=".6"/><circle cx="16" cy="14" r=".6"/></svg>',
  hotel:'<svg viewBox="0 0 24 24"><path d="M3 19V8M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="12" r="2"/></svg>',
  food:'<svg viewBox="0 0 24 24"><path d="M4 12h16a8 8 0 0 1-16 0zM12 4v4"/></svg>',
  night:'<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  bag:'<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>',
  camera:'<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  link:'<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  shield:'<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
};
const PH_COLORS = ['var(--yellow)','var(--pink)','var(--mint)','var(--blue)'];
const hash = s => [...s].reduce((a,c)=>a+c.charCodeAt(0),0);

function placeCard(it) {
  const color = PH_COLORS[hash(it.name) % 4];
  const thumb = it.img
    ? `<img src="${esc(it.img)}" alt="" loading="lazy" decoding="async">`
    : `<div class="ph" style="background:${color === 'var(--yellow)' ? '#FFF4CC' : '#fff'}"><i class="ph-blob" style="background:${color}"></i><i class="ph-eyes"><b></b><b></b></i><span>${esc(it.ph[0])}</span></div>`;
  const badges = (it.must ? '<span class="badge must">필수</span>' : '') + (it.star && !it.must ? '<span class="badge">추천</span>' : '');
  return `<a class="place" href="${mapUrl(it.q)}" target="_blank" rel="noopener" aria-label="${esc(it.name)} 구글 지도에서 보기">
    <div class="thumb">${thumb}</div>
    ${badges ? `<div class="badges">${badges}</div>` : ''}
    <div class="body">
      <div class="name">${esc(it.name)}</div>
      <div class="menu">${esc(it.menu)}</div>
      <div class="price">${esc(it.price)}</div>
      ${it.point ? `<div class="point">${esc(it.point)}</div>` : ''}
    </div>
    <span class="map-go">${ICON.pin}</span>
  </a>`;
}
function renderDays(days, dayFilter) {
  return days.filter(d => !dayFilter || d.day === dayFilter).map(d => `
    <section class="day fade-in">
      <div class="day-head"><span class="day-tag">${esc(d.day)}</span><h3>${esc(d.title)}</h3></div>
      ${d.sub ? `<p class="day-sub">${esc(d.sub)}</p>` : ''}
      ${d.slots.map(s => `
        <div class="slot">
          <div class="slot-head"><span class="slot-time">${esc(s.time)}</span><h4>${esc(s.label)}</h4>${s.sub ? `<small>${esc(s.sub)}</small>` : ''}</div>
          ${s.note ? `<div class="note ${s.note.startsWith('✓') ? 'ok' : ''}">${esc(s.note.replace(/^✓\s*/, ''))}</div>` : ''}
          <div class="grid">${s.items.map(placeCard).join('')}</div>
        </div>`).join('')}
    </section>`).join('');
}

/* ---------------- 탭 ---------------- */
const state = {tab:'info', day:{cafe:null, meal:null, drink:null}, sDay:null, tCat:'all', food:'meal', wCat:'all', bFilter:'todo'};
const view = $('#view');

function chips(key, days) {
  const cur = state.day[key];
  return `<div class="chips">
    <button class="chip ${!cur ? 'on' : ''}" data-day="">전체</button>
    ${days.map(d => `<button class="chip ${cur === d.day ? 'on' : ''}" data-day="${esc(d.day)}">${esc(d.day)}<small>${esc(d.sub.split('·')[0].trim())}</small></button>`).join('')}
  </div>`;
}
function bindChips(key) {
  view.querySelectorAll('.chip[data-day]').forEach(b => b.addEventListener('click', () => {
    state.day[key] = b.dataset.day || null; render(); window.scrollTo({top:0, behavior:'smooth'});
  }));
}
const FOOD_TABS = [['meal','식당'],['cafe','카페'],['drink','술'],['wanted','가고싶어요']];
function renderFood() {
  let html = `<div class="page-head"><div class="eyebrow">FOOD & PLACES</div><h2>식사</h2></div>
    <div class="seg food-seg">${FOOD_TABS.map(([k, n]) => `<button data-f="${k}" class="${state.food === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (state.food === 'wanted') {
    view.innerHTML = html + '<div id="wWrap"></div>'; bindFood(); renderWanted(true, ['food','cafe']); return;
  }
  const key = state.food;
  view.innerHTML = html + chips(key, DATA[key]) + renderDays(DATA[key], state.day[key]);
  bindChips(key); bindFood();
}
function bindFood() {
  view.querySelectorAll('.food-seg button').forEach(b => b.onclick = () => { state.food = b.dataset.f; history.replaceState(null, '', '#' + b.dataset.f); render(); window.scrollTo({top:0}); });
}

function dday() {
  const start = new Date('2026-12-13T00:00:00+09:00'), end = new Date('2026-12-16T23:59:59+09:00'), now = new Date();
  if (now > end) return '여행 끝! 고생했어요';
  if (now >= start) { const n = Math.floor((now - start) / 864e5) + 1; return `여행 중 · <b>DAY ${n}</b>`; }
  const d = Math.ceil((start - now) / 864e5); return `출발까지 <b>D-${d}</b>`;
}
function renderInfo() {
  const I = DATA.info;
  view.innerHTML = `
    <div class="hero fade-in">
      <div class="eyebrow">TOKYO FAMILY TRIP</div>
      <h2>도쿄 3박 4일</h2>
      <p>${esc(I.trip)}</p>
      <div class="dday">${dday()}</div>
      <div class="deco"><span class="w"></span><span class="y"></span><i><b></b><b></b></i></div>
    </div>

    <div class="section-title"><h3>꼭 챙길 시간 · 장소</h3></div>
    <div class="k-cards">
      ${I.cards.map(k => `
        <div class="k fade-in">
          <div class="k-top"><span class="k-ico c-${k.color}">${ICON[k.icon] || ''}</span><span class="k-title">${esc(k.title)}</span></div>
          <a class="k-map" href="${mapUrl(k.q)}" target="_blank" rel="noopener">${ICON.pin}지도</a>
          <div class="k-big">${esc(k.big)}</div>
          <ul>${k.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
        </div>`).join('')}
    </div>

    <div class="section-title"><h3>바로 지도 열기</h3></div>
    <div class="quick">
      <a href="${mapUrl(I.hotel.q)}" target="_blank" rel="noopener">${ICON.pin}${esc(I.hotel.name)}</a>
      ${I.places.map(p => `<a href="${mapUrl(p.q)}" target="_blank" rel="noopener">${ICON.pin}${esc(p.name)}</a>`).join('')}
    </div>`;
}


function todayDay() { const s = new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Tokyo'})); const m = s.getMonth()+1, d = s.getDate(); return s.getFullYear() === 2026 && m === 12 && d >= 13 && d <= 16 ? 'DAY ' + (d - 12) : null; }
/* ---------------- 동선 지도 (Leaflet) ---------------- */
let leafletP = null, map = null, markers = [];
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  if (leafletP) return leafletP;
  leafletP = new Promise((res, rej) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; js.onload = res; js.onerror = rej; document.head.appendChild(js);
  });
  return leafletP;
}
const PIN = ['#F08CA0', '#F5C94A', '#5DBB97', '#5EA8F0'];
async function drawRoute(route) {
  const el = $('#routeMap'); if (!el) return;
  if (!route.length) { el.innerHTML = '<div class="map-loading">표시할 장소가 없어요</div>'; return; }
  try { await loadLeaflet(); } catch (e) { el.innerHTML = '<div class="map-loading">지도를 불러오지 못했어요 · 인터넷 연결을 확인해 주세요</div>'; return; }
  if (!document.body.contains(el)) return;
  el.innerHTML = '';
  if (map) { map.remove(); map = null; }
  map = L.map(el, {zoomControl:false, attributionControl:true, scrollWheelZoom:false});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'}).addTo(map);
  el.querySelector('.leaflet-tile-pane').style.filter = 'saturate(.7) brightness(1.04)';
  const pts = route.map(p => [p.lat, p.lng]);
  L.polyline(pts, {color:'#111111', weight:3, opacity:.85, dashArray:'2 9', lineCap:'round'}).addTo(map);
  markers = route.map((p, i) => L.marker([p.lat, p.lng], {icon: L.divIcon({className:'', html:`<div class="pin" style="background:${PIN[i % 4]}">${i + 1}</div>`, iconSize:[34, 34], iconAnchor:[17, 17]})})
    .addTo(map).bindPopup(`<b>${esc(p.name)}</b><br><span>${esc(p.t)}</span><br><a href="${p.href || mapUrl(p.q)}" target="_blank" rel="noopener">구글 지도 열기 →</a>`));
  map.fitBounds(L.latLngBounds(pts), {padding:[36, 36]});
  L.control.zoom({position:'bottomright'}).addTo(map);
  view.querySelectorAll('.stop').forEach(b => b.addEventListener('click', e => {
    if (e.target.closest('.go')) return;
    const i = +b.dataset.i; map.flyTo(markers[i].getLatLng(), Math.max(map.getZoom(), 15), {duration:.6}); markers[i].openPopup();
    view.querySelectorAll('.stop').forEach(x => x.classList.toggle('on', x === b));
  }));
}

/* ---------------- 티켓 (IndexedDB · 이 기기에만 저장) ---------------- */
const CAT = {qr:['입국 QR','c-blue'], train:['열차','c-yellow'], tour:['투어','c-mint'], etc:['기타','c-pink']};
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open('tokyo2026', 2);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('tickets')) d.createObjectStore('tickets', {keyPath:'id', autoIncrement:true});
      if (!d.objectStoreNames.contains('buys')) d.createObjectStore('buys', {keyPath:'id', autoIncrement:true});
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(mode, fn, store = 'tickets') {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode); const st = t.objectStore(store);
    const out = fn(st); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error);
  });
}
const allTickets = () => tx('readonly', st => st.getAll());
const urls = [];
async function renderTickets() {
  urls.splice(0).forEach(URL.revokeObjectURL);
  const list = (await allTickets()) || [];
  const shown = list.filter(t => state.tCat === 'all' || t.cat === state.tCat).sort((a, b) => a.cat.localeCompare(b.cat) || a.id - b.id);
  view.innerHTML = `
    <div class="page-head"><div class="eyebrow">TICKETS</div><h2>티켓 · QR</h2></div>
    <div class="t-add"><button class="btn-primary" id="addBtn">사진 올리기<span class="arrow">${ICON.plus}</span></button></div>
    <div class="chips" style="top:66px">
      <button class="chip ${state.tCat === 'all' ? 'on' : ''}" data-c="all">전체<small>${list.length}</small></button>
      ${Object.entries(CAT).map(([k, [n]]) => `<button class="chip ${state.tCat === k ? 'on' : ''}" data-c="${k}">${n}<small>${list.filter(t => t.cat === k).length}</small></button>`).join('')}
    </div>
    ${shown.length ? `<div class="t-grid fade-in">${shown.map(t => { const u = URL.createObjectURL(t.blob); urls.push(u); return `
      <button class="t-item" data-id="${t.id}"><div class="t-img"><img src="${u}" alt=""></div><small class="${CAT[t.cat][1]}">${CAT[t.cat][0]}</small><strong>${esc(t.title)}</strong></button>`; }).join('')}</div>`
    : `<div class="t-empty fade-in"><div class="mascot"><span class="blob-w"></span><span class="blob-y"></span><i class="eyes"><b></b><b></b></i></div><strong>아직 올린 사진이 없어요</strong><p>Visit Japan Web 입국 QR, 나리타 익스프레스 예약권,<br>투어 바우처 캡처를 올려 두세요.</p></div>`}
    <div class="privacy">${ICON.shield}<span>여기 올린 사진은 <b>이 폰 안에만</b> 저장되고 인터넷(깃허브)에는 올라가지 않아요. 가족 각자 본인 폰에서 올려 두세요. 사파리 '방문 기록 지우기'를 하면 같이 지워질 수 있어요.</span></div>`;
  $('#addBtn').onclick = () => $('#fileIn').click();
  view.querySelectorAll('.chip[data-c]').forEach(b => b.onclick = () => { state.tCat = b.dataset.c; renderTickets(); });
  view.querySelectorAll('.t-item').forEach(b => b.onclick = () => openViewer(list.find(t => t.id === +b.dataset.id)));
}
let pending = [], pendCat = 'qr';
$('#fileIn').addEventListener('change', e => {
  pending = [...e.target.files]; e.target.value = '';
  if (!pending.length) return;
  $('#sheetPreview').innerHTML = pending.map(f => `<img src="${URL.createObjectURL(f)}" alt="">`).join('');
  $('#tTitle').value = pending.length > 1 ? '' : pending[0].name.replace(/\.[^.]+$/, '').slice(0, 30);
  pendCat = state.tCat !== 'all' ? state.tCat : 'qr';
  $('#tCat').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === pendCat));
  $('#sheet').hidden = false; setTimeout(() => $('#tTitle').focus(), 50);
});
$('#tCat').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pendCat = b.dataset.v; $('#tCat').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
$('#sheetCancel').onclick = () => { $('#sheet').hidden = true; pending = []; };
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') $('#sheetCancel').click(); });
$('#sheetForm').addEventListener('submit', async e => {
  e.preventDefault();
  const title = $('#tTitle').value.trim() || CAT[pendCat][0];
  await tx('readwrite', st => { pending.forEach((f, i) => st.add({title: pending.length > 1 ? `${title} ${i + 1}` : title, cat: pendCat, blob: f, created: Date.now()})); });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  $('#sheet').hidden = true; pending = []; renderTickets();
});
let viewing = null;
function openViewer(t) {
  viewing = t; $('#viewerTitle').textContent = t.title;
  const u = URL.createObjectURL(t.blob); urls.push(u); $('#viewerImg').src = u; $('#viewer').hidden = false;
}
$('#viewerClose').onclick = () => { $('#viewer').hidden = true; viewing = null; };
$('#viewerDelete').onclick = async () => {
  if (!viewing || !confirm(`'${viewing.title}' 사진을 이 폰에서 지울까요?`)) return;
  await tx('readwrite', st => st.delete(viewing.id)); $('#viewerClose').click(); renderTickets();
};


/* ---------------- 구매할래요 (IndexedDB · 이 기기에만 저장) ---------------- */
const allBuys = () => tx('readonly', st => st.getAll(), 'buys');
const putBuy = it => tx('readwrite', st => st.put(it), 'buys');
const delBuy = id => tx('readwrite', st => st.delete(id), 'buys');
const yen = n => '¥' + Math.round(n).toLocaleString('ko-KR');
const priceNum = v => { const n = parseInt(String(v ?? '').replace(/[^0-9]/g, ''), 10); return isNaN(n) ? 0 : n; };
const SEARCH_SITES = [
  ['구글', q => 'https://www.google.com/search?q=' + encodeURIComponent(q)],
  ['구글 이미지', q => 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(q)],
  ['라쿠텐', q => 'https://search.rakuten.co.jp/search/mall/' + encodeURIComponent(q) + '/'],
  ['아마존 재팬', q => 'https://www.amazon.co.jp/s?k=' + encodeURIComponent(q)],
  ['메르카리', q => 'https://jp.mercari.com/search?keyword=' + encodeURIComponent(q)],
];
const bUrls = [];
const bImg = it => { if (it.blob) { const u = URL.createObjectURL(it.blob); bUrls.push(u); return u; } return it.imgUrl || ''; };

/* 사진 줄이기 (폰 저장공간 아끼기) */
async function shrink(blob, max = 1200) {
  try {
    const bmp = await createImageBitmap(blob);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (k === 1 && blob.size < 600000) return blob;
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || blob), 'image/jpeg', .85));
  } catch (e) { return blob; }
}
/* 인터넷 사진을 이 폰에 저장 (안 되면 주소만 저장) */
async function grabImage(url) {
  if (!url) return null;
  for (const u of [url, 'https://images.weserv.nl/?w=1200&url=' + encodeURIComponent(url.replace(/^https?:\/\//, ''))]) {
    try { const r = await fetch(u, {mode:'cors'}); if (!r.ok) continue; const b = await r.blob(); if (b.type.startsWith('image/')) return await shrink(b); } catch (e) {}
  }
  return null;
}
/* 상품 링크 → 이름 · 사진 · 가격 가져오기 */
async function fetchMeta(link) {
  const r = await fetch('https://api.microlink.io/?url=' + encodeURIComponent(link));
  const j = await r.json();
  if (j.status !== 'success') throw new Error(j.message || 'fail');
  const d = j.data || {};
  const text = `${d.title || ''} ${d.description || ''}`;
  const m = text.match(/[¥￥]\s?([0-9][0-9,]{1,8})|([0-9][0-9,]{1,8})\s?円/);
  return {
    name: (d.title || '').replace(/\s*[|｜:：-]\s*(楽天市場|Amazon.*|メルカリ.*|Yahoo!?ショッピング).*$/i, '').trim().slice(0, 80),
    imgUrl: d.image?.url || d.logo?.url || '',
    price: m ? priceNum(m[1] || m[2]) : '',
    shop: d.publisher || (() => { try { return new URL(link).hostname.replace(/^www\./, ''); } catch (e) { return ''; } })(),
  };
}

async function renderBuys() {
  bUrls.splice(0).forEach(URL.revokeObjectURL);
  const list = (await allBuys()) || [];
  const todo = list.filter(x => !x.done), done = list.filter(x => x.done);
  const shown = (state.bFilter === 'todo' ? todo : state.bFilter === 'done' ? done : list)
    .sort((a, b) => (a.done - b.done) || (b.created - a.created));
  const sum = arr => arr.reduce((a, x) => a + priceNum(x.price) * (x.qty || 1), 0);
  view.innerHTML = `
    <div class="page-head"><div class="eyebrow">SHOPPING LIST</div><h2>구매할래요</h2></div>
    <div class="b-sum fade-in">
      <div><small>살 것</small><b>${todo.length}<i>개</i></b></div>
      <div><small>산 것</small><b>${done.length}<i>개</i></b></div>
      <div class="wide"><small>남은 예상 금액</small><b>${yen(sum(todo))}</b></div>
    </div>
    <div class="b-add">
      <button class="b-btn yellow" id="bSearch">${ICON.search}<span><b>인터넷에서 찾기</b><small>검색 → 링크 붙여넣으면 자동 입력</small></span></button>
      <button class="b-btn pink" id="bManual">${ICON.camera}<span><b>사진 직접 올리기</b><small>찍은 사진 · 캡처 + 이름</small></span></button>
    </div>
    <div class="chips" style="top:66px">
      ${[['todo','살 것',todo.length],['done','산 것',done.length],['all','전체',list.length]].map(([k, n, c]) => `<button class="chip ${state.bFilter === k ? 'on' : ''}" data-b="${k}">${n}<small>${c}</small></button>`).join('')}
    </div>
    ${shown.length ? `<div class="b-list fade-in">${shown.map(it => { const src = bImg(it); return `
      <div class="b-tk ${it.done ? 'is-done' : ''}" data-id="${it.id}">
        <button class="b-main" data-open="${it.id}">
          <span class="b-img">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : `<span class="b-noimg">${ICON.bag}</span>`}</span>
          <span class="b-info">
            <strong>${esc(it.name)}</strong>
            ${it.shop ? `<small>${ICON.pin}${esc(it.shop)}</small>` : ''}
            <em>${priceNum(it.price) ? yen(priceNum(it.price)) : '가격 미정'}${(it.qty || 1) > 1 ? ` × ${it.qty}` : ''}</em>
          </span>
        </button>
        <button class="b-check" data-done="${it.id}" aria-label="${it.done ? '아직 안 샀어요로 되돌리기' : '샀어요'}">${ICON.check}<span>${it.done ? '샀어요' : '살래요'}</span></button>
        ${it.done ? '<i class="b-stamp">GET!</i>' : ''}
      </div>`; }).join('')}</div>`
    : `<div class="t-empty fade-in"><div class="mascot"><span class="blob-w"></span><span class="blob-y"></span><i class="eyes"><b></b><b></b></i></div><strong>${list.length ? (state.bFilter === 'done' ? '아직 산 게 없어요' : '다 샀어요! 🎉') : '아직 담은 게 없어요'}</strong><p>사고 싶은 굿즈 · 기념품을 담아 두고<br>가게에서 하나씩 체크해 보세요.</p></div>`}
    <div class="privacy">${ICON.shield}<span>구매 목록은 티켓처럼 <b>이 폰 안에만</b> 저장돼서 나만 볼 수 있어요. 가족 게시판이나 깃허브에는 올라가지 않아요. 단, '인터넷에서 찾기'로 링크를 붙여 넣으면 상품 정보를 읽어 오려고 그 링크 주소만 외부 서비스(microlink)로 보내요.</span></div>`;
  $('#bSearch').onclick = openBuySearch;
  $('#bManual').onclick = () => { $('#bFileIn').value = ''; $('#bFileIn').click(); };
  view.querySelectorAll('.chip[data-b]').forEach(b => b.onclick = () => { state.bFilter = b.dataset.b; renderBuys(); });
  view.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openBuyEditor(list.find(x => x.id === +b.dataset.open)));
  view.querySelectorAll('[data-done]').forEach(b => b.onclick = async () => {
    const it = list.find(x => x.id === +b.dataset.done); it.done = !it.done; it.doneAt = it.done ? Date.now() : null;
    await putBuy(it); renderBuys();
  });
}

/* 직접 올리기: 사진 고르면 바로 입력 시트 */
const bFile = document.createElement('input');
bFile.type = 'file'; bFile.accept = 'image/*'; bFile.id = 'bFileIn'; bFile.hidden = true; document.body.appendChild(bFile);
bFile.addEventListener('change', async () => {
  const f = bFile.files[0]; if (!f) return;
  openBuyEditor({name: f.name.replace(/\.[^.]+$/, '').replace(/^(IMG|DSC|Screenshot|스크린샷)[_\-\s0-9]*/i, '').slice(0, 40), blob: await shrink(f), qty: 1}, true);
});

/* 인터넷에서 찾기 시트 */
function openBuySearch() {
  const s = wSheet(`
    <h3>인터넷에서 찾기</h3>
    <p class="b-step"><b>1</b> 검색어를 쓰고 사이트를 골라 상품을 찾아요</p>
    <input id="bq" placeholder="예: 치이카와 하치와레 마스코트" autocomplete="off" enterkeyhint="search">
    <div class="b-sites">${SEARCH_SITES.map(([n], i) => `<button type="button" data-site="${i}">${n}</button>`).join('')}</div>
    <p class="b-step"><b>2</b> 상품 페이지 링크를 복사해서 붙여 넣으면 이름 · 사진 · 가격을 채워 줘요</p>
    <div class="b-link"><input id="bLink" type="url" inputmode="url" placeholder="https://… 상품 링크" autocomplete="off">
      ${navigator.clipboard && navigator.clipboard.readText ? '<button type="button" id="bPaste">붙여넣기</button>' : ''}</div>
    <p class="b-msg" id="bMsg"></p>
    <div class="sheet-actions"><button type="button" class="btn-ghost" id="bCancel">닫기</button><button type="button" class="btn-primary" id="bFetch">정보 가져오기<span class="arrow">${ICON.arrow}</span></button></div>`);
  const q = $('#bq', s);
  s.querySelectorAll('[data-site]').forEach(b => b.onclick = () => {
    const v = q.value.trim(); if (!v) { q.focus(); return; }
    window.open(SEARCH_SITES[+b.dataset.site][1](v), '_blank', 'noopener');
  });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); s.querySelector('[data-site="0"]').click(); } });
  $('#bCancel', s).onclick = closeWSheet;
  const p = $('#bPaste', s);
  if (p) p.onclick = async () => { try { const t = (await navigator.clipboard.readText()).trim(); const m = t.match(/https?:\/\/\S+/); $('#bLink', s).value = m ? m[0] : t; } catch (e) { $('#bLink', s).focus(); } };
  $('#bFetch', s).onclick = async () => {
    const raw = $('#bLink', s).value.trim(); const m = raw.match(/https?:\/\/\S+/);
    if (!m) { $('#bMsg', s).textContent = '상품 링크(https://…)를 붙여 넣어 주세요.'; $('#bLink', s).focus(); return; }
    const link = m[0]; const btn = $('#bFetch', s); btn.disabled = true; $('#bMsg', s).textContent = '상품 정보를 읽는 중…';
    let meta = {name: q.value.trim(), imgUrl: '', price: '', shop: ''};
    try { meta = {...meta, ...Object.fromEntries(Object.entries(await fetchMeta(link)).filter(([, v]) => v))}; }
    catch (e) { meta.failed = true; }
    const blob = meta.imgUrl ? await grabImage(meta.imgUrl) : null;
    openBuyEditor({name: meta.name, blob, imgUrl: blob ? '' : meta.imgUrl, price: meta.price, shop: meta.shop, link, qty: 1}, true,
      meta.failed ? '이 사이트는 정보를 자동으로 못 가져왔어요. 이름 · 사진을 직접 넣어 주세요.' : '가져온 정보를 확인하고 고쳐서 저장하세요.');
  };
}

/* 입력 · 수정 시트 (두 방법 공통) */
function openBuyEditor(it, isNew = false, hint = '') {
  if (!it) return;
  const cur = {...it};
  const s = wSheet(`
    <h3>${isNew ? '구매 목록에 담기' : '구매 목록'}</h3>
    ${hint ? `<p class="b-msg on">${esc(hint)}</p>` : ''}
    <div class="b-photo" id="bPhoto"></div>
    <label>이름<input id="bName" maxlength="80" placeholder="예: 하치와레 마스코트 키링" value="${esc(cur.name || '')}"></label>
    <div class="e-row">
      <label class="e-time">가격 (엔)<input id="bPrice" inputmode="numeric" placeholder="예: 1650" value="${priceNum(cur.price) || ''}"></label>
      <label class="e-title">수량<input id="bQty" type="number" min="1" max="99" inputmode="numeric" value="${cur.qty || 1}"></label>
    </div>
    <label>살 곳<input id="bShop" maxlength="40" placeholder="예: 치이카와 랜드 하라주쿠" value="${esc(cur.shop || '')}"></label>
    <label>메모 (선택)<input id="bMemo" maxlength="60" placeholder="예: 동생 선물 · 색깔은 파랑" value="${esc(cur.memo || '')}"></label>
    ${cur.link ? `<a class="b-open" href="${esc(cur.link)}" target="_blank" rel="noopener">${ICON.link}<span>${esc(cur.link.replace(/^https?:\/\/(www\.)?/, '').slice(0, 42))}</span></a>` : ''}
    <div class="sheet-actions">${isNew ? '<button type="button" class="btn-ghost" id="bX">취소</button>' : '<button type="button" class="btn-ghost" id="bDel">삭제</button>'}<button type="button" class="btn-primary" id="bSave">${isNew ? '담기' : '저장'}<span class="arrow">${ICON.check}</span></button></div>`);
  const drawPhoto = () => {
    const src = cur.blob ? URL.createObjectURL(cur.blob) : (cur.imgUrl || '');
    if (cur.blob) bUrls.push(src);
    $('#bPhoto', s).innerHTML = `${src ? `<img src="${esc(src)}" alt="">` : `<span class="b-noimg">${ICON.bag}</span>`}<button type="button" id="bPhotoBtn">${ICON.camera}${src ? '사진 바꾸기' : '사진 넣기'}</button>`;
    $('#bPhotoBtn', s).onclick = () => {
      const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
      f.onchange = async () => { if (f.files[0]) { cur.blob = await shrink(f.files[0]); cur.imgUrl = ''; drawPhoto(); } }; f.click();
    };
  };
  drawPhoto();
  if (isNew) $('#bX', s).onclick = closeWSheet;
  else $('#bDel', s).onclick = async () => { if (!confirm(`'${cur.name}'을(를) 구매 목록에서 지울까요?`)) return; await delBuy(cur.id); closeWSheet(); renderBuys(); };
  $('#bSave', s).onclick = async () => {
    const name = $('#bName', s).value.trim(); if (!name) { $('#bName', s).focus(); return; }
    Object.assign(cur, {name, price: priceNum($('#bPrice', s).value) || '', qty: Math.max(1, Math.min(99, +$('#bQty', s).value || 1)), shop: $('#bShop', s).value.trim(), memo: $('#bMemo', s).value.trim()});
    if (isNew) { cur.created = Date.now(); cur.done = false; }
    if (!cur.id) delete cur.id;
    await putBuy(cur);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    if (isNew) state.bFilter = 'todo';
    closeWSheet(); renderBuys();
  };
  if (isNew && !cur.name) setTimeout(() => $('#bName', s).focus(), 60);
}


/* ---------------- 가고싶어요 (WANTED 게시판) ---------------- */
const W = {items: null, kv: null, loading: false, err: ''};
const WCATS = {food:['식당','#F08CA0'], cafe:['카페','#F5C94A'], drink:['술','#5EA8F0'], place:['장소','#5DBB97']};
const WKEY = 'tokyo2026.wanted.cache', WHO = 'tokyo2026.who';
const wcfg = () => (DATA.wanted || {});
const wReady = () => !!(wcfg().apiKey && wcfg().sheetUrl && wcfg().token);
const photoUrl = (name, w = 480) => `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${w}&key=${encodeURIComponent(wcfg().apiKey)}`;
async function wFetch() {
  W.loading = true; W.err = '';
  try {
    const r = await fetch(`${wcfg().sheetUrl}?t=${encodeURIComponent(wcfg().token)}&_=${Date.now()}`);
    const j = await r.json(); if (j.error) throw new Error(j.error);
    W.kv = j.kv || {};
    W.items = (j.items || []).sort((a, b) => String(b.created).localeCompare(String(a.created)));
    try { localStorage.setItem(WKEY, JSON.stringify(W.items)); } catch (e) {}
  } catch (e) {
    W.err = '게시판을 불러오지 못했어요';
    if (!W.items) { try { W.items = JSON.parse(localStorage.getItem(WKEY) || '[]'); } catch (x) { W.items = []; } }
  }
  W.loading = false;
}
async function wPost(body) {
  const r = await fetch(wcfg().sheetUrl, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({...body, t: wcfg().token})});
  const j = await r.json(); if (j.error) throw new Error(j.error); return j;
}
const gHead = mask => ({'Content-Type':'application/json', 'X-Goog-Api-Key': wcfg().apiKey, ...(mask ? {'X-Goog-FieldMask': mask} : {})});
let sessTok = null;
async function gAuto(input) {
  if (!sessTok) sessTok = crypto.randomUUID();
  const r = await fetch('https://places.googleapis.com/v1/places:autocomplete', {method:'POST', headers: gHead(), body: JSON.stringify({
    input, languageCode:'ko', sessionToken: sessTok,
    locationBias:{circle:{center:{latitude:35.6812, longitude:139.7671}, radius:50000}}})});
  const j = await r.json(); if (j.error) throw new Error(j.error.message);
  return (j.suggestions || []).filter(s => s.placePrediction).map(s => ({id: s.placePrediction.placeId, main: s.placePrediction.structuredFormat?.mainText?.text || s.placePrediction.text?.text, sub: s.placePrediction.structuredFormat?.secondaryText?.text || ''}));
}
async function gDetail(id, withSession = true) {
  const q = withSession && sessTok ? `&sessionToken=${sessTok}` : '';
  const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}?languageCode=ko${q}`, {headers: gHead('id,displayName,formattedAddress,location,photos,googleMapsUri,primaryType,types')});
  const j = await r.json(); if (j.error) throw new Error(j.error.message);
  if (withSession) sessTok = null;
  return {placeId: j.id, name: j.displayName?.text || '', address: j.formattedAddress || '', lat: j.location?.latitude || '', lng: j.location?.longitude || '', photo: j.photos?.[0]?.name || '', mapsUri: j.googleMapsUri || '', cat: guessCat(j.primaryType, j.types)};
}
function guessCat(p, types) {
  const t = [p || '', ...(types || [])].join(' ');
  if (/bar|pub|izakaya|wine|night_club|liquor/.test(t)) return 'drink';
  if (/cafe|coffee|bakery|dessert|tea|ice_cream|confectionery/.test(t)) return 'cafe';
  if (/restaurant|food|meal|ramen|sushi|steak|diner|barbecue/.test(t)) return 'food';
  return 'place';
}
const tilt = s => ((hash(String(s)) % 7) - 3) * 0.8;
function poster(it, i) {
  const img = it.photo ? `<img src="${photoUrl(it.photo)}" alt="" loading="lazy" data-wid="${esc(it.id)}">` : `<div class="wp-noimg">NO PHOTO</div>`;
  return `<button class="wp" data-id="${esc(it.id)}" style="--tilt:${tilt(it.id)}deg">
    <i class="tack t${hash(String(it.id)) % 3}"></i>
    <span class="wp-title">WANTED</span>
    <span class="wp-sub">· 가고 싶어요 ·</span>
    <span class="wp-photo">${img}<span class="wp-stamp" style="--c:${WCATS[it.cat || 'food'][1]}">${WCATS[it.cat || 'food'][0]}</span></span>
    <strong class="wp-name">${esc(it.name)}</strong>
    ${it.note ? `<span class="wp-note">“${esc(it.note)}”</span>` : ''}
    <span class="wp-reward">★ ${esc(it.who || '익명')} ★</span>
  </button>`;
}
async function renderWanted(refetch = true, scope = null) {
  const wrap = $('#wWrap'); if (!wrap) return;
  W.scope = scope; if (scope && state.wCat !== 'all' && !scope.includes(state.wCat)) state.wCat = 'all';
  wrap.innerHTML = `
    <div class="board-top"><button class="btn-primary" id="wAdd">수배 전단 붙이기<span class="arrow">${ICON.plus}</span></button></div>
    <div class="chips wchips"><button class="chip ${state.wCat === 'all' ? 'on' : ''}" data-w="all">전체</button>${Object.entries(WCATS).filter(([k]) => !scope || scope.includes(k)).map(([k, [n]]) => `<button class="chip ${state.wCat === k ? 'on' : ''}" data-w="${k}">${n}</button>`).join('')}</div>${scope ? '<p class="w-scope">가고싶어요 중 식당 · 카페 전단만 보여요</p>' : ''}
    <div class="board" id="board">${wReady() ? (W.items ? '' : '<p class="board-msg">게시판 불러오는 중…</p>') : `
      <div class="board-msg"><b>아직 게시판이 연결되지 않았어요</b><br>구글 지도 API 키와 구글 시트를 연결하면<br>가족 모두가 같이 쓸 수 있어요.</div>`}</div>`;
  $('#wAdd').onclick = () => wReady() ? openWantedSheet() : alert('아직 연결 전이에요. 연결이 끝나면 사용할 수 있어요.');
  wrap.querySelectorAll('.chip[data-w]').forEach(b => b.onclick = () => { state.wCat = b.dataset.w; wrap.querySelectorAll('.chip[data-w]').forEach(x => x.classList.toggle('on', x === b)); drawBoard(); });
  if (!wReady()) return;
  if (W.items) drawBoard();
  if (refetch) { await wFetch(); if (state.tab === 'wanted' || (state.tab === 'food' && state.food === 'wanted')) drawBoard(); }
}
function drawBoard() {
  const b = $('#board'); if (!b) return;
  const all = (W.items || []).filter(x => !W.scope || W.scope.includes(x.cat || 'food'));
  const items = state.wCat === 'all' ? all : all.filter(x => (x.cat || 'food') === state.wCat);
  b.innerHTML = (W.err ? `<p class="board-msg small">${W.err} · 저장된 목록을 보여줘요</p>` : '') +
    (items.length ? `<div class="wp-grid">${items.map(poster).join('')}</div>` :
      `<p class="board-msg"><b>${all.length ? '이 종류의 전단은 아직 없어요' : '아직 붙은 전단이 없어요'}</b><br>가고 싶은 곳을 붙여 보세요!</p>`);
  b.querySelectorAll('.wp').forEach(el => el.onclick = () => openWantedDetail(items.find(x => String(x.id) === el.dataset.id)));
  b.querySelectorAll('img[data-wid]').forEach(img => img.addEventListener('error', () => refreshPhoto(img), {once: true}));
}
async function refreshPhoto(img) {
  const it = (W.items || []).find(x => String(x.id) === img.dataset.wid); if (!it || !it.placeId) return;
  try {
    const d = await gDetail(it.placeId, false);
    if (d.photo && d.photo !== it.photo) { it.photo = d.photo; img.src = photoUrl(d.photo); wPost({action:'photo', id: it.id, photo: d.photo}).catch(() => {}); }
  } catch (e) {}
}

/* 전단 붙이기 시트 */
let wPick = null;
function wSheet(html) {
  let s = $('#wSheet');
  if (!s) { s = document.createElement('div'); s.id = 'wSheet'; s.className = 'sheet'; document.body.appendChild(s);
    s.addEventListener('click', e => { if (e.target === s) closeWSheet(); }); }
  s.innerHTML = `<div class="sheet-card w-sheet"><div class="sheet-handle"></div>${html}</div>`; s.hidden = false; return s;
}
function closeWSheet() { const s = $('#wSheet'); if (s) s.hidden = true; wPick = null; }
function openWantedSheet() {
  wPick = null;
  const s = wSheet(`
    <h3>가고 싶은 곳 검색</h3>
    <input id="wq" placeholder="가게 · 장소 이름 (예: 이치란 시부야)" autocomplete="off">
    <div id="wRes" class="w-res"></div>
    <div id="wPrev"></div>`);
  const q = $('#wq', s); let tmr = null, seq = 0;
  setTimeout(() => q.focus(), 60);
  q.addEventListener('input', () => {
    clearTimeout(tmr); const v = q.value.trim();
    if (v.length < 2) { $('#wRes', s).innerHTML = ''; return; }
    tmr = setTimeout(async () => {
      const my = ++seq;
      try {
        const list = await gAuto(v); if (my !== seq) return;
        $('#wRes', s).innerHTML = list.length ? list.map(x => `<button class="w-opt" data-id="${esc(x.id)}"><strong>${esc(x.main)}</strong><small>${esc(x.sub)}</small></button>`).join('') : '<p class="w-empty">검색 결과가 없어요</p>';
        $('#wRes', s).querySelectorAll('.w-opt').forEach(b => b.onclick = () => pickPlace(b.dataset.id));
      } catch (e) { $('#wRes', s).innerHTML = `<p class="w-empty">검색이 안 돼요 (${esc(e.message)})</p>`; }
    }, 280);
  });
}
async function pickPlace(id) {
  const s = $('#wSheet'); $('#wRes', s).innerHTML = '<p class="w-empty">불러오는 중…</p>';
  try { wPick = await gDetail(id); } catch (e) { $('#wRes', s).innerHTML = `<p class="w-empty">장소 정보를 못 불러왔어요</p>`; return; }
  $('#wRes', s).innerHTML = '';
  $('#wq', s).value = wPick.name;
  $('#wPrev', s).innerHTML = `
    <div class="w-preview">${wPick.photo ? `<img src="${photoUrl(wPick.photo, 640)}" alt="">` : '<div class="wp-noimg">NO PHOTO</div>'}
      <div><strong>${esc(wPick.name)}</strong><small>${esc(wPick.address)}</small></div></div>
    <label>종류<div class="seg" id="wCatSel">${Object.entries(WCATS).map(([k, [n]]) => `<button type="button" data-c="${k}" class="${k === wPick.cat ? 'on' : ''}">${n}</button>`).join('')}</div></label>
    <label>내 이름<input id="wWho" maxlength="12" placeholder="예: 엄마" value="${esc(localStorage.getItem(WHO) || '')}"></label>
    <label>한마디 (선택)<input id="wNote" maxlength="40" placeholder="예: 여기 디저트 꼭 먹고 싶어!"></label>
    <div class="sheet-actions"><button type="button" class="btn-ghost" id="wCancel">취소</button><button type="button" class="btn-primary" id="wSave">전단 붙이기</button></div>`;
  $('#wCatSel', s).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; wPick.cat = b.dataset.c; $('#wCatSel', s).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#wCancel', s).onclick = closeWSheet;
  $('#wSave', s).onclick = async () => {
    const who = $('#wWho', s).value.trim(); if (!who) { $('#wWho', s).focus(); return; }
    localStorage.setItem(WHO, who);
    const btn = $('#wSave', s); btn.disabled = true; btn.textContent = '붙이는 중…';
    try {
      const body = {...wPick, who, note: $('#wNote', s).value.trim()};
      const r = await wPost({action:'add', ...body});
      W.items = [{id: r.id, created: new Date().toISOString(), ...body}, ...(W.items || [])];
      closeWSheet(); drawBoard();
    } catch (e) { btn.disabled = false; btn.textContent = '다시 시도'; alert('저장하지 못했어요. 잠시 후 다시 시도해 주세요.'); }
  };
}
function openWantedDetail(it) {
  if (!it) return;
  const maps = it.mapsUri || (it.placeId ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(it.name)}&query_place_id=${encodeURIComponent(it.placeId)}` : mapUrl(it.name));
  const s = wSheet(`
    <div class="w-detail">
      ${it.photo ? `<img src="${photoUrl(it.photo, 800)}" alt="">` : ''}
      <h3>${esc(it.name)}</h3>
      <p class="w-addr">${esc(it.address)}</p>
      ${it.note ? `<p class="w-quote">“${esc(it.note)}”</p>` : ''}
      <p class="w-by">${esc(it.who || '익명')} · ${esc(String(it.created).slice(5, 10).replace('-', '/'))}</p>
      <div class="seg" id="wCatEdit">${Object.entries(WCATS).map(([k, [n]]) => `<button type="button" data-c="${k}" class="${k === (it.cat || 'food') ? 'on' : ''}">${n}</button>`).join('')}</div>
    </div>
    <div class="sheet-actions"><button type="button" class="btn-ghost" id="wDel">떼기</button><a class="btn-primary" href="${maps}" target="_blank" rel="noopener">구글 지도 열기<span class="arrow">${ICON.arrow}</span></a></div>`);
  $('#wCatEdit', s).addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.dataset.c === (it.cat || 'food')) return;
    const prev = it.cat; it.cat = b.dataset.c; $('#wCatEdit', s).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); drawBoard();
    try { await wPost({action:'cat', id: it.id, cat: it.cat}); } catch (err) { it.cat = prev; drawBoard(); alert('종류를 바꾸지 못했어요. 구글 시트 스크립트를 새 버전으로 배포했는지 확인해 주세요.'); }
  });
  $('#wDel', s).onclick = async () => {
    if (!confirm(`'${it.name}' 전단을 떼어낼까요? 가족 모두의 게시판에서 사라져요.`)) return;
    try { await wPost({action:'delete', id: it.id}); W.items = W.items.filter(x => x.id !== it.id); closeWSheet(); drawBoard(); }
    catch (e) { alert('지우지 못했어요. 잠시 후 다시 시도해 주세요.'); }
  };
}

/* ---------------- 일정 (편집 · 가족 공유) ---------------- */
const SKEY = 'tokyo2026.sched';
let SCHED = null, SCHED_UPD = '', schedFetchedAt = 0;
const toItem = it => Array.isArray(it) ? {t: it[0] || '', h: it[1] || '', d: it[2] || ''} : it;
function schedDefault() {
  return DATA.info.schedule.map(d => ({day: d.day, date: d.date, title: d.title, color: d.color, items: d.items.map(toItem)}));
}
function loadSched() {
  if (SCHED) return SCHED;
  try { const c = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (c && Array.isArray(c.days)) { SCHED = c.days; SCHED_UPD = c.updated || ''; } } catch (e) {}
  if (!SCHED) SCHED = schedDefault();
  return SCHED;
}
const keepSched = () => { try { localStorage.setItem(SKEY, JSON.stringify({days: SCHED, updated: SCHED_UPD})); } catch (e) {} };
function applyRemoteSched(kv) {
  const r = kv && kv.schedule; if (!r || r.updated === SCHED_UPD) return false;
  try { SCHED = JSON.parse(r.value); SCHED_UPD = r.updated; keepSched(); return true; } catch (e) { return false; }
}
async function saveSched() {
  keepSched();
  if (!wReady()) return true;
  try {
    const r = await wPost({action:'setkv', key:'schedule', value: JSON.stringify(SCHED), who: localStorage.getItem(WHO) || ''});
    SCHED_UPD = r.updated; keepSched(); return true;
  } catch (e) { return false; }
}
async function syncSched() {
  if (!wReady() || Date.now() - schedFetchedAt < 20000) return;
  schedFetchedAt = Date.now();
  await wFetch();
  if (applyRemoteSched(W.kv) && state.tab === 'schedule' && !$('#wSheet:not([hidden])')) renderSchedule(false);
}
const tKey = t => { const m = String(t).match(/(\d{1,2}):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const KIND = {meal:'식사', spot:'쇼핑 · 관광', etc:'기타'};
function itemKind(it) {
  if (it.kind) return it.kind;
  const s = `${it.h} ${it.d || ''}`;
  if (/아침|조식|점심|저녁|식사|브런치|야식|테이크아웃/.test(s)) return 'meal';
  if (/쇼핑|관광|구경|산책|야경|거리|굿즈|자유|카페|디저트|신사|굿즈|사진/.test(s)) return 'spot';
  return 'etc';
}
function placeHref(p) {
  if (p.mapsUri) return p.mapsUri;
  if (p.placeId) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name)}&query_place_id=${encodeURIComponent(p.placeId)}`;
  return mapUrl(p.q || p.name);
}
function dayRoute(dayName, items) {
  const base = ((DATA.info.schedule.find(d => d.day === dayName) || {}).route || []).map(p => ({...p, k: tKey(p.t)}));
  const extra = items.filter(it => it.place && it.place.lat && it.place.lng).map(it => ({t: it.t, name: it.place.name, lat: +it.place.lat, lng: +it.place.lng, q: it.place.q || it.place.name, href: placeHref(it.place), k: tKey(it.t)}));
  return [...base, ...extra].map((p, i) => ({...p, i})).sort((a, b) => ((a.k ?? 1e4) - (b.k ?? 1e4)) || a.i - b.i);
}
function renderSchedule(sync = true) {
  const S = loadSched();
  if (state.sDay === null) state.sDay = todayDay() || 'DAY 1';
  const cur = S.find(x => x.day === state.sDay) || S[0];
  const route = dayRoute(cur.day, cur.items);
  view.innerHTML = `
    <div class="page-head"><div class="eyebrow">SCHEDULE</div><h2>여행 일정</h2></div>
    <div class="chips">${S.map(x => `<button class="chip ${x.day === cur.day ? 'on' : ''}" data-s="${esc(x.day)}">${esc(x.day)}<small>${esc(x.date)}</small></button>`).join('')}</div>
    <div class="sch-hero c-${cur.color} fade-in"><span class="day-tag">${esc(cur.day)}</span><h3>${esc(cur.title)}</h3><p>${esc(cur.date)}${todayDay() === cur.day ? ' · 오늘' : ''}</p>
      <div class="deco"><span class="w"></span><i><b></b><b></b></i></div></div>
    <p class="sch-tip">일정을 누르면 수정하거나 식당 · 장소를 고를 수 있어요</p>
    <ol class="sch fade-in">${cur.items.map((it, i) => `<li><time>${esc(it.t)}</time><div class="sch-it" data-i="${i}" role="button" tabindex="0">
        <strong>${esc(it.h)}</strong>${it.d ? `<span>${esc(it.d)}</span>` : ''}
        ${it.place ? `<a class="sch-place" href="${placeHref(it.place)}" target="_blank" rel="noopener">${ICON.pin}${esc(it.place.name)}</a>` : ''}
      </div></li>`).join('')}</ol>
    <div class="sch-actions"><button class="btn-ghost" id="sAdd">${ICON.plus} 일정 추가</button><button class="sch-reset" id="sReset">원래 일정으로 되돌리기</button></div>
    <div class="section-title"><h3>${esc(cur.day)} 동선 지도</h3></div>
    <div class="route-card fade-in">
      <div id="routeMap" class="route-map"><div class="map-loading">지도 불러오는 중…</div></div>
      <div class="route-days">${S.map(x => `<button class="${x.day === cur.day ? 'on' : ''}" data-s="${esc(x.day)}">${esc(x.day.replace('DAY ', 'day'))}</button>`).join('')}</div>
      <div class="stops">${route.map((p, i) => `
        <button class="stop" data-i="${i}"><span class="num c-${['pink','yellow','mint','blue'][i % 4]}">${i + 1}</span><span class="st"><strong>${esc(p.name)}</strong><small>${esc(p.t)}</small></span>
          <a class="go" href="${p.href || mapUrl(p.q)}" target="_blank" rel="noopener" aria-label="구글 지도">${ICON.arrow}</a></button>`).join('')}</div>
    </div>`;
  view.querySelectorAll('.route-days button').forEach(b => b.onclick = () => { state.sDay = b.dataset.s; renderSchedule(false); setTimeout(() => $('#routeMap')?.scrollIntoView({block:'center'}), 60); });
  view.querySelectorAll('.chip[data-s]').forEach(b => b.onclick = () => { state.sDay = b.dataset.s; renderSchedule(false); window.scrollTo({top:0}); });
  view.querySelectorAll('.sch-it').forEach(el => el.addEventListener('click', e => { if (e.target.closest('a')) return; openItemEditor(cur, +el.dataset.i); }));
  $('#sAdd').onclick = () => openItemEditor(cur, -1);
  $('#sReset').onclick = async () => {
    if (!confirm('모든 날짜의 일정을 처음 일정표 상태로 되돌릴까요? 가족 모두에게 적용돼요.')) return;
    SCHED = schedDefault(); renderSchedule(false); if (!(await saveSched())) alert('저장하지 못했어요. 인터넷 연결을 확인해 주세요.');
  };
  drawRoute(route);
  if (sync) syncSched();
}

/* 후보 목록 */
function mealCandidates(dayName) {
  const out = [];
  const days = [...DATA.meal].sort((a, b) => (b.day === dayName) - (a.day === dayName));
  days.forEach(d => d.slots.forEach(s => s.items.forEach(it => out.push({src:`식당 · ${d.day}`, name: it.name, sub: it.menu, q: it.q, img: it.img, ph: it.ph}))));
  const wl = (W.items || []).filter(x => ['food','drink'].includes(x.cat || 'food')).map(x => ({src:`가고싶어요 · ${WCATS[x.cat || 'food'][0]}`, name: x.name, sub: x.note || x.address, placeId: x.placeId, mapsUri: x.mapsUri, lat: x.lat, lng: x.lng, photo: x.photo, wanted: true}));
  return [...wl, ...out];
}
function spotCandidates() {
  return (W.items || []).filter(x => ['cafe','place'].includes(x.cat)).map(x => ({src:`가고싶어요 · ${WCATS[x.cat][0]}`, name: x.name, sub: x.note || x.address, placeId: x.placeId, mapsUri: x.mapsUri, lat: x.lat, lng: x.lng, photo: x.photo, wanted: true}));
}
function candThumb(c) {
  if (c.photo) return `<img src="${photoUrl(c.photo, 160)}" alt="" loading="lazy">`;
  if (c.img) return `<img src="${esc(c.img)}" alt="" loading="lazy">`;
  return `<span class="cand-ph">${esc((c.ph && c.ph[0]) || c.name.slice(0, 2))}</span>`;
}
function openItemEditor(day, idx) {
  const isNew = idx < 0;
  const it = isNew ? {t:'', h:'', d:''} : {...day.items[idx]};
  let kind = isNew ? 'etc' : itemKind(it);
  let pick = it.place || null;
  const s = wSheet(`
    <h3>${isNew ? '일정 추가' : '일정 수정'} <small class="w-day">${esc(day.day)}</small></h3>
    <div class="e-row"><label class="e-time">시간<input id="eT" value="${esc(it.t)}" placeholder="12:00"></label><label class="e-title">할 일<input id="eH" value="${esc(it.h)}" placeholder="예: 점심"></label></div>
    <label>메모<input id="eD" value="${esc(it.d || '')}" placeholder="장소 · 참고 사항"></label>
    <label>종류<div class="seg" id="eKind">${Object.entries(KIND).map(([k, n]) => `<button type="button" data-k="${k}" class="${k === kind ? 'on' : ''}">${n}</button>`).join('')}</div></label>
    <div id="eCandWrap"></div>
    <div class="sheet-actions">${isNew ? '<button type="button" class="btn-ghost" id="eCancel">취소</button>' : '<button type="button" class="btn-ghost" id="eDel">삭제</button>'}<button type="button" class="btn-primary" id="eSave">저장</button></div>`);
  const drawCands = () => {
    const wrap = $('#eCandWrap', s);
    if (kind === 'etc') { wrap.innerHTML = pick ? `<div class="cand-picked">${ICON.pin}${esc(pick.name)} <button type="button" id="eUnpick">빼기</button></div>` : ''; const u = $('#eUnpick', s); if (u) u.onclick = () => { pick = null; drawCands(); }; return; }
    const list = kind === 'meal' ? mealCandidates(day.day) : spotCandidates();
    const empty = kind === 'meal' ? '' : `<p class="w-empty">가고싶어요에 <b>카페 · 장소</b>로 붙인 전단이 아직 없어요. 식사 탭 → 가고싶어요에서 먼저 붙여 주세요.</p>`;
    wrap.innerHTML = `<div class="cand-head">${kind === 'meal' ? '식당 · 가고싶어요(식당 · 술)' : '가고싶어요(카페 · 장소)'}에서 고르기</div>
      <div class="cand-list">
        <button type="button" class="cand ${!pick ? 'on' : ''}" data-c="-1"><span class="cand-ph none">—</span><span class="cand-t"><strong>선택 안 함</strong><small>장소 없이 두기</small></span></button>
        ${list.map((c, i) => `<button type="button" class="cand ${pick && pick.name === c.name ? 'on' : ''}" data-c="${i}">${candThumb(c)}<span class="cand-t"><strong>${esc(c.name)}</strong><small>${esc(c.src)}${c.sub ? ' · ' + esc(c.sub) : ''}</small></span></button>`).join('')}
      </div>${list.length ? '' : empty}`;
    wrap.querySelectorAll('.cand').forEach(b => b.onclick = () => {
      const i = +b.dataset.c;
      if (i < 0) pick = null;
      else { const c = list[i]; pick = {name: c.name, q: c.q || c.name, placeId: c.placeId || '', mapsUri: c.mapsUri || '', lat: c.lat || '', lng: c.lng || '', photo: c.photo || '', img: c.img || ''};
        const h = $('#eH', s); if (!h.value.trim()) h.value = kind === 'meal' ? '식사' : '관광'; }
      wrap.querySelectorAll('.cand').forEach(x => x.classList.toggle('on', x === b));
    });
  };
  $('#eKind', s).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; $('#eKind', s).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); drawCands(); });
  drawCands();
  if (!W.items && wReady()) wFetch().then(() => { if (!s.hidden) drawCands(); });
  const done = async () => { closeWSheet(); renderSchedule(false); if (!(await saveSched())) alert('이 폰에는 저장됐지만 가족 공유 저장은 실패했어요. 인터넷 연결을 확인해 주세요.'); };
  $('#eSave', s).onclick = () => {
    const nt = $('#eT', s).value.trim(), nh = $('#eH', s).value.trim();
    if (!nh && !pick) { $('#eH', s).focus(); return; }
    const item = {t: nt, h: nh || pick.name, d: $('#eD', s).value.trim(), kind};
    if (pick) item.place = pick;
    if (isNew) {
      const k = tKey(nt); let at = day.items.length;
      if (k !== null) { const j = day.items.findIndex(x => (tKey(x.t) ?? -1) > k); if (j >= 0) at = j; }
      day.items.splice(at, 0, item);
    } else day.items[idx] = item;
    done();
  };
  if (isNew) $('#eCancel', s).onclick = closeWSheet;
  else $('#eDel', s).onclick = () => { if (!confirm(`'${it.h}' 일정을 지울까요?`)) return; day.items.splice(idx, 1); done(); };
}

/* ---------------- 라우팅 ---------------- */
function render() {
  document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
  if (state.tab === 'info') renderInfo();
  else if (state.tab === 'schedule') renderSchedule();
  else if (state.tab === 'ticket') renderTickets();
  else if (state.tab === 'buy') renderBuys();
  else if (state.tab === 'wanted') { W.scope = null; view.innerHTML = `<div class="page-head"><div class="eyebrow">WANTED</div><h2>가고싶어요</h2></div><div id="wWrap"></div>`; renderWanted(); }
  else renderFood();
}
document.querySelectorAll('#tabbar button').forEach(b => b.addEventListener('click', () => {
  state.tab = b.dataset.tab; history.replaceState(null, '', '#' + (state.tab === 'food' ? state.food : state.tab)); render(); window.scrollTo({top:0});
}));
function start() {
  $('#lock').hidden = true; $('#app').hidden = false;
  const h = location.hash.slice(1);
  if (['info','schedule','ticket','wanted','buy'].includes(h)) state.tab = h;
  else if (['meal','cafe','drink','food'].includes(h)) { state.tab = 'food'; if (h !== 'food') state.food = h; }
  render();
  if (wReady()) wFetch().then(() => { if (applyRemoteSched(W.kv) && state.tab === 'schedule') renderSchedule(false); });
}
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
tryRemembered().then(ok => { if (ok) start(); });
})();
