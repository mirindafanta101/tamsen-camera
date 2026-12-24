// แอพฝั่งผู้ใช้: ตัวอย่าง → กล้อง → คลังภาพ → แต่งภาพ
let tpls = [], cur = null, cat = 'ทั้งหมด', view = 'home';

/* ---------- เปลี่ยนหน้า ---------- */
function show(v) {
  if (view === 'cam' && v !== 'cam') stopCam();
  view = v;
  $$('.view').forEach(e => e.hidden = e.id !== 'v-' + v);
  $('#tabs').hidden = !['home', 'gal'].includes(v);
  $$('#tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.v === v ? 'page' : 'false'));
  if (document.activeElement !== document.body) $('#v-' + v + ' h1')?.focus({ preventScroll: true });
  if (v === 'cam') startCam();
  if (v === 'gal') drawGal();
}
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.v); };

/* ---------- ตัวอย่าง ---------- */
async function pull() { // ดึงแม่แบบที่เผยแพร่จาก "server"
  tpls = (await DB.all('tpl')).filter(t => t.status === 'pub').sort(ORDER);
  if (cur && !tpls.some(t => t.id === cur.id) || !cur) cur = tpls[0] ? { ...tpls[0] } : null;
  drawHome();
  if (view === 'cam') drawGuide();
}
channel.onmessage = pull;
const ART = '<svg class="art" viewBox="0 0 150 120" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 34V10h24M116 10h24v24M140 86v24h-24M34 110H10V86"/><circle cx="75" cy="38" r="13"/><path d="M52 96V78q0-18 23-18t23 18v18" stroke-dasharray="1 9"/></svg>';
function drawHome() {
  const cats = ['ทั้งหมด', ...CATS.filter(c => tpls.some(t => t.cat === c))];
  if (!cats.includes(cat)) cat = 'ทั้งหมด';
  $('#cats').innerHTML = cats.map(c => `<button aria-pressed="${c === cat}" data-c="${c}">${c}</button>`).join('');
  const l = tpls.filter(t => cat === 'ทั้งหมด' || t.cat === cat);
  const n = new Date(), top = l[(n.getDate() + n.getMonth() * 31) % (l.length || 1)]; // แบบเด่นเปลี่ยนทุกวัน
  $('#lead').innerHTML = top ? `<article class="lead" data-id="${esc(top.id)}"><button class="pic1" aria-label="ดูรายละเอียด ${esc(top.name)}">${tplSVG(top, { guide: true })}</button><div><h2>${esc(top.name)}</h2><p>${esc(top.tip)}</p>${metaLine(top)}<button class="btn go">ถ่ายแบบนี้</button></div></article>` : `<div class="empty">${ART}<b>ยังไม่มีตัวอย่าง</b>ตัวอย่างใหม่จะขึ้นที่นี่เองเมื่อมีการเผยแพร่</div>`;
  const cols = [[], []], tall = [0, 0];
  for (const t of l) if (t !== top) { const i = tall[0] <= tall[1] ? 0 : 1; cols[i].push(t); tall[i] += RATIOS[t.ratio] + 110; }
  $('#cards').innerHTML = cols.map(c => `<div class="col">${c.map(t => `<button class="card" data-id="${esc(t.id)}">${tplSVG(t)}<b>${esc(t.name)}</b>${metaLine(t)}</button>`).join('')}</div>`).join('');
}
$('#cats').onclick = e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.c; drawHome(); } };
$('#lead').onclick = e => {
  const a = e.target.closest('.lead'); if (!a) return;
  const t = tpls.find(x => x.id === a.dataset.id);
  if (e.target.closest('.go')) { cur = { ...t }; show('cam'); } else if (e.target.closest('.pic1')) openSheet(t);
};
$('#cards').onclick = e => { const b = e.target.closest('.card'); if (b) openSheet(tpls.find(t => t.id === b.dataset.id)); };
function openSheet(t, fromCam) {
  const d = $('#sheet'); let g = true;
  d.innerHTML = `<button class="x" aria-label="ปิด">${icon('close')}</button><div class="big"></div><h2 id="shName">${esc(t.name)}</h2><p>${esc(t.tip)}</p>
    <dl><div><dt>มุมกล้อง</dt><dd>${angleName(t.pitch)}</dd></div><div><dt>องศา</dt><dd>${pitchText(t.pitch)}</dd></div><div><dt>ระยะ</dt><dd>${shotName(t)}</dd></div><div><dt>แบบแต่งที่เข้ากัน</dt><dd>${presetName(t.preset)}</dd></div></dl>
    <div class="row"><button class="btn" id="shG">ซ่อนเส้น</button><button class="btn main" id="shGo">${fromCam ? 'กลับไปถ่าย' : 'ถ่ายตามแบบนี้'}</button></div>`;
  const paint = () => { $('.big', d).innerHTML = tplSVG(t, { guide: g }); $('#shG').textContent = g ? 'ซ่อนเส้น' : 'ดูเส้น'; };
  paint();
  $('.x', d).onclick = () => d.close();
  $('#shG').onclick = () => { g = !g; paint(); };
  $('#shGo').onclick = () => { d.close(); if (!fromCam) { cur = { ...t }; show('cam'); } };
  d.showModal();
}
$('#sheet').onclick = e => { if (e.target.id === 'sheet') e.target.close(); };

