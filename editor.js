/* ---------- หน้าแต่งภาพ (ไม่แตะต้นฉบับ เก็บเป็นค่าที่ปรับ) ---------- */
let img, small, ed, hist, hi, tab, mine = [], savedAt, raf, looking = false, geo = null;
let lookCat = 'แนะนำ', adjG = 'light', adj = 'exp', hm = 'sa', hc = 'r', cch = 'm', cpt = 2, cropKey = 'z', faceG = 'skin', face = 'skn', decoG = 'text', txtI = -1;
const brush = { heal: 14, push: 75, big: 45, small: 45, paint: 18 };
const view1 = { s: 1, x: 0, y: 0 };
const E = $('#edCv');
const copy = o => JSON.parse(JSON.stringify(o));
const bare = e => JSON.stringify([Object.keys(ZERO).map(k => e.v[k] || 0), e.crop, e.ret, e.wrp, e.txt, e.frm]);
const painting = () => PAINTS.some(p => p[0] === face);
const faceTool = () => tab === 'face' && !SKIN.some(s => s[0] === face);
const brushKey = () => painting() ? 'paint' : face;
const brushR = () => .006 + brush[brushKey()] / 100 * .14; // เทียบด้านยาวของรูปเต็ม

async function openEdit() {
  try { img = await loadImg(ph.blob); } catch { return toast('เปิดภาพนี้ไม่ได้ ลองปิดแล้วเปิดแอพใหม่'); }
  mine = await DB.get('kv', 'mine') || [];
  ed = fullEdit(ph.edit ? copy(ph.edit) : null);
  if (ed.lut && !LUTS.has(ed.lut)) { const L = await DB.get('kv', 'lut:' + ed.lut); if (L) LUTS.set(ed.lut, L); }
  if (ed.txt.length) await loadFonts(ed.txt);
  small = renderPhoto(img, newEdit(), 180);
  hist = [copy(ed)]; hi = 0; savedAt = JSON.stringify(ed); looking = false; tab = 'preset'; txtI = -1; lookCat = 'แนะนำ'; resetView();
  show('edit'); drawPanel(); paint();
}
// fast = ระหว่างลาก ใช้ภาพเล็กลงให้ลื่น
function paint(fast) {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    const o = renderPhoto(img, looking ? { ...newEdit(), crop: ed.crop } : ed, fast === true ? 640 : 1100, { keep: true }), g = E.getContext('2d');
    E.width = o.width; E.height = o.height; g.drawImage(o, 0, 0); geo = o.geo;
    const two = (w, f) => { g.lineWidth = E.width / w; g.strokeStyle = '#0006'; f(); g.lineWidth = E.width / w / 2; g.strokeStyle = '#fff'; f(); };
    if (tab === 'crop') two(200, () => { g.beginPath(); for (const t of [1 / 3, 2 / 3]) { g.moveTo(geo.x + geo.w * t, geo.y); g.lineTo(geo.x + geo.w * t, geo.y + geo.h); g.moveTo(geo.x, geo.y + geo.h * t); g.lineTo(geo.x + geo.w, geo.y + geo.h * t); } g.stroke(); });
    const b = tab === 'deco' && !looking && geo.boxes[txtI];
    if (b) { const m = E.width * .015; two(150, () => { g.setLineDash([m, m * .7]); g.strokeRect(b.x - m, b.y - m * .5, b.w + 2 * m, b.h + m); g.setLineDash([]); }); }
  });
  $('#undo').disabled = hi === 0; $('#redo').disabled = hi === hist.length - 1;
  $('#looking').hidden = !looking;
}
function commit() {
  if (JSON.stringify(ed) !== JSON.stringify(hist[hi])) { hist = hist.slice(0, hi + 1); hist.push(copy(ed)); if (hist.length > 60) hist.shift(); hi = hist.length - 1; }
  paint();
}
const step = n => { hi += n; ed = copy(hist[hi]); if (txtI >= ed.txt.length) txtI = -1; drawPanel(); paint(); };
$('#undo').onclick = () => step(-1); $('#redo').onclick = () => step(1);

