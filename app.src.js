/* =====================================================================
   챌린지 앱 원본 소스 (ES2015).
   고친 뒤에는 `python build.py` 로 app.js(구형 iPad용 ES5)를 다시 만드세요.
   iOS 9 Safari에 없는 것은 쓰지 않습니다:
     ?? ?. 객체 전개({...a}) async/await for-of padStart flat fromEntries
     Element.animate PointerEvent Intl color-mix
   설정(항목·금액·기간)은 config.js 에 있습니다.
   ===================================================================== */

/* ---------- 구형 브라우저 보완 ---------- */
if (window.NodeList && !NodeList.prototype.forEach) NodeList.prototype.forEach = Array.prototype.forEach;
if (!Element.prototype.matches) Element.prototype.matches = Element.prototype.webkitMatchesSelector || Element.prototype.msMatchesSelector;
if (!Element.prototype.closest) Element.prototype.closest = function (sel) {
  let el = this;
  while (el && el.nodeType === 1) { if (el.matches(sel)) return el; el = el.parentNode; }
  return null;
};
const now = () => (window.performance && performance.now ? performance.now() : new Date().getTime());
const raf = window.requestAnimationFrame || window.webkitRequestAnimationFrame || (f => setTimeout(f, 16));

/* ---------- 기본 도구 ---------- */
const $ = s => document.querySelector(s);
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const WD = ['일','월','화','수','목','금','토'];
const KID = {};
KIDS.forEach(k => { KID[k.id] = k; });
const GOLD = '#FFB400';
const pad = n => (n < 10 ? '0' : '') + n;
const key = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse = k => { const p = k.split('-'); return new Date(+p[0], +p[1]-1, +p[2]); };
const addDays = (d, n) => { const x = new Date(d.getTime()); x.setDate(x.getDate()+n); return x; };
const weekStartOf = d => addDays(d, -d.getDay());
const START_D = parse(START), END_D = parse(END);
const DAYS = [];
for (let d = new Date(START_D.getTime()); d <= END_D; d = addDays(d, 1)) DAYS.push(key(d));
const todayKey = () => key(new Date());
const inPeriod = k => k >= START && k <= END;
const mdLabel = k => { const d = parse(k); return `${d.getMonth()+1}.${d.getDate()}`; };
const strip = s => s.replace(/\n/g, ' ');
const isOn = id => $('#' + id).classList.contains('on');
function mixWhite(hex, p){
  const n = parseInt(hex.slice(1), 16), m = c => Math.round(255 + (c - 255) * p);
  return `rgb(${m(n >> 16 & 255)},${m(n >> 8 & 255)},${m(n & 255)})`;
}

/* ---------- 저장 ---------- */
function blank(){
  const o = { habit:{}, allow:{}, settings:{ pass:1, sound:true, pin:'1234', idle:true } };
  KIDS.forEach(k => { o.habit[k.id] = {}; o.allow[k.id] = {}; });
  return o;
}
function normalize(s){
  if (!s || !s.habit || !s.allow) return null;
  KIDS.forEach(k => { s.habit[k.id] = s.habit[k.id] || {}; s.allow[k.id] = s.allow[k.id] || {}; });
  s.settings = Object.assign({}, blank().settings, s.settings || {});
  return s;
}
function load(){
  try{ const s = normalize(JSON.parse(localStorage.getItem(LS))); if (s) return s; }catch(e){}
  return blank();
}
let S = load();
function save(){
  try{ localStorage.setItem(LS, JSON.stringify(S)); }
  catch(e){ toast('⚠️ 저장 실패 — 개인정보 보호 모드를 꺼 주세요'); }
}

/* ---------- 계산 ---------- */
const habitN = kid => KID[kid].habits.length;
const need = kid => Math.max(1, Math.ceil(habitN(kid) * S.settings.pass - 1e-9));
function habitCount(kid, k){ const a = S.habit[kid][k]; return a ? a.reduce((s, v) => s + (v ? 1 : 0), 0) : 0; }
const dayPass = (kid, k) => habitCount(kid, k) >= need(kid);
function allowWon(kid, k){ const a = S.allow[kid][k]; return a ? a.reduce((s, c, i) => s + (c || 0) * (ALLOW[i] ? ALLOW[i].won : 0), 0) : 0; }
const elapsed = () => { const t = todayKey(); return DAYS.filter(k => k <= t); };

function streakInfo(kid){
  const tk = todayKey(), days = elapsed();
  let run = 0, runStart = null, best = 0;
  const earned = [];
  days.forEach(k => {
    if (dayPass(kid, k)){
      if (run === 0) runStart = k;
      run++; best = Math.max(best, run);
      REWARDS.forEach(r => { if (run === r.days) earned.push(Object.assign({ id: runStart + '+' + r.days, date: k }, r)); });
    } else run = 0;
  });
  // 오늘 아직 못 했어도 어제까지의 연속은 살아 있는 것으로 봄
  let i = days.length - 1, current = 0;
  if (i >= 0 && days[i] === tk && !dayPass(kid, tk)) i--;
  while (i >= 0 && dayPass(kid, days[i])){ current++; i--; }
  return { current, best, earned, todayDone: inPeriod(tk) && dayPass(kid, tk), rewardWon: earned.reduce((s, e) => s + e.won, 0) };
}
function stats(kid){
  const tk = todayKey(), el = elapsed(), si = streakInfo(kid), n = habitN(kid);
  const allowTotal = DAYS.reduce((s, k) => s + allowWon(kid, k), 0);
  return Object.assign({}, si, {
    n, allowTotal, total: allowTotal + si.rewardWon,
    perfect: el.filter(k => dayPass(kid, k)).length,
    avg: el.length ? el.reduce((s, k) => s + habitCount(kid, k) / n, 0) / el.length : 0,
    todayCnt: inPeriod(tk) ? habitCount(kid, tk) : 0,
    todayWon: inPeriod(tk) ? allowWon(kid, tk) : 0,
  });
}

/* ---------- 소리 ---------- */
let ac = null;
function initAudio(){
  try{
    if (!ac){
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ac = new C();
      // iOS는 터치 안에서 한 번 소리를 내야 이후 소리가 남
      const b = ac.createBuffer(1, 1, 22050), src = ac.createBufferSource();
      src.buffer = b; src.connect(ac.destination);
      if (src.start) src.start(0); else if (src.noteOn) src.noteOn(0);
    }
    if (ac.state === 'suspended' && ac.resume) ac.resume();
  }catch(e){}
}
function tone(f, t0, dur, type, vol){
  if (!ac || !S.settings.sound) return;
  try{
    const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol || .16, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + .03);
  }catch(e){}
}
const SCALE = [0,2,4,7,9,12,14,16,19,21,24,26];
const sfx = {
  ding(n){ const f = 523.25 * Math.pow(2, SCALE[Math.min(Math.max(n-1, 0), SCALE.length-1)] / 12); tone(f, 0, .35, 'sine', .2); tone(f*2, .02, .25, 'sine', .05); },
  coin(){ tone(988, 0, .08, 'square', .06); tone(1319, .08, .3, 'square', .06); },
  off(){ tone(330, 0, .14, 'triangle', .12); tone(247, .07, .16, 'triangle', .1); },
  fanfare(){ [523,659,784].forEach((f, i) => tone(f, i*.11, .28, 'triangle', .16)); tone(1047, .33, .7, 'triangle', .18); tone(1319, .33, .7, 'sine', .06); },
  click(){ tone(600, 0, .05, 'sine', .07); },
  nope(){ tone(200, 0, .12, 'square', .05); },
};

