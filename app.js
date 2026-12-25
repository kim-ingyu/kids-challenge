/* 자동 생성 파일 — 직접 고치지 말고 app.src.js 를 고친 뒤 `python build.py` */
'use strict';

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
  var el = this;
  while (el && el.nodeType === 1) {
    if (el.matches(sel)) return el;el = el.parentNode;
  }
  return null;
};
var now = function now() {
  return window.performance && performance.now ? performance.now() : new Date().getTime();
};
var raf = window.requestAnimationFrame || window.webkitRequestAnimationFrame || function (f) {
  return setTimeout(f, 16);
};

/* ---------- 기본 도구 ---------- */
var $ = function $(s) {
  return document.querySelector(s);
};
var fmt = function fmt(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};
var WD = ['일', '월', '화', '수', '목', '금', '토'];
var KID = {};
KIDS.forEach(function (k) {
  KID[k.id] = k;
});
var GOLD = '#FFB400';
var pad = function pad(n) {
  return (n < 10 ? '0' : '') + n;
};
var key = function key(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
};
var parse = function parse(k) {
  var p = k.split('-');return new Date(+p[0], +p[1] - 1, +p[2]);
};
var addDays = function addDays(d, n) {
  var x = new Date(d.getTime());x.setDate(x.getDate() + n);return x;
};
var weekStartOf = function weekStartOf(d) {
  return addDays(d, -d.getDay());
};
var START_D = parse(START),
    END_D = parse(END);
var DAYS = [];
for (var d = new Date(START_D.getTime()); d <= END_D; d = addDays(d, 1)) {
  DAYS.push(key(d));
}var todayKey = function todayKey() {
  return key(new Date());
};
var inPeriod = function inPeriod(k) {
  return k >= START && k <= END;
};
var mdLabel = function mdLabel(k) {
  var d = parse(k);return d.getMonth() + 1 + '.' + d.getDate();
};
var strip = function strip(s) {
  return s.replace(/\n/g, ' ');
};
var isOn = function isOn(id) {
  return $('#' + id).classList.contains('on');
};
function mixWhite(hex, p) {
  var n = parseInt(hex.slice(1), 16),
      m = function m(c) {
    return Math.round(255 + (c - 255) * p);
  };
  return 'rgb(' + m(n >> 16 & 255) + ',' + m(n >> 8 & 255) + ',' + m(n & 255) + ')';
}

/* ---------- 저장 ---------- */
function blank() {
  var o = { habit: {}, allow: {}, settings: { pass: 1, sound: true, pin: '1234', idle: true } };
  KIDS.forEach(function (k) {
    o.habit[k.id] = {};o.allow[k.id] = {};
  });
  return o;
}
function normalize(s) {
  if (!s || !s.habit || !s.allow) return null;
  KIDS.forEach(function (k) {
    s.habit[k.id] = s.habit[k.id] || {};s.allow[k.id] = s.allow[k.id] || {};
  });
  s.settings = Object.assign({}, blank().settings, s.settings || {});
  return s;
}
function load() {
  try {
    var s = normalize(JSON.parse(localStorage.getItem(LS)));if (s) return s;
  } catch (e) {}
  return blank();
}
var S = load();
function save() {
  try {
    localStorage.setItem(LS, JSON.stringify(S));
  } catch (e) {
    toast('⚠️ 저장 실패 — 개인정보 보호 모드를 꺼 주세요');
  }
}

/* ---------- 계산 ---------- */
var habitN = function habitN(kid) {
  return KID[kid].habits.length;
};
var need = function need(kid) {
  return Math.max(1, Math.ceil(habitN(kid) * S.settings.pass - 1e-9));
};
function habitCount(kid, k) {
  var a = S.habit[kid][k];return a ? a.reduce(function (s, v) {
    return s + (v ? 1 : 0);
  }, 0) : 0;
}
var dayPass = function dayPass(kid, k) {
  return habitCount(kid, k) >= need(kid);
};
function allowWon(kid, k) {
  var a = S.allow[kid][k];return a ? a.reduce(function (s, c, i) {
    return s + (c || 0) * (ALLOW[i] ? ALLOW[i].won : 0);
  }, 0) : 0;
}
var elapsed = function elapsed() {
  var t = todayKey();return DAYS.filter(function (k) {
    return k <= t;
  });
};

function streakInfo(kid) {
  var tk = todayKey(),
      days = elapsed();
  var run = 0,
      runStart = null,
      best = 0;
  var earned = [];
  days.forEach(function (k) {
    if (dayPass(kid, k)) {
      if (run === 0) runStart = k;
      run++;best = Math.max(best, run);
      REWARDS.forEach(function (r) {
        if (run === r.days) earned.push(Object.assign({ id: runStart + '+' + r.days, date: k }, r));
      });
    } else run = 0;
  });
  // 오늘 아직 못 했어도 어제까지의 연속은 살아 있는 것으로 봄
  var i = days.length - 1,
      current = 0;
  if (i >= 0 && days[i] === tk && !dayPass(kid, tk)) i--;
  while (i >= 0 && dayPass(kid, days[i])) {
    current++;i--;
  }
  return { current: current, best: best, earned: earned, todayDone: inPeriod(tk) && dayPass(kid, tk), rewardWon: earned.reduce(function (s, e) {
      return s + e.won;
    }, 0) };
}
function stats(kid) {
  var tk = todayKey(),
      el = elapsed(),
      si = streakInfo(kid),
      n = habitN(kid);
  var allowTotal = DAYS.reduce(function (s, k) {
    return s + allowWon(kid, k);
  }, 0);
  return Object.assign({}, si, {
    n: n, allowTotal: allowTotal, total: allowTotal + si.rewardWon,
    perfect: el.filter(function (k) {
      return dayPass(kid, k);
    }).length,
    avg: el.length ? el.reduce(function (s, k) {
      return s + habitCount(kid, k) / n;
    }, 0) / el.length : 0,
    todayCnt: inPeriod(tk) ? habitCount(kid, tk) : 0,
    todayWon: inPeriod(tk) ? allowWon(kid, tk) : 0
  });
}

/* ---------- 소리 ---------- */
var ac = null;
function initAudio() {
  try {
    if (!ac) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ac = new C();
      // iOS는 터치 안에서 한 번 소리를 내야 이후 소리가 남
      var b = ac.createBuffer(1, 1, 22050),
          src = ac.createBufferSource();
      src.buffer = b;src.connect(ac.destination);
      if (src.start) src.start(0);else if (src.noteOn) src.noteOn(0);
    }
    if (ac.state === 'suspended' && ac.resume) ac.resume();
  } catch (e) {}
}
function tone(f, t0, dur, type, vol) {
  if (!ac || !S.settings.sound) return;
  try {
    var t = ac.currentTime + t0,
        o = ac.createOscillator(),
        g = ac.createGain();
    o.type = type || 'sine';o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(.0001, t);g.gain.exponentialRampToValueAtTime(vol || .16, t + .012);g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t + dur + .03);
  } catch (e) {}
}
var SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
var sfx = {
  ding: function ding(n) {
    var f = 523.25 * Math.pow(2, SCALE[Math.min(Math.max(n - 1, 0), SCALE.length - 1)] / 12);tone(f, 0, .35, 'sine', .2);tone(f * 2, .02, .25, 'sine', .05);
  },
  coin: function coin() {
    tone(988, 0, .08, 'square', .06);tone(1319, .08, .3, 'square', .06);
  },
  off: function off() {
    tone(330, 0, .14, 'triangle', .12);tone(247, .07, .16, 'triangle', .1);
  },
  fanfare: function fanfare() {
    [523, 659, 784].forEach(function (f, i) {
      return tone(f, i * .11, .28, 'triangle', .16);
    });tone(1047, .33, .7, 'triangle', .18);tone(1319, .33, .7, 'sine', .06);
  },
  click: function click() {
    tone(600, 0, .05, 'sine', .07);
  },
  nope: function nope() {
    tone(200, 0, .12, 'square', .05);
  }
};