/* ---------- ชิ้นส่วนของแผงเครื่องมือ ---------- */
const mix = (v, amt) => Object.fromEntries(Object.keys(ZERO).map(k => [k, ['sth', 'hth'].includes(k) ? v[k] || 0 : Math.round((v[k] || 0) * amt / 100)]));
const kept = () => Object.fromEntries(KEEP.map(k => [k, ed.v[k]])), LOOKK = Object.keys(ZERO).filter(k => !KEEP.includes(k));
const same = (a, b) => LOOKK.every(k => (a[k] || 0) === (b[k] || 0));
const knob = (attr, inner, label, o = {}) => `<button class="knob${o.val ? ' set' : ''}" ${attr} ${o.on === undefined ? '' : `aria-pressed="${o.on}"`}><i>${o.val ? `<b>${o.val}</b>` : PATHS[inner] ? icon(inner) : inner}</i><span>${label}</span></button>`;
const dot = c => `<em class="dot" style="background:${c}"></em>`;
const dial = (id, label, val, min, max, by = 1, unit = '') => `<div class="dial"><label for="${id}">${label}</label><output for="${id}">${val}${unit}</output><input type="range" id="${id}" min="${min}" max="${max}" step="${by}" value="${val}"></div>`;
const segs = (l, cur, name) => `<div class="segs scroll" role="group" aria-label="${name}">${l.map(([k, n, on]) => `<button data-s="${esc(k)}" aria-pressed="${k === cur}"${on ? ' class="on"' : ''}>${esc(n)}</button>`).join('')}</div>`;
const tip = s => `<p class="tip">${s}</p>`;
let lastKey = '', scrolls = {};
function put(html, key) { // เปลี่ยนแผง โดยจำตำแหน่งเลื่อนของแต่ละแถว
  const P = $('#panel'); $$('.scroll', P).forEach((s, i) => scrolls[(i ? lastKey : tab0) + i] = s.scrollLeft);
  P.innerHTML = html; lastKey = key; tab0 = tab; $$('.scroll', P).forEach((s, i) => s.scrollLeft = scrolls[(i ? key : tab) + i] || 0); paintRanges(P); return P;
}
let tab0 = '';
const focusOn = s => $(s, $('#panel'))?.focus({ preventScroll: true });
function range(id, set, done = commit, unit = '') {
  const s = $('#' + id); if (!s) return;
  s.oninput = () => { if (+s.min < 0 && +s.max >= 50 && Math.abs(s.value) <= 3) { s.value = 0; paintRange(s); } set(+s.value); $('#panel output').textContent = s.value + unit; paint(true); };
  s.onchange = () => done();
}
function onSeg(f) { const s = $('.segs', $('#panel')); s.onclick = e => { const b = e.target.closest('button'); if (b) { f(b.dataset.s); drawPanel(); paint(); focusOn(`[data-s="${CSS.escape(b.dataset.s)}"]`); } }; }
const HINTS = { preset: 'แตะค้างที่รูปเพื่อดูก่อนแต่ง', adj: 'แตะค้างที่รูปเพื่อดูก่อนแต่ง', crop: 'ลากรูปเพื่อเลื่อน ใช้สองนิ้วขยาย' };
function hint() {
  if (tab === 'face') return { heal: 'แตะตรงสิวหรือจุดที่อยากลบ', push: 'ลากขอบแก้มหรือลำตัวเข้าด้านใน', big: 'แตะที่ดวงตาเพื่อขยาย', small: 'แตะจุดที่อยากให้เล็กลง' }[face] || (painting() ? 'ระบายบนรูป ใช้สองนิ้วซูมให้ใกล้ขึ้น' : HINTS.adj);
  if (tab === 'deco') return ed.txt.length && decoG === 'text' ? 'ลากข้อความเพื่อย้ายที่' : HINTS.adj;
  if (tab === 'adj' && adjG === 'fx' && ['bok', 'bks'].includes(adj)) return 'แตะรูปตรงจุดที่อยากให้ชัด';
  if (tab === 'adj' && adjG === 'curve') return 'ลากจุดบนเส้น หรือใช้แถบเลื่อน';
  return HINTS[tab];
}
function drawPanel() {
  $$('#edTabs button').forEach(b => b.setAttribute('aria-current', b.dataset.t === tab ? 'page' : 'false'));
  $('#edHint').textContent = hint(); E.tabIndex = tab === 'crop' || tab === 'deco' ? 0 : -1;
  ({ preset: panelPreset, adj: panelAdj, face: panelFace, deco: panelDeco, crop: panelCrop })[tab]();
  $('#curve').toggleAttribute('hidden', !(tab === 'adj' && adjG === 'curve')); if (tab === 'adj' && adjG === 'curve') drawCurve();
}

