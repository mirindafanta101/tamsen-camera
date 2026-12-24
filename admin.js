// หลังบ้าน: เพิ่ม แก้ ซ่อน ลบแม่แบบ
const STAT = { pub: 'เผยแพร่', draft: 'ฉบับร่าง', hid: 'ซ่อนอยู่' };
let fil = 'all', all = [], t = null;
const changed = () => channel.postMessage('changed');

async function drawList() {
  all = (await DB.all('tpl')).sort(ORDER);
  $('#home').hidden = false; $('#ed').hidden = true;
  $('#fil').innerHTML = [['all', 'ทั้งหมด'], ...Object.entries(STAT)].map(([k, n]) => `<button data-f="${k}" aria-pressed="${k === fil}">${n} ${all.filter(x => k === 'all' || x.status === k).length}</button>`).join('');
  $('#list').innerHTML = all.filter(x => fil === 'all' || x.status === fil).map(x => `<article class="item ${x.status}" data-id="${esc(x.id)}"><button class="th" data-a="edit" aria-label="แก้ ${esc(x.name)}">${tplSVG(x, { guide: true })}${x.status === 'pub' ? '' : `<span class="st">${STAT[x.status]}</span>`}</button><h2>${esc(x.name)}</h2><span class="meta">${tiltIcon(x.pitch)}${esc(x.cat)} · ${pitchText(x.pitch)}</span>
    <div class="row"><button class="btn" data-a="edit">แก้</button>${x.status === 'draft' ? '' : `<button class="btn" data-a="hide">${x.status === 'pub' ? 'ซ่อน' : 'แสดง'}</button>`}<button class="btn" data-a="del">ลบ</button></div></article>`).join('') || '<p class="empty"><b>ไม่มีแม่แบบในกลุ่มนี้</b>กด "เพิ่มจากรูป" เพื่อสร้างใหม่</p>';
}
$('#fil').onclick = e => { const b = e.target.closest('button'); if (b) { fil = b.dataset.f; drawList(); } };
$('#list').onclick = async e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const x = all.find(i => i.id === b.closest('article').dataset.id);
  if (b.dataset.a === 'edit') return openEd({ ...x });
  if (b.dataset.a === 'hide') { x.status = x.status === 'pub' ? 'hid' : 'pub'; await DB.put('tpl', x); }
  if (b.dataset.a === 'del') {
    if (!await ask(`ลบแม่แบบ "${x.name}" ถาวรไหม ภาพที่ผู้ใช้เคยถ่ายจะยังอยู่`, 'ลบ')) return;
    await DB.del('tpl', x.id);
  }
  changed(); drawList();
};

/* ---------- เพิ่มจากรูป ---------- */
$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const im = await loadImg(f), r = im.naturalWidth / im.naturalHeight;
    const ratio = r > .87 ? '1:1' : r < .65 ? '9:16' : '3:4';
    const cv = renderPhoto(im, { ...newEdit(), crop: { ...newEdit().crop, ratio } }, 1000);
    openEd({ id: crypto.randomUUID(), at: Date.now(), status: 'draft', img: cv.toDataURL('image/jpeg', .85), ...draftFrom(cv), ratio }, true);
  } catch { toast('เปิดรูปนี้ไม่ได้ ลองใช้ JPG หรือ PNG'); }
};
// จุดที่จะต่อ AI จริง: ส่งรูปไปวิเคราะห์ แล้วคืนค่าหน้าตาเดียวกันนี้
// ตอนนี้: โทนสีคำนวณจากรูปจริง ส่วนท่า ตำแหน่ง และองศาเป็นค่าตั้งต้น ไม่ได้มาจากการวิเคราะห์
function draftFrom(cv) {
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let n = 0, L = 0, L2 = 0, w = 0, s = 0;
  for (let i = 0; i < d.length; i += 64) { const [r, g, b] = [d[i], d[i + 1], d[i + 2]], l = r * .299 + g * .587 + b * .114; n++; L += l; L2 += l * l; w += r - b; s += Math.max(r, g, b) - Math.min(r, g, b); }
  L /= n; const sd = Math.sqrt(L2 / n - L * L), R = (v, m) => Math.round(clamp(v, -m, m));
  const tone = { ...ZERO, exp: R((L - 120) * .3, 30), con: R((sd - 55) * .7, 30), tmp: R(w / n * .5 - 5, 40), sat: R((s / n - 60) * .5, 35) };
  return { name: '', cat: CATS[1], pose: 'stand', x: 50, y: 20, h: 70, pitch: 0, flip: false, preset: 'tone', tone, tip: '' };
}