/* ---------- 움직임 (Element.animate 대신 직접 그리기) ---------- */
const EASE = {
  out: t => 1 - Math.pow(1 - t, 3),
  inout: t => (t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2),
};
function setT(el, f){
  const v = `translate(${f.x}px,${f.y}px) scale(${f.s}) rotate(${f.r}deg)`;
  el.style.webkitTransform = v; el.style.transform = v; el.style.opacity = f.o;
}
const lerp = (a, b, t) => a + (b - a) * t;
// frames: [{at:0~1, x, y, s, r, o}, ...]
function play(el, frames, dur, opts){
  opts = opts || {};
  const t0 = now() + (opts.delay || 0), ease = opts.ease || EASE.out;
  const F = frames.map(f => Object.assign({ x:0, y:0, s:1, r:0, o:1, at:0 }, f));
  setT(el, F[0]);
  const step = () => {
    const p = Math.min(1, (now() - t0) / dur);
    if (p < 0){ raf(step); return; }
    const e = ease(p);
    let i = 0;
    while (i < F.length - 2 && e > F[i+1].at) i++;
    const a = F[i], b = F[i+1], k = Math.max(0, Math.min(1, (e - a.at) / ((b.at - a.at) || 1)));
    setT(el, { x:lerp(a.x,b.x,k), y:lerp(a.y,b.y,k), s:lerp(a.s,b.s,k), r:lerp(a.r,b.r,k), o:lerp(a.o,b.o,k) });
    if (p < 1) raf(step); else if (opts.done) opts.done();
  };
  raf(step);
}

/* ---------- 효과 ---------- */
const fx = $('#fx');
function centerOf(el){ const r = el.getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2]; }
function mk(cls, txt, x, y){
  const e = document.createElement('div'); e.className = cls;
  if (txt != null) e.textContent = txt;
  e.style.left = x + 'px'; e.style.top = y + 'px'; fx.appendChild(e); return e;
}
const rm = e => { if (e.parentNode) e.parentNode.removeChild(e); };
function sparkle(el, color){
  const c = centerOf(el), x = c[0], y = c[1];
  const ring = mk('ring', null, x, y); ring.style.borderColor = color; setTimeout(() => rm(ring), 600);
  for (let i = 0; i < 12; i++){
    const s = mk('spark', ['✦','★','✧','●'][i % 4], x, y);
    s.style.color = i % 3 ? color : '#FFC21A';
    if (i % 4 === 3) s.style.fontSize = '9px';
    const a = Math.PI*2*i/12 + Math.random()*.4, d = 42 + Math.random()*48;
    play(s, [{ at:0, s:.3 }, { at:1, x:Math.cos(a)*d, y:Math.sin(a)*d, s:1.15, r:Math.random()*200, o:0 }], 560 + Math.random()*320, { done: () => rm(s) });
  }
}
function floatText(el, text, minus){
  const c = centerOf(el);
  const t = mk('float-amt' + (minus ? ' minus' : ''), text, c[0], c[1] - 10);
  play(t, [{ at:0, s:.6, o:0 }, { at:.25, y:-20, s:1.15 }, { at:1, y: minus ? 30 : -75, o:0 }], 1000, { done: () => rm(t) });
}
function coinFly(el, amount){
  const c = centerOf(el), sx = c[0], sy = c[1], pill = $('#moneyPill'), pr = pill.getBoundingClientRect();
  const tx = pr.left + 30, ty = pr.top + pr.height/2;
  const n = Math.min(7, 2 + Math.floor(amount / 250));
  for (let i = 0; i < n; i++){
    const co = mk('fly-coin coin', '₩', sx, sy);
    const jx = (Math.random() - .5) * 90, jy = 40 + Math.random() * 60;
    play(co, [{ at:0, s:.5, o:0 }, { at:.22, x:jx, y:-jy, s:1.25 }, { at:1, x:tx - sx, y:ty - sy, s:.55, o:.95 }], 780, {
      delay: i * 75, ease: EASE.inout,
      done: () => {
        rm(co); tone(1568 + i*40, 0, .06, 'square', .03);
        pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
      }
    });
  }
}
function bingoFx(rowEl){
  const c = centerOf(rowEl);
  const b = mk('bingo-pop', 'BINGO!', c[0], c[1]); setTimeout(() => rm(b), 1600);
  rowEl.classList.remove('flash'); void rowEl.offsetWidth; rowEl.classList.add('flash');
  confetti(c[0], c[1], 90); sfx.fanfare();
}

/* 꽃가루 (캔버스) */
const cv = $('#confetti'), cx = cv.getContext('2d');
let parts = [], running = false;
const CCOL = ['#2F6BE6','#F2711C','#14B52C','#FFB400','#FF4F79','#8B5CF6'];
function fitCanvas(){ const dpr = window.devicePixelRatio || 1; cv.width = innerWidth*dpr; cv.height = innerHeight*dpr; cx.setTransform(dpr,0,0,dpr,0,0); }
function confetti(x, y, n, rain){
  n = n || 80;
  for (let i = 0; i < n; i++){
    const p = rain
      ? { x: Math.random()*innerWidth, y: -20 - Math.random()*innerHeight*.6, vx:(Math.random()-.5)*2, vy: 2 + Math.random()*4, g:.12 }
      : { x, y, vx:(Math.random()-.5)*16, vy:-Math.random()*15 - 4, g:.38 };
    parts.push(Object.assign(p, { s: 6 + Math.random()*7, r: Math.random()*6, vr:(Math.random()-.5)*.35, c: CCOL[i % CCOL.length], circle: Math.random() < .3 }));
  }
  if (!running){ running = true; fitCanvas(); raf(tick); }
}
function tick(){
  cx.clearRect(0, 0, innerWidth, innerHeight);
  parts.forEach(p => {
    p.vy += p.g; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
    cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
    if (p.circle){ cx.beginPath(); cx.arc(0, 0, p.s/2, 0, 7); cx.fill(); } else cx.fillRect(-p.s/2, -p.s/4, p.s, p.s/2);
    cx.restore();
  });
  parts = parts.filter(p => p.y < innerHeight + 30);
  if (parts.length) raf(tick); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
}

/* 숫자 굴러가기 */
function tween(el, a, b, dur, delay){
  dur = dur || 700;
  const token = el._tw = (el._tw || 0) + 1, t0 = now() + (delay || 0);
  const f = () => {
    if (el._tw !== token) return;
    const p = Math.min(1, Math.max(0, (now() - t0) / dur)), e = 1 - Math.pow(1-p, 3);
    el.textContent = fmt(a + (b - a) * e);
    if (p < 1) raf(f);
  };
  raf(f);
}