/* ---------- กล้อง ---------- */
let stream = null, facing = 'environment', simOn = false, simImg = null, zoom = 1, timer = 0, busy = false, camRun = 0;
const V = $('#video'), S = $('#sim');
async function startCam() {
  const run = ++camRun;
  stopStream();
  drawGuide(); listenTilt();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw 0;
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } } });
    if (run !== camRun || view !== 'cam') return s.getTracks().forEach(t => t.stop());
    stream = s; V.srcObject = s; setSim(false);
    $('#torchBtn').hidden = !s.getVideoTracks()[0].getCapabilities?.().torch;
    V.play().catch(() => {});
  } catch {
    if (run !== camRun) return;
    setSim(true); toast('เปิดกล้องไม่ได้ จึงใช้ภาพจำลองแทน');
  }
  applyZoom();
}
function stopStream() { stream?.getTracks().forEach(t => t.stop()); stream = null; V.srcObject = null; $('#torchBtn').hidden = true; $('#torchBtn').setAttribute('aria-pressed', false); }
function stopCam() { camRun++; stopStream(); }
function setSim(on) { simOn = on; V.hidden = on; S.hidden = !on; $('#simTag').hidden = !on; if (on) paintSim(); }
async function paintSim() {
  if (!cur) return;
  const H = RATIOS[cur.ratio], svg = tplSVG(cur).replace('<svg ', `<svg width="1200" height="${H * 4}" `);
  const im = await loadImg(new Blob([svg], { type: 'image/svg+xml' }));
  simImg = im; S.width = 1200; S.height = H * 4;
  S.getContext('2d').drawImage(im, 0, 0, 1200, H * 4);
}
function applyZoom() {
  $('#zoom').innerHTML = [1, 2, 3].map(z => `<button data-z="${z}" aria-label="ซูม ${z} เท่า" aria-pressed="${z === zoom}">${z}x</button>`).join('');
  V.style.transform = `scale(${(facing === 'user' ? -1 : 1) * zoom},${zoom})`;
  S.style.transform = `scale(${zoom})`;
}
function fit() {
  if (view !== 'cam' || !cur) return;
  const st = $('#stage'), r = 300 / RATIOS[cur.ratio], w = Math.min(st.clientWidth, (st.clientHeight - 8) * r);
  $('#finder').style.width = w + 'px'; $('#finder').style.height = w / r + 'px';
}
const stageRO = new ResizeObserver(fit); stageRO.observe($('#stage'));
function drawGuide() {
  if (!cur) { $('#strip').innerHTML = ''; $('#overlay').innerHTML = ''; return; }
  const H = RATIOS[cur.ratio];
  $('#overlay').setAttribute('viewBox', `0 0 300 ${H}`);
  $('#overlay').innerHTML = guideSVG(cur, H);
  $('#ratioBtn span').textContent = cur.ratio; $('#ratioBtn').setAttribute('aria-label', 'สัดส่วนภาพ ' + cur.ratio);
  $('#strip').innerHTML = tpls.filter(t => t.cat === cur.cat).map(t => `<button data-id="${esc(t.id)}" aria-label="${esc(t.name)}${t.id === cur.id ? ' แตะเพื่อดูภาพใหญ่' : ''}" aria-pressed="${t.id === cur.id}">${tplSVG(t)}${t.id === cur.id ? icon('ratio') : ''}</button>`).join('');
  fit(); drawTilt();
  if (simOn) paintSim();
}
$('#strip').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.id === cur.id) openSheet(cur, true); else if (b) { cur = { ...tpls.find(t => t.id === b.dataset.id) }; drawGuide(); toast(cur.name); } };
$('#camBack').onclick = () => show('home');
$('#last').onclick = () => show('gal');
$('#swap').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; startCam(); };
$('#ratioBtn').onclick = () => { if (!cur) return; const k = Object.keys(RATIOS); cur.ratio = k[(k.indexOf(cur.ratio) + 1) % k.length]; drawGuide(); };
$('#flipGuide').onclick = () => { if (!cur) return; cur.flip = !cur.flip; cur.x = 100 - cur.x; drawGuide(); };
$('#guideBtn').onclick = e => { const off = $('#finder').classList.toggle('off'); e.currentTarget.setAttribute('aria-pressed', !off); };
$('#timerBtn').onclick = e => { timer = { 0: 3, 3: 10, 10: 0 }[timer]; const s = timer ? timer + ' วิ' : 'ปิด'; $('span', e.currentTarget).textContent = s; e.currentTarget.setAttribute('aria-label', 'ตั้งเวลาถ่าย: ' + s); };
$('#torchBtn').onclick = async e => {
  const b = e.currentTarget, on = b.getAttribute('aria-pressed') !== 'true';
  try { await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on }] }); b.setAttribute('aria-pressed', on); } catch { toast('เครื่องนี้เปิดไฟแฟลชไม่ได้'); }
};
$('#zoom').onclick = e => { const b = e.target.closest('button'); if (b) { zoom = +b.dataset.z; applyZoom(); $(`#zoom [data-z="${zoom}"]`).focus(); } };

