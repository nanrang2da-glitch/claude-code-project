/* 메가밍크스 엔진. 한 칸은 72도. U=위, F=앞, R=오른쪽, L=왼쪽, D=앞면과 오른쪽 면 바로 아래 면.
   기본 자세는 회색이 위. w = 흰색이 D 자리에 오게, W = 흰색이 위에 오게 고쳐 잡기 */
(function (root) {
  const { parse, face } = root.Engine || require('./engine.js'), { turn, mul, mm, dot, mid } = root.PyraEngine || require('./pyra.js');
  const ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], q5 = 1 / Math.sqrt(5), H = .8, CUT = .64 * H; // H=중심에서 면까지, CUT=도는 층의 경계
  const ring = (i, up) => { const a = (i * 72 + (up ? 0 : 36)) * Math.PI / 180; return [2 * q5 * Math.sin(a), up ? q5 : -q5, 2 * q5 * Math.cos(a)]; };
  // X0..X4 = 윗줄 다섯 면(X0이 앞, X1이 오른쪽), L0..L4 = 아랫줄 다섯 면(L0은 X0과 X1 사이 아래), T=회색, W=흰색
  const N = { T: [0, 1, 0], W: [0, -1, 0] }; for (let i = 0; i < 5; i++) { N['X' + i] = ring(i, 1); N['L' + i] = ring(i, 0); }
  const POS = { U: N.T, F: N.X0, R: N.X1, L: N.X4, D: N.L0 };
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const meet = (n1, d1, n2, d2, n3, d3) => { const a = cross(n2, n3), b = cross(n3, n1), c = cross(n1, n2), k = dot(n1, a); return [0, 1, 2].map(i => (d1 * a[i] + d2 * b[i] + d3 * c[i]) / k); };
  const HOME = [], info = [];
  for (const f in N) {
    const n = N[f], nb = Object.keys(N).filter(k => k !== f && dot(N[k], n) > .1), e = N[nb[0]], g = cross(n, e);
    nb.sort((p, q) => Math.atan2(dot(N[p], g), dot(N[p], e)) - Math.atan2(dot(N[q], g), dot(N[q], e)));
    const v = nb.map((k, i) => N[nb[(i + 4) % 5]]), P = (a, da, b, db) => meet(n, H, a, da, b, db);
    HOME.push([f, nb.map((k, i) => P(v[i], CUT, N[k], CUT))]); info.push({ k: 'o', v: f, f });
    nb.forEach((k, i) => {
      const a = N[k], p = v[i], x = N[nb[(i + 1) % 5]];
      HOME.push([f, [P(a, H, p, CUT), P(a, H, x, CUT), P(a, CUT, x, CUT), P(a, CUT, p, CUT)]]); info.push({ k: 'e', v: [f, k].sort().join(' '), f });
      HOME.push([f, [P(a, H, p, H), P(a, H, p, CUT), P(a, CUT, p, CUT), P(a, CUT, p, H)]]); info.push({ k: 'v', v: [f, k, nb[(i + 4) % 5]].sort().join(' '), f });
    });
  }
  const HOME_G = HOME.map(([, ps]) => mid(ps)), idOf = p => HOME_G.findIndex(g => p.every((v, i) => Math.abs(v - g[i]) < .01));
  // 두 방향을 두 방향으로 보내는 회전
  function aim(a, b, a2, b2) { const F = (u, v) => { const n = cross(u, v), k = Math.hypot(...n), w = n.map(x => x / k); return [u, cross(w, u), w]; }, p = F(a, b), q = F(a2, b2); return [0, 1, 2].map(i => [0, 1, 2].map(j => q[0][i] * p[0][j] + q[1][i] * p[1][j] + q[2][i] * p[2][j])); }
  const GRIP = { w: aim(N.W, N.X0, N.L0, N.T), W: aim(N.W, N.L0, N.T, N.X0) };
  const steps = mv => (/2'?$/.test(mv) ? 2 : 1) * (mv.endsWith("'") ? -1 : 1);
  function spec(mv) {
    const f = mv[0]; if (f === '@') return { v: N[mv.slice(1).replace("'", '')], cut: CUT, deg: mv.endsWith("'") ? 72 : -72 }; // 검사용: 자리 이름으로 돌리기
    if (f === 'y') return { v: N.T, cut: -9, deg: -72 * steps(mv) };
    if (!POS[f]) throw new Error('모르는 기호: ' + mv);
    return { v: POS[f], cut: CUT, deg: -72 * steps(mv) };
  }
  const TAB = {}; // 자리표: 움직임 → [자리 → 새 자리, 회전]
  function table(mv) {
    if (TAB[mv]) return TAB[mv]; const g = GRIP[mv], s = g ? { v: N.T, cut: -9 } : spec(mv), r = g || turn(s.v, s.deg);
    return TAB[mv] = [HOME_G.map((p, i) => dot(p, s.v) > s.cut ? idOf(mul(r, p)) : i), r];
  }
  class Mega {
    constructor() { this.n = 'm'; this.cubies = HOME.map(([c], i) => ({ c, i, at: i, pos: HOME_G[i], m: ID })); }
    hits(q, s) { return dot(q.pos, s.v) > s.cut; }
    move(mv) { const [to, r] = table(mv); for (const q of this.cubies) if (to[q.at] !== q.at || mv in GRIP || mv[0] === 'y' || info[q.at].k === 'o' && dot(q.pos, spec(mv).v) > .7) { q.at = to[q.at]; q.pos = HOME_G[q.at]; q.m = mm(r, q.m); } return this; }
    run(alg) { parse(alg).forEach(m => this.move(m)); return this; }
    solved() { const c = []; this.cubies.forEach(q => c[q.at] = q.c); return HOME.every((_, i) => i % 11 === 0 || c[i] === c[i - i % 11]); }
  }
  // 단계 순서: 흰 별 1, 흰 모서리 2, L끼리 엣지 3, L-L-X 모서리 4, L-X 엣지 5, L-X-X 모서리 6, X끼리 엣지 7, 윗면 8
  const rank = i => { if (i.k === 'o') return 0; const v = i.v, x = v.match(/X/g) || []; return v.includes('T') ? 8 : v.includes('W') ? (i.k === 'e' ? 1 : 2) : i.k === 'e' ? 3 + 2 * x.length : 2 + 2 * x.length; };
  const SHOW = { all: () => 1, flip: i => rank(i) < 8 || i.k === 'e' && i.f === 'T', edge: i => rank(i) < 8 || i.k === 'e' }; for (let k = 1; k < 8; k++) SHOW['r' + k] = i => rank(i) <= k;
  const COL = { W: '#ffffff', T: '#c3c7cf', L0: '#dc2626', L1: '#15803d', L2: '#7c3aed', L3: '#ffd60a', L4: '#1d4fd8', X0: '#c9a878', X1: '#7dd3fc', X2: '#fb7a12', X3: '#a3e635', X4: '#f9a8d4' };
  const invert = s => parse(s).reverse().map(m => m.endsWith("'") ? m.slice(0, -1) : m + "'").join(' ');
  function cutPoly(s) { // 잘린 면 = 층 경계와 만나는 십각형
    const e = cross(s.v, Math.abs(s.v[1]) < .9 ? [0, 1, 0] : [1, 0, 0]), g = cross(s.v, e), out = [], F = Object.values(N);
    for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) { if (Math.abs(dot(cross(F[i], F[j]), s.v)) < .01) continue; const p = meet(s.v, s.cut, F[i], H, F[j], H); if (F.every(n => dot(n, p) < H + .001)) out.push(p); }
    return out.sort((p, q) => Math.atan2(dot(p, g), dot(p, e)) - Math.atan2(dot(q, g), dot(q, e)));
  }
  Mega.prototype.kit = { HOME, info, spec, cutPoly, invert, SHOW, COL, pitch: -28, off: '#4b4e57' };
  const api = { Mega, HOME, info, N, rank, table, invert, idOf, HOME_G };
  if (typeof module !== 'undefined') module.exports = api; else root.MegaEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