/* 알림 & 창 */
let toastT;
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1900); }
function openModal(html){ $('#sheet').innerHTML = html; $('#modal').classList.add('on'); return $('#sheet'); }
function closeModal(){ $('#modal').classList.remove('on'); }
function ask(msg, yes, no){
  return new Promise(res => {
    const sh = openModal(`<div class="ask"><p>${msg}</p><div class="row"><button class="pbtn" data-a="0">${no || '취소'}</button><button class="pbtn danger" data-a="1">${yes || '확인'}</button></div></div>`);
    sh.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { closeModal(); res(b.getAttribute('data-a') === '1'); }; });
  });
}
function rewardModal(list){
  const won = list.reduce((s, e) => s + e.won, 0), top = list[list.length-1];
  const sh = openModal(`<div class="reward-pop"><div class="trophy">🏆</div>
    <h2>${top.label} 연속 빙고 성공!</h2><div class="won">+${fmt(won)}원</div>
    <p>습관 보상이 용돈에 쌓였어요 🎉</p><button class="big-ok">야호! 받기</button></div>`);
  confetti(0, 0, 140, true); sfx.fanfare(); setTimeout(() => sfx.fanfare(), 450);
  sh.querySelector('.big-ok').onclick = () => { sfx.coin(); closeModal(); };
}

/* =====================================================================
   현황판
   ===================================================================== */
let homeType = 'habit', curKid = KIDS[0].id, kidType = 'habit';
let weekStart = weekStartOf(START_D), calMonth = new Date(START_D.getFullYear(), START_D.getMonth(), 1);
const shown = {};

function todayText(){ const d = new Date(); return `${d.getMonth()+1}월 ${d.getDate()}일 (${WD[d.getDay()]})`; }
function dayCountText(){
  const tk = todayKey();
  if (tk < START) return `챌린지 시작까지 <b>D-${Math.round((START_D - parse(tk)) / 864e5)}</b>`;
  if (tk > END) return `챌린지 <b>종료</b> · 수고했어요!`;
  return `챌린지 <b>${DAYS.indexOf(tk)+1}일차</b> / ${DAYS.length}일`;
}
function ringSVG(p, color){
  const size = 92, sw = 10, r = (size - sw)/2, c = 2*Math.PI*r;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="#EEF0F7" stroke-width="${sw}"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c*(1-Math.min(1, p))}" transform="rotate(-90 ${size/2} ${size/2})"/></svg>`;
}
function renderHome(){
  $('#todayLabel').textContent = todayText();
  $('#dayCount').innerHTML = dayCountText();
  $('#soundBtn').textContent = S.settings.sound ? '🔊' : '🔇';
  const row = $('#kidsRow');
  row.innerHTML = KIDS.map((kd, i) => {
    const s = stats(kd.id);
    // 긴 템플릿 하나는 변환기(build.py)가 감당 못 해서 조각으로 나눔
    const card = [
      `<button class="kid-card" data-kid="${kd.id}" style="--c:${kd.color};--cd:${kd.deep};--cs:${kd.soft}">`,
      `<span class="tab">${kd.tab}</span><div class="kc-in"><div class="kc-av flexc">${kd.emoji}</div>`,
      `<div class="kc-main"><div class="kc-name">${kd.name}</div>`,
      `<div class="kc-total"><small>누적 용돈</small>${fmt(s.total)}원</div>`,
      `<div class="kc-sub">용돈 ${fmt(s.allowTotal)} + 습관보상 ${fmt(s.rewardWon)}</div>`,
      `<div class="kc-chips"><span>🔥 ${s.current}일 연속</span><span>💰 오늘 +${fmt(s.todayWon)}</span></div></div>`,
      `<div class="kc-ring">${ringSVG(s.todayCnt / s.n, kd.color)}`,
      `<div class="lbl flexc"><div><small>오늘 습관</small>${s.todayCnt}/${s.n}</div></div></div></div>`,
      `<span class="kc-go">들어가기 ▶</span></button>`,
    ].join('');
    return i === 1 ? `<div class="vs flexc">VS</div>` + card : card;
  }).join('');
  row.querySelectorAll('.kid-card').forEach(b => { b.onclick = () => { sfx.click(); goKid(b.getAttribute('data-kid')); }; });
  document.querySelectorAll('#homeSeg button').forEach(b => b.classList.toggle('on', b.getAttribute('data-type') === homeType));
  $('#legend').innerHTML = KIDS.map(k => `<span><i style="background:${k.color}"></i>${k.name}</span>`).join('');
  renderChart(); renderCompare();
}

