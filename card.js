/* 티켓마다 고르는 서체. 장르를 대표하는 것들로, 맥과 아이폰에 기본으로 들어 있는 서체만 쓴다 */
const TICKET_FONTS = {
  system:  { name: '기본', family: '' },
  rounded: { name: '둥근', family: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold"' },
  futura:  { name: '기하', family: 'Futura, "Century Gothic"' },
  didot:   { name: '패션', family: 'Didot, "Bodoni 72", "Bodoni MT"' },
  typer:   { name: '타자기', family: '"American Typewriter", Courier' },
  din:     { name: '산업', family: '"DIN Condensed", "DIN Alternate", "Arial Narrow"' },
  marker:  { name: '손글씨', family: '"Marker Felt", "Chalkboard SE", "Comic Sans MS"' },
  mono:    { name: '터미널', family: 'ui-monospace, "SF Mono", Menlo' },
};
const TICKET_PATTERNS = { none: '없음', dots: '점', lines: '빗금', grid: '모눈', waves: '물결' };
let FONT = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Pretendard", "Noto Sans KR", sans-serif';
const BASE_FONT = FONT;
// 서체를 공항 코드에만 쓸 때, 그 서체. 나머지 글자는 기본 서체로 둔다
let TITLE_FAMILY = null;

// 공항 좌표(위도, 경도). 기내 창밖 풍경에서 해의 위치를 구할 때 쓴다
const COORDS = Object.fromEntries(`ICN 37.46 126.44;GMP 37.56 126.79;PUS 35.18 128.94;CJU 33.51 126.49;NRT 35.77 140.39;HND 35.55 139.78;KIX 34.43 135.24;FUK 33.59 130.45
CTS 42.78 141.69;OKA 26.20 127.65;PEK 40.08 116.58;PVG 31.14 121.81;HKG 22.31 113.91;TPE 25.08 121.23;ULN 47.65 106.82;BKK 13.69 100.75;SGN 10.82 106.65
HAN 21.22 105.81;DAD 16.04 108.20;SIN 1.36 103.99;KUL 2.75 101.71;MNL 14.51 121.02;CEB 10.31 123.98;DPS -8.75 115.17;CGK -6.13 106.66;DEL 28.56 77.10
BOM 19.09 72.87;KTM 27.70 85.36;DXB 25.25 55.36;DOH 25.27 51.61;IST 41.26 28.74;LHR 51.47 -0.45;CDG 49.01 2.55;FRA 50.04 8.56;MUC 48.35 11.79;AMS 52.31 4.76
FCO 41.80 12.25;MXP 45.63 8.72;BCN 41.30 2.08;MAD 40.49 -3.57;ZRH 47.46 8.55;VIE 48.11 16.57;PRG 50.10 14.26;HEL 60.32 24.96;JFK 40.64 -73.78;EWR 40.69 -74.17
BOS 42.36 -71.01;IAD 38.95 -77.46;ATL 33.64 -84.43;YYZ 43.68 -79.63;ORD 41.98 -87.90;DFW 32.90 -97.04;MEX 19.44 -99.07;LAX 33.94 -118.41;SFO 37.62 -122.38
SEA 47.45 -122.31;LAS 36.08 -115.15;YVR 49.19 -123.18;HNL 21.32 -157.92;GRU -23.43 -46.47;SYD -33.94 151.18;MEL -37.67 144.84;AKL -37.01 174.79
GUM 13.48 144.80;SPN 15.12 145.73`.split(/[;\n]/).map(l => { const [k, a, b] = l.trim().split(' '); return [k, { lat: Number(a), lon: Number(b) }]; }));
const AIRPORTS = `
ICN|서울|인천|Asia/Seoul
GMP|서울|김포|Asia/Seoul
PUS|부산|김해|Asia/Seoul
CJU|제주||Asia/Seoul
NRT|도쿄|나리타|Asia/Tokyo
HND|도쿄|하네다|Asia/Tokyo
KIX|오사카|간사이|Asia/Tokyo
FUK|후쿠오카||Asia/Tokyo
CTS|삿포로|신치토세|Asia/Tokyo
OKA|오키나와|나하|Asia/Tokyo
PEK|베이징|서우두|Asia/Shanghai
PVG|상하이|푸둥|Asia/Shanghai
HKG|홍콩||Asia/Hong_Kong
TPE|타이베이|타오위안|Asia/Taipei
ULN|울란바토르||Asia/Ulaanbaatar
BKK|방콕|수완나품|Asia/Bangkok
SGN|호찌민|떤선녓|Asia/Ho_Chi_Minh
HAN|하노이|노이바이|Asia/Ho_Chi_Minh
DAD|다낭||Asia/Ho_Chi_Minh
SIN|싱가포르|창이|Asia/Singapore
KUL|쿠알라룸푸르||Asia/Kuala_Lumpur
MNL|마닐라||Asia/Manila
CEB|세부||Asia/Manila
DPS|발리|응우라라이|Asia/Makassar
CGK|자카르타||Asia/Jakarta
DEL|델리||Asia/Kolkata
BOM|뭄바이||Asia/Kolkata
KTM|카트만두||Asia/Kathmandu
DXB|두바이||Asia/Dubai
DOH|도하||Asia/Qatar
IST|이스탄불||Europe/Istanbul
LHR|런던|히스로|Europe/London
CDG|파리|샤를 드골|Europe/Paris
FRA|프랑크푸르트||Europe/Berlin
MUC|뮌헨||Europe/Berlin
AMS|암스테르담|스키폴|Europe/Amsterdam
FCO|로마|피우미치노|Europe/Rome
MXP|밀라노|말펜사|Europe/Rome
BCN|바르셀로나||Europe/Madrid
MAD|마드리드||Europe/Madrid
ZRH|취리히||Europe/Zurich
VIE|빈||Europe/Vienna
PRG|프라하||Europe/Prague
HEL|헬싱키||Europe/Helsinki
JFK|뉴욕|존 F. 케네디|America/New_York
EWR|뉴욕|뉴어크|America/New_York
BOS|보스턴||America/New_York
IAD|워싱턴|덜레스|America/New_York
ATL|애틀랜타||America/New_York
YYZ|토론토||America/Toronto
ORD|시카고|오헤어|America/Chicago
DFW|댈러스||America/Chicago
MEX|멕시코시티||America/Mexico_City
LAX|로스앤젤레스||America/Los_Angeles
SFO|샌프란시스코||America/Los_Angeles
SEA|시애틀||America/Los_Angeles
LAS|라스베이거스||America/Los_Angeles
YVR|밴쿠버||America/Vancouver
HNL|호놀룰루||Pacific/Honolulu
GRU|상파울루||America/Sao_Paulo
SYD|시드니||Australia/Sydney
MEL|멜버른||Australia/Melbourne
AKL|오클랜드||Pacific/Auckland
GUM|괌||Pacific/Guam
SPN|사이판||Pacific/Saipan
`.trim().split('\n').reduce((m, l) => {
  const [code, city, name, tz] = l.split('|');
  m[code] = { code, city, name, tz };
  return m;
}, {});

const THEMES = {
  light:  { page: '#EEF0F3', card: '#FFFFFF', text: '#17191C', muted: '#7A808A', line: '#CDD2D9' },
  dark:   { page: '#0B0C0E', card: '#1A1C20', text: '#F2F3F5', muted: '#8B919B', line: '#454A53' },
  blue:   { card: '#1F5BFF', text: '#FFFFFF', muted: '#C7D6FF', line: '#7399FF' },
  yellow: { card: '#FFD60A', text: '#17191C', muted: '#6E5C00', line: '#C7A600' },
  pink:   { card: '#FF4D9D', text: '#FFFFFF', muted: '#FFD6E9', line: '#FF9CC8' },
  red:    { card: '#F03A2E', text: '#FFFFFF', muted: '#FFD3CF', line: '#F88D85' },
  green:  { card: '#10B36A', text: '#FFFFFF', muted: '#CFF4E1', line: '#6CD8A5' },
  orange: { card: '#FF7A1A', text: '#17191C', muted: '#6B2E00', line: '#C95A0A' },
  // 편집 화면의 미리보기: 바탕 없이 점선 테두리만 두고 정보를 채워 넣는다
  outline: { card: 'none', text: '#17191C', muted: '#7A808A', line: '#B9BFC8', outline: true },
  live:   { page: '#2C2C2E', card: '#000000', text: '#FFFFFF', muted: '#98989F', line: '#48484A' },
};
// 티켓마다 고를 수 있는 색
const TICKET_COLORS = ['light', 'dark', 'blue', 'yellow', 'pink', 'red', 'green', 'orange'];

/* ---------- 시간 계산 ---------- */

const fmtCache = {};
function parts(utc, tz) {
  const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }));
  const o = {};
  for (const p of f.formatToParts(new Date(utc))) o[p.type] = Number(p.value);
  return { y: o.year, m: o.month, d: o.day, h: o.hour, mi: o.minute };
}
function offset(utc, tz) {
  const p = parts(utc, tz);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - Math.floor(utc / 60000) * 60000;
}
function toUtc(local, tz) {
  const n = (local.match(/\d+/g) || []).map(Number);
  if (n.length < 5) throw new Error('일시를 입력해 주세요.');
  const guess = Date.UTC(n[0], n[1] - 1, n[2], n[3], n[4]);
  const u = guess - offset(guess, tz);
  return guess - offset(u, tz);
}
const pad = n => String(n).padStart(2, '0');
const hm = p => `${pad(p.h)}:${pad(p.mi)}`;
const WD = '일월화수목금토';
const weekday = p => WD[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()];
/* 카드 글자의 언어. 'ko' 또는 'en' */
let LANG = 'ko';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WORDS = {
  ko: { noDiff: '시차 없음', diff: '시차', noAirline: '항공사 없음', noFlight: '편명 없음' },
  en: { noDiff: 'No time difference', diff: 'Time diff', noAirline: 'No airline', noFlight: 'No flight no.' },
};
const word = k => WORDS[LANG][k];
const dateLong = p => LANG === 'en' ? `${MONTHS[p.m - 1]} ${p.d}` : `${p.m}월 ${p.d}일`;
function spanText(min) {
  const h = Math.floor(min / 60), m = min % 60;
  if (LANG === 'en') return [h ? `${h}h` : '', m ? `${m}m` : ''].filter(Boolean).join(' ') || '0m';
  return [h ? `${h}시간` : '', m ? `${m}분` : ''].filter(Boolean).join(' ') || '0분';
}

