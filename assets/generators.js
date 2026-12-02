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
    return function (rng, count) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var f = rng.pick(list);
        var p = f(rng, 1)[0];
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
