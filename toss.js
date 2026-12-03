/* 화면 사이를 날아가는 카드와, 티켓을 버리는 방식들(종이비행기로 접기, 구겨 던지기). 앱과 디자인 랩이 함께 쓴다 */
let flyCount = 0;
// 카드가 놓인 칸의 자리. 기울거나 눌려 작아진 모습이 아니라 제 크기의 자리를 돌려준다. 여기서 출발해야 날아가는 카드가 첫 장면에서 튀지 않는다
function flatRect(svg) {
  const art = svg.closest('.art');
  if (art) { const r = art.getBoundingClientRect(), w = art.offsetWidth || r.width, h = art.offsetHeight || r.height; return { left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - h / 2, width: w, height: h }; }
  // 크기는 칸이 아니라 그림 자체의 크기로 잰다. 칸이 그림보다 넓으면(여백이 있으면) 칸 폭으로 접는 선을 잡게 되어 모양이 달라진다
  const cs = getComputedStyle(svg), w = parseFloat(cs.width) || svg.getBoundingClientRect().width, h = parseFloat(cs.height) || svg.getBoundingClientRect().height;
  const fig = svg.parentElement?.tagName === 'FIGURE' ? svg.parentElement : null;
  if (!fig) { const r = svg.getBoundingClientRect(); return { left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - h / 2, width: w, height: h }; }
  // 그림은 칸의 왼쪽 위에서 시작한다. 칸은 기울거나 눌리지 않으므로 그 자리를 기준으로 삼는다
  const r = fig.getBoundingClientRect(), fw = fig.offsetWidth || r.width, fh = fig.offsetHeight || r.height;
  return { left: r.left + r.width / 2 - fw / 2, top: r.top + r.height / 2 - fh / 2, width: w, height: h };
}
// 조각을 정해진 시각에 나타나게 하고, 끝 시각이 있으면 그때 다시 감춘다. 나타나기 전에는 숨겨져 있다
function showBetween(el, from, to) {
  el.animate([{ visibility: 'hidden' }, { visibility: 'visible' }], { delay: Math.max(0, from), duration: 1, easing: 'steps(1, end)', fill: from <= 0 ? 'forwards' : 'both' });
  if (to !== undefined) el.animate([{ visibility: 'visible' }, { visibility: 'hidden' }], { delay: to, duration: 1, easing: 'steps(1, end)', fill: 'forwards' });
}
/* 삭제: 티켓을 클래식 다트 종이비행기 접는 순서 그대로 접어 날린다. 접히는 선을 축으로 종이 조각이 입체로 넘어가고, 넘어간 면은 인쇄되지 않은 뒷면이다.
   1) 위쪽 두 모서리를 가운데 선으로 접는다  2) 생긴 비스듬한 변을 다시 가운데 선으로 접는다  3) 가운데 선에서 반으로 접는다
   4) 양쪽 날개를 앞코에서 꼬리로 가는 선에서 바깥으로 내려 접는다  5) 날개를 수평으로 편다. 몸통은 아래로 서고 날개는 위에 펼쳐진 모양이 된다  6) 앞코 방향으로 날아간다 */
