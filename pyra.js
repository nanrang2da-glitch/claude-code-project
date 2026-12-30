/* 피라밍크스 엔진. U=위 꼭짓점, L=왼쪽 앞, R=오른쪽 앞, B=뒤. 앞면은 초록, 바닥은 노랑. */
(function (root) {
  const { parse, face } = root.Engine || require('./engine.js');
  const a = Math.sqrt(2 / 3), b = Math.SQRT2 / 3, ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const V = { U: [0, 1, 0], L: [-a, -1 / 3, b], R: [a, -1 / 3, b], B: [0, -1 / 3, -2 * b] };
  const FACE = { G: ['U', 'L', 'R'], B: ['U', 'R', 'B'], R: ['U', 'B', 'L'], Y: ['L', 'B', 'R'] }; // 면 색: 꼭짓점 셋
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const mul = (m, v) => m.map(r => dot(r, v)), mm = (p, q) => p.map(r => [0, 1, 2].map(j => r[0] * q[0][j] + r[1] * q[1][j] + r[2] * q[2][j]));
  const mid = ps => [0, 1, 2].map(i => ps.reduce((s, p) => s + p[i], 0) / ps.length);
  function turn(v, deg) { // v 둘레로 회전
    const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), [x, y, z] = v, k = 1 - c;
    return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]];
  }
  // 대문자 = 두 층, 소문자 = 꼭지만, y = 통째로. cut보다 위쪽이 돈다
  function spec(mv) {
    const f = face(mv), inv = mv.endsWith("'") ? -1 : 1;
    if (f === 'y') return { v: V.U, cut: -9, deg: -120 * inv };
    const v = V[f.toUpperCase()]; if (!v) throw new Error('모르는 기호: ' + mv);
    return { v, cut: f === f.toUpperCase() ? 1 / 9 : 5 / 9, deg: -120 * inv };
  }
  const HOME = [];
  for (const [c, vs] of Object.entries(FACE)) {
    const [p, q, r] = vs.map(k => V[k]), at = (i, j) => [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * i / 3 + (r[k] - p[k]) * j / 3);
    for (let i = 0; i < 3; i++) for (let j = 0; i + j < 3; j++) {
      HOME.push([c, [at(i, j), at(i + 1, j), at(i, j + 1)]]);
      if (i + j < 2) HOME.push([c, [at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]]);
    }
  }
  const near = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < .01;
  // 조각 종류: 꼭지 t, 센터(꼭지 아래 조각) c, 엣지 e. 어느 꼭짓점들에 속하는지도 기록
  const info = HOME.map(([c, ps]) => {
    const g = mid(ps), hi = Object.keys(V).filter(k => dot(g, V[k]) > 1 / 9), tip = Object.keys(V).find(k => dot(g, V[k]) > 5 / 9);
    return tip ? { k: 't', v: tip } : hi.length === 2 ? { k: 'e', v: hi.sort().join('') } : { k: 'c', v: hi[0] };
  });
  const HOME_G = HOME.map(([, ps]) => mid(ps));
  class Pyra {
    constructor() { this.n = 'p'; this.cubies = HOME.map(([c], i) => ({ c, i, pos: HOME_G[i], m: ID })); }
    hits(q, s) { return dot(q.pos, s.v) > s.cut; }
    move(mv) {
      const s = spec(mv), r = turn(s.v, s.deg);
      for (const q of this.cubies) if (this.hits(q, s)) { const p = mul(r, q.pos); q.pos = HOME_G.find(g => near(g, p)); q.m = mm(r, q.m); }
      return this;
    }
    run(alg) { parse(alg).forEach(m => this.move(m)); return this; }
    colors() { return HOME_G.map(g => this.cubies.find(q => q.pos === g).c); } // 자리 순서대로 색
    solved() { const c = this.colors(); return [0, 9, 18, 27].every(i => new Set(c.slice(i, i + 9)).size === 1); }
  }
  const cutPoly = s => { const t = (1 - s.cut) * .75; return Object.values(V).filter(p => p !== s.v).map(p => p.map((x, i) => s.v[i] + (x - s.v[i]) * t)); };
  Pyra.prototype.kit = { HOME, info, spec, cutPoly, pitch: -79, SHOW: { all: () => 1, tc: i => i.k !== 'e', low: i => i.k !== 'e' || !i.v.includes('U') } };
  const api = { Pyra, V, HOME, HOME_G, info, spec, turn, mul, mm, dot, mid };
  if (typeof module !== 'undefined') module.exports = api; else root.PyraEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