function barPath(x, y, w, h, r){
  if (h <= 0) return '';
  r = Math.min(r, w/2, h);
  return `M${x},${y+h}V${y+r}Q${x},${y} ${x+r},${y}H${x+w-r}Q${x+w},${y} ${x+w},${y+r}V${y+h}Z`;
}
let chartState = null;
function renderChart(){
  const box = $('#chart'), tip = $('#tip');
  const W = box.clientWidth, H = box.clientHeight;
  if (!W || !H) return;
  const padL = 46, padR = 8, padT = 12, padB = 40, pw = W - padL - padR, ph = H - padT - padB;
  const tk = todayKey(), habit = homeType === 'habit';
  const vals = KIDS.map(kd => DAYS.map(k => (k > tk ? null : habit ? habitCount(kd.id, k) / habitN(kd.id) * 100 : allowWon(kd.id, k))));
  let max = 100, step = 25;
  if (!habit){
    const all = [].concat.apply([], vals).filter(v => v != null);
    const raw = Math.max.apply(null, [2000].concat(all));
    step = raw <= 2000 ? 500 : raw <= 4000 ? 1000 : 2000; max = Math.ceil(raw / step) * step;
  }
  const y = v => padT + ph - v / max * ph;
  const gw = pw / DAYS.length, gap = 2, bw = Math.max(2, Math.min(16, (gw - 4 - gap) / 2));
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><g class="grid">`;
  for (let v = 0; v <= max; v += step) s += `<line x1="${padL}" x2="${W-padR}" y1="${y(v)}" y2="${y(v)}"/>`;
  s += `</g><g class="axis">`;
  for (let v = 0; v <= max; v += step) s += `<text x="${padL-8}" y="${y(v)+4}" text-anchor="end">${habit ? v + '%' : fmt(v)}</text>`;
  const ti = DAYS.indexOf(tk);
  if (ti >= 0) s += `<rect x="${padL+ti*gw+1}" y="${padT-4}" width="${gw-2}" height="${ph+8}" rx="6" fill="#FFF3C9"/>`;
  const every = gw < 15 ? 2 : 1;
  DAYS.forEach((k, i) => {
    const d = parse(k), cxp = padL + i*gw + gw/2;
    if (i % every === 0 || k === tk) s += `<text x="${cxp}" y="${H-padB+16}" text-anchor="middle" style="${k === tk ? 'fill:#27304F;font-weight:900' : d.getDay() === 0 ? 'fill:#E5484D' : ''}">${d.getDate()}</text>`;
  });
  s += `</g><g class="mon">`;
  DAYS.forEach((k, i) => { const d = parse(k); if (i === 0 || d.getDate() === 1) s += `<text x="${padL+i*gw+2}" y="${H-4}">${d.getMonth()+1}월</text><line x1="${padL+i*gw}" x2="${padL+i*gw}" y1="${H-padB+4}" y2="${H-12}" stroke="#C9D3F2"/>`; });
  s += `</g><g>`;
  DAYS.forEach((k, i) => {
    const x0 = padL + i*gw + (gw - (bw*2 + gap)) / 2;
    KIDS.forEach((kd, j) => {
      const v = vals[j][i]; if (v == null || v <= 0) return;
      const yy = y(v);
      s += `<path d="${barPath(x0 + j*(bw+gap), yy, bw, padT+ph-yy, 4)}" fill="${kd.color}"/>`;
    });
    if (habit) KIDS.forEach((kd, j) => { if (k <= tk && dayPass(kd.id, k)) s += `<text x="${x0 + j*(bw+gap) + bw/2}" y="${y(100)-3}" text-anchor="middle" font-size="${Math.min(11, bw+3)}">⭐</text>`; });
  });
  s += `</g><line x1="${padL}" x2="${W-padR}" y1="${padT+ph}" y2="${padT+ph}" stroke="#9AA6CC"/><g>`;
  DAYS.forEach((k, i) => { s += `<rect class="hit" data-i="${i}" x="${padL+i*gw}" y="0" width="${gw}" height="${H}" fill="transparent"/>`; });
  s += `</g></svg>`;
  box.innerHTML = s; box.appendChild(tip);
  chartState = { vals, habit, gw, padL, padT, W };
}
// 막대 위를 누르거나 문지르면 그날 숫자 보기 (터치·마우스 모두)
function chartTip(e){
  const tip = $('#tip'), box = $('#chart'), st = chartState;
  if (!st) return;
  const p = e.touches && e.touches.length ? e.touches[0] : e;
  const r = box.getBoundingClientRect(), x = p.clientX - r.left;
  const i = Math.floor((x - st.padL) / st.gw);
  if (i < 0 || i >= DAYS.length){ tip.style.opacity = 0; return; }
  const k = DAYS[i], d = parse(k);
  const lines = KIDS.map((kd, j) => {
    const v = st.vals[j][i];
    const txt = v == null ? '아직이에요' : st.habit ? `${Math.round(v)}% (${habitCount(kd.id, k)}/${habitN(kd.id)})${dayPass(kd.id, k) ? ' 🎯' : ''}` : `${fmt(v)}원`;
    return `<div><i style="background:${kd.color}"></i>${kd.name} <b style="display:inline;margin:0">${txt}</b></div>`;
  }).join('');
  tip.innerHTML = `<b>${d.getMonth()+1}월 ${d.getDate()}일 (${WD[d.getDay()]})</b>${lines}`;
  const cxp = st.padL + i*st.gw + st.gw/2;
  tip.style.left = Math.min(Math.max(0, cxp - tip.offsetWidth/2), st.W - tip.offsetWidth) + 'px';
  tip.style.top = st.padT + 'px';
  tip.style.opacity = 1;
}
['touchstart','touchmove','mousemove','mousedown'].forEach(ev => $('#chart').addEventListener(ev, chartTip));
$('#chart').addEventListener('mouseleave', () => { $('#tip').style.opacity = 0; });

function renderCompare(){
  const st = KIDS.map(kd => Object.assign({ kd }, stats(kd.id)));
  const maxT = Math.max.apply(null, [1].concat(st.map(s => s.total)));
  const lead = st[0].total === st[1].total ? -1 : st[0].total > st[1].total ? 0 : 1;
  let h = `<h3>💰 누적 용돈 레이스</h3>`;
  h += st.map((s, i) => `<div class="race">
      <div class="race-top"><span style="color:${s.kd.deep}">${s.kd.emoji} ${s.kd.name}${lead === i ? ' 👑' : ''}</span><b>${fmt(s.total)}원</b></div>
      <div class="race-track"><div class="race-fill" style="width:${Math.max(5, s.total / maxT * 100)}%;background:${s.kd.color}"><span class="coin">₩</span></div></div>
      <small>용돈 ${fmt(s.allowTotal)}원 + 습관보상 ${fmt(s.rewardWon)}원</small></div>`).join('');
  const rows = [
    ['🔥 현재 연속', s => s.current, v => v + '일'],
    ['🏅 최장 연속', s => s.best, v => v + '일'],
    ['🎯 빙고한 날', s => s.perfect, v => v + '일'],
    ['📈 평균 달성률', s => s.avg, v => Math.round(v*100) + '%'],
    ['💰 오늘 용돈', s => s.todayWon, v => fmt(v) + '원'],
  ];
  h += `<h3>⚔️ 습관 대결</h3><table class="vs-table"><tr><th></th>${st.map(s => `<th style="color:${s.kd.deep}">${s.kd.name}</th>`).join('')}</tr>`;
  rows.forEach(row => {
    const lab = row[0], get = row[1], f = row[2], a = get(st[0]), b = get(st[1]);
    const cls = (x, z) => (x === z ? '' : x > z ? 'win' : 'lose');
    h += `<tr><td>${lab}</td><td class="${cls(a, b)}">${f(a)}${a > b && a > 0 ? ' 👑' : ''}</td><td class="${cls(b, a)}">${f(b)}${b > a && b > 0 ? ' 👑' : ''}</td></tr>`;
  });
  h += `</table>`;
  $('#compare').innerHTML = h;
}

/* =====================================================================
   개인 화면
   ===================================================================== */
const MIN_W = weekStartOf(START_D), MAX_W = weekStartOf(END_D);
const clampWeek = d => (d < MIN_W ? new Date(MIN_W.getTime()) : d > MAX_W ? new Date(MAX_W.getTime()) : d);
function goKid(kid){
  curKid = kid; kidType = homeType;
  document.body.setAttribute('data-kid', kid);
  const t = parse(todayKey());
  weekStart = clampWeek(weekStartOf(t));
  const cm = t < START_D ? START_D : t > END_D ? END_D : t;
  calMonth = new Date(cm.getFullYear(), cm.getMonth(), 1);
  shown[kid] = stats(kid).total;
  show('kid'); renderKid();
}
function goHome(){ show('home'); renderHome(); }
function show(id){ document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }

function renderKid(){
  const kd = KID[curKid];
  $('#whoAv').textContent = kd.emoji; $('#whoName').textContent = kd.name;
  document.querySelectorAll('#kidSeg button').forEach(b => b.classList.toggle('on', b.getAttribute('data-type') === kidType));
  $('#moneyVal').textContent = fmt(shown[curKid] != null ? shown[curKid] : stats(curKid).total);
  renderPlanner(); renderMiniCal(); renderReward();
}
function renderPlanner(){
  const kd = KID[curKid], habit = kidType === 'habit', tk = todayKey();
  const items = habit ? kd.habits.map((l, i) => ({ label:l, icon:kd.icons[i] })) : ALLOW.map(a => ({ label:a.name, icon:a.icon, won:a.won }));
  const g = $('#wgrid');
  g.className = 'wgrid ' + kidType;
  // 칸 최소 너비 합 — CSS의 .lc/.rc/.ic-col 값과 맞춤 (좁으면 가로로 밀어서 봄)
  const mid = window.matchMedia && matchMedia('(max-width:1100px)').matches;
  const colW = mid ? (habit ? 40 : 48) : (habit ? 44 : 54), gapW = mid ? 4 : 5, sideW = mid ? 114 : 130;
  g.style.minWidth = (sideW + items.length * colW + (items.length + 1) * gapW + 12) + 'px';
  $('#ptype').className = 'ptype ' + kidType;
  $('#ptype').textContent = habit ? '✅ 습관 빙고' : '💰 용돈 모으기';
  const we = addDays(weekStart, 6);
  $('#weekLabel').textContent = `${weekStart.getMonth()+1}.${weekStart.getDate()} – ${we.getMonth()+1}.${we.getDate()}`;
  $('#prevW').disabled = weekStart <= MIN_W; $('#nextW').disabled = weekStart >= MAX_W;

  let h = `<div class="wrow head"><div class="lc"></div>${items.map(it =>
    `<div class="hc ic-col"><span class="ic">${it.icon}</span>${it.label.replace(/\n/g, '<br>')}${it.won ? `<span class="won">${fmt(it.won)}원</span>` : ''}</div>`).join('')}<div class="hc rc">${habit ? '결과' : '합계'}</div></div>`;
  for (let i = 0; i < 7; i++){
    const d = addDays(weekStart, i), k = key(d), inP = inPeriod(k), fut = k > tk, isT = k === tk;
    h += `<div class="wrow${isT ? ' today' : ''}" data-row="${k}">
      <div class="dl lc${d.getDay() === 0 ? ' sun' : d.getDay() === 6 ? ' sat' : ''}${inP ? '' : ' dim'}"><b>${d.getMonth()+1}.${d.getDate()}</b><span>${WD[d.getDay()]}요일</span>${isT ? '<span class="tt">TODAY</span>' : ''}</div>`;
    items.forEach((it, j) => {
      if (!inP){ h += `<div class="cell out ic-col"></div>`; return; }
      if (habit){
        const on = !!(S.habit[curKid][k] || [])[j];
        h += `<button class="cell h ic-col${on ? ' on' : ''}${fut ? ' lock' : ''}" data-k="${k}" data-i="${j}">${on ? '<span class="chk">✓</span>' : `<span class="ghost">${it.icon}</span>`}</button>`;
      } else {
        const c = (S.allow[curKid][k] || [])[j] || 0, multi = ALLOW[j].multi;
        h += `<button class="cell a ic-col${c ? ' on' : ''}${fut ? ' lock' : ''}" data-k="${k}" data-i="${j}">${c
          ? `<span class="amt">${multi ? `${c}시간<small>+${fmt(c*it.won)}</small>` : '+' + fmt(it.won)}</span>${multi && c > 1 ? `<span class="cnt">×${c}</span>` : ''}`
          : `<span class="coin-o">${it.won >= 1000 ? (it.won/1000) + '천' : it.won}</span>`}</button>`;
      }
    });
    if (!inP) h += `<div class="rc"></div>`;
    else if (habit){
      const c = habitCount(curKid, k), n = habitN(curKid);
      h += dayPass(curKid, k) && !fut ? `<div class="res rc bingo"><span class="stamp">BINGO</span></div>`
        : `<div class="res rc"><b>${c}</b>/${n}<div class="mini"><i style="width:${c/n*100}%"></i></div></div>`;
    } else {
      const w = allowWon(curKid, k);
      h += `<div class="res rc money">${w ? `<b>+${fmt(w)}</b>` : '<span style="color:#C3C8D8">0</span>'}</div>`;
    }
    h += `</div>`;
  }
  g.innerHTML = h;
  $('#plannerFoot').innerHTML = habit
    ? `하루에 <b>${need(curKid)}개${need(curKid) === habitN(curKid) ? ' 모두' : ' 이상'}</b> 하면 🎯빙고! 빙고가 이어지면 &nbsp;4일 <b>5천</b> · 7일 <b>1만</b> · 2주 <b>2.5만</b> · 4주 <b>6만</b>원`
    : `칸을 누르면 용돈이 쌓여요 💰 &nbsp;도서관은 누를 때마다 <b>1시간씩</b> (최대 5시간, 한 번 더 누르면 0)`;
}

function renderMiniCal(){
  const habit = kidType === 'habit', tk = todayKey(), y = calMonth.getFullYear(), m = calMonth.getMonth();
  const first = new Date(y, m, 1), last = new Date(y, m+1, 0);
  const minM = new Date(START_D.getFullYear(), START_D.getMonth(), 1), maxM = new Date(END_D.getFullYear(), END_D.getMonth(), 1);
  const col = habit ? KID[curKid].color : GOLD;
  const maxAllow = Math.max.apply(null, [1000].concat(DAYS.map(k => allowWon(curKid, k))));
  const we = addDays(weekStart, 6);
  let h = `<div class="mc-head"><button id="pm" ${first <= minM ? 'disabled' : ''}>◀</button><b>${y}년 ${m+1}월</b><button id="nm" ${first >= maxM ? 'disabled' : ''}>▶</button></div><div class="mc-grid">`;
  h += WD.map((w, i) => `<div class="mc-wd${i === 0 ? ' sun' : i === 6 ? ' sat' : ''}">${w}</div>`).join('');
  for (let i = 0; i < first.getDay(); i++) h += `<div class="mc-d blank"></div>`;
  for (let dd = 1; dd <= last.getDate(); dd++){
    const d = new Date(y, m, dd), k = key(d);
    if (!inPeriod(k)){ h += `<div class="mc-d out">${dd}</div>`; continue; }
    const p = k > tk ? 0 : habit ? habitCount(curKid, k) / habitN(curKid) : allowWon(curKid, k) / maxAllow;
    const bg = p > 0 ? `background:${mixWhite(col, .18 + p*.82)};${p > .55 ? 'color:#fff' : ''}` : '';
    const star = k <= tk && (habit ? dayPass(curKid, k) : allowWon(curKid, k) > 0) ? `<span class="st">${habit ? '⭐' : '💰'}</span>` : '';
    h += `<button class="mc-d${d >= weekStart && d <= we ? ' sel' : ''}${k === tk ? ' today' : ''}" data-k="${k}" style="${bg}">${dd}${star}</button>`;
  }
  h += `</div><div class="mc-legend">적게<i style="background:${mixWhite(col, .25)}"></i><i style="background:${mixWhite(col, .6)}"></i><i style="background:${col}"></i> &nbsp;많이</div>`;
  const box = $('#miniCal'); box.innerHTML = h;
  box.querySelector('#pm').onclick = () => { calMonth = new Date(y, m-1, 1); sfx.click(); renderMiniCal(); };
  box.querySelector('#nm').onclick = () => { calMonth = new Date(y, m+1, 1); sfx.click(); renderMiniCal(); };
  box.querySelectorAll('.mc-d[data-k]').forEach(b => { b.onclick = () => { weekStart = clampWeek(weekStartOf(parse(b.getAttribute('data-k')))); sfx.click(); renderPlanner(); renderMiniCal(); }; });
}

function renderReward(){
  const box = $('#rewardCard'), s = stats(curKid), tk = todayKey();
  if (kidType === 'habit'){
    const next = REWARDS.find(r => r.days > s.current);
    let sub;
    if (!inPeriod(tk)) sub = tk > END ? '챌린지가 끝났어요. 정말 멋졌어요! 👏' : '곧 챌린지가 시작돼요!';
    else if (s.todayDone) sub = `오늘 빙고 완료! 🎯 ${next ? `<b>${next.days - s.current}일</b> 더 하면 <b>+${fmt(next.won)}원</b>` : '최고 보상까지 달성! 👑'}`;
    else sub = `오늘도 빙고하면 <b>${s.current + 1}일 연속!</b>${next && next.days === s.current + 1 ? ` → <b>+${fmt(next.won)}원 🎁</b>` : ''}`;
    // 보상 단계는 같은 간격으로 놓고, 막대는 단계 사이를 비례로 채움
    const seg = 100 / REWARDS.length;
    let fill = 0;
    REWARDS.forEach((r, i) => { const prev = i ? REWARDS[i-1].days : 0; fill += seg * Math.max(0, Math.min(1, (s.current - prev) / (r.days - prev))); });
    box.innerHTML = `<h3>🔥 연속 빙고 보상</h3>
      <div class="streak-big"><span class="fl">🔥</span>${s.current}<small>일 연속</small></div>
      <div class="streak-sub">${sub}</div>
      <div class="track"><div class="bar"><div class="fill" style="width:${fill}%"></div></div>
        ${REWARDS.map((r, i) => `<div class="node${s.current >= r.days ? ' got' : ''}" style="left:${(i+1)*seg}%"><div class="dot">${s.current >= r.days ? '🎁' : '🔒'}</div><small>${r.label}<br>${r.won >= 10000 ? (r.won/10000) + '만' : (r.won/1000) + '천'}원</small></div>`).join('')}
      </div>
      <div class="earned">${s.earned.length ? s.earned.map(e => `<span>✓ ${e.label} 연속 +${fmt(e.won)}</span>`).join('') : '<span style="background:#F3F4F9;color:#5B6482">아직 받은 보상이 없어요 — 4일 연속에 도전!</span>'}</div>
      <div class="kv"><span>습관 보상 합계</span><b>${fmt(s.rewardWon)}원</b></div>
      <div class="kv"><span>최장 연속 / 빙고한 날</span><b>${s.best}일 / ${s.perfect}일</b></div>`;
  } else {
    let best = null;
    DAYS.forEach(k => { const w = allowWon(curKid, k); if (w > 0 && (!best || w > best.w)) best = { k, w }; });
    let week = 0;
    for (let i = 0; i < 7; i++){ const k = key(addDays(weekStart, i)); if (inPeriod(k)) week += allowWon(curKid, k); }
    box.innerHTML = `<h3>🏦 내 용돈 통장</h3>
      <div class="kv"><span>오늘 번 용돈</span><b>+${fmt(s.todayWon)}원</b></div>
      <div class="kv"><span>이 주(${mdLabel(key(weekStart))}~) 용돈</span><b>${fmt(week)}원</b></div>
      <div class="kv"><span>최고 기록일</span><b>${best ? `${mdLabel(best.k)} · ${fmt(best.w)}원` : '-'}</b></div>
      <div class="kv"><span>챌린지 용돈 합계</span><b>${fmt(s.allowTotal)}원</b></div>
      <div class="kv"><span>+ 습관 빙고 보상</span><b>${fmt(s.rewardWon)}원</b></div>
      <div class="kv big"><span>💰 총 누적</span><b>${fmt(s.total)}원</b></div>`;
  }
}

/* ---------- 칸 누르기 ---------- */
$('#wgrid').addEventListener('click', e => {
  const c = e.target.closest('.cell[data-k]'); if (!c) return;
  const k = c.getAttribute('data-k'), i = +c.getAttribute('data-i');
  if (k > todayKey()){ sfx.nope(); toast('🔒 아직 오지 않은 날이에요!'); return; }
  if (kidType === 'habit') tapHabit(c, k, i); else tapAllow(c, k, i);
});
function cellEl(k, i){ return document.querySelector(`#wgrid .cell[data-k="${k}"][data-i="${i}"]`); }
function rowEl(k){ return document.querySelector(`#wgrid .wrow[data-row="${k}"]`); }
function refreshAfterTap(k, i){
  renderPlanner(); renderMiniCal(); renderReward();
  const nc = cellEl(k, i);
  if (nc) nc.classList.add('pop');
  return nc;
}
function updateMoney(delay){
  const v = stats(curKid).total, from = shown[curKid] != null ? shown[curKid] : v;
  shown[curKid] = v;
  if (from !== v) tween($('#moneyVal'), from, v, 700, delay || 0);
}
function tapHabit(el, k, i){
  const n = habitN(curKid), before = streakInfo(curKid), wasPass = dayPass(curKid, k);
  const arr = S.habit[curKid][k] || (S.habit[curKid][k] = Array(n).fill(0));
  arr[i] = arr[i] ? 0 : 1; save();
  const nc = refreshAfterTap(k, i) || el;
  if (arr[i]){ sparkle(nc, KID[curKid].color); sfx.ding(habitCount(curKid, k)); }
  else sfx.off();
  const after = streakInfo(curKid);
  if (!wasPass && dayPass(curKid, k)) setTimeout(() => { const r = rowEl(k); if (r) bingoFx(r); }, 180);
  // 연속 기록이 이어붙으면 시작일이 바뀌므로, 같은 단계(days)끼리 짝지어 새로 생긴 보상만 고름
  const pool = before.earned.slice();
  const fresh = after.earned.filter(e => {
    const j = pool.findIndex(b => b.days === e.days);
    if (j >= 0){ pool.splice(j, 1); return false; }
    return true;
  });
  const lost = before.rewardWon - after.rewardWon;
  if (fresh.length){
    setTimeout(() => {
      rewardModal(fresh);
      const r = rowEl(k);
      coinFly((r && r.querySelector('.res')) || $('#moneyPill'), fresh.reduce((s, e) => s + e.won, 0));
      updateMoney(600);
    }, 1300);
  } else {
    if (lost > 0) floatText($('#moneyPill'), `-${fmt(lost)}원`, true);
    updateMoney();
  }
}
function tapAllow(el, k, i){
  const it = ALLOW[i];
  const arr = S.allow[curKid][k] || (S.allow[curKid][k] = Array(ALLOW.length).fill(0));
  const old = arr[i] || 0, nv = it.multi ? (old >= (it.max || 5) ? 0 : old + 1) : (old ? 0 : 1);
  arr[i] = nv; save();
  const delta = (nv - old) * it.won;
  const nc = refreshAfterTap(k, i) || el;
  if (delta > 0){
    sparkle(nc, GOLD); sfx.coin(); floatText(nc, `+${fmt(delta)}원`);
    coinFly(nc, delta); updateMoney(650);
  } else {
    sfx.off(); floatText(nc, `-${fmt(-delta)}원`, true); updateMoney();
  }
}

/* ---------- 토글·버튼 연결 ---------- */
$('#homeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; homeType = b.getAttribute('data-type'); sfx.click(); renderHome(); });
$('#kidSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; kidType = b.getAttribute('data-type'); sfx.click(); renderKid(); });
$('#backBtn').onclick = () => { sfx.click(); goHome(); };
function syncCal(){
  // 보이는 주의 대부분이 속한 달로 미니 달력 이동 (기간 내로 제한)
  let mid = addDays(weekStart, 3);
  if (mid < START_D) mid = START_D;
  if (mid > END_D) mid = END_D;
  calMonth = new Date(mid.getFullYear(), mid.getMonth(), 1);
}
function moveWeek(d){ weekStart = clampWeek(d); syncCal(); sfx.click(); renderPlanner(); renderMiniCal(); }
$('#prevW').onclick = () => moveWeek(addDays(weekStart, -7));
$('#nextW').onclick = () => moveWeek(addDays(weekStart, 7));
$('#thisW').onclick = () => moveWeek(weekStartOf(parse(todayKey())));
$('#soundBtn').onclick = () => { S.settings.sound = !S.settings.sound; save(); initAudio(); sfx.click(); renderHome(); };

/* =====================================================================
   키오스크(화면 고정) 모드
   - 안드로이드/PC: 전체화면 API
   - iPad(iOS): 웹페이지가 전체화면을 켤 수 없으므로 '홈 화면에 추가'로 연 앱 모드 사용
   ===================================================================== */
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
const STANDALONE = window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
let kioskOn = false, wakeLock = null;
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsSupported = !IOS && !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
function enterKiosk(){
  const el = document.documentElement;
  if (fsSupported){
    try{
      if (!fsEl()){
        const fn = el.requestFullscreen || el.webkitRequestFullscreen;
        const p = fn.call(el);
        if (p && p.catch) p.catch(() => {});
      }
    }catch(e){}
    try{ if (screen.orientation && screen.orientation.lock){ const p = screen.orientation.lock('landscape'); if (p && p.catch) p.catch(() => {}); } }catch(e){}
  }
  requestWake();
}
function requestWake(){
  try{
    if ('wakeLock' in navigator && !wakeLock){
      navigator.wakeLock.request('screen').then(w => { wakeLock = w; w.addEventListener('release', () => { wakeLock = null; }); }).catch(() => {});
    }
  }catch(e){}
}
function exitKiosk(){ kioskOn = false; try{ (document.exitFullscreen || document.webkitExitFullscreen).call(document); }catch(e){} }
['fullscreenchange','webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => {
  $('#resume').classList.toggle('on', kioskOn && fsSupported && !fsEl());
}));
$('#resumeBtn').onclick = () => { $('#resume').classList.remove('on'); enterKiosk(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && kioskOn) requestWake(); });

