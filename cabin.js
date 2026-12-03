/* 기내에서 본 창밖 풍경. 화면 전체를 기내 벽으로 삼고, 앉은 자리에 따라 창을 낸다.
   하늘은 실제 비행을 따른다: 대권 항로 위의 위치와 그 시각의 해 높이·방향으로 낮, 노을, 밤과 해가 보이는 쪽을 정한다. */
const Cabin = (() => {
  const rad = Math.PI / 180, deg = 180 / Math.PI;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  // 대권 항로 위의 점
  function along(a, b, f) {
    const p1 = a.lat * rad, l1 = a.lon * rad, p2 = b.lat * rad, l2 = b.lon * rad;
    const d = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
    if (d < 1e-6) return { lat: a.lat, lon: a.lon };
    const x = Math.sin((1 - f) * d) / Math.sin(d), y = Math.sin(f * d) / Math.sin(d);
    const X = x * Math.cos(p1) * Math.cos(l1) + y * Math.cos(p2) * Math.cos(l2), Y = x * Math.cos(p1) * Math.sin(l1) + y * Math.cos(p2) * Math.sin(l2), Z = x * Math.sin(p1) + y * Math.sin(p2);
    return { lat: Math.atan2(Z, Math.hypot(X, Y)) * deg, lon: Math.atan2(Y, X) * deg };
  }
  // 해의 높이와 방위 (NOAA 간이식)
  function sun(t, lat, lon) {
    const n = t / 86400000 + 2440587.5 - 2451545.0;
    const L = (280.460 + 0.9856474 * n) % 360, g = ((357.528 + 0.9856003 * n) % 360) * rad;
    const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad, eps = (23.439 - 0.0000004 * n) * rad;
    const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    const gmst = (18.697374558 + 24.06570982441908 * n) % 24, ha = (gmst * 15 + lon) * rad - ra, p = lat * rad;
    const alt = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(ha));
    const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(p) - Math.sin(p) * Math.cos(ha));
    return { alt: alt * deg, az: (az * deg + 360) % 360 };
  }
  function bearing(a, b) {
    const y = Math.sin((b.lon - a.lon) * rad) * Math.cos(b.lat * rad), x = Math.cos(a.lat * rad) * Math.sin(b.lat * rad) - Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((b.lon - a.lon) * rad);
    return (Math.atan2(y, x) * deg + 360) % 360;
  }
  // 좌표를 모르는 공항은 시간대의 경도로 어림한다
  function tzLon(t, tz) {
    try {
      const q = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(t)).map(x => [x.type, Number(x.value)]));
      return (Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute) - t) / 3600000 * 15;
    } catch { return 0; }
  }
  const spot = (a, t) => (typeof COORDS !== 'undefined' && COORDS[(a.code || '').toUpperCase()]) || { lat: 35, lon: tzLon(t, a.tz) };

  /* 비행 상태: p(0~1)에서의 고도(0 지상 ~ 1 순항), 눈에 보이는 지평선 위로 해가 얼마나 떠 있는지(e, 도), 해가 기수에서 어느 쪽인지(rel, 오른쪽이 +) */
  function state(f, t, p) {
    const time = t.dep + (t.arr - t.dep) * p, A = spot(f.from, t.dep), B = spot(f.to, t.arr);
    const pos = along(A, B, p), next = along(A, B, Math.min(1, p + 0.002)), prev = along(A, B, Math.max(0, p - 0.002));
    const head = bearing(p < 0.998 ? pos : prev, p < 0.998 ? next : pos) || 90, s = sun(time, pos.lat, pos.lon);
    const min = (t.arr - t.dep) / 60000, up = smooth(p * min / 16), down = smooth((1 - p) * min / 22), high = Math.min(up, down);
    return { high, climb: p > 0 && up < 1 ? Math.sin(up * Math.PI) : 0, sink: p < 1 && down < 1 && up >= 1 ? Math.sin(down * Math.PI) : 0,
      e: s.alt + 0.8 + 3.4 * high, rel: ((s.az - head + 540) % 360) - 180, moving: p > 0 && p < 1 };
  }

  // 해 높이에 따른 하늘색: 위, 가운데, 지평선
  const SKY = [
    [-16, [5, 7, 15], [9, 14, 34], [20, 28, 58]],
    [-7, [14, 22, 54], [52, 50, 100], [150, 84, 108]],
    [-1.5, [38, 58, 118], [214, 122, 100], [255, 174, 96]],
    [3, [52, 100, 180], [236, 186, 150], [255, 220, 168]],
    [14, [44, 108, 208], [122, 178, 238], [218, 234, 250]],
  ];
  function skyAt(e) {
    if (e <= SKY[0][0]) return SKY[0].slice(1);
    for (let i = 1; i < SKY.length; i++) if (e <= SKY[i][0]) { const a = SKY[i - 1], b = SKY[i], k = (e - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)]; }
    return SKY[SKY.length - 1].slice(1);
  }
  const lum = c => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

  // 꼭짓점을 둥글린 다각형
  function poly(g, pts, r) {
    const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    g.beginPath(); g.moveTo(...mid(pts[n - 1], pts[0]));
    for (let i = 0; i < n; i++) g.arcTo(...pts[i], ...mid(pts[i], pts[(i + 1) % n]), r);
    g.closePath();
  }
  const grow = (pts, d) => { const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length, cy = pts.reduce((s, q) => s + q[1], 0) / pts.length; return pts.map(([x, y]) => [x + Math.sign(x - cx) * d, y + Math.sign(y - cy) * d]); };
  // 고정된 난수: 별과 구름의 자리가 그릴 때마다 같다
  const rnd = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /* 창 하나의 풍경. side: 왼쪽 창 -1, 오른쪽 창 +1 */
  function sceneSoft(g, box, st, side, drift) {
    const { x, y, w, h } = box, e = st.e;
    // 해를 마주 본 창은 노을이 짙고, 등진 창은 차분하다
    const d = ((st.rel - side * 90 + 540) % 360) - 180, facing = Math.cos(d * rad), warm = 0.5 + 0.5 * clamp(facing, -0.4, 1);
    let [top, midc, hor] = skyAt(e);
    const cool = mix(top, hor, 0.45); midc = mix(cool, midc, warm); hor = mix(mix(cool, hor, 0.5), hor, warm);
    const hy = y + h * (0.56 + 0.07 * st.high);
    g.save();
    // 뜨고 내릴 때는 기수가 들리고 숙여져 지평선이 기운다
    g.translate(x + w / 2, hy); g.rotate(-side * (st.climb * 7 - st.sink * 3) * rad); g.translate(-(x + w / 2), -hy);
    const R = Math.hypot(w, h);
    const sky = g.createLinearGradient(0, y - h * 0.1, 0, hy);
    sky.addColorStop(0, rgb(top)); sky.addColorStop(0.62, rgb(mix(top, midc, 0.75))); sky.addColorStop(1, rgb(hor));
    g.fillStyle = sky; g.fillRect(x - R, hy - R, w + R * 2, R);
    // 별
    const night = clamp((-e - 5) / 8);
    if (night > 0) for (let k = 0; k < 70; k++) {
      const sx = x + ((rnd(k) * (w + 200) + drift * 2 * -side) % (w + 200) + w + 200) % (w + 200) - 100, sy = y + rnd(k + 99) * (hy - y) * 0.95;
      g.fillStyle = rgb([255, 255, 255], night * (0.35 + 0.65 * rnd(k + 7))); g.beginPath(); g.arc(sx, sy, 0.6 + rnd(k + 3) * 0.9, 0, 7); g.fill();
    }
    // 해: 창이 향한 쪽에 있을 때만 보인다. 기수 쪽이 왼쪽 창에서는 오른편, 오른쪽 창에서는 왼편이다
    if (Math.abs(d) < 62 && e > -4 && e < 46) {
      const sx = x + w / 2 + (d / 55) * (w / 2), sy = hy - e * (h / 70), r = Math.max(9, h * 0.028);
      const glow = g.createRadialGradient(sx, sy, 0, sx, sy, r * 9), tint = e < 6 ? [255, 190, 110] : [255, 248, 225];
      glow.addColorStop(0, rgb(tint, 0.85)); glow.addColorStop(0.18, rgb(tint, 0.35)); glow.addColorStop(1, rgb(tint, 0));
      g.fillStyle = glow; g.fillRect(sx - r * 9, sy - r * 9, r * 18, r * 18);
      g.fillStyle = rgb(e < 6 ? [255, 226, 170] : [255, 255, 245]); g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
    }
    // 지평선 아래: 지상에서는 땅, 올라가면 구름 바다
    const day = clamp((e + 6) / 12), ground = mix([12, 15, 26], mix([96, 118, 112], hor, 0.25), day), deck = mix([22, 28, 52], mix(hor, [255, 255, 255], 0.35), 0.25 + 0.75 * day);
    const under = mix(ground, deck, smooth(st.high * 1.4)), low = g.createLinearGradient(0, hy, 0, y + h * 1.1);
    low.addColorStop(0, rgb(mix(under, hor, 0.55))); low.addColorStop(0.35, rgb(under)); low.addColorStop(1, rgb(mix(under, [10, 14, 30], 0.35)));
    g.fillStyle = low; g.fillRect(x - R, hy, w + R * 2, R);
    // 밤의 지상 불빛
    const lights = (1 - day) * (1 - smooth(st.high * 1.2));
    if (lights > 0.02) for (let k = 0; k < 60; k++) {
      const depth = rnd(k + 40), span = w + 260, lx = x - 130 + ((rnd(k + 20) * span + drift * (20 + depth * 90) * -side) % span + span) % span, ly = hy + 6 + depth * depth * (y + h - hy);
      g.fillStyle = rgb(rnd(k) > 0.3 ? [255, 206, 130] : [210, 230, 255], lights * (0.4 + 0.6 * rnd(k + 5))); g.beginPath(); g.arc(lx, ly, 0.7 + depth * 1.6, 0, 7); g.fill();
    }
    // 구름: 순항 중에는 발아래로 겹겹이 흘러간다. 풍경은 기수 반대쪽으로 지나간다
    const cloud = smooth((st.high - 0.35) * 2.2), light = mix([40, 48, 82], [255, 255, 255], 0.2 + 0.8 * day), tintc = mix(light, hor, 0.3 * (1 - clamp(e / 14)));
    if (cloud > 0.02) for (let layer = 0; layer < 4; layer++) {
      const ly = hy + (y + h - hy) * (0.06 + layer * 0.24), size = 46 + layer * 34, span = w + size * 6;
      for (let k = 0; k < 7; k++) {
        const cx = x - size * 3 + ((rnd(layer * 31 + k) * span + drift * (8 + layer * 14) * -side) % span + span) % span;
        g.fillStyle = rgb(mix(tintc, under, 0.25 + 0.12 * (k % 3)), cloud * (0.5 + 0.12 * layer));
        g.beginPath(); g.ellipse(cx, ly + rnd(k + layer) * 14, size * (1.6 + rnd(k + 60)), size * 0.34, 0, 0, 7); g.fill();
      }
    }
    g.restore();
    // 구름층을 지나는 동안에는 창이 뿌옇다
    const fog = Math.sin(clamp((st.high - 0.12) / 0.5) * Math.PI) * (st.moving ? 0.55 : 0);
    if (fog > 0.01) { g.fillStyle = rgb(mix([58, 64, 92], [240, 244, 250], 0.15 + 0.85 * day), fog); g.fillRect(x - 40, y - 40, w + 80, h + 80); }
    return lum(mix(top, midc, 0.4)) * (1 - fog) + fog * (0.2 + 0.7 * day);
  }

  /* 풍경을 그리는 방식(장르). 어느 방식이든 같은 비행 상태를 따른다: 해 높이로 시간대, 해 방향으로 해가 보이는 창, 고도로 땅과 구름 */
  // 방식들이 함께 쓰는 값: 하늘색 셋, 지평선 높이, 낮과 밤의 정도, 창 안에서의 해 자리
  function base(box, st, side) {
    const { x, y, w, h } = box, e = st.e, d = ((st.rel - side * 90 + 540) % 360) - 180, warm = 0.5 + 0.5 * clamp(Math.cos(d * rad), -0.4, 1);
    let [top, midc, hor] = skyAt(e); const cool = mix(top, hor, 0.45); midc = mix(cool, midc, warm); hor = mix(mix(cool, hor, 0.5), hor, warm);
    const hy = y + h * (0.56 + 0.07 * st.high);
    return { e, d, top, midc, hor, hy, day: clamp((e + 6) / 12), night: clamp((-e - 5) / 8), low: 1 - smooth(st.high * 1.3), cloud: smooth((st.high - 0.35) * 2.2),
      sun: { on: Math.abs(d) < 62 && e > -4 && e < 46, x: x + w / 2 + (d / 55) * (w / 2), y: hy - e * (h / 70), r: Math.max(8, h * 0.045), lowSun: e < 6 },
      tilt: -side * (st.climb * 7 - st.sink * 3) * rad };
  }
  const wrap = (v, span) => ((v % span) + span) % span;
  const tilted = (g, box, b, fn) => { g.save(); g.translate(box.x + box.w / 2, b.hy); g.rotate(b.tilt); g.translate(-(box.x + box.w / 2), -b.hy); fn(); g.restore(); };
  // 구름 능선: 밑변 위로 둥근 봉우리가 이어진 모양
  function ridge(g, x0, x1, baseY, bottom, step, seed, shift) {
    g.beginPath(); g.moveTo(x0 - step, bottom); g.lineTo(x0 - step, baseY);
    const first = Math.floor(-shift / step) - 1;
    for (let k = first; x0 + k * step + shift < x1 + step; k++) { const cx = x0 + k * step + shift + step / 2, r = step * (0.5 + 0.28 * rnd(seed + wrap(k, 23))); g.arc(cx, baseY, r, Math.PI, 0); }
    g.lineTo(x1 + step, baseY); g.lineTo(x1 + step, bottom); g.closePath();
  }
  // 고정된 낟알: 인쇄물이나 필름의 거친 결
  const grainCache = {};
  function grain(g, box, key, n, color, size) {
    if (!grainCache[key]) { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = color; for (let k = 0; k < n; k++) q.fillRect(rnd(k) * 128, rnd(k + 500) * 128, size, size); grainCache[key] = c; }
    g.fillStyle = g.createPattern(grainCache[key], 'repeat'); g.fillRect(box.x, box.y, box.w, box.h);
  }

  /* 포스터: 단색 띠로 나눈 하늘과 또렷한 면. 인쇄물 같은 낟알 */
  function scenePoster(g, box, st, side, drift) {
    const { x, y, w, h } = box, b = base(box, st, side), R = Math.hypot(w, h);
    tilted(g, box, b, () => {
      const N = 6; for (let k = 0; k < N; k++) { const u = k / (N - 1), c = u < 0.5 ? mix(b.top, b.midc, u * 2) : mix(b.midc, b.hor, u * 2 - 1), y0 = k === 0 ? y - R : y + (b.hy - y) * (k / N); g.fillStyle = rgb(c); g.fillRect(x - R, y0, w + R * 2, b.hy - y0 + 1); }
      if (b.night > 0) for (let k = 0; k < 26; k++) { g.fillStyle = rgb([255, 244, 214], b.night); const q = 1.2 + rnd(k + 3) * 1.4; g.fillRect(x + wrap(rnd(k) * (w + 60) - drift * 2 * side, w + 60) - 30, y + rnd(k + 99) * (b.hy - y) * 0.9, q, q); }
      if (b.sun.on) { const c = b.sun.lowSun ? [255, 168, 92] : [255, 240, 200]; g.fillStyle = rgb(c, 0.28); g.beginPath(); g.arc(b.sun.x, b.sun.y, b.sun.r * 2.1, 0, 7); g.fill(); g.fillStyle = rgb(c); g.beginPath(); g.arc(b.sun.x, b.sun.y, b.sun.r * 1.25, 0, 7); g.fill(); }
      const ground = mix([16, 20, 36], mix([70, 96, 92], b.hor, 0.2), b.day), deck = mix([34, 40, 72], [250, 246, 238], 0.15 + 0.85 * b.day), under = mix(deck, ground, b.low);
      g.fillStyle = rgb(mix(under, b.hor, 0.45)); g.fillRect(x - R, b.hy, w + R * 2, R);
      for (let layer = 0; layer < 3; layer++) { const by = b.hy + (y + h - b.hy) * (0.12 + layer * 0.3), step = (18 + layer * 11) * (b.low > 0.6 ? 3 : 1); g.fillStyle = rgb(mix(under, [10, 14, 32], 0.08 * (2 - layer) + (b.low > 0.5 ? 0.1 * layer : 0))); ridge(g, x, x + w, by, y + h + R, step, layer * 40, wrap(-drift * (10 + layer * 16) * side, step * 23)); g.fill(); }
    });
    grain(g, box, 'poster', 420, 'rgba(20, 20, 30, .16)', 1);
    return lum(b.top);
  }

  /* 픽셀: 굵은 격자와 점묘 섞기. 옛 게임 화면 */
  const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let pix = null;
  function scenePixel(g, box, st, side, drift) {
    const { x, y, w, h } = box, b = base(box, st, side), S = 4, cw = Math.ceil(w / S), ch = Math.ceil(h / S);
    if (!pix) pix = document.createElement('canvas');
    if (pix.width !== cw || pix.height !== ch) { pix.width = cw; pix.height = ch; }
    const q = pix.getContext('2d'), hy = Math.round((b.hy - y) / S), LV = 5;
    const ground = mix([14, 18, 34], [78, 104, 96], b.day), deck = mix([40, 46, 80], [246, 248, 252], 0.15 + 0.85 * b.day), under = mix(deck, ground, b.low);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const t = DITHER[(j % 4) * 4 + (i % 4)] / 16;
      if (j < hy) { const u = j / Math.max(1, hy) * (LV - 1), k = Math.min(LV - 1, Math.floor(u + t)) / (LV - 1), c = k < 0.5 ? mix(b.top, b.midc, k * 2) : mix(b.midc, b.hor, k * 2 - 1); q.fillStyle = rgb(c); }
      else { const u = (j - hy) / Math.max(1, ch - hy) * 3, k = Math.min(3, Math.floor(u + t)) / 3; q.fillStyle = rgb(mix(mix(under, b.hor, 0.5), mix(under, [8, 12, 28], 0.3), k)); }
      q.fillRect(i, j, 1, 1);
    }
    if (b.night > 0) for (let k = 0; k < 22; k++) { q.fillStyle = rgb([255, 255, 255], b.night * (0.5 + 0.5 * rnd(k + 7))); q.fillRect(Math.floor(wrap(rnd(k) * cw - drift * 0.5 * side, cw)), Math.floor(rnd(k + 99) * hy * 0.9), 1, 1); }
    if (b.sun.on) { const sx = Math.round((b.sun.x - x) / S), sy = Math.round((b.sun.y - y) / S), r = Math.max(2, Math.round(b.sun.r * 1.2 / S)); q.fillStyle = rgb(b.sun.lowSun ? [255, 196, 120] : [255, 250, 220]); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1 && sy + j < hy) q.fillRect(sx + i, sy + j, 1, 1); }
    // 구름: 칸 단위로 솟은 봉우리
    for (let layer = 0; layer < 3; layer++) {
      const by = hy + Math.round((ch - hy) * (0.1 + layer * 0.3)), amp = 2 + layer * 1.5, per = 9 + layer * 5, off = -drift * (2.5 + layer * 4) * side;
      q.fillStyle = rgb(mix(under, [10, 14, 32], 0.07 * (2 - layer)));
      for (let i = 0; i < cw; i++) { const u = (i - off) / per, top = Math.round(by - Math.abs(Math.sin(u * Math.PI)) * amp * (0.6 + 0.4 * rnd(layer * 9 + wrap(Math.floor(u), 17))) * (b.low > 0.5 ? 0.4 : 1)); q.fillRect(i, top, 1, ch - top); }
    }
    if (b.low > 0.3 && b.day < 0.5) for (let k = 0; k < 18; k++) { q.fillStyle = rgb([255, 208, 130], (1 - b.day) * b.low); q.fillRect(Math.floor(wrap(rnd(k + 20) * cw - drift * (2 + rnd(k) * 6) * side, cw)), hy + 1 + Math.floor(rnd(k + 40) * (ch - hy - 1)), 1, 1); }
    g.imageSmoothingEnabled = false; g.drawImage(pix, x, y, cw * S, ch * S); g.imageSmoothingEnabled = true;
    return lum(b.top);
  }

  /* 선화: 종이 위에 펜 하나로 그린 그림. 면 없이 선과 빗금만 */
  function sceneLine(g, box, st, side, drift) {
    const { x, y, w, h } = box, b = base(box, st, side), R = Math.hypot(w, h), dark = b.day < 0.45;
    const paper = dark ? [24, 30, 52] : mix([244, 239, 228], [250, 226, 196], clamp(1 - Math.abs(b.e - 1) / 8) * 0.8), ink = dark ? [226, 232, 248] : [34, 40, 62];
    g.fillStyle = rgb(paper); g.fillRect(x, y, w, h);
    g.strokeStyle = rgb(ink, 0.9); g.lineWidth = 1.1; g.lineCap = 'round'; g.lineJoin = 'round';
    tilted(g, box, b, () => {
      // 하늘의 빗금: 어두울수록 촘촘하다
      const rows = Math.round(6 + 16 * (1 - b.day));
      g.globalAlpha = 0.28;
      for (let k = 0; k < rows; k++) { const yy = y + (b.hy - y) * (k / rows) * (0.2 + 0.8 * (k / rows)), len = 10 + rnd(k) * 26; for (let i = 0; i < 4; i++) { const xx = x + wrap(rnd(k * 7 + i) * (w + 80) - drift * 3 * side, w + 80) - 40; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + len, yy); g.stroke(); } }
      g.globalAlpha = b.night;
      if (b.night > 0) for (let k = 0; k < 16; k++) { const sx = x + wrap(rnd(k) * (w + 40) - drift * 2 * side, w + 40) - 20, sy = y + rnd(k + 99) * (b.hy - y) * 0.85, q = 1.6 + rnd(k + 3) * 1.6; g.beginPath(); g.moveTo(sx - q, sy); g.lineTo(sx + q, sy); g.moveTo(sx, sy - q); g.lineTo(sx, sy + q); g.stroke(); }
      g.globalAlpha = 1;
      if (b.sun.on) { const r = b.sun.r * 1.2; g.fillStyle = rgb(paper); g.beginPath(); g.arc(b.sun.x, b.sun.y, r, 0, 7); g.fill(); g.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.beginPath(); g.moveTo(b.sun.x + Math.cos(a) * (r + 4), b.sun.y + Math.sin(a) * (r + 4)); g.lineTo(b.sun.x + Math.cos(a) * (r + 9), b.sun.y + Math.sin(a) * (r + 9)); g.stroke(); } }
      g.fillStyle = rgb(paper); g.fillRect(x - R, b.hy, w + R * 2, R);
      g.beginPath(); g.moveTo(x - R, b.hy); g.lineTo(x + w + R, b.hy); g.stroke();
      if (b.low > 0.5) { g.globalAlpha = 0.5; for (let k = -8; k <= 8; k++) { g.beginPath(); g.moveTo(x + w / 2 + k * 6, b.hy); g.lineTo(x + w / 2 + k * 60 - wrap(drift * 30 * side, 60), y + h + 40); g.stroke(); } }
      else for (let layer = 0; layer < 3; layer++) { const by = b.hy + (y + h - b.hy) * (0.16 + layer * 0.3), step = 16 + layer * 11; g.fillStyle = rgb(paper); ridge(g, x, x + w, by, y + h + R, step, layer * 40, wrap(-drift * (10 + layer * 16) * side, step * 23)); g.fill(); g.stroke(); }
      g.globalAlpha = 1;
    });
    grain(g, box, dark ? 'lineD' : 'lineL', 260, dark ? 'rgba(255, 255, 255, .07)' : 'rgba(60, 50, 30, .1)', 1);
    return lum(paper);
  }

  /* 수채화: 종이에 번진 물감. 띠마다 가장자리가 울퉁불퉁하고 겹친 곳이 진하다 */
  function sceneWash(g, box, st, side, drift) {
    const { x, y, w, h } = box, b = base(box, st, side), R = Math.hypot(w, h), paper = mix([247, 242, 232], [30, 34, 58], (1 - b.day) * 0.92);
    g.fillStyle = rgb(paper); g.fillRect(x, y, w, h);
    const band = (y0, y1, c, a, seed) => {
      g.fillStyle = rgb(c, a); g.beginPath(); g.moveTo(x - 20, y0);
      for (let i = 0; i <= 12; i++) g.lineTo(x - 20 + (w + 40) * i / 12, y0 + (rnd(seed + i) - 0.5) * 9);
      for (let i = 12; i >= 0; i--) g.lineTo(x - 20 + (w + 40) * i / 12, y1 + (rnd(seed + 50 + i) - 0.5) * 11);
      g.closePath(); g.fill();
    };
    tilted(g, box, b, () => {
      const N = 7, sh = (b.hy - y) / N;
      for (let k = 0; k < N; k++) { const u = k / (N - 1), c = u < 0.5 ? mix(b.top, b.midc, u * 2) : mix(b.midc, b.hor, u * 2 - 1); band(y - (k === 0 ? R : 0) + k * sh - 4, y + (k + 1) * sh + 5, c, 0.62, k * 13); }
      if (b.night > 0) for (let k = 0; k < 18; k++) { g.fillStyle = rgb([255, 250, 235], b.night * 0.85); g.beginPath(); g.arc(x + wrap(rnd(k) * (w + 40) - drift * 2 * side, w + 40) - 20, y + rnd(k + 99) * (b.hy - y) * 0.85, 0.8 + rnd(k + 3), 0, 7); g.fill(); }
      if (b.sun.on) { const c = b.sun.lowSun ? [255, 150, 90] : [255, 236, 170]; for (let k = 3; k >= 0; k--) { g.fillStyle = rgb(k ? c : mix(c, [255, 255, 255], 0.5), k ? 0.16 : 0.95); g.beginPath(); g.ellipse(b.sun.x + (rnd(k) - 0.5) * 3, b.sun.y + (rnd(k + 4) - 0.5) * 3, b.sun.r * (1.1 + k * 0.75), b.sun.r * (1.05 + k * 0.7), 0, 0, 7); g.fill(); } }
      const ground = mix([20, 24, 44], [104, 128, 112], b.day), deck = mix([52, 58, 96], [252, 250, 246], 0.1 + 0.9 * b.day), under = mix(deck, ground, b.low);
      band(b.hy - 3, y + h + R, mix(under, b.hor, 0.4), 0.8, 200); band(b.hy + (y + h - b.hy) * 0.45, y + h + R, mix(under, [20, 26, 50], 0.25), 0.4, 240);
      // 구름: 물감이 덜 간 흰 자리와 그 아래 고인 그늘
      if (b.low < 0.6) for (let k = 0; k < 9; k++) {
        const depth = rnd(k + 60), cy = b.hy + 8 + depth * (y + h - b.hy) * 0.8, rx = 26 + depth * 46, cx = x + wrap(rnd(k + 20) * (w + 240) - drift * (8 + depth * 26) * side, w + 240) - 120;
        g.fillStyle = rgb(mix(under, [30, 36, 70], 0.3), 0.25 * b.cloud); g.beginPath(); g.ellipse(cx + 3, cy + 5, rx, rx * 0.3, 0, 0, 7); g.fill();
        for (let i = 0; i < 4; i++) { g.fillStyle = rgb(mix(deck, [255, 255, 255], 0.5), 0.5 * b.cloud); g.beginPath(); g.ellipse(cx + (rnd(k * 5 + i) - 0.5) * rx, cy - rnd(k * 7 + i) * rx * 0.2, rx * (0.4 + 0.3 * rnd(k + i)), rx * 0.2, 0, 0, 7); g.fill(); }
      }
    });
    grain(g, box, 'wash', 500, 'rgba(90, 80, 60, .09)', 1);
    return lum(paper);
  }

  /* 필름 사진: 대기 원근과 뭉게구름. 필름 낟알과 가장자리 어둠 */
  let cloudTex = null;
  // 색을 입힌 구름 무늬. 색이 눈에 띄게 달라질 때만 다시 만든다
  const tints = [{}, {}];
  function tinted(slot, col) {
    const t = tints[slot], key = col.map(v => Math.round(v / 3)).join(',');
    if (t.key !== key) { const tex = clouds(); if (!t.cv) { t.cv = document.createElement('canvas'); t.cv.width = tex.width; t.cv.height = tex.height; } const q = t.cv.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, tex.width, tex.height); q.drawImage(tex, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = rgb(col); q.fillRect(0, 0, tex.width, tex.height); t.key = key; }
    return t.cv;
  }
  function clouds() {
    if (cloudTex) return cloudTex;
    // 이어 붙여도 끊기지 않는 덩어리 무늬. 흰색에 농도만 다르게 담아 두고 그릴 때 색을 입힌다
    const W = 256, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'), img = q.createImageData(W, H);
    const lat = (o, i, j, n) => rnd(o * 131 + wrap(i, n) * 17 + j * 57), sm = t => t * t * (3 - 2 * t);
    const noise = (u, v, n, o) => { const i = Math.floor(u * n), j = Math.floor(v * n), fu = sm(u * n - i), fv = sm(v * n - j); return (lat(o, i, j, n) * (1 - fu) + lat(o, i + 1, j, n) * fu) * (1 - fv) + (lat(o, i, j + 1, n) * (1 - fu) + lat(o, i + 1, j + 1, n) * fu) * fv; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = i / W, v = j / H, f = noise(u, v, 4, 1) * 0.5 + noise(u, v, 8, 2) * 0.28 + noise(u, v, 16, 3) * 0.14 + noise(u, v, 32, 4) * 0.08, edge = Math.min(1, v * 5, (1 - v) * 5), a = clamp((f - 0.44) * 4.2) * edge, k = (j * W + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = a * 255;
    }
    q.putImageData(img, 0, 0); return (cloudTex = c);
  }
  function scenePhoto(g, box, st, side, drift) {
    const { x, y, w, h } = box, b = base(box, st, side), R = Math.hypot(w, h);
    tilted(g, box, b, () => {
      const sky = g.createLinearGradient(0, y - h * 0.1, 0, b.hy);
      sky.addColorStop(0, rgb(mix(b.top, [4, 8, 24], 0.25))); sky.addColorStop(0.45, rgb(b.top)); sky.addColorStop(0.8, rgb(mix(b.top, b.midc, 0.8))); sky.addColorStop(1, rgb(mix(b.hor, [255, 255, 255], 0.25 * b.day)));
      g.fillStyle = sky; g.fillRect(x - R, b.hy - R, w + R * 2, R);
      if (b.night > 0) for (let k = 0; k < 90; k++) { g.fillStyle = rgb([255, 255, 255], b.night * (0.2 + 0.8 * rnd(k + 7) ** 3)); g.beginPath(); g.arc(x + wrap(rnd(k) * (w + 60) - drift * side, w + 60) - 30, y + rnd(k + 99) * (b.hy - y), 0.4 + rnd(k + 3) * 0.8, 0, 7); g.fill(); }
      if (b.sun.on) {
        const c = b.sun.lowSun ? [255, 170, 96] : [255, 246, 226], bloom = g.createRadialGradient(b.sun.x, b.sun.y, 0, b.sun.x, b.sun.y, h * 0.75);
        bloom.addColorStop(0, rgb([255, 255, 250], 1)); bloom.addColorStop(0.04, rgb(c, 0.9)); bloom.addColorStop(0.16, rgb(c, 0.32)); bloom.addColorStop(0.5, rgb(c, 0.08)); bloom.addColorStop(1, rgb(c, 0));
        g.fillStyle = bloom; g.fillRect(x - R, y - R, w + R * 2, R * 3);
      }
      const ground = mix([10, 12, 22], mix([78, 96, 92], b.hor, 0.35), b.day), deck = mix([26, 32, 60], mix(b.hor, [255, 255, 255], 0.55), 0.2 + 0.8 * b.day), under = mix(deck, ground, b.low);
      const low = g.createLinearGradient(0, b.hy, 0, y + h * 1.05); low.addColorStop(0, rgb(mix(under, b.hor, 0.7))); low.addColorStop(0.3, rgb(mix(under, b.hor, 0.2))); low.addColorStop(1, rgb(mix(under, [8, 12, 28], 0.45)));
      g.fillStyle = low; g.fillRect(x - R, b.hy, w + R * 2, R);
      // 구름 바다: 같은 무늬를 멀수록 납작하고 촘촘하게, 가까울수록 크게 겹친다
      if (b.cloud > 0.02) {
        const lit = mix([58, 66, 104], mix([255, 255, 255], b.hor, 0.35 * (1 - clamp(b.e / 12))), 0.15 + 0.85 * b.day), shadow = mix(under, [14, 20, 44], 0.35);
        for (const [col, dy] of [[shadow, 5], [lit, 0]]) {
          const tint = tinted(dy ? 0 : 1, col);
          for (let k = 0; k < 6; k++) {
            const u = k / 5, rowY = b.hy + (y + h - b.hy) * (0.02 + u * u * 0.95), rowH = 14 + u * 70, tw = 150 + u * 420, off = wrap(-drift * (6 + u * 60) * side + k * 97, tw);
            g.globalAlpha = b.cloud * (0.55 + 0.4 * u) * (dy ? 0.5 : 1);
            for (let xx = x - off - tw; xx < x + w + tw; xx += tw) g.drawImage(tint, xx, rowY - rowH * 0.5 + dy * (0.4 + u), tw, rowH);
          }
        }
        g.globalAlpha = 1;
      }
      if (b.low > 0.1 && b.day < 0.5) for (let k = 0; k < 70; k++) { const depth = rnd(k + 40), span = w + 260; g.fillStyle = rgb(rnd(k) > 0.3 ? [255, 200, 120] : [214, 232, 255], (1 - b.day) * b.low * (0.3 + 0.7 * rnd(k + 5))); g.beginPath(); g.arc(x - 130 + wrap(rnd(k + 20) * span - drift * (20 + depth * 90) * side, span), b.hy + 5 + depth * depth * (y + h - b.hy), 0.5 + depth * 1.5, 0, 7); g.fill(); }
      // 지평선의 옅은 안개
      const haze = g.createLinearGradient(0, b.hy - h * 0.1, 0, b.hy + h * 0.1); haze.addColorStop(0, rgb(b.hor, 0)); haze.addColorStop(0.5, rgb(mix(b.hor, [255, 255, 255], 0.3 * b.day), 0.55)); haze.addColorStop(1, rgb(b.hor, 0));
      g.fillStyle = haze; g.fillRect(x - R, b.hy - h * 0.1, w + R * 2, h * 0.2);
    });
    // 가장자리 어둠과 필름 낟알
    const vg = g.createRadialGradient(x + w / 2, y + h * 0.5, Math.min(w, h) * 0.3, x + w / 2, y + h * 0.5, Math.hypot(w, h) * 0.62); vg.addColorStop(0, 'rgba(6, 8, 20, 0)'); vg.addColorStop(1, 'rgba(6, 8, 20, .38)');
    g.fillStyle = vg; g.fillRect(x, y, w, h);
    grain(g, box, 'filmD', 1400, 'rgba(0, 0, 0, .035)', 1); grain(g, box, 'filmL', 1100, 'rgba(255, 255, 255, .035)', 1);
    return lum(b.top);
  }

  const SCENES = { soft: sceneSoft, poster: scenePoster, pixel: scenePixel, line: sceneLine, wash: sceneWash, photo: scenePhoto };
  function view(g, box, st, side, drift, scene) { return (SCENES[scene] || sceneSoft)(g, box, st, side, drift); }

  /* 실제 비행기 창: 벽 패널, 안으로 한 단 들어간 턱, 유리 순서로 쌓는다 */
  // 불 꺼진 기내: 창밖 빛이 벽으로 번진다. 창을 그리기 전에 모든 창의 번짐부터 깐다
  function glow(g, panes, st, k, W, H) {
    // 창마다 따로 번지면 겹친 자리가 얼룩져 보인다. 창 전체를 감싸는 납작한 빛 하나로 깔고, 그림 경계에 닿기 전에 완만하게 사그라들게 한다
    const a = panes[0].box, z = panes[panes.length - 1].box, cx = (a.x + z.x + z.w) / 2, cy = a.y + a.h / 2;
    const rx = Math.min(cx, W - cx) - 2, ry = Math.min(cy, H - cy, rx * 0.86) - 2, c = mix(skyAt(st.e)[2], skyAt(st.e)[1], 0.35);
    g.save(); g.translate(cx, cy); g.scale(rx / ry, 1);
    const halo = g.createRadialGradient(0, 0, 0, 0, 0, ry);
    for (const [u, v] of [[0, 0.2], [0.3, 0.15], [0.5, 0.085], [0.68, 0.04], [0.84, 0.012], [1, 0]]) halo.addColorStop(u, rgb(c, v * k));
    g.fillStyle = halo; g.fillRect(-ry, -ry, ry * 2, ry * 2); g.restore();
  }
  function pane(g, q, st, side, drift, scene, dim) {
    const { x, y, w, h } = q.box, R = q.rim, r2 = R * 0.47, d = clamp(Number(dim) || 0),
      // 불을 켠 색과 끈 색 사이를 d만큼 섞는다. 조명이 서서히 바뀌는 동안 창틀도 함께 바뀐다
      tone = (a, b, aa = 1, ba = 1) => rgb(mix(a, b, d), aa + (ba - aa) * d), path = d => poly(g, grow(q.pts, d), q.r + d), down = (a, b) => { const k = g.createLinearGradient(0, y - R, 0, y + h + R); k.addColorStop(0, a); k.addColorStop(1, b); return k; };
    // 벽 패널: 부드럽게 떠 있고 위쪽 모서리가 빛을 받는다
    g.save(); g.shadowColor = tone([30, 40, 64], [0, 0, 0], 0.15, 0.5); g.shadowBlur = 22; g.shadowOffsetY = 8; path(R); g.fillStyle = down(tone([255, 255, 255], [48, 51, 61]), tone([231, 233, 238], [27, 29, 36])); g.fill(); g.restore();
    path(R - 0.5); g.lineWidth = 1; g.strokeStyle = down(rgb([255, 255, 255], 0.95 - 0.79 * d), rgb([255, 255, 255], 0.2 - 0.17 * d)); g.stroke();
    // 턱: 위가 어둡고 아래가 밝아 안으로 들어가 보인다
    path(r2); g.fillStyle = down(tone([205, 209, 218], [15, 16, 21]), tone([244, 245, 248], [42, 45, 54])); g.fill();
    path(r2); g.lineWidth = 1; g.strokeStyle = 'rgba(20, 28, 50, .07)'; g.stroke();
    g.save(); path(0); g.clip();
    // 풍경은 창마다 다시 그리지 않고, 한 번 그려 둔 그림에서 이 창에 해당하는 자리만 비춘다
    let sky = 1;
    if (q.shot) g.drawImage(q.shot, q.vbox.x, q.vbox.y, q.vbox.w, q.vbox.h); else sky = view(g, q.vbox || q.box, st, side, drift, scene);
    // 살짝 내려온 덮개와 그 아래 그늘
    // 덮개: 평소에는 맨 위에 조금만 내려와 있고, 닫으면(q.shade 0~1) 창 아래까지 내려온다
    const sh = h * (0.075 + 0.925 * clamp(q.shade || 0)), shade = g.createLinearGradient(0, y + sh - h * 0.3, 0, y + sh); shade.addColorStop(0, tone([228, 231, 236], [35, 37, 45])); shade.addColorStop(1, tone([246, 247, 249], [52, 55, 65]));
    g.fillStyle = shade; g.fillRect(x, y, w, sh);
    const under = g.createLinearGradient(0, y + sh, 0, y + sh + 9); under.addColorStop(0, 'rgba(8, 12, 30, .26)'); under.addColorStop(1, 'rgba(8, 12, 30, 0)'); g.fillStyle = under; g.fillRect(x, y + sh, w, 9);
    g.fillStyle = tone([20, 26, 44], [255, 255, 255], 0.16, 0.14); g.beginPath(); g.roundRect(x + w / 2 - w * 0.07, y + sh - 6, w * 0.14, 2.6, 1.3); g.fill();
    // 유리 가장자리의 그늘과 아래쪽 숨구멍
    g.shadowColor = 'rgba(6, 10, 26, .5)'; g.shadowBlur = 12; g.shadowOffsetY = 2; path(0); g.lineWidth = 4; g.strokeStyle = 'rgba(6, 10, 26, .3)'; g.stroke(); g.shadowColor = 'transparent';
    g.fillStyle = 'rgba(255, 255, 255, .6)'; g.beginPath(); g.arc(x + w / 2, y + h - 9, 1.2, 0, 7); g.fill();
    g.restore();
    path(0); g.lineWidth = 1; g.strokeStyle = 'rgba(10, 16, 34, .3)'; g.stroke();
    return sky;
  }

  /* 화면 전체를 그린다. seat: left(왼쪽 창가) 또는 right(오른쪽 창가). 창은 늘 화면 한가운데에 선다.
     opt.look으로 창의 생김새를 고른다(LOOKS). opt.cy는 작은 창(real)의 가운데 높이, opt.clear는 벽을 칠하지 않고 창만 그린다. opt.dim은 기내 조명이 꺼진 정도(0~1)다. opt.shades는 창마다 덮개가 닫힌 정도(0~1), opt.boxes를 주면 그 배열에 창들의 자리를 담아 준다. opt.w, opt.h를 주면 그 크기로 그린다(디자인 랩). 창 위쪽 하늘이 어두우면 dark를 true로 돌려준다 */
  const LOOKS = ['arch', 'full', 'real', 'row', 'dark'];
  let shot = null;
  function draw(cv, f, t, p, seat, drift, opt = {}) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = opt.w || window.innerWidth, H = opt.h || window.innerHeight, look = LOOKS.includes(opt.look) ? opt.look : 'arch';
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scene = opt.scene, st = state(f, t, p), side = seat === 'right' ? 1 : -1, night = look === 'dark', panes = [];
    const wall = g.createLinearGradient(0, 0, 0, H); wall.addColorStop(0, night ? '#181A21' : '#F1F2F5'); wall.addColorStop(1, night ? '#0D0E13' : '#E3E5EA');
    if (opt.clear) g.clearRect(0, 0, W, H); else { g.fillStyle = wall; g.fillRect(0, 0, W, H); }
    const rect = (x, y, w, h, r, rim) => panes.push({ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r, rim, box: { x, y, w, h } });
    if (look === 'full') rect(0, 0, W, H, 0, 0);
    else if (look === 'real') {
      // 작은 창 셋이 나란히 놓인다. 풍경은 창마다 따로가 아니라 셋에 걸쳐 하나로 이어진다
      const n = opt.count || 3, ww = n > 1 ? (opt.ww || 90) : Math.min(W * 0.46, 160), gap = opt.gap || 30, wh = ww * 1.38, total = n * ww + (n - 1) * gap, x0 = W / 2 - total / 2, y0 = opt.cy ? opt.cy - wh / 2 : 104;
      for (let k = 0; k < n; k++) { rect(x0 + k * (ww + gap), y0, ww, wh, ww * 0.46, n > 1 ? Math.round(ww * 0.12) : 15); panes[panes.length - 1].vbox = { x: x0, y: y0, w: total, h: wh }; }
    }
    else if (look === 'row') { const gap = Math.min(22, W * 0.05), ww = Math.min((W - 40 - gap * 2) / 3, 150), wh = ww * 1.42; for (let k = -1; k <= 1; k++) rect(W / 2 - ww / 2 + k * (ww + gap), 92, ww, wh, ww * 0.46, 12); }
    else { const top = 72, wh = H - top - 16, ww = Math.min(W - 20, 600); rect(W / 2 - ww / 2, top, ww, wh, Math.min(ww * 0.42, wh * 0.3, 230), 9); }
    let sky = 1;
    if (look === 'real' && panes[0].vbox) {
      // 창 셋에 걸친 풍경을 화면 밖 그림판에 한 번만 그린다
      const v = panes[0].vbox, pw = Math.round(v.w * dpr), ph = Math.round(v.h * dpr);
      if (!shot) shot = document.createElement('canvas');
      if (shot.width !== pw || shot.height !== ph) { shot.width = pw; shot.height = ph; }
      const og = shot.getContext('2d'); og.setTransform(dpr, 0, 0, dpr, -v.x * dpr, -v.y * dpr);
      sky = view(og, v, st, side, drift, scene);
      for (const q of panes) q.shot = shot;
    }
    panes.forEach((q, k) => { q.shade = opt.shades ? opt.shades[k] || 0 : 0; });
    // 덮개를 닫은 만큼 벽으로 번지는 빛도 줄어든다
    if (look === 'real' && opt.dim) glow(g, panes, st, clamp(Number(opt.dim)) * (1 - 0.9 * panes.reduce((a, q) => a + q.shade, 0) / panes.length), W, H);
    for (const q of panes) {
      const { x, y, w, h } = q.box;
      if (look === 'real') { sky = pane(g, q, st, side, drift, scene, opt.dim); continue; }
      if (q.rim) {
        // 창틀. 어두운 기내에서는 창밖 빛이 벽으로 번진다
        if (night) { const c = skyAt(st.e)[2], halo = g.createRadialGradient(x + w / 2, y + h * 0.55, w * 0.3, x + w / 2, y + h * 0.55, Math.max(w, h) * 0.85); halo.addColorStop(0, rgb(c, 0.3)); halo.addColorStop(1, rgb(c, 0)); g.fillStyle = halo; g.fillRect(0, 0, W, H); }
        const rim = g.createLinearGradient(0, y, 0, y + h); rim.addColorStop(0, night ? '#2B2E38' : '#FBFBFD'); rim.addColorStop(1, night ? '#15171D' : '#D4D7DE');
        g.save(); g.shadowColor = night ? 'rgba(0, 0, 0, .5)' : 'rgba(40, 50, 70, .16)'; g.shadowBlur = 18; g.shadowOffsetY = 4; poly(g, grow(q.pts, q.rim), q.r + q.rim); g.fillStyle = rim; g.fill(); g.restore();
      }
      g.save(); poly(g, q.pts, q.r); g.clip();
      sky = view(g, q.box, st, side, drift, scene);
      if (look === 'full') {
        // 창틀 대신 가장자리만 어둡게 눌러 창 너머를 보는 느낌을 준다
        const vg = g.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.45, Math.hypot(W, H) * 0.62); vg.addColorStop(0, 'rgba(8, 12, 28, 0)'); vg.addColorStop(1, 'rgba(8, 12, 28, .34)');
        g.fillStyle = vg; g.fillRect(0, 0, W, H);
      } else { poly(g, q.pts, q.r); g.lineWidth = 10; g.strokeStyle = 'rgba(10, 16, 34, .16)'; g.stroke(); }
      g.restore();
      if (q.rim) { poly(g, q.pts, q.r); g.lineWidth = 1; g.strokeStyle = 'rgba(10, 16, 34, .22)'; g.stroke(); }
    }
    if (opt.boxes) opt.boxes.splice(0, opt.boxes.length, ...panes.map(q => q.box));
    return { dark: night || ((look === 'arch' || look === 'full') && sky < 0.52), state: st };
  }

  /* 기내 소음: 낮게 깔리는 엔진 소리와 바람 소리. 처음 켤 때 만들고, 그 뒤로는 소리 크기만 올리고 내린다 */
  let ac = null, out = null;
  function noise(on) {
    if (!on && !ac) return;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const len = ac.sampleRate * 4, buf = ac.createBuffer(1, len, ac.sampleRate), data = buf.getChannelData(0);
        // 브라운 노이즈. 끝과 처음이 이어지도록 마지막 구간을 처음 값으로 당긴다
        let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; data[i] = last * 3.5; }
        const fade = ac.sampleRate * 0.2; for (let i = 0; i < fade; i++) { const k = i / fade; data[len - fade + i] = data[len - fade + i] * (1 - k) + data[i] * k; }
        const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
        const rumble = ac.createBiquadFilter(); rumble.type = 'lowpass'; rumble.frequency.value = 420;
        const air = ac.createBiquadFilter(); air.type = 'bandpass'; air.frequency.value = 1500; air.Q.value = 0.4;
        const airGain = ac.createGain(); airGain.gain.value = 0.35;
        out = ac.createGain(); out.gain.value = 0;
        src.connect(rumble).connect(out); src.connect(air).connect(airGain).connect(out); out.connect(ac.destination); src.start();
      }
      if (on && ac.state === 'suspended') ac.resume();
      out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, on ? 0.5 : 0.25);
    } catch {}
  }
  return { draw, state, noise, LOOKS, SCENES: Object.keys(SCENES) };
})();
