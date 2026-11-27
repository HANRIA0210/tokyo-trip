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
const state = {tab:'info', day:{cafe:null, meal:null, drink:null}, sDay:null, tCat:'all'};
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
const TITLES = {cafe:['CAFE','카페 · 디저트'], meal:['FOOD','식사'], drink:['NIGHT & DRINK','술 · 밤']};

function renderList(key) {
  const [eb, h] = TITLES[key];
  let html = `<div class="page-head"><div class="eyebrow">${eb}</div><h2>${h}</h2></div>`;
  html += chips(key, DATA[key]) + renderDays(DATA[key], state.day[key]);
  view.innerHTML = html; bindChips(key);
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
function renderSchedule() {
  const S = DATA.info.schedule;
  if (state.sDay === null) state.sDay = todayDay() || 'DAY 1';
  const cur = S.find(x => x.day === state.sDay) || S[0];
  view.innerHTML = `
    <div class="page-head"><div class="eyebrow">SCHEDULE</div><h2>여행 일정</h2></div>
    <div class="chips">${S.map(x => `<button class="chip ${x.day === cur.day ? 'on' : ''}" data-s="${esc(x.day)}">${esc(x.day)}<small>${esc(x.date)}</small></button>`).join('')}</div>
    <div class="sch-hero c-${cur.color} fade-in"><span class="day-tag">${esc(cur.day)}</span><h3>${esc(cur.title)}</h3><p>${esc(cur.date)}${todayDay() === cur.day ? ' · 오늘' : ''}</p>
      <div class="deco"><span class="w"></span><i><b></b><b></b></i></div></div>
    <ol class="sch fade-in">${cur.items.map(([t, h, d]) => `<li><time>${esc(t)}</time><div><strong>${esc(h)}</strong>${d ? `<span>${esc(d)}</span>` : ''}</div></li>`).join('')}</ol>
    <div class="section-title"><h3>${esc(cur.day)} 동선 지도</h3></div>
    <div class="route-card fade-in">
      <div id="routeMap" class="route-map"><div class="map-loading">지도 불러오는 중…</div></div>
      <div class="route-days">${S.map(x => `<button class="${x.day === cur.day ? 'on' : ''}" data-s="${esc(x.day)}">${esc(x.day.replace('DAY ', 'day'))}</button>`).join('')}</div>
      <div class="stops">${(cur.route || []).map((p, i) => `
        <button class="stop" data-i="${i}"><span class="num c-${['pink','yellow','mint','blue'][i % 4]}">${i + 1}</span><span class="st"><strong>${esc(p.name)}</strong><small>${esc(p.t)}</small></span>
          <a class="go" href="${mapUrl(p.q)}" target="_blank" rel="noopener" aria-label="구글 지도">${ICON.arrow}</a></button>`).join('')}</div>
    </div>`;
  view.querySelectorAll('.route-days button').forEach(b => b.onclick = () => { state.sDay = b.dataset.s; renderSchedule(); setTimeout(() => $('#routeMap')?.scrollIntoView({block:'center'}), 60); });
  drawRoute(cur.route || []);
  view.querySelectorAll('.chip[data-s]').forEach(b => b.onclick = () => { state.sDay = b.dataset.s; renderSchedule(); window.scrollTo({top:0}); });
}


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
  const el = $('#routeMap'); if (!el || !route.length) return;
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
    .addTo(map).bindPopup(`<b>${esc(p.name)}</b><br><span>${esc(p.t)}</span><br><a href="${mapUrl(p.q)}" target="_blank" rel="noopener">구글 지도 열기 →</a>`));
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
    const r = indexedDB.open('tokyo2026', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('tickets', {keyPath:'id', autoIncrement:true});
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('tickets', mode); const st = t.objectStore('tickets');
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

/* ---------------- 라우팅 ---------------- */
function render() {
  document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
  if (state.tab === 'info') renderInfo();
  else if (state.tab === 'schedule') renderSchedule();
  else if (state.tab === 'ticket') renderTickets();
  else renderList(state.tab);
}
document.querySelectorAll('#tabbar button').forEach(b => b.addEventListener('click', () => {
  state.tab = b.dataset.tab; history.replaceState(null, '', '#' + state.tab); render(); window.scrollTo({top:0});
}));
function start() {
  $('#lock').hidden = true; $('#app').hidden = false;
  const h = location.hash.slice(1); if (['info','schedule','cafe','meal','drink','ticket'].includes(h)) state.tab = h;
  render();
}
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
tryRemembered().then(ok => { if (ok) start(); });
})();