/* ---------- แบบร่าง ---------- */
function presetsIn(c) {
  const by = id => PRESETS.find(p => p.id === id), none = by('none');
  if (c === 'ของฉัน') return [none, ...mine];
  if (c !== 'แนะนำ') return [none, ...PRESETS.filter(p => p.g === c)];
  const own = [...PRESETS, ...mine].find(p => p.id === ph.preset && p.id !== 'none'), l = [none];
  if (own) l.push({ ...own, rec: 1 }); if (ph.tone) l.push({ id: 'tone', n: presetName('tone'), v: { ...ZERO, ...ph.tone }, rec: !own });
  return [...l, ...TOP.filter(i => i !== own?.id).map(by)];
}
const findPreset = id => id === 'tone' && ph.tone ? { id, n: presetName('tone'), v: { ...ZERO, ...ph.tone } } : [...PRESETS, ...mine].find(p => p.id === id);
async function panelPreset() {
  const l = presetsIn(lookCat), now = findPreset(ed.preset), amt = ed.amt ?? 100, own = lookCat === 'ของฉัน';
  const live = now && now.id !== 'none' && same(ed.v, mix(now.v, amt)); // ถ้าปรับเองทับไปแล้ว ไม่ให้แถบนี้ล้างค่าที่ปรับ
  const P = put(segs(['แนะนำ', 'ของฉัน', ...LOOKSETS.map(x => x[0])].map(c => [c, c]), lookCat, 'หมวดแบบร่าง')
    + (live ? dial('amt', 'ความเข้ม', amt, 0, 100) : tip(now && now.id !== 'none' ? `ปรับเพิ่มจากแบบ "${esc(now.n)}" แล้ว` : own ? 'ใช้ไฟล์ Lightroom (.xmp .dng) หรือ LUT (.cube) ที่โหลดมาได้' : `มี ${PRESETS.length - 1} แบบ แตะเพื่อลอง แล้วปรับความเข้มได้`))
    + `<div class="presets scroll">${own ? `<button id="imp"><i>${icon('plus')}</i><span>นำเข้าไฟล์</span></button>` : ''}${l.map(p => `<button data-p="${esc(p.id)}" aria-pressed="${ed.preset === p.id}"><canvas width="80" height="72"></canvas><span>${esc(p.n)}</span>${p.rec ? '<small>เข้ากับภาพนี้</small>' : ''}</button>`).join('')}${own && mine.some(p => p.id === ed.preset) ? `<button id="rm"><i>${icon('trash')}</i><span>ลบแบบที่เลือก</span></button>` : ''}</div>`, 'preset' + lookCat);
  onSeg(c => lookCat = c);
  range('amt', x => { ed.amt = x; ed.v = { ...mix(now.v, x), ...kept() }; });
  $('.presets', P).onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'imp') return $('#pickLook').click();
    if (b.id === 'rm') { const p = mine.find(x => x.id === ed.preset); if (!await ask(`ลบแบบ "${p.n}" ออกจากของฉันไหม`, 'ลบ')) return; mine = mine.filter(x => x !== p); await DB.put('kv', mine, 'mine'); return drawPanel(); }
    const p = findPreset(b.dataset.p); if (!await needLut(p)) return toast('ไม่พบไฟล์ LUT ของแบบนี้ ลองนำเข้าใหม่');
    ed.preset = p.id; ed.amt = 100; ed.lut = p.lut || null; ed.v = { ...mix(p.v, 100), ...kept() }; commit(); drawPanel(); focusOn(`[data-p="${CSS.escape(p.id)}"]`);
  };
  // วาดรูปตัวอย่างทีละอันเมื่อเลื่อนมาเห็น แผงจึงเปิดเร็ว
  const io = new IntersectionObserver(async es => { for (const x of es) if (x.isIntersecting) { io.unobserve(x.target); const p = l.find(q => q.id === x.target.dataset.p); if (await needLut(p)) $('canvas', x.target)?.replaceWith(renderPhoto(small, { ...newEdit(), lut: p.lut || null, v: p.v }, 180, { n: 17 })); } }, { root: $('.presets', P), rootMargin: '120px' });
  $$('[data-p]', P).forEach(b => io.observe(b));
}
async function needLut(p) { if (!p?.lut || LUTS.has(p.lut)) return true; const L = await DB.get('kv', 'lut:' + p.lut); if (L) LUTS.set(p.lut, L); return !!L; }
$('#pickLook').onchange = async e => {
  const f = [...e.target.files]; e.target.value = ''; if (!f.length) return; toast('กำลังอ่านไฟล์');
  const { ok, bad } = await readPresets(f);
  try { for (const p of ok) { const id = crypto.randomUUID(); if (p.cube) { await DB.put('kv', p.cube, 'lut:' + id); LUTS.set(id, p.cube); } mine.push({ id, n: p.n, v: p.v, lut: p.cube ? id : null }); } await DB.put('kv', mine, 'mine'); } catch { return toast('พื้นที่เต็ม เก็บแบบไม่ครบ ลบของเก่าแล้วลองใหม่'); }
  lookCat = 'ของฉัน'; drawPanel();
  toast(!ok.length ? 'อ่านไฟล์ไม่ได้ ใช้ .xmp .dng .lrtemplate .cube หรือ .zip' : `เพิ่ม ${ok.length} แบบแล้ว${bad ? ` อ่านไม่ได้ ${bad} ไฟล์` : ''}`);
};

