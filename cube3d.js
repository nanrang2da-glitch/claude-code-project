/* CSS 3D 큐브와 작은 그림. 라이브러리 없이 동작한다. */
(function () {
  const { Cube, COLORS, parse, spec, rot, mm, mul, tr } = Engine;
  const HEX = { Y: '#ffd93b', W: '#ffffff', G: '#2bb673', B: '#2f7de1', R: '#e23b4e', O: '#ff8a2b', x: '#a3adc2' };
  // 단계마다 봐야 할 색만 남기고 나머지는 회색으로
  // k: 1=센터 2=엣지 3=모서리, h: 원래 자리, e: 바깥 줄 좌표
  const kind = (h, e) => h.filter(v => Math.abs(v) === e).length;
  const MASK = {
    all: () => 1,
    low: (k, h, e) => h[1] === -e || k === 1 && h[1] < e,
    cross: (k, h, e) => k === 1 || k === 2 && h[1] === -e,
    mid: (k, h, e) => h[1] < e || k === 1,
    ycross: (k, h, e, c) => h[1] < e || k < 3 && c === 'Y',
    yellow: (k, h, e, c) => h[1] < e || c === 'Y',
    corners: (k, h, e, c) => h[1] < e || k === 3 || c === 'Y',
    centers: k => k === 1,
    pair: (k, h, e) => k === 1 || k === 2 && h[2] === e && Math.abs(h[0]) === e,
    uf: (k, h, e) => k === 1 || k === 2 && h[2] === e && h[1] === e
  };
  const tint = (n, q, c, mask) => HEX[MASK[mask || 'all'](kind(q.home, n - 1), q.home, n - 1, c) ? c : 'x'];
  const AX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const paint = (cube, q, n, mask) => { // 현재 방향 n에 보이는 색
    const hn = mul(tr(q.m), n).map(v => v + 0), c = COLORS[hn.join()];
    const out = hn.some((v, i) => v && q.home[i] === v * (cube.n - 1));
    return !out ? null : tint(cube.n, q, c, mask);
  };
  const clone = c => { const d = new Cube(c.n); d.cubies = c.cubies.map(q => ({ ...q })); return d; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  class View {
    constructor(box) {
      this.box = box; this.yaw = -32; this.pitch = -28; this.job = 0;
      box.classList.add('cube3d'); box.innerHTML = '<div class="spin"></div>'; this.spin = box.firstChild;
      let d = null;
      box.addEventListener('pointerdown', e => { d = [e.clientX, e.clientY, this.yaw, this.pitch]; box.setPointerCapture(e.pointerId); });
      box.addEventListener('pointermove', e => { if (d) this.look(d[2] + (e.clientX - d[0]) * .5, d[3] - (e.clientY - d[1]) * .5); });
      for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, () => d = null);
    }
    look(y, p = -28) { this.yaw = y; this.pitch = Math.max(-80, Math.min(80, p)); this.spin.style.transform = `rotateX(${this.pitch}deg) rotateY(${this.yaw}deg)`; }
    set(cube, mask) { // 새 상태로 바로 바꾸기
      this.job++; const fresh = !this.cube || this.cube.n !== cube.n || this.mask !== mask || this.key !== cube;
      this.cube = clone(cube); this.mask = mask; this.key = cube;
      if (fresh) this.build(cube.n);
      this.draw();
    }
    build(n) {
      this.box.style.setProperty('--n', n);
      const c0 = this.cube;
      this.els = c0.cubies.map(q => {
        const e = document.createElement('div'); e.className = 'cubie';
        e.innerHTML = AX.map((a, i) => { // 조각 자신의 좌표에서 색칠
          const c = q.home.some((v, k) => a[k] && v === a[k] * (n - 1)) ? COLORS[a.join()] : null;
          return `<i class="f${i}">${c ? `<b style="background:${tint(n, q, c, this.mask)}"></b>` : ''}</i>`;
        }).join('');
        return e;
      });
      this.spin.replaceChildren(...this.els);
    }
    draw(s, deg) {
      const r = s && rot(s.axis, deg);
      this.cube.cubies.forEach((q, i) => {
        const on = s && this.cube.hits(q, s), m = on ? mm(r, q.m) : q.m, p = on ? mul(r, q.pos) : q.pos;
        // y축이 아래로 향하는 CSS 좌표로 변환
        this.els[i].style.transform = `translate3d(calc(var(--s)*${p[0] / 2}),calc(var(--s)*${-p[1] / 2}),calc(var(--s)*${p[2] / 2})) matrix3d(${[m[0][0], -m[1][0], m[2][0], 0, -m[0][1], m[1][1], -m[2][1], 0, m[0][2], -m[1][2], m[2][2], 0, 0, 0, 0, 1].map(v => +v.toFixed(5)).join()})`;
      });
    }
    turn(mv, ms = 450) { // 돌리고 끝나면 true, 중간에 바뀌면 false
      const id = ++this.job, s = spec(mv); if (calm.matches) ms = 0;
      return new Promise(ok => {
        const t0 = performance.now(), tick = t => {
          if (id !== this.job) return ok(false);
          const k = ms ? Math.max(0, Math.min(1, (t - t0) / ms)) : 1, e = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
          if (k < 1) { this.draw(s, s.deg * e); requestAnimationFrame(tick); } else { this.cube.move(mv); this.draw(); ok(true); }
        };
        requestAnimationFrame(tick);
      });
    }
  }

  const poly = (pts, c) => `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" fill="${c}" stroke="#2a3553" stroke-width="2.5" stroke-linejoin="round"/>`;
  function top(cube, mask) { // 위에서 본 그림 + 옆 색 띠
    const n = cube.n, w = 72 / n, o = 14; let s = '<rect x="11" y="11" width="78" height="78" rx="6" fill="#2a3553"/>';
    for (const q of cube.cubies) if (q.pos[1] === n - 1) {
      const x = o + (q.pos[0] + n - 1) / 2 * w, y = o + (q.pos[2] + n - 1) / 2 * w;
      s += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${w - 3}" rx="3" fill="${paint(cube, q, [0, 1, 0], mask)}"/>`;
      const bar = (nn, X, Y, W, H) => { const c = paint(cube, q, nn, mask); if (c) s += `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="2.5" fill="${c}" stroke="#2a3553" stroke-width="1.5"/>`; };
      if (q.pos[2] === n - 1) bar([0, 0, 1], x + 2, 90, w - 4, 8);
      if (q.pos[2] === 1 - n) bar([0, 0, -1], x + 2, 2, w - 4, 8);
      if (q.pos[0] === n - 1) bar([1, 0, 0], 90, y + 2, 8, w - 4);
      if (q.pos[0] === 1 - n) bar([-1, 0, 0], 2, y + 2, 8, w - 4);
    }
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;
  }
  function iso(cube, mask, left) { // 비스듬히 본 그림. left면 왼쪽 면이 보인다
    const n = cube.n, k = 1 / n, sd = left ? -1 : 1; let s = '';
    const pr = (x, y, z) => [50 + x * 27 - z * sd * 19, 50 - y * 26 + x * sd * 8 + z * 13];
    for (const q of cube.cubies) for (const nn of [[0, 1, 0], [0, 0, 1], [sd, 0, 0]]) {
      const c = paint(cube, q, nn, mask); if (!c || q.pos.findIndex((v, i) => nn[i] && v === nn[i] * (n - 1)) < 0) continue;
      const a = nn.findIndex(v => v), [u, v] = [0, 1, 2].filter(i => i !== a);
      s += poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = [0, 0, 0]; p[a] = nn[a]; p[u] = (q.pos[u] + i) * k; p[v] = (q.pos[v] + j) * k; return pr(...p); }), c);
    }
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;
  }
  window.Cube3D = { View, top, iso, HEX };
})();
