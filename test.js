// node test.js : 앱에 적힌 규칙만으로 무작위 큐브를 끝까지 풀어 본다.
const { Cube, parse, invert } = require('./engine.js'), { COURSES, FORMULAS, WORDS, expand } = require('./data.js');
const A = k => expand('[' + k + ']'), Y4 = ['', 'U', 'U2', "U'"], y4 = ['', 'y', 'y2', "y'"];
const fail = m => { throw new Error(m); };
const U = [0, 1, 0], D = [0, -1, 0], F = [0, 0, 1], B = [0, 0, -1], R = [1, 0, 0], L = [-1, 0, 0];
const P = (n, x, y, z) => [x, y, z].map(v => v * (n - 1));
const clone = c => { const d = new Cube(c.n); d.cubies = c.cubies.map(q => ({ ...q })); return d; };
const scramble = n => { const m = 'RLUDFB', s = []; for (let i = 0; i < 40; i++) s.push(m[Math.random() * 6 | 0] + ['', "'", '2'][Math.random() * 3 | 0]); return s.join(' '); };
const log = {};
// 조건이 맞을 때까지 윗줄·큐브를 돌린다
function seek(c, turns, ok) { for (const t of turns) { const d = clone(c).run(t); if (ok(d)) { c.run(t); return true; } } return false; }
const both = y4.flatMap(y => Y4.map(u => y + ' ' + u));
const home = (c, n) => c.cubies.find(q => q.home.join() === n.join());
const inPlace = (c, q) => { // 큐브를 통째로 돌려도 되도록 상대 위치로 비교
  const ref = c.ref(); return parse(ref).length >= 0 && (() => { const s = new Cube(c.n).run(ref); const w = home(s, q.home); return w.pos.join() === q.pos.join() && w.m.join() === q.m.join(); })();
};
Cube.prototype.ref = function () { // 기준 큐브 방향 (3x3: 가운데, 2x2: 바닥 첫 조각)
  const q = this.n === 3 ? home(this, [2, 0, 0]) : home(this, [-1, -1, -1]);
  return y4.find(y => home(new Cube(this.n).run(y), q.home).pos.join() === q.pos.join()) || '';
};
function corners(c) {
  const n = c.n, slot = P(n, 1, -1, 1), up = P(n, 1, 1, 1);
  const bots = c.cubies.filter(q => q.home[1] < 0 && q.home.filter(v => v).length === 3).map(q => q.home);
  for (const h of bots) {
    const q = () => home(c, h); let g = 0;
    while (!inPlace(c, q())) {
      if (g++ > 5) fail('흰 모서리');
      const goal = d => home(new Cube(n).run(d.ref()), h).pos.join() === slot.join();
      if (q().pos[1] < 0) { // 바닥에 낀 조각
        seek(c, y4, d => home(d, h).pos.join() === slot.join());
        if (goal(c)) { let k = 0; while (!inPlace(c, q()) && k++ < 2) c.run(A('T1') + ' ' + A('T1')); if (!inPlace(c, q())) fail('비틀린 모서리'); }
        else c.run(A('T1'));
        continue;
      }
      seek(c, both, d => goal(d) && home(d, h).pos.join() === up.join()) || fail('모서리 찾기');
      const i = c.color(up, R) === 'W' ? 0 : c.color(up, F) === 'W' ? 1 : 2;
      c.run(expand(COURSES[2].steps[0].cases[i].alg));
      if (!inPlace(c, q())) fail('모서리 넣기 ' + i);
    }
  }
}
const ycount = c => [[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([x, z]) => c.color(P(c.n, x, 1, z), U) === 'Y').length;
function suneOK(d) { const p = P(d.n, -1, 1, 1), k = ycount(d); return d.color(p, k === 1 ? U : k === 0 ? L : F) === 'Y'; }
function yellow(c) { let g = 0; while (ycount(c) < 4) { if (g++ > 2) fail('노란 면 3번 초과'); seek(c, y4, suneOK) || fail('노란 면 모양'); c.run(A('S')); } }
const pair = (c, n, a, b) => c.color(P(c.n, ...a), n) === c.color(P(c.n, ...b), n);
const twinL = c => pair(c, L, [-1, 1, 1], [-1, 1, -1]);
const allTwins = c => y4.every(y => twinL(clone(c).run(y)));
function twins(c) { let g = 0; while (!allTwins(c)) { if (g++ > 1) fail('쌍둥이 2번 초과'); seek(c, y4, twinL); c.run(A('J')); } }
function solve2(s) {
  const c = new Cube(2).run(s);
  // 기준 조각을 바닥에: 흰색이 바닥을 보도록 통째로 돌린다
  const q = () => home(c, [-1, -1, -1]), T = ['', 'x', "x'", 'x2', 'y x', "y' x"].flatMap(a => y4.map(b => a + ' ' + b));
  seek(c, T, d => home(d, [-1, -1, -1]).pos.join() === '-1,-1,-1' && d.color([-1, -1, -1], D) === 'W') || fail('시작');
  corners(c); yellow(c); twins(c);
  seek(c, Y4, d => d.solved()) || fail('2x2 끝');
}
function daisy(c) {
  const cs = COURSES[3].steps[0].cases, E = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const cnt = d => E.filter(([x, z]) => d.color(P(3, x, 1, z), U) === 'W').length;
  let g = 0;
  while (cnt(c) < 4) { // 앱의 다섯 경우 중 꽃잎이 하나 느는 것을 고른다
    if (g++ > 4) fail('데이지'); const k = cnt(c);
    if (!cs.some(x => both.some(t => { const d = clone(c).run(t + ' ' + x.alg); if (cnt(d) > k) { c.run(t + ' ' + x.alg); return 1; } }))) fail('데이지 모양');
  }
}
const solve3 = s => finish(new Cube(3).run(s), log);
function finish(c, log) { // c.big 이 있으면 4x4·5x5도 같이 돌린다
  daisy(c);
  for (const y of y4) { c.run('y'); seek(c, Y4, d => d.color(P(3, 0, 1, 1), U) === 'W' && d.color(P(3, 0, 1, 1), F) === d.color(P(3, 0, 0, 1), F)) || fail('십자'); c.run('F2'); }
  corners(c);
  let g = 0; const [r, l] = COURSES[3].steps[3].cases.map(x => expand(x.alg));
  const mids = () => c.cubies.filter(q => q.home[1] === 0 && q.home.filter(v => v).length === 2);
  while (mids().some(q => !inPlace(c, q))) {
    if (g++ > 12) fail('가운데 층');
    const cc = (d, n) => d.color(n.map(v => v * 2), n), e = P(3, 0, 1, 1);
    if (seek(c, both, d => d.color(e, F) === cc(d, F) && [cc(d, R), cc(d, L)].includes(d.color(e, U)))) c.run(c.color(e, U) === cc(c, R) ? r : l);
    else { seek(c, y4, d => !inPlace(d, d.at([2, 0, 2]))) || fail('가운데 꺼내기'); c.run(r); }
  }
  const up = d => [[0, -1], [-1, 0], [0, 1], [1, 0]].map(([x, z]) => +(d.color(P(3, x, 1, z), U) === 'Y')).join('');
  const w = COURSES[3].steps[4].cases.map(x => expand(x.alg)), k0 = up(c);
  if ([...k0].filter(v => v === '1').length % 2) { // 특수 상황 1
    seek(c, y4, d => up(d)[2] === '0'); c.special(A('Q')); if ([...up(c)].filter(v => v === '1').length % 2) fail('특수 상황 1');
  }
  const k = up(c);
  if (k !== '1111') { if (k === '0000') c.run(w[2]); else if (seek(c, y4, d => up(d) === '0101')) c.run(w[0]); else { seek(c, y4, d => up(d) === '1100') || fail('ㄱ자'); c.run(w[1]); } }
  if (up(c) !== '1111') fail('노란 십자');
  yellow(c); twins(c);
  seek(c, Y4, d => d.color(P(3, 1, 1, 1), F) === d.color(P(3, 1, 0, 1), F)) || fail('윗줄 맞추기');
  g = 0; const e = expand(COURSES[3].steps[7].cases[0].alg); let none = 0;
  const okFaces = d => y4.filter(y => { const q = clone(d).run(y); return q.color(P(3, 0, 1, -1), B) === q.color(P(3, 0, 0, -1), B); }).length;
  while (!c.solved()) {
    if (g++ > 5) fail('마지막 단계 초과'); const m = okFaces(c);
    if (c.special && (m === 2 || m === 0 && none++)) { c.special(A('V')); none = 0; seek(c, Y4, d => d.color(P(3, 1, 1, 1), F) === d.color(P(3, 1, 0, 1), F)); continue; }
    seek(c, y4, d => d.color(P(3, 0, 1, -1), B) === d.color(P(3, 0, 0, -1), B)); c.run(e);
  }
  if (!c.special && g > 3) fail('마지막 3번 초과');
  log[g] = (log[g] || 0) + 1;
}

/* 4x4, 5x5 */
const AX = [U, D, F, B, R, L], ROT = ['', 'x', 'x2', "x'", 'z', "z'"].flatMap(a => y4.map(b => a + ' ' + b));
const kind = (n, p) => p.filter(v => Math.abs(v) === n - 1).length, on = (n, p, N) => N.reduce((s, v, i) => s + v * p[i], 0) === n - 1;
const cells = n => new Cube(n).cubies.map(q => q.pos), CELL = { 4: cells(4), 5: cells(5) };
const cen = (c, N) => CELL[c.n].filter(p => kind(c.n, p) === 1 && on(c.n, p, N));
// 점수: 5x5는 십자 칸을 모퉁이보다 먼저
const score = (c, N, col) => cen(c, N).reduce((s, p) => s + (c.color(p, N) === col ? (p.includes(0) ? 10 : 1) : 0), 0);
const full = n => n === 4 ? 4 : 54; // 5x5: 한가운데(10) + 십자 40 + 모퉁이 4
const doneFace = (c, N) => { const s = new Set(cen(c, N).map(p => c.color(p, N))); return s.size === 1 && [...s][0]; };
function center(c, col, done, hold) {
  const [swap, one] = COURSES[4].steps[0].cases.map(x => expand(x.alg)), F4 = ['', 'F', 'F2', "F'"]; let g = 0;
  hold(c) || fail('센터 잡기 ' + col);
  const free = d => { const k = doneFace(d, F); return !(k && done.includes(k)); };
  while (score(c, U, col) < full(c.n)) {
    if (g++ > 40) fail('센터 ' + col); const s0 = score(c, U, col); let best = null, gain = 0;
    for (const y of y4) { const b = clone(c).run(y); if (!free(b) || !score(b, F, col)) continue;
      for (const u of Y4) for (const f of F4) for (const [a, w] of [[swap, 0], [one, .5]]) { const t = [y, u, f, a].join(' '), v = score(clone(c).run(t), U, col) - s0 - w; if (v > gain) { gain = v; best = t; } } }
    if (best) { c.run(best); continue; }
    // 바닥 면에 있으면 앞면으로 먼저 옮긴다
    let ok = 0;
    for (const y of y4) { if (ok) break; const b = clone(c).run(y + ' x2'); if (!free(b)) continue; const f0 = score(b, F, col);
      for (const u of Y4) for (const f of F4) { const t = [u, f, swap].join(' '), d = clone(b).run(t); if (!ok && score(d, F, col) > f0 && (score(b, U, col) - score(d, U, col)) > 0) { c.run(y + ' x2 ' + t + ' x2'); ok = 1; } } }
    if (!ok) fail('센터 막힘 ' + col);
  }
}
const SIDE = { Y: U, W: D, G: F, B: B, O: R, R: L }, key = v => v.join();
function centers(c) {
  const mid = d => N => c.n === 5 ? d.color(N.map(v => v * 4), N) : null;
  const done = [];
  for (const col of 'WYGOBR') {
    // 맞춰야 할 면을 위로: 이미 끝난 색과의 위치가 정답과 같은 방향을 고른다
    const hold = d => { const r = ROT.filter(r => { const b = clone(d).run(r), std = ROT.find(q => { const s = new Cube(c.n).run(q); return s.color(cen(s, U)[0], U) === col && done.every(k => AX.some(N => doneFace(s, N) === k && doneFace(b, N) === k)); }); return std !== undefined && (c.n === 4 || mid(b)(U) === col); })[0]; if (r === undefined) return false; d.run(r); return true; };
    center(c, col, done, hold); done.push(col);
    for (const k of done) if (!AX.some(N => doneFace(c, N) === k)) fail('끝난 센터가 흩어짐 ' + k);
  }
}
// 엣지 자리: 두 면으로 표시
const slots = []; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (key(AX[i]) !== key(AX[j].map(v => -v + 0))) slots.push([AX[i], AX[j]]);
const eCells = (c, [M, N]) => CELL[c.n].filter(p => kind(c.n, p) === 2 && on(c.n, p, M) && on(c.n, p, N));
const paired = (c, s) => new Set(eCells(c, s).map(p => c.color(p, s[0]) + c.color(p, s[1]))).size === 1;
const nPaired = c => slots.filter(s => paired(c, s)).length;
const FL = [F, L], FR = [F, R], at = (c, s, y) => { const p = eCells(c, s).find(p => p[1] === y); return c.color(p, s[0]) + c.color(p, s[1]); };
const BRING = (() => { const T = ['U', 'D', 'B'].flatMap(m => [m, m + '2', m + "'"]), R3 = ['', 'R', 'R2', "R'"]; return [...R3, ...T.flatMap(a => R3.map(r => a + ' ' + r)), ...T.flatMap(a => T.filter(b => b[0] !== a[0]).flatMap(b => R3.map(r => a + ' ' + b + ' ' + r)))]; })();
const flip2 = s => s[1] + s[0];
function edges(c) {
  const n = c.n, hi = n - 3, [pairA] = COURSES[4].steps[2].cases.map(x => expand(x.alg)), K = A('K'); let g = 0;
  const bring = ok => { for (const t of BRING) { const d = clone(c).run(t); if (ok(d)) { c.run(t); return true; } } return false; };
  while (nPaired(c) < 12) {
    if (g++ > 60) fail('엣지'); const before = nPaired(c);
    if (n === 4) {
      seek(c, ROT, d => !paired(d, FL)) || fail('엣지 잡기'); const w = at(c, FL, 1);
      bring(d => at(d, FR, 1) === w || flip2(at(d, FR, -1)) === w) || fail('짝 데려오기');
      if (at(c, FR, 1) !== w) c.run(K);
      if (at(c, FR, 1) !== w) fail('높이 맞추기'); c.run(pairA);
      if (nPaired(c) <= before) fail('짝짓기'); continue;
    }
    if (before === 11) { seek(c, ROT, d => !paired(d, [U, F])); c.run(A('Q5')); if (nPaired(c) < 12) fail('마지막 엣지'); continue; }
    if (!(c.now && !paired(c, FL))) seek(c, ROT, d => !paired(d, FL)); c.now = 1;
    let k = 0;
    while (!paired(c, FL)) { // 한 엣지를 끝까지
      if (k++ > 8) fail('엣지 하나'); const m = at(c, FL, 0);
      if (at(c, FL, hi) === m) { c.run('z2 y'); if (at(c, FL, -hi) !== at(c, FL, 0)) fail('뒤집어 잡기'); }
      const w = at(c, FL, 0);
      if (bring(d => at(d, FL, 0) === w && (at(d, FR, -hi) === w || flip2(at(d, FR, hi)) === w))) { if (at(c, FR, -hi) !== w) c.run(K); if (at(c, FR, -hi) !== w) fail('날개 높이'); c.run(pairA); if (at(c, FL, hi) !== w) fail('날개 붙이기'); }
      else { if (nPaired(c) === 11) break; if (flip2(at(c, FL, -hi)) === w) c.run('z2 y'); bring(d => !paired(d, FR)) || fail('다른 엣지'); c.run(pairA); }
    }
    if (nPaired(c) < before) fail('다 된 엣지가 흩어짐');
  }
}
function shrink(big) { // 큰 큐브를 3x3으로 읽기
  const n = big.n, h = n % 2 ? 0 : 1, c = new Cube(3), RM = ROT.map(r => new Cube(3).run(r).at([2, 2, 2]) && new Cube(3).run(r).cubies[0].m);
  const cols = q => AX.filter(N => on(3, q.home, N)), code = N => new Cube(3).color(N.map(v => v * 2), N);
  c.cubies = new Cube(3).cubies.map(({ pos }) => {
    const Ns = AX.filter(N => on(3, pos, N)), see = Ns.map(N => big.color(pos.map(v => v ? v / 2 * (n - 1) : h), N));
    const hq = new Cube(3).cubies.find(q => cols(q).map(code).sort().join() === [...see].sort().join()) || fail('조각 읽기 ' + see);
    const m = RM.find(m => Ns.every((N, i) => key(m.map(r => r[0] * N0(see[i])[0] + r[1] * N0(see[i])[1] + r[2] * N0(see[i])[2] + 0)) === key(N))) || fail('조각 방향');
    return { home: hq.home, pos, m };
  });
  return c;
}
const N0 = col => SIDE[col];
function solveBig(n, s) {
  const big = new Cube(n).run(s); centers(big); edges(big);
  for (const k of 'WYGOBR') if (!AX.some(N => doneFace(big, N) === k)) fail('엣지 뒤 센터');
  seek(big, ROT, d => doneFace(d, U) === 'Y') || fail('노란색 위');
  const c = shrink(big), run = c.run.bind(c);
  c.run = a => { big.run(a); return run(a); };
  c.special = a => { if (n === 5) fail('5x5에 특수 상황'); big.run(a); seek(big, ROT, d => doneFace(d, U) === 'Y'); c.cubies = shrink(big).cubies; special[a.startsWith('2R') ? 2 : 1]++; };
  finish(c, logBig[n]); if (!big.solved()) fail('끝');
}
const special = { 1: 0, 2: 0 }, logBig = { 4: {}, 5: {} };
const scrambleBig = n => { const f = ['R', 'L', 'U', 'D', 'F', 'B'], s = []; for (let i = 0; i < 70; i++) s.push(f[Math.random() * 6 | 0] + (Math.random() < .5 ? 'w' : '') + ['', "'", '2'][Math.random() * 3 | 0]); return s.join(' '); };
Object.values(FORMULAS).forEach(f => parse(expand(f.alg)).forEach(m => WORDS[m] || fail('공식 말 없음 ' + m)));
Object.values(COURSES).forEach(k => k.steps.forEach(s => s.cases.forEach(x => parse(expand(x.alg)).forEach(m => WORDS[m] || fail('공식 말 없음 ' + m)))));
/* 피라밍크스 */
const { Pyra, info, HOME } = require('./pyra.js');
function solveP(s) {
  const c = new Pyra().run(s), T3 = ['', 'U', "U'"], y3 = ['', 'y', "y'"];
  const at = (col, kind, v) => info.findIndex((x, i) => HOME[i][0] === col && x.k === kind && x.v === v); // 면, 종류, 자리
  const see = (d, ...a) => d.colors()[at(...a)], cp = d => { const e = new Pyra(); e.cubies = d.cubies.map(q => ({ ...q })); return e; };
  const pick = (ts, ok) => { for (const t of ts) { const d = cp(c).run(t); if (ok(d)) { c.run(t); return true; } } return false; };
  const cs = i => COURSES.p.steps[i].cases.map(x => expand(x.alg));
  for (const v of 'ULRB') pick(['', v.toLowerCase(), v.toLowerCase() + "'"], d => { const k = d.colors(); return info.every((x, i) => x.k !== 't' || x.v !== v || k[i] === k[at(HOME[i][0], 'c', v)]); }) || fail('꼭지');
  for (const v of 'LRB') pick(['', v, v + "'"], d => see(d, 'Y', 'c', v) === 'Y') || fail('바닥 꼭짓점');
  const lowOK = d => see(d, 'G', 'e', 'LR') === see(d, 'G', 'c', 'R') && see(d, 'Y', 'e', 'LR') === 'Y'; let g = 0;
  while (y3.some(y => !lowOK(cp(c).run(y)))) {
    if (g++ > 8) fail('바닥 엣지'); const front = d => see(d, 'G', 'c', 'R'), [r, l] = cs(2), ways = y3.flatMap(y => T3.map(u => y + ' ' + u));
    if (pick(ways, d => see(d, 'G', 'e', 'LU') === front(d) && see(d, 'R', 'e', 'LU') === 'Y')) c.run(r);
    else if (pick(ways, d => see(d, 'G', 'e', 'RU') === front(d) && see(d, 'B', 'e', 'RU') === 'Y')) c.run(l);
    else { pick(y3, d => !lowOK(d)); c.run(r); continue; }
    if (!lowOK(c)) fail('바닥 엣지 넣기');
  }
  pick(T3, d => see(d, 'G', 'c', 'U') === see(d, 'G', 'c', 'R')) || fail('위 꼭짓점');
  const place = d => [see(d, 'G', 'e', 'LU'), see(d, 'R', 'e', 'LU')].sort().join() === [see(d, 'G', 'c', 'L'), see(d, 'R', 'c', 'L')].sort().join();
  g = 0; while (!place(c)) { if (g++ > 1) fail('삼각 돌리기 2번 초과'); c.run(cs(3)[0]); }
  if (!c.solved()) { pick(y3, d => see(d, 'B', 'e', 'BU') === see(d, 'B', 'c', 'U')) || fail('뒤집힌 수'); c.run(cs(4)[0]); }
  if (!c.solved()) fail('끝');
}
const scrambleS = () => Array.from({ length: 40 }, () => ['', 'y', 'y2', "y'"][Math.random() * 4 | 0] + ' ' + 'RL'[Math.random() * 2 | 0] + (Math.random() < .5 ? "'" : '')).join(' ');
const scrambleP = () => Array.from({ length: 30 }, () => 'ULRBulrb'[Math.random() * 8 | 0] + (Math.random() < .5 ? "'" : '')).join(' ');

/* 스큐브: 색은 상대적으로만 본다(흰 센터를 바닥에 두고 시작) */
const { Skewb } = require('./skewb.js');
function solveS(s) {
  const c = new Skewb().run(s), y4 = ['', 'y', 'y2', "y'"], cs = i => COURSES.s.steps[i].cases, A = expand('[SA]');
  const cp = d => { const e = new Skewb(); e.cubies = d.cubies.map(q => ({ ...q })); return e; };
  const pick = ok => { for (const t of y4) { const d = cp(c).run(t); if (ok(d)) { c.run(t); return true; } } return false; };
  const cols = (d, v) => [...v].map(f => d.see(v, f)), isW = (d, v) => cols(d, v).includes('W'), down = (d, v) => d.see(v, 'D') === 'W';
  // 흰 층. 엔진은 R, L 회전으로 바닥 센터를 옮기지 않으므로 처음 잡는 방향만 섞기에서 정한다
  if (c.see('D') !== 'W') fail('흰 센터가 바닥이 아님');
  const D4 = ['DFR', 'DFL', 'DBL', 'DBR'];
  const RING = { G: 'O', O: 'B', B: 'R', R: 'G' }; // 앞면 색 -> 오른쪽 면 색
  let g = 0;
  while (!D4.some(v => down(c, v))) { if (g++ > 9) fail('첫 흰 모서리'); if (pick(d => isW(d, 'UFL'))) { let k = 0; while (c.see('UFL', 'L') !== 'W') { if (k++ > 1) fail('번갈아 3번'); c.run(A); } c.run("R'"); } else c.run("R'"); }
  // 기준: 바닥의 첫 모서리. 그 색으로 네 면의 색을 정하고, 큐브를 돌리면 같이 돌린다
  const side = {}, r = D4.find(v => down(c, v)), fs = 'FRBL', ff = [...r].find(f => 'FB'.includes(f)), start = c.see(r, ff);
  { let i = fs.indexOf(ff), col = start; for (let k = 0; k < 4; k++) { side[fs[(i + k) % 4]] = col; col = RING[col]; } }
  const spin = t => { const n = { '': 0, y: 1, y2: 2, "y'": 3 }[t], o = { ...side }; for (let i = 0; i < 4; i++) side[fs[i]] = o[fs[(i + n) % 4]]; c.run(t); };
  const good = v => down(c, v) && [...v.slice(1)].every(f => c.see(v, f) === side[f]), want = v => ['W', ...[...v.slice(1)].map(f => side[f])].sort().join();
  g = 0; while (!D4.every(good)) {
    if (g++ > 12) fail('흰 층'); let hit = false;
    for (let i = 0; i < 4 && !hit; i++) {
      for (const [v, slot, f, mv] of [['UFL', 'DFR', 'L', "R'"], ['UFR', 'DFL', 'R', 'L']]) if (cols(c, v).sort().join() === want(slot)) {
        let k = 0; while (c.see(v, f) !== 'W') { if (k++ > 1) fail('번갈아 3번'); c.run(A); }
        c.run(mv); if (!good(slot)) fail('흰 모서리 넣기'); hit = true; break;
      }
      if (!hit) spin('y');
    }
    if (!hit) { let k = 0; while (!(isW(c, 'DFR') && !good('DFR'))) { if (k++ > 3) fail('꺼낼 모서리'); spin('y'); } c.run("R'"); }
  }
  // 노란 모서리: 그림과 같은 방향으로 잡는다
  const top = ['UFR', 'UFL', 'UBR', 'UBL'], pat = d => top.map(v => [...v].find(f => d.see(v, f) === 'Y')).join(), before = a => new Skewb().run(invert(a));
  if (pat(c) !== 'U,U,U,U') {
    const x = cs(1).map(x => expand(x.alg)).find(a => pick(d => pat(d) === pat(before(a)))); if (!x) fail('노란 모서리 모양'); c.run(x);
    if (pat(c) !== 'U,U,U,U') fail('노란 모서리');
  }
  if (c.see('U') !== 'Y') { pick(d => d.see('B') === 'Y') || fail('노란 센터 자리'); c.run(expand(cs(2)[0].alg)); if (c.see('U') !== 'Y') fail('노란 센터'); }
  const own = (d, f) => d.see({ F: 'DFR', R: 'DFR', B: 'DBL', L: 'DBL' }[f], f), hits = d => [...'FRBL'].filter(f => d.see(f) === own(d, f)).length;
  g = 0; while (hits(c) < 4) {
    if (g++ > 1) fail('옆면 센터 2번 초과'); const n = hits(c), [a, b] = cs(3).map(x => expand(x.alg));
    if (!n) { c.run(a); if (hits(c) !== 1) fail('하나도 안 맞을 때'); continue; }
    if (n !== 1) fail('맞은 센터 수'); pick(d => d.see('F') === own(d, 'F')); c.run(c.see('R') === own(c, 'B') ? a : b);
    if (hits(c) !== 4) fail('옆면 센터');
  }
  if (!c.solved()) fail('끝');
}

/* 메가밍크스 */
const MG = require('./mega.js'), { Mega, table: mTable } = MG, mInfo = MG.info, mInv = MG.invert, nbKey = (...a) => a.sort().join(' ');
const HOLDS = (() => { // 통째로 잡는 방법 60가지: 자리 센터 배치 → 돌리는 순서
  const out = [[]], key = seq => { const c = new Mega().run(seq.join(' ')); return c.cubies.filter(q => mInfo[q.i].k === 'o').map(q => q.at).join(); }, seen = new Set([key([])]);
  for (const s of out) for (const t of ['y', 'w']) { const n = [...s, t], k = key(n); if (!seen.has(k)) { seen.add(k); out.push(n); } } return out.map(s => s.join(' ')); })();
const SLOT = { U: 'T', F: 'X0', R: 'X1', L: 'X4', D: 'L0' }, TURNS = Object.keys(MG.N).flatMap(f => ['@' + f, '@' + f + "'"]);
const sidx = {}; mInfo.forEach((x, i) => sidx[x.v + '|' + x.f] = i);
function solveM(s) {
  const c = new Mega().run(s), S = COURSES.m.steps, algOf = (i, j) => expand(S[i].cases[j].alg), L = i => 'L' + (i + 5) % 5, X = i => 'X' + (i + 5) % 5;
  const cen = p => c.cubies.find(q => q.at === sidx[p + '|' + p]).c, own = f => c.cubies[sidx[f + '|' + f]].at, posOf = f => mInfo[own(f)].v;
  const at = (v, f) => mInfo[c.cubies[sidx[v + '|' + f]].at], where = v => at(v, v.split(' ')[0]).v; // 조각 v의 색 f가 있는 자리와 면
  const home = v => v.split(' ').every(f => at(v, f).f === posOf(f)), here = (...ps) => nbKey(...ps.map(p => SLOT[p]));
  const hold = want => { for (const h of HOLDS) { const d = {}; c.cubies.forEach(q => { if (mInfo[q.i].k === 'o') d[q.at] = q.i; }); if (Object.entries(want).every(([p, f]) => { let i = own(f); for (const t of parse(h)) i = mTable(t)[0][i]; return mInfo[i].v === SLOT[p]; })) { c.run(h); return; } } fail('잡는 방법 없음'); };
  // 조각을 자리로: 허용된 면만 돌리고, keep 조각은 제자리로 돌아와야 한다
  const bring = (v, ok, free, keep = [], deep = 6) => {
    const st = [v, ...keep].map(k => c.cubies[sidx[k + '|' + k.split(' ')[0]]].at), end = st.slice(1).join(), seen = new Set([st.join()]); let fr = [[st, []]];
    for (let d = 0; d <= deep; d++) { for (const [p, w] of fr) if (ok(mInfo[p[0]].v) && p.slice(1).join() === end) { c.run(w.join(' ')); return true; }
      const nx = []; if (d < deep) for (const [p, w] of fr) for (const t of free) { const to = mTable(t)[0], q = p.map(i => to[i]), k = q.join(); if (!seen.has(k)) { seen.add(k); nx.push([q, [...w, t]]); } } fr = nx; }
    return false; };
  const outer = () => Object.keys(MG.N).filter(p => 'XT'.includes(cen(p)[0])).flatMap(p => ['@' + p, '@' + p + "'"]), top = ['U', "U'"];
  // 1 흰 별
  const star = []; for (let i = 0; i < 5; i++) {
    const v = nbKey('W', L(i)); hold({ U: 'W', F: L(i) });
    const onF = p => p.split(' ').includes('X0');
    if (!bring(v, onF, outer())) { if (!bring(v, p => p.split(' ').some(x => 'XT'.includes(cen(x)[0])), TURNS, star, 3)) fail('흰 별: 끼인 조각 꺼내기'); if (!bring(v, onF, outer())) fail('흰 별: 앞면으로 데려오기'); }
    let g = 0; while (where(v) !== here('U', 'F')) { if (g++ > 4) fail('흰 별: 올리기'); c.run('F'); }
    if (at(v, 'W').f !== 'T') c.run(algOf(0, 1)); star.push(v); if (!star.every(home)) fail('흰 별');
  }
  const done = [...star], check = (v, t) => { done.push(v); const b = done.find(x => !home(x)); if (b) fail(`${t}: ${b}`); };
  // 모서리를 오른쪽 앞 위에서 넣기. d = 아래 면 색
  const corner = (v, d, i, end) => { const f = at(v, d).f; c.run(algOf(i, f === 'X1' ? 0 : f === 'X0' ? 1 : 2)); };
  // 2 흰 모서리, 3 둘째 줄 엣지: 흰 면을 D 자리에
  const low = i => hold({ D: 'W', F: L(i - 1), R: L(i) });
  for (let i = 0; i < 5; i++) { const v = nbKey('W', L(i - 1), L(i)); if (home(v)) { check(v, '흰 모서리'); continue; } let g = 0;
    for (;;) { low(i); if (bring(v, p => p === here('U', 'F', 'R'), outer())) break; if (g++ > 1) fail('흰 모서리 꺼내기'); const p = where(v).split(' ').map(cen), k = [0, 1, 2, 3, 4].find(k => p.includes(L(k - 1)) && p.includes(L(k)) && p.includes('W')); if (k === undefined) fail('흰 모서리 위치'); low(k); c.run(expand('[T1]')); }
    corner(v, 'W', 1); check(v, '흰 모서리'); }
  for (let i = 0; i < 5; i++) { const v = nbKey(L(i - 1), L(i)); if (home(v)) { check(v, '둘째 줄'); continue; } let g = 0;
    for (;;) { low(i); if (bring(v, p => p === here('U', 'F'), outer())) break; if (g++ > 1) fail('둘째 줄 꺼내기'); const p = where(v).split(' ').map(cen), k = [0, 1, 2, 3, 4].find(k => p.includes(L(k - 1)) && p.includes(L(k))); if (k === undefined) fail('둘째 줄 위치'); low(k); c.run(algOf(2, 0)); }
    if (at(v, L(i - 1)).f === 'X0') c.run(algOf(2, 0)); else { const u = cen('T'); hold({ U: u, F: L(i), L: L(i - 1) }); if (!bring(v, p => p === here('U', 'F'), top)) fail('둘째 줄 왼쪽'); if (at(v, L(i)).f !== 'X0') fail('둘째 줄 색'); c.run(algOf(2, 1)); }
    check(v, '둘째 줄'); }
  // 4~7: 회색을 위로. 자리마다 [잡기, 먼저 돌리기, 단계, 종류]
  const slot = v => { const x = v.split(' ').filter(f => f[0] === 'X').map(f => +f[1]), l = v.split(' ').filter(f => f[0] === 'L').map(f => +f[1]);
    if (x.length === 2) { const i = (x[0] + 1) % 5 === x[1] ? x[0] : x[1]; return { F: X(i), R: X(i + 1), pre: '', i: l.length ? 5 : 6 }; }
    if (l.length === 2) return { F: X(x[0]), pre: "F'", i: 3 };
    return l[0] === x[0] ? { F: X(x[0]), pre: "F'", i: 4, j: 0 } : { F: X(x[0]), pre: 'F', i: 4, j: 2 }; };
  const grip = (o, v) => { hold(o.R ? { U: 'T', F: o.F, R: o.R } : { U: 'T', F: o.F }); // 넣을 조각이 앞면에 붙어 있으면 뒤로 비켜 놓고
    if (o.pre && v && where(v).includes('T') && where(v).includes('X0')) c.run('U2'); c.run(o.pre); };
  const put = v => { const isC = v.split(' ').length === 3, o = slot(v); let g = 0;
    while (!home(v)) {
      grip(o, v); if (g++ > 3) fail('꺼내기 반복 ' + v);
      if (!where(v).split(' ').includes('T')) { c.run(mInv(o.pre)); if (home(v)) break; const w = slot(nbKey(...where(v).split(' ').map(cen))); grip(w); c.run(algOf(w.i, w.j || 0)); continue; }
      if (isC) { if (!bring(v, p => p === here('U', 'F', 'R'), top)) fail('윗면 모서리'); corner(v, o.i === 3 ? 'L' + (+o.F[1] + 4) % 5 : v.split(' ')[0], o.i); }
      else { const f = o.F, ok = bring(v, p => p === here('U', 'F'), top) && at(v, f).f === 'X0';
        if (o.i === 4) { if (!ok) { const side = o.j ? 'L' : 'R'; if (!bring(v, p => p === here('U', side), top) || at(v, f).f !== 'T') fail('윗면 엣지'); } c.run(algOf(4, o.j + (ok ? 0 : 1))); }
        else if (ok) c.run(algOf(6, 0)); else { hold({ U: 'T', F: o.R, L: o.F }); if (!bring(v, p => p === here('U', 'F'), top) || at(v, o.R).f !== 'X0') fail('윗면 엣지 왼쪽'); c.run(algOf(6, 1)); } }
    } check(v, S[o.i].t); };
  const five = [0, 1, 2, 3, 4];
  five.forEach(i => put(nbKey(X(i), L(i), L(i - 1)))); five.forEach(i => { put(nbKey(X(i), L(i))); put(nbKey(X(i), L(i - 1))); }); five.forEach(i => put(nbKey(X(i), X(i + 1), L(i)))); five.forEach(i => put(nbKey(X(i), X(i + 1))));
  // 8 회색 별: 그림과 같은 방향으로
  hold({ U: 'T', F: 'X0' }); const eS = five.map(i => nbKey('T', X(i))), cS = five.map(i => nbKey('T', X(i), X(i + 1)));
  const flips = d => five.map(i => d.cubies.find(q => q.at === sidx[eS[i] + '|T']).c === 'T' ? 0 : 1).join(''), before = i => flips(new Mega().run(mInv(i)));
  if (flips(c) !== '00000') { let ok = 0; for (const x of S[7].cases) { const a = expand(x.alg), p = before(a); for (let k = 0; k < 5 && !ok; k++) { if (flips(c) === p) { c.run(a); ok = 1; } else c.run('y'); } if (ok) break; } if (!ok || flips(c) !== '00000') fail('회색 별'); }
  // 9 별 색: 자리 i의 조각이 센터 기준 몇 번 자리 것인지
  const rel = list => five.map(i => { const v = list[i], q = c.cubies.find(q => q.at === sidx[v + '|' + v.split(' ')[0]]), cs = mInfo[q.i].v; return five.find(j => nbKey(...list[j].split(' ').map(cen)) === cs); });
  const adj = p => five.find(i => p[i] === i && p[(i + 1) % 5] === (i + 1) % 5), spin = k => { for (let i = 0; i < (k + 5) % 5; i++) c.run('y'); }, solved9 = () => rel(eS).every((x, i) => x === i);
  const MSa = expand('[MS]'), MNa = expand('[MN]'); let g = 0;
  const turnTo = f => { for (let k = 0; k < 5; k++) { const r = f(rel(eS)); if (r !== undefined && r !== false) return r; c.run('U'); } };
  for (;;) { if (g++ > 5) fail('별 색 반복'); let i = turnTo(p => p.every((x, k) => x === k) ? 9 : undefined); if (i === 9) break;
    i = turnTo(adj); if (i !== undefined) { spin(i - 4); c.run(MSa); if (!solved9()) c.run(MSa); if (!solved9()) fail('나란한 둘 2번 초과'); break; }
    i = turnTo(p => five.find(i => p[i] === i && p[(i + 2) % 5] === (i + 2) % 5 && p[(i + 1) % 5] === (i + 3) % 5)); if (i !== undefined) { spin(i - 4); c.run(MSa); if (turnTo(adj) === undefined) fail('떨어진 둘'); continue; }
    c.run(MSa); }
  // 10 모서리 자리: 고를 수 있는 것 중 아무거나
  const any = a => a[Math.random() * a.length | 0], cor = () => rel(cS), fin = () => cor().every((x, i) => x === i); g = 0;
  while (!fin()) { if (g++ > 4) fail('모서리 자리 반복'); const p = cor(), a = adj(p);
    if (a !== undefined) { spin(a - 3); c.run(MNa); if (!fin()) c.run(MNa); if (!fin()) fail('모서리 나란한 둘 2번 초과'); break; }
    const one = five.filter(i => p[i] === i);
    if (one.length) { spin(any(one) - 4); c.run(MNa); if (adj(cor()) === undefined) c.run(MNa); if (adj(cor()) === undefined) { spin(1); c.run(MNa); } continue; }
    const i = any(five), h = p[i], st = five.find(k => [k, (k + 1) % 5, (k + 2) % 5].includes(i) && [k, (k + 1) % 5, (k + 2) % 5].includes(h)); spin(st); const e = (h - st + 5) % 5; c.run(MNa); if (cor()[e] !== e) c.run(MNa); if (cor()[e] !== e) fail('집으로 보내기'); }
  // 11 모서리 돌리기
  const MDa = expand('[MD]'), gray = () => c.cubies.find(q => q.at === sidx[cS[0] + '|T']).c === 'T'; if (!eS.every(home)) fail('별이 풀림');
  for (let k = 0; k < 5; k++) { if (!gray()) { const f = c.cubies.find(q => q.at === sidx[cS[0] + '|X0']).c === 'T' ? 0 : 1; c.run(algOf(10, f)); if (!gray()) fail('모서리 돌리기'); } c.run('U'); }
  if (!c.solved()) fail('끝');
}
const scrambleM = () => Array.from({ length: 80 }, () => TURNS[Math.random() * TURNS.length | 0]).join(' ');

// node test.js [개수] [2|3|4|5|p|s|m]
const N = +process.argv[2] || 500, only = process.argv[3];
const runs = { 2: solve2, 3: solve3, 4: s => solveBig(4, s), 5: s => solveBig(5, s), p: solveP, s: solveS, m: solveM };
for (const n of only ? [only] : [2, 3, 4, 5, 'p', 's', 'm']) {
  const k = n > 3 || n === 'm' ? Math.ceil(N / 10) : N;
  for (let i = 0; i < k; i++) { const s = n === 'm' ? scrambleM() : n === 's' ? scrambleS() : n === 'p' ? scrambleP() : n > 3 ? scrambleBig(+n) : scramble(); try { runs[n](s); } catch (e) { console.error(`${{ p: '피라밍크스', s: '스큐브', m: '메가밍크스' }[n] || n + 'x' + n} 실패:`, e.message, '\n', s); process.exit(1); } }
  console.log(`${{ p: '피라밍크스', s: '스큐브', m: '메가밍크스' }[n] || n + 'x' + n} ${k}개 모두 성공`, n == 4 ? `(특수 상황 1: ${special[1]}번, 2: ${special[2]}번)` : '');
}