// 뒤로가기 = 현황판으로 (페이지를 떠나지 않음)
function trapBack(){ try{ history.pushState({ k:1 }, '', location.href); }catch(e){} }
window.addEventListener('popstate', () => { if (!kioskOn) return; trapBack(); if (isOn('kid')) goHome(); closeModal(); });
window.addEventListener('beforeunload', e => { if (kioskOn && !IOS){ e.preventDefault(); e.returnValue = ''; } });
// 길게 누르기 메뉴 / 확대 / 화면 출렁임 / 새로고침 단축키 막기
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive:false });
const SCROLLERS = '.screen, .grid-wrap, .sheet, .compare';
document.addEventListener('touchmove', e => {
  if (e.touches.length > 1){ e.preventDefault(); return; }
  // 실제로 스크롤할 게 있는 곳에서만 움직이게 — 나머지는 iOS 화면 출렁임 방지
  let el = e.target;
  while (el && el !== document.body){
    if (el.matches && el.matches(SCROLLERS) && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) return;
    el = el.parentNode;
  }
  e.preventDefault();
}, { passive:false });
document.addEventListener('keydown', e => {
  if (!kioskOn) return;
  const k = (e.key || '').toLowerCase();
  if (k === 'f5' || e.keyCode === 116 || ((e.ctrlKey || e.metaKey) && 'rpsolt+-=0n'.indexOf(k) >= 0 && k.length === 1)) e.preventDefault();
});