/* ---------- ปรับเอง ---------- */
const keyUsed = k => k === 'hsl' ? HSLM.some(m => HUES.some(h => ed.v[m[0] + '_' + h[0]])) : k === 'curve' ? CHANS.some(c => CURVE_X.some((_, i) => ed.v['c' + c[0] + i])) : GROUPS.find(g => g[0] === k)[2].some(s => ed.v[s[0]] && !['sth', 'hth', 'bks'].includes(s[0]));
const hueTrack = 'linear-gradient(90deg,#e5392f,#f1d130,#3fa650,#35b9bd,#3466d6,#e052a8,#e5392f)';
function panelAdj() {
  const top = segs(GROUPS.map(g => [g[0], g[1], keyUsed(g[0])]), adjG, 'กลุ่มเครื่องมือ'), v = ed.v; let key, html, d;
  if (adjG === 'hsl') {
    key = hm + '_' + hc; d = dial('s-adj', `${HSLM.find(m => m[0] === hm)[1]}: ${HUES.find(h => h[0] === hc)[1]}`, v[key], -100, 100);
    html = HUES.map(h => knob(`data-h="${h[0]}"`, dot(h[3]), h[1], { on: h[0] === hc, val: v[hm + '_' + h[0]] })).join('') + '<hr>' + HSLM.map(m => knob(`data-m="${m[0]}"`, m[2], m[1], { on: m[0] === hm })).join('');
  } else if (adjG === 'curve') {
    key = 'c' + cch + cpt; d = dial('s-adj', CURVE_N[cpt], v[key], -100, 100);
    html = CHANS.map(c => knob(`data-c="${c[0]}"`, dot(c[2]), c[1], { on: c[0] === cch })).join('') + '<hr>' + CURVE_N.map((n, i) => knob(`data-i="${i}"`, String(i + 1), n, { on: i === cpt, val: v['c' + cch + i] })).join('');
  } else {
    const g = GROUPS.find(x => x[0] === adjG)[2]; if (!g.some(s => s[0] === adj)) adj = g[0][0];
    const [k, n, a, b] = g.find(s => s[0] === adj); key = k; d = dial('s-adj', n, v[k], a, b);
    html = (adjG === 'light' ? knob('id="auto"', 'wand', 'อัตโนมัติ') : '') + g.map(s => knob(`data-k="${s[0]}"`, s[0], s[1], { on: s[0] === k, val: ['sth', 'hth'].includes(s[0]) ? 0 : v[s[0]] })).join('') + (['bok', 'bks'].includes(k) ? '<hr>' + knob('id="fshP"', 'body', 'ทรงคน', { on: ed.fsh?.k === 'p' }) + knob('id="fshR"', 'bks', 'วงกลม', { on: ed.fsh?.k !== 'p' }) : '');
  }
  const P = put(top + d + `<div class="knobs scroll">${html}<hr>${knob('id="keep"', 'save', 'เก็บเป็นแบบ')}${knob('id="zero"', 'reset', 'ล้างกลุ่มนี้')}</div>`, 'adj' + adjG);
  if (['sth', 'hth'].includes(key)) $('#s-adj').style.setProperty('--hue', hueTrack), $('#s-adj').classList.add('hue');
  onSeg(s => adjG = s);
  range('s-adj', x => { v[key] = x; const amt = { sth: 'sta', hth: 'hta' }[key]; if (amt && !v[amt]) v[amt] = 25; if (adjG === 'curve') drawCurve(); }, () => { commit(); drawPanel(); focusOn('#s-adj'); });
  $('.knobs', P).onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.k) adj = s.k; else if (s.h) hc = s.h; else if (s.m) hm = s.m; else if (s.c) cch = s.c; else if (s.i) cpt = +s.i;
    else if (b.id === 'auto') { ed.v = { ...autoTone(small), ...kept() }; ed.preset = 'none'; ed.lut = null; commit(); toast('ปรับแสงและสีให้แล้ว แก้ต่อได้'); }
    else if (b.id === 'fshP' || b.id === 'fshR') { ed.fsh = b.id === 'fshP' ? { k: 'p', s: .09 } : null; if (!ed.v.bok) ed.v.bok = 50; commit(); }
    else if (b.id === 'zero') { const ks = adjG === 'hsl' ? HSLM.flatMap(m => HUES.map(h => m[0] + '_' + h[0])) : adjG === 'curve' ? CHANS.flatMap(c => CURVE_X.map((_, i) => 'c' + c[0] + i)) : GROUPS.find(g => g[0] === adjG)[2].map(x => x[0]); ks.forEach(k => ed.v[k] = 0); commit(); }
    else if (b.id === 'keep') {
      if (same(ed.v, ZERO)) return toast('ปรับค่าก่อน แล้วค่อยเก็บเป็นแบบของคุณ');
      const p = { id: crypto.randomUUID(), n: 'ของฉัน ' + (mine.length + 1), v: { ...ed.v, ...Object.fromEntries(KEEP.map(k => [k, 0])) }, lut: ed.lut }; mine.push(p); await DB.put('kv', mine, 'mine'); ed.preset = p.id; ed.amt = 100; commit(); return toast(`เก็บเป็น "${p.n}" ในหมวดของฉันแล้ว`);
    }
    drawPanel(); focusOn(b.id ? '#' + b.id : Object.entries(s).map(([k, x]) => `[data-${k}="${x}"]`)[0]); $('#edHint').textContent = hint();
  };
}
function drawCurve() {
  const S = $('#curve'), Y = i => clamp(CURVE_X[i] + ed.v['c' + cch + i], 0, 255), t = curveTable(CURVE_X.map((_, i) => ed.v['c' + cch + i])), col = CHANS.find(c => c[0] === cch)[2]; let d = '';
  for (let x = 0; x < 256; x += 5) d += `${x ? 'L' : 'M'}${x} ${255 - (t ? t[x] : x)}`;
  S.innerHTML = `<rect x="-12" y="-12" width="279" height="279" rx="14" class="bg"/><path class="gl" d="M0 64H255M0 128H255M0 192H255M64 0V255M128 0V255M192 0V255M0 255L255 0"/><path class="ln" d="${d}" stroke="${col}"/>${CURVE_X.map((x, i) => `<circle cx="${x}" cy="${255 - Y(i)}" r="${i === cpt ? 13 : 9}" fill="${i === cpt ? col : '#141010'}" stroke="${col}"/>`).join('')}`;
}
{ const S = $('#curve'); let on = false;
  const mv = e => { const r = S.getBoundingClientRect(), y = 255 + 12 - (e.clientY - r.top) / r.height * 279; ed.v['c' + cch + cpt] = Math.round(clamp(y - CURVE_X[cpt], -100, 100)); drawCurve(); const s = $('#s-adj'); s.value = ed.v['c' + cch + cpt]; paintRange(s); $('#panel output').textContent = s.value; paint(true); };
  S.onpointerdown = e => { S.setPointerCapture(e.pointerId); const r = S.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 279 - 12; cpt = CURVE_X.reduce((b, c, i) => Math.abs(c - x) < Math.abs(CURVE_X[b] - x) ? i : b, 0); drawPanel(); on = true; };
  S.onpointermove = e => on && mv(e); S.onpointerup = S.onpointercancel = () => { if (on) { on = false; commit(); drawPanel(); } };
}

