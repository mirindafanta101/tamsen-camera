/* แบบแต่งสำเร็จ: สูตรที่เขียนขึ้นเองทั้งหมด (ไม่ได้คัดลอกไฟล์ของใคร จึงใส่ในแอพได้)
   รูปแบบ  id|ชื่อ|ค่าที่ปรับ  ชื่อค่าดูใน engine.js : hu_/sa_/lu_ = แยกสี, c?0-4 = เส้นโค้ง 5 จุด, sth/hth = สีในเงา/ไฮไลต์ */
const LOOKSETS = [
  ['ผิวสวย', `softskin|ผิวนวล|exp16 con-14 tmp8 sat-4 fade12
milk|ผิวน้ำนม|exp14 con-8 hig-12 shd18 sat-8 lu_o18 sa_o-14 tnt4
peach|พีชหวาน|exp10 shd14 tmp8 tnt8 lu_o12 hu_y-20 hth20 hta10
rose|ชมพูระเรื่อ|exp10 con-6 tnt12 shd12 lu_o14 sa_r8 hth340 hta12
glowskin|ผิวโกลว์|exp8 hig-10 shd16 glw28 lu_o14 tmp6 vib10
honey|น้ำผึ้ง|exp6 tmp20 vib14 lu_o8 hu_y-14 hth38 hta14
clearface|หน้าใสธรรมชาติ|exp10 shd20 hig-16 clr-10 lu_o16 sa_o-8 vib8
studio|สตูดิโอ|exp8 con10 hig-14 shd10 clr10 lu_o10 sa_b-20
tan|ผิวแทน|con10 tmp12 sa_o12 lu_o-10 hig-10 vib8
baby|นุ่มละมุน|exp14 con-18 clr-20 fade10 lu_o12 glw15`],
  ['ใสสไตล์ญี่ปุ่น', `clean|ใสสะอาด|exp18 con4 sat6 shp10
jpair|อากาศโตเกียว|exp18 con-14 hig-20 shd24 tmp-8 sat-10 cb010 hu_g18 lu_b16
jpblue|ฟ้าใส|exp14 shd18 tmp-10 hu_b-14 lu_b20 sa_b10 sa_y-20
jpgreen|เขียวละมุน|exp12 con-10 shd20 hu_g24 sa_g-22 lu_g18 tmp-4
sakura|ซากุระ|exp16 con-8 shd16 tnt14 hu_m10 lu_m14 sa_g-26 hth335 hta14
summer|ปิดเทอมหน้าร้อน|exp14 con6 vib20 hu_b-18 lu_b10 tmp4 cm06
milkblue|ฟ้านม|exp14 con-16 fade14 tmp-14 sa_b-16 lu_b18 cb08
airy|โปร่งเบา|exp20 con-18 hig-24 shd26 sat-12 clr-8
morning|แสงเช้า|exp12 shd16 tmp10 hth48 hta16 sth210 sta8 con-8
soda|โซดา|exp12 con8 vib24 tmp-10 hu_g20 lu_a14 sa_a14`],
  ['เกาหลี', `kcafe|คาเฟ่โซล|exp10 con-10 tmp8 sat-16 cm010 sa_y-18 lu_o10
kcream|ครีมมี่|exp14 con-14 tmp12 sat-14 fade12 hth42 hta12
kgray|เทาอบอุ่น|exp6 con-6 sat-30 tmp6 cm012 sth30 sta8
kpink|ชมพูหม่น|exp8 sat-14 tnt12 cm010 hth345 hta12 sa_g-30
kbeige|เบจ|exp10 con-8 sat-22 tmp14 hu_y-24 sa_g-34 lu_y10
klove|ซีรีส์รัก|exp8 con-6 shd14 tmp6 glw18 sth255 sta10 hth30 hta12
kbutter|เนยสด|exp12 tmp18 hu_y-10 sa_y12 sa_b-24 cm06
knight|โซลยามค่ำ|con8 sat-6 tmp-10 sth235 sta18 hth35 hta14 vig12
ksoft|หมอกจาง|exp10 con-20 clr-14 sat-18 fade16
kfresh|สดชื่น|exp12 con4 vib14 tmp-6 hu_g16 sa_g-10 lu_g12`],
  ['ฟิล์ม', `film|ฟิล์มเก่า|con10 tmp14 sat-22 fade40 grn42 vig22
filmgold|ฟิล์มทอง|exp6 con8 tmp18 sat6 cm010 hth42 hta18 grn20 hu_g-14
filmgreen|ฟิล์มเขียว|con8 tnt-12 cm08 sth150 sta16 hth52 hta12 grn22 sa_r-8
filmport|ฟิล์มพอร์ตเทรต|exp8 con-6 sat-8 tmp6 cm08 lu_o10 hth32 hta10 grn14
filmblue|ฟิล์มฟ้า|con6 tmp-12 cm010 cb012 sth215 sta14 hth45 hta10 grn18
slide|ฟิล์มสไลด์|con22 vib26 hig-8 blk-14 sa_b10 clr10 grn8
expired|ฟิล์มหมดอายุ|con-10 fade24 tnt14 cb020 cg0-6 cm44 cb4-24 grn36 vig16
dispo|กล้องใช้แล้วทิ้ง|exp10 con18 tmp10 vig30 grn30 cb010 sat8 lek18
halation|แสงแดงฟุ้ง|con10 glw26 hth14 hta20 sth210 sta10 grn20
super8|หนัง 8 มม.|con12 tmp22 sat-12 fade22 grn50 vig34 dst30
redscale|ฟิล์มแดง|con10 tmp55 sa_b-70 sa_g-40 hth30 hta45 grn24`],
  ['คาเฟ่และอาหาร', `warmcafe|คาเฟ่อุ่น|exp8 con-6 tmp26 sat-6 fade22
tasty|น่ากิน|exp10 con12 tmp14 sat26 shp30
coffee|กาแฟคั่ว|con10 tmp18 sat-16 sth28 sta22 hu_y-20 sa_g-40 vig14
bakery|เบเกอรี่|exp12 tmp20 vib14 lu_o10 lu_y10 hth42 hta14
freshfood|ผักสด|exp10 con8 vib26 hu_g8 sa_g14 tmp-4 clr12
spicy|รสจัด|con14 vib24 sa_r20 sa_o14 clr16 tmp8
dessert|ของหวาน|exp14 con-6 tnt8 vib14 sa_m12 lu_r8 glw10
darkfood|จานดำ|exp-8 con18 blk-14 clr22 sat-6 vig28 tmp8
brunch|บรันช์|exp14 shd14 hig-14 tmp8 sa_g-12 vib10 clr6
woody|โต๊ะไม้|con6 tmp14 sa_o-8 sth32 sta14 sa_b-30 cm06`],
  ['ท่องเที่ยว', `sea|ทะเลใส|exp12 con8 tmp-10 sat24 shp15
sunset|เย็นย่ำ|exp-4 con8 tmp38 sat14 vig18
island|เกาะสวรรค์|exp8 con10 vib24 hu_b-22 hu_a-8 sa_a18 lu_a10 dhz10
mountain|ภูเขา|con12 clr24 dhz20 vib14 hu_g-10 tmp-4
forest|ป่าลึก|exp-4 con10 hu_g-22 sa_g-14 lu_g-14 sth160 sta12 clr14
autumn|ใบไม้เปลี่ยนสี|con8 tmp16 hu_g-70 hu_y-34 sa_o16 vib8
desert|ทะเลทราย|con10 tmp24 sa_b-20 hu_b-14 hth36 hta18 clr12
snow|หิมะ|exp14 con6 tmp-16 sat-8 hig-10 wht10 lu_b12
golden|ชั่วโมงทอง|exp4 tmp28 hth40 hta26 sth230 sta10 shd12 glw10
bluehour|ฟ้าหลังตะวันตก|exp4 tmp-22 sth230 sta22 hth32 hta16 vib12
oldtown|เมืองเก่า|con8 tmp14 sat-14 cm08 hu_b-16 clr12 fade8
drone|มุมโดรน|con14 dhz26 clr18 vib20 shp18`],
  ['สตรีท', `city|เมืองเย็น|con20 tmp-24 sat-14 shp25 vig20
mag|นิตยสาร|con28 sat-10 shp25 vig14
urban|คอนกรีต|con16 sat-34 clr26 shd12 hig-18 sth215 sta10
tokyo|ตรอกโตเกียว|con12 tmp-10 sth190 sta22 hth345 hta18 sa_g-30
brown|น้ำตาลเมือง|con12 sat-12 hu_g-60 sa_g-40 hu_b-10 sa_b-34 sth25 sta18 tmp8
orangeblack|ดำส้ม|con18 sa_b-60 sa_g-70 sa_o18 blk-16 clr16 sth220 sta8
grit|ดิบเข้ม|con24 clr40 sat-30 shp30 grn18
chrome|โครม|con16 sat-20 hig14 blk-14 tmp-6 clr18
taxi|แท็กซี่เหลือง|con16 sat-24 sa_y50 hu_y-6 sa_b-30 clr14
rain|หลังฝน|exp-4 con10 tmp-14 dhz14 clr18 sth205 sta16 sat-8`],
  ['ภาพยนตร์', `teal|ส้มฟ้า|con12 sth195 sta34 hth32 hta28 sa_g-24 hu_b-24
tealsoft|ส้มฟ้านุ่ม|con-4 sth195 sta20 hth34 hta18 cm010 sat-6
noirblue|คืนสีน้ำเงิน|exp-10 con14 tmp-24 sat-18 sth225 sta28 vig26
drama|ดราม่า|con20 hig-20 shd12 sat-22 clr22 vig24
western|คาวบอย|con12 tmp28 sat-14 hu_g-40 sa_b-40 hth40 hta20 grn14
scifi|ไซไฟ|con16 tmp-18 tnt-10 sth180 sta30 hth200 hta12 clr14
matrix|รหัสเขียว|con16 tnt-26 sth140 sta30 sat-20 vig20
romance|หนังรัก|exp6 con-8 glw22 tmp12 hth25 hta18 sth280 sta10
thriller|ระทึก|exp-8 con22 sat-40 tnt-8 sth170 sta18 vig32 clr18
epic|มหากาพย์|con16 clr20 dhz14 hth42 hta18 sth215 sta20 vib8
bleach|ลดสีเงิน|con30 sat-48 clr18 hig10 grn12`],
  ['ขาวดำ', `mono|ขาวดำ|con22 sat-100 grn18
monosoft|ขาวดำนุ่ม|con-8 sat-100 shd16 cm010
monohard|ขาวดำจัด|con42 sat-100 clr24 blk-16
monofilm|ขาวดำฟิล์ม|con14 sat-100 grn44 cm012 vig16
monoface|ขาวดำผิวสว่าง|con10 sat-100 lu_o34 lu_r22 clr6
monosky|ขาวดำฟ้าเข้ม|con18 sat-100 lu_b-60 lu_a-40 lu_g10 clr20
sepia|ซีเปีย|con4 sat-100 sth32 sta36 hth42 hta34 fade10
selen|ขาวดำอมม่วง|con16 sat-100 sth280 sta16 hth40 hta8
cyano|พิมพ์เขียว|con8 sat-100 sth215 sta60 hth205 hta26
silver|เงินด้าน|con-4 sat-100 cm018 cm4-14 clr14 grn12`],
  ['วินเทจ', `y70|ยุค 70|con-4 tmp26 sat-8 cm014 cb018 cb4-26 hu_g-20 grn20
y80|ยุค 80|con10 tnt16 vib16 sth275 sta22 hth335 hta16 grn16
y90|ยุค 90|con8 tmp6 cm010 sat-10 cg06 grn24 vig16
instant|อินสแตนต์|exp8 con-8 fade18 tmp10 cb016 hth50 hta18 vig12
postcard|โปสการ์ด|con6 sat12 fade18 tmp14 cb4-20 grn12
dusty|ฝุ่นเวลา|con-14 sat-30 tmp16 fade28 grn26 dst40
faded|ซีดแดด|exp10 con-20 fade34 tmp12 sat-18
crossp|ล้างสลับน้ำยา|con18 cr0-12 cr412 cb024 cb4-30 cg18 vib10
attic|รูปในลิ้นชัก|con-6 sat-40 tmp30 fade26 sth30 sta20 vig28 grn20
vhs|เทปวิดีโอ|con6 sat16 clr-24 tnt10 sth240 sta20 grn40 fade10`],
  ['กลางคืนและนีออน', `neon|นีออน|con16 vib30 sth270 sta32 hth325 hta22 clr12
cyber|ไซเบอร์|con18 tmp-20 tnt18 sth195 sta34 hth315 hta30 sa_y-50
purple|คืนสีม่วง|con10 hu_b26 sth275 sta30 hth300 hta12 vib12
nightclean|กลางคืนใส|exp10 shd16 hig-24 nr30 dhz14 tmp-8 vib10
warmbulb|แสงหลอดไฟ|tmp18 hig-20 shd10 hth36 hta22 sth20 sta12 glw16
concert|คอนเสิร์ต|con20 vib24 hig-22 blk-16 clr16 glw14
moon|แสงจันทร์|exp-4 con10 tmp-28 sat-26 sth225 sta24 hth210 hta12
bokehlight|ไฟพร่า|con6 hig-14 glw36 tmp8 vib14
midnight|เที่ยงคืน|exp-14 con16 sat-20 sth235 sta26 vig30
arcade|ตู้เกม|con14 vib34 tnt12 sth250 sta26 hth185 hta18`],
  ['มืดขรึม', `moody|มู้ดดี้|exp-8 con10 hig-18 cm08 hu_g-30 sa_g-40 sa_b-24 sth200 sta10 vig18
moodygreen|เขียวขรึม|exp-8 con8 hu_g-12 sa_g-30 lu_g-20 sth155 sta16 vig16 cm08
moodybrown|น้ำตาลขรึม|exp-6 con10 tmp12 sa_b-50 hu_g-50 sa_g-44 sth25 sta18 vig18
dark|เงาลึก|exp-14 con18 blk-18 sat-12 clr14 vig26
smoke|ควัน|exp-6 con-8 sat-34 cm016 clr12 sth220 sta10
wine|ไวน์แดง|exp-6 con12 sa_r14 hu_r-8 sa_g-50 sa_b-30 sth345 sta20 vig20
storm|ก่อนพายุ|exp-8 con16 clr28 dhz16 tmp-12 sat-20 vig18
velvet|กำมะหยี่|exp-6 con14 sth290 sta18 hth25 hta10 sat-8 vig22 glw10
matte|ด้านเข้ม|con6 cm022 cm4-10 sat-14 clr10
candle|แสงเทียน|exp-8 con10 tmp34 hth30 hta20 vig30 sa_b-50`],
  ['พาสเทลและแฟนซี', `pastel|พาสเทล|exp16 con-20 vib10 lu_r10 lu_b16 lu_g12 fade12
candy|ลูกกวาด|exp10 vib36 tnt12 lu_m10 hu_b10 con4
unicorn|ยูนิคอร์น|exp10 con-10 sth280 sta24 hth325 hta22 vib14 glw18
mint|มินต์|exp12 con-8 hu_g40 hu_y20 sth165 sta18 sa_o-6
lavender|ลาเวนเดอร์|exp10 con-10 hu_b28 tnt12 sth265 sta20 hth300 hta8
dream|ความฝัน|exp8 con-14 glw48 clr-20 tnt6 vib10
aqua|ใต้น้ำ|con4 tmp-26 tnt-12 sth190 sta28 hth175 hta18
sunkiss|แดดจูบ|exp6 tmp20 lek36 glw16 hth38 hta16 con-6
pop|ป๊อปอาร์ต|con26 vib44 sat14 clr14
duo|สองสี|sat-100 con16 sth250 sta80 hth25 hta70`],
];
const parseV = s => { const v = {}; for (const w of s.split(' ')) { const m = w.match(/^(c[mrgb]\d|(?:hu|sa|lu)_[a-z]|[a-z]+)(-?\d+)$/); if (!m || !(m[1] in ZERO)) throw new Error('สูตรผิด: ' + w); v[m[1]] = +m[2]; } return v; };
const PRESETS = [{ id: 'none', n: 'ต้นฉบับ', v: { ...ZERO } }, ...LOOKSETS.flatMap(([g, t]) => t.split('\n').map(l => { const [id, n, s] = l.split('|'); return { id, n, g, v: { ...ZERO, ...parseV(s) } }; }))];
const TOP = ['clean', 'softskin', 'kcafe', 'filmgold', 'teal', 'jpair', 'moody', 'warmcafe', 'golden', 'mono', 'glowskin', 'neon']; // แสดงในหมวด "แนะนำ"
const presetName = id => id === 'tone' ? 'โทนจากแม่แบบ' : PRESETS.find(p => p.id === id)?.n || 'ต้นฉบับ';