// 재생 중에는 한 프레임에 여러 번 불린다. 같은 입력이면 지난 결과(또는 오류)를 그대로 돌려준다
let computeKey = null, computeOut = null;
function compute(f) {
  const key = [f.from.tz, f.to.tz, f.dep, f.arr, f.mode, f.durH, f.durM].join('|');
  if (key !== computeKey) {
    computeKey = key;
    try { computeOut = { ok: computeRaw(f) }; } catch (e) { computeOut = { err: e }; }
  }
  if (computeOut.err) throw computeOut.err;
  return { ...computeOut.ok };
}
function computeRaw(f) {
  if (!f.from.tz || !f.to.tz) throw new Error('공항 코드를 입력해 주세요.');
  const dep = toUtc(f.dep, f.from.tz);
  let arr;
  if (f.mode === 'arr') {
    arr = toUtc(f.arr, f.to.tz);
  } else {
    arr = dep + ((Number(f.durH) || 0) * 60 + (Number(f.durM) || 0)) * 60000;
  }
  if (!(arr > dep)) throw new Error(f.mode === 'arr' ? '도착이 출발보다 빠릅니다.' : '비행시간을 입력해 주세요.');
  if (arr - dep > 30 * 3600000) throw new Error('비행시간이 너무 깁니다.');
  return { dep, arr, min: Math.round((arr - dep) / 60000) };
}

/* 한 도시의 줄: 양 끝 시각, 기내에서 지나가는 정시, 자정 */
function rowData(dep, arr, tz, every = 60) {
  const ticks = [];
  const Q = 15 * 60000;
  for (let t = Math.floor(dep / Q) * Q + Q; t < arr; t += Q) {
    const p = parts(t, tz);
    if (p.mi % every === 0) ticks.push({ t, h: p.h, mi: p.mi });
  }
  const days = [{ from: null, p: parts(dep, tz) }];
  for (const k of ticks) if (k.h === 0 && k.mi === 0) days.push({ from: k.t, p: parts(k.t, tz) });
  return { start: parts(dep, tz), end: parts(arr, tz), ticks, days };
}

/* ---------- 카드 그리기 ---------- */