function paperPlane(fig, f, launch) {
  const svg = fig.querySelector('svg'), r = flatRect(svg), W = r.width, H = r.height, a = W / 2;
  const paper = (THEMES[f.color] || THEMES.light).card, print = () => svg.outerHTML.replace(/\b(pt|gl|tt|tb)-(\d+)\b/g, '$1-$2-f' + (++flyCount));
  const blankBg = `background:linear-gradient(rgba(10, 14, 28, .035), rgba(10, 14, 28, .035)), ${paper}`;
  // 두 번째로 접는 선은 앞코에서 22.5도로 내려간다. 비스듬한 변(45도)이 가운데 선에 딱 포개지는 각도다
  const y2 = Math.min(H, a / Math.tan(Math.PI / 8)), yc = a * Math.SQRT2;
  // 날개를 접는 선: 앞코에서 시작해 꼬리에서 가운데 선과 KEEL만큼 떨어진다. 이 선과 가운데 선 사이가 몸통이 된다
  const KEEL = 50;
  const box = (css, html = '') => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;${css}`; d.innerHTML = html; return d; };
  const wrap = document.createElement('div');
  wrap.style.cssText = `position:fixed;z-index:50;pointer-events:none;left:${r.left}px;top:${r.top}px;width:${W}px;height:${H}px;perspective:1300px`;
  const plane = box('transform-style:preserve-3d;transform-origin:50% 45%');
  wrap.appendChild(plane); document.body.appendChild(wrap);
  fig.style.visibility = 'hidden';
  // 접는 시간과 날아가는 시간을 따로 잡는다. 접기는 FOLD를 기준으로 한 비율로 시각을 정하고, 날아가는 데에는 FLY만큼 더 쓴다
  const fold = 'cubic-bezier(.45, 0, .2, 1)', FOLD = 3900, FLY = 780, dur = FOLD * 0.8 + FLY, at = k => FOLD * k, on = k => k * FOLD / dur, moves = [];
  // 다각형을 날개 접는 선으로 잘라 몸통 쪽이나 날개 쪽만 남긴다 (왼쪽 기준 좌표)
  const cutBy = (pts, keel) => {
    const val = p => ((p[0] - a) + KEEL * p[1] / H) * (keel ? 1 : -1), out = [];
    pts.forEach((A, i) => { const B = pts[(i + 1) % pts.length], sa = val(A), sb = val(B); if (sa >= 0) out.push(A); if ((sa >= 0) !== (sb >= 0)) { const t = sa / (sa - sb); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } });
    return out;
  };
  // 두 번째 접는 선에 대한 대칭: 접혀 넘어가기 전의 자리를 구한다
  const dl = Math.hypot(a, y2), ux2 = -a / dl, uy2 = y2 / dl;
  const flipped = ([x, y]) => { const px = x - a, d = px * ux2 + y * uy2; return [a + 2 * d * ux2 - px, 2 * d * uy2 - y]; };
  for (const side of [-1, 1]) {
    // 왼쪽(-1)을 기준으로 좌표를 잡고, 오른쪽은 가운데 선에 대해 뒤집는다
    // 조각마다 바깥으로 0.7px씩 넓혀 서로 살짝 겹치게 한다. 딱 맞닿게 자르면 접기 전부터 이음매가 선으로 비친다
    const grow = pts => { const cx = pts.reduce((t, q) => t + q[0], 0) / pts.length, cy = pts.reduce((t, q) => t + q[1], 0) / pts.length; return pts.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1; return [x + (x - cx) / d * 0.7, y + (y - cy) / d * 0.7]; }); };
    const m = ([x, y]) => [side < 0 ? x : W - x, y], poly = (pts, mirror) => `polygon(${grow(pts).map(q => (mirror ? [W - m(q)[0], q[1]] : m(q))).map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`;
    const turn = (ux, uy, deg) => `rotate3d(${(-side * ux).toFixed(3)}, ${uy.toFixed(3)}, 0, ${-side * deg}deg)`;
    const origin = `transform-origin:${a}px 0px;`, group = () => box(`transform-style:preserve-3d;${origin}`);
    // 앞면은 인쇄된 티켓, 뒷면은 빈 종이. 뒷면은 접는 선에 대해 미리 뒤집어 두어, 조각이 넘어간 뒤에 제자리에서 보인다
    const front = (pts, z) => box(`clip-path:${poly(pts)};backface-visibility:hidden;transform:translateZ(${z}px)`, print());
    const back = (pts, ux, uy, z) => box(`clip-path:${poly(pts)};backface-visibility:hidden;${origin}transform:${turn(ux, uy, 180)} translateZ(${-z}px);${blankBg}`);
    // 종이의 아랫면: 반으로 접으면 몸통 바깥과 날개 밑으로 드러난다
    const under = pts => box(`clip-path:${poly(pts, true)};backface-visibility:hidden;transform:rotateY(180deg) translateZ(0.2px);${blankBg}`);
    const half = box(`transform-style:preserve-3d;transform-origin:${a}px 50%`), wing = group();
    const body = [[a, 0], [0, y2], [0, H], [a, H]], landing = [[a, 0], [a, yc], [0, y2]];
    for (const [holder, keel] of [[half, true], [wing, false]]) {
      const part = cutBy(body, keel), land = cutBy(landing, keel), second = group();
      if (part.length > 2) holder.append(front(part, 0), under(part));
      // 두 번째로 접히는 조각도 몸통 몫과 날개 몫으로 나눠 둔다. 접히는 동안에는 똑같이 움직이고, 날개를 접을 때 갈라진다
      if (land.length > 2) second.append(front(land.map(flipped), -0.6), back(land, a, -y2, -0.6));
      if (!keel) {
        // 첫 번째 모서리 조각과, 두 번째로 접을 때 함께 꺾이는 그 조각의 바깥쪽
        const q = a * (1 - a / y2), first = group(), moving = box(`clip-path:${poly([[a, 0], [0, a], [q, a]])};backface-visibility:hidden;transform:translateZ(-0.45px);visibility:hidden;${blankBg}`);
        const staying = box(`clip-path:${poly([[a, 0], [q, a], [a, a]])};backface-visibility:hidden;transform:translateZ(0.2px);visibility:hidden;${blankBg}`);
        first.append(front([[0, 0], [a, 0], [0, a]], -0.3), back([[a, 0], [0, a], [a, a]], 1, -1, -0.3));
        second.append(moving, first); half.appendChild(staying);
        moves.push([first, [{ transform: turn(1, -1, 0) }, { transform: turn(1, -1, 180) }], 0.02, 0.15]);
        const show = (el, from, to) => showBetween(el, at(from), to === undefined ? undefined : at(to));
        first.animate([{ visibility: 'visible' }, { visibility: 'hidden' }], { delay: at(0.185), duration: 1, easing: 'steps(1, end)', fill: 'both' });
        show(moving, 0.185); show(staying, 0.185, 0.385);
      }
      holder.appendChild(second);
      moves.push([second, [{ transform: turn(a, -y2, 0) }, { transform: turn(a, -y2, 180) }], 0.19, 0.17]);
    }
    half.appendChild(wing); plane.appendChild(half);
    // 반으로 접기: 양쪽이 가운데 선을 축으로 일어나 맞붙는다
    moves.push([half, [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${-side * 88}deg)` }], 0.4, 0.12]);
    // 날개: 접는 선에서 바깥으로 끝까지 내려 접었다가 수평으로 편다
    moves.push([wing, [{ transform: turn(-KEEL, H, 0), easing: fold }, { transform: turn(-KEEL, H, -174), offset: 0.56, easing: fold }, { transform: turn(-KEEL, H, -88) }], 0.54, 0.2]);
  }
  for (const [el, keys, from, len] of moves) el.animate(keys, { delay: at(from), duration: at(len), easing: fold, fill: 'both' });
  // 접는 동안에는 크기를 그대로 두고, 비스듬히 눕혀 입체만 드러낸다. 작아지는 것은 날아가면서부터다. 다 접히면 뒤로 살짝 당겼다가 오른쪽 위로 호를 그리며 날아간다
  const cx = r.left + W / 2, cy = r.top + H / 2, dx = innerWidth - cx + 140, dy = -cy - 140, kx = dx * 0.4, ky = dy * 0.06 + 40, N = 48;
  const pose = (x, y, z, tilt, roll, sc) => `translate(${x}px, ${y}px) rotateZ(${z}deg) rotateX(${tilt}deg) rotateY(${roll}deg) scale(${sc})`;
  const keys = [
    { offset: 0, transform: pose(0, 0, 0, 0, 0, 1), easing: fold },
    { offset: on(0.38), transform: pose(0, 0, 0, 0, 0, 1), easing: fold },
    { offset: on(0.52), transform: pose(0, 0, 12, 34, 24, 1), easing: fold },
    { offset: on(0.74), transform: pose(0, 6, 30, 56, 16, 1), easing: 'cubic-bezier(.4, 0, .3, 1)' },
    { offset: on(0.8), transform: pose(-30, 34, 46, 58, 10, 1), easing: 'cubic-bezier(.3, 0, .7, 1)' },
  ];
  for (let k = 1; k <= N; k++) {
    const t = 1 - (1 - k / N) ** 2.4, x = 2 * (1 - t) * t * kx + t * t * dx - 30 * (1 - t) ** 2, y = 2 * (1 - t) * t * ky + t * t * dy + 34 * (1 - t) ** 2;
    const tx = 2 * (1 - 2 * t) * kx + 2 * t * dx, ty = 2 * (1 - 2 * t) * ky + 2 * t * dy, heading = Math.atan2(tx, -ty) * 180 / Math.PI;
    keys.push({ offset: on(0.8) + (1 - on(0.8)) * k / N, transform: pose(x.toFixed(1), y.toFixed(1), heading.toFixed(1), 58, (10 * (1 - t)).toFixed(1), ((1 - t) ** 1.5 + 0.012).toFixed(4)) });
  }
  wrap.animate([{ opacity: 1 }, { opacity: 1, offset: 0.975, easing: 'ease-in' }, { opacity: 0 }], { duration: dur, easing: 'ease-in', fill: 'forwards' });
  const done = () => wrap.remove();
  // 자세의 각 구간은 키프레임마다 따로 가감속을 준다. 전체 시간축은 접히는 조각들의 시작 시각과 어긋나지 않도록 그대로 둔다(전체에 가감속을 씌우면 접기와 자세가 따로 논다)
  return plane.animate(keys, { duration: dur, easing: 'linear', fill: 'forwards' }).finished.then(done, done);
}
/* 삭제: 반으로 접고, 또 반으로 접고, 다섯 번이나 여섯 번을 접어 작은 뭉치가 되면 툭 떨어진다.
   실제 종이처럼 접는다: 종이를 여러 조각(겹)으로 관리하면서, 접을 때마다 모든 겹을 접는 선에서 잘라 한쪽을 선을 축으로 입체로 넘긴다.
   접는 선은 매번 조금 비뚤고 가운데에서 살짝 벗어나 있어서, 겹들이 딱 맞지 않고 가장자리가 어긋나 삐져나온다. 넘어간 면은 인쇄되지 않은 뒷면이다 */
