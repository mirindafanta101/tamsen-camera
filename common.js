// ใช้ร่วมกันทั้งแอพและหลังบ้าน: ฐานข้อมูล, ท่าทาง, ฉาก, แบบแต่ง, แม่แบบเริ่มต้น
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- ไอคอนชุดเดียว เส้น 1.8 ---------- */
const PATHS = {
  grid: 'M4 4h7v9H4zM14 4h6v5h-6zM14 12h6v8h-6zM4 16h7v4H4z', camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4z',
  photos: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.500 9h.01', back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.500l4.500 4.500L19 7',
  timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.500 1.500M9 2h6', ratio: 'M4 9V4h5M20 15v5h-5M20 9V4h-5M4 15v5h5', flash: 'M13 3L5 14h6l-1 7 8-11h-6z',
  flip: 'M12 3v18M8.500 7L3 17h5.500zM15.500 7L21 17h-5.500z', body: 'M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7 12q5-3 10 0l-1 5h-1v5H9v-5H8z',
  swap: 'M4 11a8 8 0 0 1 14-5l2 2M20 3v5h-5M20 13a8 8 0 0 1-14 5l-2-2M4 21v-5h5', heart: 'M12 20S4 15 4 9a4.2 4.2 0 0 1 8-2 4.2 4.2 0 0 1 8 2c0 6-8 11-8 11z',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', down: 'M12 4v11M7 11l5 5 5-5M5 20h14', share: 'M12 15V4M8 8l4-4 4 4M6 12H5v8h14v-8h-1',
  sliders: 'M4 7h8M18 7h2M4 17h2M12 17h8M15 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM9 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', undo: 'M9 14L4 9l5-5M4 9h10a5.500 5.500 0 0 1 0 11h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a5.500 5.500 0 0 0 0 11h3', compare: 'M12 3v18M9 6H4v12h5M15 6h5v12h-5', blend: 'M12 13a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM8 20a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM16 20a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9z',
  crop: 'M7 2v15h15M2 7h15v15', next: 'M9 5l7 7-7 7',
  wand: 'M4 20L15 9M13 7l4 4M18 3v4M16 5h4M7 4v3M5.500 5.500h3M19 14v3M17.500 15.500h3', exp: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5',
  con: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v18M12 8h7.500M12 12h9M12 16h7.500', tmp: 'M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0zM12 9v8', sat: 'M12 3q7 8 7 12a7 7 0 0 1-14 0q0-4 7-12z',
  fade: 'M4 6h16M4 10h12M4 14h8M4 18h4', shp: 'M12 4l9 16H3zM12 4v16', vig: 'M4 5h16v14H4zM12 16a5 4 0 1 0 0-8 5 4 0 0 0 0 8z', grn: 'M6 6h.01M12 5h.01M18 7h.01M8 11h.01M15 11h.01M5 16h.01M11 17h.01M18 16h.01M13 21h.01',
  hig: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1.500v2M12 20.500v2M1.500 12h2M20.500 12h2', shd: 'M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10z', wht: 'M5 5h14v14H5zM9 12h6M12 9v6', blk: 'M5 5h14v14H5zM9 12h6', dhz: 'M3 8q4-4 9 0t9 0M3 13q4-4 9 0t9 0M3 18q4-4 9 0t9 0',
  tnt: 'M9 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM15 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', vib: 'M12 3l2.500 6.500L21 12l-6.500 2.500L12 21l-2.500-6.500L3 12l6.500-2.500z', sth: 'M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10zM17 4v4M15 6h4', sta: 'M4 19h16M6 19v-4M11 19v-8M16 19V6', hth: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2', hta: 'M4 19h16M6 19V6M11 19v-8M16 19v-4',
  clr: 'M3 19l6-11 4 7 3-5 5 9z', nr: 'M4 12q2-7 4 0t4 0h8', glw: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', bok: 'M12 12a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM5 20q1-6 7-6t7 6M3 6h1M3 11h1M20 6h1M20 11h1', bks: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', lek: 'M3 3l8 18M3 3l14 13M3 3l18 6', dst: 'M5 5l3 2M14 4v3M18 10l-2 2M7 13q2 0 2 3M15 16l4 3M4 19h2',
  skn: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.500 10h.01M15.500 10h.01M8.500 15q3.500 3 7 0', wtn: 'M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM18 16v4M16 18h4', rsy: 'M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z',
  heal: 'M8 3l13 13-5 5L3 8zM10 10h.01M14 14h.01M10 14h.01M14 10h.01', push: 'M3 12h7M7 8l4 4-4 4M21 12h-7M17 8l-4 4 4 4', eye: 'M2 12q10-14 20 0-10 14-20 0zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', text: 'M5 5h14M12 5v15M9 20h6',
  reset: 'M4 12a8 8 0 1 0 3-6L4 8M4 3v5h5', save: 'M6 3h12v18l-6-5-6 5z', zoom: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L21 21M8 10.500h5M10.500 8v5', level: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4', plus: 'M12 5v14M5 12h14',
};
const icon = (n, c = '') => `<svg class="ico ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`;
const paintIcons = r => $$('[data-i]', r).forEach(e => { e.insertAdjacentHTML('afterbegin', icon(e.dataset.i)); e.removeAttribute('data-i'); });
paintIcons();
// มือถือมองจากด้านข้าง เอียงตามองศาของแม่แบบ
const tiltIcon = p => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(${-p} 8 12)"><path d="M6 4h4v16H6z"/><path d="M13 12h8M18 9l3 3-3 3"/></g></svg>`;
const metaLine = t => `<span class="meta">${tiltIcon(t.pitch)}${shotName(t)} · ${pitchText(t.pitch)}</span>`;
function paintRange(e) {
  const f = v => (v - e.min) / (e.max - e.min) * 100, z = f(clamp(0, +e.min, +e.max)), v = f(+e.value);
  e.style.setProperty('--a', Math.min(z, v) + '%'); e.style.setProperty('--b', Math.max(z, v) + '%');
}
const paintRanges = r => $$('input[type=range]', r).forEach(paintRange);
addEventListener('input', e => { if (e.target.type === 'range') paintRange(e.target); });