/* ---------- 움직임 (Element.animate 대신 직접 그리기) ---------- */
var EASE = {
  out: function out(t) {
    return 1 - Math.pow(1 - t, 3);
  },
  inout: function inout(t) {
    return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
};
function setT(el, f) {
  var v = 'translate(' + f.x + 'px,' + f.y + 'px) scale(' + f.s + ') rotate(' + f.r + 'deg)';
  el.style.webkitTransform = v;el.style.transform = v;el.style.opacity = f.o;
}
var lerp = function lerp(a, b, t) {
  return a + (b - a) * t;
};
// frames: [{at:0~1, x, y, s, r, o}, ...]
function play(el, frames, dur, opts) {
  opts = opts || {};
  var t0 = now() + (opts.delay || 0),
      ease = opts.ease || EASE.out;
  var F = frames.map(function (f) {
    return Object.assign({ x: 0, y: 0, s: 1, r: 0, o: 1, at: 0 }, f);
  });
  setT(el, F[0]);
  var step = function step() {
    var p = Math.min(1, (now() - t0) / dur);
    if (p < 0) {
      raf(step);return;
    }
    var e = ease(p);
    var i = 0;
    while (i < F.length - 2 && e > F[i + 1].at) {
      i++;
    }var a = F[i],
        b = F[i + 1],
        k = Math.max(0, Math.min(1, (e - a.at) / (b.at - a.at || 1)));
    setT(el, { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s: lerp(a.s, b.s, k), r: lerp(a.r, b.r, k), o: lerp(a.o, b.o, k) });
    if (p < 1) raf(step);else if (opts.done) opts.done();
  };
  raf(step);
}

/* ---------- 효과 ---------- */
var fx = $('#fx');
function centerOf(el) {
  var r = el.getBoundingClientRect();return [r.left + r.width / 2, r.top + r.height / 2];
}
function mk(cls, txt, x, y) {
  var e = document.createElement('div');e.className = cls;
  if (txt != null) e.textContent = txt;
  e.style.left = x + 'px';e.style.top = y + 'px';fx.appendChild(e);return e;
}
var rm = function rm(e) {
  if (e.parentNode) e.parentNode.removeChild(e);
};
function sparkle(el, color) {
  var c = centerOf(el),
      x = c[0],
      y = c[1];
  var ring = mk('ring', null, x, y);ring.style.borderColor = color;setTimeout(function () {
    return rm(ring);
  }, 600);

  var _loop = function _loop(i) {
    var s = mk('spark', ['✦', '★', '✧', '●'][i % 4], x, y);
    s.style.color = i % 3 ? color : '#FFC21A';
    if (i % 4 === 3) s.style.fontSize = '9px';
    var a = Math.PI * 2 * i / 12 + Math.random() * .4,
        d = 42 + Math.random() * 48;
    play(s, [{ at: 0, s: .3 }, { at: 1, x: Math.cos(a) * d, y: Math.sin(a) * d, s: 1.15, r: Math.random() * 200, o: 0 }], 560 + Math.random() * 320, { done: function done() {
        return rm(s);
      } });
  };

  for (var i = 0; i < 12; i++) {
    _loop(i);
  }
}
function floatText(el, text, minus) {
  var c = centerOf(el);
  var t = mk('float-amt' + (minus ? ' minus' : ''), text, c[0], c[1] - 10);
  play(t, [{ at: 0, s: .6, o: 0 }, { at: .25, y: -20, s: 1.15 }, { at: 1, y: minus ? 30 : -75, o: 0 }], 1000, { done: function done() {
      return rm(t);
    } });
}
function coinFly(el, amount) {
  var c = centerOf(el),
      sx = c[0],
      sy = c[1],
      pill = $('#moneyPill'),
      pr = pill.getBoundingClientRect();
  var tx = pr.left + 30,
      ty = pr.top + pr.height / 2;
  var n = Math.min(7, 2 + Math.floor(amount / 250));

  var _loop2 = function _loop2(i) {
    var co = mk('fly-coin coin', '₩', sx, sy);
    var jx = (Math.random() - .5) * 90,
        jy = 40 + Math.random() * 60;
    play(co, [{ at: 0, s: .5, o: 0 }, { at: .22, x: jx, y: -jy, s: 1.25 }, { at: 1, x: tx - sx, y: ty - sy, s: .55, o: .95 }], 780, {
      delay: i * 75, ease: EASE.inout,
      done: function done() {
        rm(co);tone(1568 + i * 40, 0, .06, 'square', .03);
        pill.classList.remove('bump');void pill.offsetWidth;pill.classList.add('bump');
      }
    });
  };

  for (var i = 0; i < n; i++) {
    _loop2(i);
  }
}
function bingoFx(rowEl) {
  var c = centerOf(rowEl);
  var b = mk('bingo-pop', 'BINGO!', c[0], c[1]);setTimeout(function () {
    return rm(b);
  }, 1600);
  rowEl.classList.remove('flash');void rowEl.offsetWidth;rowEl.classList.add('flash');
  confetti(c[0], c[1], 90);sfx.fanfare();
}

/* 꽃가루 (캔버스) */
var cv = $('#confetti'),
    cx = cv.getContext('2d');
var parts = [],
    running = false;
var CCOL = ['#2F6BE6', '#F2711C', '#14B52C', '#FFB400', '#FF4F79', '#8B5CF6'];
function fitCanvas() {
  var dpr = window.devicePixelRatio || 1;cv.width = innerWidth * dpr;cv.height = innerHeight * dpr;cx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function confetti(x, y, n, rain) {
  n = n || 80;
  for (var i = 0; i < n; i++) {
    var p = rain ? { x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .6, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 4, g: .12 } : { x: x, y: y, vx: (Math.random() - .5) * 16, vy: -Math.random() * 15 - 4, g: .38 };
    parts.push(Object.assign(p, { s: 6 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .35, c: CCOL[i % CCOL.length], circle: Math.random() < .3 }));
  }
  if (!running) {
    running = true;fitCanvas();raf(tick);
  }
}
function tick() {
  cx.clearRect(0, 0, innerWidth, innerHeight);
  parts.forEach(function (p) {
    p.vy += p.g;p.vx *= .99;p.x += p.vx;p.y += p.vy;p.r += p.vr;
    cx.save();cx.translate(p.x, p.y);cx.rotate(p.r);cx.fillStyle = p.c;
    if (p.circle) {
      cx.beginPath();cx.arc(0, 0, p.s / 2, 0, 7);cx.fill();
    } else cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    cx.restore();
  });
  parts = parts.filter(function (p) {
    return p.y < innerHeight + 30;
  });
  if (parts.length) raf(tick);else {
    running = false;cx.clearRect(0, 0, innerWidth, innerHeight);
  }
}

/* 숫자 굴러가기 */
function tween(el, a, b, dur, delay) {
  dur = dur || 700;
  var token = el._tw = (el._tw || 0) + 1,
      t0 = now() + (delay || 0);
  var f = function f() {
    if (el._tw !== token) return;
    var p = Math.min(1, Math.max(0, (now() - t0) / dur)),
        e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(a + (b - a) * e);
    if (p < 1) raf(f);
  };
  raf(f);
}

/* 알림 & 창 */
var toastT = void 0;
function toast(msg) {
  var t = $('#toast');t.textContent = msg;t.classList.add('on');clearTimeout(toastT);toastT = setTimeout(function () {
    return t.classList.remove('on');
  }, 1900);
}
function openModal(html) {
  $('#sheet').innerHTML = html;$('#modal').classList.add('on');return $('#sheet');
}
function closeModal() {
  $('#modal').classList.remove('on');
}
function ask(msg, yes, no) {
  return new Promise(function (res) {
    var sh = openModal('<div class="ask"><p>' + msg + '</p><div class="row"><button class="pbtn" data-a="0">' + (no || '취소') + '</button><button class="pbtn danger" data-a="1">' + (yes || '확인') + '</button></div></div>');
    sh.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        closeModal();res(b.getAttribute('data-a') === '1');
      };
    });
  });
}
function rewardModal(list) {
  var won = list.reduce(function (s, e) {
    return s + e.won;
  }, 0),
      top = list[list.length - 1];
  var sh = openModal('<div class="reward-pop"><div class="trophy">\uD83C\uDFC6</div>\n    <h2>' + top.label + ' \uC5F0\uC18D \uBE59\uACE0 \uC131\uACF5!</h2><div class="won">+' + fmt(won) + '\uC6D0</div>\n    <p>\uC2B5\uAD00 \uBCF4\uC0C1\uC774 \uC6A9\uB3C8\uC5D0 \uC313\uC600\uC5B4\uC694 \uD83C\uDF89</p><button class="big-ok">\uC57C\uD638! \uBC1B\uAE30</button></div>');
  confetti(0, 0, 140, true);sfx.fanfare();setTimeout(function () {
    return sfx.fanfare();
  }, 450);
  sh.querySelector('.big-ok').onclick = function () {
    sfx.coin();closeModal();
  };
}

/* =====================================================================
   현황판
   ===================================================================== */
