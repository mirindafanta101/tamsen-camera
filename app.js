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
  const face = c => tpls.filter(t => t.cat === c).sort((x, y) => y.h - x.h)[0];
  $('#cats').innerHTML = cats.map(c => `<button aria-pressed="${c === cat}" data-c="${c}"><i>${face(c) ? tplSVG(face(c)) : icon('grid')}</i><span>${c}</span></button>`).join('');
  const l = tpls.filter(t => cat === 'ทั้งหมด' || t.cat === cat);
  const n = new Date(), from = n.getDate() + n.getMonth() * 31; // แบบเด่นหมุนเปลี่ยนทุกวัน
  const tops = [...new Set([0, 7, 14, 4].map(i => l[(from + i) % (l.length || 1)]))].filter(Boolean);
  $('#lead').innerHTML = tops.map(t => `<article class="lead" data-id="${esc(t.id)}"><button class="pic1" aria-label="ดูรายละเอียด ${esc(t.name)}">${tplSVG(t, { guide: true })}</button><div><h2>${esc(t.name)}</h2><p>${esc(t.tip)}</p>${metaLine(t)}<button class="btn go">${icon('camera')}ถ่ายแบบนี้</button></div></article>`).join('') || `<div class="empty">${ART}<b>ยังไม่มีตัวอย่าง</b>ตัวอย่างใหม่จะขึ้นที่นี่เองเมื่อมีการเผยแพร่</div>`;
  $('#lead').scrollLeft = 0;
  $('#allT').textContent = cat === 'ทั้งหมด' ? 'ตัวอย่างทั้งหมด' : 'ตัวอย่างแนว' + cat;
  const cols = [[], []], tall = [0, 0];
  for (const t of l) { const i = tall[0] <= tall[1] ? 0 : 1; cols[i].push(t); tall[i] += RATIOS[t.ratio] + 110; }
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
const FILTERS = { all: ['ทั้งหมด', () => true], raw: ['ยังไม่แต่ง', p => !p.edit], done: ['แต่งแล้ว', p => p.edit], phone: ['จากมือถือ', p => p.src === 'phone'], fav: ['ภาพโปรด', p => p.fav] };
let filter = 'all', picking = false, picked = new Set(), photos = [];
const dayName = at => {
  const d = new Date(at).setHours(0, 0, 0, 0), n = Math.round((new Date().setHours(0, 0, 0, 0) - d) / 864e5);
  return n === 0 ? 'วันนี้' : n === 1 ? 'เมื่อวาน' : new Date(at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
};
async function drawGal() {
  photos = (await DB.all('photo')).sort(ORDER);
  $('#filters').innerHTML = Object.entries(FILTERS).map(([k, f]) => `<button data-f="${k}" aria-pressed="${k === filter}">${f[0]} ${photos.filter(f[1]).length}</button>`).join('');
  const groups = new Map();
  for (const p of photos.filter(FILTERS[filter][1])) {
    const k = p.cat + ' · ' + dayName(p.at);
    groups.set(k, [...groups.get(k) || [], p]);
  }
  $('#grid').innerHTML = [...groups].map(([k, l]) => `<h2>${esc(k)}</h2><div class="grid">${l.map(p => `<button data-id="${p.id}" aria-label="ภาพ ${esc(p.tpl)}${p.edit ? ' แต่งแล้ว' : ''}${p.fav ? ' ภาพโปรด' : ''}" ${picking ? `aria-pressed="${picked.has(p.id)}"` : ''}><img src="${p.thumb}" alt="" loading="lazy">${picking ? `<span class="tick">${icon('check')}</span>` : ''}${p.fav ? icon('heart', 'fav') : ''}${p.edit ? '<span class="tag">แต่งแล้ว</span>' : ''}</button>`).join('')}</div>`).join('')
    || `<div class="empty">${ART}${photos.length ? '<b>ไม่มีภาพในกลุ่มนี้</b>ลองดูที่ "ทั้งหมด"' : '<b>ยังไม่มีภาพ</b>ถ่ายแล้วภาพจะเก็บที่นี่ทันที หรือเลือกรูปที่มีอยู่ในมือถือมาแต่งก็ได้<div class="row"><button class="btn main" id="goCam">เปิดกล้อง</button><button class="btn" data-pick>เลือกรูปจากมือถือ</button></div>'}</div>`;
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
const IOS = /iPhone|iPad/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
async function saveOut(l) {
  if (IOS && navigator.canShare?.({ files: l.map(asFile) })) { toast('เลือก "บันทึกรูปภาพ" ในเมนูที่ขึ้นมา'); return shareOut(l); }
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

/* ---------- นำรูปจากมือถือเข้ามา ---------- */
document.addEventListener('click', e => { if (e.target.closest('[data-pick]')) $('#pick').click(); });
$('#pick').onchange = async e => { const l = [...e.target.files]; e.target.value = ''; if (l.length) await importFiles(l); };
async function importFiles(files) {
  const ids = []; let bad = 0, full = false;
  for (const [i, f] of files.entries()) {
    toast(files.length > 1 ? `กำลังเพิ่มรูป ${i + 1}/${files.length}` : 'กำลังเปิดรูป');
    try {
      const im = await loadImg(f), big = Math.max(im.naturalWidth, im.naturalHeight) > 4096, cv = renderPhoto(im, newEdit(), 4096);
      const blob = f.type === 'image/jpeg' && !big ? new Blob([await f.arrayBuffer()], { type: f.type }) : await toBlob(cv);
      if (!blob) throw new Error('แปลงรูปไม่ได้');
      const p = { id: crypto.randomUUID(), at: Date.now(), blob, thumb: thumbOf(cv), src: 'phone', tpl: 'รูปจากมือถือ', cat: 'จากมือถือ', preset: 'none', tone: null, fav: false, edit: null, out: null };
      await DB.put('photo', p); ids.push(p.id);
    } catch (e) { if (e?.name === 'QuotaExceededError') { full = true; break; } bad++; }
  }
  refreshLast();
  if (full) toast(`พื้นที่เต็ม เพิ่มได้ ${ids.length} รูป ลบภาพเก่าแล้วลองใหม่`);
  else if (bad) toast(`เปิดไม่ได้ ${bad} รูป ใช้ไฟล์ JPG, PNG หรือ WebP`);
  else toast(ids.length > 1 ? `เพิ่มแล้ว ${ids.length} รูป แตะรูปเพื่อแต่ง` : 'เลือกแบบร่าง หรือปรับเองได้เลย');
  if (files.length === 1 && ids.length) { filter = 'all'; await openPhoto(ids[0]); await openEdit(); }
  else if (ids.length) { filter = 'phone'; picking = false; show('gal'); }
}

/* ---------- ดูภาพ ---------- */
let ph = null, phUrl;
async function openPhoto(id) {
  ph = await DB.get('photo', id);
  photos = (await DB.all('photo')).sort(ORDER);
  const src = ph.out || ph.blob;
  URL.revokeObjectURL(phUrl); phUrl = URL.createObjectURL(src);
  $('#phImg').src = phUrl;
  $('#phInfo').textContent = `${ph.tpl} · ${dayName(ph.at)} ${new Date(ph.at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`;
  $('#phFav').setAttribute('aria-pressed', ph.fav);
  $('#phEdit span').textContent = ph.edit ? 'แต่งต่อ' : 'แต่งภาพ';
  $('#phEdit').classList.toggle('main', !ph.edit); $('#phSave').classList.toggle('main', !!ph.edit); // แต่งแล้ว งานถัดไปคือบันทึก
  $('#phShare').hidden = !navigator.canShare;
  $('#phPrev').disabled = !near(-1); $('#phNext').disabled = !near(1);
  show('photo');
}
function near(n) { const l = photos.filter(p => FILTERS[filter][1](p) || p.id === ph.id); return l[l.findIndex(p => p.id === ph.id) + n]; }
const turn = n => { const p = near(n); if (p) openPhoto(p.id); };
$('#phPrev').onclick = () => turn(-1); $('#phNext').onclick = () => turn(1);
let sw = null;
$('#phPic').onpointerdown = e => sw = [e.clientX, e.clientY];
$('#phPic').onpointerup = e => { if (!sw) return; const dx = e.clientX - sw[0], dy = e.clientY - sw[1]; sw = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1); };
$('#phPic').onpointercancel = () => sw = null;
addEventListener('keydown', e => { if (view === 'photo' && !$('dialog[open]')) { if (e.key === 'ArrowLeft') turn(-1); if (e.key === 'ArrowRight') turn(1); } });
$('#phBack').onclick = () => show('gal');
$('#phFav').onclick = async () => { ph.fav = !ph.fav; await DB.put('photo', ph); $('#phFav').setAttribute('aria-pressed', ph.fav); };
$('#phDel').onclick = async () => {
  if (!await ask('ลบภาพนี้ถาวรไหม', 'ลบ')) return;
  const to = near(1) || near(-1); await DB.del('photo', ph.id); refreshLast();
  to ? openPhoto(to.id) : show('gal');
};
$('#phSave').onclick = () => saveOut([ph]);
$('#phShare').onclick = () => shareOut([ph]);
$('#phEdit').onclick = openEdit;

/* ---------- แต่งภาพ (ไม่แตะต้นฉบับ เก็บเป็นค่าที่ปรับ) ---------- */
let img, small, ed, hist, hi, tab, adj = 'exp', cropKey = 'z', mine = [], savedAt, raf, looking = false;
const copy = o => JSON.parse(JSON.stringify(o));
async function openEdit() {
  try { img = await loadImg(ph.blob); } catch { return toast('เปิดภาพนี้ไม่ได้ ลองปิดแล้วเปิดแอพใหม่'); }
  small = renderPhoto(img, newEdit(), 180);
  mine = await DB.get('kv', 'mine') || [];
  ed = ph.edit ? copy(ph.edit) : newEdit(); ed.crop = { ...newEdit().crop, ...ed.crop };
  hist = [copy(ed)]; hi = 0; savedAt = JSON.stringify(ed); looking = false;
  tab = 'preset';
  show('edit'); drawPanel(); paint();
}
// fast = ระหว่างลาก ใช้ภาพเล็กลงให้ลื่น
function paint(fast) {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    const o = renderPhoto(img, looking ? { ...ed, v: ZERO } : ed, fast === true ? 640 : 1100), c = $('#edCv'), g = c.getContext('2d');
    c.width = o.width; c.height = o.height; g.drawImage(o, 0, 0);
    if (tab === 'crop') {
      g.beginPath();
      for (const t of [1 / 3, 2 / 3]) { g.moveTo(c.width * t, 0); g.lineTo(c.width * t, c.height); g.moveTo(0, c.height * t); g.lineTo(c.width, c.height * t); }
      g.lineWidth = c.width / 200; g.strokeStyle = '#0005'; g.stroke(); g.lineWidth = c.width / 420; g.strokeStyle = '#fff'; g.stroke();
    }
  });
  $('#undo').disabled = hi === 0; $('#redo').disabled = hi === hist.length - 1;
  $('#looking').hidden = !looking;
}
function commit() {
  if (JSON.stringify(ed) !== JSON.stringify(hist[hi])) { hist = hist.slice(0, hi + 1); hist.push(copy(ed)); hi++; }
  paint();
}
const step = n => { hi += n; ed = copy(hist[hi]); drawPanel(); paint(); };
$('#undo').onclick = () => step(-1); $('#redo').onclick = () => step(1);
function presetList() {
  const l = [...PRESETS, ...mine];
  if (ph.tone) l.push({ id: 'tone', n: presetName('tone'), v: ph.tone });
  const rec = l.find(p => p.id === ph.preset && p.id !== 'none');
  return { rec, l: rec ? [l[0], rec, ...l.filter(p => p !== rec && p !== l[0])] : l };
}
const mix = (v, amt) => Object.fromEntries(Object.keys(ZERO).map(k => [k, Math.round((v[k] || 0) * amt / 100)]));
const same = (a, b) => Object.keys(ZERO).every(k => a[k] === b[k]);
const knob = (id, ic, label, val, on) => `<button class="knob${val ? ' set' : ''}" ${id} ${on === undefined ? '' : `aria-pressed="${on}"`}><i>${val ? `<b>${val}</b>` : icon(ic)}</i><span>${label}</span></button>`;
const dial = (id, label, val, min, max, stepBy, unit = '') => `<div class="dial"><label for="${id}">${label}</label><output for="${id}">${val}${unit}</output><input type="range" id="${id}" min="${min}" max="${max}" step="${stepBy}" value="${val}"></div>`;
function drawPanel() {
  const P = $('#panel'), at = P.dataset.tab === tab ? $('.scroll', P)?.scrollLeft || 0 : 0;
  P.dataset.tab = tab;
  $$('#edTabs button').forEach(b => b.setAttribute('aria-current', b.dataset.t === tab ? 'page' : 'false'));
  $('#edHint').textContent = tab === 'crop' ? 'ลากรูปเพื่อเลื่อน ใช้สองนิ้วขยาย' : 'แตะค้างที่รูปเพื่อดูก่อนแต่ง';
  $('#edCv').tabIndex = tab === 'crop' ? 0 : -1;
  if (tab === 'preset') {
    const { rec, l } = presetList(), now = l.find(p => p.id === ed.preset), amt = ed.amt ?? 100;
    const live = now && now.id !== 'none' && same(ed.v, mix(now.v, amt)); // ถ้าปรับเองทับไปแล้ว ไม่ให้แถบนี้ล้างค่าที่ปรับ
    P.innerHTML = `${live ? dial('amt', 'ความเข้ม', amt, 0, 100, 1) : `<p class="tip">${now && now.id !== 'none' ? 'ปรับเองเพิ่มจากแบบ "' + esc(now.n) + '" แล้ว' : 'เลือกแบบที่ชอบ แล้วปรับความเข้มได้'}</p>`}<div class="presets scroll">${l.map(p => `<button data-p="${esc(p.id)}" aria-pressed="${ed.preset === p.id}"><span>${esc(p.n)}</span>${p === rec ? '<small>เข้ากับภาพนี้</small>' : ''}</button>`).join('')}</div>`;
    $$('.presets button', P).forEach((b, i) => b.prepend(renderPhoto(small, { ...newEdit(), v: { ...ZERO, ...l[i].v } }, 180)));
    $('.presets', P).onclick = e => { const b = e.target.closest('button'); if (!b) return; const p = l.find(x => x.id === b.dataset.p); ed.preset = p.id; ed.amt = 100; ed.v = mix(p.v, 100); commit(); drawPanel(); $(`[data-p="${CSS.escape(p.id)}"]`, P).focus({ preventScroll: true }); };
    if (live) { const s = $('#amt'); s.oninput = () => { ed.amt = +s.value; ed.v = mix(now.v, ed.amt); $('output', P).textContent = s.value; paint(true); }; s.onchange = commit; }
  } else if (tab === 'adj') {
    const [k, n, a, b] = SLIDERS.find(x => x[0] === adj);
    P.innerHTML = dial('s-adj', n, ed.v[k], a, b, 1) + `<div class="knobs scroll">${knob('id="auto"', 'wand', 'อัตโนมัติ')}${SLIDERS.map(x => knob(`data-k="${x[0]}"`, x[0], x[1], ed.v[x[0]], x[0] === k)).join('')}${knob('id="keep"', 'save', 'เก็บแบบนี้')}${knob('id="zero"', 'reset', 'ล้างค่า')}</div>`;
    const s = $('#s-adj');
    s.oninput = () => { if (a < 0 && Math.abs(s.value) <= 3) { s.value = 0; paintRange(s); } ed.v[k] = +s.value; $('output', P).textContent = s.value; paint(true); };
    s.onchange = () => { commit(); const o = $(`[data-k="${k}"]`, P); o.classList.toggle('set', !!ed.v[k]); $('i', o).innerHTML = ed.v[k] ? `<b>${ed.v[k]}</b>` : icon(k); };
    $('.knobs', P).onclick = e => { const x = e.target.closest('[data-k]'); if (x) { adj = x.dataset.k; drawPanel(); $(`[data-k="${adj}"]`, P).focus({ preventScroll: true }); } };
    $('#auto').onclick = () => { ed.v = autoTone(small); ed.preset = 'none'; commit(); drawPanel(); toast('ปรับแสงและสีให้แล้ว แก้ต่อได้'); };
    $('#zero').onclick = () => { ed.v = { ...ZERO }; ed.preset = 'none'; commit(); drawPanel(); };
    $('#keep').onclick = async () => {
      if (same(ed.v, ZERO)) return toast('ปรับค่าก่อน แล้วค่อยเก็บเป็นแบบของคุณ');
      const p = { id: crypto.randomUUID(), n: 'ของฉัน ' + (mine.length + 1), v: { ...ed.v } }; mine.push(p); await DB.put('kv', mine, 'mine'); ed.preset = p.id; ed.amt = 100; commit(); toast(`เก็บเป็น "${p.n}" ในแบบร่างแล้ว`);
    };
  } else {
    const c = ed.crop, zoomed = cropKey === 'z';
    P.innerHTML = (zoomed ? dial('cr', 'ขยาย', c.z, 1, 4, .05, 'x') : dial('cr', 'ปรับให้ตรง', c.ang, -20, 20, .5, '°'))
      + `<div class="knobs scroll">${knob('data-c="z"', 'zoom', 'ขยาย', '', zoomed)}${knob('data-c="ang"', 'level', 'ปรับให้ตรง', '', !zoomed)}${['free', ...Object.keys(RATIOS)].map(r => `<button class="knob" data-r="${r}" aria-pressed="${c.ratio === r}"><i><em style="aspect-ratio:${r === 'free' ? '5/4;border-style:dashed' : r.replace(':', '/')}"></em></i><span>${r === 'free' ? 'เดิม' : r}</span></button>`).join('')}${knob('id="rot"', 'swap', 'หมุน 90°')}${knob('id="mir"', 'flip', 'กลับด้าน')}</div>`;
    const s = $('#cr');
    s.oninput = () => { c[cropKey] = +s.value; $('output', P).textContent = s.value + (zoomed ? 'x' : '°'); paint(true); }; s.onchange = commit;
    $('.knobs', P).onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.c) cropKey = b.dataset.c; else if (b.dataset.r) { c.ratio = b.dataset.r; c.ox = c.oy = 0; }
      else if (b.id === 'rot') { c.rot = (c.rot + 90) % 360; c.ox = c.oy = 0; } else c.flip = !c.flip;
      const key = b.id ? '#' + b.id : b.dataset.c ? `[data-c="${b.dataset.c}"]` : `[data-r="${b.dataset.r}"]`;
      commit(); drawPanel(); $(key, P).focus({ preventScroll: true });
    };
  }
  $('.scroll', P).scrollLeft = at;
  paintRanges(P);
}
$('#edTabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; drawPanel(); paint(); } };

/* แตะบนรูป: แท็บครอป = เลื่อน/ขยาย, แท็บอื่น = กดค้างดูก่อนแต่ง */
const E = $('#edCv'), fingers = new Map(); let gap = 0;
const look = on => { if (looking !== on) { looking = on; paint(); } };
function slide(dx, dy) { // dx,dy เป็นสัดส่วนของกรอบ
  const c = ed.crop, b = cropBox(img, c), f = c.flip ? -1 : 1;
  if (b.mx > .5) c.ox = clamp(c.ox - f * dx * b.w / b.mx, -1, 1);
  if (b.my > .5) c.oy = clamp(c.oy - dy * b.h / b.my, -1, 1);
}
E.onpointerdown = e => { E.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; if (tab !== 'crop') look(true); };
E.onpointermove = e => {
  const o = fingers.get(e.pointerId); if (!o || tab !== 'crop') return;
  const r = E.getBoundingClientRect(), n = fingers.size;
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (n === 2) {
    const [p, q] = [...fingers.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (gap) { ed.crop.z = clamp(Math.round(ed.crop.z * d / gap * 100) / 100, 1, 4); const s = $('#cr'); if (cropKey === 'z' && s) { s.value = ed.crop.z; paintRange(s); $('#panel output').textContent = ed.crop.z + 'x'; } }
    gap = d;
  }
  slide((e.clientX - o[0]) / r.width / n, (e.clientY - o[1]) / r.height / n); paint(true);
};
E.onpointerup = E.onpointercancel = e => { if (!fingers.delete(e.pointerId)) return; gap = 0; if (tab === 'crop') { if (!fingers.size) commit(); } else look(false); };
E.oncontextmenu = e => e.preventDefault();
E.onkeydown = e => {
  const m = { ArrowLeft: [.05, 0], ArrowRight: [-.05, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }[e.key];
  if (m && tab === 'crop') { e.preventDefault(); slide(...m); commit(); }
};
const cmp = $('#cmp');
cmp.onpointerdown = () => look(true); cmp.onpointerup = cmp.onpointerleave = cmp.onpointercancel = () => look(false);
cmp.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') look(true); }; cmp.onkeyup = cmp.onblur = () => look(false);
$('#edBack').onclick = async () => { if (JSON.stringify(ed) === savedAt || await ask('ยังไม่ได้บันทึก ทิ้งการแต่งครั้งนี้ไหม', 'ทิ้ง', 'แต่งต่อ')) openPhoto(ph.id); };
$('#edSave').onclick = async e => {
  const b = e.currentTarget; b.disabled = true; b.textContent = 'กำลังบันทึก';
  try {
    await new Promise(r => setTimeout(r, 30)); // ให้ปุ่มเปลี่ยนข้อความก่อนเริ่มงานหนัก
    const plain = same(ed.v, ZERO) && JSON.stringify(ed.crop) === JSON.stringify(newEdit().crop);
    const cv = renderPhoto(img, ed, 4096), out = plain ? null : await toBlob(cv);
    if (!plain && !out) throw new Error('แปลงรูปไม่ได้');
    ph.edit = plain ? null : copy(ed); ph.out = out; ph.thumb = thumbOf(cv);
    await DB.put('photo', ph); refreshLast(); toast(plain ? 'ใช้ภาพต้นฉบับ' : 'บันทึกในคลังแล้ว ต้นฉบับยังอยู่'); await openPhoto(ph.id);
  } catch (e) { toast(e?.name === 'QuotaExceededError' ? 'พื้นที่เต็ม ลบภาพเก่าแล้วลองใหม่' : 'บันทึกไม่สำเร็จ ลองอีกครั้ง'); }
  b.disabled = false; b.textContent = 'บันทึก';
};

/* ---------- เริ่ม ---------- */
document.addEventListener('visibilitychange', () => { if (view !== 'cam') return; document.hidden ? stopCam() : startCam(); });
(async () => { await ensureSeed(); await pull(); await refreshLast(); show('home'); })();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