const CATS = ['คาเฟ่', 'ถ่ายคน', 'สตรีท', 'ท่องเที่ยว', 'อาหาร', 'แฟชั่น', 'คู่รัก'];
const RATIOS = { '3:4': 400, '9:16': 533, '1:1': 300 }; // ความสูงเมื่อกว้าง 300

/* ---------- ฐานข้อมูลในเบราว์เซอร์ (store "tpl" คือ server จำลอง) ---------- */
const dbp = new Promise((ok, no) => {
  const q = indexedDB.open('tamsen', 1);
  q.onupgradeneeded = () => {
    q.result.createObjectStore('tpl', { keyPath: 'id' });
    q.result.createObjectStore('photo', { keyPath: 'id' });
    q.result.createObjectStore('kv');
  };
  q.onsuccess = () => ok(q.result);
  q.onerror = () => no(q.error);
});
async function tx(store, mode, fn) {
  const db = await dbp;
  return new Promise((ok, no) => {
    const t = db.transaction(store, mode), r = fn(t.objectStore(store));
    t.oncomplete = () => ok(r && r.result);
    t.onerror = t.onabort = () => no(t.error);
  });
}
const DB = {
  all: s => tx(s, 'readonly', o => o.getAll()),
  get: (s, k) => tx(s, 'readonly', o => o.get(k)),
  put: (s, v, k) => tx(s, 'readwrite', o => k === undefined ? o.put(v) : o.put(v, k)),
  del: (s, k) => tx(s, 'readwrite', o => o.delete(k)),
};
const channel = new BroadcastChannel('tamsen');