/* ---------- หน้าสวย ---------- */
const FACEG = [['skin', 'ผิว', ['skn', 'wtn', 'rsy', 'heal']], ['shape', 'ปั้นรูป', ['push', 'big', 'small']], ['make', 'แต่งหน้า', PAINTS.map(p => p[0])]];
const TOOLS = { heal: ['heal', 'ลบสิว'], push: ['push', 'หน้าเรียว'], big: ['eye', 'ตาโต'], small: ['shrink', 'ย่อเล็ก'] };
function panelFace() {
  const g = FACEG.find(x => x[0] === faceG), sk = SKIN.find(s => s[0] === face), pt = PAINTS.find(p => p[0] === face);
  const used = { skin: SKIN.some(s => ed.v[s[0]]) || ed.ret.some(r => r.k === 'heal'), shape: ed.wrp.length, make: ed.ret.some(r => r.k !== 'heal') };
  const P = put(segs(FACEG.map(x => [x[0], x[1], used[x[0]]]), faceG, 'กลุ่มหน้าสวย') + (sk ? dial('s-f', sk[1], ed.v[face], sk[2], sk[3]) : dial('s-f', 'ขนาดหัวแปรง', brush[brushKey()], 1, 100))
    + `<div class="knobs scroll">${g[2].map(k => { const s = SKIN.find(x => x[0] === k), p = PAINTS.find(x => x[0] === k); return s ? knob(`data-f="${k}"`, k, s[1], { on: k === face, val: ed.v[k] }) : p ? knob(`data-f="${k}"`, dot(p[2]), p[1], { on: k === face }) : knob(`data-f="${k}"`, TOOLS[k][0], TOOLS[k][1], { on: k === face }); }).join('')}<hr>${knob('id="fz"', 'zoom', view1.s > 1 ? 'ดูเต็มภาพ' : 'ซูมใกล้')}${knob('id="fclr"', 'reset', 'ล้างกลุ่มนี้')}</div>`, 'face' + faceG);
  onSeg(s => { faceG = s; face = FACEG.find(x => x[0] === s)[2][0]; });
  if (sk) range('s-f', x => ed.v[face] = x, () => { commit(); drawPanel(); focusOn('#s-f'); });
  else { const s = $('#s-f'); s.oninput = () => { brush[brushKey()] = +s.value; $('#panel output').textContent = s.value; ringAt(null); }; s.onchange = () => $('#ring').hidden = true; }
  $('.knobs', P).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f) face = b.dataset.f;
    else if (b.id === 'fz') { if (view1.s > 1) resetView(); else setView(2.5, 0, 0); }
    else { if (faceG === 'skin') { SKIN.forEach(s => ed.v[s[0]] = 0); ed.ret = ed.ret.filter(r => r.k !== 'heal'); } else if (faceG === 'shape') ed.wrp = []; else ed.ret = ed.ret.filter(r => r.k === 'heal'); commit(); }
    drawPanel(); focusOn(b.id ? '#' + b.id : `[data-f="${b.dataset.f}"]`);
  };
}