var homeType = 'habit',
    curKid = KIDS[0].id,
    kidType = 'habit';
var weekStart = weekStartOf(START_D),
    calMonth = new Date(START_D.getFullYear(), START_D.getMonth(), 1);
var shown = {};

function todayText() {
  var d = new Date();return d.getMonth() + 1 + '\uC6D4 ' + d.getDate() + '\uC77C (' + WD[d.getDay()] + ')';
}
function dayCountText() {
  var tk = todayKey();
  if (tk < START) return '\uCC4C\uB9B0\uC9C0 \uC2DC\uC791\uAE4C\uC9C0 <b>D-' + Math.round((START_D - parse(tk)) / 864e5) + '</b>';
  if (tk > END) return '\uCC4C\uB9B0\uC9C0 <b>\uC885\uB8CC</b> \xB7 \uC218\uACE0\uD588\uC5B4\uC694!';
  return '\uCC4C\uB9B0\uC9C0 <b>' + (DAYS.indexOf(tk) + 1) + '\uC77C\uCC28</b> / ' + DAYS.length + '\uC77C';
}
function ringSVG(p, color) {
  var size = 92,
      sw = 10,
      r = (size - sw) / 2,
      c = 2 * Math.PI * r;
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">\n    <circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#EEF0F7" stroke-width="' + sw + '"/>\n    <circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="' + sw + '" stroke-linecap="round"\n      stroke-dasharray="' + c + '" stroke-dashoffset="' + c * (1 - Math.min(1, p)) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>';
}
function renderHome() {
  $('#todayLabel').textContent = todayText();
  $('#dayCount').innerHTML = dayCountText();
  $('#soundBtn').textContent = S.settings.sound ? '🔊' : '🔇';
  var row = $('#kidsRow');
  row.innerHTML = KIDS.map(function (kd, i) {
    var s = stats(kd.id);
    // 긴 템플릿 하나는 변환기(build.py)가 감당 못 해서 조각으로 나눔
    var card = ['<button class="kid-card" data-kid="' + kd.id + '" style="--c:' + kd.color + ';--cd:' + kd.deep + ';--cs:' + kd.soft + '">', '<span class="tab">' + kd.tab + '</span><div class="kc-in"><div class="kc-av flexc">' + kd.emoji + '</div>', '<div class="kc-main"><div class="kc-name">' + kd.name + '</div>', '<div class="kc-total"><small>\uB204\uC801 \uC6A9\uB3C8</small>' + fmt(s.total) + '\uC6D0</div>', '<div class="kc-sub">\uC6A9\uB3C8 ' + fmt(s.allowTotal) + ' + \uC2B5\uAD00\uBCF4\uC0C1 ' + fmt(s.rewardWon) + '</div>', '<div class="kc-chips"><span>\uD83D\uDD25 ' + s.current + '\uC77C \uC5F0\uC18D</span><span>\uD83D\uDCB0 \uC624\uB298 +' + fmt(s.todayWon) + '</span></div></div>', '<div class="kc-ring">' + ringSVG(s.todayCnt / s.n, kd.color), '<div class="lbl flexc"><div><small>\uC624\uB298 \uC2B5\uAD00</small>' + s.todayCnt + '/' + s.n + '</div></div></div></div>', '<span class="kc-go">\uB4E4\uC5B4\uAC00\uAE30 \u25B6</span></button>'].join('');
    return i === 1 ? '<div class="vs flexc">VS</div>' + card : card;
  }).join('');
  row.querySelectorAll('.kid-card').forEach(function (b) {
    b.onclick = function () {
      sfx.click();goKid(b.getAttribute('data-kid'));
    };
  });
  document.querySelectorAll('#homeSeg button').forEach(function (b) {
    return b.classList.toggle('on', b.getAttribute('data-type') === homeType);
  });
  $('#legend').innerHTML = KIDS.map(function (k) {
    return '<span><i style="background:' + k.color + '"></i>' + k.name + '</span>';
  }).join('');
  renderChart();renderCompare();
}

function barPath(x, y, w, h, r) {
  if (h <= 0) return '';
  r = Math.min(r, w / 2, h);
  return 'M' + x + ',' + (y + h) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + h) + 'Z';
}
var chartState = null;
function renderChart() {
  var box = $('#chart'),
      tip = $('#tip');
  var W = box.clientWidth,
      H = box.clientHeight;
  if (!W || !H) return;
  var padL = 46,
      padR = 8,
      padT = 12,
      padB = 40,
      pw = W - padL - padR,
      ph = H - padT - padB;
  var tk = todayKey(),
      habit = homeType === 'habit';
  var vals = KIDS.map(function (kd) {
    return DAYS.map(function (k) {
      return k > tk ? null : habit ? habitCount(kd.id, k) / habitN(kd.id) * 100 : allowWon(kd.id, k);
    });
  });
  var max = 100,
      step = 25;
  if (!habit) {
    var all = [].concat.apply([], vals).filter(function (v) {
      return v != null;
    });
    var raw = Math.max.apply(null, [2000].concat(all));
    step = raw <= 2000 ? 500 : raw <= 4000 ? 1000 : 2000;max = Math.ceil(raw / step) * step;
  }
  var y = function y(v) {
    return padT + ph - v / max * ph;
  };
  var gw = pw / DAYS.length,
      gap = 2,
      bw = Math.max(2, Math.min(16, (gw - 4 - gap) / 2));
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg"><g class="grid">';
  for (var v = 0; v <= max; v += step) {
    s += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>';
  }s += '</g><g class="axis">';
  for (var _v = 0; _v <= max; _v += step) {
    s += '<text x="' + (padL - 8) + '" y="' + (y(_v) + 4) + '" text-anchor="end">' + (habit ? _v + '%' : fmt(_v)) + '</text>';
  }var ti = DAYS.indexOf(tk);
  if (ti >= 0) s += '<rect x="' + (padL + ti * gw + 1) + '" y="' + (padT - 4) + '" width="' + (gw - 2) + '" height="' + (ph + 8) + '" rx="6" fill="#FFF3C9"/>';
  var every = gw < 15 ? 2 : 1;
  DAYS.forEach(function (k, i) {
    var d = parse(k),
        cxp = padL + i * gw + gw / 2;
    if (i % every === 0 || k === tk) s += '<text x="' + cxp + '" y="' + (H - padB + 16) + '" text-anchor="middle" style="' + (k === tk ? 'fill:#27304F;font-weight:900' : d.getDay() === 0 ? 'fill:#E5484D' : '') + '">' + d.getDate() + '</text>';
  });
  s += '</g><g class="mon">';
  DAYS.forEach(function (k, i) {
    var d = parse(k);if (i === 0 || d.getDate() === 1) s += '<text x="' + (padL + i * gw + 2) + '" y="' + (H - 4) + '">' + (d.getMonth() + 1) + '\uC6D4</text><line x1="' + (padL + i * gw) + '" x2="' + (padL + i * gw) + '" y1="' + (H - padB + 4) + '" y2="' + (H - 12) + '" stroke="#C9D3F2"/>';
  });
  s += '</g><g>';
  DAYS.forEach(function (k, i) {
    var x0 = padL + i * gw + (gw - (bw * 2 + gap)) / 2;
    KIDS.forEach(function (kd, j) {
      var v = vals[j][i];if (v == null || v <= 0) return;
      var yy = y(v);
      s += '<path d="' + barPath(x0 + j * (bw + gap), yy, bw, padT + ph - yy, 4) + '" fill="' + kd.color + '"/>';
    });
    if (habit) KIDS.forEach(function (kd, j) {
      if (k <= tk && dayPass(kd.id, k)) s += '<text x="' + (x0 + j * (bw + gap) + bw / 2) + '" y="' + (y(100) - 3) + '" text-anchor="middle" font-size="' + Math.min(11, bw + 3) + '">\u2B50</text>';
    });
  });
  s += '</g><line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + (padT + ph) + '" y2="' + (padT + ph) + '" stroke="#9AA6CC"/><g>';
  DAYS.forEach(function (k, i) {
    s += '<rect class="hit" data-i="' + i + '" x="' + (padL + i * gw) + '" y="0" width="' + gw + '" height="' + H + '" fill="transparent"/>';
  });
  s += '</g></svg>';
  box.innerHTML = s;box.appendChild(tip);
  chartState = { vals: vals, habit: habit, gw: gw, padL: padL, padT: padT, W: W };
}
// 막대 위를 누르거나 문지르면 그날 숫자 보기 (터치·마우스 모두)
function chartTip(e) {
  var tip = $('#tip'),
      box = $('#chart'),
      st = chartState;
  if (!st) return;
  var p = e.touches && e.touches.length ? e.touches[0] : e;
  var r = box.getBoundingClientRect(),
      x = p.clientX - r.left;
  var i = Math.floor((x - st.padL) / st.gw);
  if (i < 0 || i >= DAYS.length) {
    tip.style.opacity = 0;return;
  }
  var k = DAYS[i],
      d = parse(k);
  var lines = KIDS.map(function (kd, j) {
    var v = st.vals[j][i];
    var txt = v == null ? '아직이에요' : st.habit ? Math.round(v) + '% (' + habitCount(kd.id, k) + '/' + habitN(kd.id) + ')' + (dayPass(kd.id, k) ? ' 🎯' : '') : fmt(v) + '\uC6D0';
    return '<div><i style="background:' + kd.color + '"></i>' + kd.name + ' <b style="display:inline;margin:0">' + txt + '</b></div>';
  }).join('');
  tip.innerHTML = '<b>' + (d.getMonth() + 1) + '\uC6D4 ' + d.getDate() + '\uC77C (' + WD[d.getDay()] + ')</b>' + lines;
  var cxp = st.padL + i * st.gw + st.gw / 2;
  tip.style.left = Math.min(Math.max(0, cxp - tip.offsetWidth / 2), st.W - tip.offsetWidth) + 'px';
  tip.style.top = st.padT + 'px';
  tip.style.opacity = 1;
}
['touchstart', 'touchmove', 'mousemove', 'mousedown'].forEach(function (ev) {
  return $('#chart').addEventListener(ev, chartTip);
});
$('#chart').addEventListener('mouseleave', function () {
  $('#tip').style.opacity = 0;
});

