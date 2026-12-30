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
function solve3(s) {
  const c = new Cube(3).run(s); daisy(c);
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
  const w = COURSES[3].steps[4].cases.map(x => expand(x.alg)), k = up(c);
  if (k !== '1111') { if (k === '0000') c.run(w[2]); else if (seek(c, y4, d => up(d) === '0101')) c.run(w[0]); else { seek(c, y4, d => up(d) === '1100') || fail('ㄱ자'); c.run(w[1]); } }
  if (up(c) !== '1111') fail('노란 십자');
  yellow(c); twins(c);
  seek(c, Y4, d => d.color(P(3, 1, 1, 1), F) === d.color(P(3, 1, 0, 1), F)) || fail('윗줄 맞추기');
  g = 0; const e = expand(COURSES[3].steps[7].cases[0].alg);
  while (!c.solved()) { if (g++ > 2) fail('마지막 3번 초과'); seek(c, y4, d => d.color(P(3, 0, 1, -1), B) === d.color(P(3, 0, 0, -1), B)); c.run(e); }
  log[g] = (log[g] || 0) + 1;
}
Object.values(FORMULAS).forEach(f => parse(expand(f.alg)).forEach(m => WORDS[m] || fail('구호 없음 ' + m)));
Object.values(COURSES).forEach(k => k.steps.forEach(s => s.cases.forEach(x => parse(expand(x.alg)).forEach(m => WORDS[m] || fail('구호 없음 ' + m)))));
const N = +process.argv[2] || 500;
for (let i = 0; i < N; i++) { const s = scramble(); for (const f of [solve2, solve3]) try { f(s); } catch (e) { console.error(f.name, e.message, s); process.exit(1); } }
console.log(`2x2 ${N}개, 3x3 ${N}개 모두 성공. 마지막 단계 반복 횟수:`, log);
