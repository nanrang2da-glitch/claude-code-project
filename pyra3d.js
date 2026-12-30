/* 피라밍크스 3D 그림. 볼록한 두 덩어리(도는 쪽, 가만히 있는 쪽)를 뒤에서부터 SVG로 그린다. */
(function () {
  const { Pyra, V, HOME, info, spec, turn, mul, mm, dot, mid } = PyraEngine, { parse } = Engine;
  const HEX = { ...Cube3D.HEX }, DARK = '#15161a', EYE = 7;
  const SHOW = { all: () => 1, tc: i => i.k !== 'e', low: i => i.k !== 'e' || !i.v.includes('U') };
  const lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], sub = (p, q) => p.map((v, i) => v - q[i]);
  function camera(yaw, pitch) {
    const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), C = Math.cos(b), S = Math.sin(b);
    return mm([[1, 0, 0], [0, C, S], [0, -S, C]], [[c, 0, s], [0, 1, 0], [-s, 0, c]]);
  }
  function paint(st, mask, yaw, pitch, s, deg) {
    const cam = camera(yaw, pitch), spin = s && mm(cam, turn(s.v, deg)), out = { still: '', move: '' };
    const flat = ps => ps.map(([x, y, z]) => { const k = 52 * EYE / (EYE - z); return (50 + x * k).toFixed(2) + ',' + (50 - y * k).toFixed(2); }).join(' ');
    const seen = (n, p) => dot(n, sub([0, 0, EYE], p)) > 0;
    const poly = (ps, c, w) => `<polygon points="${flat(ps)}" fill="${c}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
    const parts = { still: [cam, 1], move: [spin, -1] };
    for (const key of s ? ['still', 'move'] : ['still']) if (s && s.cut > -1) { // 잘린 면
      const [M, sg] = parts[key], t = (1 - s.cut) * .75, ps = Object.values(V).filter(p => p !== s.v).map(p => mul(M, lerp(s.v, p, t))), n = mul(M, s.v).map(v => v * sg);
      if (seen(n, ps[0])) out[key] += poly(ps, '#2b2d33', .5);
    }
    for (const q of st.cubies) {
      const on = s && st.hits(q, s), M = mm(on ? spin : cam, q.m), ps = HOME[q.i][1].map(p => mul(M, p)), g = mid(ps);
      let n = cross(sub(ps[1], ps[0]), sub(ps[2], ps[0])); const o = mul(on ? spin : cam, [0, 0, 0]); if (dot(n, sub(g, o)) < 0) n = n.map(v => -v);
      if (!seen(n, g)) continue;
      out[on ? 'move' : 'still'] += poly(ps, DARK, .6) + poly(ps.map(p => lerp(p, g, .2)), HEX[SHOW[mask || 'all'](info[q.i]) ? q.c : 'x'], 1.6);
    }
    const front = s && dot(mul(cam, s.v), [0, 0, EYE]) > s.cut; // 눈이 도는 쪽에 있으면 도는 쪽을 나중에
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${front ? out.still + out.move : out.move + out.still}</svg>`;
  }
  const clone = c => { const d = new Pyra(); d.cubies = c.cubies.map(q => ({ ...q })); return d; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  class PyraView {
    constructor(box) {
      this.box = box; this.yaw = 0; this.pitch = -79; this.job = 0; box.classList.add('cube3d', 'pyra');
      let d = null;
      box.addEventListener('pointerdown', e => { d = [e.clientX, e.clientY, this.yaw, this.pitch]; box.setPointerCapture(e.pointerId); });
      box.addEventListener('pointermove', e => { if (d) this.look(d[2] + (e.clientX - d[0]) * .5, d[3] - (e.clientY - d[1]) * .5); });
      for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, () => d = null);
    }
    look(y, p = -79) { this.yaw = y; this.pitch = Math.max(-88, Math.min(80, p === -28 ? -79 : p)); this.draw(this.s, this.deg); }
    set(c, mask) { this.job++; this.cube = clone(c); this.mask = mask; this.draw(); }
    draw(s, deg) { this.s = s; this.deg = deg; if (this.cube) this.box.innerHTML = paint(this.cube, this.mask, this.yaw, this.pitch, s, deg); }
    turn(mv, ms = 450) {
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
  window.Pyra3D = { PyraView, pic: (c, mask) => paint(c, mask, 0, -81).replace('0 0 100 100', '3 -1 94 78'), logo: () => paint(new Pyra(), 'all', -48, -26) };
})();