function renderCompare() {
  var st = KIDS.map(function (kd) {
    return Object.assign({ kd: kd }, stats(kd.id));
  });
  var maxT = Math.max.apply(null, [1].concat(st.map(function (s) {
    return s.total;
  })));
  var lead = st[0].total === st[1].total ? -1 : st[0].total > st[1].total ? 0 : 1;
  var h = '<h3>\uD83D\uDCB0 \uB204\uC801 \uC6A9\uB3C8 \uB808\uC774\uC2A4</h3>';
  h += st.map(function (s, i) {
    return '<div class="race">\n      <div class="race-top"><span style="color:' + s.kd.deep + '">' + s.kd.emoji + ' ' + s.kd.name + (lead === i ? ' 👑' : '') + '</span><b>' + fmt(s.total) + '\uC6D0</b></div>\n      <div class="race-track"><div class="race-fill" style="width:' + Math.max(5, s.total / maxT * 100) + '%;background:' + s.kd.color + '"><span class="coin">\u20A9</span></div></div>\n      <small>\uC6A9\uB3C8 ' + fmt(s.allowTotal) + '\uC6D0 + \uC2B5\uAD00\uBCF4\uC0C1 ' + fmt(s.rewardWon) + '\uC6D0</small></div>';
  }).join('');
  var rows = [['🔥 현재 연속', function (s) {
    return s.current;
  }, function (v) {
    return v + '일';
  }], ['🏅 최장 연속', function (s) {
    return s.best;
  }, function (v) {
    return v + '일';
  }], ['🎯 빙고한 날', function (s) {
    return s.perfect;
  }, function (v) {
    return v + '일';
  }], ['📈 평균 달성률', function (s) {
    return s.avg;
  }, function (v) {
    return Math.round(v * 100) + '%';
  }], ['💰 오늘 용돈', function (s) {
    return s.todayWon;
  }, function (v) {
    return fmt(v) + '원';
  }]];
  h += '<h3>\u2694\uFE0F \uC2B5\uAD00 \uB300\uACB0</h3><table class="vs-table"><tr><th></th>' + st.map(function (s) {
    return '<th style="color:' + s.kd.deep + '">' + s.kd.name + '</th>';
  }).join('') + '</tr>';
  rows.forEach(function (row) {
    var lab = row[0],
        get = row[1],
        f = row[2],
        a = get(st[0]),
        b = get(st[1]);
    var cls = function cls(x, z) {
      return x === z ? '' : x > z ? 'win' : 'lose';
    };
    h += '<tr><td>' + lab + '</td><td class="' + cls(a, b) + '">' + f(a) + (a > b && a > 0 ? ' 👑' : '') + '</td><td class="' + cls(b, a) + '">' + f(b) + (b > a && b > 0 ? ' 👑' : '') + '</td></tr>';
  });
  h += '</table>';
  $('#compare').innerHTML = h;
}

/* =====================================================================
   개인 화면
   ===================================================================== */
var MIN_W = weekStartOf(START_D),
    MAX_W = weekStartOf(END_D);
var clampWeek = function clampWeek(d) {
  return d < MIN_W ? new Date(MIN_W.getTime()) : d > MAX_W ? new Date(MAX_W.getTime()) : d;
};
function goKid(kid) {
  curKid = kid;kidType = homeType;
  document.body.setAttribute('data-kid', kid);
  var t = parse(todayKey());
  weekStart = clampWeek(weekStartOf(t));
  var cm = t < START_D ? START_D : t > END_D ? END_D : t;
  calMonth = new Date(cm.getFullYear(), cm.getMonth(), 1);
  shown[kid] = stats(kid).total;
  show('kid');renderKid();
}
function goHome() {
  show('home');renderHome();
}
function show(id) {
  document.querySelectorAll('.screen').forEach(function (s) {
    return s.classList.toggle('on', s.id === id);
  });
}