/* ---------- นำเข้าพรีเซ็ตของคนอื่นที่ผู้ใช้โหลดมาเอง ----------
   .xmp .lrtemplate .dng (Lightroom), .cube (LUT ที่ Photoshop ใช้), .zip ที่มีไฟล์เหล่านี้ */
const LRC = { Red: 'r', Orange: 'o', Yellow: 'y', Green: 'g', Aqua: 'a', Blue: 'b', Purple: 'p', Magenta: 'm' };
function fromLR(text, name) {
  const lua = !text.includes('crs:'), get = k => { const m = lua ? text.match(new RegExp(`\\b${k}\\s*=\\s*"?([^",\\n}]+)`)) : text.match(new RegExp(`crs:${k}(?:="([^"]*)"|>([^<]*)<)`)); return m ? (m[1] ?? m[2]).trim() : null; };
  let hit = 0; const num = (...ks) => { for (const k of ks) { const x = parseFloat(get(k)); if (Number.isFinite(x)) { if (x) hit++; return x; } } return 0; };
  const v = { ...ZERO }, R = (x, a = -100, b = 100) => Math.round(clamp(x, a, b)) || 0;
  v.exp = R(num('Exposure2012', 'Exposure') * 100); v.con = R(num('Contrast2012') * .5); v.hig = R(num('Highlights2012')); v.shd = R(num('Shadows2012')); v.wht = R(num('Whites2012')); v.blk = R(num('Blacks2012'));
  v.clr = R(num('Clarity2012') + num('Texture') * .4); v.dhz = R(num('Dehaze')); v.vib = R(num('Vibrance')); v.sat = R(num('Saturation')); v.tmp = R(num('IncrementalTemperature') * .6); v.tnt = R(num('IncrementalTint') * .6);
  v.grn = R(num('GrainAmount'), 0); v.vig = R(-num('PostCropVignetteAmount'), 0); v.shp = R((num('Sharpness') - 40) * .7, 0);
  for (const [k, c] of Object.entries(LRC)) { v['hu_' + c] = R(num('HueAdjustment' + k)); v['sa_' + c] = R(num('SaturationAdjustment' + k)); v['lu_' + c] = R(num('LuminanceAdjustment' + k)); }
  v.sth = R(num('SplitToningShadowHue'), 0, 360); v.sta = R(num('SplitToningShadowSaturation'), 0); v.hth = R(num('SplitToningHighlightHue'), 0, 360); v.hta = R(num('SplitToningHighlightSaturation'), 0);
  if (/^true$/i.test(get('ConvertToGrayscale') || '') || /Monochrome/i.test(get('CameraProfile') || '')) { hit++; v.sat = -100; for (const [k, c] of Object.entries(LRC)) v['lu_' + c] = R(num('GrayMixer' + k)); }
  for (const [suf, c] of [['', 'm'], ['Red', 'r'], ['Green', 'g'], ['Blue', 'b']]) {
    const m = lua ? text.match(new RegExp(`ToneCurvePV2012${suf}\\s*=\\s*\\{([^}]*)\\}`)) : text.match(new RegExp(`<crs:ToneCurvePV2012${suf}>([\\s\\S]*?)</crs:ToneCurvePV2012${suf}>`)); if (!m) continue;
    const q = (lua ? m[1] : [...m[1].matchAll(/<rdf:li>([^<]*)</g)].map(x => x[1]).join(',')).split(',').map(Number).filter(Number.isFinite), pts = []; for (let i = 0; i + 1 < q.length; i += 2) pts.push([q[i], q[i + 1]]);
    if (pts.length < 2) continue;
    CURVE_X.forEach((x, i) => { let j = pts.findIndex(p => p[0] >= x), y; if (j < 0) y = pts.at(-1)[1]; else if (!j) y = pts[0][1]; else { const [a, b] = [pts[j - 1], pts[j]]; y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); } v['c' + c + i] = R(y - x); if (R(y - x)) hit++; });
  }
  if (!hit) throw new Error('ไม่มีค่าที่แอพนี้อ่านได้');
  const t = lua ? text.match(/\btitle\s*=\s*"([^"]+)"/)?.[1] : text.match(/<crs:Name>[\s\S]*?<rdf:li[^>]*>([^<]+)</)?.[1];
  return { n: (t || name).replace(/&amp;/g, '&').trim().slice(0, 40), v };
}
function fromCube(text, name) {
  let n = 0, lo = [0, 0, 0], hi = [1, 1, 1]; const a = [];
  for (const l of text.split(/\r?\n/)) {
    const w = l.trim().split(/\s+/); if (!w[0] || w[0][0] === '#') continue;
    if (w[0] === 'LUT_3D_SIZE') { n = +w[1]; if (!(n >= 2 && n <= 129)) throw new Error('ขนาด LUT ไม่รองรับ'); } else if (w[0] === 'DOMAIN_MIN') lo = w.slice(1, 4).map(Number); else if (w[0] === 'DOMAIN_MAX') hi = w.slice(1, 4).map(Number);
    else if (w.length === 3 && Number.isFinite(+w[0])) a.push(+w[0] * 255, +w[1] * 255, +w[2] * 255);
  }
  if (!n || a.length !== n ** 3 * 3 || !a.every(Number.isFinite)) throw new Error('ไฟล์ LUT ไม่สมบูรณ์');
  const L = { n, d: a }, m = Math.min(33, n), d = new Float32Array(m ** 3 * 3), o = [0, 0, 0], s = 1 / (m - 1), at = (x, c) => (x * s - lo[c]) / (hi[c] - lo[c] || 1) * 255;
  for (let b = 0, i = 0; b < m; b++) for (let g = 0; g < m; g++) for (let r = 0; r < m; r++, i += 3) { sampleCube(L, at(r, 0), at(g, 1), at(b, 2), o); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; }
  return { n: name.slice(0, 40), v: { ...ZERO, lut: 100 }, cube: { n: m, d } };
}
async function unzip(buf) { // อ่านสารบัญท้ายไฟล์ แล้วแตกเฉพาะไฟล์พรีเซ็ต
  const D = new DataView(buf), out = []; let e = buf.byteLength - 22; while (e >= 0 && D.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('ไฟล์ zip เสีย');
  let p = D.getUint32(e + 16, true);
  for (let i = D.getUint16(e + 10, true); i-- && D.getUint32(p, true) === 0x02014b50;) {
    const how = D.getUint16(p + 10, true), size = D.getUint32(p + 20, true), full = D.getUint32(p + 24, true), nl = D.getUint16(p + 28, true), at = D.getUint32(p + 42, true), name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nl));
    p += 46 + nl + D.getUint16(p + 30, true) + D.getUint16(p + 32, true);
    if (!/\.(xmp|lrtemplate|dng|cube)$/i.test(name) || /(^|\/)(__MACOSX|\.)/.test(name) || full > 8e7 || out.length >= 300) continue;
    const from = at + 30 + D.getUint16(at + 26, true) + D.getUint16(at + 28, true), raw = new Blob([new Uint8Array(buf, from, size)]);
    out.push({ name, get: () => how ? new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() : raw.arrayBuffer() });
  }
  return out;
}
async function readPresets(files) { // คืน {ok:[แบบ], bad:จำนวนที่อ่านไม่ได้}
  const ok = []; let bad = 0; const list = [];
  for (const f of files) try { if (/\.zip$/i.test(f.name)) { const z = await unzip(await f.arrayBuffer()); if (!z.length) bad++; list.push(...z); } else list.push({ name: f.name, get: () => f.arrayBuffer() }); } catch { bad++; }
  for (const f of list) try {
    const buf = await f.get(), name = f.name.split('/').pop().replace(/\.\w+$/, ''), utf = b => new TextDecoder().decode(b);
    if (/\.cube$/i.test(f.name)) ok.push(fromCube(utf(buf), name));
    else if (/\.dng$/i.test(f.name)) { const s = new TextDecoder('latin1').decode(buf), a = s.indexOf('<x:xmpmeta'), b = s.indexOf('</x:xmpmeta>', a); if (a < 0 || b < 0) throw new Error('ไม่มีค่าแต่งใน DNG'); ok.push(fromLR(utf(new Uint8Array(buf, a, b - a + 12)), name)); }
    else ok.push(fromLR(utf(buf), name));
  } catch { bad++; }
  return { ok, bad };
}
