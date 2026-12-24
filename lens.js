/* ---------- แตะโฟกัส ปรับแสง หลังเบลอ ----------
   คุมกล้องจริงเมื่อมือถือเปิดให้ (เช่น Chrome บน Android) ถ้าไม่ได้ ปรับแสงในภาพแทน ให้ภาพที่ได้ตรงกับที่เห็น */
const F = $('#finder'), DOF = $('#dof');
let ev = 0, evHw = 0, auto = 0, ctl = {}, focus = null, por = false, porAmt = 55, porSize = 0, lensTab = null, told = false, boxT, dofT, ctlQ = Promise.resolve();
const track = () => stream?.getVideoTracks()[0], caps = () => track()?.getCapabilities?.() || {};
const EVMAX = 2, soften = () => ev + auto - evHw; // แสงส่วนที่กล้องจริงทำให้ไม่ได้
// applyConstraints แทนค่าเดิมทั้งหมด จึงส่งไฟ โฟกัส และแสงไปพร้อมกันทุกครั้ง
function setCtl(o) { ctl = { ...ctl, ...o }; const t = track(), c = { ...ctl }; return ctlQ = ctlQ.catch(() => {}).then(() => t?.applyConstraints({ advanced: [c] })); }
function resetLens() { ctl = {}; ev = evHw = auto = 0; focus = null; $('#fbox').hidden = true; drawLens(); }

/* จุดบนจอ (0..1 ของกรอบ) -> จุดบนเฟรมจริงของกล้อง */
function toFrame(x, y) {
  const w = V.videoWidth, h = V.videoHeight, r = 300 / RATIOS[cur.ratio], cw = Math.min(w, h * r) / w / zoom, ch = Math.min(h, w / r) / h / zoom;
  if (facing === 'user') x = 1 - x;
  return { x: clamp(.5 + (x - .5) * cw, 0, 1), y: clamp(.5 + (y - .5) * ch, 0, 1) };
}
function grab(cv) { // เฟรมปัจจุบันตามกรอบที่เห็น คืน false ถ้ากล้องยังไม่พร้อม
  const s = simOn ? simImg : V, w = simOn ? s?.naturalWidth : V.videoWidth, h = simOn ? s?.naturalHeight : V.videoHeight; if (!w || !cur) return false;
  const r = 300 / RATIOS[cur.ratio], cw = Math.min(w, h * r) / zoom, ch = Math.min(h, w / r) / zoom, g = cx2(cv); g.save();
  if (!simOn && facing === 'user') { g.translate(cv.width, 0); g.scale(-1, 1); }
  g.drawImage(s, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, cv.width, cv.height); g.restore(); return true;
}
function spotLight(x, y) { // ความสว่างรอบจุดที่แตะ
  const c = mkCv(60, 60 * RATIOS[cur.ratio] / 300); if (!grab(c)) return null;
  const s = 10, d = cx2(c).getImageData(clamp(Math.round(x * c.width - s / 2), 0, c.width - s), clamp(Math.round(y * c.height - s / 2), 0, c.height - s), s, s).data; let l = 0;
  for (let i = 0; i < d.length; i += 4) l += d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114; return l / (s * s);
}
async function tapFocus(x, y) {
  focus = [x, y]; ev = 0; auto = 0;
  const b = $('#fbox'); b.hidden = false; b.style.left = x * 100 + '%'; b.style.top = y * 100 + '%'; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); keepBox(); mask = null;
  const c = caps(), modes = c.focusMode || [], can = navigator.mediaDevices?.getSupportedConstraints?.().pointsOfInterest && (modes.length || c.exposureMode?.length); let hw = false;
  if (!simOn && can) try {
    const m = ['single-shot', 'continuous'].find(k => modes.includes(k)), o = { pointsOfInterest: [toFrame(x, y)] }; if (m) o.focusMode = m; if (c.exposureMode?.includes('continuous')) o.exposureMode = 'continuous'; if (c.exposureCompensation) o.exposureCompensation = 0;
    await setCtl(o); evHw = 0; hw = true;
  } catch { delete ctl.pointsOfInterest; delete ctl.focusMode; delete ctl.exposureMode; }
  if (!hw) { const l = spotLight(x, y); if (l != null) auto = Math.round(clamp(Math.log2(118 / Math.max(l, 6)) * .7, -1.2, 1.2) * 10) / 10; if (!told && !simOn) { told = true; toast('ปรับแสงตามจุดที่แตะแล้ว'); } }
  await setEv(0);
}
async function setEv(v) {
  ev = clamp(Math.round(v * 10) / 10, -EVMAX, EVMAX); drawLens(); const c = caps().exposureCompensation;
  if (c && c.max > c.min && !simOn) { const want = clamp(ev, c.min, c.max); try { await setCtl({ exposureCompensation: want }); evHw = want; } catch { delete ctl.exposureCompensation; evHw = 0; } } else evHw = 0;
  drawLens();
}
function keepBox() { clearTimeout(boxT); $('#fbox').style.opacity = 1; boxT = setTimeout(() => $('#fbox').style.opacity = .35, 2600); }
const evText = v => (v > 0 ? '+' : '') + v.toFixed(1);