function renderKid() {
  var kd = KID[curKid];
  $('#whoAv').textContent = kd.emoji;$('#whoName').textContent = kd.name;
  document.querySelectorAll('#kidSeg button').forEach(function (b) {
    return b.classList.toggle('on', b.getAttribute('data-type') === kidType);
  });
  $('#moneyVal').textContent = fmt(shown[curKid] != null ? shown[curKid] : stats(curKid).total);
  renderPlanner();renderMiniCal();renderReward();
}
function renderPlanner() {
  var kd = KID[curKid],
      habit = kidType === 'habit',
      tk = todayKey();
  var items = habit ? kd.habits.map(function (l, i) {
    return { label: l, icon: kd.icons[i] };
  }) : ALLOW.map(function (a) {
    return { label: a.name, icon: a.icon, won: a.won };
  });
  var g = $('#wgrid');
  g.className = 'wgrid ' + kidType;
  // 칸 최소 너비 합 — CSS의 .lc/.rc/.ic-col 값과 맞춤 (좁으면 가로로 밀어서 봄)
  var mid = window.matchMedia && matchMedia('(max-width:1100px)').matches;
  var colW = mid ? habit ? 40 : 48 : habit ? 44 : 54,
      gapW = mid ? 4 : 5,
      sideW = mid ? 114 : 130;
  g.style.minWidth = sideW + items.length * colW + (items.length + 1) * gapW + 12 + 'px';
  $('#ptype').className = 'ptype ' + kidType;
  $('#ptype').textContent = habit ? '✅ 습관 빙고' : '💰 용돈 모으기';
  var we = addDays(weekStart, 6);
  $('#weekLabel').textContent = weekStart.getMonth() + 1 + '.' + weekStart.getDate() + ' \u2013 ' + (we.getMonth() + 1) + '.' + we.getDate();
  $('#prevW').disabled = weekStart <= MIN_W;$('#nextW').disabled = weekStart >= MAX_W;

  var h = '<div class="wrow head"><div class="lc"></div>' + items.map(function (it) {
    return '<div class="hc ic-col"><span class="ic">' + it.icon + '</span>' + it.label.replace(/\n/g, '<br>') + (it.won ? '<span class="won">' + fmt(it.won) + '\uC6D0</span>' : '') + '</div>';
  }).join('') + '<div class="hc rc">' + (habit ? '결과' : '합계') + '</div></div>';

  var _loop3 = function _loop3(i) {
    var d = addDays(weekStart, i),
        k = key(d),
        inP = inPeriod(k),
        fut = k > tk,
        isT = k === tk;
    h += '<div class="wrow' + (isT ? ' today' : '') + '" data-row="' + k + '">\n      <div class="dl lc' + (d.getDay() === 0 ? ' sun' : d.getDay() === 6 ? ' sat' : '') + (inP ? '' : ' dim') + '"><b>' + (d.getMonth() + 1) + '.' + d.getDate() + '</b><span>' + WD[d.getDay()] + '\uC694\uC77C</span>' + (isT ? '<span class="tt">TODAY</span>' : '') + '</div>';
    items.forEach(function (it, j) {
      if (!inP) {
        h += '<div class="cell out ic-col"></div>';return;
      }
      if (habit) {
        var on = !!(S.habit[curKid][k] || [])[j];
        h += '<button class="cell h ic-col' + (on ? ' on' : '') + (fut ? ' lock' : '') + '" data-k="' + k + '" data-i="' + j + '">' + (on ? '<span class="chk">✓</span>' : '<span class="ghost">' + it.icon + '</span>') + '</button>';
      } else {
        var c = (S.allow[curKid][k] || [])[j] || 0,
            multi = ALLOW[j].multi;
        h += '<button class="cell a ic-col' + (c ? ' on' : '') + (fut ? ' lock' : '') + '" data-k="' + k + '" data-i="' + j + '">' + (c ? '<span class="amt">' + (multi ? c + '\uC2DC\uAC04<small>+' + fmt(c * it.won) + '</small>' : '+' + fmt(it.won)) + '</span>' + (multi && c > 1 ? '<span class="cnt">\xD7' + c + '</span>' : '') : '<span class="coin-o">' + (it.won >= 1000 ? it.won / 1000 + '천' : it.won) + '</span>') + '</button>';
      }
    });
    if (!inP) h += '<div class="rc"></div>';else if (habit) {
      var c = habitCount(curKid, k),
          n = habitN(curKid);
      h += dayPass(curKid, k) && !fut ? '<div class="res rc bingo"><span class="stamp">BINGO</span></div>' : '<div class="res rc"><b>' + c + '</b>/' + n + '<div class="mini"><i style="width:' + c / n * 100 + '%"></i></div></div>';
    } else {
      var w = allowWon(curKid, k);
      h += '<div class="res rc money">' + (w ? '<b>+' + fmt(w) + '</b>' : '<span style="color:#C3C8D8">0</span>') + '</div>';
    }
    h += '</div>';
  };

  for (var i = 0; i < 7; i++) {
    _loop3(i);
  }
  g.innerHTML = h;
  $('#plannerFoot').innerHTML = habit ? '\uD558\uB8E8\uC5D0 <b>' + need(curKid) + '\uAC1C' + (need(curKid) === habitN(curKid) ? ' 모두' : ' 이상') + '</b> \uD558\uBA74 \uD83C\uDFAF\uBE59\uACE0! \uBE59\uACE0\uAC00 \uC774\uC5B4\uC9C0\uBA74 &nbsp;4\uC77C <b>5\uCC9C</b> \xB7 7\uC77C <b>1\uB9CC</b> \xB7 2\uC8FC <b>2.5\uB9CC</b> \xB7 4\uC8FC <b>6\uB9CC</b>\uC6D0' : '\uCE78\uC744 \uB204\uB974\uBA74 \uC6A9\uB3C8\uC774 \uC313\uC5EC\uC694 \uD83D\uDCB0 &nbsp;\uB3C4\uC11C\uAD00\uC740 \uB204\uB97C \uB54C\uB9C8\uB2E4 <b>1\uC2DC\uAC04\uC529</b> (\uCD5C\uB300 5\uC2DC\uAC04, \uD55C \uBC88 \uB354 \uB204\uB974\uBA74 0)';
}

function renderMiniCal() {
  var habit = kidType === 'habit',
      tk = todayKey(),
      y = calMonth.getFullYear(),
      m = calMonth.getMonth();
  var first = new Date(y, m, 1),
      last = new Date(y, m + 1, 0);
  var minM = new Date(START_D.getFullYear(), START_D.getMonth(), 1),
      maxM = new Date(END_D.getFullYear(), END_D.getMonth(), 1);
  var col = habit ? KID[curKid].color : GOLD;
  var maxAllow = Math.max.apply(null, [1000].concat(DAYS.map(function (k) {
    return allowWon(curKid, k);
  })));
  var we = addDays(weekStart, 6);
  var h = '<div class="mc-head"><button id="pm" ' + (first <= minM ? 'disabled' : '') + '>\u25C0</button><b>' + y + '\uB144 ' + (m + 1) + '\uC6D4</b><button id="nm" ' + (first >= maxM ? 'disabled' : '') + '>\u25B6</button></div><div class="mc-grid">';
  h += WD.map(function (w, i) {
    return '<div class="mc-wd' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + '">' + w + '</div>';
  }).join('');
  for (var i = 0; i < first.getDay(); i++) {
    h += '<div class="mc-d blank"></div>';
  }for (var dd = 1; dd <= last.getDate(); dd++) {
    var _d = new Date(y, m, dd),
        _k = key(_d);
    if (!inPeriod(_k)) {
      h += '<div class="mc-d out">' + dd + '</div>';continue;
    }
    var p = _k > tk ? 0 : habit ? habitCount(curKid, _k) / habitN(curKid) : allowWon(curKid, _k) / maxAllow;
    var bg = p > 0 ? 'background:' + mixWhite(col, .18 + p * .82) + ';' + (p > .55 ? 'color:#fff' : '') : '';
    var star = _k <= tk && (habit ? dayPass(curKid, _k) : allowWon(curKid, _k) > 0) ? '<span class="st">' + (habit ? '⭐' : '💰') + '</span>' : '';
    h += '<button class="mc-d' + (_d >= weekStart && _d <= we ? ' sel' : '') + (_k === tk ? ' today' : '') + '" data-k="' + _k + '" style="' + bg + '">' + dd + star + '</button>';
  }
  h += '</div><div class="mc-legend">\uC801\uAC8C<i style="background:' + mixWhite(col, .25) + '"></i><i style="background:' + mixWhite(col, .6) + '"></i><i style="background:' + col + '"></i> &nbsp;\uB9CE\uC774</div>';
  var box = $('#miniCal');box.innerHTML = h;
  box.querySelector('#pm').onclick = function () {
    calMonth = new Date(y, m - 1, 1);sfx.click();renderMiniCal();
  };
  box.querySelector('#nm').onclick = function () {
    calMonth = new Date(y, m + 1, 1);sfx.click();renderMiniCal();
  };
  box.querySelectorAll('.mc-d[data-k]').forEach(function (b) {
    b.onclick = function () {
      weekStart = clampWeek(weekStartOf(parse(b.getAttribute('data-k'))));sfx.click();renderPlanner();renderMiniCal();
    };
  });
}