/* ---------- ตกแต่ง ---------- */
function panelDeco() {
  const t = ed.txt[txtI], has = decoG === 'text';
  const P = put(segs([['text', 'ข้อความ', ed.txt.length], ['frame', 'กรอบ', ed.frm !== 'none']], decoG, 'กลุ่มตกแต่ง')
    + (has ? t ? dial('s-t', 'ขนาด', Math.round(t.s * 400), 8, 100) : tip('เพิ่มข้อความหรืออีโมจิ แล้วลากไปวาง') : tip('กรอบอยู่ด้านนอก ไม่ทับรูป'))
    + `<div class="knobs scroll">${has ? knob('id="tadd"', 'plus', 'เพิ่ม') + knob('id="tdate"', 'timer', 'วันที่') + (t ? knob('id="tedit"', 'text', 'แก้คำ') + knob('id="tdel"', 'trash', 'ลบ') + '<hr>' + FONTS.map((f, i) => knob(`data-n="${i}"`, `<span style="font-family:'${f[0]}',Anuphan">กข</span>`, f[1], { on: t.f === i })).join('') + '<hr>' + TCOL.map((c, i) => knob(`data-o="${c}"`, dot(c), ['ขาว', 'ดำ', 'แดง', 'เหลือง', 'ส้ม', 'ชมพู', 'ฟ้า', 'เขียว'][i], { on: t.c === c })).join('') : '')
      : FRAMES.map(f => knob(`data-r="${f[0]}"`, `<em class="fr fr-${f[0]}"></em>`, f[1], { on: ed.frm === f[0] })).join('')}</div>`, 'deco' + decoG + !!t);
  onSeg(s => decoG = s);
  range('s-t', x => t.s = x / 400);
  $('.knobs', P).onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const s = b.dataset, add = o => { ed.txt.push({ x: .5, y: .8, s: .09, c: '#ffffff', f: 0, ...o }); txtI = ed.txt.length - 1; };
    if (s.r) ed.frm = s.r; else if (s.n) t.f = +s.n; else if (s.o) t.c = s.o;
    else if (b.id === 'tdate') { const d = new Date(ph.at), z = n => String(n).padStart(2, '0'); add({ t: `${z(d.getDate())} ${z(d.getMonth() + 1)} '${String(d.getFullYear()).slice(2)}`, x: .82, y: .94, s: .05, c: '#ff9d3c', f: 4 }); }
    else if (b.id === 'tadd') { const q = await askText(''); if (!q) return; add({ t: q }); }
    else if (b.id === 'tedit') { const q = await askText(t.t); if (!q) return; t.t = q; }
    else if (b.id === 'tdel') { ed.txt.splice(txtI, 1); txtI = ed.txt.length - 1; }
    if (ed.txt.length) await loadFonts(ed.txt);
    commit(); drawPanel(); focusOn(b.id ? '#' + b.id : Object.entries(s).map(([k, x]) => `[data-${k}="${x}"]`)[0]);
  };
}
function askText(old) {
  return new Promise(ok => {
    const d = document.createElement('dialog'); d.className = 'ask';
    d.innerHTML = `<form method="dialog"><label>ข้อความบนภาพ<textarea rows="2" maxlength="80">${esc(old)}</textarea></label><p>ใส่อีโมจิเป็นสติกเกอร์ได้</p><div class="row"><button class="btn" type="button">ยกเลิก</button><button class="btn main" value="1">ใช้ข้อความนี้</button></div></form>`;
    document.body.append(d); let v = ''; $('.btn', d).onclick = () => d.close(); $('form', d).onsubmit = () => v = $('textarea', d).value.trim();
    d.onclose = () => { d.remove(); ok(v); }; d.showModal(); $('textarea', d).select();
  });
}