/* ---------- หลังเบลอ: ส่วนที่ชัดเป็นทรงหัวกับไหล่ ตั้งต้นจากเส้นไกด์ แตะเพื่อย้าย ---------- */
function subject() {
  const H = RATIOS[cur.ratio], big = Math.max(300, H), h = cur.h / 100 * H, k = 1 + porSize / 100 * .7;
  if (cur.pose === 'plate') return { foc: focus || [cur.x / 100, (cur.y + cur.h * .3) / 100], fsh: { k: 'r', s: clamp(h * .3 / big, .1, .34) * k } };
  const f = figPlace(cur, H), hs = POSES[cur.pose].f.map(q => q.h), n = hs.length, hx = hs.reduce((t, q) => t + q[0], 0) / n, hy = hs.reduce((t, q) => t + q[1], 0) / n; // ตำแหน่งหัวจากเส้นไกด์ของท่านี้
  return { foc: focus || [clamp((cur.x * 3 + (cur.flip ? 50 - hx : hx - 50) * f.s) / 300, .03, .97), clamp((f.y + hy * f.s) / H, .03, .97)], fsh: { k: 'p', s: clamp(14 * f.s / big * (n > 1 ? 1.9 : 1), .025, .3) * k } };
}
let mask = null;
function drawDof() {
  clearTimeout(dofT); DOF.hidden = !por || view !== 'cam'; if (DOF.hidden) return;
  const H = RATIOS[cur.ratio], h = Math.round(168 * H / 300); if (DOF.width !== 168 || DOF.height !== h) { DOF.width = 168; DOF.height = h; mask = null; }
  if (!mask) { const s = subject(), f = sharpAt({ foc: s.foc, fsh: s.fsh, v: ZERO }, 168, h); mask = new Uint8ClampedArray(168 * h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < 168; x++, i++) mask[i] = f(x, y) * 255; }
  const c = mkCv(168, h);
  if (grab(c)) { const b = soft(c, bokR(porAmt) * Math.max(168, h)), g = cx2(DOF); g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, 168, h); g.drawImage(b, 0, 0, 168, h); const im = g.getImageData(0, 0, 168, h); for (let i = 0; i < mask.length; i++) im.data[i * 4 + 3] = mask[i]; g.putImageData(im, 0, 0); }
  dofT = setTimeout(drawDof, 55);
}

/* ---------- ปุ่มและแถบเลื่อน ---------- */
function drawLens() {
  const f = Math.abs(soften()) > .04 ? `brightness(${2 ** soften()})` : ''; for (const e of [V, S, DOF]) e.style.filter = f;
  $('#evBtn').setAttribute('aria-expanded', lensTab === 'ev'); $('#porBtn').setAttribute('aria-pressed', por);
  $('#evBtn span').textContent = ev ? evText(ev) : 'แสง'; $('#fbox').style.setProperty('--sun', 50 - ev / EVMAX * 50 + '%'); $('#fbox').classList.toggle('lit', !!ev);
  $('#lensBar').hidden = !lensTab; $('#evRow').hidden = lensTab !== 'ev'; $('#porRow').hidden = lensTab !== 'por';
  $('#ev').value = ev; $('#evOut').textContent = evText(ev); $('#porAmt').value = porAmt; $('#porSize').value = porSize; paintRanges($('#lensBar'));
}
$('#evBtn').onclick = () => { lensTab = lensTab === 'ev' ? null : 'ev'; drawLens(); };
$('#porBtn').onclick = () => { por = !por; lensTab = por ? 'por' : null; mask = null; drawLens(); drawDof(); if (por) toast('แตะที่หน้าคนเพื่อเลือกจุดที่ชัด'); };
$('#ev').oninput = e => setEv(+e.target.value);
$('#evAuto').onclick = async () => { const had = ctl.torch, m = caps().focusMode; clearTimeout(boxT); resetLens(); mask = null; if (stream) { ctl = {}; const o = {}; if (had) o.torch = true; if (m?.includes('continuous')) o.focusMode = 'continuous'; if (caps().exposureCompensation) o.exposureCompensation = 0; if (Object.keys(o).length) setCtl(o).catch(() => {}); } };
$('#porAmt').oninput = e => porAmt = +e.target.value;
$('#porSize').oninput = e => { porSize = +e.target.value; mask = null; };

/* นิ้วบนจอกล้อง: แตะ = โฟกัส, ลากขึ้นลง = แสง, สองนิ้ว = ซูม */
const camF = new Map(); let camA = null, camGap = 0;
F.addEventListener('pointerdown', e => {
  if (e.target.closest('button,input,label,#lensBar,#zoom') || !cur) return;
  F.setPointerCapture(e.pointerId); camF.set(e.pointerId, [e.clientX, e.clientY]); camGap = 0; camA = camF.size === 1 ? { x: e.clientX, y: e.clientY, ev, drag: false } : null;
});
F.addEventListener('pointermove', e => {
  if (!camF.has(e.pointerId)) return; camF.set(e.pointerId, [e.clientX, e.clientY]);
  if (camF.size === 2) { const [a, b] = [...camF.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (camGap) { zoom = clamp(zoom * d / camGap, 1, 4); applyZoom(); } camGap = d; return; }
  if (!camA) return; const dy = camA.y - e.clientY;
  if (!camA.drag && Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(e.clientX - camA.x)) { camA.drag = true; if (!focus) { const b = $('#fbox'); b.hidden = false; b.style.left = b.style.top = '50%'; } }
  if (camA.drag) { keepBox(); const v = clamp(Math.round((camA.ev + dy / F.clientHeight * 5) * 10) / 10, -EVMAX, EVMAX); if (v !== ev) setEv(v); }
});
const camUp = e => { if (!camF.delete(e.pointerId)) return; const a = camA; camA = null; if (e.type === 'pointerup' && a && !a.drag && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 14) { const r = F.getBoundingClientRect(); tapFocus(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)); } };
F.addEventListener('pointerup', camUp); F.addEventListener('pointercancel', camUp);