function renderReward() {
  var box = $('#rewardCard'),
      s = stats(curKid),
      tk = todayKey();
  if (kidType === 'habit') {
    var next = REWARDS.find(function (r) {
      return r.days > s.current;
    });
    var sub = void 0;
    if (!inPeriod(tk)) sub = tk > END ? '챌린지가 끝났어요. 정말 멋졌어요! 👏' : '곧 챌린지가 시작돼요!';else if (s.todayDone) sub = '\uC624\uB298 \uBE59\uACE0 \uC644\uB8CC! \uD83C\uDFAF ' + (next ? '<b>' + (next.days - s.current) + '\uC77C</b> \uB354 \uD558\uBA74 <b>+' + fmt(next.won) + '\uC6D0</b>' : '최고 보상까지 달성! 👑');else sub = '\uC624\uB298\uB3C4 \uBE59\uACE0\uD558\uBA74 <b>' + (s.current + 1) + '\uC77C \uC5F0\uC18D!</b>' + (next && next.days === s.current + 1 ? ' \u2192 <b>+' + fmt(next.won) + '\uC6D0 \uD83C\uDF81</b>' : '');
    // 보상 단계는 같은 간격으로 놓고, 막대는 단계 사이를 비례로 채움
    var seg = 100 / REWARDS.length;
    var fill = 0;
    REWARDS.forEach(function (r, i) {
      var prev = i ? REWARDS[i - 1].days : 0;fill += seg * Math.max(0, Math.min(1, (s.current - prev) / (r.days - prev)));
    });
    box.innerHTML = '<h3>\uD83D\uDD25 \uC5F0\uC18D \uBE59\uACE0 \uBCF4\uC0C1</h3>\n      <div class="streak-big"><span class="fl">\uD83D\uDD25</span>' + s.current + '<small>\uC77C \uC5F0\uC18D</small></div>\n      <div class="streak-sub">' + sub + '</div>\n      <div class="track"><div class="bar"><div class="fill" style="width:' + fill + '%"></div></div>\n        ' + REWARDS.map(function (r, i) {
      return '<div class="node' + (s.current >= r.days ? ' got' : '') + '" style="left:' + (i + 1) * seg + '%"><div class="dot">' + (s.current >= r.days ? '🎁' : '🔒') + '</div><small>' + r.label + '<br>' + (r.won >= 10000 ? r.won / 10000 + '만' : r.won / 1000 + '천') + '\uC6D0</small></div>';
    }).join('') + '\n      </div>\n      <div class="earned">' + (s.earned.length ? s.earned.map(function (e) {
      return '<span>\u2713 ' + e.label + ' \uC5F0\uC18D +' + fmt(e.won) + '</span>';
    }).join('') : '<span style="background:#F3F4F9;color:#5B6482">아직 받은 보상이 없어요 — 4일 연속에 도전!</span>') + '</div>\n      <div class="kv"><span>\uC2B5\uAD00 \uBCF4\uC0C1 \uD569\uACC4</span><b>' + fmt(s.rewardWon) + '\uC6D0</b></div>\n      <div class="kv"><span>\uCD5C\uC7A5 \uC5F0\uC18D / \uBE59\uACE0\uD55C \uB0A0</span><b>' + s.best + '\uC77C / ' + s.perfect + '\uC77C</b></div>';
  } else {
    var best = null;
    DAYS.forEach(function (k) {
      var w = allowWon(curKid, k);if (w > 0 && (!best || w > best.w)) best = { k: k, w: w };
    });
    var week = 0;
    for (var i = 0; i < 7; i++) {
      var _k2 = key(addDays(weekStart, i));if (inPeriod(_k2)) week += allowWon(curKid, _k2);
    }
    box.innerHTML = '<h3>\uD83C\uDFE6 \uB0B4 \uC6A9\uB3C8 \uD1B5\uC7A5</h3>\n      <div class="kv"><span>\uC624\uB298 \uBC88 \uC6A9\uB3C8</span><b>+' + fmt(s.todayWon) + '\uC6D0</b></div>\n      <div class="kv"><span>\uC774 \uC8FC(' + mdLabel(key(weekStart)) + '~) \uC6A9\uB3C8</span><b>' + fmt(week) + '\uC6D0</b></div>\n      <div class="kv"><span>\uCD5C\uACE0 \uAE30\uB85D\uC77C</span><b>' + (best ? mdLabel(best.k) + ' \xB7 ' + fmt(best.w) + '\uC6D0' : '-') + '</b></div>\n      <div class="kv"><span>\uCC4C\uB9B0\uC9C0 \uC6A9\uB3C8 \uD569\uACC4</span><b>' + fmt(s.allowTotal) + '\uC6D0</b></div>\n      <div class="kv"><span>+ \uC2B5\uAD00 \uBE59\uACE0 \uBCF4\uC0C1</span><b>' + fmt(s.rewardWon) + '\uC6D0</b></div>\n      <div class="kv big"><span>\uD83D\uDCB0 \uCD1D \uB204\uC801</span><b>' + fmt(s.total) + '\uC6D0</b></div>';
  }
}

/* ---------- 칸 누르기 ---------- */
$('#wgrid').addEventListener('click', function (e) {
  var c = e.target.closest('.cell[data-k]');if (!c) return;
  var k = c.getAttribute('data-k'),
      i = +c.getAttribute('data-i');
  if (k > todayKey()) {
    sfx.nope();toast('🔒 아직 오지 않은 날이에요!');return;
  }
  if (kidType === 'habit') tapHabit(c, k, i);else tapAllow(c, k, i);
});
function cellEl(k, i) {
  return document.querySelector('#wgrid .cell[data-k="' + k + '"][data-i="' + i + '"]');
}
function rowEl(k) {
  return document.querySelector('#wgrid .wrow[data-row="' + k + '"]');
}
function refreshAfterTap(k, i) {
  renderPlanner();renderMiniCal();renderReward();
  var nc = cellEl(k, i);
  if (nc) nc.classList.add('pop');
  return nc;
}
function updateMoney(delay) {
  var v = stats(curKid).total,
      from = shown[curKid] != null ? shown[curKid] : v;
  shown[curKid] = v;
  if (from !== v) tween($('#moneyVal'), from, v, 700, delay || 0);
}
function tapHabit(el, k, i) {
  var n = habitN(curKid),
      before = streakInfo(curKid),
      wasPass = dayPass(curKid, k);
  var arr = S.habit[curKid][k] || (S.habit[curKid][k] = Array(n).fill(0));
  arr[i] = arr[i] ? 0 : 1;save();
  var nc = refreshAfterTap(k, i) || el;
  if (arr[i]) {
    sparkle(nc, KID[curKid].color);sfx.ding(habitCount(curKid, k));
  } else sfx.off();
  var after = streakInfo(curKid);
  if (!wasPass && dayPass(curKid, k)) setTimeout(function () {
    var r = rowEl(k);if (r) bingoFx(r);
  }, 180);
  // 연속 기록이 이어붙으면 시작일이 바뀌므로, 같은 단계(days)끼리 짝지어 새로 생긴 보상만 고름
  var pool = before.earned.slice();
  var fresh = after.earned.filter(function (e) {
    var j = pool.findIndex(function (b) {
      return b.days === e.days;
    });
    if (j >= 0) {
      pool.splice(j, 1);return false;
    }
    return true;
  });
  var lost = before.rewardWon - after.rewardWon;
  if (fresh.length) {
    setTimeout(function () {
      rewardModal(fresh);
      var r = rowEl(k);
      coinFly(r && r.querySelector('.res') || $('#moneyPill'), fresh.reduce(function (s, e) {
        return s + e.won;
      }, 0));
      updateMoney(600);
    }, 1300);
  } else {
    if (lost > 0) floatText($('#moneyPill'), '-' + fmt(lost) + '\uC6D0', true);
    updateMoney();
  }
}
function tapAllow(el, k, i) {
  var it = ALLOW[i];
  var arr = S.allow[curKid][k] || (S.allow[curKid][k] = Array(ALLOW.length).fill(0));
  var old = arr[i] || 0,
      nv = it.multi ? old >= (it.max || 5) ? 0 : old + 1 : old ? 0 : 1;
  arr[i] = nv;save();
  var delta = (nv - old) * it.won;
  var nc = refreshAfterTap(k, i) || el;
  if (delta > 0) {
    sparkle(nc, GOLD);sfx.coin();floatText(nc, '+' + fmt(delta) + '\uC6D0');
    coinFly(nc, delta);updateMoney(650);
  } else {
    sfx.off();floatText(nc, '-' + fmt(-delta) + '\uC6D0', true);updateMoney();
  }
}

/* ---------- 토글·버튼 연결 ---------- */
$('#homeSeg').addEventListener('click', function (e) {
  var b = e.target.closest('button');if (!b) return;homeType = b.getAttribute('data-type');sfx.click();renderHome();
});
$('#kidSeg').addEventListener('click', function (e) {
  var b = e.target.closest('button');if (!b) return;kidType = b.getAttribute('data-type');sfx.click();renderKid();
});
$('#backBtn').onclick = function () {
  sfx.click();goHome();
};
function syncCal() {
  // 보이는 주의 대부분이 속한 달로 미니 달력 이동 (기간 내로 제한)
  var mid = addDays(weekStart, 3);
  if (mid < START_D) mid = START_D;
  if (mid > END_D) mid = END_D;
  calMonth = new Date(mid.getFullYear(), mid.getMonth(), 1);
}
function moveWeek(d) {
  weekStart = clampWeek(d);syncCal();sfx.click();renderPlanner();renderMiniCal();
}
$('#prevW').onclick = function () {
  return moveWeek(addDays(weekStart, -7));
};
$('#nextW').onclick = function () {
  return moveWeek(addDays(weekStart, 7));
};
$('#thisW').onclick = function () {
  return moveWeek(weekStartOf(parse(todayKey())));
};
$('#soundBtn').onclick = function () {
  S.settings.sound = !S.settings.sound;save();initAudio();sfx.click();renderHome();
};

/* =====================================================================
   키오스크(화면 고정) 모드
   - 안드로이드/PC: 전체화면 API
   - iPad(iOS): 웹페이지가 전체화면을 켤 수 없으므로 '홈 화면에 추가'로 연 앱 모드 사용
   ===================================================================== */
var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
var STANDALONE = window.navigator.standalone === true || window.matchMedia && matchMedia('(display-mode: standalone)').matches;
var kioskOn = false,
    wakeLock = null;