// 시작
$('#startBtn').onclick = () => {
  initAudio(); sfx.fanfare(); kioskOn = true; trapBack(); enterKiosk();
  goHome();
};

/* ---------- 자동 복귀 & 날짜 바뀜 ---------- */
let lastTouch = now(), lastDay = todayKey();
const touched = () => { lastTouch = now(); initAudio(); };
document.addEventListener('touchstart', touched, true);   // iOS :active 표시에도 필요
document.addEventListener('touchend', initAudio, true);
document.addEventListener('mousedown', touched, true);
setInterval(() => {
  if (S.settings.idle && isOn('kid') && !isOn('modal') && now() - lastTouch > IDLE_MS) goHome();
  if (todayKey() !== lastDay){ lastDay = todayKey(); if (isOn('home')) renderHome(); if (isOn('kid')) renderKid(); }
}, 15000);
let rzT;
window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (isOn('home')) renderChart(); if (running) fitCanvas(); }, 150); });
window.addEventListener('orientationchange', () => setTimeout(() => { if (isOn('home')) renderChart(); }, 400));

/* =====================================================================
   부모 메뉴 — 오른쪽 아래 ⚙️ 를 2초 누르기 → 비밀번호 (기본 1234)
   ===================================================================== */
const gear = $('#gear');
let holdT;
const startHold = e => { e.preventDefault(); gear.classList.add('hold'); clearTimeout(holdT); holdT = setTimeout(() => { gear.classList.remove('hold'); openPin(); }, 2000); };
const endHold = () => { clearTimeout(holdT); gear.classList.remove('hold'); };
gear.addEventListener('touchstart', startHold);
gear.addEventListener('mousedown', startHold);
['touchend','touchcancel','mouseup','mouseleave'].forEach(ev => gear.addEventListener(ev, endHold));