/* ---------- แก้แม่แบบ ---------- */
function openEd(x, fresh) {
  t = x; const was = JSON.stringify(x); $('#home').hidden = true; $('#ed').hidden = false; scrollTo(0, 0);
  const opt = (l, v) => l.map(([k, n]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
  const sl = (k, n, a, b) => `<label class="sl">${n}<input type="range" id="e-${k}" min="${a}" max="${b}" value="${t[k]}"><output></output></label>`;
  $('#ed').innerHTML = `<div class="can"><svg id="edSvg"></svg><p>ลากบนรูปเพื่อย้ายเส้นโครงร่าง</p></div><form novalidate><h2>${fresh ? 'แม่แบบใหม่' : 'แก้แม่แบบ'}</h2>
    ${fresh ? '<p class="note"><b>ร่างให้แล้ว (AI จำลอง)</b><br>โทนสีคำนวณจากรูปนี้จริง ส่วนท่า ตำแหน่ง และองศายังเป็นค่าตั้งต้น ปรับให้ตรงกับรูปก่อนเผยแพร่</p>' : ''}
    <label>ชื่อแม่แบบ<input type="text" id="e-name" maxlength="40" value="${esc(t.name)}" aria-describedby="err-name"></label><p class="err" id="err-name" role="alert" hidden>ใส่ชื่อแม่แบบก่อน เช่น "นั่งริมหน้าต่าง"</p>
    <div class="two"><label>แนวภาพ<select id="e-cat">${opt(CATS.map(c => [c, c]), t.cat)}</select></label>
    <label>ท่าทาง<select id="e-pose">${opt(Object.entries(POSES).map(([k, p]) => [k, p.n]), t.pose)}</select></label>
    <label>สัดส่วนภาพ<select id="e-ratio">${opt(Object.keys(RATIOS).map(r => [r, r]), t.ratio)}</select></label>
    <label>แบบแต่งที่แนะนำ<select id="e-preset">${opt([...(t.tone ? [['tone', presetName('tone')]] : []), ...PRESETS.map(p => [p.id, p.n])], t.preset)}</select></label></div>
    <fieldset><legend>ตำแหน่งและมุมกล้อง</legend>${sl('x', 'ซ้าย/ขวา', 0, 100)}${sl('y', 'ตำแหน่งหัว', 0, 80)}${sl('h', 'ขนาดคน', 20, 320)}${sl('pitch', 'ก้ม/เงย', -90, 45)}</fieldset>
    <label class="chk"><input type="checkbox" id="e-flip" ${t.flip ? 'checked' : ''}>กลับด้านโครงร่าง</label>
    <label>คำแนะนำตอนถ่าย<input type="text" id="e-tip" maxlength="80" value="${esc(t.tip)}"></label>
    ${t.img ? `<label class="chk"><input type="checkbox" id="e-ok" ${t.licensed ? 'checked' : ''}>ฉันมีสิทธิ์นำรูปนี้มาแสดงในแอพ และคนในภาพยินยอม</label><p class="err" id="err-ok" role="alert" hidden>ติ๊กยืนยันสิทธิ์ใช้รูปก่อนเผยแพร่ หรือเก็บเป็นฉบับร่างไว้ก่อน</p>` : ''}
    <div class="row foot"><button type="button" class="btn" id="eBack">ยกเลิก</button><button type="button" class="btn" id="eDraft">เก็บเป็นฉบับร่าง</button><button type="submit" class="btn main">เผยแพร่</button></div></form>`;
  $('#ed form').oninput = read;
  $('#ed form').onsubmit = e => { e.preventDefault(); save('pub'); };
  $('#eBack').onclick = async () => { if (!fresh && JSON.stringify(t) === was || await ask('ทิ้งสิ่งที่แก้ไว้ไหม', 'ทิ้ง', 'แก้ต่อ')) drawList(); };
  $('#eDraft').onclick = () => save('draft');
  const svg = $('#edSvg'); let from = null;
  svg.onpointerdown = e => { svg.setPointerCapture(e.pointerId); from = [e.clientX, e.clientY, t.x, t.y]; };
  svg.onpointermove = e => {
    if (!from) return;
    const H = RATIOS[t.ratio], b = svg.getBoundingClientRect(), k = Math.min(b.width / 300, b.height / H);
    t.x = Math.round(clamp(from[2] + (e.clientX - from[0]) / k / 3, 0, 100)); t.y = Math.round(clamp(from[3] + (e.clientY - from[1]) / k / H * 100, 0, 80));
    $('#e-x').value = t.x; $('#e-y').value = t.y; drawEd();
  };
  svg.onpointerup = svg.onpointercancel = () => from = null;
  drawEd();
}
function fail(id, on) { $('#err-' + id)?.toggleAttribute('hidden', !on); $('#e-' + id)?.setAttribute('aria-invalid', on); if (on) $('#e-' + id).focus(); return on; }
function read() {
  for (const k of ['name', 'cat', 'pose', 'ratio', 'preset', 'tip']) t[k] = $('#e-' + k).value;
  for (const k of ['x', 'y', 'h', 'pitch']) t[k] = +$('#e-' + k).value;
  t.flip = $('#e-flip').checked; if ($('#e-ok')) t.licensed = $('#e-ok').checked;
  if (t.name.trim()) fail('name', false);
  if (t.licensed) fail('ok', false);
  drawEd();
}
function drawEd() {
  paintRanges($('#ed'));
  const H = RATIOS[t.ratio];
  $('#edSvg').setAttribute('viewBox', `0 0 300 ${H}`);
  $('#edSvg').innerHTML = tplSVG(t, { guide: true });
  for (const k of ['x', 'y', 'h', 'pitch']) $('#e-' + k).nextElementSibling.textContent = t[k] + (k === 'pitch' ? '°' : '');
}
async function save(status) {
  read(); t.name = t.name.trim();
  if (fail('name', !t.name) || fail('ok', status === 'pub' && !!t.img && !t.licensed)) return;
  t.status = status;
  await DB.put('tpl', t); changed();
  toast(status === 'pub' ? 'เผยแพร่แล้ว ขึ้นในแอพทันที' : 'เก็บฉบับร่างแล้ว'); drawList();
}
(async () => { await ensureSeed(); drawList(); })();
