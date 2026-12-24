/* ตัวประมวลผลภาพ: ทำในเครื่องทั้งหมด ไม่ใช้ AI ไม่ส่งรูปออกไปไหน
   ลำดับ: รีทัชบนรูปเต็ม -> ครอป -> ผิว/คมชัด/เบลอ -> ตารางสี (LUT) -> ขอบมืด/เกรน -> แสงรั่ว -> กรอบ -> ข้อความ */

/* ---------- ค่าที่ปรับได้ ---------- */
const HUES = [['r', 'แดง', 0, '#e5392f'], ['o', 'ส้ม', 30, '#ee8a2c'], ['y', 'เหลือง', 60, '#f1d130'], ['g', 'เขียว', 120, '#3fa650'], ['a', 'ฟ้าอมเขียว', 180, '#35b9bd'], ['b', 'น้ำเงิน', 225, '#3466d6'], ['p', 'ม่วง', 275, '#8a4fd0'], ['m', 'ชมพู', 320, '#e052a8']];
const HSLM = [['hu', 'เฉดสี', 'swap'], ['sa', 'ความสด', 'sat'], ['lu', 'ความสว่าง', 'exp']];
const CHANS = [['m', 'รวม', '#fff'], ['r', 'แดง', '#ff6b5e'], ['g', 'เขียว', '#5fd47a'], ['b', 'น้ำเงิน', '#6ea0ff']];
const CURVE_X = [0, 64, 128, 192, 255], CURVE_N = ['ดำสุด', 'เงา', 'กลาง', 'สว่าง', 'ขาวสุด'];
const GROUPS = [
  ['light', 'แสง', [['exp', 'แสง', -100, 100], ['con', 'คอนทราสต์', -100, 100], ['hig', 'ส่วนสว่าง', -100, 100], ['shd', 'ส่วนมืด', -100, 100], ['wht', 'ขาว', -100, 100], ['blk', 'ดำ', -100, 100], ['dhz', 'ลดหมอก', -100, 100]]],
  ['color', 'สี', [['tmp', 'อุณหภูมิสี', -100, 100], ['tnt', 'เขียว-ชมพู', -100, 100], ['vib', 'ความมีชีวิต', -100, 100], ['sat', 'ความสดสี', -100, 100], ['sth', 'สีในเงา', 0, 360], ['sta', 'ระดับสีเงา', 0, 100], ['hth', 'สีในไฮไลต์', 0, 360], ['hta', 'ระดับสีไฮไลต์', 0, 100]]],
  ['hsl', 'แยกสี', null],
  ['curve', 'เส้นโค้ง', null],
  ['detail', 'รายละเอียด', [['clr', 'ความชัดลึก', -100, 100], ['shp', 'ความคม', 0, 100], ['nr', 'ลดจุดรบกวน', 0, 100]]],
  ['fx', 'เอฟเฟกต์', [['fade', 'ความซีด', 0, 100], ['vig', 'ขอบมืด', 0, 100], ['grn', 'เกรน', 0, 100], ['glw', 'แสงฟุ้ง', 0, 100], ['bok', 'เบลอหลัง', 0, 100], ['bks', 'พื้นที่ชัด', -100, 100], ['lek', 'แสงรั่ว', 0, 100], ['dst', 'รอยฟิล์ม', 0, 100]]],
];
const SKIN = [['skn', 'ผิวเนียน', 0, 100], ['wtn', 'ผิวกระจ่าง', 0, 100], ['rsy', 'อมชมพู', 0, 100]];
const SLIDERS = [...GROUPS.flatMap(g => g[2] || []), ...SKIN];
const ZERO = Object.fromEntries([...SLIDERS.map(s => s[0]), 'lut', ...HSLM.flatMap(m => HUES.map(h => m[0] + '_' + h[0])), ...CHANS.flatMap(c => CURVE_X.map((_, i) => 'c' + c[0] + i))].map(k => [k, 0]));
const KEEP = ['skn', 'wtn', 'rsy', 'bok', 'bks', 'lek', 'dst']; // ของเฉพาะรูป เปลี่ยนแบบร่างแล้วไม่หาย
const newEdit = () => ({ preset: 'none', v: { ...ZERO }, lut: null, crop: { ratio: 'free', rot: 0, flip: false, ang: 0, z: 1, ox: 0, oy: 0 }, ret: [], wrp: [], txt: [], frm: 'none', foc: [.5, .45], fsh: null });
const fullEdit = e => { const n = newEdit(); return { ...n, ...e, v: { ...n.v, ...e?.v }, crop: { ...n.crop, ...e?.crop } }; }; // งานเก่าไม่มีค่าใหม่ ให้เติมค่าเริ่มต้น