var fsEl = function fsEl() {
  return document.fullscreenElement || document.webkitFullscreenElement;
};
var fsSupported = !IOS && !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
function enterKiosk() {
  var el = document.documentElement;
  if (fsSupported) {
    try {
      if (!fsEl()) {
        var fn = el.requestFullscreen || el.webkitRequestFullscreen;
        var p = fn.call(el);
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
    try {
      if (screen.orientation && screen.orientation.lock) {
        var _p = screen.orientation.lock('landscape');if (_p && _p.catch) _p.catch(function () {});
      }
    } catch (e) {}
  }
  requestWake();
}
function requestWake() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      navigator.wakeLock.request('screen').then(function (w) {
        wakeLock = w;w.addEventListener('release', function () {
          wakeLock = null;
        });
      }).catch(function () {});
    }
  } catch (e) {}
}
function exitKiosk() {
  kioskOn = false;try {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } catch (e) {}
}
['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
  return document.addEventListener(ev, function () {
    $('#resume').classList.toggle('on', kioskOn && fsSupported && !fsEl());
  });
});
$('#resumeBtn').onclick = function () {
  $('#resume').classList.remove('on');enterKiosk();
};
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible' && kioskOn) requestWake();
});

// 뒤로가기 = 현황판으로 (페이지를 떠나지 않음)
function trapBack() {
  try {
    history.pushState({ k: 1 }, '', location.href);
  } catch (e) {}
}
window.addEventListener('popstate', function () {
  if (!kioskOn) return;trapBack();if (isOn('kid')) goHome();closeModal();
});
window.addEventListener('beforeunload', function (e) {
  if (kioskOn && !IOS) {
    e.preventDefault();e.returnValue = '';
  }
});
// 길게 누르기 메뉴 / 확대 / 화면 출렁임 / 새로고침 단축키 막기
document.addEventListener('contextmenu', function (e) {
  return e.preventDefault();
});
document.addEventListener('gesturestart', function (e) {
  return e.preventDefault();
});
document.addEventListener('wheel', function (e) {
  if (e.ctrlKey) e.preventDefault();
}, { passive: false });
var SCROLLERS = '.screen, .grid-wrap, .sheet, .compare';
document.addEventListener('touchmove', function (e) {
  if (e.touches.length > 1) {
    e.preventDefault();return;
  }
  // 실제로 스크롤할 게 있는 곳에서만 움직이게 — 나머지는 iOS 화면 출렁임 방지
  var el = e.target;
  while (el && el !== document.body) {
    if (el.matches && el.matches(SCROLLERS) && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) return;
    el = el.parentNode;
  }
  e.preventDefault();
}, { passive: false });
document.addEventListener('keydown', function (e) {
  if (!kioskOn) return;
  var k = (e.key || '').toLowerCase();
  if (k === 'f5' || e.keyCode === 116 || (e.ctrlKey || e.metaKey) && 'rpsolt+-=0n'.indexOf(k) >= 0 && k.length === 1) e.preventDefault();
});

// 시작
$('#startBtn').onclick = function () {
  initAudio();sfx.fanfare();kioskOn = true;trapBack();enterKiosk();
  goHome();
};

/* ---------- 자동 복귀 & 날짜 바뀜 ---------- */
var lastTouch = now(),
    lastDay = todayKey();
var touched = function touched() {
  lastTouch = now();initAudio();
};
document.addEventListener('touchstart', touched, true); // iOS :active 표시에도 필요
document.addEventListener('touchend', initAudio, true);
document.addEventListener('mousedown', touched, true);
setInterval(function () {
  if (S.settings.idle && isOn('kid') && !isOn('modal') && now() - lastTouch > IDLE_MS) goHome();
  if (todayKey() !== lastDay) {
    lastDay = todayKey();if (isOn('home')) renderHome();if (isOn('kid')) renderKid();
  }
}, 15000);
var rzT = void 0;
window.addEventListener('resize', function () {
  clearTimeout(rzT);rzT = setTimeout(function () {
    if (isOn('home')) renderChart();if (running) fitCanvas();
  }, 150);
});
window.addEventListener('orientationchange', function () {
  return setTimeout(function () {
    if (isOn('home')) renderChart();
  }, 400);
});

/* =====================================================================
   부모 메뉴 — 오른쪽 아래 ⚙️ 를 2초 누르기 → 비밀번호 (기본 1234)
   ===================================================================== */
var gear = $('#gear');
var holdT = void 0;
var startHold = function startHold(e) {
  e.preventDefault();gear.classList.add('hold');clearTimeout(holdT);holdT = setTimeout(function () {
    gear.classList.remove('hold');openPin();
  }, 2000);
};
var endHold = function endHold() {
  clearTimeout(holdT);gear.classList.remove('hold');
};
gear.addEventListener('touchstart', startHold);
gear.addEventListener('mousedown', startHold);
['touchend', 'touchcancel', 'mouseup', 'mouseleave'].forEach(function (ev) {
  return gear.addEventListener(ev, endHold);
});

