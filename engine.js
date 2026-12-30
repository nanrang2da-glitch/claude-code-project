/* NxN 큐브 엔진. x=오른쪽, y=위, z=앞. 노랑이 위, 흰색이 아래, 초록이 앞인 상태가 기본. */
(function (root) {
  const COLORS = { '0,1,0': 'Y', '0,-1,0': 'W', '0,0,1': 'G', '0,0,-1': 'B', '1,0,0': 'O', '-1,0,0': 'R' };
  const FACES = { R: [0, 1, -1], L: [0, -1, 1], U: [1, 1, -1], D: [1, -1, 1], F: [2, 1, -1], B: [2, -1, 1] }; // 축, 쪽, 시계방향 부호
  const ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const mul = (m, v) => m.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  const mm = (a, b) => a.map((_, i) => [0, 1, 2].map(j => a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]));
  const tr = m => m[0].map((_, i) => m.map(r => r[i]));
  function rot(axis, deg) {
    const t = deg * Math.PI / 180, q = deg % 90 === 0;
    const c = q ? Math.round(Math.cos(t)) : Math.cos(t), s = q ? Math.round(Math.sin(t)) : Math.sin(t);
    return [[[1, 0, 0], [0, c, -s], [0, s, c]], [[c, 0, s], [0, 1, 0], [-s, 0, c]], [[c, -s, 0], [s, c, 0], [0, 0, 1]]][axis];
  }
  const parse = s => (s || '').trim().split(/\s+/).filter(Boolean);
  const invMove = m => m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0, -1) : m + "'";
  const face = m => m.replace(/^\d/, '')[0];
  const invert = s => parse(s).reverse().map(invMove).join(' ');
  // Rw = 바깥 두 줄, 3Rw = 바깥 세 줄, 2R = 안쪽 둘째 줄만. side 0 = 큐브 전체, deep = 함께 도는 줄 수
  function spec(move) {
    const f = face(move), k = +(move.match(/^\d/) || [0])[0], w = move.includes('w'), n = move.endsWith('2') ? 2 : 1, inv = move.endsWith("'") ? -1 : 1;
    if (f === 'y') return { axis: 1, side: 0, deg: -90 * n * inv };
    if (f === 'x') return { axis: 0, side: 0, deg: -90 * n * inv };
    if (f === 'z') return { axis: 2, side: 0, deg: -90 * n * inv };
    if (!FACES[f]) throw new Error('모르는 기호: ' + move);
    const [axis, side, sg] = FACES[f];
    return { axis, side, deg: 90 * sg * n * inv, deep: k || (w ? 2 : 1), only: k > 0 && !w };
  }
  class Cube {
    constructor(n) {
      this.n = n; this.cubies = [];
      const r = [...Array(n)].map((_, i) => 2 * i - (n - 1));
      for (const x of r) for (const y of r) for (const z of r)
        if ([x, y, z].some(v => Math.abs(v) === n - 1)) this.cubies.push({ home: [x, y, z], pos: [x, y, z], m: ID });
    }
    hits(c, s) {
      if (s.side === 0) return true;
      const v = c.pos[s.axis] * s.side, edge = this.n + 1 - 2 * s.deep;
      return s.only ? v === edge : v >= edge;
    }
    move(mv) {
      const s = spec(mv), r = rot(s.axis, s.deg);
      for (const c of this.cubies) if (this.hits(c, s)) { c.pos = mul(r, c.pos); c.m = mm(r, c.m); }
      return this;
    }
    run(alg) { parse(alg).forEach(m => this.move(m)); return this; }
    at(p) { return this.cubies.find(c => c.pos.join() === p.join()); }
    color(p, n) { return COLORS[mul(tr(this.at(p).m), n).map(v => v + 0).join()]; }
    face(n) { // 한 면의 색을 모두
      const a = n.findIndex(v => v), k = n[a] * (this.n - 1);
      return this.cubies.filter(c => c.pos[a] === k).map(c => this.color(c.pos, n));
    }
    solved() { return Object.keys(COLORS).every(k => new Set(this.face(k.split(',').map(Number))).size === 1); }
  }
  const api = { Cube, COLORS, parse, face, invert, spec, rot, mm, mul, tr };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
