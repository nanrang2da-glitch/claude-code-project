/* 스큐브 엔진. 꼭짓점을 중심으로 큐브 절반이 돈다. R=오른쪽 앞 위, L=왼쪽 앞 위 모서리. 노랑이 위, 초록이 앞. */
(function (root) {
  const { parse, face } = root.Engine || require('./engine.js'), { turn, mul, mm, dot, mid } = root.PyraEngine || require('./pyra.js');
  const h = .6, ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const AX = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] }, COL = { U: 'Y', D: 'W', F: 'G', B: 'B', R: 'O', L: 'R' };
  const sum = (...vs) => [0, 1, 2].map(i => h * vs.reduce((s, v) => s + v[i], 0));
  const HOME = [], info = []; // 스티커: [색, 꼭짓점들]
  for (const f in AX) {
    const [a, b] = 'UD'.includes(f) ? ['FB', 'RL'] : 'FB'.includes(f) ? ['UD', 'RL'] : ['UD', 'FB'], A = AX[f];
    HOME.push([COL[f], [a[0], b[0], a[1], b[1]].map(k => sum(A, AX[k]))]); info.push({ k: 'c', v: f, f });
    for (const p of a) for (const q of b) {
      HOME.push([COL[f], [sum(A, AX[p], AX[q]), sum(A, AX[p]), sum(A, AX[q])]]);
      info.push({ k: 'v', v: [...'UDFBRL'].filter(k => k === f || k === p || k === q).join(''), f });
    }
  }
  const HOME_G = HOME.map(([, ps]) => mid(ps)), near = (p, q) => p.every((v, i) => Math.abs(v - q[i]) < .01), k3 = 1 / Math.sqrt(3);
  function spec(mv) {
    const f = face(mv), inv = mv.endsWith("'") ? -1 : 1;
    if (f === 'y') return { v: [0, 1, 0], cut: -9, deg: -90 * inv * (mv.endsWith('2') ? 2 : 1) };
    if (f !== 'R' && f !== 'L') throw new Error('모르는 기호: ' + mv);
    return { v: [f === 'R' ? k3 : -k3, k3, k3], cut: 0, deg: -120 * inv };
  }
  // 잘린 면은 육각형: 도는 축과 직각인 모서리 가운데 점 여섯 개
  function cutPoly({ v }) {
    const ps = []; for (const a of 'UD') for (const b of 'FBRL') ps.push(sum(AX[a], AX[b])); for (const a of 'FB') for (const b of 'RL') ps.push(sum(AX[a], AX[b]));
    const on = ps.filter(p => Math.abs(dot(p, v)) < .01), e = on[0], g = [v[1] * e[2] - v[2] * e[1], v[2] * e[0] - v[0] * e[2], v[0] * e[1] - v[1] * e[0]];
    return on.sort((p, q) => Math.atan2(dot(p, g), dot(p, e)) - Math.atan2(dot(q, g), dot(q, e)));
  }
  class Skewb {
    constructor() { this.n = 's'; this.cubies = HOME.map(([c], i) => ({ c, i, pos: HOME_G[i], m: ID })); }
    hits(q, s) { return dot(q.pos, s.v) > s.cut; }
    move(mv) {
      const s = spec(mv), r = turn(s.v, s.deg);
      for (const q of this.cubies) if (this.hits(q, s)) { const p = mul(r, q.pos); q.pos = HOME_G.find(g => near(g, p)); q.m = mm(r, q.m); }
      return this;
    }
    run(alg) { parse(alg).forEach(m => this.move(m)); return this; }
    colors() { return HOME_G.map(g => this.cubies.find(q => q.pos === g).c); }
    see(v, f = v) { return this.cubies.find(q => q.pos === HOME_G[info.findIndex(x => x.v === v && x.f === f)]).c; } // 자리와 면의 색
    solved() { const c = this.colors(); return [0, 5, 10, 15, 20, 25].every(i => new Set(c.slice(i, i + 5)).size === 1); }
  }
  Skewb.prototype.kit = { HOME, info, spec, cutPoly, pitch: -30, SHOW: { all: () => 1, low: i => i.v[0] === 'D', corners: i => i.k === 'v' || i.v === 'D' } };
  const api = { Skewb, HOME, info, h };
  if (typeof module !== 'undefined') module.exports = api; else root.SkewbEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
