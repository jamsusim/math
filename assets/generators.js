/* generators.js — 문제 생성기 (DOM 없이 동작, 시드만 있으면 같은 문제가 다시 나온다)
   MathGen.generate(typeId, sheetNo, count) -> 문제지 한 장 데이터
   MathGen.menu -> 화면 목록용 메뉴
   문제 조각(token)은 renderer.js 가 HTML 로 그린다. */
var MathGen = (function () {
  'use strict';

  /* ================= 시드 난수 ================= */
  function hash32(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function RNG(seed) { this.f = mulberry32(seed); }
  RNG.prototype.next = function () { return this.f(); };
  RNG.prototype.int = function (a, b) { return a + Math.floor(this.f() * (b - a + 1)); };
  RNG.prototype.pick = function (arr) { return arr[Math.floor(this.f() * arr.length)]; };
  RNG.prototype.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(this.f() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  /* ================= 문제 조각 ================= */
  function T(s) { return { k: 't', v: s }; }
  function F(n, d) { return { k: 'f', n: n, d: d }; }
  function MX(w, n, d) { return { k: 'mx', w: w, n: n, d: d }; }
  function BOX(w) { return { k: 'b', w: w || '' }; }
  function BR() { return { k: 'br' }; }
  function V(a, b, op, rows, ans, partials) { return { k: 'v', a: String(a), b: String(b), op: op, rows: rows || 0, ans: ans === undefined ? null : String(ans), partials: partials || null }; }
  function DV(d, n, q, r) { return { k: 'dv', d: d, n: String(n), q: q === undefined ? null : q, r: r === undefined ? null : r }; }
  function TV(a, op, b, res, unit) { return { k: 'tv', a: a, b: b, op: op, res: res || null, unit: unit || null }; }
  function CLK(h, m) { return { k: 'clk', h: h, m: m }; }
  function P(tokens, answer, meta) { return { tokens: tokens, answer: answer, meta: meta || {} }; }

  /* 받침에 맞는 조사 (마지막 숫자를 읽었을 때 받침이 있는지) */
  function josaEun(n) { return [0, 1, 3, 6, 7, 8].indexOf(Math.abs(n) % 10) >= 0 ? '은' : '는'; }
  function josaI(n) { return [0, 1, 3, 6, 7, 8].indexOf(Math.abs(n) % 10) >= 0 ? '이' : '가'; }
  /* '으로/로' — 끝자리를 읽었을 때 받침이 ㄹ 이 아닌 받침이 있으면 '으로' */
  function josaRo(n) { return [0, 3, 6].indexOf(Math.abs(n) % 10) >= 0 ? '으로' : '로'; }

  /* ================= 자리수 도우미 ================= */
  function digits(n) { return String(n).split('').map(Number); }
  function carriesOf(a, b) {
    var da = digits(a), db = digits(b), n = Math.max(da.length, db.length), c = 0, cnt = 0;
    for (var i = 1; i <= n; i++) {
      var x = (da[da.length - i] || 0) + (db[db.length - i] || 0) + c;
      c = x >= 10 ? 1 : 0;
      if (c) cnt++;
    }
    return cnt;
  }
  function borrowsOf(a, b) {
    var da = digits(a), db = digits(b), n = Math.max(da.length, db.length), br = 0, cnt = 0;
    for (var i = 1; i <= n; i++) {
      var x = (da[da.length - i] || 0) - (db[db.length - i] || 0) - br;
      if (x < 0) { br = 1; cnt++; } else br = 0;
    }
    return cnt;
  }

  /* 3자리 + 3자리, 받아올림 횟수 지정 */
  function makeAdd3(rng, carries) {
    for (var t = 0; t < 20000; t++) {
      var a = rng.int(100, 899), b = rng.int(100, 999 - a);
      if (b < 100) continue;
      if (carries === 'any') { if (carriesOf(a, b) > 0) return [a, b]; }
      else if (carriesOf(a, b) === carries) return [a, b];
    }
    return [234, 125];
  }
  function makeSub3(rng, borrows) {
    for (var t = 0; t < 20000; t++) {
      var a = rng.int(200, 999), b = rng.int(100, a - 1);
      if (b < 100) continue;
      if (borrows === 'any') return [a, b];
      if (borrowsOf(a, b) === borrows) return [a, b];
    }
    return [856, 231];
  }

  /* ================= 3-1 1단원 덧셈과 뺄셈 ================= */
  function addSubHoriz(add, kind) {
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var v = add ? makeAdd3(rng, kind) : makeSub3(rng, kind);
        var a = v[0], b = v[1], op = add ? '+' : '-', res = add ? a + b : a - b;
        out.push(P([T(a + ' ' + op + ' ' + b + ' =')], [T(String(res))], {
          a: a, b: b, op: op, res: res,
          carries: add ? carriesOf(a, b) : 0, borrows: add ? 0 : borrowsOf(a, b)
        }));
      }
      return out;
    };
  }

  /* ================= 3-1 3단원 나눗셈 ================= */
  function divBasicMix(rng, count) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var b = rng.int(2, 9), q = rng.int(2, 9), n = b * q;
      if (rng.next() < 0.5) {
        var thing = rng.pick(['사과', '연필', '구슬', '딱지', '색종이', '사탕']);
        out.push(P(
          [T(thing + ' ' + n + '개를 ' + b + '개씩 묶으면 '), BOX(), T('묶음입니다.')],
          [T(String(q))],
          { kind: 'bundle', n: n, b: b, q: q }
        ));
      } else {
        var line = n;
        for (var k = 0; k < q; k++) line += ' - ' + b;
        out.push(P(
          [T(n + ' - ' + new Array(q + 1).join(b + ' - ').slice(0, -2) + ' = 0'), T('  →  ' + n + ' ÷ '), BOX(), T(' = '), BOX()],
          [T(String(b)), T(String(q))],
          { kind: 'repeated', n: n, b: b, q: q }
        ));
      }
    }
    return out;
  }

  function mulDivRelation(rng, count) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var a = rng.int(2, 9), b = rng.int(2, 9), p = a * b;
      out.push(P(
        [T(a + ' × ' + b + ' = ' + p), BR(),
          T('→ '), BOX(), T(' ÷ '), BOX(), T(' = '), BOX(), BR(),
          T('→ '), BOX(), T(' ÷ '), BOX(), T(' = '), BOX()],
        [T(String(p)), T(String(a)), T(String(b)), T(String(p)), T(String(b)), T(String(a))],
        { a: a, b: b, p: p }
      ));
    }
    return out;
  }
  function divMulRelation(rng, count) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var a = rng.int(2, 9), b = rng.int(2, 9), p = a * b;
      out.push(P(
        [T(p + ' ÷ ' + b + ' = ' + a), BR(),
          T('→ '), BOX(), T(' × '), BOX(), T(' = '), BOX(), BR(),
          T('→ '), BOX(), T(' × '), BOX(), T(' = '), BOX()],
        [T(String(b)), T(String(a)), T(String(p)), T(String(a)), T(String(b)), T(String(p))],
        { a: a, b: b, p: p }
      ));
    }
    return out;
  }
  function divideTable(vertical) {
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var b = rng.int(2, 9), q = rng.int(2, 9), n = b * q;
        if (vertical) out.push(P([DV(b, n)], [DV(b, n, q, 0)], { b: b, n: n, q: q, r: 0 }));
        else out.push(P([T(n + ' ÷ ' + b + ' =')], [T(String(q))], { b: b, n: n, q: q, r: 0 }));
      }
      return out;
    };
  }

  /* ================= 3-1 4단원 곱셈 ================= */
  /* 두 자리 수를 곱할 때의 부분곱 (세로셈 정답용) */
  function partialsOf(a, b) {
    if (b < 10) return null;
    return [a * (b % 10), a * Math.floor(b / 10) * 10];
  }

  function mulTens(vertical) {
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var a = rng.int(2, 9) * 10, b = rng.int(2, 9), p = a * b;
        if (vertical) out.push(P([V(a, b, '×', 0)], [V(a, b, '×', 0, p)], { a: a, b: b, p: p }));
        else out.push(P([T(a + ' × ' + b + ' =')], [T(String(p))], { a: a, b: b, p: p }));
      }
      return out;
    };
  }
  /* 몇십몇 × 몇, 단계별 올림 조건
     mode: 'none' 올림없음, 'tens' 십의 자리 올림, 'ones' 일의 자리 올림, 'both' 둘 다 */
  function mul2x1(mode, vertical) {
    return function (rng, count) {
      var out = [], guard = 0;
      while (out.length < count && guard++ < count * 40) {
        for (var t = 0; t < 500; t++) {
          var a = rng.int(11, 99), b = rng.int(2, 9);
          if (a % 10 === 0) continue;
          var ones = a % 10, tens = Math.floor(a / 10);
          var cOnes = ones * b >= 10;
          var cTens = tens * b + Math.floor(ones * b / 10) >= 10;
          var ok = false;
          if (mode === 'none') ok = !cOnes && !cTens;
          else if (mode === 'ones') ok = cOnes && !cTens;
          else if (mode === 'tens') ok = cTens && !cOnes;
          else ok = cOnes && cTens;
          if (!ok) continue;
          var p = a * b;
          out.push({
            tokens: vertical ? [V(a, b, '×', 0)] : [T(a + ' × ' + b + ' =')],
            answer: vertical ? [V(a, b, '×', 0, p)] : [T(String(p))],
            meta: { a: a, b: b, p: p, carryOnes: cOnes, carryTens: cTens }
          });
          break;
        }
      }
      return out;
    };
  }

  /* ================= 3-1 5단원 길이와 시간 ================= */
  function cmMm(rng) {
    if (rng.next() < 0.5) {
      var cm = rng.int(2, 40), mm = rng.int(1, 9);
      return P([T(cm * 10 + mm + 'mm = '), BOX(), T('cm '), BOX(), T('mm')],
        [T(String(cm)), T(String(mm))], { kind: 'mm2cm', cm: cm, mm: mm });
    }
    var c2 = rng.int(2, 40), m2 = rng.int(1, 9);
    return P([T(c2 + 'cm ' + m2 + 'mm = '), BOX(), T('mm')], [T(String(c2 * 10 + m2))],
      { kind: 'cm2mm', cm: c2, mm: m2 });
  }
  function mKm(rng) {
    if (rng.next() < 0.5) {
      var km = rng.int(2, 9), m = rng.int(1, 999);
      return P([T(km + 'km ' + m + 'm = '), BOX('w'), T('m')], [T(String(km * 1000 + m))],
        { kind: 'km2m', km: km, m: m });
    }
    var tot = rng.int(1001, 9999);
    return P([T(tot + 'm = '), BOX(), T('km '), BOX(), T('m')],
      [T(String(Math.floor(tot / 1000))), T(String(tot % 1000))], { kind: 'm2km', total: tot });
  }
  function minSec(rng) {
    if (rng.next() < 0.5) {
      var sec = rng.int(61, 599);
      return P([T(sec + '초 = '), BOX(), T('분 '), BOX(), T('초')],
        [T(String(Math.floor(sec / 60))), T(String(sec % 60))], { kind: 'sec2min', sec: sec });
    }
    var mi = rng.int(2, 9), s = rng.int(1, 59);
    return P([T(mi + '분 ' + s + '초 = '), BOX('w'), T('초')], [T(String(mi * 60 + s))],
      { kind: 'min2sec', min: mi, sec: s });
  }
  function timeTriplet(rng, maxH) {
    return [rng.int(1, maxH || 8), rng.int(0, 59), rng.int(0, 59)];
  }
  function timeAdd(vertical) {
    return function (rng) {
      var a = timeTriplet(rng, 5), b = timeTriplet(rng, 3);
      var ts = (a[0] + b[0]) * 3600 + (a[1] + b[1]) * 60 + (a[2] + b[2]);
      var res = [Math.floor(ts / 3600), Math.floor(ts % 3600 / 60), ts % 60];
      var toks = vertical ? [TV(a, '+', b, null)]
        : [T(fmtTime(a) + ' + ' + fmtTime(b) + ' =')];
      var ans = vertical ? [TV(a, '+', b, res)] : [T(fmtTime(res))];
      return P(toks, ans, { a: a, b: b, res: res, op: '+' });
    };
  }
  function timeSub() {
    return function (rng) {
      var a = timeTriplet(rng, 9), b = timeTriplet(rng, 4);
      var ta = a[0] * 3600 + a[1] * 60 + a[2], tb = b[0] * 3600 + b[1] * 60 + b[2];
      if (ta <= tb) { var tmp = a; a = b; b = tmp; var tt = ta; ta = tb; tb = tt; }
      var d = ta - tb;
      var res = [Math.floor(d / 3600), Math.floor(d % 3600 / 60), d % 60];
      return P([TV(a, '-', b, null)], [TV(a, '-', b, res)], { a: a, b: b, res: res, op: '-' });
    };
  }
  function fmtTime(t) {
    var s = '';
    if (t[0]) s += t[0] + '시간 ';
    if (t[1]) s += t[1] + '분 ';
    if (!t[0] && !t[1]) return t[2] + '초';
    s += t[2] + '초';
    return s;
  }

  /* ================= 3-1 6단원 분수와 소수 ================= */
  function fracCount(rng) {
    var d = rng.int(3, 20), n = rng.int(2, d - 1);
    if (d === n) n = d - 1;
    return P([F(n, d), T(josaEun(n) + ' '), F(1, d), T(josaI(1) + ' '), BOX(), T('개입니다.')],
      [T(String(n))], { kind: 'unitcount', n: n, d: d });
  }
  function fracCompare(rng) {
    var d = rng.int(3, 20), a = rng.int(1, d - 1), b = rng.int(1, d - 1);
    while (b === a) b = rng.int(1, d - 1);
    return P([F(a, d), T(' '), BOX(), T(' '), F(b, d)],
      [T(a < b ? '<' : '>')], { kind: 'sameDenom', a: a, b: b, d: d });
  }
  function unitFracCompare(rng) {
    var a = rng.int(2, 20), b = rng.int(2, 20);
    while (b === a) b = rng.int(2, 20);
    return P([F(1, a), T(' '), BOX(), T(' '), F(1, b)],
      [T(a > b ? '<' : '>')], { kind: 'unitFraction', a: a, b: b });
  }
  function decToFrac(rng) {
    if (rng.next() < 0.55) {
      var t = rng.int(1, 9);
      return P([T('0.' + t), T('  →  분수로')], [F(t, 10)], { kind: 'onePlace', value: '0.' + t });
    }
    var t2 = rng.int(1, 99);
    while (t2 % 10 === 0) t2 = rng.int(1, 99);
    var s = (t2 < 10 ? '0' + t2 : String(t2));
    return P([T('0.' + s), T('  →  분수로')], [F(t2, 100)], { kind: 'twoPlace', value: '0.' + s });
  }
  function decRead(rng) {
    if (rng.next() < 0.5) {
      var k = rng.int(11, 99);
      return P([T('0.1이 ' + k + '개인 수는 ( '), BOX('w'), T(' )입니다.')],
        [T(String(k / 10))], { kind: 'tenths', k: k });
    }
    var k2 = rng.int(2, 99);
    return P([T('0.01이 ' + k2 + '개인 수는 ( '), BOX('w'), T(' )입니다.')],
      [T((k2 / 100).toFixed(2))], { kind: 'hundredths', k: k2 });
  }
  function decWrite(rng) {
    var r = rng.next();
    if (r < 0.4) {
      var n = rng.int(1, 9);
      return P([F(n, 10), T('  →  소수로')], [T('0.' + n)], { kind: 'tenth', n: n, d: 10 });
    }
    if (r < 0.75) {
      var n2 = rng.int(1, 99);
      while (n2 % 10 === 0) n2 = rng.int(1, 99);
      return P([F(n2, 100), T('  →  소수로')], [T('0.' + (n2 < 10 ? '0' + n2 : n2))], { kind: 'hundredth', n: n2, d: 100 });
    }
    var w = rng.int(1, 9), n3 = rng.int(1, 9);
    return P([MX(w, n3, 10), T('  →  소수로')], [T(w + '.' + n3)], { kind: 'mixed', w: w, n: n3, d: 10 });
  }
  function decCompare(rng) {
    var a = rng.int(1, 99) / 10, b = rng.int(1, 99) / 10;
    while (a === b) b = rng.int(1, 99) / 10;
    return P([T(a.toFixed(1) + ' '), BOX(), T(' ' + b.toFixed(1))],
      [T(a < b ? '<' : '>')], { kind: 'decimal', a: a, b: b });
  }

  /* ================= 3-2 1단원 곱셈 ================= */
  function mul3x1(carry, vertical) {
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        for (var t = 0; t < 8000; t++) {
          var a = rng.int(102, 999), b = rng.int(2, 9);
          var hasCarry = false, c = 0;
          var ds = digits(a);
          for (var k = ds.length - 1; k >= 0; k--) {
            var x = ds[k] * b + c;
            c = Math.floor(x / 10);
            if (c > 0 && k > 0) { hasCarry = true; break; }
          }
          if (c > 0) hasCarry = true;
          if (hasCarry !== !!carry) continue;
          var p = a * b;
          out.push(P(vertical ? [V(a, b, '×', 0)] : [T(a + ' × ' + b + ' =')],
            vertical ? [V(a, b, '×', 0, p)] : [T(String(p))],
            { a: a, b: b, p: p, carry: hasCarry }));
          break;
        }
      }
      return out;
    };
  }
  function mulTensTens(vertical) {
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var a = rng.int(2, 9) * 10, b = rng.int(2, 9) * 10, p = a * b;
        out.push(P(vertical ? [V(a, b, '×', 1)] : [T(a + ' × ' + b + ' =')],
          vertical ? [V(a, b, '×', 1, p, partialsOf(a, b))] : [T(String(p))], { a: a, b: b, p: p }));
      }
      return out;
    };
  }
  function mul2x1tens(vertical) { // 몇십몇 × 몇십
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var a = rng.int(11, 99), b = rng.int(2, 9) * 10, p = a * b;
        if (a % 10 === 0) a += 1;
        p = a * b;
        out.push(P(vertical ? [V(a, b, '×', 1)] : [T(a + ' × ' + b + ' =')],
          vertical ? [V(a, b, '×', 1, p, partialsOf(a, b))] : [T(String(p))], { a: a, b: b, p: p }));
      }
      return out;
    };
  }
  function mul1x2tens(vertical) { // 몇 × 몇십몇
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var a = rng.int(2, 9), b = rng.int(11, 99), p = a * b;
        if (b % 10 === 0) b += 1;
        p = a * b;
        out.push(P(vertical ? [V(a, b, '×', 1)] : [T(a + ' × ' + b + ' =')],
          vertical ? [V(a, b, '×', 1, p, partialsOf(a, b))] : [T(String(p))], { a: a, b: b, p: p }));
      }
      return out;
    };
  }
  function mul2x2(vertical) {
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var a = rng.int(11, 99), b = rng.int(11, 99);
        if (a % 10 === 0) a += 1;
        if (b % 10 === 0) b += 1;
        var p = a * b;
        out.push(P(vertical ? [V(a, b, '×', 2)] : [T(a + ' × ' + b + ' =')],
          vertical ? [V(a, b, '×', 2, p, partialsOf(a, b))] : [T(String(p))], { a: a, b: b, p: p }));
      }
      return out;
    };
  }

  /* ================= 3-2 2단원 나눗셈 ================= */
  function divTens(vertical) {
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var b = rng.int(2, 9), q = rng.int(2, 9), n = b * q * 10;
        if (n > 990) n = b * 10;
        out.push(P(vertical ? [DV(b, n)] : [T(n + ' ÷ ' + b + ' =')],
          vertical ? [DV(b, n, Math.floor(n / b), 0)] : [T(String(n / b))],
          { b: b, n: n, q: n / b, r: 0, kind: 'tens' }));
      }
      return out;
    };
  }
  function div2x1(kind, vertical) { // kind: 'norem' | 'rem' | 'mix'
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var wantRem = kind === 'rem' ? true : (kind === 'norem' ? false : rng.next() < 0.5);
        for (var t = 0; t < 4000; t++) {
          var b = rng.int(2, 9);
          var n = rng.int(11, 99);
          if (!wantRem && n % b !== 0) continue;
          if (wantRem && n % b === 0) continue;
          var qq = Math.floor(n / b), r = n % b;
          out.push(P(vertical ? [DV(b, n)] : [T(n + ' ÷ ' + b + ' =')],
            vertical ? [DV(b, n, qq, r)] : [T(String(qq) + (r ? ' … ' + r : ''))],
            { b: b, n: n, q: qq, r: r }));
          break;
        }
      }
      return out;
    };
  }
  function div3x1(kind, vertical) { // kind: 'norem' | 'rem'
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        for (var t = 0; t < 6000; t++) {
          var b = rng.int(2, 9), n = rng.int(102, 999);
          if (kind === 'norem' && n % b !== 0) continue;
          if (kind === 'rem' && n % b === 0) continue;
          var q = Math.floor(n / b), r = n % b;
          out.push(P(vertical ? [DV(b, n)] : [T(n + ' ÷ ' + b + ' =')],
            vertical ? [DV(b, n, q, r)] : [T(String(q) + (r ? ' … ' + r : ''))],
            { b: b, n: n, q: q, r: r }));
          break;
        }
      }
      return out;
    };
  }
  function divCheck(rng, count) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var b = rng.int(2, 9), q = rng.int(2, 9), r = rng.int(1, b - 1);
      var n = b * q + r;
      out.push(P(
        [T(n + ' ÷ ' + b + ' = '), BOX(), T(' … '), BOX(), T('     검산식 ( '), BOX('long'), T(' )')],
        [T(String(q) + ' … ' + r + '   검산식: ' + b + ' × ' + q + ' + ' + r + ' = ' + n)],
        { b: b, n: n, q: q, r: r, check: b + '×' + q + '+' + r + '=' + n }
      ));
    }
    return out;
  }

  /* ================= 3-2 4단원 분수 ================= */
  function fracWrite(rng) {
    var d = rng.int(2, 9), n = rng.int(1, d - 1);
    return P([T('전체를 똑같이 ' + d + josaRo(d) + ' 나눈 것 중 ' + n + '개는 전체의 '), BOX(), T(' 입니다.')],
      [F(n, d)], { kind: 'represent', n: n, d: d });
  }
  function fracOf(rng) {
    var d = rng.int(2, 9), k = rng.int(2, 12), total = d * k, n = rng.int(1, d - 1);
    return P([T(total + '의 '), F(n, d), T(josaEun(n) + ' '), BOX(), T('입니다.')],
      [T(String(total / d * n))], { kind: 'ofQuantity', total: total, n: n, d: d, value: total / d * n });
  }
  function improperMixed(rng) {
    if (rng.next() < 0.5) {
      var w = rng.int(1, 9), d = rng.int(2, 9), n = rng.int(1, d - 1);
      return P([MX(w, n, d), T('  →  가분수로')], [F(w * d + n, d)],
        { kind: 'toImproper', w: w, n: n, d: d, num: w * d + n });
    }
    var d2 = rng.int(2, 9), w2 = rng.int(1, 9), n2 = rng.int(1, d2 - 1);
    var num = w2 * d2 + n2;
    return P([F(num, d2), T('  →  대분수로')], [MX(w2, n2, d2)],
      { kind: 'toMixed', w: w2, n: n2, d: d2, num: num });
  }
  function fracCompare32(rng) {
    var r = rng.next();
    if (r < 0.45) {
      var d = rng.int(3, 12), a = rng.int(1, d - 1), b = rng.int(1, d - 1);
      while (b === a) b = rng.int(1, d - 1);
      return P([F(a, d), T(' '), BOX(), T(' '), F(b, d)], [T(a < b ? '<' : '>')],
        { kind: 'sameDenom', a: a, b: b, d: d });
    }
    var w1 = rng.int(1, 9), w2 = rng.int(1, 9), d1 = rng.int(2, 9), d2 = rng.int(2, 9);
    var n1 = rng.int(1, d1 - 1), n2 = rng.int(1, d2 - 1);
    if (w1 === w2 && n1 === n2 && d1 === d2) n2 = n2 === 1 ? 2 : 1;
    var v1 = w1 + n1 / d1, v2 = w2 + n2 / d2;
    return P([MX(w1, n1, d1), T(' '), BOX(), T(' '), MX(w2, n2, d2)],
      [T(v1 < v2 ? '<' : '>')], { kind: 'mixed', w1: w1, w2: w2, n1: n1, n2: n2, d1: d1, d2: d2 });
  }

  /* ================= 3-2 5단원 들이와 무게 ================= */
  function volUnit(rng) {
    if (rng.next() < 0.5) {
      var L = rng.int(2, 9), ml = rng.int(1, 999);
      return P([T(L + 'L ' + ml + 'mL = '), BOX('w'), T('mL')], [T(String(L * 1000 + ml))],
        { kind: 'L2mL', L: L, ml: ml });
    }
    var tot = rng.int(1001, 9999);
    return P([T(tot + 'mL = '), BOX(), T('L '), BOX(), T('mL')],
      [T(String(Math.floor(tot / 1000))), T(String(tot % 1000))], { kind: 'mL2L', total: tot });
  }
  function weightUnit(rng) {
    if (rng.next() < 0.5) {
      var kg = rng.int(2, 9), g = rng.int(1, 999);
      return P([T(kg + 'kg ' + g + 'g = '), BOX('w'), T('g')], [T(String(kg * 1000 + g))],
        { kind: 'kg2g', kg: kg, g: g });
    }
    var tot = rng.int(1001, 9999);
    return P([T(tot + 'g = '), BOX(), T('kg '), BOX(), T('g')],
      [T(String(Math.floor(tot / 1000))), T(String(tot % 1000))], { kind: 'g2kg', total: tot });
  }
  function volCalc(vertical) {
    return function (rng) {
      var aL = rng.int(2, 8), amL = rng.int(0, 999), op = rng.next() < 0.5 ? '+' : '-';
      var bL = rng.int(1, aL - 1), bmL = rng.int(0, 999);
      var ta = aL * 1000 + amL, tb = bL * 1000 + bmL;
      var res = op === '+' ? ta + tb : ta - tb;
      var rr = [Math.floor(res / 1000), res % 1000];
      var a = [aL, amL], b = [bL, bmL];
      return P([TV(a, op, b, null, 'volume')], [TV(a, op, b, rr, 'volume')],
        { a: a, b: b, res: rr, op: op, unit: 'volume', total: res });
    };
  }
  function weightCalc(vertical) {
    return function (rng) {
      var aK = rng.int(2, 9), aG = rng.int(0, 999), op = rng.next() < 0.5 ? '+' : '-';
      var bK = rng.int(1, aK - 1), bG = rng.int(0, 999);
      var ta = aK * 1000 + aG, tb = bK * 1000 + bG;
      var res = op === '+' ? ta + tb : ta - tb;
      var rr = [Math.floor(res / 1000), res % 1000];
      var a = [aK, aG], b = [bK, bG];
      return P([TV(a, op, b, null, 'weight')], [TV(a, op, b, rr, 'weight')],
        { a: a, b: b, res: rr, op: op, unit: 'weight', total: res });
    };
  }

  /* ================= 영역별 10×10칸 ================= */
  function grid10(op) {
    return function (rng) {
      function makeSet() {
        var cols, rows;
        if (op === '+') {
          cols = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
          rows = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
        } else if (op === '-') {
          cols = rng.shuffle([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
          rows = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
        } else {
          cols = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 0]);
          rows = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 0]);
          if (rng.next() < 0.5) { var t = cols; cols = rows; rows = t; }
        }
        return { op: op, cols: cols, rows: rows };
      }
      return [makeSet(), makeSet()];
    };
  }

  /* ================= 초등도형: 시계 각도 ================= */
  function clockAngleSet(rng) {
    var kinds = rng.shuffle(['acute', 'acute', 'acute', 'acute', 'right', 'right', 'right', 'right',
      'obtuse', 'obtuse', 'obtuse', 'obtuse']);
    var out = [], rightCount = rng.int(0, 1), used = {};
    for (var i = 0; i < 12; i++) {
      var kind = kinds[i], h = 3, m = 0, a = 90, found = false;
      if (kind === 'right') {
        h = (rightCount++ % 2) ? 9 : 3; m = 0; a = 90; found = true;
      } else {
        for (var t = 0; t < 4000 && !found; t++) {
          h = rng.int(1, 12);
          m = rng.int(0, 11) * 5;
          a = angleOf(h, m);
          if (kind === 'acute' && a >= 20 && a <= 80) found = true;
          if (kind === 'obtuse' && a >= 100 && a <= 165) found = true;
        }
        if (!found) {
          h = kind === 'acute' ? 2 : 5; m = kind === 'acute' ? 10 : 20;
          a = angleOf(h, m);
        }
      }
      var tk = h + ':' + m;
      if (kind !== 'right') {
        var tries = 0;
        while (used[tk] && tries++ < 60) {
          for (var u = 0; u < 4000; u++) {
            h = rng.int(1, 12); m = rng.int(0, 11) * 5;
            a = angleOf(h, m);
            if (kind === 'acute' && a >= 20 && a <= 80) break;
            if (kind === 'obtuse' && a >= 100 && a <= 165) break;
          }
          tk = h + ':' + m;
        }
      }
      used[tk] = 1;
      out.push({
        tokens: [CLK(h, m), BR(), T('( '), BOX('long'), T(' )')],
        answer: [T(h + '시 ' + m + '분 · ' + angleClass(a) + ' (' + fmtAngle(a) + ')')],
        meta: { h: h, m: m, angle: a, cls: angleClass(a), want: kind === 'right' ? '직각' : (kind === 'acute' ? '예각' : '둔각') }
      });
    }
    return out;
  }
  function angleOf(h, m) {
    var hd = (h % 12) * 30 + m * 0.5;
    var md = m * 6;
    var d = Math.abs(hd - md);
    return d > 180 ? 360 - d : d;
  }
  function angleClass(a) {
    if (Math.abs(a - 90) < 0.01) return '직각';
    return a < 90 ? '예각' : '둔각';
  }
  function fmtAngle(a) {
    return (Math.abs(a - Math.round(a)) < 0.01 ? String(Math.round(a)) : a.toFixed(1)) + '°';
  }

  /* ================= 진단테스트 ================= */
  function fmtTime2(t) { return fmtTime(t); }

  function oneAddSub(rng) {
    if (rng.next() < 0.55) {
      var v = makeAdd3(rng, 'any'), a = v[0], b = v[1];
      return P([T(a + ' + ' + b + ' =')], [T(String(a + b))],
        { a: a, b: b, op: '+', res: a + b, carries: carriesOf(a, b) });
    }
    var w = makeSub3(rng, 'any'), a2 = w[0], b2 = w[1];
    return P([T(a2 + ' - ' + b2 + ' =')], [T(String(a2 - b2))],
      { a: a2, b: b2, op: '-', res: a2 - b2, borrows: borrowsOf(a2, b2) });
  }
  function oneDiv(rng) {
    var b = rng.int(2, 9), q = rng.int(2, 9);
    return P([T(b * q + ' ÷ ' + b + ' =')], [T(String(q))], { b: b, n: b * q, q: q, r: 0 });
  }
  function oneMul(rng) {
    if (rng.next() < 0.3) {
      var t = rng.int(2, 9) * 10, u = rng.int(2, 9);
      return P([T(t + ' × ' + u + ' =')], [T(String(t * u))], { a: t, b: u, p: t * u });
    }
    var a = rng.int(11, 99), b = rng.int(2, 9);
    if (a % 10 === 0) a += 1;
    return P([T(a + ' × ' + b + ' =')], [T(String(a * b))], { a: a, b: b, p: a * b });
  }
  function oneTimeAdd(rng) {
    var a = timeTriplet(rng, 6), b = timeTriplet(rng, 4);
    var ts = (a[0] + b[0]) * 3600 + (a[1] + b[1]) * 60 + a[2] + b[2];
    var res = [Math.floor(ts / 3600), Math.floor(ts % 3600 / 60), ts % 60];
    return P([T(fmtTime(a) + ' + ' + fmtTime(b) + ' =')], [T(fmtTime(res))], { a: a, b: b, res: res, op: '+' });
  }
  function oneTimeSub(rng) {
    var a = timeTriplet(rng, 9), b = timeTriplet(rng, 4);
    var ta = a[0] * 3600 + a[1] * 60 + a[2], tb = b[0] * 3600 + b[1] * 60 + b[2];
    if (ta <= tb) { var t = a; a = b; b = t; ta = a[0] * 3600 + a[1] * 60 + a[2]; tb = b[0] * 3600 + b[1] * 60 + b[2]; }
    var d = ta - tb;
    var res = [Math.floor(d / 3600), Math.floor(d % 3600 / 60), d % 60];
    return P([T(fmtTime(a) + ' - ' + fmtTime(b) + ' =')], [T(fmtTime(res))], { a: a, b: b, res: res, op: '-' });
  }
  function oneMul3x1(rng) {
    var a = rng.int(102, 999), b = rng.int(2, 9);
    return P([T(a + ' × ' + b + ' =')], [T(String(a * b))], { a: a, b: b, p: a * b });
  }
  function oneMulTensTens(rng) {
    var a = rng.int(2, 9) * 10, b = rng.int(2, 9) * 10;
    return P([T(a + ' × ' + b + ' =')], [T(String(a * b))], { a: a, b: b, p: a * b });
  }
  function oneMul2x1tens(rng) {
    var a = rng.int(11, 99), b = rng.int(2, 9) * 10;
    if (a % 10 === 0) a += 1;
    return P([T(a + ' × ' + b + ' =')], [T(String(a * b))], { a: a, b: b, p: a * b });
  }
  function oneMul1x2tens(rng) {
    var a = rng.int(2, 9), b = rng.int(11, 99);
    if (b % 10 === 0) b += 1;
    return P([T(a + ' × ' + b + ' =')], [T(String(a * b))], { a: a, b: b, p: a * b });
  }
  function oneMul2x2(rng) {
    var a = rng.int(11, 99), b = rng.int(11, 99);
    if (a % 10 === 0) a += 1;
    if (b % 10 === 0) b += 1;
    return P([T(a + ' × ' + b + ' =')], [T(String(a * b))], { a: a, b: b, p: a * b });
  }
  function oneDivTens(rng) {
    var b = rng.int(2, 9), q = rng.int(2, 9), n = b * q * 10;
    return P([T(n + ' ÷ ' + b + ' =')], [T(String(n / b))], { b: b, n: n, q: n / b, r: 0 });
  }
  function oneDiv2x1Norem(rng) {
    for (var t = 0; t < 500; t++) {
      var b = rng.int(2, 9), n = rng.int(11, 99);
      if (n % 10 === 0) continue;
      if (n % b !== 0) continue;
      return P([T(n + ' ÷ ' + b + ' =')], [T(String(n / b))], { b: b, n: n, q: n / b, r: 0 });
    }
    return P([T('48 ÷ 4 =')], [T('12')], { b: 4, n: 48, q: 12, r: 0 });
  }
  function oneDivRem(rng) {
    for (var t = 0; t < 500; t++) {
      var b = rng.int(3, 9), n = rng.int(12, 99);
      if (n % b === 0) continue;
      return P([T(n + ' ÷ ' + b + ' =')], [T(Math.floor(n / b) + ' … ' + n % b)],
        { b: b, n: n, q: Math.floor(n / b), r: n % b });
    }
    return P([T('62 ÷ 9 =')], [T('6 … 8')], { b: 9, n: 62, q: 6, r: 8 });
  }
  function oneDiv3x1(rng) {
    var b = rng.int(2, 9), n = rng.int(102, 999);
    var q = Math.floor(n / b), r = n % b;
    return P([T(n + ' ÷ ' + b + ' =')], [T(q + (r ? ' … ' + r : ''))], { b: b, n: n, q: q, r: r });
  }
  function oneDivCheck(rng) {
    var b = rng.int(3, 9), q = rng.int(2, 9), r = rng.int(1, b - 1);
    var n = b * q + r;
    return P([T(n + ' ÷ ' + b + ' = '), BOX(), T(' … '), BOX(), T('    검산식 ( '), BOX('long'), T(' )')],
      [T(q + ' … ' + r + '   검산식: ' + b + ' × ' + q + ' + ' + r + ' = ' + n)],
      { b: b, n: n, q: q, r: r, check: b + '×' + q + '+' + r + '=' + n });
  }
  function oneMixedToImproper(rng) {
    var w = rng.int(2, 12), d = rng.int(2, 9), n = rng.int(1, d - 1);
    return P([MX(w, n, d), T('  →  가분수')], [F(w * d + n, d)], { w: w, n: n, d: d });
  }
  function oneVolSub(rng) {
    var aL = rng.int(3, 9), amL = rng.int(0, 300), bL = rng.int(1, aL - 1), bmL = rng.int(300, 900);
    var res = (aL * 1000 + amL) - (bL * 1000 + bmL);
    if (res < 0) { var t = [aL, amL]; aL = bL; amL = bmL; bL = t[0]; bmL = t[1]; res = -res; }
    return P([T(aL + 'L ' + amL + 'mL - ' + bL + 'L ' + bmL + 'mL =')],
      [T(Math.floor(res / 1000) + 'L ' + (res % 1000) + 'mL')], { kind: 'vol', total: res });
  }
  function oneWeightSub(rng) {
    var aK = rng.int(3, 9), aG = rng.int(0, 300), bK = rng.int(1, aK - 1), bG = rng.int(300, 900);
    var res = (aK * 1000 + aG) - (bK * 1000 + bG);
    if (res < 0) { var t = [aK, aG]; aK = bK; aG = bG; bK = t[0]; bG = t[1]; res = -res; }
    return P([T(aK + 'kg ' + aG + 'g - ' + bK + 'kg ' + bG + 'g =')],
      [T(Math.floor(res / 1000) + 'kg ' + (res % 1000) + 'g')], { kind: 'wt', total: res });
  }
  function oneFracOf(rng) {
    var d = rng.int(2, 9), k = rng.int(2, 9), total = d * k * 2, n = rng.int(1, d - 1);
    return P([T(total + '의 '), F(n, d), T(josaEun(n) + ' '), BOX(), T('입니다')],
      [T(String(total / d * n))], { kind: 'ofQuantity', total: total, n: n, d: d });
  }
  function oneVolUnit(rng) {
    var L = rng.int(2, 9), ml = rng.int(1, 999);
    return P([T(L + 'L ' + ml + 'mL = '), BOX('w'), T('mL')], [T(String(L * 1000 + ml))], { kind: 'L2mL' });
  }
  function oneWeightG2kg(rng) {
    var tot = rng.int(1001, 9999);
    return P([T(tot + 'g = '), BOX(), T('kg '), BOX(), T('g')],
      [T(String(Math.floor(tot / 1000))), T(String(tot % 1000))], { kind: 'g2kg' });
  }
  function oneBundle(rng) {
    var b = rng.int(2, 9), q = rng.int(2, 9), n = b * q;
    return P([T('구슬 ' + n + '개를 ' + b + '개씩 묶으면 '), BOX(), T('묶음이므로, ' + n + josaEun(n) + ' ' + b + '의 '), BOX(), T('배입니다.')],
      [T(String(q)), T(String(q))], { kind: 'bundle', n: n, b: b, q: q });
  }

  /* 중복 없이 문제를 뽑는다 */
  function uniqFrom(makers, rng, count, seen) {
    var out = [], guard = 0, i = 0;
    while (out.length < count && guard++ < count * 120) {
      var mk = makers[i % makers.length];
      i++;
      var p = mk(rng);
      if (!p) continue;
      var key = JSON.stringify(p.tokens);
      if (seen[key]) continue;
      seen[key] = 1;
      out.push(p);
    }
    return out;
  }

  function diagBlank31(rng) {
    var out = [];
    var b = rng.int(2, 9), q = rng.int(2, 9), n = b * q;
    out.push(P([T(n + ' - ' + new Array(q + 1).join(b + ' - ').slice(0, -2) + ' = 0  →  ' + n + ' ÷ '), BOX(), T(' = '), BOX()],
      [T(String(b)), T(String(q))], { kind: 'repeated', n: n, b: b, q: q }));
    var sec = rng.int(61, 599);
    out.push(P([T(sec + '초 = '), BOX(), T('분 '), BOX(), T('초')],
      [T(String(Math.floor(sec / 60))), T(String(sec % 60))], { kind: 'sec2min', sec: sec }));
    var cmv = rng.int(2, 20), mmv = rng.int(1, 9);
    out.push(P([T(cmv * 10 + mmv + 'mm = '), BOX(), T('cm '), BOX(), T('mm')],
      [T(String(cmv)), T(String(mmv))], { kind: 'mm2cm', cm: cmv, mm: mmv }));
    var cmv2 = rng.int(2, 30), mmv2 = rng.int(1, 9);
    out.push(P([T(cmv2 * 10 + mmv2 + 'mm = '), BOX(), T('cm '), BOX(), T('mm')],
      [T(String(cmv2)), T(String(mmv2))], { kind: 'mm2cm', cm: cmv2, mm: mmv2 }));
    var km = rng.int(2, 9), m = rng.int(1, 999);
    out.push(P([T(km + 'km ' + m + 'm = '), BOX('w'), T('m')], [T(String(km * 1000 + m))],
      { kind: 'km2m', km: km, m: m }));
    var d = rng.int(5, 20), num = rng.int(2, d - 1);
    out.push(P([F(num, d), T(josaEun(num) + ' '), F(1, d), T(josaI(1) + ' '), BOX(), T('개')],
      [T(String(num))], { kind: 'unitcount', n: num, d: d }));
    var c3 = rng.int(2, 9), m3 = rng.int(1, 9);
    out.push(P([T(c3 + 'cm ' + m3 + 'mm = '), BOX(), T('cm')],
      [T((c3 + m3 / 10).toFixed(1))], { kind: 'cm2dec', cm: c3, mm: m3 }));
    var k10 = rng.int(11, 99);
    out.push(P([T('0.1이 ' + k10 + '개인 수는 ( '), BOX('w'), T(' )입니다.')],
      [T(String(k10 / 10))], { kind: 'tenths', k: k10 }));
    return out;
  }
  function diagConvert31(rng) {
    var t = rng.int(1, 9);
    var n2 = rng.int(1, 9);
    return [
      P([T('0.' + t), T('  →  분수로')], [F(t, 10)], { kind: 'dec2frac', v: t }),
      P([F(n2, 10), T('  →  소수로')], [T('0.' + n2)], { kind: 'frac2dec', n: n2 })
    ];
  }
  function diagRelation(rng) {
    var a = rng.int(2, 9), b = rng.int(2, 9), p = a * b;
    return [
      P([T(a + ' × ' + b + ' = ' + p), BR(), T('→ '), BOX(), T(' ÷ '), BOX(), T(' = '), BOX(), BR(),
        T('→ '), BOX(), T(' ÷ '), BOX(), T(' = '), BOX()],
        [T(String(p)), T(String(a)), T(String(b)), T(String(p)), T(String(b)), T(String(a))], { a: a, b: b, p: p }),
      P([T(p + ' ÷ ' + b + ' = ' + a), BR(), T('→ '), BOX(), T(' × '), BOX(), T(' = '), BOX(), BR(),
        T('→ '), BOX(), T(' × '), BOX(), T(' = '), BOX()],
        [T(String(b)), T(String(a)), T(String(p)), T(String(a)), T(String(b)), T(String(p))], { a: a, b: b, p: p })
    ];
  }
  function diagCompare31(rng) {
    var d = rng.int(5, 20), a = rng.int(1, d - 1), b2 = rng.int(1, d - 1);
    while (b2 === a) b2 = rng.int(1, d - 1);
    var u1 = rng.int(2, 12), u2 = rng.int(2, 12);
    while (u2 === u1) u2 = rng.int(2, 12);
    var d1 = rng.int(1, 99) / 10, d2 = rng.int(1, 99) / 10;
    while (d1 === d2) d2 = rng.int(1, 99) / 10;
    return [
      P([F(a, d), T(' '), BOX(), T(' '), F(b2, d)], [T(a < b2 ? '<' : '>')], { a: a, b: b2, d: d }),
      P([F(1, u1), T(' '), BOX(), T(' '), F(1, u2)], [T(u1 > u2 ? '<' : '>')], { a: u1, b: u2 }),
      P([T(d1.toFixed(1) + ' '), BOX(), T(' ' + d2.toFixed(1))], [T(d1 < d2 ? '<' : '>')], { a: d1, b: d2 })
    ];
  }
  function diagCompare32(rng) {
    var w1 = rng.int(1, 9), w2 = rng.int(1, 9), d1 = rng.int(2, 9), d2 = rng.int(2, 9);
    var n1 = rng.int(1, d1 - 1), n2 = rng.int(1, d2 - 1);
    var v1 = w1 + n1 / d1, v2 = w2 + n2 / d2;
    if (v1 === v2) { w2 = w1 + 1; v2 = w2 + n2 / d2; }
    var d3 = rng.int(3, 9), a3 = rng.int(1, d3 - 1), b3 = rng.int(1, d3 - 1);
    while (b3 === a3) b3 = rng.int(1, d3 - 1);
    return [
      P([MX(w1, n1, d1), T(' '), BOX(), T(' '), MX(w2, n2, d2)], [T(v1 < v2 ? '<' : '>')], {}),
      P([F(a3, d3), T(' '), BOX(), T(' '), F(b3, d3)], [T(a3 < b3 ? '<' : '>')], {})
    ];
  }
  function diagBlank32(rng) {
    var out = [];
    out.push(oneFracOf(rng));
    var f2 = oneFracOf(rng), guard = 0;
    while (JSON.stringify(f2.tokens) === JSON.stringify(out[0].tokens) && guard++ < 40) f2 = oneFracOf(rng);
    out.push(f2);
    out.push(oneVolUnit(rng));
    out.push(oneWeightG2kg(rng));
    out.push(oneBundle(rng));
    var b2 = oneBundle(rng), g2 = 0;
    while (JSON.stringify(b2.tokens) === JSON.stringify(out[4].tokens) && g2++ < 40) b2 = oneBundle(rng);
    out.push(b2);
    return out;
  }

  var CALC31 = [oneAddSub, oneAddSub, oneDiv, oneMul, oneDiv, oneMul, oneMul, oneAddSub,
    oneTimeAdd, oneMul, oneTimeSub, oneAddSub, oneAddSub, oneMul, oneAddSub, oneAddSub, oneMul];
  var CALC32 = [oneMul3x1, oneMul3x1, oneMulTensTens, oneMul2x1tens, oneMul1x2tens, oneMul2x2,
    oneDivTens, oneDivTens, oneDivTens, oneDiv2x1Norem, oneDiv2x1Norem, oneDivRem, oneDivRem,
    oneDiv3x1, oneDiv3x1, oneDivCheck, oneDivCheck, oneMixedToImproper, oneVolSub, oneWeightSub,
    oneMul2x2, oneDiv3x1];

  function diag31Total(rng) {
    var seen = {}, out = [];
    var calc = uniqFrom(CALC31, rng, 17, seen);
    for (var i = 0; i < calc.length; i++) { calc[i].section = 0; out.push(calc[i]); }
    var blank = diagBlank31(rng);
    for (i = 0; i < blank.length; i++) { blank[i].section = 1; out.push(blank[i]); seen[JSON.stringify(blank[i].tokens)] = 1; }
    var rel = diagRelation(rng);
    for (i = 0; i < rel.length; i++) { rel[i].section = 2; out.push(rel[i]); }
    var cmp = diagCompare31(rng);
    for (i = 0; i < cmp.length; i++) { cmp[i].section = 3; out.push(cmp[i]); }
    var cv = diagConvert31(rng);
    for (i = 0; i < cv.length; i++) { cv[i].section = 4; out.push(cv[i]); }
    return out;
  }
  function diag32Total(rng) {
    var seen = {}, out = [];
    var calc = uniqFrom(CALC32, rng, 22, seen);
    for (var i = 0; i < calc.length; i++) { calc[i].section = 0; out.push(calc[i]); }
    var blank = diagBlank32(rng);
    for (i = 0; i < blank.length; i++) { blank[i].section = 1; out.push(blank[i]); }
    var cmp = diagCompare32(rng);
    for (i = 0; i < cmp.length; i++) { cmp[i].section = 2; out.push(cmp[i]); }
    return out;
  }

  /* ================= 초4·초5 공통 도우미 ================= */
  function gcdInt(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = a % b; a = b; b = t; }
    return a || 1;
  }
  function lcmInt(a, b) { return a / gcdInt(a, b) * b; }
  function reduceFrac(n, d) { var g = gcdInt(n, d); return [n / g, d / g]; }
  /* 5학년 답: 기약분수, 가분수는 대분수로 */
  function fracAnswer(n, d) {
    var r = reduceFrac(n, d), num = r[0], den = r[1];
    if (den === 1) return [T(String(num))];
    if (num < den) return [F(num, den)];
    return [MX(Math.floor(num / den), num % den, den)];
  }
  /* 4학년 답: 약분하지 않고(아직 배우지 않음), 가분수는 대분수로 */
  function fracAnswerPlain(n, d) {
    if (n === 0) return [T('0')];
    if (n % d === 0) return [T(String(n / d))];
    if (n < d) return [F(n, d)];
    return [MX(Math.floor(n / d), n % d, d)];
  }
  /* 주어지는 분수는 기약분수로 (5학년 문제) */
  function properFrac(rng, dmax) {
    var d = rng.int(2, dmax || 9), n = rng.int(1, d - 1), guard = 0;
    while (d > 2 && gcdInt(n, d) !== 1 && guard++ < 200) n = rng.int(1, d - 1);
    return [n, d];
  }
  function pow10(p) { var v = 1; for (var i = 0; i < p; i++) v *= 10; return v; }
  function decOf(s) {
    var p = String(s).split('.');
    return { int: parseInt(p[0] + (p[1] || ''), 10) || 0, places: (p[1] || '').length };
  }
  function fmtDecKeep(iv, places) {
    var s = String(iv);
    if (places <= 0) return s;
    while (s.length <= places) s = '0' + s;
    return s.slice(0, s.length - places) + '.' + s.slice(s.length - places);
  }
  function fmtDec(iv, places) {
    var s = fmtDecKeep(iv, places);
    if (places > 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function josaWa(n) { return [0, 1, 3, 6, 7, 8].indexOf(Math.abs(n) % 10) >= 0 ? '과' : '와'; }
  function josaEul(n) { return [0, 1, 3, 6, 7, 8].indexOf(Math.abs(n) % 10) >= 0 ? '을' : '를'; }
  /* 소수 세로셈(소수점 자리를 맞춰 쓰는 덧셈·뺄셈) */
  function VD(a, b, op, ans) { return { k: 'vd', a: a, b: b, op: op, ans: ans === undefined ? null : ans }; }

  /* ================= 식(혼합계산) 만들기 ================= */
  function ND(v) { return { t: 'n', val: v }; }
  function OP(op, l, r, wrap) {
    if (!l || !r) return null;
    var val;
    if (op === '+') val = l.val + r.val;
    else if (op === '-') { if (l.val < r.val) return null; val = l.val - r.val; }
    else if (op === '×') val = l.val * r.val;
    else { if (!r.val || l.val % r.val !== 0) return null; val = l.val / r.val; }
    return { t: 'o', op: op, l: l, r: r, val: val, wrap: wrap || '' };
  }
  function astText(n) {
    if (n.t === 'n') return String(n.val);
    var s = astText(n.l) + ' ' + n.op + ' ' + astText(n.r);
    if (n.wrap === '()') return '(' + s + ')';
    if (n.wrap === '{}') return '{' + s + '}';
    return s;
  }
  function astFlat(n) {
    if (n.t === 'n') return { v: n.val };
    var o = { op: n.op, l: astFlat(n.l), r: astFlat(n.r) };
    if (n.wrap) o.wrap = n.wrap;
    return o;
  }
  function exprProblem(ast) {
    return P([T(astText(ast) + ' =')], [T(String(ast.val))],
      { kind: 'expr', ast: astFlat(ast), value: ast.val });
  }
  /* 빌더가 null 이면 다시 뽑는다 */
  function exprGen(builder) {
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var made = null, guard = 0;
        while (!made && guard++ < 400) made = builder(rng);
        out.push(made ? exprProblem(made) : exprProblem(OP('+', ND(2), ND(3))));
      }
      return out;
    };
  }

  /* ================= 초4-1 3. 곱셈과 나눗셈 ================= */
  function mul3xTensGen(vertical) { // 세자리 수 × 몇십
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var a = rng.int(102, 999), b = rng.int(2, 9) * 10, p = a * b;
        out.push(P(vertical ? [V(a, b, '×', 0)] : [T(a + ' × ' + b + ' =')],
          vertical ? [V(a, b, '×', 0, p)] : [T(String(p))],
          { a: a, b: b, p: p }));
      }
      return out;
    };
  }
  function mul3x2Gen(vertical) { // 세자리 수 × 두자리 수
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var a = rng.int(102, 999), b = rng.int(11, 99);
        if (b % 10 === 0) b += 1;
        var p = a * b;
        out.push(P(vertical ? [V(a, b, '×', 2)] : [T(a + ' × ' + b + ' =')],
          vertical ? [V(a, b, '×', 2, p, partialsOf(a, b))] : [T(String(p))],
          { a: a, b: b, p: p }));
      }
      return out;
    };
  }
  /* kind: 'tens' 몇십으로 나누기 / 'tensone' 몇십몇으로 / 'q1' 몫이 한자리 / 'q2' 몫이 두자리 */
  function divBy2Gen(vertical, kind) {
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var b = 12, n = 120, q = 10, r = 0, guard = 0, done = false;
        while (!done && guard++ < 6000) {
          if (kind === 'tens') b = rng.int(1, 9) * 10;
          else if (kind === 'tensone') { b = rng.int(11, 99); if (b % 10 === 0) continue; }
          else b = rng.int(11, 99);
          if (kind === 'q1') q = rng.int(2, 9);
          else if (kind === 'q2') q = rng.int(10, Math.floor(999 / b));
          else q = 0;
          if (q) {
            r = rng.next() < 0.5 ? 0 : rng.int(1, b - 1);
            n = b * q + r;
          } else {
            n = rng.int(100, 999);
            q = Math.floor(n / b); r = n % b;
          }
          if (n < 100 || n > 999) continue;
          if (kind === 'q1' && (q < 2 || q > 9)) continue;
          if (kind === 'q2' && q < 10) continue;
          done = true;
        }
        out.push(P(vertical ? [DV(b, n)] : [T(n + ' ÷ ' + b + ' =')],
          vertical ? [DV(b, n, q, r)] : [T(String(q) + (r ? ' … ' + r : ''))],
          { b: b, n: n, q: q, r: r, kind: 'div' }));
      }
      return out;
    };
  }

  /* ================= 초4-2 1. 분수의 덧셈과 뺄셈 ================= */
  /* 분모가 같은 분수끼리의 계산. meta 는 가분수/대분수를 모두 (분자, 분모) 하나로 적는다. */
  function sameDenomProper(op, rng) {
    var d = rng.int(3, 12), a = rng.int(1, d - 1), b = rng.int(1, d - 1);
    if (op === '-' && a <= b) { var t = a; a = b; b = t; if (a === b) a = Math.min(d - 1, a + 1); }
    var n = op === '+' ? a + b : a - b;
    return P([F(a, d), T(' ' + op + ' '), F(b, d), T(' =')],
      fracAnswerPlain(n, d), { kind: 'frac', op: op, n1: a, d1: d, n2: b, d2: d, noReduce: true, den: d });
  }
  function sameDenomMixed(op, carry, rng) {
    var d = rng.int(3, 12);
    var w1 = rng.int(1, 6), w2 = rng.int(1, 5);
    if (op === '-') { if (w1 <= w2) w1 = w2 + rng.int(1, 3); }
    var n1 = rng.int(1, d - 1), n2 = rng.int(1, d - 1);
    if (op === '+') {
      if (carry) { while (n1 + n2 < d) { n1 = rng.int(1, d - 1); n2 = rng.int(1, d - 1); } }
      else { while (n1 + n2 >= d) { n1 = rng.int(1, d - 1); n2 = rng.int(1, d - 1); } }
    } else {
      if (carry) { // 받아내림 있음: n1 < n2, 자연수 부분에서 1을 받아온다
        while (n1 >= n2) { n1 = rng.int(1, d - 1); n2 = rng.int(1, d - 1); }
        if (w1 - w2 < 1) w1 = w2 + 1;
      } else {
        while (n1 < n2) { n1 = rng.int(1, d - 1); n2 = rng.int(1, d - 1); }
      }
    }
    var N1 = w1 * d + n1, N2 = w2 * d + n2, R = op === '+' ? N1 + N2 : N1 - N2;
    return P([MX(w1, n1, d), T(' ' + op + ' '), MX(w2, n2, d), T(' =')],
      fracAnswerPlain(R, d), { kind: 'frac', op: op, n1: N1, d1: d, n2: N2, d2: d, noReduce: true, den: d });
  }
  function naturalMinusMixed(rng) {
    var d = rng.int(3, 12), w = rng.int(1, 5), n = rng.int(1, d - 1);
    var nat = w + rng.int(1, 4);
    var R = nat * d - (w * d + n);
    return P([T(nat + ' - '), MX(w, n, d), T(' =')],
      fracAnswerPlain(R, d), { kind: 'frac', op: '-', n1: nat * d, d1: d, n2: w * d + n, d2: d, noReduce: true, den: d });
  }

  /* ================= 초4-2 3. 소수의 덧셈과 뺄셈 ================= */
  function decPlaceRead(rng) { // 1) 소수 알아보기
    if (rng.next() < 0.55) {
      var t = rng.int(1, 9), h = rng.int(0, 9);
      var iv = t * 10 + h;
      return P([T('0.1이 ' + t + '개, 0.01이 ' + h + '개인 수는 '), BOX('w'), T('입니다.')],
        [T(fmtDec(iv, 2))], { kind: 'decRead', t: t, h: h, value: iv, places: 2 });
    }
    var w = rng.int(1, 9), t2 = rng.int(0, 9), h2 = rng.int(1, 9);
    var iv2 = w * 100 + t2 * 10 + h2;
    return P([T(fmtDecKeep(iv2, 2) + '는 0.01이 몇 개인 수입니까?')],
      [T(String(iv2))], { kind: 'decRead2', value: iv2 });
  }
  function decCompare42(rng) {
    var ap = rng.pick([1, 2]), bp = rng.pick([1, 2]);
    var ai = rng.int(pow10(ap), 10 * pow10(ap) - 1);
    var bi = rng.int(pow10(bp), 10 * pow10(bp) - 1);
    var p = Math.max(ap, bp);
    var A = ai * pow10(p - ap), B = bi * pow10(p - bp);
    var guard = 0;
    while (A === B && guard++ < 200) {
      bi = rng.int(pow10(bp), 10 * pow10(bp) - 1);
      B = bi * pow10(p - bp);
    }
    return P([T(fmtDecKeep(ai, ap) + ' '), BOX(), T(' ' + fmtDecKeep(bi, bp))],
      [T(A < B ? '<' : '>')], { kind: 'dcmp', ai: ai, ap: ap, bi: bi, bp: bp });
  }
  function decRelation42(rng) { // 3) 소수 사이의 관계
    var pick = rng.int(0, 3);
    var p = rng.pick([1, 2]);
    var iv = rng.int(pow10(p) / 2, 10 * pow10(p) - 1);
    if (pick === 0) {
      var k = rng.int(11, 99);
      return P([T('0.1이 ' + k + '개인 수는 '), BOX('w'), T('입니다.')],
        [T(fmtDec(k, 1))], { kind: 'rel', iv: k, p: 1, mult: 1 });
    }
    if (pick === 1) {
      return P([T(fmtDecKeep(iv, p) + '의 10배는 '), BOX('w'), T('입니다.')],
        [T(fmtDec(iv * 10, p))], { kind: 'rel', iv: iv, p: p, mult: 10 });
    }
    if (pick === 2) {
      return P([T(fmtDecKeep(iv, p) + '의 100배는 '), BOX('w'), T('입니다.')],
        [T(fmtDec(iv * 100, p))], { kind: 'rel', iv: iv, p: p, mult: 100 });
    }
    var p2 = 1, iv2 = rng.int(pow10(p2), 10 * pow10(p2) - 1);
    return P([T(fmtDec(iv2, p2) + '의 '), F(1, 10), T('은 '), BOX('w'), T('입니다.')],
      [T(fmtDec(iv2, p2 + 1))], { kind: 'rel', iv: iv2, p: p2, mult: 0.1 });
  }
  /* 소수 덧셈·뺄셈: ap·bp 는 소수 자리 수, vertical 이면 소수점을 맞춘 세로셈 */
  function decAddSubGen(op, ap, bp, vertical) {
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var aPl = ap === 'mix' ? rng.pick([1, 2]) : ap;
        var bPl = bp === 'mix' ? rng.pick([1, 2]) : bp;
        var ai = rng.int(pow10(aPl), 10 * pow10(aPl) - 1);
        var bi = rng.int(pow10(bPl), 10 * pow10(bPl) - 1);
        if (ai % 10 === 0) ai += 1;
        if (bi % 10 === 0) bi += 1;
        var rp = Math.max(aPl, bPl);
        var A = ai * pow10(rp - aPl), B, R;
        if (op === '+') {
          bi = rng.int(pow10(bPl), 10 * pow10(bPl) - 1);
          B = bi * pow10(rp - bPl);
        } else {
          var step = pow10(rp - bPl);
          var maxK = Math.floor((A - 1) / step);
          if (maxK < 1) { bPl = rp; step = 1; maxK = A - 1; }
          bi = rng.int(1, maxK);
          B = bi * step;
        }
        R = op === '+' ? A + B : A - B;
        var aStr = fmtDecKeep(ai, aPl), bStr = fmtDecKeep(bi, bPl), rStr = fmtDec(R, rp);
        out.push(P(vertical ? [VD(aStr, bStr, op)] : [T(aStr + ' ' + op + ' ' + bStr + ' =')],
          vertical ? [VD(aStr, bStr, op, rStr)] : [T(rStr)],
          { kind: 'dec', ai: ai, ap: aPl, bi: bi, bp: bPl, op: op, ri: R, rp: rp }));
      }
      return out;
    };
  }

  /* ================= 초5-1 1. 자연수의 혼합계산 ================= */
  function mixAddSubChain(rng, n) {
    var ast = ND(rng.int(20, 90));
    for (var i = 0; i < n; i++) {
      var op = rng.next() < 0.5 ? '+' : '-';
      var v = rng.int(5, 60);
      var next = OP(op, ast, ND(v));
      if (!next) next = OP('+', ast, ND(v));
      ast = next;
    }
    return ast;
  }
  var MIX_BUILDERS = [
    /* 1) 덧셈과 뺄셈이 섞여 있는 식 (세 수) */
    function (r) { return mixAddSubChain(r, 2); },
    /* 2) 덧셈과 뺄셈이 섞여 있는 식 (네 수) */
    function (r) { return mixAddSubChain(r, 3); },
    /* 3) 곱셈과 나눗셈이 섞여 있는 식 (세 수) */
    function (r) {
      if (r.next() < 0.5) {
        var a = r.int(2, 9), b = r.int(2, 9), p = a * b, divs = [];
        for (var i = 2; i <= 9; i++) if (p % i === 0) divs.push(i);
        if (!divs.length) return null;
        return OP('÷', OP('×', ND(a), ND(b)), ND(divs[r.int(0, divs.length - 1)]));
      }
      var bb = r.int(2, 9), q = r.int(2, 12);
      return OP('×', OP('÷', ND(bb * q), ND(bb)), ND(r.int(2, 9)));
    },
    /* 4) 곱셈과 나눗셈이 섞여 있는 식 (네 수) */
    function (r) {
      if (r.next() < 0.5) {
        var a = r.int(2, 9), b = r.int(2, 9), p = a * b, divs = [];
        for (var i = 2; i <= 9; i++) if (p % i === 0) divs.push(i);
        if (!divs.length) return null;
        return OP('×', OP('÷', OP('×', ND(a), ND(b)), ND(divs[r.int(0, divs.length - 1)])), ND(r.int(2, 9)));
      }
      var b2 = r.int(2, 9), q = r.int(2, 9);
      var n1 = OP('÷', ND(b2 * q), ND(b2));
      var n2 = OP('×', n1, ND(r.int(2, 9)));
      if (!n2) return null;
      var divs2 = [];
      for (var j = 2; j <= 9; j++) if (n2.val % j === 0) divs2.push(j);
      if (!divs2.length) return null;
      return OP('÷', n2, ND(divs2[r.int(0, divs2.length - 1)]));
    },
    /* 5) 덧셈과 뺄셈, 곱셈이 섞여 있는 식 */
    function (r) {
      var b = r.int(2, 9), c = r.int(2, 9), a = r.int(11, 99);
      var prod = OP('×', ND(b), ND(c));
      var pick = r.int(0, 3);
      if (pick === 0) return OP('+', ND(a), prod);
      if (pick === 1) return OP('-', ND(a), prod);
      if (pick === 2) return OP('+', prod, ND(a));
      return OP('-', prod, ND(a));
    },
    /* 6) 덧셈과 뺄셈, 나눗셈이 섞여 있는 식 (세 수) */
    function (r) {
      var c = r.int(2, 9), q = r.int(2, 12), b = c * q, a = r.int(11, 99);
      var div = OP('÷', ND(b), ND(c));
      if (r.next() < 0.35) { // a ÷ b + c
        var b3 = r.int(2, 9), a3 = b3 * r.int(2, 12);
        return OP('+', OP('÷', ND(a3), ND(b3)), ND(a));
      }
      var pick = r.int(0, 3);
      if (pick === 0) return OP('+', ND(a), div);
      if (pick === 1) return OP('-', ND(a), div);
      if (pick === 2) return OP('+', div, ND(a));
      return OP('-', div, ND(a));
    },
    /* 7) 덧셈과 뺄셈, 나눗셈이 섞여 있는 식 (네 수) */
    function (r) {
      var c = r.int(2, 9), q = r.int(2, 12), b = c * q, a = r.int(20, 90), d = r.int(5, 60);
      var div = OP('÷', ND(b), ND(c));
      var pick = r.int(0, 2);
      if (pick === 0) return OP('-', OP('+', ND(a), div), ND(d));
      if (pick === 1) return OP('+', OP('-', ND(a), div), ND(d));
      return OP('-', OP('+', div, ND(d)), ND(a));
    },
    /* 8) ( )가 있는 식 (세 수) */
    function (r) {
      var pick = r.int(0, 3);
      if (pick === 3) {
        var c = r.int(2, 9), k = r.int(3, 20), sum = c * k, a = r.int(5, sum - 5);
        var b = sum - a;
        if (b < 1) return null;
        return OP('÷', OP('+', ND(a), ND(b), '()'), ND(c));
      }
      var a2 = r.int(11, 40), b2 = r.int(11, 40), c2 = r.int(2, 9);
      if (pick === 0) return OP('×', OP('+', ND(a2), ND(b2), '()'), ND(c2));
      if (pick === 1) return OP('×', ND(c2), OP('+', ND(a2), ND(b2), '()'));
      if (pick === 2) return OP('×', OP('-', ND(a2), ND(b2), '()'), ND(c2));
      return OP('×', ND(c2), OP('-', ND(a2), ND(b2), '()'));
    },
    /* 9) ( )가 있는 식 (네 수) */
    function (r) {
      var a = r.int(11, 50), b = r.int(11, 50), c = r.int(2, 9), d = r.int(5, 60);
      var pick = r.int(0, 3);
      if (pick === 0) return OP('-', OP('×', OP('+', ND(a), ND(b), '()'), ND(c)), ND(d));
      if (pick === 1) return OP('+', OP('×', OP('-', ND(a), ND(b), '()'), ND(c)), ND(d));
      if (pick === 2) {
        var prod = OP('×', OP('+', ND(a), ND(b), '()'), ND(c));
        if (!prod) return null;
        var divs = [];
        for (var i = 2; i <= 9; i++) if (prod.val % i === 0) divs.push(i);
        if (!divs.length) return null;
        return OP('÷', prod, ND(divs[r.int(0, divs.length - 1)]));
      }
      return OP('-', ND(d), OP('×', OP('+', ND(a), ND(b), '()'), ND(c)));
    },
    /* 10) 덧셈, 뺄셈, 곱셈, 나눗셈이 섞여 있는 식 (다섯 수) */
    function (r) {
      var b = r.int(2, 9), c = r.int(2, 9), e = r.int(2, 9), q = r.int(2, 9), a = r.int(50, 200);
      var head = OP('+', ND(a), OP('×', ND(b), ND(c)));
      if (!head) return null;
      return OP('-', head, OP('÷', ND(e * q), ND(e)));
    },
    /* 11) ( ), { }가 있는 식 (다섯 수) */
    function (r) {
      var d = r.int(2, 9), e = r.int(10, 80);
      var pick = r.int(0, 2);
      if (pick === 0) {
        var a = r.int(2, 9), b = r.int(20, 40), c = r.int(2, 15);
        var mid = OP('+', ND(a), OP('-', ND(b), ND(c), '()'), '{}');
        if (!mid) return null;
        return OP('+', OP('×', mid, ND(d)), ND(e));
      }
      if (pick === 1) {
        var a2 = r.int(12, 30), b2 = r.int(2, 10), c2 = r.int(2, 10);
        var mid2 = OP('-', ND(a2), OP('+', ND(b2), ND(c2), '()'), '{}');
        if (!mid2) return null;
        return OP('+', ND(e), OP('×', mid2, ND(d)));
      }
      var a3 = r.int(2, 9), b3 = r.int(20, 40), c3 = r.int(2, 15);
      var mid3 = OP('+', ND(a3), OP('-', ND(b3), ND(c3), '()'), '{}');
      if (!mid3) return null;
      return OP('-', OP('×', mid3, ND(d)), ND(e));
    },
    /* 12) ( ), { }가 있는 식 (여섯 수 이상) */
    function (r) {
      var d = r.int(2, 9), e = r.int(10, 60), f = r.int(5, 40);
      var pick = r.int(0, 2);
      if (pick === 0) {
        var b = r.int(2, 12), c = r.int(2, 12), a = b + c + r.int(1, 20);
        var mid = OP('-', ND(a), OP('+', ND(b), ND(c), '()'), '{}');
        if (!mid) return null;
        var n1 = OP('+', OP('×', mid, ND(d)), ND(e));
        if (!n1) return null;
        return OP('-', n1, ND(f));
      }
      if (pick === 1) {
        var a2 = r.int(2, 9), b2 = r.int(20, 40), c2 = r.int(2, 15);
        var mid2 = OP('+', ND(a2), OP('-', ND(b2), ND(c2), '()'), '{}');
        if (!mid2) return null;
        var pr = OP('×', mid2, ND(d));
        var s1 = OP('-', pr, ND(e));
        if (!s1) return null;
        return OP('+', s1, ND(f));
      }
      var a3 = r.int(2, 9), b3 = r.int(20, 40), c3 = r.int(2, 15);
      var mid3 = OP('+', ND(a3), OP('-', ND(b3), ND(c3), '()'), '{}');
      if (!mid3) return null;
      var pr2 = OP('×', mid3, ND(d));
      if (!pr2) return null;
      var divs = [];
      for (var i = 2; i <= 9; i++) if (pr2.val % i === 0) divs.push(i);
      if (!divs.length) return null;
      return OP('+', OP('÷', pr2, ND(divs[r.int(0, divs.length - 1)])), ND(f));
    }
  ];

  /* ================= 초5-1 2. 약수와 배수 ================= */
  function divisorsOf(n) {
    var out = [];
    for (var i = 1; i <= n; i++) if (n % i === 0) out.push(i);
    return out;
  }
  function divisorsGen(rng) {
    var n = 12, list = [];
    for (var t = 0; t < 500; t++) {
      n = rng.int(12, 96); list = divisorsOf(n);
      if (list.length >= 4 && list.length <= 10) break;
    }
    return P([T(n + '의 약수를 모두 구하시오.')], [T(list.join(', '))],
      { kind: 'divisors', n: n, list: list });
  }
  function multiplesGen(rng) {
    var n = rng.int(2, 12), k = rng.int(3, 6), list = [];
    for (var i = 1; i <= k; i++) list.push(n * i);
    return P([T(n + '의 배수를 작은 수부터 ' + k + '개 구하시오.')], [T(list.join(', '))],
      { kind: 'multiples', n: n, k: k, list: list });
  }
  function commonDivisorsGen(rng) {
    var g = rng.int(2, 9), a = rng.int(2, 6), b = rng.int(2, 6);
    while (gcdInt(a, b) !== 1) b = rng.int(2, 6);
    var n1 = g * a, n2 = g * b;
    var list = divisorsOf(gcdInt(n1, n2));
    return P([T(n1 + josaWa(n1) + ' ' + n2 + '의 공약수를 모두 구하시오.')], [T(list.join(', '))],
      { kind: 'cdiv', n1: n1, n2: n2, list: list });
  }
  function gcdGen(rng) {
    var g = rng.int(2, 9), a = rng.int(2, 7), b = rng.int(2, 7);
    while (gcdInt(a, b) !== 1) b = rng.int(2, 7);
    var n1 = g * a, n2 = g * b;
    return P([T(n1 + josaWa(n1) + ' ' + n2 + '의 최대공약수를 공약수로 나누어 구하시오.')], [T(String(gcdInt(n1, n2)))],
      { kind: 'gcd', n1: n1, n2: n2 });
  }
  function commonMultiplesGen(rng) {
    var a = 2, b = 3, l = 6;
    for (var t = 0; t < 400; t++) {
      a = rng.int(2, 9); b = rng.int(2, 9);
      if (a === b) continue;
      l = lcmInt(a, b);
      if (l >= 6 && l <= 30) break;
    }
    var k = rng.int(3, 5), list = [];
    for (var i = 1; i <= k; i++) list.push(l * i);
    return P([T(a + josaWa(a) + ' ' + b + '의 공배수를 작은 수부터 ' + k + '개 구하시오.')], [T(list.join(', '))],
      { kind: 'cmul', a: a, b: b, list: list });
  }
  function lcmGen(rng) {
    var a = 2, b = 3, l = 6;
    for (var t = 0; t < 400; t++) {
      a = rng.int(2, 9); b = rng.int(2, 9);
      if (a === b || gcdInt(a, b) < 2) continue;
      l = lcmInt(a, b);
      if (l >= 6 && l <= 60) break;
    }
    return P([T(a + josaWa(a) + ' ' + b + '의 최소공배수를 공약수를 이용하여 구하시오.')], [T(String(l))],
      { kind: 'lcm', a: a, b: b });
  }

  /* ================= 초5-1 4. 약분과 통분 ================= */
  function equivFracGen(rng) {
    var d = rng.int(2, 9), n = rng.int(1, d - 1);
    var r = reduceFrac(n, d);
    n = r[0]; d = r[1];
    var toks = [];
    [2, 3, 4].forEach(function (k, i) {
      if (i) toks.push(T(', '));
      toks.push(F(n * k, d * k));
    });
    return P([F(n, d), T('와 크기가 같은 분수를 3개 만드시오.')], toks,
      { kind: 'equiv', n: n, d: d });
  }
  function reduceFracGen(rng) {
    var n = 4, d = 8;
    for (var t = 0; t < 400; t++) {
      d = rng.int(4, 24); n = rng.int(2, d - 1);
      if (gcdInt(n, d) >= 2) break;
    }
    var r = reduceFrac(n, d);
    return P([F(n, d), T('를 약분하여 기약분수로 나타내시오.')], [F(r[0], r[1])],
      { kind: 'reduce', n: n, d: d });
  }
  function commonDenomGen(rng) {
    var f1 = properFrac(rng), f2 = properFrac(rng), guard = 0;
    while (f2[1] === f1[1] && guard++ < 200) f2 = properFrac(rng);
    var n1 = f1[0], d1 = f1[1], n2 = f2[0], d2 = f2[1];
    var L = lcmInt(d1, d2);
    return P([F(n1, d1), T('와 '), F(n2, d2), T('를 통분하시오.')],
      [F(n1 * (L / d1), L), T(', '), F(n2 * (L / d2), L)],
      { kind: 'cdenom', n1: n1, d1: d1, n2: n2, d2: d2, L: L });
  }
  function fracCompare51(rng) {
    var f1 = properFrac(rng), f2 = properFrac(rng), guard = 0;
    while (f2[1] === f1[1] && guard++ < 200) f2 = properFrac(rng);
    var n1 = f1[0], d1 = f1[1], n2 = f2[0], d2 = f2[1];
    while (n1 * d2 === n2 * d1 && guard++ < 400) {
      f2 = properFrac(rng); n2 = f2[0]; d2 = f2[1];
    }
    return P([F(n1, d1), T(' '), BOX(), T(' '), F(n2, d2)], [T(n1 * d2 < n2 * d1 ? '<' : '>')],
      { kind: 'fcmp', n1: n1, d1: d1, n2: n2, d2: d2 });
  }

  /* ================= 초5-1 5. 분수의 덧셈과 뺄셈 ================= */
  function fracProperAdd51(rng) {
    var f1 = properFrac(rng), f2 = properFrac(rng), guard = 0;
    while (f2[1] === f1[1] && guard++ < 200) f2 = properFrac(rng);
    var n1 = f1[0], d1 = f1[1], n2 = f2[0], d2 = f2[1];
    var N = n1 * d2 + n2 * d1, D = d1 * d2;
    return P([F(n1, d1), T(' + '), F(n2, d2), T(' =')], fracAnswer(N, D),
      { kind: 'frac', op: '+', n1: n1, d1: d1, n2: n2, d2: d2 });
  }
  function mixedAdd51(carry, rng) {
    var f1 = properFrac(rng), f2 = properFrac(rng), guard = 0;
    while (f2[1] === f1[1] && guard++ < 200) f2 = properFrac(rng);
    var d1 = f1[1], n1 = f1[0], d2 = f2[1], n2 = f2[0];
    var w1 = rng.int(1, 5), w2 = rng.int(1, 5);
    var fs = n1 * d2 + n2 * d1, fd = d1 * d2;
    guard = 0;
    while (((fs >= fd) !== !!carry) && guard++ < 800) {
      f1 = properFrac(rng); f2 = properFrac(rng);
      if (f2[1] === f1[1]) continue;
      d1 = f1[1]; n1 = f1[0]; d2 = f2[1]; n2 = f2[0];
      fs = n1 * d2 + n2 * d1; fd = d1 * d2;
    }
    var N = (w1 * d1 + n1) * d2 + (w2 * d2 + n2) * d1, D = d1 * d2;
    return P([MX(w1, n1, d1), T(' + '), MX(w2, n2, d2), T(' =')], fracAnswer(N, D),
      { kind: 'frac', op: '+', n1: w1 * d1 + n1, d1: d1, n2: w2 * d2 + n2, d2: d2, carry: !!carry });
  }
  function mixedSub51(borrow, rng) {
    var f1 = properFrac(rng), f2 = properFrac(rng), guard = 0;
    while (f2[1] === f1[1] && guard++ < 200) f2 = properFrac(rng);
    var d1 = f1[1], n1 = f1[0], d2 = f2[1], n2 = f2[0];
    var w1 = rng.int(2, 6), w2 = rng.int(1, w1 - 1);
    var fs = n1 * d2 - n2 * d1;
    guard = 0;
    while (((fs < 0) !== !!borrow || fs === 0) && guard++ < 800) {
      f1 = properFrac(rng); f2 = properFrac(rng);
      if (f2[1] === f1[1]) continue;
      d1 = f1[1]; n1 = f1[0]; d2 = f2[1]; n2 = f2[0];
      fs = n1 * d2 - n2 * d1;
    }
    var N = (w1 * d1 + n1) * d2 - (w2 * d2 + n2) * d1, D = d1 * d2;
    return P([MX(w1, n1, d1), T(' - '), MX(w2, n2, d2), T(' =')], fracAnswer(N, D),
      { kind: 'frac', op: '-', n1: w1 * d1 + n1, d1: d1, n2: w2 * d2 + n2, d2: d2, borrow: !!borrow });
  }
  function fracProperSub51(rng) {
    var f1 = properFrac(rng), f2 = properFrac(rng), guard = 0;
    while (f2[1] === f1[1] && guard++ < 200) f2 = properFrac(rng);
    var n1 = f1[0], d1 = f1[1], n2 = f2[0], d2 = f2[1];
    guard = 0;
    while (n1 * d2 <= n2 * d1 && guard++ < 500) {
      f1 = properFrac(rng); f2 = properFrac(rng);
      if (f2[1] === f1[1]) continue;
      n1 = f1[0]; d1 = f1[1]; n2 = f2[0]; d2 = f2[1];
    }
    var N = n1 * d2 - n2 * d1, D = d1 * d2;
    return P([F(n1, d1), T(' - '), F(n2, d2), T(' =')], fracAnswer(N, D),
      { kind: 'frac', op: '-', n1: n1, d1: d1, n2: n2, d2: d2 });
  }

  /* ================= 초5-2 1. 수의 범위와 어림하기 ================= */
  function roundIntGen(mode, place) {
    return function (rng, count) {
      var out = [];
      var word = place === 10 ? '십' : (place === 100 ? '백' : '천');
      var act = mode === 'ceil' ? '올림' : (mode === 'floor' ? '버림' : '반올림');
      for (var i = 0; i < count; i++) {
        var lo = place === 1000 ? 1000 : 100;
        var n = rng.int(lo, 9999);
        var guard = 0;
        while (n % place === 0 && guard++ < 100) n = rng.int(lo, 9999);
        var v = mode === 'ceil' ? Math.ceil(n / place) * place
          : (mode === 'floor' ? Math.floor(n / place) * place : Math.round(n / place) * place);
        out.push(P([T(comma(n) + josaEul(n) + ' ' + act + '하여 ' + word + '의 자리까지 나타내면 '), BOX('w'), T('입니다.')],
          [T(comma(v))], { kind: 'round', n: n, place: place, mode: mode, value: v }));
      }
      return out;
    };
  }
  /* 소수 어림하기: k = 남기는 소수 자리 수 (1 → 소수 첫째 자리, 2 → 소수 둘째 자리) */
  function roundDecGen(mode, k) {
    return function (rng, count) {
      var out = [];
      var p = k + 1;
      var word = k === 1 ? '소수 첫째' : '소수 둘째';
      var act = mode === 'ceil' ? '올림' : (mode === 'floor' ? '버림' : '반올림');
      for (var i = 0; i < count; i++) {
        var iv = p === 2 ? rng.int(101, 9999) : rng.int(1001, 99999);
        var factor = pow10(p - k);
        var guard = 0;
        while (iv % factor === 0 && guard++ < 100) iv = p === 2 ? rng.int(101, 9999) : rng.int(1001, 99999);
        var q = mode === 'ceil' ? Math.ceil(iv / factor)
          : (mode === 'floor' ? Math.floor(iv / factor) : Math.round(iv / factor));
        var rv = q;
        out.push(P([T(fmtDecKeep(iv, p) + josaEul(iv) + ' ' + act + '하여 ' + word + ' 자리까지 나타내면 '), BOX('w'), T('입니다.')],
          [T(fmtDecKeep(rv, k))], { kind: 'decround', iv: iv, p: p, k: k, mode: mode, rv: rv }));
      }
      return out;
    };
  }

  /* ================= 초5-2 2. 분수의 곱셈 ================= */
  function fracMulGen(kind, rng) {
    var f = properFrac(rng), d = f[1], n = f[0], w = rng.int(1, 4), nat = rng.int(2, 9);
    if (kind === 'proper-nat') {
      return P([F(n, d), T(' × ' + nat + ' =')], fracAnswer(n * nat, d),
        { kind: 'frac', op: '×', n1: n, d1: d, n2: nat, d2: 1 });
    }
    if (kind === 'mixed-nat') {
      return P([MX(w, n, d), T(' × ' + nat + ' =')], fracAnswer((w * d + n) * nat, d),
        { kind: 'frac', op: '×', n1: w * d + n, d1: d, n2: nat, d2: 1 });
    }
    if (kind === 'nat-proper') {
      return P([T(nat + ' × '), F(n, d), T(' =')], fracAnswer(n * nat, d),
        { kind: 'frac', op: '×', n1: nat, d1: 1, n2: n, d2: d });
    }
    if (kind === 'nat-mixed') {
      return P([T(nat + ' × '), MX(w, n, d), T(' =')], fracAnswer((w * d + n) * nat, d),
        { kind: 'frac', op: '×', n1: nat, d1: 1, n2: w * d + n, d2: d });
    }
    if (kind === 'unit-unit') {
      var d1 = rng.int(2, 9), d2 = rng.int(2, 9);
      return P([F(1, d1), T(' × '), F(1, d2), T(' =')], fracAnswer(1, d1 * d2),
        { kind: 'frac', op: '×', n1: 1, d1: d1, n2: 1, d2: d2 });
    }
    if (kind === 'proper-proper') {
      var g1f = properFrac(rng), g2f = properFrac(rng);
      var e1 = g1f[1], m1 = g1f[0], e2 = g2f[1], m2 = g2f[0];
      return P([F(m1, e1), T(' × '), F(m2, e2), T(' =')], fracAnswer(m1 * m2, e1 * e2),
        { kind: 'frac', op: '×', n1: m1, d1: e1, n2: m2, d2: e2 });
    }
    if (kind === 'mixed-mixed') {
      var h1f = properFrac(rng, 6), h2f = properFrac(rng, 6);
      var f1 = h1f[1], g1 = h1f[0], f2 = h2f[1], g2 = h2f[0];
      var h1 = rng.int(1, 3), h2 = rng.int(1, 3);
      return P([MX(h1, g1, f1), T(' × '), MX(h2, g2, f2), T(' =')], fracAnswer((h1 * f1 + g1) * (h2 * f2 + g2), f1 * f2),
        { kind: 'frac', op: '×', n1: h1 * f1 + g1, d1: f1, n2: h2 * f2 + g2, d2: f2 });
    }
    /* 세 분수의 곱셈 */
    var t1 = properFrac(rng), t2 = properFrac(rng), t3 = properFrac(rng);
    var k1 = t1[1], p1 = t1[0], k2 = t2[1], p2 = t2[0], k3 = t3[1], p3 = t3[0];
    return P([F(p1, k1), T(' × '), F(p2, k2), T(' × '), F(p3, k3), T(' =')],
      fracAnswer(p1 * p2 * p3, k1 * k2 * k3),
      { kind: 'frac3', op: '×', n1: p1, d1: k1, n2: p2, d2: k2, n3: p3, d3: k3 });
  }

  /* ================= 초5-2 4. 소수의 곱셈 ================= */
  function fracDecCompare(rng) {
    var pick = rng.int(0, 2);
    if (pick === 0) { // 크기가 같은 경우도 넣어 '=' 이 나오게 (분모가 2,4,5,10,20,25)
      var ds = rng.pick([2, 4, 5, 10, 20, 25]);
      var ns = rng.int(1, ds - 1);
      var r = reduceFrac(ns, ds), num = r[0], den = r[1];
      var dp = (den === 2 || den === 5 || den === 10) ? 1 : 2;
      var di = num * pow10(dp) / den;
      return P([F(num, den), T(' '), BOX(), T(' ' + fmtDecKeep(di, dp))], [T('=')],
        { kind: 'fd', n: num, d: den, di: di, dp: dp });
    }
    if (pick === 1) { // 둘 다 1보다 작은 수끼리
      var f = properFrac(rng), dp1 = rng.pick([1, 2]);
      var di1 = rng.int(1, pow10(dp1) - 1), g1 = 0;
      while (f[0] * pow10(dp1) === di1 * f[1] && g1++ < 300) di1 = rng.int(1, pow10(dp1) - 1);
      return P([F(f[0], f[1]), T(' '), BOX(), T(' ' + fmtDecKeep(di1, dp1))],
        [T(f[0] * pow10(dp1) < di1 * f[1] ? '<' : '>')],
        { kind: 'fd', n: f[0], d: f[1], di: di1, dp: dp1 });
    }
    var f2 = properFrac(rng), w = rng.int(1, 4), dp2 = rng.pick([1, 2]);
    var di2 = rng.int(pow10(dp2), 10 * pow10(dp2) - 1), g2 = 0;
    while ((w * f2[1] + f2[0]) * pow10(dp2) === di2 * f2[1] && g2++ < 300) {
      di2 = rng.int(pow10(dp2), 10 * pow10(dp2) - 1);
    }
    return P([MX(w, f2[0], f2[1]), T(' '), BOX(), T(' ' + fmtDecKeep(di2, dp2))],
      [T((w * f2[1] + f2[0]) * pow10(dp2) < di2 * f2[1] ? '<' : '>')],
      { kind: 'fd', n: w * f2[1] + f2[0], d: f2[1], di: di2, dp: dp2 });
  }
  function decMulGen(kind, vertical) {
    return function (rng, count) {
      var out = [];
      function pickDec(places, small) {
        var iv = small
          ? (places === 1 ? rng.int(1, 9) : rng.int(11, 99))
          : (places === 1 ? rng.int(11, 99) : rng.int(101, 999));
        if (places >= 1 && iv % 10 === 0) iv += 1;
        return iv;
      }
      for (var i = 0; i < count; i++) {
        var ai, ap, bi, bp;
        if (kind === 'lt1-nat') { ap = rng.pick([1, 2]); ai = pickDec(ap, true); bi = rng.int(2, 9); bp = 0; }
        else if (kind === 'ge1-nat') { ap = rng.pick([1, 2]); ai = pickDec(ap, false); bi = rng.int(2, 9); bp = 0; }
        else if (kind === 'nat-lt1') { ap = 0; ai = rng.int(2, 9); bp = rng.pick([1, 2]); bi = pickDec(bp, true); }
        else if (kind === 'nat-ge1') { ap = 0; ai = rng.int(2, 9); bp = rng.pick([1, 2]); bi = pickDec(bp, false); }
        else if (kind === 'lt1-lt1') { ap = rng.pick([1, 2]); bp = ap === 2 ? 1 : rng.pick([1, 2]); ai = pickDec(ap, true); bi = pickDec(bp, true); }
        else { ap = rng.pick([1, 2]); bp = ap === 2 ? 1 : rng.pick([1, 2]); ai = pickDec(ap, false); bi = pickDec(bp, false); }
        var aStr = fmtDecKeep(ai, ap), bStr = fmtDecKeep(bi, bp);
        var ri = ai * bi, rp = ap + bp, rStr = fmtDec(ri, rp);
        out.push(P(vertical ? [V(aStr, bStr, '×', 0)] : [T(aStr + ' × ' + bStr + ' =')],
          vertical ? [V(aStr, bStr, '×', 0, rStr)] : [T(rStr)],
          { kind: 'dec', ai: ai, ap: ap, bi: bi, bp: bp, op: '×', ri: ri, rp: rp }));
      }
      return out;
    };
  }
  function decPointGen(rng) { // 곱의 소수점의 위치
    var a = rng.int(12, 99), b = rng.int(2, 9), p = a * b;
    var shift = rng.int(1, 2);
    var base = shift === 1 ? fmtDec(a, 1) : fmtDec(a, 2);
    return P([T(a + ' × ' + b + ' = ' + p + '일 때, ' + base + ' × ' + b + ' =')],
      [T(fmtDec(p, shift))], { kind: 'decshift', a: a, b: b, p: p, shift: shift });
  }


  /* ================= 메뉴 정의 ================= */
  var MENU = [];
  function add(o) { MENU.push(o); return o; }

  var U1_31 = '1. 덧셈과 뺄셈', U3_31 = '3. 나눗셈', U4_31 = '4. 곱셈',
    U5_31 = '5. 길이와 시간', U6_31 = '6. 분수와 소수';
  var U1_32 = '1. 곱셈', U2_32 = '2. 나눗셈', U4_32 = '4. 분수', U5_32 = '5. 들이와 무게';

  /* ---- 초3-1 1단원 ---- */
  [['nocarry', '받아올림 없음', 0], ['carry1', '받아올림 1회', 1], ['carry2', '받아올림 2회', 2]].forEach(function (c) {
    add({
      id: 'm31a-add-' + c[0] + '-v', tab: 'grade', grade: '3-1', unit: U1_31, badge: '세로셈',
      label: '세자리 수 + 세자리 수 (' + c[1] + ')',
      title: '초3-1 ' + U1_31, subtitle: '세자리 수 + 세자리 수 (' + c[1] + ') · 세로셈',
      make: function (rng, n) { return addSubV(rng, n, true, c[2]); }
    });
    add({
      id: 'm31a-add-' + c[0] + '-h', tab: 'grade', grade: '3-1', unit: U1_31, badge: '가로셈',
      label: '세자리 수 + 세자리 수 (' + c[1] + ')',
      title: '초3-1 ' + U1_31, subtitle: '세자리 수 + 세자리 수 (' + c[1] + ') · 가로셈',
      make: addSubHoriz(true, c[2])
    });
  });
  [['noborrow', '받아내림 없음', 0], ['borrow1', '받아내림 1회', 1], ['borrow2', '받아내림 2회', 2]].forEach(function (c) {
    add({
      id: 'm31a-sub-' + c[0] + '-v', tab: 'grade', grade: '3-1', unit: U1_31, badge: '세로셈',
      label: '세자리 수 - 세자리 수 (' + c[1] + ')',
      title: '초3-1 ' + U1_31, subtitle: '세자리 수 - 세자리 수 (' + c[1] + ') · 세로셈',
      make: function (rng, n) { return addSubV(rng, n, false, c[2]); }
    });
    add({
      id: 'm31a-sub-' + c[0] + '-h', tab: 'grade', grade: '3-1', unit: U1_31, badge: '가로셈',
      label: '세자리 수 - 세자리 수 (' + c[1] + ')',
      title: '초3-1 ' + U1_31, subtitle: '세자리 수 - 세자리 수 (' + c[1] + ') · 가로셈',
      make: addSubHoriz(false, c[2])
    });
  });
  function addSubV(rng, count, isAdd, k) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var v = isAdd ? makeAdd3(rng, k) : makeSub3(rng, k);
      var a = v[0], b = v[1], op = isAdd ? '+' : '-', res = isAdd ? a + b : a - b;
      out.push(P([V(a, b, op)], [V(a, b, op, 0, res)],
        { a: a, b: b, op: op, res: res, carries: isAdd ? carriesOf(a, b) : 0, borrows: isAdd ? 0 : borrowsOf(a, b) }));
    }
    return out;
  }

  /* ---- 초3-1 3단원 ---- */
  add({ id: 'm31c-div-basic', tab: 'grade', grade: '3-1', unit: U3_31, label: '1) 나눗셈 기초 (똑같이 묶어 덜어내기)', title: '초3-1 ' + U3_31, subtitle: '1) 나눗셈 기초 (똑같이 묶어 덜어내기)', make: divBasicMix });
  add({ id: 'm31c-mul-div', tab: 'grade', grade: '3-1', unit: U3_31, label: '2) 곱셈과 나눗셈의 관계', title: '초3-1 ' + U3_31, subtitle: '2) 곱셈식 → 나눗셈식', make: mulDivRelation });
  add({ id: 'm31c-div-mul', tab: 'grade', grade: '3-1', unit: U3_31, label: '3) 나눗셈과 곱셈의 관계', title: '초3-1 ' + U3_31, subtitle: '3) 나눗셈식 → 곱셈식', make: divMulRelation });
  add({ id: 'm31c-div-tt-v', tab: 'grade', grade: '3-1', unit: U3_31, badge: '세로셈', label: '4) 곱셈구구 범위의 나눗셈', title: '초3-1 ' + U3_31, subtitle: '4) 곱셈구구 범위의 나눗셈 · 세로셈', make: divideTable(true) });
  add({ id: 'm31c-div-tt-h', tab: 'grade', grade: '3-1', unit: U3_31, badge: '가로셈', label: '4) 곱셈구구 범위의 나눗셈', title: '초3-1 ' + U3_31, subtitle: '4) 곱셈구구 범위의 나눗셈 · 가로셈', make: divideTable(false) });

  /* ---- 초3-1 4단원 ---- */
  add({ id: 'm31d-mul-tens-v', tab: 'grade', grade: '3-1', unit: U4_31, badge: '세로셈', label: '1) 몇십 × 몇', title: '초3-1 ' + U4_31, subtitle: '1) 몇십 × 몇 · 세로셈', make: mulTens(true) });
  add({ id: 'm31d-mul-tens-h', tab: 'grade', grade: '3-1', unit: U4_31, badge: '가로셈', label: '1) 몇십 × 몇', title: '초3-1 ' + U4_31, subtitle: '1) 몇십 × 몇 · 가로셈', make: mulTens(false) });
  [['none', '2) 몇십몇 × 몇 (올림 없음)', '올림 없음'], ['tens', '3) 몇십몇 × 몇 (십의 자리 올림 있음)', '십의 자리 올림 있음'],
    ['ones', '4) 몇십몇 × 몇 (일의 자리에서 올림)', '일의 자리에서 올림'], ['both', '5) 몇십몇 × 몇 (받아올림 있음)', '받아올림 있음']].forEach(function (m, idx) {
    ['v', 'h'].forEach(function (w) {
      add({
        id: 'm31d-mul-' + m[0] + '-' + w, tab: 'grade', grade: '3-1', unit: U4_31,
        badge: w === 'v' ? '세로셈' : '가로셈', label: m[1],
        title: '초3-1 ' + U4_31, subtitle: m[1] + ' · ' + (w === 'v' ? '세로셈' : '가로셈'),
        make: mul2x1(m[0], w === 'v')
      });
    });
  });

  /* ---- 초3-1 5단원 ---- */
  add({ id: 'm31e-cm-mm', tab: 'grade', grade: '3-1', unit: U5_31, label: '1) cm를 mm로, mm를 cm로 바꾸기', title: '초3-1 ' + U5_31, subtitle: '1) cm ↔ mm 바꾸기', make: function (rng, n) { var o = []; for (var i = 0; i < n; i++) o.push(cmMm(rng)); return o; } });
  add({ id: 'm31e-m-km', tab: 'grade', grade: '3-1', unit: U5_31, label: '2) m를 km로, km를 m로 바꾸기', title: '초3-1 ' + U5_31, subtitle: '2) m ↔ km 바꾸기', make: function (rng, n) { var o = []; for (var i = 0; i < n; i++) o.push(mKm(rng)); return o; } });
  add({ id: 'm31e-min-sec', tab: 'grade', grade: '3-1', unit: U5_31, label: '3) 분과 초의 관계', title: '초3-1 ' + U5_31, subtitle: '3) 분 ↔ 초 바꾸기', make: function (rng, n) { var o = []; for (var i = 0; i < n; i++) o.push(minSec(rng)); return o; } });
  add({ id: 'm31e-time-add-h', tab: 'grade', grade: '3-1', unit: U5_31, badge: '가로셈', label: '4) 시간의 합 알아보기', title: '초3-1 ' + U5_31, subtitle: '4) 시간의 합 · 가로셈', make: function (rng, n) { var o = [], f = timeAdd(false); for (var i = 0; i < n; i++) o.push(f(rng)); return o; } });
  add({ id: 'm31e-time-add-v', tab: 'grade', grade: '3-1', unit: U5_31, badge: '세로셈', label: '4) 시간의 합 알아보기', title: '초3-1 ' + U5_31, subtitle: '4) 시간의 합 · 세로셈', make: function (rng, n) { var o = [], f = timeAdd(true); for (var i = 0; i < n; i++) o.push(f(rng)); return o; } });
  add({ id: 'm31e-time-sub-v', tab: 'grade', grade: '3-1', unit: U5_31, badge: '세로셈', label: '5) 시간의 차 알아보기', title: '초3-1 ' + U5_31, subtitle: '5) 시간의 차 · 세로셈', make: function (rng, n) { var o = [], f = timeSub(); for (var i = 0; i < n; i++) o.push(f(rng)); return o; } });

  /* ---- 초3-1 6단원 ---- */
  var FRAC_TYPES = [
    ['frac-count', '1) 단위분수의 개수 알아보기', fracCount],
    ['frac-compare', '2) 분수의 크기 비교 (분모가 같은 분수)', fracCompare],
    ['unit-frac-compare', '3) 단위분수의 크기 비교', unitFracCompare],
    ['dec-to-frac', '4) 소수 → 분수 바꾸기', decToFrac],
    ['dec-read', '5) 소수 알아보기', decRead],
    ['dec-write', '6) 소수로 나타내기', decWrite],
    ['dec-compare', '7) 소수의 크기 비교', decCompare]
  ];
  FRAC_TYPES.forEach(function (t) {
    add({
      id: 'm31f-' + t[0], tab: 'grade', grade: '3-1', unit: U6_31, label: t[1],
      title: '초3-1 ' + U6_31, subtitle: t[1],
      make: function (rng, n) { var o = []; for (var i = 0; i < n; i++) o.push(t[2](rng)); return o; }
    });
  });

  /* ---- 초3-2 1단원 ---- */
  [['nocarry', false, '1) 세자리 수 × 한자리 수 (올림 없음)'], ['carry', true, '2) 세자리 수 × 한자리 수 (올림 있음)']].forEach(function (c) {
    ['v', 'h'].forEach(function (w) {
      add({
        id: 'm32a-mul3x1-' + c[0] + '-' + w, tab: 'grade', grade: '3-2', unit: U1_32,
        badge: w === 'v' ? '세로셈' : '가로셈', label: c[2],
        title: '초3-2 ' + U1_32, subtitle: c[2] + ' · ' + (w === 'v' ? '세로셈' : '가로셈'),
        make: mul3x1(c[1], w === 'v')
      });
    });
  });
  [['tens-tens', '3) 몇십 × 몇십', mulTensTens], ['2x1tens', '4) 몇십몇 × 몇십', mul2x1tens],
    ['1x2tens', '5) 몇 × 몇십몇', mul1x2tens], ['2x2', '6) 몇십몇 × 몇십몇', mul2x2]].forEach(function (c) {
    ['v', 'h'].forEach(function (w) {
      add({
        id: 'm32a-mul-' + c[0] + '-' + w, tab: 'grade', grade: '3-2', unit: U1_32,
        badge: w === 'v' ? '세로셈' : '가로셈', label: c[1],
        title: '초3-2 ' + U1_32, subtitle: c[1] + ' · ' + (w === 'v' ? '세로셈' : '가로셈'),
        make: c[2](w === 'v')
      });
    });
  });

  /* ---- 초3-2 2단원 ---- */
  [['tens', '1) 몇십 ÷ 몇 (내림 없음, 나머지 없음)', divTens],
    ['2x1-norem', '2) 몇십몇 ÷ 몇 (내림 없음, 나머지 없음)', function (v) { return div2x1('norem', v); }],
    ['2x1-rem', '3) 몇십몇 ÷ 몇 (나머지 있음)', function (v) { return div2x1('rem', v); }],
    ['2x1-mix', '4) 몇십몇 ÷ 몇 (나머지 섞어서)', function (v) { return div2x1('mix', v); }],
    ['3x1-norem', '5) 세자리 수 ÷ 한자리 수 (나머지 없음)', function (v) { return div3x1('norem', v); }],
    ['3x1-rem', '6) 세자리 수 ÷ 한자리 수 (나머지 있음)', function (v) { return div3x1('rem', v); }]].forEach(function (c) {
    ['v', 'h'].forEach(function (w) {
      add({
        id: 'm32b-div-' + c[0] + '-' + w, tab: 'grade', grade: '3-2', unit: U2_32,
        badge: w === 'v' ? '세로셈' : '가로셈', label: c[1],
        title: '초3-2 ' + U2_32, subtitle: c[1] + ' · ' + (w === 'v' ? '세로셈' : '가로셈'),
        make: c[2](w === 'v')
      });
    });
  });
  add({ id: 'm32b-div-check', tab: 'grade', grade: '3-2', unit: U2_32, label: '7) 나눗셈의 검산', title: '초3-2 ' + U2_32, subtitle: '7) 나눗셈의 검산', make: divCheck });

  /* ---- 초3-2 4단원 ---- */
  add({ id: 'm32d-frac-write', tab: 'grade', grade: '3-2', unit: U4_32, label: '1) 분수로 나타내기', title: '초3-2 ' + U4_32, subtitle: '1) 분수로 나타내기', make: function (rng, n) { var o = []; for (var i = 0; i < n; i++) o.push(fracWrite(rng)); return o; } });
  add({ id: 'm32d-frac-of', tab: 'grade', grade: '3-2', unit: U4_32, label: '2) 분수만큼 알아보기', title: '초3-2 ' + U4_32, subtitle: '2) 분수만큼 알아보기', make: function (rng, n) { var o = []; for (var i = 0; i < n; i++) o.push(fracOf(rng)); return o; } });
  add({ id: 'm32d-improper', tab: 'grade', grade: '3-2', unit: U4_32, label: '3) 가분수를 대분수로, 대분수를 가분수로 나타내기', title: '초3-2 ' + U4_32, subtitle: '3) 가분수 ↔ 대분수', make: function (rng, n) { var o = []; for (var i = 0; i < n; i++) o.push(improperMixed(rng)); return o; } });
  add({ id: 'm32d-frac-compare', tab: 'grade', grade: '3-2', unit: U4_32, label: '4) 분수의 크기 비교', title: '초3-2 ' + U4_32, subtitle: '4) 분수의 크기 비교', make: function (rng, n) { var o = []; for (var i = 0; i < n; i++) o.push(fracCompare32(rng)); return o; } });

  /* ---- 초3-2 5단원 ---- */
  add({ id: 'm32e-vol-unit', tab: 'grade', grade: '3-2', unit: U5_32, label: '1) 들이의 단위 (L, mL)', title: '초3-2 ' + U5_32, subtitle: '1) 들이의 단위 (L, mL)', make: function (rng, n) { var o = []; for (var i = 0; i < n; i++) o.push(volUnit(rng)); return o; } });
  add({ id: 'm32e-vol-sum-h', tab: 'grade', grade: '3-2', unit: U5_32, badge: '가로셈', label: '2) 들이의 합과 차', title: '초3-2 ' + U5_32, subtitle: '2) 들이의 합과 차 · 가로셈', make: function (rng, n) { var o = [], f = volCalc(false); for (var i = 0; i < n; i++) o.push(f(rng)); return o; } });
  add({ id: 'm32e-vol-sum-v', tab: 'grade', grade: '3-2', unit: U5_32, badge: '세로셈', label: '2) 들이의 합과 차', title: '초3-2 ' + U5_32, subtitle: '2) 들이의 합과 차 · 세로셈', make: function (rng, n) { var o = [], f = volCalc(true); for (var i = 0; i < n; i++) o.push(f(rng)); return o; } });
  add({ id: 'm32e-weight-unit', tab: 'grade', grade: '3-2', unit: U5_32, label: '3) 무게의 단위 (kg, g)', title: '초3-2 ' + U5_32, subtitle: '3) 무게의 단위 (kg, g)', make: function (rng, n) { var o = []; for (var i = 0; i < n; i++) o.push(weightUnit(rng)); return o; } });
  add({ id: 'm32e-weight-sum-h', tab: 'grade', grade: '3-2', unit: U5_32, badge: '가로셈', label: '4) 무게의 합과 차', title: '초3-2 ' + U5_32, subtitle: '4) 무게의 합과 차 · 가로셈', make: function (rng, n) { var o = [], f = weightCalc(false); for (var i = 0; i < n; i++) o.push(f(rng)); return o; } });
  add({ id: 'm32e-weight-sum-v', tab: 'grade', grade: '3-2', unit: U5_32, badge: '세로셈', label: '4) 무게의 합과 차', title: '초3-2 ' + U5_32, subtitle: '4) 무게의 합과 차 · 세로셈', make: function (rng, n) { var o = [], f = weightCalc(true); for (var i = 0; i < n; i++) o.push(f(rng)); return o; } });

  /* ---- 영역별: 10×10칸 ---- */
  add({
    id: 'g10-add', tab: 'area', area: '10×10칸', kind: 'grid10', label: "1) 10×10칸 (한 자리 수의 덧셈)",
    title: '초1~2 보충학습', subtitle: '1) 10×10칸 (한 자리 수의 덧셈)', make: grid10('+'), defaultCount: 2
  });
  add({
    id: 'g10-sub20', tab: 'area', area: '10×10칸', kind: 'grid10', label: '1) 10×10칸 (20 미만 수의 뺄셈)',
    title: '초1~2 보충학습', subtitle: '1) 10×10칸 (20 미만 수의 뺄셈)', make: grid10('-'), defaultCount: 2
  });
  add({
    id: 'g10-mul', tab: 'area', area: '10×10칸', kind: 'grid10', label: '2) 10×10칸 곱셈',
    title: '초1~2 보충학습', subtitle: '2) 10×10칸 곱셈', make: grid10('×'), defaultCount: 2
  });

  /* ---- 영역별: 분수와 소수 (초3 6단원 7유형) ---- */
  FRAC_TYPES.forEach(function (t) {
    add({
      id: 'area-' + t[0], tab: 'area', area: '분수와 소수', label: t[1],
      title: '초3 ' + U6_31, subtitle: t[1],
      genId: 'm31f-' + t[0], make: null
    });
  });

  /* ---- 영역별: 덧셈과 뺄셈 / 곱셈과 나눗셈 / 시간과 단위 ---- */
  function groupMake(list) {
    return function (rng, count, seq) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var idx = (typeof seq === 'number') ? (seq + i) % list.length : rng.int(0, list.length - 1);
        var p = list[idx](rng, 1)[0];
        out.push(p);
      }
      return out;
    };
  }
  add({ id: 'area-addsub', tab: 'area', area: '덧셈과 뺄셈', label: '세자리 수 덧셈·뺄셈 종합 (받아올림·받아내림 섞어서)', title: '초3 보충학습', subtitle: '덧셈과 뺄셈 종합', make: groupMake([addSubHoriz(true, 'any'), addSubHoriz(false, 'any')]) });
  add({ id: 'area-muldiv', tab: 'area', area: '곱셈과 나눗셈', label: '곱셈·나눗셈 종합 (몇십몇×몇, 나눗셈)', title: '초3 보충학습', subtitle: '곱셈과 나눗셈 종합', make: groupMake([mul2x1('both', false), mulTens(false), div2x1('mix', false)]) });
  add({ id: 'area-time-unit', tab: 'area', area: '시간과 단위', label: '시간·길이·들이·무게 단위 종합', title: '초3 보충학습', subtitle: '시간과 단위 종합', make: groupMake([function (r) { return [cmMm(r)]; }, function (r) { return [mKm(r)]; }, function (r) { return [minSec(r)]; }, function (r) { return [volUnit(r)]; }, function (r) { return [weightUnit(r)]; }]) });

  /* ---- 초등도형 ---- */
  add({
    id: 'geo-angle-clock', tab: 'geo', kind: 'clock', grade: '4-1', area: '2단원 각도',
    label: '1) 각도의 크기에 따라 분류하기', title: '초4-1 2단원 각도',
    subtitle: '1) 각도의 크기에 따라 분류하기', make: clockAngleSet, defaultCount: 12
  });

  /* ---- 진단테스트 ---- */
  function diag(sections) {
    return function (rng) {
      var out = [], sec;
      for (sec = 0; sec < sections.length; sec++) {
        var fn = sections[sec][1], cnt = sections[sec][2];
        var made = fn(rng, cnt);
        for (var i = 0; i < made.length; i++) { made[i].section = sec; out.push(made[i]); }
      }
      return out;
    };
  }
  var D31 = [
    ['1. 덧셈과 뺄셈', function (r, n) { return addSubHoriz(true, 'any')(r, Math.ceil(n / 2)).concat(addSubHoriz(false, 'any')(r, Math.floor(n / 2))); }, 20],
    ['3. 나눗셈', function (r, n) { return divideTable(false)(r, n); }, 20],
    ['4. 곱셈', function (r, n) { return mul2x1('both', false)(r, n); }, 20],
    ['5. 길이와 시간', function (r, n) { return timeMix(r, n); }, 20],
    ['6. 분수와 소수', function (r, n) { return fracMix(r, n); }, 20]
  ];
  function timeMix(r, n) {
    var o = [];
    for (var i = 0; i < n; i++) {
      var k = i % 4;
      if (k === 0) o.push(cmMm(r)); else if (k === 1) o.push(mKm(r));
      else if (k === 2) o.push(minSec(r)); else o.push(timeAdd(false)(r));
    }
    return o;
  }
  function fracMix(r, n) {
    var fns = [fracCount, fracCompare, unitFracCompare, decRead, decWrite, decCompare, decToFrac];
    var o = [];
    for (var i = 0; i < n; i++) o.push(fns[i % fns.length](r));
    return o;
  }
  add({
    id: 'diag-31-total', tab: 'diag', grade: '3-1', label: '초3 1학기 전체', kind: 'diag',
    title: '초3-1 전체 진단테스트', subtitle: '초등3학년 1학기 전체', fixedCount: 32, layout: 'cols1',
    sections: [
      ['다음을 계산하시오.', 'calc'],
      ['빈 칸을 채우시오.', 'blank'],
      ['곱셈식을 보고 나눗셈식을, 나눗셈식을 보고 곱셈식을 만드시오.', 'relation'],
      ['두 수의 크기를 비교하시오.', 'compare'],
      ['분수를 소수로, 소수를 분수로 나타내시오.', 'convert']
    ],
    make: diag31Total
  });
  [['1', '1. 덧셈과 뺄셈', [oneAddSub, oneAddSub, oneAddSub, oneAddSub, oneAddSub, oneAddSub, oneAddSub, oneAddSub, oneAddSub, oneAddSub]],
    ['3', '3. 나눗셈', [oneDiv, oneDiv, oneDiv, oneDiv, oneDiv, oneDiv, oneDiv, oneDiv, oneDiv, oneDiv]],
    ['4', '4. 곱셈', [oneMul, oneMul, oneMul, oneMul, oneMul, oneMul, oneMul, oneMul, oneMul, oneMul]],
    ['5', '5. 길이와 시간', [function (r) { return cmMm(r); }, function (r) { return mKm(r); }, function (r) { return minSec(r); }, oneTimeAdd, oneTimeSub]],
    ['6', '6. 분수와 소수', [fracCount, fracCompare, unitFracCompare, decRead, decWrite, decCompare, decToFrac]]
  ].forEach(function (u) {
    add({
      id: 'diag-31-' + u[0], tab: 'diag', grade: '3-1', label: u[1], kind: 'diag',
      title: '초3-1 ' + u[1], subtitle: '초등3학년 1학기 ' + u[1],
      sections: [['다음을 계산하시오.', 'calc']], fixedCount: 20, layout: 'cols1',
      make: function (rng) {
        var seen = {};
        var made = uniqFrom(u[2], rng, 20, seen);
        for (var i = 0; i < made.length; i++) made[i].section = 0;
        return made;
      }
    });
  });
  add({
    id: 'diag-32-total', tab: 'diag', grade: '3-2', label: '초3 2학기 전체', kind: 'diag',
    title: '초3-2 전체 진단테스트', subtitle: '초등3학년 2학기 전체', fixedCount: 30, layout: 'cols1',
    sections: [
      ['다음을 계산하시오.', 'calc'],
      ['빈 칸을 채우시오.', 'blank'],
      ['두 수의 크기를 비교하시오.', 'compare']
    ],
    make: diag32Total
  });
  [['1', '1. 곱셈', [oneMul2x2, oneMul3x1, oneMulTensTens, oneMul2x1tens, oneMul1x2tens]],
    ['2', '2. 나눗셈', [oneDiv3x1, oneDivRem, oneDiv2x1Norem, oneDivTens, oneDivCheck]],
    ['4', '4. 분수', [fracWrite, fracOf, improperMixed, fracCompare32]],
    ['5', '5. 들이와 무게', [function (r) { return volUnit(r); }, function (r) { return weightUnit(r); }, oneVolSub, oneWeightSub]]
  ].forEach(function (u) {
    add({
      id: 'diag-32-' + u[0], tab: 'diag', grade: '3-2', label: u[1], kind: 'diag',
      title: '초3-2 ' + u[1], subtitle: '초등3학년 2학기 ' + u[1],
      sections: [['다음을 계산하시오.', 'calc']], fixedCount: 20, layout: 'cols1',
      make: function (rng) {
        var seen = {};
        var made = uniqFrom(u[2], rng, 20, seen);
        for (var i = 0; i < made.length; i++) made[i].section = 0;
        return made;
      }
    });
  });

  /* ================= 초4·초5 메뉴 ================= */
  function oneBy(fn) {
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) out.push(fn(rng));
      return out;
    };
  }
  function addGradeOne(id, label, grade, unit, makeFn) {
    add({
      id: id, tab: 'grade', grade: grade, unit: unit, label: label,
      title: '초' + grade + ' ' + unit, subtitle: label, make: makeFn
    });
  }
  function addGradePair(idBase, label, grade, unit, maker) {
    ['v', 'h'].forEach(function (w) {
      add({
        id: idBase + '-' + w, tab: 'grade', grade: grade, unit: unit,
        badge: w === 'v' ? '세로셈' : '가로셈', label: label,
        title: '초' + grade + ' ' + unit,
        subtitle: label + ' · ' + (w === 'v' ? '세로셈' : '가로셈'),
        make: maker(w === 'v')
      });
    });
  }

  /* ---- 초4-1 3. 곱셈과 나눗셈 ---- */
  var U3_41 = '3. 곱셈과 나눗셈';
  addGradePair('m41c-mul-tens', '1) 세자리 수 × 몇십', '4-1', U3_41, mul3xTensGen);
  addGradePair('m41c-mul-2x2', '2) 세자리 수 × 두자리 수', '4-1', U3_41, mul3x2Gen);
  addGradePair('m41c-div-tens', '3) 몇십으로 나누기', '4-1', U3_41, function (v) { return divBy2Gen(v, 'tens'); });
  addGradePair('m41c-div-tensone', '4) 몇십몇으로 나누기', '4-1', U3_41, function (v) { return divBy2Gen(v, 'tensone'); });
  addGradePair('m41c-div-q1', '5) 세자리 수 ÷ 두자리 수 (몫이 한자리)', '4-1', U3_41, function (v) { return divBy2Gen(v, 'q1'); });
  addGradePair('m41c-div-q2', '6) 세자리 수 ÷ 두자리 수 (몫이 두자리)', '4-1', U3_41, function (v) { return divBy2Gen(v, 'q2'); });

  /* ---- 초4-2 1. 분수의 덧셈과 뺄셈 ---- */
  var U1_42 = '1. 분수의 덧셈과 뺄셈', U3_42 = '3. 소수의 덧셈과 뺄셈';
  addGradeOne('m42a-frac-add', '1) 분수의 덧셈', '4-2', U1_42, oneBy(function (r) { return sameDenomProper('+', r); }));
  addGradeOne('m42a-frac-sub', '2) 분수의 뺄셈', '4-2', U1_42, oneBy(function (r) { return sameDenomProper('-', r); }));
  addGradeOne('m42a-mixed-add', '3) 분모가 같은 대분수의 덧셈', '4-2', U1_42, oneBy(function (r) { return sameDenomMixed('+', r.next() < 0.5, r); }));
  addGradeOne('m42a-mixed-sub', '4) 분모가 같은 대분수의 뺄셈', '4-2', U1_42, oneBy(function (r) { return sameDenomMixed('-', r.next() < 0.5, r); }));
  addGradeOne('m42a-nat-mixed-sub', '5) 자연수 - 대분수', '4-2', U1_42, oneBy(naturalMinusMixed));

  /* ---- 초4-2 3. 소수의 덧셈과 뺄셈 ---- */
  addGradeOne('m42c-dec-read', '1) 소수 알아보기', '4-2', U3_42, oneBy(decPlaceRead));
  addGradeOne('m42c-dec-compare', '2) 소수의 크기 비교', '4-2', U3_42, oneBy(decCompare42));
  addGradeOne('m42c-dec-rel', '3) 소수 사이의 관계', '4-2', U3_42, oneBy(decRelation42));
  addGradePair('m42c-dec-add1', '4) 소수 한 자리 수의 덧셈', '4-2', U3_42, function (v) { return decAddSubGen('+', 1, 1, v); });
  addGradePair('m42c-dec-sub1', '5) 소수 한 자리 수의 뺄셈', '4-2', U3_42, function (v) { return decAddSubGen('-', 1, 1, v); });
  addGradePair('m42c-dec-add2', '6) 소수 두 자리 수의 덧셈', '4-2', U3_42, function (v) { return decAddSubGen('+', 2, 'mix', v); });
  addGradePair('m42c-dec-sub2', '7) 소수 두 자리 수의 뺄셈', '4-2', U3_42, function (v) { return decAddSubGen('-', 2, 'mix', v); });

  /* ---- 초5-1 1. 자연수의 혼합계산 ---- */
  var U1_51 = '1. 자연수의 혼합계산', U2_51 = '2. 약수와 배수',
    U4_51 = '4. 약분과 통분', U5_51 = '5. 분수의 덧셈과 뺄셈';
  var MIX_LABELS = [
    '1) 덧셈과 뺄셈이 섞여 있는 식 (세 수의 계산)',
    '2) 덧셈과 뺄셈이 섞여 있는 식 (네 수의 계산)',
    '3) 곱셈과 나눗셈이 섞여 있는 식 (세 수의 계산)',
    '4) 곱셈과 나눗셈이 섞여 있는 식 (네 수의 계산)',
    '5) 덧셈과 뺄셈, 곱셈이 섞여 있는 식',
    '6) 덧셈과 뺄셈, 나눗셈이 섞여 있는 식 (세 수의 계산)',
    '7) 덧셈과 뺄셈, 나눗셈이 섞여 있는 식 (네 수의 계산)',
    '8) ( )가 있는 식 (세 수의 계산)',
    '9) ( )가 있는 식 (네 수의 계산)',
    '10) 덧셈, 뺄셈, 곱셈, 나눗셈이 섞여 있는 식 (다섯 수의 계산)',
    '11) ( ), { }가 있는 식 (다섯 수의 계산)',
    '12) ( ), { }가 있는 식 (여섯 수 이상의 계산)'
  ];
  MIX_LABELS.forEach(function (label, i) {
    var id = 'm51a-mix' + (i + 1 < 10 ? '0' : '') + (i + 1);
    add({
      id: id, tab: 'grade', grade: '5-1', unit: U1_51, label: label,
      title: '초5-1 ' + U1_51, subtitle: label, make: exprGen(MIX_BUILDERS[i])
    });
    add({
      id: 'area-' + id, tab: 'area', area: '혼합계산', label: label,
      title: '초5-1 ' + U1_51, subtitle: label, genId: id
    });
  });
  add({
    id: 'area-mix51-all', tab: 'area', area: '혼합계산', label: '초5 혼합계산 종합 (12유형 섞어서)',
    title: '초5-1 ' + U1_51, subtitle: '초5 혼합계산 종합',
    make: groupMake([exprGen(MIX_BUILDERS[0]), exprGen(MIX_BUILDERS[1]), exprGen(MIX_BUILDERS[2]),
      exprGen(MIX_BUILDERS[3]), exprGen(MIX_BUILDERS[4]), exprGen(MIX_BUILDERS[5]),
      exprGen(MIX_BUILDERS[6]), exprGen(MIX_BUILDERS[7]), exprGen(MIX_BUILDERS[8]),
      exprGen(MIX_BUILDERS[9]), exprGen(MIX_BUILDERS[10]), exprGen(MIX_BUILDERS[11])])
  });

  /* ---- 초5-1 2. 약수와 배수 ---- */
  addGradeOne('m51b-divisors', '1) 약수 구하기', '5-1', U2_51, oneBy(divisorsGen));
  addGradeOne('m51b-multiples', '2) 배수 구하기', '5-1', U2_51, oneBy(multiplesGen));
  addGradeOne('m51b-common-divisors', '3) 두 수의 공약수 구하기', '5-1', U2_51, oneBy(commonDivisorsGen));
  addGradeOne('m51b-gcd', '4) 공약수로 나누어서 최대공약수 구하기', '5-1', U2_51, oneBy(gcdGen));
  addGradeOne('m51b-common-multiples', '5) 두 수의 공배수 구하기', '5-1', U2_51, oneBy(commonMultiplesGen));
  addGradeOne('m51b-lcm', '6) 공약수를 이용하여 최소 공배수 구하기', '5-1', U2_51, oneBy(lcmGen));

  /* ---- 초5-1 4. 약분과 통분 ---- */
  addGradeOne('m51d-equiv3', '1) 크기가 같은 분수 3개씩 만들기', '5-1', U4_51, oneBy(equivFracGen));
  addGradeOne('m51d-reduce', '2) 약분하여 기약분수로 만들기', '5-1', U4_51, oneBy(reduceFracGen));
  addGradeOne('m51d-common-denom', '3) 분수의 통분', '5-1', U4_51, oneBy(commonDenomGen));
  addGradeOne('m51d-frac-compare', '4) 분수의 크기 비교', '5-1', U4_51, oneBy(fracCompare51));

  /* ---- 초5-1 5. 분수의 덧셈과 뺄셈 ---- */
  addGradeOne('m51e-add-proper', '1) 진분수 + 진분수', '5-1', U5_51, oneBy(fracProperAdd51));
  addGradeOne('m51e-add-mixed-nocarry', '2) 대분수 + 대분수 (받아올림 없음)', '5-1', U5_51, oneBy(function (r) { return mixedAdd51(false, r); }));
  addGradeOne('m51e-add-mixed-carry', '3) 대분수 + 대분수 (받아올림 있음)', '5-1', U5_51, oneBy(function (r) { return mixedAdd51(true, r); }));
  addGradeOne('m51e-sub-proper', '4) 진분수 - 진분수', '5-1', U5_51, oneBy(fracProperSub51));
  addGradeOne('m51e-sub-mixed-noborrow', '5) 대분수 - 대분수 (받아내림 없음)', '5-1', U5_51, oneBy(function (r) { return mixedSub51(false, r); }));
  addGradeOne('m51e-sub-mixed-borrow', '6) 대분수 - 대분수 (받아내림 있음)', '5-1', U5_51, oneBy(function (r) { return mixedSub51(true, r); }));

  /* ---- 초5-2 1. 수의 범위와 어림하기 ---- */
  var U1_52 = '1. 수의 범위와 어림하기', U2_52 = '2. 분수의 곱셈', U4_52 = '4. 소수의 곱셈',
    UX_52 = '보충학습 · 어림하기(소수)';
  [['ceil', '올림'], ['floor', '버림'], ['round', '반올림']].forEach(function (m) {
    [10, 100, 1000].forEach(function (place, pi) {
      var word = place === 10 ? '십' : (place === 100 ? '백' : '천');
      var idx = ['ceil', 'floor', 'round'].indexOf(m[0]) * 3 + pi + 1;
      var label = idx + ') ' + m[1] + '하여 ' + word + '의 자리까지 나타내면';
      var id = 'm52a-' + m[0] + '-' + place;
      add({ id: id, tab: 'grade', grade: '5-2', unit: U1_52, label: label,
        title: '초5-2 ' + U1_52, subtitle: label, make: roundIntGen(m[0], place) });
      add({ id: 'area-' + id, tab: 'area', area: '어림하기', label: label,
        title: '초5-2 ' + U1_52, subtitle: label, genId: id });
    });
  });
  [['ceil', '올림'], ['floor', '버림'], ['round', '반올림']].forEach(function (m, mi) {
    [1, 2].forEach(function (k, ki) {
      var word = k === 1 ? '소수 첫째' : '소수 둘째';
      var idx = mi * 2 + ki + 1;
      var label = idx + ') ' + m[1] + '하여 ' + word + ' 자리까지 나타내면';
      var id = 'm52x-' + m[0] + '-dec' + k;
      add({ id: id, tab: 'grade', grade: '5-2', unit: UX_52, label: label,
        title: '초5-2 ' + UX_52, subtitle: label, make: roundDecGen(m[0], k) });
      add({ id: 'area-' + id, tab: 'area', area: '어림하기', label: label,
        title: '초5-2 ' + UX_52, subtitle: label, genId: id });
    });
  });
  add({
    id: 'area-round-all', tab: 'area', area: '어림하기', label: '초5 어림하기 종합 (올림·버림·반올림)',
    title: '초5-2 ' + U1_52, subtitle: '초5 어림하기 종합',
    make: groupMake([roundIntGen('ceil', 10), roundIntGen('floor', 100), roundIntGen('round', 1000),
      roundIntGen('ceil', 1000), roundIntGen('floor', 10), roundIntGen('round', 100)])
  });
  add({
    id: 'area-round-dec-all', tab: 'area', area: '어림하기', label: '초5 어림하기 종합 (소수)',
    title: '초5-2 ' + UX_52, subtitle: '초5 어림하기 종합 (소수)',
    make: groupMake([roundDecGen('ceil', 1), roundDecGen('floor', 2), roundDecGen('round', 1), roundDecGen('round', 2)])
  });

  /* ---- 초5-2 2. 분수의 곱셈 ---- */
  [['proper-nat', '1) 진분수 × 자연수'], ['mixed-nat', '2) 대분수 × 자연수'],
    ['nat-proper', '3) 자연수 × 진분수'], ['nat-mixed', '4) 자연수 × 대분수'],
    ['unit-unit', '5) 단위분수 × 단위분수'], ['proper-proper', '6) 진분수 × 진분수'],
    ['mixed-mixed', '7) 대분수 × 대분수'], ['three', '8) 세 분수의 곱셈']].forEach(function (c) {
    var id = 'm52b-' + c[0];
    add({ id: id, tab: 'grade', grade: '5-2', unit: U2_52, label: c[1],
      title: '초5-2 ' + U2_52, subtitle: c[1], make: oneBy(function (r) { return fracMulGen(c[0], r); }) });
    add({ id: 'area-' + id, tab: 'area', area: '분수와 소수', label: '초5 ' + c[1],
      title: '초5-2 ' + U2_52, subtitle: c[1], genId: id });
  });

  /* ---- 초5-2 4. 소수의 곱셈 ---- */
  addGradeOne('m52d-frac-dec-compare', '1) 분수와 소수의 크기 비교하기', '5-2', U4_52, oneBy(fracDecCompare));
  addGradeOne('m52d-lt1-nat', '2) (1 미만의 소수) × (자연수)', '5-2', U4_52, decMulGen('lt1-nat', false));
  addGradePair('m52d-ge1-nat', '3) (1 이상의 소수) × (자연수)', '5-2', U4_52, function (v) { return decMulGen('ge1-nat', v); });
  addGradeOne('m52d-nat-lt1', '4) (자연수) × (1 미만의 소수)', '5-2', U4_52, decMulGen('nat-lt1', false));
  addGradePair('m52d-nat-ge1', '5) (자연수) × (1 이상의 소수)', '5-2', U4_52, function (v) { return decMulGen('nat-ge1', v); });
  addGradePair('m52d-lt1-lt1', '6) (1 미만의 소수) × (1 미만의 소수)', '5-2', U4_52, function (v) { return decMulGen('lt1-lt1', v); });
  addGradePair('m52d-ge1-ge1', '7) (1 이상의 소수) × (1 이상의 소수)', '5-2', U4_52, function (v) { return decMulGen('ge1-ge1', v); });
  addGradeOne('m52d-point', '8) 곱의 소수점의 위치 - 계산하기', '5-2', U4_52, oneBy(decPointGen));

  /* ---- 영역별: 초4·초5 보태기 ---- */
  add({ id: 'area-mul41-total', tab: 'area', area: '곱셈과 나눗셈', label: '초4 곱셈 종합 (세자리×몇십, 세자리×두자리)', title: '초4 보충학습', subtitle: '초4 곱셈 종합', make: groupMake([mul3xTensGen(false), mul3x2Gen(false)]) });
  add({ id: 'area-div41-total', tab: 'area', area: '곱셈과 나눗셈', label: '초4 나눗셈 종합 (몇십·몇십몇으로 나누기)', title: '초4 보충학습', subtitle: '초4 나눗셈 종합', make: groupMake([divBy2Gen(false, 'tens'), divBy2Gen(false, 'tensone'), divBy2Gen(false, 'q1'), divBy2Gen(false, 'q2')]) });
  add({ id: 'area-frac42-total', tab: 'area', area: '분수와 소수', label: '초4 분수 덧셈·뺄셈 (분모가 같은 분수)', title: '초4 보충학습', subtitle: '초4 분수 덧셈·뺄셈', make: groupMake([oneBy(function (r) { return sameDenomProper('+', r); }), oneBy(function (r) { return sameDenomProper('-', r); }), oneBy(function (r) { return sameDenomMixed('+', false, r); }), oneBy(function (r) { return sameDenomMixed('-', true, r); }), oneBy(naturalMinusMixed)]) });
  add({ id: 'area-dec42-total', tab: 'area', area: '분수와 소수', label: '초4 소수 덧셈·뺄셈 (한·두 자리)', title: '초4 보충학습', subtitle: '초4 소수 덧셈·뺄셈', make: groupMake([decAddSubGen('+', 1, 1, false), decAddSubGen('-', 1, 1, false), decAddSubGen('+', 2, 'mix', false), decAddSubGen('-', 2, 'mix', false)]) });
  add({ id: 'area-frac51-total', tab: 'area', area: '분수와 소수', label: '초5 분수 덧셈·뺄셈 (분모가 다른 분수)', title: '초5 보충학습', subtitle: '초5 분수 덧셈·뺄셈', make: groupMake([oneBy(fracProperAdd51), oneBy(function (r) { return mixedAdd51(false, r); }), oneBy(function (r) { return mixedAdd51(true, r); }), oneBy(fracProperSub51), oneBy(function (r) { return mixedSub51(true, r); })]) });
  add({ id: 'area-fracmul52-total', tab: 'area', area: '분수와 소수', label: '초5 분수 곱셈 종합', title: '초5 보충학습', subtitle: '초5 분수 곱셈 종합', make: groupMake([oneBy(function (r) { return fracMulGen('proper-nat', r); }), oneBy(function (r) { return fracMulGen('proper-proper', r); }), oneBy(function (r) { return fracMulGen('mixed-mixed', r); }), oneBy(function (r) { return fracMulGen('three', r); })]) });
  add({ id: 'area-decmul52-total', tab: 'area', area: '분수와 소수', label: '초5 소수 곱셈 종합', title: '초5 보충학습', subtitle: '초5 소수 곱셈 종합', make: groupMake([decMulGen('ge1-nat', false), decMulGen('nat-ge1', false), decMulGen('lt1-lt1', false), decMulGen('ge1-ge1', false)]) });


  /* ---- 진단테스트: 초4·초5 ---- */
  function diagMake(sections) {
    return function (rng) {
      var out = [], seen = {};
      sections.forEach(function (sec, si) {
        var want = sec[2], made = [], guard = 0;
        while (made.length < want && guard++ < want * 80) {
          var batch = sec[1](rng, 1, made.length + guard);
          if (!batch || !batch.length) continue;
          var p = batch[0];
          var key = JSON.stringify(p.tokens);
          if (seen[key]) continue;
          seen[key] = 1;
          p.section = si;
          made.push(p);
        }
        out = out.concat(made);
      });
      return out;
    };
  }
  var MIX_ALL = [exprGen(MIX_BUILDERS[0]), exprGen(MIX_BUILDERS[1]), exprGen(MIX_BUILDERS[2]),
    exprGen(MIX_BUILDERS[3]), exprGen(MIX_BUILDERS[4]), exprGen(MIX_BUILDERS[5]),
    exprGen(MIX_BUILDERS[6]), exprGen(MIX_BUILDERS[7]), exprGen(MIX_BUILDERS[8]),
    exprGen(MIX_BUILDERS[9]), exprGen(MIX_BUILDERS[10]), exprGen(MIX_BUILDERS[11])];
  var ROUND_ALL = [roundIntGen('ceil', 10), roundIntGen('floor', 100), roundIntGen('round', 1000),
    roundIntGen('ceil', 1000), roundIntGen('floor', 10), roundIntGen('round', 100),
    roundDecGen('ceil', 1), roundDecGen('floor', 2), roundDecGen('round', 1)];
  var FRACMUL_ALL = [oneBy(function (r) { return fracMulGen('proper-nat', r); }),
    oneBy(function (r) { return fracMulGen('mixed-nat', r); }),
    oneBy(function (r) { return fracMulGen('nat-proper', r); }),
    oneBy(function (r) { return fracMulGen('nat-mixed', r); }),
    oneBy(function (r) { return fracMulGen('unit-unit', r); }),
    oneBy(function (r) { return fracMulGen('proper-proper', r); }),
    oneBy(function (r) { return fracMulGen('mixed-mixed', r); }),
    oneBy(function (r) { return fracMulGen('three', r); })];

  add({
    id: 'diag-41-total', tab: 'diag', grade: '4-1', label: '초4 1학기 전체', kind: 'diag',
    title: '초4-1 전체 진단테스트', subtitle: '초등4학년 1학기 전체', fixedCount: 32, layout: 'cols1',
    sections: [['다음을 계산하시오.', 'calc'], ['나눗셈의 몫과 나머지를 구하시오.', 'div']],
    make: diagMake([
      ['곱셈', groupMake([mul3xTensGen(false), mul3x2Gen(false)]), 16],
      ['나눗셈', groupMake([divBy2Gen(false, 'tens'), divBy2Gen(false, 'tensone'), divBy2Gen(false, 'q1'), divBy2Gen(false, 'q2')]), 16]
    ])
  });
  add({
    id: 'diag-41-3', tab: 'diag', grade: '4-1', label: '3. 곱셈과 나눗셈', kind: 'diag',
    title: '초4-1 3. 곱셈과 나눗셈', subtitle: '초등4학년 1학기 3. 곱셈과 나눗셈', fixedCount: 20, layout: 'cols1',
    sections: [['다음을 계산하시오.', 'calc']],
    make: diagMake([['', groupMake([mul3xTensGen(false), mul3x2Gen(false), divBy2Gen(false, 'tens'), divBy2Gen(false, 'tensone'), divBy2Gen(false, 'q1'), divBy2Gen(false, 'q2')]), 20]])
  });

  add({
    id: 'diag-42-total', tab: 'diag', grade: '4-2', label: '초4 2학기 전체', kind: 'diag',
    title: '초4-2 전체 진단테스트', subtitle: '초등4학년 2학기 전체', fixedCount: 32, layout: 'cols1',
    sections: [['다음을 계산하시오.', 'calc'], ['다음 물음에 답하시오.', 'q']],
    make: diagMake([
      ['분수', groupMake([oneBy(function (r) { return sameDenomProper('+', r); }), oneBy(function (r) { return sameDenomProper('-', r); }), oneBy(function (r) { return sameDenomMixed('+', true, r); }), oneBy(function (r) { return sameDenomMixed('-', true, r); }), oneBy(naturalMinusMixed)]), 16],
      ['소수', groupMake([oneBy(decPlaceRead), oneBy(decCompare42), oneBy(decRelation42), decAddSubGen('+', 1, 1, false), decAddSubGen('-', 1, 1, false), decAddSubGen('+', 2, 'mix', false), decAddSubGen('-', 2, 'mix', false)]), 16]
    ])
  });
  add({
    id: 'diag-42-1', tab: 'diag', grade: '4-2', label: '1. 분수의 덧셈과 뺄셈', kind: 'diag',
    title: '초4-2 1. 분수의 덧셈과 뺄셈', subtitle: '초등4학년 2학기 1. 분수의 덧셈과 뺄셈', fixedCount: 20, layout: 'cols1',
    sections: [['다음을 계산하시오.', 'calc']],
    make: diagMake([['', groupMake([oneBy(function (r) { return sameDenomProper('+', r); }), oneBy(function (r) { return sameDenomProper('-', r); }), oneBy(function (r) { return sameDenomMixed('+', false, r); }), oneBy(function (r) { return sameDenomMixed('+', true, r); }), oneBy(function (r) { return sameDenomMixed('-', false, r); }), oneBy(function (r) { return sameDenomMixed('-', true, r); }), oneBy(naturalMinusMixed)]), 20]])
  });
  add({
    id: 'diag-42-3', tab: 'diag', grade: '4-2', label: '3. 소수의 덧셈과 뺄셈', kind: 'diag',
    title: '초4-2 3. 소수의 덧셈과 뺄셈', subtitle: '초등4학년 2학기 3. 소수의 덧셈과 뺄셈', fixedCount: 20, layout: 'cols1',
    sections: [['다음을 계산하시오.', 'calc']],
    make: diagMake([['', groupMake([decAddSubGen('+', 1, 1, false), decAddSubGen('-', 1, 1, false), decAddSubGen('+', 2, 'mix', false), decAddSubGen('-', 2, 'mix', false)]), 20]])
  });

  add({
    id: 'diag-51-total', tab: 'diag', grade: '5-1', label: '초5 1학기 전체', kind: 'diag',
    title: '초5-1 전체 진단테스트', subtitle: '초등5학년 1학기 전체', fixedCount: 32, layout: 'cols1',
    sections: [['다음을 계산하시오.', 'calc'], ['다음 물음에 답하시오.', 'q'],
      ['약분하여 기약분수로 나타내거나 통분하시오.', 'q'], ['다음을 계산하시오.', 'calc']],
    make: diagMake([
      ['혼합계산', groupMake(MIX_ALL), 10],
      ['약수와 배수', groupMake([oneBy(divisorsGen), oneBy(multiplesGen), oneBy(commonDivisorsGen), oneBy(gcdGen), oneBy(commonMultiplesGen), oneBy(lcmGen)]), 8],
      ['약분과 통분', groupMake([oneBy(equivFracGen), oneBy(reduceFracGen), oneBy(commonDenomGen), oneBy(fracCompare51)]), 6],
      ['분수의 덧셈과 뺄셈', groupMake([oneBy(fracProperAdd51), oneBy(function (r) { return mixedAdd51(true, r); }), oneBy(fracProperSub51), oneBy(function (r) { return mixedSub51(true, r); })]), 8]
    ])
  });
  add({
    id: 'diag-51-1', tab: 'diag', grade: '5-1', label: '1. 자연수의 혼합계산', kind: 'diag',
    title: '초5-1 1. 자연수의 혼합계산', subtitle: '초등5학년 1학기 1. 자연수의 혼합계산', fixedCount: 20, layout: 'cols1',
    sections: [['다음을 계산하시오.', 'calc']], make: diagMake([['', groupMake(MIX_ALL), 20]])
  });
  add({
    id: 'diag-51-2', tab: 'diag', grade: '5-1', label: '2. 약수와 배수', kind: 'diag',
    title: '초5-1 2. 약수와 배수', subtitle: '초등5학년 1학기 2. 약수와 배수', fixedCount: 20, layout: 'cols1',
    sections: [['다음 물음에 답하시오.', 'q']],
    make: diagMake([['', groupMake([oneBy(divisorsGen), oneBy(multiplesGen), oneBy(commonDivisorsGen), oneBy(gcdGen), oneBy(commonMultiplesGen), oneBy(lcmGen)]), 20]])
  });
  add({
    id: 'diag-51-4', tab: 'diag', grade: '5-1', label: '4. 약분과 통분', kind: 'diag',
    title: '초5-1 4. 약분과 통분', subtitle: '초등5학년 1학기 4. 약분과 통분', fixedCount: 20, layout: 'cols1',
    sections: [['다음 물음에 답하시오.', 'q']],
    make: diagMake([['', groupMake([oneBy(equivFracGen), oneBy(reduceFracGen), oneBy(commonDenomGen), oneBy(fracCompare51)]), 20]])
  });
  add({
    id: 'diag-51-5', tab: 'diag', grade: '5-1', label: '5. 분수의 덧셈과 뺄셈', kind: 'diag',
    title: '초5-1 5. 분수의 덧셈과 뺄셈', subtitle: '초등5학년 1학기 5. 분수의 덧셈과 뺄셈', fixedCount: 20, layout: 'cols1',
    sections: [['다음을 계산하시오.', 'calc']],
    make: diagMake([['', groupMake([oneBy(fracProperAdd51), oneBy(function (r) { return mixedAdd51(false, r); }), oneBy(function (r) { return mixedAdd51(true, r); }), oneBy(fracProperSub51), oneBy(function (r) { return mixedSub51(false, r); }), oneBy(function (r) { return mixedSub51(true, r); })]), 20]])
  });

  add({
    id: 'diag-52-total', tab: 'diag', grade: '5-2', label: '초5 2학기 전체', kind: 'diag',
    title: '초5-2 전체 진단테스트', subtitle: '초등5학년 2학기 전체', fixedCount: 32, layout: 'cols1',
    sections: [['다음 물음에 답하시오.', 'q'], ['다음을 계산하시오.', 'calc'], ['다음을 계산하시오.', 'calc']],
    make: diagMake([
      ['어림하기', groupMake(ROUND_ALL), 9],
      ['분수의 곱셈', groupMake(FRACMUL_ALL), 10],
      ['소수의 곱셈', groupMake([oneBy(fracDecCompare), decMulGen('lt1-nat', false), decMulGen('ge1-nat', false), decMulGen('nat-ge1', false), decMulGen('lt1-lt1', false), decMulGen('ge1-ge1', false), oneBy(decPointGen)]), 13]
    ])
  });
  add({
    id: 'diag-52-1', tab: 'diag', grade: '5-2', label: '1. 수의 범위와 어림하기', kind: 'diag',
    title: '초5-2 1. 수의 범위와 어림하기', subtitle: '초등5학년 2학기 1. 수의 범위와 어림하기', fixedCount: 20, layout: 'cols1',
    sections: [['다음 물음에 답하시오.', 'q']],
    make: diagMake([['', groupMake(ROUND_ALL.concat([roundIntGen('floor', 10), roundIntGen('ceil', 100), roundDecGen('round', 2)])), 20]])
  });
  add({
    id: 'diag-52-2', tab: 'diag', grade: '5-2', label: '2. 분수의 곱셈', kind: 'diag',
    title: '초5-2 2. 분수의 곱셈', subtitle: '초등5학년 2학기 2. 분수의 곱셈', fixedCount: 20, layout: 'cols1',
    sections: [['다음을 계산하시오.', 'calc']], make: diagMake([['', groupMake(FRACMUL_ALL), 20]])
  });
  add({
    id: 'diag-52-4', tab: 'diag', grade: '5-2', label: '4. 소수의 곱셈', kind: 'diag',
    title: '초5-2 4. 소수의 곱셈', subtitle: '초등5학년 2학기 4. 소수의 곱셈', fixedCount: 20, layout: 'cols1',
    sections: [['다음을 계산하시오.', 'calc']],
    make: diagMake([['', groupMake([oneBy(fracDecCompare), decMulGen('lt1-nat', false), decMulGen('ge1-nat', false), decMulGen('nat-ge1', false), decMulGen('lt1-lt1', false), decMulGen('ge1-ge1', false), oneBy(decPointGen)]), 20]])
  });

  /* 긴 문장형·식 문제는 한 줄에 하나씩 놓는다 */
  var COLS1_IDS = ['m51a-', 'area-m51a-', 'm51b-', 'm51d-', 'm52a-', 'm52x-',
    'area-m52a-', 'area-m52x-', 'area-mix51-all', 'area-round-all', 'area-round-dec-all'];
  MENU.forEach(function (m) {
    for (var i = 0; i < COLS1_IDS.length; i++) {
      if (m.id.indexOf(COLS1_IDS[i]) === 0) { m.layout = 'cols1'; break; }
    }
  });

  /* ================= 실행 ================= */
  var BY_ID = {};
  MENU.forEach(function (m) { BY_ID[m.id] = m; });

  function menuFor(tab) {
    var out = [];
    MENU.forEach(function (m) { if (m.tab === tab) out.push(m); });
    return out;
  }

  /* 같은 문제지 안에서 같은 문제가 두 번 나오지 않게 한다 */
  function uniqueList(def, rng, n) {
    var out = [], seen = {}, guard = 0;
    while (out.length < n && guard++ < n * 80) {
      var batch = def.make(rng, 1);
      if (!batch || !batch.length) continue;
      var p = batch[0];
      var key = JSON.stringify(p.tokens);
      if (seen[key]) continue;
      seen[key] = 1;
      out.push(p);
    }
    return out;
  }

  function generate(typeId, sheetNo, count) {
    var picked = BY_ID[typeId];
    if (!picked) throw new Error('알 수 없는 유형: ' + typeId);
    var def = picked.genId ? BY_ID[picked.genId] : picked;
    if (!def || !def.make) throw new Error('생성기 없음: ' + typeId);
    var rng = new RNG(hash32(sheetNo + '|' + def.id));
    var n = def.fixedCount || count || def.defaultCount || 10;
    var kind = def.kind || 'list';
    var problems;
    if (kind === 'list') problems = uniqueList(def, rng, n);
    else problems = def.make(rng, n);
    for (var i = 0; i < problems.length; i++) problems[i].n = i + 1;
    return {
      typeId: def.id,
      menuId: picked.id,
      sheetNo: sheetNo,
      count: n,
      kind: def.kind || 'list',
      title: picked.title,
      subtitle: picked.subtitle || picked.label,
      sections: def.sections || null,
      layout: def.layout || (def.kind === 'diag' ? 'cols1' : null),
      problems: problems
    };
  }

  return {
    menu: MENU,
    menuFor: menuFor,
    byId: BY_ID,
    generate: generate,
    rng: function (seed) { return new RNG(hash32(seed)); },
    helpers: { angleOf: angleOf, angleClass: angleClass, carriesOf: carriesOf, borrowsOf: borrowsOf }
  };
})();
if (typeof module !== 'undefined') module.exports = MathGen;
