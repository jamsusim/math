/* exam-core.js — 심화·경시 테스트의 뼈대 (문제 조각·객관식/단답형 만들기·배점)
   24세트(초1~초6 × 3·6·9·12월)의 문제는 exam-low.js / exam-high.js 의 GEN 에 있고,
   세트 구성(어떤 유형을 어떤 순서로)은 exam-sets.js 에 있다. */
var Exam = (function () {
  'use strict';

  var CIRC = ['①', '②', '③', '④', '⑤'];

  function T(s) { return { k: 't', v: String(s) }; }
  function FR(n, d) { return { k: 'f', n: String(n), d: String(d) }; }
  function MX(w, n, d) { return { k: 'mx', w: String(w), n: String(n), d: String(d) }; }
  function BX(w) { return { k: 'b', w: w || '' }; }
  function FIG(s) { return { k: 'svg', v: s }; }

  /* 값 → 화면 글자 (선택지·정답 표시용) */
  function text(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'string' || typeof v === 'number') return String(v);
    if (Array.isArray(v)) {
      return v.map(function (t) {
        if (typeof t === 'string') return t;
        if (!t) return '';
        if (t.k === 't') return t.v;
        if (t.k === 'f') return t.n + '/' + t.d;
        if (t.k === 'mx') return t.w + ' ' + t.n + '/' + t.d;
        if (t.k === 'b') return '□';
        if (t.k === 'sq') return '√' + text(t['in']);
        if (t.k === 'pw') return t.b + '^' + t.e;
        return '';
      }).join('');
    }
    if (v.svg) return '(그림)';
    return '';
  }
  function keyOf(v) { return text(v) + '|' + (v && v.svg ? v.svg : ''); }

  function numWrongs(ans, extra) {
    var cands = (extra || []).concat([
      ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, ans + 5, ans - 5,
      ans + 10, ans - 10, ans + 11, ans - 11, ans + 20, ans - 20, ans + 4, ans - 4,
      ans * 2, Math.round(ans / 2), ans + 30, ans - 30, ans + 100, ans - 100
    ]);
    var out = [];
    cands.forEach(function (v) {
      v = Math.round(v);
      if (v === ans || v < 0 || !isFinite(v)) return;
      if (out.indexOf(v) < 0) out.push(v);
    });
    return out;
  }

  /* 객관식: correct 는 문자열/토큰배열/{svg}. wrongs 는 최소 4개 */
  function mc(rng, o) {
    var correct = o.correct;
    var uniq = [], seen = {};
    seen[keyOf(correct)] = 1;
    (o.wrongs || []).forEach(function (w) {
      var k = keyOf(w);
      if (seen[k]) return;
      if (!k.trim()) return;
      seen[k] = 1;
      uniq.push(w);
    });
    if (uniq.length < 4) throw new Error('선택지가 4개보다 적습니다: ' + text(correct));
    var pick = rng.shuffle(uniq).slice(0, 4);
    var list = [correct].concat(pick);
    var order = rng.shuffle([0, 1, 2, 3, 4]);
    var shuffled = order.map(function (i) { return list[i]; });
    var idx = shuffled.indexOf(correct);
    return {
      type: 'mc', stem: o.stem, figs: o.figs || [], choices: shuffled, ans: idx,
      ansText: CIRC[idx] + (text(correct) ? ' ' + text(correct) : ''),
      expl: o.expl || '', meta: o.meta || {}
    };
  }

  /* 단답형: answer 는 토큰 배열 */
  function short(rng, o) {
    return {
      type: 'short', stem: o.stem, figs: o.figs || [], choices: null, ans: null,
      answer: o.answer, ansText: text(o.answer) + (o.unit ? ' ' + o.unit : ''),
      expl: o.expl || '', meta: o.meta || {}
    };
  }

  /* 숫자 답을 단답형으로 */
  function shortNum(rng, stem, figs, value, unit, expl, meta) {
    var toks = [T(String(value))];
    if (unit) toks.push(T(' ' + unit));
    return short(rng, { stem: stem, figs: figs, answer: toks, unit: '', expl: expl, meta: meta || { num: value } });
  }
  /* 숫자 답을 객관식으로 */
  function unitText(unit) {
    if (!unit) return '';
    if (unit === '각형' || unit === '번째' || unit === '가지') return unit;
    return ' ' + unit;
  }
  function mcNum(rng, stem, figs, value, unit, wrongs, expl, meta) {
    var correct = String(value) + unitText(unit);
    var pool;
    if (wrongs && wrongs.length >= 4) {
      pool = [];
      wrongs.forEach(function (v) {
        v = Math.round(v);
        if (v !== value && v >= 0 && pool.indexOf(v) < 0) pool.push(v);
      });
      if (pool.length < 4) pool = Exam.numWrongs(value, pool);
    } else {
      pool = Exam.numWrongs(value, (wrongs || []).slice());
    }
    var ws = pool.map(function (w) {
      return String(w) + unitText(unit);
    });
    return mc(rng, {
      stem: stem, figs: figs, correct: correct, wrongs: ws, expl: expl,
      meta: meta || { num: value }
    });
  }

  /* 분수 표기: 약분해서 정수·대분수·진분수로 */
  function fracTok(n, d) {
    var g = gcd(n, d) || 1;
    n = n / g; d = d / g;
    if (d === 1) return [T(String(n))];
    if (n > d) return [MX(Math.floor(n / d), n % d, d)];
    return [FR(n, d)];
  }
  function mcFrac(rng, o) {
    var correct = fracTok(o.n, o.d);
    var seen = {}; seen[text(correct)] = 1;
    var wrongs = [];
    function push(p) {
      if (!p || p[0] <= 0 || p[1] <= 0) return;
      var t = fracTok(p[0], p[1]), k = text(t);
      if (seen[k]) return;
      seen[k] = 1; wrongs.push(t);
    }
    (o.wrongs || []).forEach(push);
    [[o.n + 1, o.d], [o.n, o.d + 1], [o.n * 2, o.d], [o.n, o.d * 2], [o.n + o.d, o.d],
      [o.d, o.n], [o.n - 1, o.d], [o.n + 1, o.d + 1], [o.n, Math.max(1, o.d - 1)]].forEach(push);
    var i = 2;
    while (wrongs.length < 4 && i < 40) {
      push([o.n + i, o.d]); push([o.n, o.d + i]); push([o.n * i, o.d]); push([o.n + i, o.d + i]);
      i++;
    }
    return mc(rng, { stem: o.stem, figs: o.figs, correct: correct, wrongs: wrongs, expl: o.expl, meta: o.meta });
  }
  /* 소수 답: 서로 다른 5개 (소수 한·두 자리 그대로) */
  function decWrongs(value, extra) {
    var v = Number(value);
    var cands = (extra || []).concat([
      v + 0.1, v - 0.1, v + 0.2, v - 0.2, v + 1, v - 1, v + 0.01, v - 0.01,
      v * 10, v / 10, Math.round(v) + 0.1, v + 2, v - 2
    ]);
    var out = [];
    cands.forEach(function (x) {
      x = Math.round(x * 100) / 100;
      if (x === Math.round(v * 100) / 100 || x < 0 || out.indexOf(x) >= 0) return;
      out.push(x);
    });
    return out;
  }
  function mcDec(rng, o) {
    var unit = o.unit ? ' ' + o.unit : '';
    var correct = String(o.value) + unit;
    var pool = decWrongs(o.value, o.wrongs || []).map(function (v) { return String(v) + unit; });
    return mc(rng, { stem: o.stem, figs: o.figs, correct: correct, wrongs: pool, expl: o.expl, meta: o.meta });
  }

  /* 시각 선택지: 서로 다른 5개를 만든다 */
  function timeOpts(h, m) {
    var set = [];
    function push(H, M) {
      H = ((Math.round(H) - 1) % 12 + 12) % 12 + 1;
      M = ((Math.round(M) % 60) + 60) % 60;
      var s = H + '시 ' + M + '분';
      if (set.indexOf(s) < 0) set.push(s);
    }
    push(h, m);
    [[0, 10], [0, 20], [0, 30], [1, 0], [-1, 0], [0, -10], [2, 0], [0, 5]].forEach(function (o) { push(h + o[0], m + o[1]); });
    return set;
  }
  function mcTime(rng, stem, figs, h, m, expl) {
    var opts = timeOpts(h, m);
    return mc(rng, { stem: stem, figs: figs, correct: opts[0], wrongs: opts.slice(1), expl: expl });
  }

  /* ---- 공통 계산 도우미 ---- */
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  function gcdArr(a) { return a.reduce(function (x, y) { return gcd(x, y); }); }
  function divi(a, b) { return { q: Math.floor(a / b), r: a % b }; }
  function money(n) { return n.toLocaleString('en-US'); }
  function josa(n, withBatchim, without) { return [0, 1, 3, 6, 7, 8].indexOf(Math.abs(n) % 10) >= 0 ? withBatchim : without; }

  /* ---- 학년별 수 범위 ---- */
  function band(cfg) {
    var g = cfg.grade || 4, t = cfg.tier || 'm';
    return { g: g, t: t, hard: t === 'h', basic: t === 'b' };
  }

  var GEN = {};
  function def(key, fn) { GEN[key] = fn; }

  /* 배점표: 1~5번 3점, 6~15번 4점, 16~20번 5점, 21~25번 6점 (총 110점) */
  function pointsAt(i) {
    if (i < 5) return 3;
    if (i < 15) return 4;
    if (i < 20) return 5;
    return 6;
  }

  return {
    CIRC: CIRC, T: T, FR: FR, MX: MX, BX: BX, FIG: FIG, text: text, keyOf: keyOf,
    mc: mc, short: short, shortNum: shortNum, mcNum: mcNum, numWrongs: numWrongs,
    timeOpts: timeOpts, mcTime: mcTime, fracTok: fracTok, mcFrac: mcFrac, mcDec: mcDec, decWrongs: decWrongs,
    gcd: gcd, lcm: lcm, gcdArr: gcdArr, divi: divi, money: money, josa: josa,
    band: band, def: def, GEN: GEN, pointsAt: pointsAt
  };
})();
if (typeof module !== 'undefined') module.exports = Exam;