/* ---------- ครอป ---------- */
function panelCrop() {
  const c = ed.crop, zoomed = cropKey === 'z';
  const P = put((zoomed ? dial('cr', 'ขยาย', c.z, 1, 4, .05, 'x') : dial('cr', 'ปรับให้ตรง', c.ang, -20, 20, .5, '°'))
    + `<div class="knobs scroll">${knob('data-c="z"', 'zoom', 'ขยาย', { on: zoomed })}${knob('data-c="ang"', 'level', 'ปรับให้ตรง', { on: !zoomed })}<hr>${['free', ...Object.keys(RATIOS)].map(r => knob(`data-r="${r}"`, `<em style="aspect-ratio:${r === 'free' ? '5/4;border-style:dashed' : r.replace(':', '/')}"></em>`, r === 'free' ? 'เดิม' : r, { on: c.ratio === r })).join('')}<hr>${knob('id="rot"', 'swap', 'หมุน 90°')}${knob('id="mir"', 'flip', 'กลับด้าน')}</div>`, 'crop');
  range('cr', x => c[cropKey] = x, commit, zoomed ? 'x' : '°');
  $('.knobs', P).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) cropKey = b.dataset.c; else if (b.dataset.r) { c.ratio = b.dataset.r; c.ox = c.oy = 0; }
    else if (b.id === 'rot') { c.rot = (c.rot + 90) % 360; c.ox = c.oy = 0; } else c.flip = !c.flip;
    commit(); drawPanel(); focusOn(b.id ? '#' + b.id : b.dataset.c ? `[data-c="${b.dataset.c}"]` : `[data-r="${b.dataset.r}"]`);
  };
}
$('#edTabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; if (tab === 'crop') resetView(); drawPanel(); paint(); } };

/* ---------- นิ้วบนรูป ---------- */
const fingers = new Map(); let gap = null, act = null;
const look1 = on => { if (looking !== on) { looking = on; paint(); } };
function setView(s, x, y) { const r = E.offsetWidth * (s - 1) / 2, q = E.offsetHeight * (s - 1) / 2; view1.s = s; view1.x = clamp(x, -r, r); view1.y = clamp(y, -q, q); E.style.transform = s > 1 ? `translate(${view1.x}px,${view1.y}px) scale(${s})` : ''; }
function resetView() { setView(1, 0, 0); }
function slide(dx, dy) { // dx,dy เป็นสัดส่วนของกรอบ
  const c = ed.crop, b = cropBox(img, c), f = c.flip ? -1 : 1;
  if (b.mx > .5) c.ox = clamp(c.ox - f * dx * b.w / b.mx, -1, 1);
  if (b.my > .5) c.oy = clamp(c.oy - dy * b.h / b.my, -1, 1);
}
const px = e => { const r = E.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * E.width, (e.clientY - r.top) / r.height * E.height]; };
const uv = p => { const q = geo.toImg(p[0] - geo.x, p[1] - geo.y); return [q[0] * geo.asp[0], q[1] * geo.asp[1]]; }; // หน่วยด้านยาว = 1 หลังปั้น
const src = u => { const o = [0, 0]; if (geo.field) fieldAt(geo.field, u[0], u[1], o); return [(u[0] + o[0]) / geo.asp[0], (u[1] + o[1]) / geo.asp[1]]; }; // กลับไปตำแหน่งก่อนปั้น
const rid = () => Math.random().toString(36).slice(2, 9), rd = x => Math.round(x * 1e5) / 1e5;
function ringAt(e) { // วงบอกขนาดแปรง
  const R = $('#ring'), P = $('.pic', $('#v-edit')).getBoundingClientRect(), r = E.getBoundingClientRect(), b = cropBox(img, ed.crop), d = brushR() * 2 * Math.max(b.iw, b.ih) / b.w * (geo.w / E.width) * r.width;
  R.hidden = false; R.style.width = R.style.height = d + 'px'; R.style.left = (e ? e.clientX : r.left + r.width / 2) - P.left + 'px'; R.style.top = (e ? e.clientY : r.top + r.height / 2) - P.top + 'px';
}
function begin(e) {
  const p = px(e), u = uv(p), r = brushR();
  if (tab === 'crop') return { k: 'crop' };
  if (faceTool()) {
    ringAt(e); const undo = copy({ ret: ed.ret, wrp: ed.wrp });
    if (face === 'push') return { k: 'push', at: u, undo };
    if (painting()) return { k: 'paint', p: src(u).map(rd), last: p, undo };
    return { k: 'tap', undo };
  }
  if (tab === 'deco' && decoG === 'text' && ed.txt.length) {
    const m = E.width * .03; let i = geo.boxes.findLastIndex(b => p[0] > b.x - m && p[0] < b.x + b.w + m && p[1] > b.y - m && p[1] < b.y + b.h + m);
    if (i >= 0) { if (i !== txtI) { txtI = i; drawPanel(); } return { k: 'text', at: p }; }
  }
  if (tab === 'adj' && adjG === 'fx' && ['bok', 'bks'].includes(adj)) { ed.foc = [rd(clamp((p[0] - geo.x) / geo.w, 0, 1)), rd(clamp((p[1] - geo.y) / geo.h, 0, 1))]; if (!ed.v.bok) { ed.v.bok = 50; drawPanel(); } paint(); return { k: 'focus' }; }
  look1(true); return { k: 'look' };
}
function cancelAct() { if (act?.undo) { Object.assign(ed, act.undo); paint(); } look1(false); $('#ring').hidden = true; act = null; }
E.onpointerdown = e => {
  E.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); gap = null;
  if (fingers.size === 1) act = geo && begin(e); else if (tab !== 'crop') cancelAct(); // นิ้วที่สองลงมา = ซูม ไม่ใช่วาด
};
E.onpointermove = e => {
  const o = fingers.get(e.pointerId); if (!o) return; fingers.set(e.pointerId, [e.clientX, e.clientY]);
  const r = E.getBoundingClientRect(), n = fingers.size, dx = e.clientX - o[0], dy = e.clientY - o[1];
  if (n === 2) {
    const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (gap && tab === 'crop') { ed.crop.z = clamp(Math.round(ed.crop.z * d / gap * 100) / 100, 1, 4); const s = $('#cr'); if (cropKey === 'z' && s) { s.value = ed.crop.z; paintRange(s); $('#panel output').textContent = ed.crop.z + 'x'; } }
    else if (gap) setView(clamp(view1.s * d / gap, 1, 6), view1.x + dx / 2, view1.y + dy / 2);
    gap = d;
  }
  if (tab === 'crop') { slide(dx / r.width / n, dy / r.height / n); return paint(true); }
  if (n > 1 || !act) return;
  const p = px(e);
  if (act.k === 'push') {
    ringAt(e); const u = uv(p), R = brushR(); let vx = u[0] - act.at[0], vy = u[1] - act.at[1], d = Math.hypot(vx, vy); if (d < R * .08) return;
    const m = Math.ceil(d / (R * .3)); vx /= m; vy /= m; // แบ่งช่วงสั้นๆ ภาพจะได้ไม่พับ
    for (let i = 1; i <= m; i++) ed.wrp.push({ id: rid(), x: rd(act.at[0] + vx * i), y: rd(act.at[1] + vy * i), r: rd(R), dx: rd(vx * .45), dy: rd(vy * .45) });
    act.at = u; paint(true);
  } else if (act.k === 'paint') {
    ringAt(e); if (Math.hypot(p[0] - act.last[0], p[1] - act.last[1]) < 4) return;
    const b = cropBox(img, ed.crop), g = E.getContext('2d'); g.save(); g.globalAlpha = .35; g.strokeStyle = PAINTS.find(x => x[0] === face)[2]; g.lineCap = 'round'; g.lineWidth = brushR() * 1.4 * Math.max(b.iw, b.ih) / b.w * geo.w; g.beginPath(); g.moveTo(...act.last); g.lineTo(...p); g.stroke(); g.restore();
    act.p.push(...src(uv(p)).map(rd)); act.last = p;
  } else if (act.k === 'text') { const t = ed.txt[txtI]; t.x = rd(clamp(t.x + (p[0] - act.at[0]) / E.width, 0, 1)); t.y = rd(clamp(t.y + (p[1] - act.at[1]) / E.height, 0, 1)); act.at = p; paint(true); }
};
E.onpointerup = E.onpointercancel = e => {
  if (!fingers.delete(e.pointerId)) return; gap = null; const a = act; if (fingers.size) return;
  act = null; $('#ring').hidden = true; if (tab === 'crop') return commit();
  if (!a) return drawPanel(); if (a.k === 'look') return look1(false);
  if (e.type === 'pointercancel') { if (a.undo) Object.assign(ed, a.undo); return paint(); }
  const u = uv(px(e)), R = rd(brushR());
  if (a.k === 'paint') ed.ret.push({ id: rid(), k: face, r: R, p: a.p });
  if (a.k === 'tap') {
    if (face === 'heal') { const m = [...retMem.values()].at(-1)?.base || renderPhoto(img, newEdit(), 1100), p = src(u).map(rd), d = healFrom(cx2(m), m.width, m.height, p[0], p[1], R); if (!d) return toast('จุดนี้ชิดขอบเกินไป ลองลดขนาดแปรง'); ed.ret.push({ id: rid(), k: 'heal', r: R, p, d: d.map(rd) }); }
    else ed.wrp.push({ id: rid(), x: rd(u[0]), y: rd(u[1]), r: R, s: face === 'big' ? .16 : -.16 });
  }
  commit(); if (a.k !== 'text') drawPanel();
};
E.oncontextmenu = e => e.preventDefault();
E.addEventListener('wheel', e => { if (tab === 'crop') return; e.preventDefault(); setView(clamp(view1.s * (e.deltaY < 0 ? 1.15 : .87), 1, 6), view1.x, view1.y); }, { passive: false });
E.onkeydown = e => {
  const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], t = ed.txt[txtI]; if (!m) return;
  if (tab === 'crop') slide(-m[0] * .05, -m[1] * .05); else if (tab === 'deco' && t) { t.x = rd(clamp(t.x + m[0] * .02, 0, 1)); t.y = rd(clamp(t.y + m[1] * .02, 0, 1)); } else return;
  e.preventDefault(); commit();
};
const cmp = $('#cmp');
cmp.onpointerdown = () => look1(true); cmp.onpointerup = cmp.onpointerleave = cmp.onpointercancel = () => look1(false);
cmp.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') look1(true); }; cmp.onkeyup = cmp.onblur = () => look1(false);
$('#edBack').onclick = async () => { if (JSON.stringify(ed) === savedAt || await ask('ยังไม่ได้บันทึก ทิ้งการแต่งครั้งนี้ไหม', 'ทิ้ง', 'แต่งต่อ')) openPhoto(ph.id); };
$('#edSave').onclick = async e => {
  const b = e.currentTarget; b.disabled = true; b.textContent = 'กำลังบันทึก';
  try {
    await new Promise(r => setTimeout(r, 30)); // ให้ปุ่มเปลี่ยนข้อความก่อนเริ่มงานหนัก
    const plain = bare(ed) === bare(newEdit()); if (ed.txt.length) await loadFonts(ed.txt);
    const cv = renderPhoto(img, ed, 4096), out = plain ? null : await toBlob(cv);
    if (!plain && !out) throw new Error('แปลงรูปไม่ได้');
    ph.edit = plain ? null : copy(ed); ph.por = false; ph.out = out; ph.thumb = thumbOf(cv);
    await DB.put('photo', ph); refreshLast(); toast(plain ? 'ใช้ภาพต้นฉบับ' : 'บันทึกในคลังแล้ว ต้นฉบับยังอยู่'); retMem.clear(); await openPhoto(ph.id);
  } catch (e) { toast(e?.name === 'QuotaExceededError' ? 'พื้นที่เต็ม ลบภาพเก่าแล้วลองใหม่' : 'บันทึกไม่สำเร็จ ลองอีกครั้ง'); }
  b.disabled = false; b.textContent = 'บันทึก';
};
