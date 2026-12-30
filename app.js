{
const { Cube, parse, invert, face } = Engine, { WORDS, FORMULAS, COURSES, SETUPS, expand } = Data, { View, top: topPic, iso } = Cube3D;
const $ = (s, e = document) => e.querySelector(s), main = $('#main');
// 진도는 이 기기에만 저장
let save = { done: {}, stars: {}, voice: false };
try { save = { ...save, ...JSON.parse(localStorage.getItem('cube-chant') || '{}') }; } catch (e) {}
const keep = () => { try { localStorage.setItem('cube-chant', JSON.stringify(save)); } catch (e) {} };

const hand = m => ({ L: '왼손', R: '오른손', U: '윗줄', F: '앞면' })[face(m)] || '큐브';
const A = { up: 'M12 21V5M5 11l7-7 7 7', left: 'M21 12H5M11 5l-7 7 7 7', cw: 'M19 8a8 8 0 1 0 1 6M20 3v6h-6', two: 'M21 7H6M10 3L6 7l4 4M21 17H6M10 13l-4 4 4 4' };
function icon(m) {
  let d = 'up', t = ''; const f = face(m);
  if (m === '2R2') { d = 'two'; t = 'rotate(90 12 12)'; }
  else if (f === 'R' || f === 'L' || f === 'x') { if ((f !== 'L') === m.endsWith("'")) t = 'rotate(180 12 12)'; }
  else if (f === 'U' || f === 'y') { d = m.endsWith('2') ? 'two' : 'left'; if (m.endsWith("'")) t = 'rotate(180 12 12)'; }
  else { d = 'cw'; if (m.endsWith("'")) t = 'matrix(-1 0 0 1 24 0)'; }
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${A[d]}" transform="${t}"/></svg>`;
}
const chip = (m, i, tag = 'span', cls = '') => `<${tag} class="w ${face(m)} ${cls}" data-i="${i}" ${tag === 'button' ? `data-m="${m}"` : ''}>${icon(m)}${WORDS[m]}<small>${hand(m)} ${m}</small></${tag}>`;
function groups(alg) { // "[T1] y [T2]" → 이름 붙은 묶음
  const out = []; let i = 0;
  for (const t of alg.match(/\[\w+\]|\S+/g)) {
    const k = t.startsWith('[') && t.slice(1, -1), ms = parse(expand(t)), last = out[out.length - 1];
    if (!k && last && !last.name) last.ms.push(...ms.map(m => [m, i++])); else out.push({ name: k ? FORMULAS[k].name : '', ms: ms.map(m => [m, i++]) });
  }
  return out;
}
const chant = alg => groups(alg).map(g => `<div class="grp">${g.name ? `<small>${g.name}</small>` : ''}${g.ms.map(([m, i]) => chip(m, i)).join('')}</div>`).join('');
function lines(alg) { // 손이 바뀔 때만 손 이름을 넣은 글 공식
  let h = '오른손'; return parse(expand(alg)).map(m => { const n = hand(m), s = (n === '왼손' || n === '오른손') && n !== h ? (h = n) + ' ' : ''; return s + WORDS[m]; });
}
const starSvg = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.2l1.4-7L2 9.4l7-.8z" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const stars = k => `<div class="stars" role="img" aria-label="별 ${save.stars[k] || 0}개">${[1, 2, 3].map(i => starSvg((save.stars[k] || 0) >= i)).join('')}</div>`;

/* 소리 */
const talk = window.speechSynthesis;
const hush = () => { try { talk && talk.cancel(); } catch (e) {} };
function say(t) { if (!save.voice || !talk) return; try { const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.rate = 1.1; const v = talk.getVoices().find(v => v.lang.startsWith('ko')); if (v) u.voice = v; talk.speak(u); } catch (e) {} }
const vb = $('#voice'), showVoice = () => { vb.setAttribute('aria-pressed', save.voice); vb.textContent = save.voice ? '소리 끄기' : '소리 켜기'; };
if (!talk) vb.hidden = true;
vb.onclick = () => { save.voice = !save.voice; keep(); showVoice(); save.voice ? say('소리를 켰어요') : hush(); }; showVoice();

/* 재생기: 3D 큐브 + 공식 */
const wait = ms => new Promise(r => setTimeout(r, ms));
let live = null; // 지금 화면의 재생기
class Player {
  constructor(box) {
    box.innerHTML = `<div class="view" role="img" aria-label="움직이는 3D 큐브"></div><div class="stack"><div class="chant"></div>
      <div class="ctl"><button class="btn line" data-a="back">뒤로</button><button class="btn key" data-a="play">시작</button><button class="btn line" data-a="next">다음</button><button class="btn line" data-a="slow" aria-pressed="false">천천히</button><button class="btn line" data-a="under">바닥 보기</button></div></div>`;
    this.box = box; this.view = new View($('.view', box)); this.lazy = false; this.run = 0;
    box.onclick = e => { const b = e.target.closest('[data-a]'); if (b) this[b.dataset.a](b); };
    if (live) live.stop(); live = this;
  }
  load({ n, alg, setup, mask = 'all', yaw = -32, base = '' }) {
    this.stop(); this.ms = parse(expand(alg)); this.say = lines(alg); this.i = 0; this.mask = mask; this.yaw = yaw; this.low = false;
    this.start = startState({ n, alg, setup, base });
    $('.chant', this.box).innerHTML = chant(alg);
    this.view.set(this.start, mask); this.view.look(yaw); this.mark();
  }
  stop() { this.run++; this.busy = false; hush(); const b = $('[data-a=play]', this.box); if (b) b.textContent = '시작'; }
  jump(i) { const c = new Cube(this.start.n); c.cubies = this.start.cubies.map(q => ({ ...q })); this.ms.slice(0, i).forEach(m => c.move(m)); this.i = i; this.view.set(c, this.mask); this.mark(); }
  mark(now = -1) { this.box.querySelectorAll('.chant .w').forEach((e, k) => { e.classList.toggle('now', k === now); e.classList.toggle('done', k < this.i && k !== now); }); }
  async one() { const k = this.i; this.mark(k); say(this.say[k]); const ok = await this.view.turn(this.ms[k], this.lazy ? 1000 : 520); if (ok) this.i = k + 1; return ok; }
  async next() { if (this.busy) { const k = this.i; this.stop(); this.jump(Math.min(k + 1, this.ms.length)); return; } if (this.i >= this.ms.length) return this.jump(0); this.busy = true; const r = ++this.run; await this.one(); if (r === this.run) this.busy = false; }
  back() { this.stop(); this.jump(Math.max(0, this.i - 1)); }
  async play(b) {
    if (this.busy) { const k = this.i; this.stop(); this.jump(k); return; }
    if (this.i >= this.ms.length) this.jump(0);
    this.busy = true; b.textContent = '멈춤'; const r = ++this.run;
    while (this.i < this.ms.length) { if (!await this.one() || r !== this.run) return; await wait(this.lazy ? 500 : save.voice ? 330 : 130); if (r !== this.run) return; }
    this.busy = false; this.mark(); b.textContent = '다시 보기';
  }
  slow(b) { this.lazy = !this.lazy; b.setAttribute('aria-pressed', this.lazy); b.textContent = this.lazy ? '보통 빠르기' : '천천히'; }
  under(b) { this.low = !this.low; b.textContent = this.low ? '위에서 보기' : '바닥 보기'; this.view.look(this.yaw, this.low ? 32 : -28); }
}
function startState({ n, alg, setup, base }) { return new Cube(n).run(base || '').run(invert(setup ? SETUPS[setup].join(' ') : expand(alg))); }

/* 화면 */
const table = big => `<table class="forms"><tbody>${Object.entries(FORMULAS).filter(([, f]) => !!f.big === big).map(([k, f]) => `<tr><th><a href="#say-${k}">${f.name}</a><small>${f.use}</small></th><td>${lines(f.alg).join(', ')}<code>${expand(f.alg)}</code></td><td>${stars(k)}</td></tr>`).join('')}</tbody></table>`;
const READ = [['R', '오른쪽 줄을 위로'], ["R'", '오른쪽 줄을 아래로'], ["L'", '왼쪽 줄을 위로'], ['L', '왼쪽 줄을 아래로'], ['U', '윗줄 앞부분을 왼쪽으로'], ["U'", '윗줄 앞부분을 오른쪽으로'], ['U2', '윗줄을 두 번'], ['F', '앞면을 시계 방향으로'], ["F'", '앞면을 시계 반대 방향으로'], ['F2', '앞면을 두 번'], ['y', '큐브 전체를 왼쪽으로. 오른쪽 면이 앞으로 와요'], ["y'", '큐브 전체를 오른쪽으로. 왼쪽 면이 앞으로 와요'], ['x', '큐브 전체를 위로. 앞면이 위로 가요'], ['Rw', '오른쪽 두 줄을 함께 위로'], ["Uw'", '위 두 줄을 함께 오른쪽으로'], ['2R2', '오른쪽에서 둘째 줄만 두 번'], ["3Rw'", '오른쪽 세 줄을 함께 아래로']];
function home() {
  main.innerHTML = `<h1 class="sr">큐브 해법</h1><section class="toc">${[2, 3, 4, 5].map(n => { const c = COURSES[n]; return `<div><h2><a href="#c${n}">${iso(new Cube(n))}${c.name}</a></h2><ol>${c.steps.map(x => `<li class="${save.done[x.id] ? 'ok' : ''}"><a href="#${x.id}">${x.t}</a></li>`).join('')}</ol></div>`; }).join('')}</section>
  <section><h2>222, 333 공식</h2>${table(false)}</section>
  <section><h2>444, 555에서 더 쓰는 공식</h2>${table(true)}</section>
  <section><h2>공식 읽는 법</h2><p>노란색을 위로 잡고, 내가 보는 면이 앞이에요. 왼쪽과 오른쪽은 윗줄의 앞부분이 가는 쪽이에요. 영어 글자는 책이나 유튜브에 나오는 기호예요.</p><div class="words">${READ.map(([m, t]) => `<div>${chip(m, 0)}<span>${t}</span></div>`).join('')}</div></section>`;
}
function course(n, id) {
  const c = COURSES[n]; let k = c.steps.findIndex(s => s.id === id);
  if (k < 0) k = Math.max(0, c.steps.findIndex(s => !save.done[s.id]));
  const s = c.steps[k], used = [...new Set(s.cases.flatMap(x => [...x.alg.matchAll(/\[(\w+)\]/g)].map(m => m[1])))];
  const prev = c.steps[k - 1], next = c.steps[k + 1], pic = s.cases[0] && s.cases[0].pic;
  main.innerHTML = `<div class="course"><nav class="steps" aria-label="${c.name} 단계">${c.steps.map((x, i) => `<a href="#${x.id}" class="${save.done[x.id] ? 'ok' : ''}" ${i === k ? 'aria-current="step"' : ''} title="${x.t}"><b>${i + 1}</b><span>${x.t}</span></a>`).join('')}</nav>
  <article><h1>${s.t}</h1><p class="goal">${s.goal}</p><ol>${s.how.map(h => `<li>${h}</li>`).join('')}</ol>
  ${s.link ? '<p><a class="btn key" href="#b1">333 1단계로 가기</a></p>' : `<h2>모양별 공식</h2><div class="cases">${s.cases.map((x, i) => { const st = startState({ n, alg: x.alg, setup: x.setup, base: s.base }); return `<button data-c="${i}" aria-pressed="false">${x.pic === 'top' ? topPic(st, s.mask) : x.pic === 'front' ? topPic(st.run('x'), s.mask) : iso(st, s.mask, x.left)}<span>${x.t}</span></button>`; }).join('')}</div>
  <p class="soft">${pic === 'top' ? '위에서 본 그림. 아래쪽이 내 앞이고, 가장자리 띠는 옆면 색이에요.' : pic === 'front' ? '앞에서 본 그림. 왼쪽 띠는 왼쪽 면, 오른쪽 띠는 오른쪽 면 색이에요.' : '색이 내 큐브와 달라도 모양이 같으면 돼요.'} 회색은 안 봐도 돼요.</p>
  <p id="d" class="do" aria-live="polite"></p><div class="play" id="p"></div>
  ${used.length ? `<p class="soft">외우기: ${used.map(u => `<a href="#say-${u}">${FORMULAS[u].name}</a>`).join(', ')}</p>` : ''}`}
  <h2>안 될 때</h2><p>${s.help}</p>
  <div class="foot">${prev ? `<a href="#${prev.id}">이전: ${prev.t}</a>` : ''}<button class="btn" id="ok">${save.done[s.id] ? '완료 취소' : '이 단계 완료'}</button>${next ? `<a href="#${next.id}">다음: ${next.t}</a>` : n < 5 ? `<a href="#c${n + 1}">다음: ${COURSES[n + 1].name}</a>` : ''}</div></article></div>`;
  if (!s.link) {
  const p = new Player($('#p'));
  const pick = i => { const x = s.cases[i]; main.querySelectorAll('[data-c]').forEach((b, j) => b.setAttribute('aria-pressed', i === j)); $('#d').textContent = x.d; p.load({ n, alg: x.alg, setup: x.setup, base: s.base, mask: s.mask, yaw: x.yaw || (x.left ? 32 : -32) }); };
  $('.cases').onclick = e => { const b = e.target.closest('[data-c]'); if (b) pick(+b.dataset.c); }; pick(0);
  }
  $('#ok').onclick = () => { if (save.done[s.id]) delete save.done[s.id]; else save.done[s.id] = 1; keep(); const y = scrollY; course(n, s.id); scrollTo(0, y); $('#ok').focus({ preventScroll: true }); };
}
function list() {
  main.innerHTML = `<section><h1>공식 외우기</h1><p>공식을 누르면 따라 말하기, 빈칸 채우기, 안 보고 하기 순서로 연습해요. 222는 오른손 기술, 왼손 기술, 오른손 휙휙, 두 손 기술 네 개만 외우면 돼요.</p></section>
  <section><h2>222, 333 공식</h2>${table(false)}</section><section><h2>444, 555에서 더 쓰는 공식</h2>${table(true)}</section>`;
}
function train(k) {
  const f = FORMULAS[k], ms = parse(expand(f.alg)), says = lines(f.alg), LV = ['따라 말하기', '빈칸 채우기', '안 보고 하기'];
  main.innerHTML = `<div class="drill"><p><a href="#say">공식 외우기</a></p><h1>${f.name} <span id="st">${stars(k)}</span></h1><p>${f.tip}</p><div class="seg">${LV.map((t, i) => `<button data-l="${i}">${i + 1}. ${t}</button>`).join('')}</div><div id="z"></div></div>`;
  const show = lv => {
    main.querySelectorAll('[data-l]').forEach((b, i) => b.setAttribute('aria-pressed', i === lv)); if (live) live.stop();
    const z = $('#z');
    if (lv === 0) {
      z.innerHTML = `<div class="play" id="p"></div><p>큐브를 들고 소리 내어 세 번 해 봐요. <button class="btn" id="g">다 했으면 빈칸 채우기로</button></p>`;
      new Player($('#p')).load({ n: f.n || 3, alg: f.alg, yaw: f.yaw }); $('#g').onclick = () => { win(1); show(1); }; return;
    }
    // 빈칸: 절반을 가린다. 안 보고: 모두 가린다
    const hide = ms.map((_, i) => i); if (lv === 1) { hide.sort(() => Math.random() - .5); hide.length = Math.ceil(ms.length / 2); }
    const base = ['R', "R'", 'U', "U'"], pad = [...new Set([...(ms.some(m => face(m) === 'R') ? base : ["L'", 'L', 'U', "U'"]), ...ms])];
    z.innerHTML = `<div class="play"><div class="view" role="img" aria-label="3D 큐브"></div><div class="stack"><div class="chant">${ms.map((m, i) => hide.includes(i) ? `<span class="w blank" data-i="${i}">?</span>` : chip(m, i)).join('')}</div><p class="msg" id="m" role="status">다음에 할 말을 눌러요.</p><div class="pad">${pad.map(m => chip(m, 0, 'button')).join('')}</div><div class="ctl two"><button class="btn line" id="hint">살짝 보기</button><button class="btn line" id="re">처음부터</button></div></div></div>`;
    const v = new View($('.view', z)), msg = $('#m'); let i = 0, miss = 0, busy = 0;
    v.set(startState({ n: f.n || 3, alg: f.alg }), 'all'); v.look(f.yaw);
    const all = () => z.querySelectorAll('.chant .w');
    const skip = () => all().forEach((e, j) => { e.classList.toggle('now', j === i); e.classList.toggle('done', j < i); });
    skip();
    const step = async m => { // 정답: 큐브도 같이 돌아간다
      if (busy) return; busy = 1; const el = all()[i]; el.outerHTML = chip(ms[i], i); say(says[i]); i++; skip(); await v.turn(m, 260); busy = 0;
      if (i < ms.length) { msg.textContent = '좋아요! 다음은?'; return; }
      z.querySelectorAll('.pad button').forEach(b => b.disabled = true); $('#hint').disabled = true;
      if (miss) msg.textContent = `끝까지 했어요! ${miss}번 틀리거나 봤으니, 처음부터 한 번 더 하면 별을 받아요.`;
      else { win(lv + 1); say('참 잘했어요'); msg.textContent = lv === 1 ? '한 번도 안 틀렸어요! 이제 안 보고 해 봐요.' : '완벽해요! 별 세 개를 모두 모았어요.'; }
    };
    $('.pad', z).onclick = e => { const b = e.target.closest('[data-m]'); if (!b || busy || i >= ms.length) return; if (b.dataset.m === ms[i]) return step(ms[i]); miss++; msg.textContent = '앗, 다른 말이에요. 앞에서부터 다시 말해 봐요.'; b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500); };
    $('#hint').onclick = () => { if (i < ms.length) { miss++; msg.textContent = `힌트: ${hand(ms[i])} “${WORDS[ms[i]]}”`; } };
    $('#re').onclick = () => show(lv);
  };
  const win = n => { if ((save.stars[k] || 0) < n) { save.stars[k] = n; keep(); $('#st').innerHTML = stars(k); } };
  $('.seg').onclick = e => { const b = e.target.closest('[data-l]'); if (b) show(+b.dataset.l); };
  show(0);
}
function route() {
  const h = location.hash.slice(1) || 'home', say_ = h.match(/^say-(\w+)$/); if (live) live.stop(); live = null;
  const n = +Object.keys(COURSES).find(k => h === 'c' + k || COURSES[k].steps.some(s => s.id === h)) || 0;
  document.body.dataset.c = n;
  if (say_ && FORMULAS[say_[1]]) train(say_[1]); else if (h === 'say') list(); else if (n) course(n, h); else home();
  document.querySelectorAll('header nav a').forEach(a => a.toggleAttribute('aria-current', a.hash === (n ? '#c' + n : h.startsWith('say') ? '#say' : '')));
  scrollTo(0, 0);
}
addEventListener('hashchange', route); route();
}