function pinPad(title, onFull){
  let v = '';
  const sh = openModal(`<div class="pin"><h3>${title}</h3><div class="dots"><i></i><i></i><i></i><i></i></div>
    <div class="keys">${[1,2,3,4,5,6,7,8,9,'취소',0,'⌫'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div></div>`);
  const dots = sh.querySelector('.dots');
  const paint = () => dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('f', i < v.length));
  sh.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => {
    const k = b.getAttribute('data-k');
    if (k === '취소'){ closeModal(); return; }
    if (k === '⌫') v = v.slice(0, -1); else if (v.length < 4) v += k;
    paint();
    if (v.length === 4 && !onFull(v)){ dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake'); sfx.nope(); v = ''; setTimeout(paint, 300); }
  }; });
}
function openPin(){ pinPad('🔐 부모님 비밀번호', v => { if (v !== S.settings.pin) return false; parentMenu(); return true; }); }
function parentMenu(){
  const st = S.settings;
  const fsLabel = fsSupported ? `<button class="pbtn" data-act="kiosk">${kioskOn && fsEl() ? '전체화면 해제 (잠금 풀기)' : '전체화면 다시 켜기'}</button>` : '';
  const sh = openModal(`<div class="pmenu"><h3>👨‍👩‍👦 부모님 메뉴</h3>
    <div class="grp"><span>화면</span><div class="row">${fsLabel}
      <button class="pbtn${st.idle ? ' on' : ''}" data-act="idle">3분 후 현황판 자동 복귀 ${st.idle ? 'ON' : 'OFF'}</button>
      <button class="pbtn${st.sound ? ' on' : ''}" data-act="sound">소리 ${st.sound ? 'ON' : 'OFF'}</button></div></div>
    <div class="grp"><span>습관 빙고 기준 (하루에 몇 % 하면 빙고?)</span><div class="row">
      ${[1, .9, .8, .7].map(p => `<button class="pbtn${st.pass === p ? ' on' : ''}" data-pass="${p}">${Math.round(p*100)}%${p === 1 ? ' (전부)' : ''}</button>`).join('')}</div></div>
    <div class="grp"><span>기록 보관</span><div class="row">
      <button class="pbtn" data-act="csv">엑셀(CSV) 내보내기</button>
      <button class="pbtn" data-act="backup">백업 만들기</button>
      <button class="pbtn" data-act="restore">백업 불러오기</button></div></div>
    <div class="grp"><span>관리</span><div class="row">
      <button class="pbtn" data-act="pin">비밀번호 바꾸기</button>
      <button class="pbtn danger" data-act="reset">모든 기록 지우기</button>
      <button class="pbtn" data-act="close">닫기</button></div></div></div>`);
  sh.querySelectorAll('[data-pass]').forEach(b => { b.onclick = () => { st.pass = +b.getAttribute('data-pass'); save(); rerender(); parentMenu(); }; });
  sh.querySelectorAll('[data-act]').forEach(b => { b.onclick = () => {
    const act = b.getAttribute('data-act');
    if (act === 'kiosk'){
      if (kioskOn && fsEl()){ exitKiosk(); closeModal(); toast('🔓 전체화면을 해제했어요'); }
      else { kioskOn = true; enterKiosk(); closeModal(); }
    }
    else if (act === 'idle'){ st.idle = !st.idle; save(); parentMenu(); }
    else if (act === 'sound'){ st.sound = !st.sound; save(); rerender(); parentMenu(); }
    else if (act === 'csv') exportCSV();
    else if (act === 'backup') download(`챌린지백업_${todayKey()}.json`, JSON.stringify(S), 'application/json');
    else if (act === 'restore') restore();
    else if (act === 'pin') pinPad('새 비밀번호 4자리', v => { st.pin = v; save(); closeModal(); toast('🔐 비밀번호를 바꿨어요'); return true; });
    else if (act === 'reset'){
      ask('정말 <b>두 아이의 모든 기록</b>을 지울까요?<br>되돌릴 수 없어요. (먼저 백업을 권장해요)', '모두 지우기').then(ok => {
        if (!ok) return;
        const keep = S.settings; S = blank(); S.settings = keep; save();
        Object.keys(shown).forEach(k => { delete shown[k]; }); rerender(); toast('🗑️ 기록을 모두 지웠어요');
      });
    }
    else if (act === 'close') closeModal();
  }; });
}
function rerender(){ if (isOn('kid')){ shown[curKid] = stats(curKid).total; renderKid(); } else if (isOn('home')) renderHome(); }
// 파일 저장이 안 되는 기기(구형 iPad 등)에서는 내용을 보여 주고 복사하게 함
function showText(title, text){
  const sh = openModal(`<div class="pmenu"><h3>📋 ${title}</h3>
    <p style="font-size:14px;color:#5B6482;margin-bottom:8px;line-height:1.5">이 기기에서는 파일 저장이 안 돼요. 아래 내용을 길게 눌러 <b>전체 선택 → 복사</b>한 뒤 메모나 메일에 붙여 넣어 보관하세요.</p>
    <textarea class="dump" readonly></textarea><div class="row" style="margin-top:10px"><button class="pbtn" data-x>닫기</button></div></div>`);
  sh.querySelector('textarea').value = text;
  sh.querySelector('[data-x]').onclick = closeModal;
}
function download(name, text, type){
  const a = document.createElement('a');
  if (IOS || !('download' in a)){ showText(name, text); return; }
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); rm(a); }, 500);
}
function applyBackup(text){
  try{
    const o = normalize(JSON.parse(text));
    if (!o) throw 0;
    o.settings = Object.assign({}, S.settings, o.settings);
    S = o; save(); Object.keys(shown).forEach(k => { delete shown[k]; }); rerender(); closeModal(); toast('📂 백업을 불러왔어요');
    return true;
  }catch(e){ toast('⚠️ 올바른 백업 내용이 아니에요'); return false; }
}
function restore(){
  const sh = openModal(`<div class="pmenu"><h3>📂 백업 불러오기</h3>
    <p style="font-size:14px;color:#5B6482;margin-bottom:8px;line-height:1.5">'백업 만들기'로 복사해 둔 내용을 아래에 붙여 넣고 불러오기를 누르세요.</p>
    <textarea class="dump" id="restoreTxt"></textarea>
    <div class="row" style="margin-top:10px"><button class="pbtn on" data-go>불러오기</button>${IOS ? '' : '<button class="pbtn" data-file>파일에서 고르기</button>'}<button class="pbtn" data-x>닫기</button></div></div>`);
  sh.querySelector('[data-go]').onclick = () => applyBackup(sh.querySelector('#restoreTxt').value);
  sh.querySelector('[data-x]').onclick = closeModal;
  const fb = sh.querySelector('[data-file]');
  if (fb) fb.onclick = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      const rd = new FileReader(); rd.onload = () => applyBackup(rd.result); rd.readAsText(f);
    };
    inp.click();
  };
}
function exportCSV(){
  const L = [];
  KIDS.forEach(kd => {
    const s = stats(kd.id);
    L.push([`${kd.name} 습관챌린지`]);
    L.push(['날짜'].concat(kd.habits.map(strip), ['달성', '빙고']));
    DAYS.forEach(k => { const a = S.habit[kd.id][k] || []; L.push([mdLabel(k)].concat(kd.habits.map((_, i) => (a[i] ? 'O' : '')), [`${habitCount(kd.id, k)}/${habitN(kd.id)}`, dayPass(kd.id, k) ? 'O' : ''])); });
    L.push(['습관 보상', s.rewardWon].concat(s.earned.map(e => `${e.label} 연속(${mdLabel(e.date)}) ${e.won}`)));
    L.push([]);
    L.push([`${kd.name} 용돈챌린지`]);
    L.push(['날짜'].concat(ALLOW.map(a => `${strip(a.name)}(${a.won})`), ['합계']));
    DAYS.forEach(k => { const a = S.allow[kd.id][k] || []; L.push([mdLabel(k)].concat(ALLOW.map((_, i) => a[i] || ''), [allowWon(kd.id, k)])); });
    L.push(['용돈 합계', s.allowTotal]); L.push(['총 누적(용돈+습관보상)', s.total]); L.push([]); L.push([]);
  });
  const csv = L.map(r => r.map(v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  download(`챌린지기록_${todayKey()}.csv`, '﻿' + csv, 'text/csv;charset=utf-8');
}

/* ---------- 초기 화면 ---------- */
(() => {
  const s = START_D, e = END_D;
  $('#periodText').textContent = `${s.getFullYear()}. ${s.getMonth()+1}. ${s.getDate()} – ${e.getFullYear()}. ${e.getMonth()+1}. ${e.getDate()} · ${DAYS.length}일`;
  $('#startKids').innerHTML = KIDS.map(k => `<span class="sk" style="--c:${k.color}">${k.emoji}<b>${k.name}</b></span>`).join('');
  // iPad Safari에서 그냥 연 경우: 홈 화면에 추가하는 방법 안내
  if (IOS && !STANDALONE) $('#startCard').className += ' show-ios-hint';
})();

// 확인·점검용 (콘솔에서 APP.goKid('jg') 등)
window.APP = { goKid, goHome, stats, DAYS, getS: () => S, setS: o => { S = o; } };