const mctx = document.createElement('canvas').getContext('2d');
/* 글자가 실제로 칠해지는 범위의 세로 중심(기준선에서 위로 얼마인지) */
function inkCenter(text, size, weight) {
  mctx.font = `${weight || 400} ${size}px ${FONT}`;
  const m = mctx.measureText(text);
  return (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
}
/* 폭을 넘는 글자는 끝을 줄임표로 자른다 */
function fit(text, size, max, weight) {
  text = String(text || '');
  if (tw(text, size, weight) <= max) return text;
  while (text.length > 1 && tw(text + '…', size, weight) > max) text = text.slice(0, -1);
  return text.trimEnd() + '…';
}
function tw(text, size, weight) {
  mctx.font = `${weight || 400} ${size}px ${FONT}`;
  return mctx.measureText(text).width;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function T(x, y, text, o) {
  return `<text x="${x.toFixed(1)}" y="${y}" font-size="${o.size}" font-weight="${o.weight || 400}" fill="${o.fill}"` +
    (o.anchor ? ` text-anchor="${o.anchor}"` : '') + (o.family ? ` font-family='${o.family}'` : '') + (o.opacity != null ? ` fill-opacity="${o.opacity.toFixed(2)}"` : '') + (o.tnum ? ` style="font-variant-numeric: tabular-nums"` : '') + `>${esc(text)}</text>`;
}

const PLANE = 'M11,0 C11,-1.2 9,-1.8 7,-1.8 L2,-1.8 L-3,-9 L-5.5,-9 L-2.5,-1.8 L-7,-1.8 L-9,-4.5 L-10.8,-4.5 L-9.6,0 L-10.8,4.5 L-9,4.5 L-7,1.8 L-2.5,1.8 L-5.5,9 L-3,9 L2,1.8 L7,1.8 C9,1.8 11,1.2 11,0 Z';

/* 공항 코드 사이: 위로 굽은 궤적, 꼭대기에 비행기 */
function drawArc(s, c, o) {
  const { ax, bx, ay, top, cx, scale } = o;
  if (bx - ax < 60) return;
  const at = t => [(1 - t) * (1 - t) * ax + 2 * t * (1 - t) * cx + t * t * bx, (1 - t) * (1 - t) * ay + 2 * t * (1 - t) * top + t * t * ay];
  const gap = 20 * scale / (bx - ax), seg = (t0, t1) => {
    let d = '';
    for (let i = 0; i <= 24; i++) { const [x, y] = at(t0 + (t1 - t0) * i / 24); d += `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)} `; }
    return d;
  };
  if (o.progress == null) {
    s.push(`<path d="${seg(0, 0.5 - gap)}${seg(0.5 + gap, 1)}" fill="none" stroke="${c.line}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`);
    s.push(`<path transform="translate(${cx},${(ay + top) / 2}) scale(${scale})" fill="${c.text}" d="${PLANE}"/>`);
    return;
  }
  // 재생 중: 비행기가 궤적을 따라 움직이고, 지나온 구간은 진하게 칠한다
  const t = Math.min(1, Math.max(0, o.progress)), [px, py] = at(t);
  const a = at(Math.max(0, t - 0.01)), b = at(Math.min(1, t + 0.01)), turn = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
  const line = (t0, t1, color) => { if (t1 > t0) s.push(`<path d="${seg(t0, t1)}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`); };
  line(0, t - gap, c.text); line(t + gap, 1, c.line);
  s.push(`<path transform="translate(${px.toFixed(1)},${py.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${scale})" fill="${c.text}" d="${PLANE}"/>`);
}

/* 시각: 10:00 뒤에 작은 AM/PM */
function clock(x, y, p, o) {
  const small = Math.round(o.size * 0.56);
  return `<text x="${x}" y="${y}" font-size="${o.size}" font-weight="${o.weight || 400}" fill="${o.fill}"` +
    (o.anchor ? ` text-anchor="${o.anchor}"` : '') + (o.opacity != null ? ` fill-opacity="${o.opacity}"` : '') +
    `>${p.h % 12 || 12}:${pad(p.mi)}<tspan dx="${(o.size * 0.12).toFixed(1)}" font-size="${small}">${p.h < 12 ? 'AM' : 'PM'}</tspan></text>`;
}
const FAINT = 0.25;

/* 두 줄 시계의 정시 숫자. 탑승권에 찍히는 쪽 끝이 가장 진하고 반대쪽으로 갈수록 옅어진다 */
function drawTicks(s, c, f, time, o) {
  const { dep, arr, min } = time, { x0, x1, tickSize } = o;
  const X = t => x0 + (t - dep) / (arr - dep) * (x1 - x0);
  const perHour = (x1 - x0) / (min / 60);
  const step = Math.max(1, Math.ceil(o.minGap / perHour));
  return [{ tz: f.from.tz, y: o.ys[0], fromStart: true }, { tz: f.to.tz, y: o.ys[1], fromStart: false }].map(row => {
    const rd = rowData(dep, arr, row.tz);
    const fade = x => { const k = (x - x0) / (x1 - x0); return 1 - (1 - FAINT) * (row.fromStart ? k : 1 - k); };
    const first = rd.ticks.length ? rd.ticks[0].t : 0;
    const shown = rd.ticks.filter(k => {
      const x = X(k.t);
      return x - x0 >= o.edge && x1 - x >= o.edge && Math.round((k.t - first) / 3600000) % step === 0;
    });
    for (const k of shown) s.push(T(X(k.t), row.y, pad(k.h), { size: tickSize, fill: c.text, opacity: fade(X(k.t)), anchor: 'middle' }));
    // 날짜가 바뀌는 자리: 자정 앞뒤로 보이는 두 숫자의 한가운데. 숫자 위치는 건드리지 않는다
    const half = tw('00', tickSize) / 2;
    const midnights = rd.ticks.filter(k => k.h === 0).map(k => k.t);
    if (rd.end.h === 0 && rd.end.mi === 0) midnights.push(arr);
    for (const m of midnights) {
      const before = shown.filter(k => k.t < m).pop(), after = shown.find(k => k.t >= m);
      const a = before ? X(before.t) + half : o.lb, b = after ? X(after.t) - half : o.rb;
      const mx = (a + b) / 2;
      s.push(`<circle cx="${mx.toFixed(1)}" cy="${(row.y - tickSize * 0.36).toFixed(1)}" r="1.4" fill="${c.text}" fill-opacity="${Math.min(1, Math.max(FAINT, fade(mx))).toFixed(2)}"/>`);
    }
    return rd;
  });
}

/* 두 줄 시계의 양 끝 시각 */
function drawEnds(s, c, o, top, bottom) {
  const { L, R, ys, size } = o;
  const put = (p, y, right, opacity) => s.push(T(right ? R : L, y, hm(p), { size, fill: c.text, opacity, ...(right ? { anchor: 'end' } : {}) }));
  put(top.start, ys[0], false, 1); put(top.end, ys[0], true, FAINT);
  put(bottom.start, ys[1], false, FAINT); put(bottom.end, ys[1], true, 1);
}

/* 세로로 세운 두 줄 시계. 줄은 같은 간격으로 놓는다 */
function drawColumns(s, c, f, time, o) {
  const { dep, arr, min } = time, { L, R, y0, y1, size } = o;
  // 숫자 간격: 짧은 비행은 15분·30분, 긴 비행은 1시간의 배수
  const perMin = (y1 - y0) / min;
  const every = [15, 30].find(e => e * perMin >= o.minGap) || 60;
  const step = every < 60 ? 1 : Math.max(1, Math.ceil(o.minGap / (60 * perMin)));
  // 가운데 비행선: 출발 순간에서 도착 순간까지
  const mid = (L + R) / 2, ya = y0 - size * 0.36, yb = y1 - size * 0.36;
  const ym = (ya + yb) / 2;
  const dots = '0.1 4.5', inner = 28, tW = tw('00:00', size);
  // 시차 글자: 숫자만 / hr 단위 / 시계 아이콘
  const markText = () => o.fmt === 'label' ? diffLabel(f, time) : diffShort(f, time) + (o.fmt.includes('hr') ? ' hr' : '');
  const markWidth = () => tw(markText(), size) + (o.fmt.includes('icon') ? 15 : 0);
  const mark = (x, y) => {
    const text = markText(), icon = o.fmt.includes('icon') ? 15 : 0;
    const w = tw(text, size) + icon, left = x - w / 2;
    if (icon) s.push(`<g transform="translate(${(left + 5.5).toFixed(1)},${(y - size * 0.36).toFixed(1)})" fill="none" stroke="${c.muted}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><circle r="5"/><path d="M0,-2.8 V0 L2,1.3"/></g>`);
    s.push(T(left + icon, y, text, { size, fill: c.muted }));
  };
  let hasStart = true, lineTop = ya;
  const startDot = () => {};
  // 시차가 없으면 시간대 대신 가운데에 '시차 없음'만 적는다
  const noDiff = offset(dep, f.from.tz) === offset(dep, f.to.tz) && offset(arr, f.from.tz) === offset(arr, f.to.tz);
  if (noDiff) {
    s.push(T(mid, y0 - 20, word('noDiff'), { size, fill: c.text, opacity: FAINT, anchor: 'middle' }));
  } else if (o.diff === 'inline') {
    // 첫 줄의 두 시각 사이에 시차를 적는다: 왼쪽 시각 + 시차 = 오른쪽 시각
    mark(mid, y0);
    lineTop = y0 + 8; hasStart = false;
  } else if (o.diff === 'zones') {
    // 세로 시계 위 한 줄: 왼쪽 끝에 출발지 시간대, 가운데 시차, 오른쪽 끝에 도착지 시간대
    const ly = y0 - 20, faint = { size, fill: c.text, opacity: FAINT }, zone = tz => {
      const m = Math.round(offset(dep, tz) / 60000), a = Math.abs(m);
      return `UTC${m < 0 ? '\u2212' : '+'}${Math.floor(a / 60)}:${pad(a % 60)}`;
    };
    s.push(T(L, ly, zone(f.from.tz), faint), T(R, ly, zone(f.to.tz), { ...faint, anchor: 'end' }));
    s.push(T(mid, ly, markText(), { ...faint, anchor: 'middle' }));
  } else if (o.diff === 'stem') {
    // 출발점에서 위로 점선을 올리고 그 끝에 시차를 적는다
    const ly = y0 - 34;
    s.push(`<path d="M${mid},${ya - 6} V${ly + 5}" stroke="${c.muted}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="${dots}"/>`);
    mark(mid, ly);
  } else if (o.diff === 'bracket') {
    // 출발점 위에 시차를 적고, 양 끝이 두 출발 시각으로 내려오는 점선 꺾쇠를 그린다
    const ly = y0 - 28, ay = ly - size * 0.36, ax = mid - inner - tW * 0.75, bx = mid + inner + tW * 0.75, half = markWidth() / 2 + 6, foot = y0 - size - 5;
    s.push(`<path d="M${ax},${foot} V${ay} H${mid - half} M${mid + half},${ay} H${bx} V${foot}" fill="none" stroke="${c.muted}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dots}"/>`);
    mark(mid, ly);
  } else if (o.diff === 'arrow') {
    // 출발점 위에 시차를 적고, 그 뒤로 두 열을 향하는 점선 화살표를 좌우로 뻗는다
    const ly = y0 - 17, ay = ly - size * 0.36, ax = mid - inner - tW, bx = mid + inner + tW, half = markWidth() / 2 + 6;
    s.push(`<path d="M${ax + 2},${ay} H${mid - half} M${mid + half},${ay} H${bx - 2}" stroke="${c.muted}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="${dots}"/>`);
    s.push(`<path d="M${ax + 4},${ay - 3} L${ax},${ay} L${ax + 4},${ay + 3} M${bx - 4},${ay - 3} L${bx},${ay} L${bx - 4},${ay + 3}" fill="none" stroke="${c.muted}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`);
    mark(mid, ly);
  } else if (o.diff === 'line') {
    // 두 출발 시각을 점선으로 잇고 그 위에 시차를 적는다
    s.push(`<path d="M${mid - inner + 6},${ya} H${mid - 7} M${mid + 7},${ya} H${mid + inner - 6}" stroke="${c.muted}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="${dots}"/>`);
    mark(mid, y0 - 14);
    startDot();
  } else if (o.diff === 'arc') {
    // 두 출발 시각 위로 점선 호를 걸치고 꼭대기에 시차를 적는다
    const ax = mid - inner - tW / 2, bx = mid + inner + tW / 2, ay = y0 - size * 0.95;
    s.push(`<path d="M${ax},${ay} Q${mid},${ay - 20} ${bx},${ay}" fill="none" stroke="${c.muted}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="${dots}"/>`);
    mark(mid, ay - 15);
    startDot();
  } else if (o.diff === 'head') {
    // 오른쪽 열 머리에 시차를 적는다
    mark(mid + inner + tW / 2, y0 - 18);
    startDot();
  } else startDot();
  // 줄은 출발지 시계의 정시에 맞춰 고르고, 두 열이 같은 줄에서 같은 순간을 보여 준다
  // 출발 순간부터 같은 간격으로 건너뛴다. 출발·도착과 10분 안쪽으로 붙는 것은 뺀다
  const instants = rowData(dep, arr, f.from.tz, every).ticks
    .filter(k => k.t - dep >= 600000 && arr - k.t >= 600000 && (every < 60 || Math.ceil((k.t - dep) / 3600000) % step === 0)).map(k => k.t);
  // 줄은 시간에 비례하지 않고, 첫 줄과 마지막 줄 사이에 같은 간격으로 놓는다
  const rowGap = (y1 - y0) / (instants.length + 1);
  if (o.progress == null) {
    s.push(`<path d="M${mid},${lineTop} V${ym - 16} M${mid},${ym + 16} V${yb}" stroke="${c.line}" stroke-width="1.5" stroke-linecap="round"/>`);
    s.push(`<path transform="translate(${mid},${ym}) rotate(90) scale(0.85)" fill="${c.text}" d="${PLANE}"/>`);
  } else {
    // 재생 중: 비행기가 지금 시각의 높이에 놓인다. 줄 간격이 시간에 비례하지 않으므로 줄 사이를 이어 붙여 계산한다
    const now = dep + o.progress * (arr - dep), stops = [dep, ...instants, arr];
    let n = stops.findIndex(t => t > now); if (n < 0) n = stops.length - 1; n = Math.max(1, n);
    const yp = ya + (n - 1 + (now - stops[n - 1]) / (stops[n] - stops[n - 1])) * rowGap;
    const seg = (a, b, color) => { if (b - a > 1) s.push(`<path d="M${mid},${a.toFixed(1)} V${b.toFixed(1)}" stroke="${color}" stroke-width="1.5" stroke-linecap="round"/>`); };
    seg(lineTop, yp - 14, c.text); seg(yp + 14, yb, c.line);
    s.push(`<path transform="translate(${mid},${yp.toFixed(1)}) rotate(90) scale(0.85)" fill="${c.text}" d="${PLANE}"/>`);
  }
  // 점은 항상 선 위에 그린다
  if (hasStart) s.push(`<circle cx="${mid}" cy="${ya}" r="2.5" fill="${c.text}"/>`);
  s.push(`<circle cx="${mid}" cy="${yb}" r="2.5" fill="${c.text}"/>`);
  [{ tz: f.from.tz, left: true }, { tz: f.to.tz, left: false }].forEach(col => {
    const rows = [dep, ...instants, arr].map((t, i) => ({ p: parts(t, col.tz), y: y0 + i * rowGap }));
    const rd = { start: rows[0].p, end: rows[rows.length - 1].p };
    // 탑승권에 찍히는 쪽(왼쪽 열은 위, 오른쪽 열은 아래)이 가장 진하다
    const fade = y => { const k = (y - y0) / (y1 - y0); return 1 - (1 - FAINT) * (col.left ? k : 1 - k); };
    // 날짜는 카드 바깥쪽 끝, 시각은 비행선 옆. 날짜는 맨 위와 맨 아래에만 쓴다
    // 숫자는 폭을 고정해 열을 맞춘다. 폭 계산도 0 기준으로 한다
    const wide = t => tw(t.replace(/\d/g, '0'), size);
    const timeW = wide('00:00'), dateW = Math.max(tw(dateLong(rd.start), o.dateSize), tw(dateLong(rd.end), o.dateSize));
    const gap = inner, tx = col.left ? mid - gap - timeW : mid + gap, dx = col.left ? L : R;
    // 탑승권에 찍히는 쪽 끝(왼쪽 위, 오른쪽 아래)만 조금 굵게 쓴다
    const weight = y => fade(y) > 0.99 ? 600 : 400;
    const put = (y, text) => s.push(T(col.left ? tx + timeW : tx, y.toFixed(1), text, { size, weight: weight(y), fill: c.text, opacity: fade(y), tnum: true, ...(col.left ? { anchor: 'end' } : {}) }));
    // 한글이 섞인 날짜는 숫자보다 위아래로 넓게 칠해진다. 칠해진 범위의 가운데가 시각과 같은 높이에 오도록 내린다
    const nudge = inkCenter(LANG === 'en' ? 'Dec 31' : '12월 31일', o.dateSize) - inkCenter('00:00', size);
    const date = (y, p) => s.push(T(dx, (y + nudge).toFixed(1), dateLong(p), { size: o.dateSize, weight: weight(y), fill: c.text, opacity: fade(y), ...(col.left ? {} : { anchor: 'end' }) }));
    // 옅은 쪽 날짜(왼쪽 열 아래, 오른쪽 열 위)는 같은 열의 진한 날짜와 다를 때만 쓴다
    const sameDay = dateLong(rd.start) === dateLong(rd.end) && rd.start.y === rd.end.y;
    put(y0, hm(rd.start)); if (col.left || !sameDay) date(y0, rd.start);
    put(y1, hm(rd.end)); if (!col.left || !sameDay) date(y1, rd.end);
    rows.slice(1, -1).forEach(r => put(r.y, hm(r.p)));
    // 날짜가 바뀌는 자리: 카드 바깥쪽으로 뻗는 점선. 00:00 줄이 있으면 그 줄에, 없으면 날짜가 달라지는 두 줄 사이에 긋는다
    rows.forEach((r, n) => {
      if (!n || r.p.d === rows[n - 1].p.d) return;
      const onRow = r.p.h === 0 && r.p.mi === 0, y = onRow ? r.y : (r.y + rows[n - 1].y) / 2;
      const stop = y === y1 && (!col.left || !sameDay) ? tw(dateLong(rd.end), o.dateSize) + 7 : 0;
      const a = col.left ? L + stop : tx + timeW + 7, b = col.left ? tx - 7 : R - stop;
      if (b - a < 6) return;
      s.push(`<path d="M${a.toFixed(1)},${(y - size * 0.36).toFixed(1)} H${b.toFixed(1)}" stroke="${c.text}" stroke-opacity="${fade(y).toFixed(2)}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="0.1 4.5"/>`);
    });
  });
}

/* 숫자만 쓰는 시차: +9, -14, -2:45 */
function diffShort(f, time) {
  const diff = Math.round((offset(time.dep, f.to.tz) - offset(time.dep, f.from.tz)) / 60000), abs = Math.abs(diff);
  return `${diff > 0 ? '+' : diff < 0 ? '\u2212' : '\u00b1'}${Math.floor(abs / 60)}:${pad(abs % 60)}`;
}

/* 시차: 도착지가 출발지보다 빠르면 +, 느리면 - */
function diffLabel(f, time) {
  const diff = Math.round((offset(time.dep, f.to.tz) - offset(time.dep, f.from.tz)) / 60000), abs = Math.abs(diff);
  return diff === 0 ? word('noDiff') : `${word('diff')} (${diff > 0 ? '+' : '\u2212'}${Math.floor(abs / 60)}${abs % 60 ? ':' + pad(abs % 60) : ''})`;
}

const AIRPORTS_EN = Object.fromEntries(`
ICN|Seoul Incheon;GMP|Seoul Gimpo;PUS|Busan Gimhae;CJU|Jeju;NRT|Tokyo Narita;HND|Tokyo Haneda;KIX|Osaka Kansai;FUK|Fukuoka
CTS|Sapporo New Chitose;OKA|Okinawa Naha;PEK|Beijing Capital;PVG|Shanghai Pudong;HKG|Hong Kong;TPE|Taipei Taoyuan
ULN|Ulaanbaatar;BKK|Bangkok Suvarnabhumi;SGN|Ho Chi Minh City;HAN|Hanoi Noi Bai;DAD|Da Nang;SIN|Singapore Changi
KUL|Kuala Lumpur;MNL|Manila;CEB|Cebu;DPS|Bali Ngurah Rai;CGK|Jakarta;DEL|Delhi;BOM|Mumbai;KTM|Kathmandu;DXB|Dubai;DOH|Doha
IST|Istanbul;LHR|London Heathrow;CDG|Paris Charles de Gaulle;FRA|Frankfurt;MUC|Munich;AMS|Amsterdam Schiphol
FCO|Rome Fiumicino;MXP|Milan Malpensa;BCN|Barcelona;MAD|Madrid;ZRH|Zurich;VIE|Vienna;PRG|Prague;HEL|Helsinki
JFK|New York JFK;EWR|New York Newark;BOS|Boston;IAD|Washington Dulles;ATL|Atlanta;YYZ|Toronto;ORD|Chicago O'Hare
DFW|Dallas;MEX|Mexico City;LAX|Los Angeles;SFO|San Francisco;SEA|Seattle;LAS|Las Vegas;YVR|Vancouver;HNL|Honolulu
GRU|Sao Paulo;SYD|Sydney;MEL|Melbourne;AKL|Auckland;GUM|Guam;SPN|Saipan
`.trim().split(/[\n;]/).map(x => x.split('|')));
const AIRLINES_EN = {
  '대한항공': 'Korean Air', '아시아나항공': 'Asiana Airlines', '제주항공': 'Jeju Air', '진에어': 'Jin Air', '티웨이항공': "T'way Air", '에어부산': 'Air Busan',
  '에어인디아': 'Air India', '카타르항공': 'Qatar Airways', '유나이티드항공': 'United Airlines', '콴타스': 'Qantas', '싱가포르항공': 'Singapore Airlines',
  '델타항공': 'Delta Air Lines', '아메리칸항공': 'American Airlines', '일본항공': 'Japan Airlines', '전일본공수': 'ANA', '에미레이트항공': 'Emirates',
};
/* 영어일 때는 목록에 있는 공항·항공사만 영어 이름으로 바꾼다. 직접 입력한 이름은 그대로 쓴다 */
const place = a => (LANG === 'en' && AIRPORTS_EN[(a.code || '').toUpperCase()]) || [a.city, a.name].filter(Boolean).join(' ');
const airlineName = n => (LANG === 'en' && AIRLINES_EN[n]) || n;

/* 월렛 패스 비율 */
function passCard(f, c, time, variant, progress) {
  const { W, H } = PASS, P = 20, L = P, R = W - P, cx = W / 2, s = [];
  passShell(s, c, f);

  const no = (f.no || '').trim().toUpperCase(), airline = (f.airline || '').trim();
  // 항공사 · 편명. 비어 있으면 자리를 지키도록 '없음'을 적는다
  s.push(`<text x="${cx}" y="32" font-size="13" text-anchor="middle">` +
    `<tspan fill="${c.muted}">${esc(fit(airlineName(airline) || word('noAirline'), 13, 190))} · </tspan>` +
    (no ? `<tspan font-weight="600" fill="${c.text}">${esc(fit(no, 13, 80, 600))}</tspan>` : `<tspan fill="${c.muted}">${word('noFlight')}</tspan>`) + `</text>`);

  const fc = (f.from.code || '').toUpperCase(), tc = (f.to.code || '').toUpperCase();
  // 도시, 공항 코드 순
  s.push(T(L, 62, fit(place(f.from), 13, 146), { size: 13, fill: c.muted }));
  s.push(T(R, 62, fit(place(f.to), 13, 146), { size: 13, fill: c.muted, anchor: 'end' }));
  s.push(T(L, 102, fc, { size: 40, weight: 700, fill: c.text, family: TITLE_FAMILY }));
  s.push(T(R, 102, tc, { size: 40, weight: 700, fill: c.text, anchor: 'end', family: TITLE_FAMILY }));
  s.push(`<path transform="translate(${cx},91) scale(1.3)" fill="${c.text}" d="${PLANE}"/>`);
  s.push(T(cx, 128, spanText(time.min), { size: 13, weight: 600, fill: c.text, anchor: 'middle' }));

  // 탑승권 시각: 출발지 기준 출발, 도착지 기준 도착
  const d1 = parts(time.dep, f.from.tz), a2 = parts(time.arr, f.to.tz);
  const ap = p => `${p.h % 12 || 12}:${pad(p.mi)} ${p.h < 12 ? 'AM' : 'PM'}`, info = { size: 13, weight: 600, fill: c.text }, sub = { size: 13, fill: c.muted };
  s.push(T(L, 128, dateLong(d1), info), T(L, 146, ap(d1), sub));
  s.push(T(R, 128, dateLong(a2), { ...info, anchor: 'end' }), T(R, 146, ap(a2), { ...sub, anchor: 'end' }));

  // 세로 시계: 왼쪽 열은 출발지, 오른쪽 열은 도착지. 시간은 위에서 아래로 흐른다
  const [spot, fmt] = (variant || 'zones:num').split(':');
  if (spot === 'top') s.push(T(cx, 146, diffLabel(f, time), { size: 13, fill: c.muted, anchor: 'middle' }));
  drawColumns(s, c, f, time, { L, R, y0: 216, y1: 410, size: 13, dateSize: 13, minGap: 22, diff: spot, fmt: fmt || 'num', progress });
  return { W, H, s };
}

/* 티켓 외형: 모서리, 양옆 절취 홈, 홈 사이의 절취선 */
const PASS = { W: 343, H: 430, r: 10, n: 6, ny: 168 };
// 티켓 모서리의 둥글기
const TICKET_CORNERS = { sharp: { name: '각지게', r: 2 }, soft: { name: '기본', r: 10 }, round: { name: '둥글게', r: 20 }, pill: { name: '아주 둥글게', r: 30 } };
const cornerOf = f => (TICKET_CORNERS[f && f.corner] || TICKET_CORNERS.soft).r;
/* 무늬와 광택. 같은 모양(d) 위에 겹쳐 칠한다 */
// 무늬와 광택의 id는 그릴 때마다 새로 붙인다. 같은 id가 화면에 여럿 있으면 가려진 화면의 것을 가리켜 무늬가 그려지지 않는다
let SURFACE_ID = 0;
function surface(s, c, f, d) {
  const ink = c.text, k = f && f.pattern;
  if (k && k !== 'none' && TICKET_PATTERNS[k]) {
    const id = `pt-${++SURFACE_ID}`;
    const tile = { dots: '<circle cx="6" cy="6" r="1.3" fill="INK"/>', lines: '<path d="M-3,3 L3,-3 M0,12 L12,0 M9,15 L15,9" stroke="INK" stroke-width="1.2"/>',
      grid: '<path d="M12,0 H0 V12" fill="none" stroke="INK" stroke-width="0.9"/>', waves: '<path d="M0,6 q3,-4 6,0 t6,0" fill="none" stroke="INK" stroke-width="1.1"/>' }[k].replace(/INK/g, ink);
    s.push(`<defs><pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse">${tile}</pattern></defs><path d="${d}" fill="url(#${id})" fill-opacity="0.07"/>`);
  }
  if (f && f.gloss) {
    const gid = `gl-${++SURFACE_ID}`;
    s.push(`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.42"/><stop offset="0.3" stop-color="#FFFFFF" stop-opacity="0.1"/>` +
      `<stop offset="0.46" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="0.62" stop-color="#FFFFFF" stop-opacity="0.16"/><stop offset="0.74" stop-color="#FFFFFF" stop-opacity="0"/>` +
      `<stop offset="1" stop-color="#000000" stop-opacity="0.12"/></linearGradient></defs><path d="${d}" fill="url(#${gid})"/>`);
  }
}
function passShell(s, c, f) {
  const { W, H, n, ny } = PASS, r = cornerOf(f);
  const d = `M${r},0 H${W - r} A${r},${r} 0 0 1 ${W},${r} V${ny - n} A${n},${n} 0 0 0 ${W},${ny + n} V${H - r} A${r},${r} 0 0 1 ${W - r},${H} H${r} A${r},${r} 0 0 1 0,${H - r} V${ny + n} A${n},${n} 0 0 0 0,${ny - n} V${r} A${r},${r} 0 0 1 ${r},0 Z`;
  if (c.outline) s.push(`<path d="${d}" fill="none" stroke="${c.line}" stroke-width="1.5" stroke-dasharray="3 5" stroke-linecap="round"/>`);
  else { s.push(`<path class="shell" d="${d}" fill="${c.card}"/>`); surface(s, c, f, d); }
  s.push(`<path d="M${n + 8},${ny} H${W - n - 8}" stroke="${c.line}" stroke-width="1.5" stroke-dasharray="1 6" stroke-linecap="round"/>`);
}

/* 꾸미기에서 보여 주는 그림: 최종 티켓 대신, 고른 색·무늬·광택·서체만 담은 조각 */
function lookSvg(f) {
  const c = THEMES[f.color] || THEMES.light, W = 220, H = 140, k = Math.round(cornerOf(f) * 1.4), d = `M${k},0 H${W - k} A${k},${k} 0 0 1 ${W},${k} V${H - k} A${k},${k} 0 0 1 ${W - k},${H} H${k} A${k},${k} 0 0 1 0,${H - k} V${k} A${k},${k} 0 0 1 ${k},0 Z`;
  const own = TICKET_FONTS[f.font] && TICKET_FONTS[f.font].family, fam = own ? `${own}, ${BASE_FONT}` : BASE_FONT, body = f.fontScope === 'all' ? fam : BASE_FONT, s = [];
  s.push(`<path d="${d}" fill="${c.card}"/>`); surface(s, c, f, d);
  // 큰 글자는 공항 코드, 작은 글자는 본문을 대신한다
  s.push(`<text x="20" y="92" font-size="52" font-weight="700" fill="${c.text}" font-family='${fam}'>ICN</text><text x="${W - 20}" y="92" font-size="20" font-weight="600" fill="${c.muted}" text-anchor="end" font-family='${body}'>12:30</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s.join('')}</svg>`;
}

/* 아직 다 채우지 않은 티켓: 들어온 값만 보여 주고 나머지는 옅은 막대로 자리를 잡아 둔다 */
function passDraft(f, c) {
  const { W, H } = PASS, P = 20, L = P, R = W - P, cx = W / 2, s = [];
  passShell(s, c, f);
  const bar = (x, y, w, h, right) => s.push(`<rect x="${right ? x - w : x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(4, h / 2)}" fill="${c.line}" fill-opacity="0.45"/>`);
  const no = (f.no || '').trim().toUpperCase(), airline = (f.airline || '').trim();
  if (no || airline) {
    s.push(`<text x="${cx}" y="32" font-size="13" text-anchor="middle">` +
      `<tspan fill="${c.muted}">${esc(fit(airlineName(airline) || word('noAirline'), 13, 190))} · </tspan>` +
      (no ? `<tspan font-weight="600" fill="${c.text}">${esc(fit(no, 13, 80, 600))}</tspan>` : `<tspan fill="${c.muted}">${word('noFlight')}</tspan>`) + `</text>`);
  } else bar(cx - 50, 22, 100, 12);
  [[f.from, L, false], [f.to, R, true]].forEach(([a, x, right]) => {
    const code = (a.code || '').toUpperCase(), anchor = right ? { anchor: 'end' } : {};
    if (place(a)) s.push(T(x, 62, fit(place(a), 13, 146), { size: 13, fill: c.muted, ...anchor })); else bar(x, 52, 56, 12, right);
    if (code) s.push(T(x, 102, code, { size: 40, weight: 700, fill: c.text, family: TITLE_FAMILY, ...anchor })); else bar(x, 73, 84, 30, right);
    bar(x, 118, 62, 12, right); bar(x, 136, 54, 12, right);
  });
  s.push(`<path transform="translate(${cx},91) scale(1.3)" fill="${c.line}" d="${PLANE}"/>`);
  bar(cx - 22, 118, 44, 12);
  // 세로 시계 자리
  const y0 = 216, y1 = 410, ya = y0 - 4.7, yb = y1 - 4.7, ym = (ya + yb) / 2, rows = 6;
  s.push(`<path d="M${cx},${ya} V${ym - 16} M${cx},${ym + 16} V${yb}" stroke="${c.line}" stroke-width="1.5" stroke-linecap="round"/>`);
  s.push(`<path transform="translate(${cx},${ym}) rotate(90) scale(0.85)" fill="${c.line}" d="${PLANE}"/>`);
  s.push(`<circle cx="${cx}" cy="${ya}" r="2.5" fill="${c.line}"/><circle cx="${cx}" cy="${yb}" r="2.5" fill="${c.line}"/>`);
  for (let i = 0; i <= rows; i++) {
    const y = y0 + (y1 - y0) * i / rows - 10;
    bar(cx - 28, y, 34, 11, true); bar(cx + 28, y, 34, 11, false);
  }
  bar(L, y0 - 10, 52, 11, false); bar(R, y1 - 10, 52, 11, true);
  return { W, H, s };
}

/* 라이브 액티비티(잠금 화면) 비율 */
function liveCard(f, c, time, variant, progress) {
  const W = 371, H = 160, P = 16, L = P, R = W - P, cx = W / 2, s = [];
  s.push(`<rect width="${W}" height="${H}" rx="24" fill="${c.card}"/>`);
  const fc = (f.from.code || '').toUpperCase(), tc = (f.to.code || '').toUpperCase();
  s.push(T(L, 46, fc, { size: 24, weight: 700, fill: c.text }));
  s.push(T(R, 46, tc, { size: 24, weight: 700, fill: c.text, anchor: 'end' }));
  drawArc(s, c, { ax: L + tw(fc, 24, 700) + 10, bx: R - tw(tc, 24, 700) - 10, ay: 38, top: 10, cx, scale: 0.75, progress });
  s.push(T(cx, 47, spanText(time.min), { size: 12, weight: 600, fill: c.text, anchor: 'middle' }));
  const d1 = parts(time.dep, f.from.tz), no = (f.no || '').trim().toUpperCase();
  const diffText = diffLabel(f, time);
  s.push(T(cx, 63, [fit(no, 12, 70) || word('noFlight'), diffText].join(' · '), { size: 12, fill: c.muted, anchor: 'middle' }));
  const a2 = parts(time.arr, f.to.tz), day = { size: 12, fill: c.text };
  s.push(T(L, 98, dateLong(d1), day), T(R, 98, dateLong(a2), { ...day, anchor: 'end' }));

  const ys = [117, 134];
  // 재생 중: 두 줄 시계 위에 지금 시각의 위치를 점으로 찍는다
  if (progress != null) s.push(`<circle cx="${(L + 60 + progress * (R - L - 120)).toFixed(1)}" cy="${ys[0] - 13}" r="2" fill="${c.text}"/>`);
  const [top, bottom] = drawTicks(s, c, f, time, { x0: L + 60, x1: R - 60, ys, tickSize: 12, minGap: 24, edge: 6, lb: L + 36, rb: R - 36 });
  drawEnds(s, c, { L, R, ys, size: 12 }, top, bottom);
  return { W, H, s };
}

const KINDS = { pass: '월렛 패스', live: '라이브 액티비티' };

/* 보관한 티켓에 붙인 사진. 그림 데이터는 앱이 IndexedDB에서 읽어 PHOTO_SRC[사진 id]에 넣어 둔다.
   f.photo = { id, iw, ih(원본 비율), cx, cy(놓인 자리의 가운데), w, h(테두리 포함 크기), b(테두리 두께), rot(기울기, 도) } */
const PHOTO_SRC = {};
// 사진은 늘 조각과 겹치되, 흰 테두리만 살짝 들어가고 사진 그림은 가리지 않는다.
// 사진은 보관한 조각의 뒷면에 클립으로 끼워 둔다. 앞면은 조각만 보이고, 뒤집으면 사진이 보인다.
// 사진 윗변은 조각 윗변보다 PHOTO_DROP만큼 아래에서 시작하고, 클립이 조각 윗변과 사진 윗변을 함께 물고 있다. 좌우는 늘 가운데다.
// PHOTO_V가 바뀌면 예전 규칙으로 놓인 사진을 다시 놓는다
const KEPT_TOP = Math.round((PASS.H - PASS.ny) / 2), PHOTO_DROP = 16, PHOTO_V = 6;
function placePhoto(iw, ih) {
  const { W, H } = PASS, A = W - 14, top = KEPT_TOP + PHOTO_DROP, bottom = H - 8;
  const b = 12; // 흰 테두리 두께
  const rot = (1 + Math.random() * 1.6) * (Math.random() < 0.5 ? -1 : 1), t = Math.abs(rot) * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t);
  const fit = (w, h) => w * c + h * sn <= A && top + w * sn + h * c <= bottom;
  // 테두리 포함 크기는 (k·iw + 2b) × (k·ih + 2b). 들어가는 가장 큰 k를 이분법으로 찾는다
  let lo = 0, hi = Math.max(A, H) / Math.min(iw, ih);
  for (let n = 0; n < 40; n++) { const k = (lo + hi) / 2; if (fit(k * iw + 2 * b, k * ih + 2 * b)) lo = k; else hi = k; }
  const w = lo * iw + 2 * b, h = lo * ih + 2 * b, bh = w * sn + h * c;
  // 클립은 사진 윗변의 왼쪽이나 오른쪽 1/4 즈음에 꽂힌다
  const clip = +((Math.random() < 0.5 ? -1 : 1) * w * (0.18 + Math.random() * 0.14)).toFixed(1), tint = Math.floor(Math.random() * CLIP_TINTS.length);
  return { iw, ih, cx: W / 2, cy: +(top + bh / 2).toFixed(1), w: +w.toFixed(1), h: +h.toFixed(1), b, rot: +rot.toFixed(2), clip, tint, v: PHOTO_V };
}
// 종이 클립: 철사 한 가닥이 세 번 감긴 모양. 위 끝(y=0)이 종이 윗변보다 CLIP_EDGE만큼 위로 나온다.
// 실제로 끼운 것처럼, 보는 쪽 반대편에 있는 갈래는 종이 윗변에서 정확히 잘려 종이 뒤로 들어간다.
// 철사는 끊지 않고 한 줄로 그린 뒤 가릴 부분만 가려서, 갈래가 만나는 자리에 이음매가 생기지 않는다
const CLIP_PATH = 'M2.6 17V49a3.6 3.6 0 0 1-7.2 0V6.2a6.1 6.1 0 0 1 12.2 0V54.4a7.6 7.6 0 0 1-15.2 0V21', CLIP_EDGE = 12;
// 클립 색: 은색, 금색, 그리고 비닐을 입힌 여러 색. [철사 색, 반짝이는 결 색]
const CLIP_TINTS = [['#8E949C', '#E4E7EB'], ['#B0843A', '#F3D9A0'], ['#D2463C', '#F7A69C'], ['#2F6FD6', '#A8CBFF'], ['#2E9E6A', '#A3E6C4'], ['#E06AA0', '#FFC8E0'], ['#2A2D33', '#7E848E'], ['#E39A2A', '#FFE0A6'], ['#7A5BD6', '#CDBDFF']];
const clipTint = p => CLIP_TINTS[(p.tint ?? [...String(p.id)].reduce((a, c) => a + c.charCodeAt(0), 0)) % CLIP_TINTS.length];
// 사진과 클립은 한 장의 종이에 실제로 끼워 둔 것처럼 그린다. 카드는 늘 좌우로 뒤집히므로, 뒷면에서 (cx, rot)에 보이는 것은
// 앞면에서는 좌우가 바뀐 자리에 있다. 그래서 모든 층을 좌우 거울(가운데 세로선 기준)에 넣어 그린다.
// 앞에서 볼 때 겹치는 차례(뒤→앞): 사진 뒷면 · 조각 · 클립(안쪽 고리). 뒤에서 볼 때: 조각 뒷면 · 사진 · 클립(바깥 고리)
// 앞면 층(.front)은 카드가 뒤집혀 뒷면이 보이면(.blank) 숨고, 뒷면 층(.backside)은 그때만 보인다
function photoLayers(f) {
  const p = f.photo, src = p && PHOTO_SRC[p.id]; if (!src) return null;
  const sid = `tt-${++SURFACE_ID}`, cid = `tt-${++SURFACE_ID}`, cx = p.clip ?? p.w * 0.25, M = `matrix(-1,0,0,1,${PASS.W},0)`, [wc, hc] = clipTint(p);
  const at = `translate(${p.cx},${p.cy}) rotate(${p.rot})`, rect = `x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="${p.h}" rx="2"`;
  // 클립 자리(클립 좌표). 종이 윗변(조각의 윗변, 카드 좌표 KEPT_TOP)은 사진처럼 기울지 않으므로 가림은 카드 좌표에서 자른다.
  // 앞에서는 바깥 고리(양옆 바깥 다리와 아래 굽이)가, 뒤에서는 안쪽 고리가 종이 윗변 아래에서 가려진다.
  // 바깥 굽이를 가리는 칸은 가운데를 조금 낮춰, 안쪽 고리 밑의 그림자까지 잘라 먹지 않게 한다
  const tf = `${at} translate(${cx},${-p.h / 2 - PHOTO_DROP - CLIP_EDGE})`, kid = `tt-${++SURFACE_ID}`, mf = `tt-${++SURFACE_ID}`, mb = `tt-${++SURFACE_ID}`;
  const box = `x="-60" y="-60" width="${PASS.W + 120}" height="${PASS.H + 120}"`;
  const hide = (id, rects) => `<mask id="${id}" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#FFF"/><g clip-path="url(#${kid})"><g transform="${tf}" fill="#000">${rects}</g></g></mask>`;
  const masks = `<clipPath id="${kid}"><rect x="-60" y="${KEPT_TOP}" width="${PASS.W + 120}" height="${PASS.H}"/></clipPath>` +
    hide(mf, '<rect x="5.1" y="-5" width="12" height="80"/><rect x="-17" y="-5" width="10.9" height="80"/><rect x="-17" y="53.4" width="11.5" height="20"/><rect x="5.5" y="53.4" width="11.5" height="20"/><rect x="-5.5" y="57.8" width="11" height="16"/>') +
    hide(mb, '<rect x="-6.1" y="-5" width="11.2" height="60.6"/>');
  // 그림자는 가린 뒤에 드리운다. 먼저 드리우고 가리면 가림 칸의 네모난 경계가 그림자에 그대로 찍혀 보인다
  const wire = m => `<g filter="url(#${cid})"><g mask="url(#${m})"><g transform="${tf}"><path d="${CLIP_PATH}" fill="none" stroke="${wc}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${CLIP_PATH}" fill="none" stroke="${hc}" stroke-width="1" stroke-opacity=".55" stroke-linecap="round" stroke-linejoin="round"/></g></g></g>`;
  const front = x => `<g class="front" transform="${M}">${x}</g>`, back = x => `<g class="backside" visibility="hidden" transform="${M}">${x}</g>`;
  return {
    defs: `<defs><filter id="${sid}" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="2" stdDeviation="2.4" flood-color="#0F1115" flood-opacity=".2"/></filter>` +
      `<filter id="${cid}" x="-60%" y="-30%" width="220%" height="170%"><feDropShadow dx="0.5" dy="1.2" stdDeviation=".9" flood-color="#0F1115" flood-opacity=".35"/></filter>${masks}</defs>`,
    // 조각 아래에 깔리는 것들
    under: front(`<g class="photo"><rect transform="${at}" ${rect} fill="#F6F5F2" filter="url(#${sid})"/></g>`),
    // 조각 위에 얹히는 것들
    over: front(`<g class="clip">${wire(mf)}</g>`) +
      back(`<g class="photo"><g transform="${at}"><rect ${rect} fill="#FFFFFF" filter="url(#${sid})"/>` +
        `<image href="${src}" x="${-p.w / 2 + p.b}" y="${-p.h / 2 + p.b}" width="${p.w - p.b * 2}" height="${p.h - p.b * 2}" preserveAspectRatio="xMidYMid slice"/></g></g><g class="clip">${wire(mb)}</g>`),
    shadow: sid,
  };
}
const hasPhoto = f => !!(f.photo && PHOTO_SRC[f.photo.id]);
// 보관한 조각은 늘 온전한 티켓 자리의 가운데에 놓인다(사진은 뒷면에 있다)
const keptTop = () => KEPT_TOP;
const keptHeight = () => PASS.ny;

function buildSvg(f, kind, themeName, forExport, variant, progress, draft) {
  // 테두리 미리보기는 지정한 대로, 그 밖에는 티켓에 정해 둔 색을 쓴다
  const c = kind === 'live' ? THEMES.live : themeName === 'outline' ? THEMES.outline : THEMES[f.color] || THEMES[themeName] || THEMES.light;
  // 티켓에 서체가 정해져 있으면 그 서체로 재고 그린다
  const keep = FONT, own = TICKET_FONTS[f.font] && TICKET_FONTS[f.font].family;
  // 범위가 '공항 코드만'이면 코드에만 그 서체를 쓰고, 본문은 읽기 쉬운 기본 서체로 둔다
  const wide = f.fontScope === 'all';
  if (own && wide) FONT = `${own}, ${BASE_FONT}`;
  TITLE_FAMILY = own && !wide ? `${own}, ${BASE_FONT}` : null;
  try {
  let body;
  try { body = (kind === 'live' ? liveCard : passCard)(f, c, compute(f), variant, progress); }
  catch (e) { if (!draft || kind !== 'pass') throw e; body = passDraft(f, c); }
  const { W, H, s } = body;
  // 저장용 이미지도 카드 바깥은 투명하게 둔다
  const M = 0, vw = W, vh = H;
  // 보관한 티켓: 다녀온 뒤 남은 위 조각만 보관한다. 화면에서는 자리를 온전한 티켓과 같은 크기로 잡고 조각을 그 가운데에 놓는다.
  // 사진을 붙여 두었으면 조각은 온전한 티켓과 윗선을 맞춰 맨 위로 가고, 그 아래에 흰 테두리를 두른 사진이 비스듬히 깔린다(사진 윗변은 조각 밑으로 살짝 들어간다).
  // 저장용 이미지는 조각(과 사진)을 딱 감싼다. 바깥 g.stub은 비워 두어 앱이 CSS로 조각을 움직일 수 있게 한다
  if (f.kept && kind === 'pass') {
    const id = ++SURFACE_ID, ny = PASS.ny, fh = forExport ? ny : vh, L = forExport ? null : photoLayers(f), art = L || { defs: '', under: '', over: '' };
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${vw}" height="${fh}" viewBox="0 0 ${vw} ${fh}" font-family='${FONT}' style="overflow:visible">` +
      `<defs><clipPath id="tt-${id}"><rect x="-2" y="-2" width="${W + 4}" height="${ny + 2}"/></clipPath></defs>${art.defs}${art.under}` +
      `<g class="stub"${L ? ` filter="url(#${L.shadow})"` : ''}><g transform="translate(0,${forExport ? 0 : KEPT_TOP})"><g clip-path="url(#tt-${id})">${s.join('')}</g></g></g>${art.over}</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${vw}" height="${vh}" viewBox="0 0 ${vw} ${vh}" ` +
    `font-family='${FONT}'>` +
    `<g transform="translate(${M},${M})">${s.join('')}</g></svg>`;
  } finally { FONT = keep; TITLE_FAMILY = null; }
}