/* ---------- ท่าทาง: วาดในกรอบกว้าง 100 หัวอยู่ที่ y=0 ยืนเต็มตัวสูง 200 ---------- */
// h=[x,y,r] หัว, t=ลำตัว, l=[จุด, ความหนา, p ขา | s แขน], b=ขอบล่าง
const TORSO = 'M35 38 Q50 32 65 38 L62 70 L64 96 L36 96 L38 70Z';
const LEGS = [['44,96 43,145 42,193', 13, 'p'], ['56,96 57,145 58,193', 13, 'p']];
const POSES = {
  stand: { n: 'ยืนตรง', b: 200, f: [{ h: [50, 15, 13], t: TORSO, l: [...LEGS, ['36,43 29,70 31,98', 9, 's'], ['64,43 71,70 69,98', 9, 's']] }] },
  hip: { n: 'เท้าเอว', b: 200, f: [{ h: [52, 15, 13], t: TORSO, l: [['44,96 40,145 34,193', 13, 'p'], ['56,96 58,145 59,193', 13, 'p'], ['36,43 17,65 37,86', 9, 's'], ['64,43 72,70 70,98', 9, 's']] }] },
  walk: { n: 'เดิน', b: 200, f: [{ h: [53, 15, 13], t: TORSO, l: [['45,96 34,143 14,186', 13, 'p'], ['55,96 69,140 76,193', 13, 'p'], ['36,43 24,68 34,92', 9, 's'], ['64,43 77,66 86,86', 9, 's']] }] },
  sit: { n: 'นั่งเก้าอี้', b: 156, f: [{ h: [40, 15, 13], t: 'M27 38 Q40 32 53 38 L52 70 L54 98 L26 98 L28 70Z', l: [['36,98 78,100 76,148', 13, 'p'], ['44,96 88,96 92,146', 13, 'p'], ['50,43 60,68 80,82', 9, 's'], ['30,43 27,70 50,88', 9, 's']] }] },
  chin: { n: 'มือแตะคาง', b: 200, f: [{ h: [50, 15, 13], t: TORSO, l: [...LEGS, ['36,43 30,72 58,80', 9, 's'], ['65,43 78,70 60,31', 9, 's']] }] },
  arms: { n: 'ยกแขน', b: 200, f: [{ h: [50, 15, 13], t: TORSO, l: [...LEGS, ['36,42 16,24 10,-4', 9, 's'], ['64,42 84,24 90,-4', 9, 's']] }] },
  couple: { n: 'คู่กัน', b: 200, f: [
    { h: [27, 15, 13], t: 'M12 38 Q27 32 42 38 L39 70 L41 96 L13 96 L15 70Z', l: [['21,96 20,145 19,193', 13, 'p'], ['33,96 34,145 35,193', 13, 'p'], ['13,43 6,70 8,98', 9, 's'], ['41,43 48,72 52,98', 9, 's']] },
    { h: [73, 27, 12], t: 'M60 49 Q73 43 86 49 L83 78 L87 104 L59 104 L63 78Z', l: [['67,104 67,150 66,193', 12, 'p'], ['79,104 79,150 80,193', 12, 'p'], ['85,53 92,78 90,104', 8, 's'], ['61,53 54,78 52,98', 8, 's']] }] },
  plate: { n: 'จานอาหาร', b: 100, f: [{ plate: 1 }] },
};
function figShape(pose, extra) {
  return POSES[pose].f.map(f => f.plate
    ? `<circle cx="50" cy="50" r="${48 + extra / 2}"/>`
    : `<path d="${f.t}" stroke-width="${4 + extra}"/><circle cx="${f.h[0]}" cy="${f.h[1]}" r="${f.h[2] + extra / 2}"/><path d="M${f.h[0]} ${f.h[1]}V${f.h[1] + 24}" stroke-width="${9 + extra}"/>`
      + f.l.map(l => `<polyline points="${l[0]}" fill="none" stroke-width="${l[1] + extra}"/>`).join('')).join('');
}
function figPlace(t, H) {
  const s = t.h / 100 * H / 200, x = t.x * 3, y = t.y / 100 * H;
  return { s, y, b: y + POSES[t.pose].b * s, tf: `translate(${x + (t.flip ? 50 : -50) * s} ${y}) scale(${t.flip ? -s : s} ${s})` };
}
const LOOKS = [['#e8452c', '#23303f', '#2b1a14'], ['#f6f1e7', '#5b7a9a', '#15110f'], ['#f2b632', '#3a3330', '#4a2a1a'], ['#2f7f73', '#e9dcc6', '#1d1614'], ['#d98aa0', '#f4efe8', '#33201a']];
function figFill(t, H) {
  const p = figPlace(t, H), n = [...t.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const body = POSES[t.pose].f.map((f, i) => {
    if (f.plate) return `<circle cx="53" cy="55" r="48" fill="#0003"/><circle cx="50" cy="50" r="48" fill="#fbf8f2"/><circle cx="50" cy="50" r="36" fill="#efe8da"/><path d="M22 46Q30 22 54 24T79 52Q74 78 48 77T22 46" fill="#e9a23b"/><path d="M34 44q14-14 30 2t-8 20-22-22" fill="#d5562c"/><g fill="#4d8a3a"><circle cx="38" cy="60" r="6"/><circle cx="62" cy="38" r="5"/><circle cx="60" cy="64" r="4"/></g>`;
    const c = LOOKS[(n + i * 2) % LOOKS.length], [x, y, r] = f.h;
    const L = k => f.l.filter(l => l[2] === k).map(l => `<polyline points="${l[0]}" fill="none" stroke="${k === 'p' ? c[1] : '#e3a883'}" stroke-width="${l[1]}"/>`).join('');
    return `<circle cx="${x}" cy="${y - 1}" r="${r + 2}" fill="${c[2]}"/><path d="M${x - r} ${y}q-3 16 1 25h${r * 2 - 2}q4-9 1-25z" fill="${c[2]}"/>${L('p')}<path d="M${x} ${y}V${y + 24}" stroke="#d6966f" stroke-width="9"/><path d="${f.t}" fill="${c[0]}" stroke="${c[0]}" stroke-width="4"/>${L('s')}<ellipse cx="${x}" cy="${y + 2}" rx="${r - 2.5}" ry="${r - 1}" fill="#ecb692"/><path d="M${x - r + 1} ${y - 1}q${r - 1}-15 ${r * 2 - 2} 0q-${r - 1}-7-${r * 2 - 2} 0" fill="${c[2]}"/>`;
  }).join('');
  return `<g transform="${p.tf}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
}
let maskN = 0;
function guideSVG(t, H) {
  const p = figPlace(t, H), id = 'm' + ++maskN, id2 = id + 'b', food = t.pose === 'plate';
  const g = (c, e) => `<g fill="${c}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round">${figShape(t.pose, e)}</g>`;
  const mark = (y, s) => y < 6 || y > H - 4 ? '' : `<path d="M12 ${y}H288" stroke="currentColor" stroke-width="1" stroke-dasharray="4 5" opacity=".75"/><text x="14" y="${y - 5}" font-size="12" font-weight="600" fill="currentColor" stroke="#141010" stroke-opacity=".7" stroke-width="2.5" paint-order="stroke">${s}</text>`;
  return `<mask id="${id2}" maskUnits="userSpaceOnUse" x="-400" y="-400" width="900" height="1000">${g('#fff', 10 / p.s)}${g('#000', 5 / p.s)}</mask><mask id="${id}" maskUnits="userSpaceOnUse" x="-400" y="-400" width="900" height="1000">${g('#fff', 5 / p.s)}<g stroke-linecap="round" stroke-linejoin="round" fill="#000" stroke="#000">${figShape(t.pose, 0)}</g></mask>
  <g transform="${p.tf}"><g opacity=".13" fill="currentColor" stroke="none">${POSES[t.pose].f.map(f => f.plate ? '<circle cx="50" cy="50" r="48"/>' : `<path d="${f.t}"/><circle cx="${f.h[0]}" cy="${f.h[1]}" r="${f.h[2]}"/>`).join('')}</g><rect x="-400" y="-400" width="900" height="1000" fill="#141010" opacity=".5" mask="url(#${id2})"/><rect x="-400" y="-400" width="900" height="1000" fill="currentColor" mask="url(#${id})"/></g>
  ${mark(p.y, food ? 'ขอบบน' : 'หัว')}${mark(p.b, food ? 'ขอบล่าง' : 'เท้า')}`;
}

/* ---------- ฉากหลังของภาพตัวอย่าง (ภาพวาด ไม่มีลิขสิทธิ์คนอื่น) ---------- */
function sceneBG(t, H) {
  const y = clamp(.64 + t.pitch * .007, .12, .92) * H, R = (x, a, w, h, c) => `<rect x="${x}" y="${a}" width="${w}" height="${h}" fill="${c}"/>`;
  switch (t.cat) {
    case 'คาเฟ่': return R(0, 0, 300, H, '#d9b58c') + R(0, y, 300, H, '#8a5a3b') + R(168, y - 210, 106, 150, '#f8ecd2') + R(218, y - 210, 5, 150, '#8a5a3b') + R(168, y - 138, 106, 5, '#8a5a3b') + `<path d="M168 ${y - 60}l-90 ${H - y + 60}h150l46-${H - y + 60}z" fill="#ffe9bd" opacity=".25"/><path d="M60 0V${y - 190}" stroke="#4a3022" stroke-width="3"/><path d="M34 ${y - 162}q26-54 52 0z" fill="#2f6b5e"/>` + R(0, y - 6, 300, 6, '#6b4329') + `<path d="M8 ${y}v-34h34v34z" fill="#b8492e"/><path d="M25 ${y - 34}q-30-20-18-50q14 14 18 50q0-44 22-56q6 34-22 56" fill="#3f7a4c"/>`;
    case 'ถ่ายคน': return R(0, 0, 300, H, '#b7c3b4') + `<circle cx="215" cy="${H * .32}" r="150" fill="#cdd6c8"/><circle cx="60" cy="${H * .8}" r="120" fill="#9dae9d"/>`;
    case 'สตรีท': return R(0, 0, 300, H, '#f3c9a5') + R(0, y - 230, 74, 230, '#7d5a63') + R(74, y - 160, 60, 160, '#a87870') + R(196, y - 190, 52, 190, '#96696c') + R(236, y - 290, 64, 290, '#694a58') + [0, 1, 2, 3].map(i => R(12, y - 210 + i * 44, 18, 26, '#f9dc9a') + R(44, y - 210 + i * 44, 18, 26, '#8e6a70') + R(256, y - 260 + i * 52, 26, 30, i % 2 ? '#f9dc9a' : '#7f5c68')).join('') + R(0, y, 300, H, '#5a4b52') + `<path d="M150 ${y}L90 ${H}h120z" fill="#6c5b61"/><path d="M150 ${y + 8}L146 ${H}h8z" fill="#f3d9b0"/>`;
    case 'ท่องเที่ยว': return R(0, 0, 300, H, '#8fd0de') + `<circle cx="232" cy="${H * .16}" r="24" fill="#fff3c9"/><path d="M0 ${y - 40}L70 ${y - 130}L128 ${y - 60}L190 ${y - 150}L300 ${y - 34}V${y}H0z" fill="#5d97a3"/><path d="M190 ${y - 150}l-22 32 16-5 10 8 12-9 12 2z" fill="#fff"/>` + R(0, y - 34, 300, 60, '#2d8c9c') + `<path d="M0 ${y + 16}Q90 ${y - 8} 180 ${y + 14}T300 ${y + 8}V${H}H0z" fill="#f0d8a4"/>`;
    case 'อาหาร': return R(0, 0, 300, H, '#7a4e33') + [1, 2, 3, 4].map(i => R(i * 60, 0, 2, H, '#5f3a25')).join('') + `<path d="M-20 ${H * .1}L120-30L330 ${H * .5}L260 ${H * .75}z" fill="#e7e0d2" opacity=".85"/><path d="M262 ${H * .55}v130M274 ${H * .55}v130" stroke="#d8d3cb" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="${H * .12}" r="30" fill="#fff"/><circle cx="40" cy="${H * .12}" r="22" fill="#4b2817"/>`;
    case 'แฟชั่น': return R(0, 0, 300, H, '#d5402b') + `<path d="M0 ${y + 30}Q150 ${y - 10} 300 ${y + 30}V${H}H0z" fill="#b93220"/><path d="M210 0L300 0V${H * .7}z" fill="#e65a42"/>`;
    default: return R(0, 0, 300, H * .5, '#e87f6a') + R(0, H * .28, 300, H, '#f4a97c') + R(0, H * .44, 300, H, '#f9cf97') + `<circle cx="150" cy="${y - 26}" r="42" fill="#fff0c4"/>` + R(0, y, 300, H, '#7c5a78') + `<path d="M96 ${y + 14}h108M112 ${y + 28}h76M126 ${y + 42}h48" stroke="#fbd9a3" stroke-width="5" stroke-linecap="round"/>`;
  }
}
function tplSVG(t, { guide = false, person = true } = {}) {
  const H = RATIOS[t.ratio];
  const pic = t.img ? `<image href="${esc(t.img)}" width="300" height="${H}" preserveAspectRatio="xMidYMid slice"/>` : sceneBG(t, H) + (person ? figFill(t, H) : '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 ${H}" preserveAspectRatio="xMidYMid slice">${pic}${guide ? `<g color="#fff">${guideSVG(t, H)}</g>` : ''}</svg>`;
}
const angleName = p => p <= -60 ? 'มุมจากด้านบน' : p < -7 ? 'มุมสูง' : p > 7 ? 'มุมต่ำ' : 'ระดับสายตา';
const shotName = t => t.pose === 'plate' ? 'วัตถุ' : t.h > 190 ? 'ใบหน้า' : t.h > 100 ? 'ครึ่งตัว' : 'เต็มตัว';
const pitchText = p => p === 0 ? 'ตั้งตรง 0°' : (p > 0 ? 'เงย ' : 'ก้ม ') + Math.abs(p) + '°';

/* ---------- แม่แบบเริ่มต้น ---------- */
// ชื่อ, แนว, ท่า, x%, y%, สูง%, ก้ม/เงย, สัดส่วน, แบบแต่ง, กลับด้าน, คำแนะนำ
const SEED = [
  ['นั่งริมหน้าต่าง', 'คาเฟ่', 'sit', 38, 30, 78, 0, '3:4', 'warmcafe', 0, 'ให้แสงหน้าต่างส่องเข้าด้านหน้าของคน'],
  ['มือแตะคาง', 'คาเฟ่', 'chin', 45, 20, 150, -5, '3:4', 'softskin', 0, 'วางข้อศอกบนโต๊ะ แล้วมองออกนอกกล้อง'],
  ['ยืนหน้าร้าน', 'คาเฟ่', 'hip', 34, 22, 70, 0, '9:16', 'warmcafe', 0, 'ถอยให้เห็นหน้าร้านด้านบน'],
  ['ใบหน้าเต็มเฟรม', 'ถ่ายคน', 'stand', 50, 18, 290, 0, '3:4', 'softskin', 0, 'โฟกัสที่ดวงตา'],
  ['ครึ่งตัวเยื้องซ้าย', 'ถ่ายคน', 'stand', 36, 18, 145, 0, '3:4', 'clean', 0, 'เว้นที่ว่างด้านที่คนหันหน้าไป'],
  ['มองลงมุมสูง', 'ถ่ายคน', 'chin', 52, 16, 200, -20, '1:1', 'softskin', 1, 'ยกกล้องเหนือสายตา แล้วให้คนเงยหน้ามอง'],
  ['เดินกลางถนน', 'สตรีท', 'walk', 50, 26, 62, 0, '9:16', 'city', 0, 'กดถ่ายรัวตอนก้าวเท้า และระวังรถ'],
  ['มุมต่ำขายาว', 'สตรีท', 'hip', 56, 20, 74, 15, '3:4', 'mag', 1, 'ย่อตัวให้กล้องอยู่ราวหัวเข่า'],
  ['ขาวดำริมกำแพง', 'สตรีท', 'stand', 30, 22, 72, 0, '3:4', 'mono', 0, 'หากำแพงเรียบที่มีเงาตกกระทบ'],
  ['คนเล็กวิวใหญ่', 'ท่องเที่ยว', 'stand', 33, 52, 36, 0, '3:4', 'sea', 0, 'ให้วิวกินพื้นที่สองในสามของภาพ'],
  ['ยกแขนรับลม', 'ท่องเที่ยว', 'arms', 50, 30, 60, 10, '9:16', 'sea', 0, 'ถ่ายจากด้านหลังก็ได้อารมณ์'],
  ['เดินริมหาด', 'ท่องเที่ยว', 'walk', 64, 34, 56, 0, '3:4', 'sunset', 1, 'ให้เส้นขอบฟ้าตรง'],
  ['จานเต็มจากด้านบน', 'อาหาร', 'plate', 50, 24, 104, -90, '3:4', 'tasty', 0, 'ถือกล้องขนานกับโต๊ะ'],
  ['จานเยื้องมุม', 'อาหาร', 'plate', 36, 34, 120, -90, '1:1', 'tasty', 0, 'วางช้อนส้อมในที่ว่างด้านขวา'],
  ['มุม 45 องศา', 'อาหาร', 'plate', 50, 34, 100, -45, '3:4', 'warmcafe', 0, 'มุมเดียวกับที่ตาเห็นตอนนั่งกิน'],
  ['เต็มตัวฉากสี', 'แฟชั่น', 'hip', 50, 12, 80, 5, '3:4', 'mag', 0, 'เหลือที่ใต้เท้าเล็กน้อย'],
  ['ก้าวเดินแฟชั่น', 'แฟชั่น', 'walk', 48, 16, 72, 10, '9:16', 'mag', 0, 'ให้คนเดินเข้าหากล้อง'],
  ['ครึ่งตัวโชว์เสื้อ', 'แฟชั่น', 'hip', 52, 12, 150, 0, '3:4', 'clean', 1, 'ให้เอวอยู่ใกล้ขอบล่างของภาพ'],
  ['คู่กันยามเย็น', 'คู่รัก', 'couple', 50, 26, 64, 0, '3:4', 'sunset', 0, 'ให้ดวงอาทิตย์อยู่ระหว่างสองคน'],
  ['ครึ่งตัวคู่กัน', 'คู่รัก', 'couple', 50, 20, 135, 0, '1:1', 'film', 0, 'ให้หัวชิดกันมากกว่าที่คิด'],
];
// ข้อมูลที่บันทึกไว้ก่อนเปลี่ยนชื่อแนว ให้ใช้ชื่อใหม่ด้วย
async function renameCat(from, to) {
  for (const store of ['tpl', 'photo']) for (const x of await DB.all(store)) if (x.cat === from) await DB.put(store, { ...x, cat: to });
}
async function ensureSeed() {
  await renameCat('พอร์ตเทรต', 'ถ่ายคน');
  if (await DB.get('kv', 'seeded')) return;
  const base = Date.now();
  for (const [i, s] of SEED.entries()) {
    const [name, cat, pose, x, y, h, pitch, ratio, preset, flip, tip] = s;
    await DB.put('tpl', { id: 'seed-' + String(i + 1).padStart(2, '0'), name, cat, pose, x, y, h, pitch, ratio, preset, flip: !!flip, tip, status: 'pub', at: base - i * 1000 });
  }
  await DB.put('kv', 1, 'seeded');
}
const ORDER = (a, b) => b.at - a.at;

/* ---------- ประมวลผลภาพ (ทำในเครื่องทั้งหมด) ---------- */
const loadImg = src => new Promise((ok, no) => {
  const i = new Image(), u = src instanceof Blob ? URL.createObjectURL(src) : src;
  i.onload = () => { if (u !== src) URL.revokeObjectURL(u); ok(i); };
  i.onerror = () => { if (u !== src) URL.revokeObjectURL(u); no(new Error('เปิดรูปไม่ได้')); };
  i.src = u;
});
const toBlob = (cv, q = .93) => new Promise(ok => cv.toBlob(ok, 'image/jpeg', q));

/* ---------- กล่องยืนยันและข้อความแจ้ง ---------- */
function ask(text, yes, no = 'ยกเลิก') {
  return new Promise(ok => {
    const d = document.createElement('dialog');
    d.className = 'ask';
    d.innerHTML = `<p>${esc(text)}</p><div class="row"><button class="btn" value="0">${esc(no)}</button><button class="btn main" value="1">${esc(yes)}</button></div>`;
    d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); };
    d.onclose = () => { d.remove(); ok(d.returnValue === '1'); };
    document.body.append(d); d.showModal();
  });
}
let toastT;
function toast(s) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = s; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400);
}