/* ---------- เซ็นเซอร์เอียง ---------- */
let roll = 6, pitch = -10, real = false, listening = false, wasOk = false;
function onTilt(e) {
  if (e.beta == null) return;
  if (!real) { real = true; $('#tilt').hidden = true; }
  const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
  const ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b), uz = Math.cos(b) * Math.cos(g); // ทิศ "ขึ้น" ในแกนเครื่อง
  const so = -(screen.orientation?.angle || 0);
  let r = Math.atan2(-ux, uy) * 180 / Math.PI - so;
  r = ((r + 540) % 360) - 180;
  const p = Math.asin(clamp(facing === 'user' ? uz : -uz, -1, 1)) * 180 / Math.PI;
  roll += (r - roll) * .3; pitch += (p - pitch) * .3;
  drawTilt();
}
async function listenTilt() {
  if (listening) return;
  listening = true;
  try { if (window.DeviceOrientationEvent?.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch { listening = false; }
  addEventListener('deviceorientation', onTilt);
  setTimeout(() => { if (!real) $('#tilt').hidden = false; }, 900);
}
$('#tRoll').oninput = e => { roll = +e.target.value; drawTilt(); };
$('#tPitch').oninput = e => { pitch = +e.target.value; drawTilt(); };
function drawTilt() {
  paintRanges($('#tilt'));
  if (!cur || view !== 'cam') return;
  const steep = Math.abs(cur.pitch) > 65, dr = steep ? 0 : roll, dp = cur.pitch - pitch;
  const okR = Math.abs(dr) <= 2, okP = Math.abs(dp) <= 4, ok = okR && okP;
  $('#level').style.display = steep ? 'none' : '';
  $('#level .mov').style.transform = `rotate(${-roll}deg)`;
  const pos = p => clamp((60 - p) / 150 * 100, 0, 100) + '%';
  $('#gTarget').style.top = pos(cur.pitch); $('#gNow').style.top = pos(pitch);
  $('#hint span').textContent = !okP ? `${dp > 0 ? 'เงย' : 'ก้ม'}กล้องอีก ${Math.round(Math.abs(dp))}°` : !okR ? `หมุนกล้องไปทาง${dr > 0 ? 'ซ้าย' : 'ขวา'} ${Math.round(Math.abs(dr))}°` : 'องศาตรงแล้ว จัดคนให้พอดีเส้น';
  $('#finder').classList.toggle('ok', ok);
  if (ok && !wasOk && real) navigator.vibrate?.(40);
  wasOk = ok;
}

/* ---------- ถ่าย ---------- */
$('#shutter').onclick = async () => {
  if (busy || !cur) return;
  busy = true;
  try {
    for (let n = timer; n > 0 && view === 'cam'; n--) { $('#count').hidden = false; $('#count').textContent = n; await new Promise(r => setTimeout(r, 1000)); }
    $('#count').hidden = true;
    if (view === 'cam') await snap();
  } catch (e) { toast(e.name === 'QuotaExceededError' ? 'พื้นที่เก็บภาพเต็ม' : 'ถ่ายไม่สำเร็จ ลองอีกครั้ง'); }
  $('#count').hidden = true; busy = false;
};
async function snap() {
  const src = simOn ? simImg : V, w = simOn ? src?.naturalWidth : V.videoWidth, h = simOn ? src?.naturalHeight : V.videoHeight;
  if (!w) return toast('กล้องยังไม่พร้อม รอสักครู่');
  const r = 300 / RATIOS[cur.ratio];
  let cw = w, ch = h; if (w / h > r) cw = h * r; else ch = w / r;
  cw /= zoom; ch /= zoom;
  const cv = document.createElement('canvas'); cv.width = Math.round(cw); cv.height = Math.round(ch);
  const g = cv.getContext('2d');
  if (!simOn && facing === 'user') { g.translate(cv.width, 0); g.scale(-1, 1); }
  g.drawImage(src, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, cv.width, cv.height);
  const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  const p = { id: crypto.randomUUID(), at: Date.now(), blob: await toBlob(cv), thumb: thumbOf(cv), tpl: cur.name, cat: cur.cat, preset: cur.preset, tone: cur.tone || null, fav: false, edit: null, out: null };
  await DB.put('photo', p);
  fly(p.thumb); setLast(p.thumb);
  toast('เก็บเข้าคลังแล้ว');
}
// ภาพที่ถ่ายบินลงปุ่มคลัง ให้รู้ว่าเก็บไว้ที่ไหน
function fly(src) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const a = $('#finder').getBoundingClientRect(), b = $('#last').getBoundingClientRect(), i = new Image();
  i.className = 'fly'; i.src = src; i.alt = '';
  Object.assign(i.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', transformOrigin: '0 0' });
  document.body.append(i);
  i.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width},${b.height / a.height})`, opacity: .9 }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
  setTimeout(() => i.remove(), 400);
}
function setLast(src) { $('#last').style.backgroundImage = src ? `url(${src})` : ''; $('#last').classList.toggle('has', !!src); }
function thumbOf(cv) {
  const k = 360 / Math.max(cv.width, cv.height), t = document.createElement('canvas');
  t.width = cv.width * k; t.height = cv.height * k; t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
  return t.toDataURL('image/jpeg', .8);
}

/* ---------- คลังภาพ ---------- */
const FILTERS = { all: ['ทั้งหมด', () => true], raw: ['ยังไม่แต่ง', p => !p.edit], done: ['แต่งแล้ว', p => p.edit], fav: ['ภาพโปรด', p => p.fav] };
let filter = 'all', picking = false, picked = new Set(), photos = [];
async function drawGal() {
  photos = (await DB.all('photo')).sort(ORDER);
  $('#filters').innerHTML = Object.entries(FILTERS).map(([k, f]) => `<button data-f="${k}" aria-pressed="${k === filter}">${f[0]} ${photos.filter(f[1]).length}</button>`).join('');
  const groups = new Map();
  for (const p of photos.filter(FILTERS[filter][1])) {
    const k = p.cat + ' ' + new Date(p.at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
    groups.set(k, [...groups.get(k) || [], p]);
  }
  $('#grid').innerHTML = [...groups].map(([k, l]) => `<h2>${esc(k)}</h2><div class="grid">${l.map(p => `<button data-id="${p.id}" aria-label="ภาพ ${esc(p.tpl)}${p.edit ? ' แต่งแล้ว' : ''}${p.fav ? ' ภาพโปรด' : ''}" ${picking ? `aria-pressed="${picked.has(p.id)}"` : ''}><img src="${p.thumb}" alt="" loading="lazy">${picking ? `<span class="tick">${icon('check')}</span>` : ''}${p.fav ? icon('heart', 'fav') : ''}${p.edit ? '<span class="tag">แต่งแล้ว</span>' : ''}</button>`).join('')}</div>`).join('')
    || `<div class="empty">${ART}${photos.length ? '<b>ไม่มีภาพในกลุ่มนี้</b>ลองดูที่ "ทั้งหมด"' : '<b>ยังไม่มีภาพ</b>ถ่ายแล้วภาพจะเก็บที่นี่ทันที แต่งเมื่อไหร่ก็ได้<br><button class="btn main" id="goCam">เปิดกล้อง</button>'}</div>`;
  if ($('#goCam')) $('#goCam').onclick = () => show('cam');
  $('#selBtn').textContent = picking ? 'เสร็จ' : 'เลือก'; $('#selBtn').hidden = !photos.length;
  $('#selBar').hidden = !picking; $('#selN').textContent = `เลือก ${picked.size} ภาพ`;
  $$('#selBar button').forEach(b => b.disabled = !picked.size);
  $('#selShare').hidden = !navigator.canShare;
}
$('#filters').onclick = e => { const b = e.target.closest('button'); if (b) { filter = b.dataset.f; drawGal(); } };
$('#selBtn').onclick = () => { picking = !picking; picked.clear(); drawGal(); };
$('#grid').onclick = e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  if (!picking) return openPhoto(b.dataset.id);
  picked.has(b.dataset.id) ? picked.delete(b.dataset.id) : picked.add(b.dataset.id); drawGal();
};
const chosen = () => photos.filter(p => picked.has(p.id));
const asFile = p => new File([p.out || p.blob], `tamsen-${p.id.slice(0, 8)}.jpg`, { type: 'image/jpeg' });
async function saveOut(l) {
  for (const p of l) {
    const f = asFile(p), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000); await new Promise(r => setTimeout(r, 250));
  }
}
async function shareOut(l) {
  const files = l.map(asFile);
  if (!navigator.canShare?.({ files })) return toast('เบราว์เซอร์นี้แชร์รูปไม่ได้ ใช้บันทึกลงเครื่องแทน');
  try { await navigator.share({ files }); } catch (e) { if (e.name !== 'AbortError') toast('แชร์ไม่สำเร็จ'); }
}
$('#selSave').onclick = () => saveOut(chosen());
$('#selShare').onclick = () => shareOut(chosen());
$('#selDel').onclick = async () => {
  if (!await ask(`ลบ ${picked.size} ภาพถาวรไหม`, 'ลบ')) return;
  for (const id of picked) await DB.del('photo', id);
  picking = false; picked.clear(); drawGal(); refreshLast();
};
async function refreshLast() { const l = (await DB.all('photo')).sort(ORDER)[0]; setLast(l?.thumb); }

/* ---------- ดูภาพ ---------- */
let ph = null, phUrl;
async function openPhoto(id) {
  ph = await DB.get('photo', id);
  URL.revokeObjectURL(phUrl); phUrl = URL.createObjectURL(ph.out || ph.blob);
  $('#phImg').src = phUrl;
  $('#phInfo').textContent = `${ph.tpl} · ${new Date(ph.at).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`;
  $('#phFav').setAttribute('aria-pressed', ph.fav);
  $('#phEdit span').textContent = ph.edit ? 'แต่งต่อ' : 'แต่งภาพ';
  $('#phShare').hidden = !navigator.canShare;
  show('photo');
}
$('#phBack').onclick = () => show('gal');
$('#phFav').onclick = async () => { ph.fav = !ph.fav; await DB.put('photo', ph); $('#phFav').setAttribute('aria-pressed', ph.fav); };
$('#phDel').onclick = async () => { if (await ask('ลบภาพนี้ถาวรไหม', 'ลบ')) { await DB.del('photo', ph.id); refreshLast(); show('gal'); } };
$('#phSave').onclick = () => saveOut([ph]);
$('#phShare').onclick = () => shareOut([ph]);
$('#phEdit').onclick = openEdit;

/* ---------- แต่งภาพ (ไม่แตะต้นฉบับ เก็บเป็นค่าที่ปรับ) ---------- */
let img, small, ed, hist, hi, tab, adj = 'exp', mine = [], savedAt, raf;
const copy = o => JSON.parse(JSON.stringify(o));
async function openEdit() {
  img = await loadImg(ph.blob);
  small = renderPhoto(img, newEdit(), 160);
  mine = await DB.get('kv', 'mine') || [];
  ed = ph.edit ? copy(ph.edit) : newEdit(); hist = [copy(ed)]; hi = 0; savedAt = JSON.stringify(ed);
  tab = ph.edit ? 'adj' : 'preset';
  show('edit'); drawPanel(); paint();
}
function paint(orig) {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    const o = renderPhoto(img, orig === true ? newEdit() : ed, 1000), c = $('#edCv');
    c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0);
  });
  $('#undo').disabled = hi === 0; $('#redo').disabled = hi === hist.length - 1;
}
function commit() {
  if (JSON.stringify(ed) === JSON.stringify(hist[hi])) return;
  hist = hist.slice(0, hi + 1); hist.push(copy(ed)); hi++; paint();
}
const step = n => { hi += n; ed = copy(hist[hi]); drawPanel(); paint(); };
$('#undo').onclick = () => step(-1); $('#redo').onclick = () => step(1);
function presetList() {
  const l = [...PRESETS, ...mine];
  if (ph.tone) l.push({ id: 'tone', n: presetName('tone'), v: ph.tone });
  const rec = l.find(p => p.id === ph.preset && p.id !== 'none');
  return { rec, l: rec ? [rec, ...l.filter(p => p !== rec)] : l };
}
function drawPanel() {
  const P = $('#panel');
  $$('#edTabs button').forEach(b => b.setAttribute('aria-current', b.dataset.t === tab ? 'page' : 'false'));
  if (tab === 'preset') {
    const { rec, l } = presetList(), at = $('.presets', P)?.scrollLeft || 0;
    P.innerHTML = `<div class="presets scroll">${l.map(p => `<button data-p="${esc(p.id)}" aria-pressed="${ed.preset === p.id}">${esc(p.n)}${p === rec ? '<small>เข้ากับภาพนี้</small>' : ''}</button>`).join('')}</div>`;
    $$('.presets button', P).forEach((b, i) => b.prepend(renderPhoto(small, { ...newEdit(), v: l[i].v }, 160)));
    $('.presets', P).scrollLeft = at;
    $('.presets', P).onclick = e => { const b = e.target.closest('button'); if (!b) return; const p = l.find(x => x.id === b.dataset.p); ed.preset = p.id; ed.v = { ...ZERO, ...p.v }; commit(); drawPanel(); };
  } else if (tab === 'adj') {
    const at = $('.params', P)?.scrollLeft || 0, [k, n, a, b] = SLIDERS.find(x => x[0] === adj);
    P.innerHTML = `<div class="dial"><output for="s-adj">${ed.v[k]}</output><input type="range" id="s-adj" aria-label="${n}" min="${a}" max="${b}" value="${ed.v[k]}"></div>
      <div class="params scroll" role="group" aria-label="ค่าที่ปรับได้">${SLIDERS.map(x => `<button data-k="${x[0]}" class="${ed.v[x[0]] ? 'set' : ''}" aria-pressed="${x[0] === k}">${x[1]}</button>`).join('')}<button id="zero">ล้างค่าทั้งหมด</button><button id="keep">เก็บเป็นแบบของฉัน</button></div>`;
    const s = $('#s-adj'), chip = $(`[data-k="${k}"]`, P);
    s.oninput = () => { ed.v[k] = +s.value; $('output', P).textContent = s.value; chip.classList.toggle('set', !!ed.v[k]); paint(); };
    s.onchange = commit;
    $('.params', P).scrollLeft = at;
    $('.params', P).onclick = e => { const x = e.target.closest('[data-k]'); if (x) { adj = x.dataset.k; drawPanel(); $(`[data-k="${adj}"]`, P).focus(); } };
    $('#zero').onclick = () => { ed.v = { ...ZERO }; ed.preset = 'none'; commit(); drawPanel(); };
    $('#keep').onclick = async () => { const p = { id: crypto.randomUUID(), n: 'ของฉัน ' + (mine.length + 1), v: { ...ed.v } }; mine.push(p); await DB.put('kv', mine, 'mine'); ed.preset = p.id; toast(`เก็บเป็น "${p.n}" แล้ว`); };
  } else {
    P.innerHTML = `<div class="dial"><output for="ang">${ed.crop.ang}°</output><input type="range" id="ang" aria-label="ปรับภาพให้ตรง" min="-20" max="20" step=".5" value="${ed.crop.ang}"></div>
      <div class="params scroll">${['free', ...Object.keys(RATIOS)].map(r => `<button data-r="${r}" aria-pressed="${ed.crop.ratio === r}">${r === 'free' ? 'สัดส่วนเดิม' : r}</button>`).join('')}<button id="rot">หมุน 90°</button><button id="mir">กลับซ้ายขวา</button></div>`;
    $$('[data-r]', P).forEach(b => b.onclick = () => { ed.crop.ratio = b.dataset.r; commit(); drawPanel(); });
    $('#rot').onclick = () => { ed.crop.rot = (ed.crop.rot + 90) % 360; commit(); };
    $('#mir').onclick = () => { ed.crop.flip = !ed.crop.flip; commit(); };
    const a = $('#ang'); a.oninput = () => { ed.crop.ang = +a.value; $('output', P).textContent = a.value + '°'; paint(); }; a.onchange = commit;
  }
  paintRanges(P);
}
$('#edTabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; drawPanel(); } };
const cmp = $('#cmp');
cmp.onpointerdown = () => paint(true); cmp.onpointerup = cmp.onpointerleave = cmp.onpointercancel = () => paint();
cmp.onkeydown = e => { if (e.key === ' ') paint(true); }; cmp.onkeyup = cmp.onblur = () => paint();
$('#edBack').onclick = async () => { if (JSON.stringify(ed) === savedAt || await ask('ยังไม่ได้บันทึก ทิ้งการแต่งครั้งนี้ไหม', 'ทิ้ง', 'แต่งต่อ')) openPhoto(ph.id); };
$('#edSave').onclick = async e => {
  const b = e.currentTarget; b.disabled = true;
  try {
    const plain = Object.values(ed.v).every(n => !n) && JSON.stringify(ed.crop) === JSON.stringify(newEdit().crop);
    const cv = renderPhoto(img, ed, 4096);
    ph.edit = plain ? null : copy(ed); ph.out = plain ? null : await toBlob(cv); ph.thumb = thumbOf(cv);
    await DB.put('photo', ph); refreshLast(); toast('บันทึกแล้ว ต้นฉบับยังอยู่'); openPhoto(ph.id);
  } catch { toast('บันทึกไม่สำเร็จ ลองอีกครั้ง'); }
  b.disabled = false;
};

/* ---------- เริ่ม ---------- */
document.addEventListener('visibilitychange', () => { if (view !== 'cam') return; document.hidden ? stopCam() : startCam(); });
(async () => { await ensureSeed(); await pull(); await refreshLast(); show('home'); })();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