/* ---------- สี ---------- */
const LUTS = new Map(); // id -> {n, d} ไฟล์ .cube ที่ผู้ใช้นำเข้า
function hueRGB(h) { h = ((h % 360) + 360) % 360 / 60; const f = n => { const k = (n + h) % 6; return 1 - clamp(Math.min(k, 4 - k), 0, 1); }; return [f(5), f(3), f(1)]; }
function curveTable(ys) { // เส้นโค้งผ่าน 5 จุดโดยไม่แกว่ง
  if (ys.every(y => !y)) return null;
  const X = CURVE_X, Y = X.map((x, i) => clamp(x + ys[i], 0, 255)), d = [], m = [], o = new Float32Array(257);
  for (let i = 0; i < 4; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  for (let i = 0; i < 5; i++) m.push(i === 0 ? d[0] : i === 4 ? d[3] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  for (let x = 0, i = 0; x < 256; x++) {
    while (i < 3 && x > X[i + 1]) i++;
    const h = X[i + 1] - X[i], t = (x - X[i]) / h, a = t * t, b = a * t;
    o[x] = clamp((2 * b - 3 * a + 1) * Y[i] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * Y[i + 1] + (b - a) * h * m[i + 1], 0, 255);
  }
  o[256] = o[255]; return o;
}
const look = (t, x) => { x = clamp(x, 0, 255); const i = x | 0; return t[i] + (t[i + 1] - t[i]) * (x - i); };
function sampleCube(L, r, g, b, o) { // r,g,b 0..255
  const n = L.n, d = L.d, s = (n - 1) / 255, x = clamp(r, 0, 255) * s, y = clamp(g, 0, 255) * s, z = clamp(b, 0, 255) * s;
  const xi = Math.min(n - 2, x | 0), yi = Math.min(n - 2, y | 0), zi = Math.min(n - 2, z | 0), fx = x - xi, fy = y - yi, fz = z - zi, X = 3, Y = n * 3, Z = n * n * 3, i = xi * X + yi * Y + zi * Z;
  for (let c = 0; c < 3; c++) {
    const j = i + c, a = d[j] + (d[j + X] - d[j]) * fx, e = d[j + Y] + (d[j + X + Y] - d[j + Y]) * fx, f = d[j + Z] + (d[j + X + Z] - d[j + Z]) * fx, h = d[j + Y + Z] + (d[j + X + Y + Z] - d[j + Y + Z]) * fx;
    const p = a + (e - a) * fy, q = f + (h - f) * fy; o[c] = p + (q - p) * fz;
  }
}
function colorFn(v, cube) {
  const ex = 2 ** (v.exp / 100), co = v.con >= 0 ? 1 + v.con / 80 : 1 + v.con / 140, tm = v.tmp * .36, tn = v.tnt * .22, fd = v.fade / 100 * .28;
  const hi = v.hig * .7 * 6.75, sd = v.shd * .7 * 6.75, wh = v.wht * .5, bl = v.blk * .45, tone = hi || sd || wh || bl, dh = v.dhz / 100 * .2;
  const sa = (1 + v.sat / 100) * (1 + v.dhz / 100 * .2), vi = v.vib / 100;
  const T = Object.fromEntries(CHANS.map(([c]) => [c, curveTable(CURVE_X.map((_, i) => v['c' + c + i]))])), cur = T.m || T.r || T.g || T.b;
  const hsl = HUES.map(h => HSLM.map(m => v[m[0] + '_' + h[0]] / 100)), doH = hsl.some(a => a.some(Boolean));
  const vec = (h, a) => { const c = hueRGB(h), l = c[0] * .299 + c[1] * .587 + c[2] * .114; return c.map(x => (x - l) * a * 1.35); };
  const S = vec(v.sth, v.sta), H = vec(v.hth, v.hta), split = v.sta || v.hta, la = cube ? v.lut / 100 : 0, q = [0, 0, 0];
  return (r, g, b, o) => {
    r = (r * ex - 128) * co + 128 + tm + tn; g = (g * ex - 128) * co + 128 + tm * .15 - tn; b = (b * ex - 128) * co + 128 - tm + tn;
    let l = r * .299 + g * .587 + b * .114;
    if (tone) {
      const x = clamp(l / 255, 0, 1), y = 1 - x, d = hi * x * x * y + sd * y * y * x + wh * x * x * x + bl * y * y * y, k = clamp((l + d) / Math.max(l, 12), 0, 3) - 1;
      r += d * .5 + r * k * .5; g += d * .5 + g * k * .5; b += d * .5 + b * k * .5;
    }
    if (dh) { const w = 255 * dh * .75; r = (r - w) / (1 - dh); g = (g - w) / (1 - dh); b = (b - w) / (1 - dh); }
    if (cur) {
      if (T.m) { r = look(T.m, r); g = look(T.m, g); b = look(T.m, b); }
      if (T.r) r = look(T.r, r); if (T.g) g = look(T.g, g); if (T.b) b = look(T.b, b);
    }
    l = r * .299 + g * .587 + b * .114;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let c = mx - mn;
    if (doH && c > 1) {
      let h = (mx === r ? (g - b) / c + (g < b ? 6 : 0) : mx === g ? (b - r) / c + 2 : (r - g) / c + 4) * 60, i = 7;
      while (HUES[i][2] > h) i--;
      const j = (i + 1) % 8, a = HUES[i][2], e = j ? HUES[j][2] : 360, t = (h - a) / (e - a), A = hsl[i], B = hsl[j], w = Math.min(1, c / 40);
      const u = hueRGB(h + (A[0] + (B[0] - A[0]) * t) * 32); c *= 1 + (A[1] + (B[1] - A[1]) * t);
      l += (A[2] + (B[2] - A[2]) * t) * 62 * w;
      const s = l - (u[0] * .299 + u[1] * .587 + u[2] * .114) * c; r = u[0] * c + s; g = u[1] * c + s; b = u[2] * c + s;
    }
    const m = sa * (1 + vi * (1 - Math.min(1, c / 170)));
    r = l + (r - l) * m; g = l + (g - l) * m; b = l + (b - l) * m;
    if (split) { const x = clamp(l / 255, 0, 1), p = (1 - x) * (1 - x), k = x * x; r += S[0] * p + H[0] * k; g += S[1] * p + H[1] * k; b += S[2] * p + H[2] * k; }
    if (fd) { r += (150 - r) * fd; g += (145 - g) * fd; b += (140 - b) * fd; }
    if (la) { r = clamp(r, 0, 255); g = clamp(g, 0, 255); b = clamp(b, 0, 255); sampleCube(cube, r, g, b, q); r += (q[0] - r) * la; g += (q[1] - g) * la; b += (q[2] - b) * la; }
    o[0] = r; o[1] = g; o[2] = b;
  };
}
const SPATIAL = new Set([...KEEP, 'clr', 'shp', 'nr', 'vig', 'grn', 'glw']), COLOR = Object.keys(ZERO).filter(k => !SPATIAL.has(k));
let lutKey, lutHit;
function bakeLut(v, lut, n) {
  const key = n + '|' + lut + '|' + COLOR.map(k => v[k]).join(); if (key === lutKey) return lutHit;
  const f = colorFn(v, LUTS.get(lut)), d = new Float32Array(n * n * n * 3), o = [0, 0, 0], s = 255 / (n - 1);
  for (let b = 0, i = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++, i += 3) { f(r * s, g * s, b * s, o); for (let c = 0; c < 3; c++) d[i + c] = clamp(o[c], -80, 340); }
  lutKey = key; return lutHit = { n, d };
}

/* ---------- ครอป ---------- */
function cropBox(img, c) { // กรอบครอปในพิกเซลของรูปจริง และระยะที่เลื่อนได้ (mx,my) จากกึ่งกลาง
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, turned = c.rot % 180 !== 0, W = turned ? ih : iw, H = turned ? iw : ih;
  let w = W, h = H;
  if (c.ratio !== 'free') { const r = 300 / RATIOS[c.ratio]; if (w / h > r) w = h * r; else h = w / r; }
  w /= c.z || 1; h /= c.z || 1;
  return { iw, ih, w, h, mx: (W - w) / 2, my: (H - h) / 2 };
}

/* ---------- ภาพเบลอขนาดย่อ ใช้กับผิวเนียน ความชัดลึก แสงฟุ้ง เบลอหลัง ---------- */
const mkCv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const cx2 = c => c.getContext('2d', { willReadFrequently: true });
function soft(cv, rad) {
  const R = 3, f = Math.min(1, R / rad), s = mkCv(cv.width * f, cv.height * f), g = cx2(s), w = s.width, h = s.height;
  g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, w, h);
  const im = g.getImageData(0, 0, w, h); let a = im.data, t = new Uint8ClampedArray(a.length); const D = 2 * R + 1;
  const pass = (src, dst, n, m, sn, sm) => { for (let j = 0; j < m; j++) for (let c = 0; c < 3; c++) {
    const b = j * sm + c, at = i => src[b + clamp(i, 0, n - 1) * sn]; let sum = 0; for (let i = -R; i <= R; i++) sum += at(i);
    for (let i = 0; i < n; i++) { dst[b + i * sn] = sum / D; sum += at(i + R + 1) - at(i - R); }
  } };
  for (let k = 0; k < 2; k++) { pass(a, t, w, h, 4, w * 4); pass(t, a, h, w, w * 4, 4); }
  g.putImageData(im, 0, 0); return s;
}

/* ความเบลอของแต่ละจุด 0 = ชัด 1 = เบลอเต็มที่  fsh.k 'p' = ทรงหัวกับไหล่, 'r' = วงกลม, null = งานรุ่นเก่า */
const bokR = a => .004 + a / 100 * .022;
function sharpAt(e, W, H) {
  const big = Math.max(W, H), fx = e.foc[0], fy = e.foc[1], sh = e.fsh, k = 1 + e.v.bks / 100 * .7, s = sh ? sh.s * k : 0, inn = !sh ? .2 + e.v.bks / 100 * .16 : s, edge = !sh ? .22 : sh.k === 'p' ? s * .7 + .02 : .12;
  return (x, y) => {
    const dx = ((x + .5) / W - fx) * W / big, dy = ((y + .5) / H - fy) * H / big; let d;
    if (sh?.k === 'p') { const q = clamp((dy / s - .7) / 1.7, 0, 1), body = dy > s * .3 ? Math.abs(dx) - s * (.75 + 2 * q * q * (3 - 2 * q)) : 9; d = Math.min(Math.hypot(dx, dy * .8) - s * 1.2, body); }
    else d = Math.hypot(dx, dy) - inn;
    const t = clamp(d / edge, 0, 1); return t * t * (3 - 2 * t);
  };
}

/* ---------- พิกเซล: ทำทีละแถบ เพื่อไม่ให้มือถือแรมเต็มตอนบันทึกภาพใหญ่ ---------- */
function pixels(cv, e, n) {
  const v = e.v, W = cv.width, H = cv.height, g = cx2(cv), big = Math.max(W, H);
  const color = COLOR.some(k => v[k] && !['sth', 'hth'].includes(k) && (k !== 'lut' || LUTS.has(e.lut)));
  const skin = v.skn || v.wtn || v.rsy;
  if (!color && !skin && !v.nr && !v.clr && !v.shp && !v.vig && !v.grn && !v.glw && !v.bok) return;
  const L = color ? bakeLut(v, e.lut, n) : null, A = v.skn || v.nr ? soft(cv, big * .008) : null, B = v.clr || v.glw ? soft(cv, big * .03) : null, C = v.bok ? soft(cv, big * bokR(v.bok)) : null, sharp = C && sharpAt(e, W, H);
  const sh = v.shp / 100 * .9, vg = v.vig / 100 * .75, gr = v.grn / 100 * 44, sk = v.skn / 100 * .92, wt = v.wtn / 100 * .3, rs = v.rsy / 100, nr = v.nr / 100 * .9, cl = v.clr / 100 * .75, gl = v.glw / 100 * .6;
  const ST = 256, tmp = mkCv(W, ST), tg = cx2(tmp); tg.imageSmoothingQuality = 'high';
  const strip = (s, y, h) => { if (!s) return null; tg.clearRect(0, 0, W, ST); tg.drawImage(s, 0, -y, W, H); return tg.getImageData(0, 0, W, h).data; };
  const I = new Int32Array(256), F = new Float32Array(256); if (L) for (let i = 0; i < 256; i++) { const x = i * (L.n - 1) / 255; I[i] = Math.min(L.n - 2, x | 0); F[i] = x - I[i]; }
  const N = L?.n, D = L?.d, X = 3, Y = 3 * N, Z = 3 * N * N, row = W * 4; let seed = 7, prev = null;
  for (let y0 = 0; y0 < H; y0 += ST) {
    const h = Math.min(ST, H - y0), im = g.getImageData(0, y0, W, h), d = im.data, a = strip(A, y0, h), b2 = strip(B, y0, h), c2 = strip(C, y0, h);
    let src = null, below = null;
    if (sh) { src = new Uint8ClampedArray(d); if (y0 + h < H) below = g.getImageData(0, y0 + h, W, 1).data; }
    for (let y = 0, i = 0; y < h; y++) {
      const yy = y0 + y;
      for (let x = 0; x < W; x++, i += 4) {
        let r = d[i], G = d[i + 1], b = d[i + 2];
        if (sh && x && yy && x < W - 1 && yy < H - 1) for (let c = 0; c < 3; c++) {
          const j = i + c, up = y ? src[j - row] : prev[x * 4 + c], dn = y < h - 1 ? src[j + row] : below[x * 4 + c], q = (src[j] * 4 - src[j - 4] - src[j + 4] - up - dn) * sh * .5;
          if (!c) r += q; else if (c === 1) G += q; else b += q;
        }
        if (nr || skin) {
          const l = r * .299 + G * .587 + b * .114; let t = 0, m = 0;
          if (skin) { const cr = (r - l) * .713, cb = (b - l) * .564; const p = (cr - 22) / 18, q = (cb + 20) / 20; m = clamp(1.7 - p * p - q * q, 0, 1) * clamp((l - 55) / 50, 0, 1); }
          if (a) { const q = Math.abs(l - (a[i] * .299 + a[i + 1] * .587 + a[i + 2] * .114)); t = Math.max(sk * m * Math.max(0, 1 - q * q / 1600), nr * Math.max(0, 1 - q * q / 320)); }
          if (t) { r += (a[i] - r) * t; G += (a[i + 1] - G) * t; b += (a[i + 2] - b) * t; }
          if (m) { const w = wt * m; r += (250 - r) * w * .8; G += (246 - G) * w; b += (244 - b) * w * 1.1; r += rs * m * 9; G -= rs * m * 5; b += rs * m * 5; }
        }
        if (cl) { const l = r * .299 + G * .587 + b * .114, q = (l - (b2[i] * .299 + b2[i + 1] * .587 + b2[i + 2] * .114)) * cl * Math.max(0, 1 - Math.abs(l - 128) / 170); r += q; G += q; b += q; }
        if (c2) { const t = sharp(x, yy); r += (c2[i] - r) * t; G += (c2[i + 1] - G) * t; b += (c2[i + 2] - b) * t; }
        if (gl) { r = 255 - (255 - r) * (1 - b2[i] / 255 * gl); G = 255 - (255 - G) * (1 - b2[i + 1] / 255 * gl); b = 255 - (255 - b) * (1 - b2[i + 2] / 255 * gl); }
        if (L) {
          const R = r < 0 ? 0 : r > 255 ? 255 : r + .5 | 0, S = G < 0 ? 0 : G > 255 ? 255 : G + .5 | 0, T = b < 0 ? 0 : b > 255 ? 255 : b + .5 | 0, p = I[R] * X + I[S] * Y + I[T] * Z, f = F[R], u = F[S], w = F[T];
          // แบ่งลูกบาศก์เป็นสี่หน้า เร็วกว่าเฉลี่ยแปดมุม
          let p1, p2, w0, w1, w2, w3;
          if (f >= u) { if (u >= w) { p1 = X; p2 = X + Y; w1 = f - u; w2 = u - w; w3 = w; w0 = 1 - f; } else if (f >= w) { p1 = X; p2 = X + Z; w1 = f - w; w2 = w - u; w3 = u; w0 = 1 - f; } else { p1 = Z; p2 = X + Z; w1 = w - f; w2 = f - u; w3 = u; w0 = 1 - w; } }
          else if (w >= u) { p1 = Z; p2 = Y + Z; w1 = w - u; w2 = u - f; w3 = f; w0 = 1 - w; } else if (w >= f) { p1 = Y; p2 = Y + Z; w1 = u - w; w2 = w - f; w3 = f; w0 = 1 - u; } else { p1 = Y; p2 = X + Y; w1 = u - f; w2 = f - w; w3 = w; w0 = 1 - u; }
          const q = X + Y + Z; p1 += p; p2 += p; const p3 = p + q;
          r = D[p] * w0 + D[p1] * w1 + D[p2] * w2 + D[p3] * w3; G = D[p + 1] * w0 + D[p1 + 1] * w1 + D[p2 + 1] * w2 + D[p3 + 1] * w3; b = D[p + 2] * w0 + D[p1 + 2] * w1 + D[p2 + 2] * w2 + D[p3 + 2] * w3;
        }
        if (vg) { const dx = x / W - .5, dy = yy / H - .5, q = 1 - vg * Math.max(0, (dx * dx + dy * dy) * 2 - .12); r *= q; G *= q; b *= q; }
        if (gr) { seed = (seed * 16807) % 2147483647; const q = (seed / 2147483647 - .5) * gr; r += q; G += q; b += q; }
        d[i] = r; d[i + 1] = G; d[i + 2] = b;
      }
    }
    if (sh) prev = src.slice((h - 1) * row);
    g.putImageData(im, 0, y0);
  }
}
function overlays(cv, v) { // แสงรั่วและรอยฟิล์ม วาดตามสัดส่วนภาพ จึงได้ผลเท่ากันทุกขนาด
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, M = Math.max(W, H);
  g.save(); g.globalCompositeOperation = 'screen';
  if (v.lek) for (const [x, y, r, c] of [[0, .25, .62, '255,96,32'], [.05, .95, .5, '255,176,64'], [1, .05, .42, '255,64,96']]) {
    const q = g.createRadialGradient(x * W, y * H, 0, x * W, y * H, r * M); q.addColorStop(0, `rgba(${c},${v.lek / 100 * .85})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, W, H);
  }
  if (v.dst) {
    let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647; g.lineCap = 'round';
    for (let i = 0; i < v.dst * 1.6; i++) { const x = R() * W, y = R() * H, a = R() * 7, n = M * (.001 + R() * .008); g.strokeStyle = `rgba(255,248,235,${.25 + R() * .5})`; g.lineWidth = M * (.0006 + R() * .0012); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + n, y + R() * n, x + Math.cos(a) * n, y + Math.sin(a) * n); g.stroke(); }
    for (let i = 0; i < v.dst / 22; i++) { const x = R() * W; g.strokeStyle = 'rgba(255,248,235,.28)'; g.lineWidth = M * .0008; g.beginPath(); g.moveTo(x, R() * H * .5); g.lineTo(x + M * .004, H * (.5 + R() * .5)); g.stroke(); }
  }
  g.restore();
}

/* ---------- รีทัช: พิกัด 0..1 ของรูปเต็ม รัศมีเทียบด้านยาว ---------- */
const PAINTS = [['teeth', 'ฟันขาว', '#fffdf5'], ['light', 'สว่างเฉพาะจุด', '#ffe9a8'], ['dark', 'มืดเฉพาะจุด', '#5b504d'], ['lipr', 'ปากแดง', '#c3202f'], ['lipp', 'ปากชมพู', '#e0557f'], ['lipo', 'ปากส้ม', '#e2603c'], ['lipn', 'ปากนู้ด', '#b86a58'], ['chkp', 'แก้มชมพู', '#f0869c'], ['chko', 'แก้มพีช', '#f59a78']];
function applyRet(g, W, H, o) {
  const M = Math.max(W, H), r = Math.max(1.5, o.r * M), P = o.p, xs = P.filter((_, i) => i % 2 === 0).map(x => x * W), ys = P.filter((_, i) => i % 2).map(y => y * H);
  const x0 = Math.max(0, Math.floor(Math.min(...xs) - r)), y0 = Math.max(0, Math.floor(Math.min(...ys) - r)), x1 = Math.min(W, Math.ceil(Math.max(...xs) + r)), y1 = Math.min(H, Math.ceil(Math.max(...ys) + r)), w = x1 - x0, h = y1 - y0;
  if (w < 1 || h < 1) return;
  const im = g.getImageData(x0, y0, w, h), d = im.data;
  if (o.k === 'heal') {
    const s = g.getImageData(x0 + Math.round(o.d[0] * M), y0 + Math.round(o.d[1] * M), w, h).data, df = [0, 0, 0]; let n = 0;
    const q = i => Math.hypot(i / 4 % w + x0 - xs[0], Math.floor(i / 4 / w) + y0 - ys[0]) / r;
    for (let i = 0; i < d.length; i += 4) { const t = q(i); if (t > .75 && t < 1 && s[i + 3]) { n++; for (let c = 0; c < 3; c++) df[c] += d[i + c] - s[i + c]; } }
    for (let i = 0; i < d.length; i += 4) { const t = q(i), a = clamp((1 - t) / .35, 0, 1); if (a && s[i + 3]) for (let c = 0; c < 3; c++) d[i + c] += (s[i + c] + (n ? df[c] / n : 0) - d[i + c]) * a; }
  } else {
    const mk = mkCv(w, h), m = cx2(mk), stamp = (x, y) => { const q = m.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#000a'); q.addColorStop(.5, '#0008'); q.addColorStop(1, '#0000'); m.fillStyle = q; m.fillRect(x - r, y - r, 2 * r, 2 * r); };
    for (let i = 0; i < xs.length; i++) { const px = xs[Math.max(0, i - 1)], py = ys[Math.max(0, i - 1)], n = Math.max(1, Math.ceil(Math.hypot(xs[i] - px, ys[i] - py) / (r * .3))); for (let j = 1; j <= n; j++) stamp(px + (xs[i] - px) * j / n - x0, py + (ys[i] - py) * j / n - y0); }
    const A = m.getImageData(0, 0, w, h).data, hex = PAINTS.find(p => p[0] === o.k)[2], C = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), cl = C[0] * .299 + C[1] * .587 + C[2] * .114, amt = o.k.startsWith('lip') ? .62 : .36;
    for (let i = 0; i < d.length; i += 4) {
      const a = A[i + 3] / 255; if (!a) continue; const l = d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114;
      for (let c = 0; c < 3; c++) {
        const x = d[i + c]; let y;
        if (o.k === 'teeth') y = l + (x - l) * .35 + (255 - l) * .14; else if (o.k === 'light') y = x + (255 - x) * .22; else if (o.k === 'dark') y = x * .76;
        else y = x + (C[c] - cl + l * .94 - x) * amt;
        d[i + c] = x + (y - x) * a;
      }
    }
  }
  g.putImageData(im, x0, y0);
}
function healFrom(g, W, H, x, y, r) { // หาผิวข้างๆ ที่เรียบและสีใกล้ที่สุด
  const M = Math.max(W, H), R = Math.max(2, Math.round(r * M)), X = Math.round(x * W), Y = Math.round(y * H), S = 2 * R + 1; let best = null, low = 1e9;
  const get = (a, b) => { const d = g.getImageData(a - R, b - R, S, S).data, m = [0, 0, 0]; let q = 0, n = 0; for (let i = 0; i < d.length; i += 4) { n++; for (let c = 0; c < 3; c++) { m[c] += d[i + c]; q += d[i + c] ** 2; } } return { m: m.map(v => v / n), s: Math.sqrt(Math.max(0, q / n - m.reduce((t, v) => t + (v / n) ** 2, 0))) }; };
  const me = get(X, Y);
  for (let k = 0; k < 24; k++) { const a = k * Math.PI / 6, t = R * (k < 12 ? 2.1 : 3.2), u = Math.round(X + Math.cos(a) * t), w = Math.round(Y + Math.sin(a) * t); if (u - R < 0 || w - R < 0 || u + R >= W || w + R >= H) continue; const q = get(u, w), c = q.s * 1.5 + Math.hypot(...q.m.map((v, i) => v - me.m[i])); if (c < low) { low = c; best = [(u - X) / M, (w - Y) / M]; } }
  return best;
}
/* ปั้นรูป: เก็บเป็นสนามเลื่อนตำแหน่ง แล้วดึงภาพครั้งเดียว ภาพจึงไม่เบลอสะสม */
const GRID = 240;
function newField(W, H) { const M = Math.max(W, H), gw = Math.ceil(W / M * GRID) + 1, gh = Math.ceil(H / M * GRID) + 1; return { gw, gh, d: new Float32Array(gw * gh * 2), box: null, n: 0 }; }
function fieldAt(f, x, y, o) { // x,y หน่วยด้านยาว = 1
  const u = clamp(x * GRID, 0, f.gw - 1.001), v = clamp(y * GRID, 0, f.gh - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = (j * f.gw + i) * 2, n = f.gw * 2, d = f.d;
  for (let c = 0; c < 2; c++) { const p = d[k + c] + (d[k + 2 + c] - d[k + c]) * a, q = d[k + n + c] + (d[k + n + 2 + c] - d[k + n + c]) * a; o[c] = p + (q - p) * b; }
}
function applyWarp(f, w) { // w: {x,y,r, dx,dy} ดัน หรือ {x,y,r,s} ขยาย/ย่อ
  const x0 = Math.max(0, Math.floor((w.x - w.r) * GRID)), x1 = Math.min(f.gw - 1, Math.ceil((w.x + w.r) * GRID)), y0 = Math.max(0, Math.floor((w.y - w.r) * GRID)), y1 = Math.min(f.gh - 1, Math.ceil((w.y + w.r) * GRID)), out = [], o = [0, 0];
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const x = i / GRID, y = j / GRID, rx = x - w.x, ry = y - w.y, q = 1 - (rx * rx + ry * ry) / (w.r * w.r); if (q <= 0) continue;
    const t = q * q, a = w.s ? -rx * w.s * t : -w.dx * t, b = w.s ? -ry * w.s * t : -w.dy * t; fieldAt(f, x + a, y + b, o); out.push((j * f.gw + i) * 2, a + o[0], b + o[1]);
  }
  for (let i = 0; i < out.length; i += 3) { f.d[out[i]] = out[i + 1]; f.d[out[i] + 1] = out[i + 2]; }
  const b = f.box, m = w.r * 1.5; f.box = b ? [Math.min(b[0], w.x - m), Math.min(b[1], w.y - m), Math.max(b[2], w.x + m), Math.max(b[3], w.y + m)] : [w.x - m, w.y - m, w.x + m, w.y + m];
}
function warpImage(src, f) {
  const W = src.width, H = src.height, M = Math.max(W, H), out = mkCv(W, H), g = cx2(out); g.drawImage(src, 0, 0); if (!f.box) return out;
  const x0 = Math.max(0, Math.floor(f.box[0] * M)), y0 = Math.max(0, Math.floor(f.box[1] * M)), x1 = Math.min(W, Math.ceil(f.box[2] * M)), y1 = Math.min(H, Math.ceil(f.box[3] * M)), w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) return out;
  const s = g.getImageData(x0, y0, w, h).data, o = [0, 0];
  for (let sy = 0; sy < h; sy += 256) { // แบ่งแถบเพื่อประหยัดแรม
    const n = Math.min(256, h - sy), im = g.getImageData(x0, y0 + sy, w, n), d = im.data;
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < w; x++, i += 4) {
      fieldAt(f, (x + x0) / M, (y + sy + y0) / M, o); if (!o[0] && !o[1]) continue;
      const u = clamp(x + o[0] * M, 0, w - 1.001), v = clamp(y + sy + o[1] * M, 0, h - 1.001), a = u | 0, b = v | 0, p = u - a, q = v - b, k = (b * w + a) * 4, r = w * 4;
      for (let c = 0; c < 3; c++) { const t = s[k + c] + (s[k + 4 + c] - s[k + c]) * p, z = s[k + r + c] + (s[k + r + 4 + c] - s[k + r + c]) * p; d[i + c] = t + (z - t) * q; }
    }
    g.putImageData(im, x0, y0 + sy);
  }
  return out;
}
let retImg = null, retMem = new Map();
const pre = (a, b) => a.length <= b.length && a.every((x, i) => x === b[i]);
function retouched(img, e, sc, keep) { // คืนรูปเต็มที่รีทัชแล้ว และทำต่อจากของเดิมถ้าแค่เพิ่มรายการ
  if (!e.ret.length && !e.wrp.length) return { cv: img, field: null };
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, W = Math.max(1, Math.round(iw * sc)), H = Math.max(1, Math.round(ih * sc));
  if (retImg !== img) { retImg = img; retMem.clear(); }
  let m = retMem.get(W); const ret = e.ret.map(o => o.id), wrp = e.wrp.map(o => o.id);
  if (!m || !pre(m.ret, ret)) { const base = mkCv(W, H), g = cx2(base); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H); m = { base, ret: [], wrp: [], field: newField(W, H), cv: null }; }
  if (m.ret.length !== ret.length) { const g = cx2(m.base); for (const o of e.ret.slice(m.ret.length)) applyRet(g, W, H, o); m.ret = ret; m.cv = null; }
  if (!pre(m.wrp, wrp)) { m.field = newField(W, H); m.wrp = []; m.cv = null; }
  if (m.wrp.length !== wrp.length) { for (const o of e.wrp.slice(m.wrp.length)) applyWarp(m.field, o); m.wrp = wrp; m.cv = null; }
  if (!m.cv) m.cv = m.wrp.length ? warpImage(m.base, m.field) : m.base;
  if (keep) { retMem.set(W, m); while (retMem.size > 3) retMem.delete(retMem.keys().next().value); }
  return m;
}

/* ---------- กรอบและข้อความ ---------- */
const FRAMES = [['none', 'ไม่มี'], ['white', 'ขอบขาว'], ['black', 'ขอบดำ'], ['polaroid', 'โพลารอยด์'], ['film', 'ม้วนฟิล์ม'], ['round', 'มุมมน'], ['square', 'จัตุรัสขาว'], ['story', 'สตอรี่ 9:16'], ['line', 'เส้นใน']];
function pads(f, w, h) { // ซ้าย บน ขวา ล่าง เทียบขนาดภาพ
  const s = Math.min(w, h), a = s * .05, m = Math.max(w, h);
  switch (f) {
    case 'white': case 'black': case 'round': return [a, a, a, a];
    case 'polaroid': return [a, a, a, s * .2];
    case 'film': return [0, s * .1, 0, s * .1];
    case 'square': return [(m - w) / 2 + a / 2, (m - h) / 2 + a / 2, (m - w) / 2 + a / 2, (m - h) / 2 + a / 2];
    case 'story': { const W = w + a, H = Math.max(W * 16 / 9, h + a), X = Math.max(W, H * 9 / 16); return [(X - w) / 2, (H - h) / 2, (X - w) / 2, (H - h) / 2]; }
  } return [0, 0, 0, 0];
}
const FONTS = [['Anuphan', 'เรียบ'], ['Itim', 'ลายมือ'], ['Charm', 'หวาน'], ['Chonburi', 'หนา'], ['Courier New', 'พิมพ์ดีด']];
const TCOL = ['#ffffff', '#1b1413', '#d3301a', '#ffb020', '#ff9d3c', '#f48fb1', '#7ec8e3', '#a8d08d'];
const fontOf = t => `600 100px "${FONTS[t.f]?.[0] || 'Anuphan'}",Anuphan,"Leelawadee UI",Thonburi,sans-serif`;
const loadFonts = l => Promise.race([Promise.all(l.map(t => document.fonts.load(fontOf(t), t.t).catch(() => {}))), new Promise(r => setTimeout(r, 2500))]);
function drawTexts(cv, list) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  return list.map(t => {
    const px = t.s * W, L = t.t.split('\n'); g.save(); g.font = fontOf(t).replace('100px', px + 'px'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = t.c;
    const w = Math.max(...L.map(l => g.measureText(l).width)), lh = px * 1.4; L.forEach((l, i) => g.fillText(l, t.x * W, t.y * H + (i - (L.length - 1) / 2) * lh)); g.restore();
    return { x: t.x * W - w / 2, y: t.y * H - lh * L.length / 2, w, h: lh * L.length };
  });
}
function framed(cv, f, p) {
  if (f === 'none') return cv;
  const w = cv.width, h = cv.height, [l, t, r, b] = p.map(Math.round), o = mkCv(w + l + r, h + t + b), g = o.getContext('2d'), s = Math.min(w, h);
  g.fillStyle = f === 'black' || f === 'film' ? '#111010' : '#fff'; g.fillRect(0, 0, o.width, o.height);
  if (f === 'round') { g.save(); g.beginPath(); const R = s * .06; g.moveTo(l + R, t); g.arcTo(l + w, t, l + w, t + h, R); g.arcTo(l + w, t + h, l, t + h, R); g.arcTo(l, t + h, l, t, R); g.arcTo(l, t, l + w, t, R); g.clip(); g.drawImage(cv, l, t); g.restore(); }
  else g.drawImage(cv, l, t);
  if (f === 'line') { g.strokeStyle = '#fff'; g.lineWidth = s * .006; g.strokeRect(s * .045, s * .045, w - s * .09, h - s * .09); }
  if (f === 'film') { g.fillStyle = '#f4efe6'; const n = Math.max(6, Math.round(w / (s * .1))), q = w / n; for (let i = 0; i < n; i++) for (const y of [t * .25, t + h + b * .25]) g.fillRect(i * q + q * .25, y, q * .5, t * .5); }
  return o;
}

/* ---------- รวมทุกขั้น ---------- */
function renderPhoto(img, edit, max, opt = {}) {
  const e = fullEdit(edit), c = e.crop, { iw, ih, w, h, mx, my } = cropBox(img, c), P = pads(e.frm, w, h);
  const k = Math.min(1, max / Math.max(w + P[0] + P[2], h + P[1] + P[3])), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
  let cv = mkCv(cw, ch); const g = cx2(cv), a = c.ang * Math.PI / 180, s = Math.abs(Math.sin(a)), z = Math.cos(a) + Math.max(ch / cw, cw / ch) * s;
  const m = retouched(img, e, opt.keep ? Math.min(1, k, max * 1.6 / Math.max(iw, ih)) : k, opt.keep);
  g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch);
  g.translate(cw / 2, ch / 2); g.rotate(a); g.scale(c.flip ? -z : z, z); g.translate(-(c.ox || 0) * mx * k, -(c.oy || 0) * my * k); g.rotate(c.rot * Math.PI / 180);
  const M = g.getTransform(); g.drawImage(m.cv, -iw * k / 2, -ih * k / 2, iw * k, ih * k); g.setTransform(1, 0, 0, 1, 0, 0);
  pixels(cv, e, opt.n || 33);
  if (e.v.lek || e.v.dst) overlays(cv, e.v);
  const pad = P.map(x => x * k); cv = framed(cv, e.frm, pad);
  const boxes = e.txt.length ? drawTexts(cv, e.txt) : [], big = Math.max(iw, ih), inv = M.inverse();
  cv.geo = { boxes, x: Math.round(pad[0]), y: Math.round(pad[1]), w: cw, h: ch, field: m.field, asp: [iw / big, ih / big], toImg: (x, y) => { const p = inv.transformPoint(new DOMPoint(x, y)); return [p.x / (iw * k) + .5, p.y / (ih * k) + .5]; } };
  return cv;
}

/* ---------- วัดภาพ และปรับอัตโนมัติ (คณิตศาสตร์ธรรมดา ไม่ใช่ AI) ---------- */
function photoStats(cv) {
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, st = Math.max(4, Math.round(d.length / 80000) * 4);
  let n = 0, L = 0, L2 = 0, w = 0, s = 0;
  for (let i = 0; i < d.length; i += st) { const r = d[i], g = d[i + 1], b = d[i + 2], l = r * .299 + g * .587 + b * .114; n++; L += l; L2 += l * l; w += r - b; s += Math.max(r, g, b) - Math.min(r, g, b); }
  L /= n; return { L, sd: Math.sqrt(Math.max(0, L2 / n - L * L)), warm: w / n, sat: s / n };
}
function autoTone(cv) {
  const { L, sd, warm, sat } = photoStats(cv), R = (v, a, b) => Math.round(clamp(v, a, b));
  return { ...ZERO, exp: R(Math.log2(125 / Math.max(L, 20)) * 40, -25, 30), shd: R((110 - L) * .5, 0, 35), hig: R((90 - L) * .4, -30, 0), con: R((58 - sd) * .5, -8, 20), tmp: R((12 - warm) * .25, -14, 14), vib: R((62 - sat) * .5, 0, 25), clr: 8, shp: 10 };
}