async function paperHalves(fig, f, stub) {
  const svg = fig.querySelector('svg'), r = flatRect(svg), W = r.width, H = r.height;
  const paper = (THEMES[f.color] || THEMES.light).card;
  // 인쇄된 면은 티켓 그림을 한 장의 이미지로 만들어 모든 조각이 함께 쓴다
  const src = URL.createObjectURL(new Blob([svg.outerHTML], { type: 'image/svg+xml;charset=utf-8' }));
  await new Promise(done => { const img = new Image(); img.onload = img.onerror = done; img.src = src; });
  const wrap = document.createElement('div');
  wrap.style.cssText = `position:fixed;z-index:50;pointer-events:none;left:${r.left}px;top:${r.top}px;width:${W}px;height:${H}px;perspective:1200px`;
  const plane = document.createElement('div');
  plane.style.cssText = 'position:absolute;inset:0;transform-style:preserve-3d';
  wrap.appendChild(plane); document.body.appendChild(wrap);
  fig.style.visibility = 'hidden';
  // 보관한 티켓은 위 조각(사진을 붙였으면 맨 위의 조각부터 사진 아래 끝까지)만 그려져 있으므로 그 띠를 종이로 본다
  const y0 = stub ? H * keptTop(f) / PASS.H : 0, y1 = stub ? H * (keptTop(f) + keptHeight(f)) / PASS.H : H, cx0 = W / 2, cy0 = (y0 + y1) / 2;
  const clip = (pts, mirror) => `polygon(${pts.map(([x, y]) => `${(mirror ? W - x : x).toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`;
  // 조각 하나: 앞면(인쇄)과 뒷면(빈 종이)을 등을 맞대어 둔다. M은 종이 위의 자리를 지금 놓인 자리로 옮기는 변환이다
  const make = piece => {
    const el = document.createElement('div');
    // 변환의 기준점은 종이의 왼쪽 위다. 기본값(가운데)으로 두면 접힌 조각이 엉뚱한 자리에 놓인다
    el.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-style:preserve-3d;transform-origin:0 0 0;transform:${piece.M}`;
    el.innerHTML = `<div style="position:absolute;inset:0;backface-visibility:hidden;clip-path:${clip(piece.poly)};background:url(${src}) 0 0 / ${W}px ${H}px no-repeat"></div>` +
      `<div style="position:absolute;inset:0;backface-visibility:hidden;transform:rotateY(180deg);clip-path:${clip(piece.poly, true)};background:linear-gradient(rgba(10, 14, 28, .05), rgba(10, 14, 28, .05)), ${paper}"></div>`;
    piece.el = el; return el;
  };
  const world = (piece, [x, y]) => piece.M.transformPoint(new DOMPoint(x, y, 0));
  let pieces = [{ poly: [[0, y0], [W, y0], [W, y1], [0, y1]], M: new DOMMatrix() }];
  plane.appendChild(make(pieces[0]));
  const bounds = () => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const q of pieces) for (const v of q.poly) { const w = world(q, v); a = Math.min(a, w.x); b = Math.min(b, w.y); c = Math.max(c, w.x); d = Math.max(d, w.y); } return { x: a, y: b, w: c - a, h: d - b }; };
  const count = 5 + (Math.random() < 0.4 ? 1 : 0), any = k => (Math.random() * 2 - 1) * k;
  let shift = [0, 0];
  await new Promise(done => setTimeout(done, 90));
  for (let k = 0; k < count; k++) {
    const B = bounds(), tall = B.h >= B.w, tilt = (2.5 + Math.random() * 3.5) * (Math.random() < 0.5 ? -1 : 1) * Math.PI / 180;
    // 긴 쪽을 반으로 접되, 접는 선이 조금 기울고 한가운데에서 살짝 벗어난다
    const c = { x: B.x + B.w * (tall ? 0.5 : 0.5 + any(0.035)), y: B.y + B.h * (tall ? 0.5 + any(0.035) : 0.5) };
    const d = tall ? { x: Math.cos(tilt), y: Math.sin(tilt) } : { x: Math.sin(tilt), y: Math.cos(tilt) }, way = tall ? -1 : 1;
    const top = Math.max(...pieces.map(q => world(q, q.poly[0]).z)) + 0.3;
    const flap = document.createElement('div');
    flap.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-style:preserve-3d;transform-origin:${c.x}px ${c.y}px ${top}px`;
    const next = [], moved = [];
    for (const q of pieces) {
      // 접는 선의 어느 쪽인지는 놓인 자리에서 따지고, 자르기는 종이 위의 좌표로 한다
      const side = v => { const w = world(q, v); return (d.x * (w.y - c.y) - d.y * (w.x - c.x)) * way; };
      const stay = [], go = [];
      q.poly.forEach((A, i) => {
        const Bp = q.poly[(i + 1) % q.poly.length], sa = side(A), sb = side(Bp);
        (sa > 0 ? go : stay).push(A);
        if ((sa > 0) !== (sb > 0)) { const t = sa / (sa - sb), X = [A[0] + (Bp[0] - A[0]) * t, A[1] + (Bp[1] - A[1]) * t]; go.push(X); stay.push(X); }
      });
      q.el.remove();
      if (stay.length > 2) { const n = { poly: stay, M: q.M }; plane.appendChild(make(n)); next.push(n); }
      if (go.length > 2) { const n = { poly: go, M: q.M }; flap.appendChild(make(n)); next.push(n); moved.push(n); }
    }
    plane.appendChild(flap);
    pieces = next;
    // 넘어가는 쪽이 보는 사람 쪽으로 들리며 반 바퀴 돈다. 축은 지금까지 쌓인 겹 바로 위에 있어서, 넘어간 겹이 맨 위에 얹힌다
    const turn = way * 180, dur = 470 * 0.87 ** k;
    await flap.animate([{ transform: `rotate3d(${d.x}, ${d.y}, 0, 0deg)` }, { transform: `rotate3d(${d.x}, ${d.y}, 0, ${turn}deg)` }], { duration: dur, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'forwards' }).finished;
    const F = new DOMMatrix().translate(c.x, c.y, top).rotateAxisAngle(d.x, d.y, 0, turn).translate(-c.x, -c.y, -top);
    for (const n of moved) { n.M = F.multiply(n.M); n.el.style.transform = n.M; plane.appendChild(n.el); }
    flap.remove();
    // 접힌 뭉치가 늘 가운데에 오도록 조금씩 옮긴다
    const N = bounds(), to = [cx0 - (N.x + N.w / 2), cy0 - (N.y + N.h / 2)];
    plane.animate([{ translate: `${shift[0]}px ${shift[1]}px` }, { translate: `${to[0]}px ${to[1]}px` }], { duration: 260, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' });
    shift = to;
    await new Promise(done => setTimeout(done, 55));
  }
  // 다 접힌 뭉치는 잠깐 멈칫하고 살짝 들썩인 뒤, 중력에 끌리듯 점점 빨라지며 아래로 툭 떨어진다
  const E = bounds();
  plane.style.transformOrigin = `${E.x + E.w / 2}px ${E.y + E.h / 2}px`;
  // 다 접힌 뒤의 멈칫과 들썩임은 느긋하게 두고, 떨어지는 것만 빠르다
  await new Promise(done => setTimeout(done, 160));
  // 실제로 떨어지는 물건처럼: 내려간 거리가 시간의 제곱으로 늘어난다(등가속). 화면 밖까지 0.4초 남짓이다
  const fall = innerHeight - (r.top + cy0) + 180, hop = 180, drop = Math.round(190 + Math.sqrt(fall) * 9), total = hop + drop, keys = [
    { offset: 0, transform: 'translate(0px, 0px) rotate(0deg)', easing: 'cubic-bezier(.3, 0, .4, 1)' },
    { offset: hop / total, transform: 'translate(0px, -9px) rotate(-7deg)' },
  ];
  for (let k = 1; k <= 24; k++) { const t = k / 24; keys.push({ offset: (hop + drop * t) / total, transform: `translate(${(10 * t).toFixed(1)}px, ${(-9 + (fall + 9) * t * t).toFixed(1)}px) rotate(${(-7 + 35 * t).toFixed(1)}deg)` }); }
  // 가속은 키프레임에 이미 담겨 있다. 전체 시간축에 가감속을 더 씌우면 낙하 곡선이 틀어진다
  await plane.animate(keys, { duration: total, easing: 'linear', fill: 'forwards' }).finished.catch(() => {});
  wrap.remove(); URL.revokeObjectURL(src);
}