function pinPad(title, onFull) {
  var v = '';
  var sh = openModal('<div class="pin"><h3>' + title + '</h3><div class="dots"><i></i><i></i><i></i><i></i></div>\n    <div class="keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, '취소', 0, '⌫'].map(function (k) {
    return '<button data-k="' + k + '">' + k + '</button>';
  }).join('') + '</div></div>');
  var dots = sh.querySelector('.dots');
  var paint = function paint() {
    return dots.querySelectorAll('i').forEach(function (d, i) {
      return d.classList.toggle('f', i < v.length);
    });
  };
  sh.querySelectorAll('[data-k]').forEach(function (b) {
    b.onclick = function () {
      var k = b.getAttribute('data-k');
      if (k === '취소') {
        closeModal();return;
      }
      if (k === '⌫') v = v.slice(0, -1);else if (v.length < 4) v += k;
      paint();
      if (v.length === 4 && !onFull(v)) {
        dots.classList.remove('shake');void dots.offsetWidth;dots.classList.add('shake');sfx.nope();v = '';setTimeout(paint, 300);
      }
    };
  });
}
function openPin() {
  pinPad('🔐 부모님 비밀번호', function (v) {
    if (v !== S.settings.pin) return false;parentMenu();return true;
  });
}
function parentMenu() {
  var st = S.settings;
  var fsLabel = fsSupported ? '<button class="pbtn" data-act="kiosk">' + (kioskOn && fsEl() ? '전체화면 해제 (잠금 풀기)' : '전체화면 다시 켜기') + '</button>' : '';
  var sh = openModal('<div class="pmenu"><h3>\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC66 \uBD80\uBAA8\uB2D8 \uBA54\uB274</h3>\n    <div class="grp"><span>\uD654\uBA74</span><div class="row">' + fsLabel + '\n      <button class="pbtn' + (st.idle ? ' on' : '') + '" data-act="idle">3\uBD84 \uD6C4 \uD604\uD669\uD310 \uC790\uB3D9 \uBCF5\uADC0 ' + (st.idle ? 'ON' : 'OFF') + '</button>\n      <button class="pbtn' + (st.sound ? ' on' : '') + '" data-act="sound">\uC18C\uB9AC ' + (st.sound ? 'ON' : 'OFF') + '</button></div></div>\n    <div class="grp"><span>\uC2B5\uAD00 \uBE59\uACE0 \uAE30\uC900 (\uD558\uB8E8\uC5D0 \uBA87 % \uD558\uBA74 \uBE59\uACE0?)</span><div class="row">\n      ' + [1, .9, .8, .7].map(function (p) {
    return '<button class="pbtn' + (st.pass === p ? ' on' : '') + '" data-pass="' + p + '">' + Math.round(p * 100) + '%' + (p === 1 ? ' (전부)' : '') + '</button>';
  }).join('') + '</div></div>\n    <div class="grp"><span>\uAE30\uB85D \uBCF4\uAD00</span><div class="row">\n      <button class="pbtn" data-act="csv">\uC5D1\uC140(CSV) \uB0B4\uBCF4\uB0B4\uAE30</button>\n      <button class="pbtn" data-act="backup">\uBC31\uC5C5 \uB9CC\uB4E4\uAE30</button>\n      <button class="pbtn" data-act="restore">\uBC31\uC5C5 \uBD88\uB7EC\uC624\uAE30</button></div></div>\n    <div class="grp"><span>\uAD00\uB9AC</span><div class="row">\n      <button class="pbtn" data-act="pin">\uBE44\uBC00\uBC88\uD638 \uBC14\uAFB8\uAE30</button>\n      <button class="pbtn danger" data-act="reset">\uBAA8\uB4E0 \uAE30\uB85D \uC9C0\uC6B0\uAE30</button>\n      <button class="pbtn" data-act="close">\uB2EB\uAE30</button></div></div></div>');
  sh.querySelectorAll('[data-pass]').forEach(function (b) {
    b.onclick = function () {
      st.pass = +b.getAttribute('data-pass');save();rerender();parentMenu();
    };
  });
  sh.querySelectorAll('[data-act]').forEach(function (b) {
    b.onclick = function () {
      var act = b.getAttribute('data-act');
      if (act === 'kiosk') {
        if (kioskOn && fsEl()) {
          exitKiosk();closeModal();toast('🔓 전체화면을 해제했어요');
        } else {
          kioskOn = true;enterKiosk();closeModal();
        }
      } else if (act === 'idle') {
        st.idle = !st.idle;save();parentMenu();
      } else if (act === 'sound') {
        st.sound = !st.sound;save();rerender();parentMenu();
      } else if (act === 'csv') exportCSV();else if (act === 'backup') download('\uCC4C\uB9B0\uC9C0\uBC31\uC5C5_' + todayKey() + '.json', JSON.stringify(S), 'application/json');else if (act === 'restore') restore();else if (act === 'pin') pinPad('새 비밀번호 4자리', function (v) {
        st.pin = v;save();closeModal();toast('🔐 비밀번호를 바꿨어요');return true;
      });else if (act === 'reset') {
        ask('정말 <b>두 아이의 모든 기록</b>을 지울까요?<br>되돌릴 수 없어요. (먼저 백업을 권장해요)', '모두 지우기').then(function (ok) {
          if (!ok) return;
          var keep = S.settings;S = blank();S.settings = keep;save();
          Object.keys(shown).forEach(function (k) {
            delete shown[k];
          });rerender();toast('🗑️ 기록을 모두 지웠어요');
        });
      } else if (act === 'close') closeModal();
    };
  });
}
function rerender() {
  if (isOn('kid')) {
    shown[curKid] = stats(curKid).total;renderKid();
  } else if (isOn('home')) renderHome();
}
// 파일 저장이 안 되는 기기(구형 iPad 등)에서는 내용을 보여 주고 복사하게 함
function showText(title, text) {
  var sh = openModal('<div class="pmenu"><h3>\uD83D\uDCCB ' + title + '</h3>\n    <p style="font-size:14px;color:#5B6482;margin-bottom:8px;line-height:1.5">\uC774 \uAE30\uAE30\uC5D0\uC11C\uB294 \uD30C\uC77C \uC800\uC7A5\uC774 \uC548 \uB3FC\uC694. \uC544\uB798 \uB0B4\uC6A9\uC744 \uAE38\uAC8C \uB20C\uB7EC <b>\uC804\uCCB4 \uC120\uD0DD \u2192 \uBCF5\uC0AC</b>\uD55C \uB4A4 \uBA54\uBAA8\uB098 \uBA54\uC77C\uC5D0 \uBD99\uC5EC \uB123\uC5B4 \uBCF4\uAD00\uD558\uC138\uC694.</p>\n    <textarea class="dump" readonly></textarea><div class="row" style="margin-top:10px"><button class="pbtn" data-x>\uB2EB\uAE30</button></div></div>');
  sh.querySelector('textarea').value = text;
  sh.querySelector('[data-x]').onclick = closeModal;
}
function download(name, text, type) {
  var a = document.createElement('a');
  if (IOS || !('download' in a)) {
    showText(name, text);return;
  }
  a.href = URL.createObjectURL(new Blob([text], { type: type }));a.download = name;
  document.body.appendChild(a);a.click();
  setTimeout(function () {
    URL.revokeObjectURL(a.href);rm(a);
  }, 500);
}
function applyBackup(text) {
  try {
    var o = normalize(JSON.parse(text));
    if (!o) throw 0;
    o.settings = Object.assign({}, S.settings, o.settings);
    S = o;save();Object.keys(shown).forEach(function (k) {
      delete shown[k];
    });rerender();closeModal();toast('📂 백업을 불러왔어요');
    return true;
  } catch (e) {
    toast('⚠️ 올바른 백업 내용이 아니에요');return false;
  }
}
function restore() {
  var sh = openModal('<div class="pmenu"><h3>\uD83D\uDCC2 \uBC31\uC5C5 \uBD88\uB7EC\uC624\uAE30</h3>\n    <p style="font-size:14px;color:#5B6482;margin-bottom:8px;line-height:1.5">\'\uBC31\uC5C5 \uB9CC\uB4E4\uAE30\'\uB85C \uBCF5\uC0AC\uD574 \uB454 \uB0B4\uC6A9\uC744 \uC544\uB798\uC5D0 \uBD99\uC5EC \uB123\uACE0 \uBD88\uB7EC\uC624\uAE30\uB97C \uB204\uB974\uC138\uC694.</p>\n    <textarea class="dump" id="restoreTxt"></textarea>\n    <div class="row" style="margin-top:10px"><button class="pbtn on" data-go>\uBD88\uB7EC\uC624\uAE30</button>' + (IOS ? '' : '<button class="pbtn" data-file>파일에서 고르기</button>') + '<button class="pbtn" data-x>\uB2EB\uAE30</button></div></div>');
  sh.querySelector('[data-go]').onclick = function () {
    return applyBackup(sh.querySelector('#restoreTxt').value);
  };
  sh.querySelector('[data-x]').onclick = closeModal;
  var fb = sh.querySelector('[data-file]');
  if (fb) fb.onclick = function () {
    var inp = document.createElement('input');inp.type = 'file';inp.accept = '.json,application/json';
    inp.onchange = function () {
      var f = inp.files[0];if (!f) return;
      var rd = new FileReader();rd.onload = function () {
        return applyBackup(rd.result);
      };rd.readAsText(f);
    };
    inp.click();
  };
}
function exportCSV() {
  var L = [];
  KIDS.forEach(function (kd) {
    var s = stats(kd.id);
    L.push([kd.name + ' \uC2B5\uAD00\uCC4C\uB9B0\uC9C0']);
    L.push(['날짜'].concat(kd.habits.map(strip), ['달성', '빙고']));
    DAYS.forEach(function (k) {
      var a = S.habit[kd.id][k] || [];L.push([mdLabel(k)].concat(kd.habits.map(function (_, i) {
        return a[i] ? 'O' : '';
      }), [habitCount(kd.id, k) + '/' + habitN(kd.id), dayPass(kd.id, k) ? 'O' : '']));
    });
    L.push(['습관 보상', s.rewardWon].concat(s.earned.map(function (e) {
      return e.label + ' \uC5F0\uC18D(' + mdLabel(e.date) + ') ' + e.won;
    })));
    L.push([]);
    L.push([kd.name + ' \uC6A9\uB3C8\uCC4C\uB9B0\uC9C0']);
    L.push(['날짜'].concat(ALLOW.map(function (a) {
      return strip(a.name) + '(' + a.won + ')';
    }), ['합계']));
    DAYS.forEach(function (k) {
      var a = S.allow[kd.id][k] || [];L.push([mdLabel(k)].concat(ALLOW.map(function (_, i) {
        return a[i] || '';
      }), [allowWon(kd.id, k)]));
    });
    L.push(['용돈 합계', s.allowTotal]);L.push(['총 누적(용돈+습관보상)', s.total]);L.push([]);L.push([]);
  });
  var csv = L.map(function (r) {
    return r.map(function (v) {
      return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    }).join(',');
  }).join('\r\n');
  download('\uCC4C\uB9B0\uC9C0\uAE30\uB85D_' + todayKey() + '.csv', '﻿' + csv, 'text/csv;charset=utf-8');
}

/* ---------- 초기 화면 ---------- */
(function () {
  var s = START_D,
      e = END_D;
  $('#periodText').textContent = s.getFullYear() + '. ' + (s.getMonth() + 1) + '. ' + s.getDate() + ' \u2013 ' + e.getFullYear() + '. ' + (e.getMonth() + 1) + '. ' + e.getDate() + ' \xB7 ' + DAYS.length + '\uC77C';
  $('#startKids').innerHTML = KIDS.map(function (k) {
    return '<span class="sk" style="--c:' + k.color + '">' + k.emoji + '<b>' + k.name + '</b></span>';
  }).join('');
  // iPad Safari에서 그냥 연 경우: 홈 화면에 추가하는 방법 안내
  if (IOS && !STANDALONE) $('#startCard').className += ' show-ios-hint';
})();

// 확인·점검용 (콘솔에서 APP.goKid('jg') 등)
window.APP = { goKid: goKid, goHome: goHome, stats: stats, DAYS: DAYS, getS: function getS() {
    return S;
  }, setS: function setS(o) {
    S = o;
  } };
