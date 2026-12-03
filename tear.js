/* 절취선 긋기. 티켓(.art 안의 위아래 두 조각)이 든 상자에 붙이면, 절취선을 끝에서 끝까지 그었을 때 뜯긴다.
   효과는 방식(style)마다 다르다. 다 긋기 전에 손을 떼면 사그라들고 뜯기지 않는다. */
const Tear = (() => {
  const PAD = 70, LINE_Y = 168, NEED = 0.92;
  // line: 그어진 구간의 선 [심, 빛]. trail: 긋는 동안 손끝에서 나오는 것. hold: 누르고 있는 동안 계속 나오는 양. burst: 다 그었을 때 터지는 것. open: 그은 데까지만 아래 조각이 접혀 처진다
  const STYLES = {
    sparks: { line: ['#FFFFFF', '#FFC94D', '#FFB02E'], trail: { kind: 'spark', n: 4, power: 1.8 }, hold: 3, burst: { kind: 'spark', n: 6, power: 2.6 }, hues: [44, 30, 14, 330, 196] },
    paper: { line: null, trail: { kind: 'bit', n: 2, power: 0.9, size: 1.6 }, hold: 0, burst: { kind: 'bit', n: 2, power: 1.4, size: 2 }, open: true },
    cut: { line: ['#FFFFFF', '#8FE3FF', '#3DB8FF'], trail: { kind: 'dot', n: 1, power: 1.1, size: 1.6 }, hold: 0, burst: { kind: 'dot', n: 2, power: 1.6, size: 1.8 } },
    confetti: { line: ['INK', null, null], trail: null, hold: 0, burst: { kind: 'bit', n: 7, power: 3.4, size: 3.4 }, colors: ['#F2442E', '#FFC800', '#1F6BFF', '#18B368', '#FF4FA0', '#FF8A1F'] },
  };

  function layer(art, r, S, tint, onEnd) {
    const cv = document.createElement('canvas'), dpr = Math.min(3, window.devicePixelRatio || 1), w = r.width + PAD * 2, h = r.height + PAD * 2;
    cv.className = 'spark'; cv.width = w * dpr; cv.height = h * dpr; cv.style.width = `${w}px`; cv.style.height = `${h}px`;
    art.appendChild(cv);
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const st = { r, parts: [], minX: null, maxX: null, tipX: 0, down: true, glow: 1, done: false };
    const pick = a => a[(Math.random() * a.length) | 0];
    st.emit = (x, e) => {
      if (!e) return;
      for (let k = 0; k < e.n; k++) {
        const a = Math.random() * Math.PI * 2, v = (0.6 + Math.random() * 1.6) * e.power;
        const color = e.kind === 'spark' ? null : S.colors ? pick(S.colors) : e.kind === 'dot' ? S.line[1] : pick([tint.card, tint.card, tint.text]);
        st.parts.push({ kind: e.kind, x, y: LINE_Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6 * e.power, life: 1, fade: (e.kind === 'spark' ? 0.018 : 0.011) + Math.random() * 0.02,
          hue: S.hues ? pick(S.hues) : 0, color, size: (e.size || 1) * (0.7 + Math.random() * 0.9), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5 });
      }
    };
    const tick = () => {
      g.clearRect(0, 0, w, h);
      g.save(); g.translate(PAD, PAD);
      if (S.line && st.minX !== null && st.glow > 0) {
        const [core, mid, glow] = S.line.map(c => (c === 'INK' ? tint.text : c));
        g.globalAlpha = st.glow; g.lineCap = 'round';
        if (mid) { g.shadowColor = glow; g.shadowBlur = 14; g.strokeStyle = mid; g.lineWidth = 3.5; g.beginPath(); g.moveTo(st.minX, LINE_Y); g.lineTo(st.maxX, LINE_Y); g.stroke(); }
        g.shadowBlur = mid ? 4 : 0; g.strokeStyle = core; g.lineWidth = mid ? 1.4 : 2;
        g.beginPath(); g.moveTo(st.minX, LINE_Y); g.lineTo(st.maxX, LINE_Y); g.stroke();
        g.shadowBlur = 0; g.globalAlpha = 1;
      }
      if (S.hold && st.down && !st.done && st.minX !== null) st.emit(st.tipX, { ...S.trail, n: S.hold, power: 1.5 });
      for (const q of st.parts) {
        q.x += q.vx; q.y += q.vy; q.vy += q.kind === 'spark' ? 0.09 : 0.14; q.vx *= 0.985; q.life -= q.fade; q.rot += q.vr;
        if (q.life <= 0) continue;
        g.globalAlpha = Math.min(1, q.life * 1.4);
        if (q.kind === 'spark') {
          g.strokeStyle = `hsl(${q.hue}, 100%, ${50 + q.life * 22}%)`; g.lineWidth = q.size; g.lineCap = 'round';
          g.shadowColor = `hsl(${q.hue}, 100%, 55%)`; g.shadowBlur = 6;
          g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * 2.4, q.y - q.vy * 2.4); g.stroke();
        } else if (q.kind === 'dot') {
          g.shadowBlur = 0; g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.size, 0, 7); g.fill();
        } else {
          g.shadowBlur = 0; g.fillStyle = q.color; g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.fillRect(-q.size, -q.size * 0.6, q.size * 2, q.size * 1.2); g.restore();
        }
      }
      g.restore();
      st.parts = st.parts.filter(q => q.life > 0);
      if (!st.down || st.done) st.glow = Math.max(0, st.glow - 0.035);
      if ((st.down && !st.done) || st.parts.length || st.glow > 0) requestAnimationFrame(tick);
      else { cv.remove(); onEnd(st); }
    };
    requestAnimationFrame(tick);
    return st;
  }

  /* o.can(): 지금 그을 수 있는지. o.style(): 방식 이름. o.tint(): 티켓 색 { card, text }. o.done(): 다 그었을 때 */
  function attach(box, o) {
    let cut = null;
    // 그은 데까지만 처진다: 가장자리에서 손끝까지의 조각이 손끝을 축으로 접혀 내려가고, 아직 긋지 않은 쪽은 붙어 있다. 가운데서 시작한 칼집은 가장자리에 닿기 전에는 처지지 않는다
    const bend = (st, w) => {
      const left = st.minX <= w * 0.04, right = st.maxX >= w * 0.96; if (!left && !right) return;
      const art = st.art, hinge = left ? st.maxX : st.minX, len = left ? hinge : w - hinge;
      if (!art.querySelector('.half.flap')) { const flap = art.querySelector('.half.bottom').cloneNode(true); flap.className = 'half flap'; art.insertBefore(flap, art.querySelector('.spark')); }
      st.fromLeft = left; st.ang = (1 + 3.2 * len / w) * (left ? -1 : 1);
      art.classList.toggle('flap-left', left); art.classList.toggle('flap-right', !left);
      art.style.setProperty('--cut', `${hinge.toFixed(1)}px`); art.style.setProperty('--ang', `${st.ang.toFixed(2)}deg`);
    };
    const unbend = art => { art.querySelector('.half.flap')?.remove(); art.classList.remove('flap-left', 'flap-right'); };
    box.addEventListener('pointerdown', e => {
      if (!o.can() || cut) return;
      const art = box.querySelector('.art'), r = art.getBoundingClientRect();
      if (Math.abs(e.clientY - (r.top + LINE_Y)) > 48) return;
      try { box.setPointerCapture(e.pointerId); } catch {}
      const S = STYLES[o.style()] || STYLES.sparks, x = Math.min(Math.max(e.clientX - r.left, 0), r.width);
      cut = layer(art, r, S, o.tint ? o.tint() : { card: '#FFFFFF', text: '#17191C' }, st => { if (cut === st) cut = null; });
      cut.S = S; cut.art = art; cut.ang = 0;
      cut.minX = cut.maxX = cut.tipX = x; cut.emit(x, S.trail && { ...S.trail, n: S.trail.n * 3 });
    });
    box.addEventListener('pointermove', e => {
      if (!cut || !cut.down || cut.done) return;
      const w = cut.r.width, x = Math.min(Math.max(e.clientX - cut.r.left, 0), w);
      cut.tipX = x; cut.minX = Math.min(cut.minX, x); cut.maxX = Math.max(cut.maxX, x);
      cut.emit(x, cut.S.trail);
      if (cut.S.open) bend(cut, w);
    });
    // 다 그었더라도 손을 떼는 순간에 뜯긴다. 끝에 닿았다고 저절로 뜯기지 않는다
    const finish = () => {
      const w = cut.r.width;
      cut.done = true; cut.down = false; cut.minX = 0; cut.maxX = w;
      for (let k = 0; k <= 16; k++) cut.emit(w * k / 16, cut.S.burst);
      cut.art.style.setProperty('--from', '0deg');
      if (cut.ang) {
        // 처져 있던 모습 그대로 통째로 떨어진다. 마지막까지 붙어 있던 쪽이 축이다
        const art = cut.art;
        art.style.setProperty('--ox', cut.fromLeft ? '100%' : '0%'); art.style.setProperty('--rot', `${cut.fromLeft ? -1.4 : 1.4}deg`);
        unbend(art);
        art.style.setProperty('--from', `${cut.ang.toFixed(2)}deg`);
      }
      o.done();
    };
    // 손을 뗐을 때 끝에서 끝까지(폭의 92%) 그어져 있으면 뜯기고, 모자라면 도로 붙는다
    const drop = e => {
      if (!cut || cut.done || !cut.down) return;
      if (e.type === 'pointerup' && cut.maxX - cut.minX >= cut.r.width * NEED) return finish();
      cut.down = false; if (cut.ang) { const art = cut.art; art.style.setProperty('--ang', '0deg'); setTimeout(() => unbend(art), 260); }
    };
    box.addEventListener('pointerup', drop);
    box.addEventListener('pointercancel', drop);
  }
  return { attach, STYLES };
})();
