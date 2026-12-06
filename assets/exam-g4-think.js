/* exam-g4-think.js — 초4 12월 사고력 확장 세트(exam-4-12)의 문제 생성기 25종
   잠수네 초등4 심화 시험지 2회분 50문항의 발상(조건을 만족하는 수, 약속된 연산,
   복면산, 디지털 숫자 돌리기, 겹친 각도, 그래프 역추론, 수 카드·분수 카드,
   수열과 규칙, 경우의 수)을 초4 2학기 마무리 단원에 맞추어 다시 짠 것이다.
   한 시험지 안에서 같은 유형이 두 번 나오지 않게 25종을 각각 한 번씩만 쓴다. */
(function () {
  'use strict';
  if (typeof Exam === 'undefined' || typeof Fig === 'undefined') return;
  var T = Exam.T, FR = Exam.FR, MX = Exam.MX, BX = Exam.BX, FIG = Exam.FIG;
  var mc = Exam.mc, mcNum = Exam.mcNum, def = Exam.def;

  function fig(s) { return s ? [FIG(s)] : []; }
  function br() { return { k: 'br' }; }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function svg(w, h, inner, cls) { return Fig.wrap(w, h, inner, cls); }
  function tx(x, y, s, cls, anchor) {
    return '<text class="' + (cls || 'fg-note') + '" x="' + (Math.round(x * 10) / 10) + '" y="' +
      (Math.round(y * 10) / 10) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' +
      Fig.esc(s) + '</text>';
  }
  function line(x1, y1, x2, y2, cls) {
    return '<line class="' + (cls || 'fg-line') + '" x1="' + (Math.round(x1 * 10) / 10) + '" y1="' +
      (Math.round(y1 * 10) / 10) + '" x2="' + (Math.round(x2 * 10) / 10) + '" y2="' +
      (Math.round(y2 * 10) / 10) + '"/>';
  }
  function rect(x, y, w, h, cls, rx) {
    return '<rect class="' + cls + '" x="' + (Math.round(x * 10) / 10) + '" y="' +
      (Math.round(y * 10) / 10) + '" width="' + (Math.round(w * 10) / 10) + '" height="' +
      (Math.round(h * 10) / 10) + '"' + (rx ? ' rx="' + rx + '"' : '') + '/>';
  }
  /* 숫자를 읽었을 때의 조사 (0·1·3·6·7·8 은 받침이 있다) */
  function josaNum(n, withB, noB) {
    var d = Math.abs(Math.round(n)) % 10;
    return [0, 1, 3, 6, 7, 8].indexOf(d) >= 0 ? withB : noB;
  }
  function josaRo(n) {
    var d = Math.abs(Math.round(n)) % 10;
    return (d === 0 || d === 3 || d === 6) ? '으로' : '로';
  }
  function hasBatchim(s) {
    var str = String(s), c = str.charCodeAt(str.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }

  /* ================================================================
     그림 도우미
     ================================================================ */

  /* 일곱 살 디지털 숫자 */
  var SEG = {
    '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
    '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abfgcd'
  };
  function sevenSeg(str) {
    var W = 24, H = 42, t = 3.4, m = 3, gap = 6;
    var n = String(str).length, w = n * W + (n - 1) * gap + m * 2, h = H + m * 2;
    var s = '';
    var hw = W - 2 * m - 2 * t;
    var vh = (H - t) / 2 - m - t;
    for (var i = 0; i < n; i++) {
      var ox = m + i * (W + gap), oy = m, ch = String(str).charAt(i);
      var on = SEG[ch] || '';
      s += rect(ox - m, oy - m, W, H, 'fg-cell', 3);
      var segs = {
        a: [ox + m + t, oy + m, hw, t],
        g: [ox + m + t, oy + (H - t) / 2, hw, t],
        d: [ox + m + t, oy + H - m - t, hw, t],
        f: [ox + m, oy + m + t, t, vh],
        b: [ox + W - m - t, oy + m + t, t, vh],
        e: [ox + m, oy + (H + t) / 2, t, vh],
        c: [ox + W - m - t, oy + (H + t) / 2, t, vh]
      };
      for (var k = 0; k < on.length; k++) {
        var r = segs[on.charAt(k)];
        if (r) s += rect(r[0], r[1], r[2], r[3], 'fg-seg7', 0.8);
      }
    }
    return svg(w, h, s, 'fig-digital');
  }

  /* 세로셈(복면산): rows = [{t:'306', op:'×', rule:false}] — 오른쪽을 맞춰 그린다 */
  function cipherGrid(rows) {
    var CW = 10.5, CH = 20, RULE = 9, pad = 7;
    var maxLen = 0;
    rows.forEach(function (r) { if (r.t.length > maxLen) maxLen = r.t.length; });
    var W = pad * 2 + (maxLen + 1) * CW;
    var H = pad * 2;
    rows.forEach(function (r) { H += r.rule ? RULE : CH; });
    var s = '', y = pad;
    rows.forEach(function (r) {
      if (r.rule) {
        s += line(pad, y + 2, W - pad, y + 2, 'fg-rule');
        y += RULE;
        return;
      }
      var startX = pad + CW + (maxLen - r.t.length) * CW;
      for (var k = 0; k < r.t.length; k++) {
        s += tx(startX + k * CW + CW / 2, y + 15, r.t.charAt(k), 'fg-cipher', 'middle');
      }
      if (r.op) s += tx(startX - CW / 2 - 2, y + 15, r.op, 'fg-note', 'middle');
      y += CH;
    });
    return svg(W, H, s, 'fig-cipher');
  }

  /* 달력: first = 1일의 요일(0=일), days = 그 달 날수, 색칠할 2×2 칸 (r0, c0) */
  function calendarFig(first, days, r0, c0) {
    var cw = 33, ch = 23, pad = 8, head = 16;
    var W = pad * 2 + cw * 7, H = pad * 2 + head + ch * 6;
    var s = '', dn = ['일', '월', '화', '수', '목', '금', '토'];
    for (var d = 0; d < 7; d++) s += tx(pad + cw * d + cw / 2, pad + 12, dn[d], 'fg-lab', 'middle');
    for (var i = 0; i < 42; i++) {
      var r = Math.floor(i / 7), c = i % 7;
      var x = pad + c * cw, y = pad + head + r * ch;
      s += rect(x, y, cw, ch, 'fg-cell');
    }
    for (var j = 0; j < 4; j++) {
      var pr = r0 + Math.floor(j / 2), pc = c0 + (j % 2);
      s += rect(pad + pc * cw + 1, pad + head + pr * ch + 1, cw - 2, ch - 2, 'fg-fill-sq');
    }
    for (var m = 0; m < 42; m++) {
      var num = m - first + 1;
      if (num < 1 || num > days) continue;
      var rr = Math.floor(m / 7), cc = m % 7;
      s += tx(pad + cc * cw + cw / 2, pad + head + rr * ch + 16, String(num), 'fg-note', 'middle');
    }
    return svg(W, H, s, 'fig-cal');
  }

  /* 막대그래프 (한 칸을 '?'로 비워 둘 수 있다) */
  function barFig(labels, values, o) {
    o = o || {};
    var W = 322, L = 34, R = 10, T = 22, B = 30;
    var H = o.height || 168;
    var maxV = Math.max.apply(null, values.concat([1]));
    var step = o.step || (maxV <= 10 ? 1 : maxV <= 20 ? 2 : maxV <= 40 ? 4 : maxV <= 100 ? 10 : 20);
    var top = Math.ceil(maxV / step) * step;
    var pw = W - L - R, ph = H - T - B;
    var s = '';
    if (o.title) s += tx(W / 2, 13, o.title, 'fg-title', 'middle');
    for (var v = 0; v <= top; v += step) {
      var y = T + ph - (v / top) * ph;
      s += line(L, y, W - R, y, 'fg-grid');
      s += tx(L - 4, y + 3.5, String(v), 'fg-tick', 'end');
    }
    var n = labels.length, slot = pw / n, bw = Math.min(30, slot * 0.56);
    for (var i = 0; i < n; i++) {
      var cx = L + slot * i + slot / 2;
      if (i === o.missing) {
        s += rect(cx - bw / 2, T + 4, bw, ph - 4, 'fg-dashbox');
        s += tx(cx, T + ph / 2, '?', 'fg-q', 'middle');
      } else {
        var bh = (values[i] / top) * ph;
        s += rect(cx - bw / 2, T + ph - bh, bw, bh, 'fg-bar', 2);
      }
      s += tx(cx, H - 8, labels[i], 'fg-lab', 'middle');
    }
    s += line(L, T, L, T + ph, 'fg-axis');
    s += line(L, T + ph, W - R, T + ph, 'fg-axis');
    if (o.unit) s += tx(L - 26, T - 6, '(' + o.unit + ')', 'fg-unit');
    return svg(W, H, s, 'fig-bar');
  }

  /* 꺾은선그래프 (한 점을 비울 수 있다) */
  function lineFig(labels, values, o) {
    o = o || {};
    var W = 322, L = 34, R = 12, T = 22, B = 30, H = 176;
    var maxV = Math.max.apply(null, values.concat([1]));
    var step = o.step || (maxV <= 10 ? 1 : maxV <= 20 ? 2 : maxV <= 60 ? 10 : 20);
    var top = Math.ceil(maxV / step) * step;
    var pw = W - L - R, ph = H - T - B;
    var s = '';
    if (o.title) s += tx(W / 2, 13, o.title, 'fg-title', 'middle');
    for (var v = 0; v <= top; v += step) {
      var y = T + ph - (v / top) * ph;
      s += line(L, y, W - R, y, 'fg-grid');
      s += tx(L - 4, y + 3.5, String(v), 'fg-tick', 'end');
    }
    var n = labels.length, slot = pw / n;
    function px(i) { return L + slot * i + slot / 2; }
    function py(i) { return T + ph - (values[i] / top) * ph; }
    for (var i = 0; i < n - 1; i++) {
      if (i === o.missing || i + 1 === o.missing) continue;
      s += line(px(i), py(i), px(i + 1), py(i + 1), 'fg-line');
    }
    for (var j = 0; j < n; j++) {
      if (j === o.missing) {
        s += line(px(j), T + 6, px(j), T + ph, 'fg-dash');
        s += tx(px(j), T + 15, '?', 'fg-q', 'middle');
      } else {
        s += '<circle class="fg-dot2" cx="' + px(j) + '" cy="' + py(j) + '" r="3"/>';
        if (o.showValues) s += tx(px(j), py(j) - 9, String(values[j]), 'fg-tick', 'middle');
      }
      s += tx(px(j), H - 8, labels[j], 'fg-lab', 'middle');
    }
    s += line(L, T, L, T + ph, 'fg-axis');
    s += line(L, T + ph, W - R, T + ph, 'fg-axis');
    if (o.unit) s += tx(L - 24, T - 6, '(' + o.unit + ')', 'fg-unit');
    return svg(W, H, s, 'fig-line');
  }

  /* 정다각형과 한 꼭짓점에서 그은 대각선 */
  function polyDiagFig(n) {
    var R = 62, pad = 18, cx = 100, cy = 92;
    var W = 200, H = 184, pts = [];
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
    }
    var s = '';
    for (var k = 2; k <= n - 2; k++) {
      s += line(pts[0][0], pts[0][1], pts[k][0], pts[k][1], 'fg-dash');
    }
    s += '<polygon class="fg-line" points="' + pts.map(function (p) {
      return (Math.round(p[0] * 10) / 10) + ',' + (Math.round(p[1] * 10) / 10);
    }).join(' ') + '"/>';
    s += '<circle class="fg-dot2" cx="' + pts[0][0].toFixed(1) + '" cy="' + pts[0][1].toFixed(1) + '" r="3"/>';
    return svg(W, H, s, 'fig-poly');
  }

  /* 평행사변형 (둘레와 한 변) */
  function paraSideFig(per, a) {
    var bx = 46, by = 100, bw = 112, sl = 58;
    var ax = bx + sl * Math.cos(1.0), ay = by - sl * Math.sin(1.0);
    var s = '<polygon class="fg-line" points="' + bx + ',' + by + ' ' + (bx + bw) + ',' + by + ' ' +
      (Math.round(bx + bw + sl * Math.cos(1.0)) * 1) + ',' + Math.round(ay) + ' ' +
      Math.round(ax) + ',' + Math.round(ay) + '"/>';
    s += tx(bx + bw / 2, by + 15, a + 'cm', 'fg-note', 'middle');
    s += tx(Math.round(ax) - 16, Math.round((ay + by) / 2), '?cm', 'fg-q', 'middle');
    s += tx(112, 126, '둘레 ' + per + 'cm', 'fg-note', 'middle');
    return svg(226, 138, s, 'fig-quad');
  }

  /* 숫자 카드 */
  function cardsFig(cards) {
    var cw = 38, ch = 50, gap = 8, pad = 8;
    var W = pad * 2 + cards.length * cw + (cards.length - 1) * gap, H = ch + pad * 2;
    var s = '';
    for (var i = 0; i < cards.length; i++) {
      var x = pad + i * (cw + gap);
      s += rect(x, pad, cw, ch, 'fg-card', 5);
      s += tx(x + cw / 2, pad + ch / 2 + 8, String(cards[i]), 'fg-cardnum', 'middle');
    }
    return svg(W, H, s, 'fig-cards');
  }

  /* 분수 카드 */
  function fracCardsFig(cards) {
    var cw = 58, ch = 64, gap = 7, pad = 8;
    var W = pad * 2 + cards.length * cw + (cards.length - 1) * gap, H = ch + pad * 2;
    var s = '';
    for (var i = 0; i < cards.length; i++) {
      var x = pad + i * (cw + gap), y = pad;
      s += rect(x, y, cw, ch, 'fg-card', 5);
      var c = cards[i];
      var fx = x + (c.w ? cw * 0.66 : cw * 0.5);
      if (c.w) s += tx(x + 12, y + ch / 2 + 6, String(c.w), 'fg-cardnum', 'middle');
      s += tx(fx, y + 26, String(c.n), 'fg-cardnum', 'middle');
      s += line(fx - 10, y + 31, fx + 10, y + 31, 'fg-rule2');
      s += tx(fx, y + 50, String(c.d), 'fg-cardnum', 'middle');
    }
    return svg(W, H, s, 'fig-fcards');
  }

  /* 삼각형과 한 외각 */
  function triExtFig(ext, inner) {
    var A = [96, 24], B = [24, 112], C = [148, 112], D = [214, 112];
    var s = '';
    s += '<polygon class="fg-line" points="' + A[0] + ',' + A[1] + ' ' + B[0] + ',' + B[1] + ' ' + C[0] + ',' + C[1] + '"/>';
    s += line(C[0], C[1], D[0], D[1]);
    /* C 에서 본 외각: CD(오른쪽)와 CA 사이 */
    var ang = Math.atan2(A[1] - C[1], A[0] - C[0]);
    var R = 40;
    var ex = C[0] + Math.cos(ang) * R, ey = C[1] + Math.sin(ang) * R;
    s += '<path class="fg-arc" d="M' + (C[0] + R) + ',' + C[1] + ' A' + R + ',' + R + ' 0 0 0 ' +
      (Math.round(ex * 10) / 10) + ',' + (Math.round(ey * 10) / 10) + '"/>';
    s += tx(C[0] + R + 6, C[1] - R + 6, ext + '°', 'fg-angle', 'start');
    /* B 의 내각 */
    s += '<path class="fg-arc" d="M' + (B[0] + 30) + ',' + B[1] + ' A 30,30 0 0 0 ' +
      (B[0] + 30 * Math.cos(0.9)) + ',' + (B[1] - 30 * Math.sin(0.9)) + '"/>';
    s += tx(B[0] + 30, B[1] - 8, inner + '°', 'fg-angle', 'start');
    s += tx(A[0] + 2, A[1] + 40, '?', 'fg-q', 'middle');
    return svg(226, 128, s, 'fig-tri');
  }

  /* 평행사변형 (한 각 a) — 이웃한 각에 ? */
  function paraFig(a) {
    var bx = 44, by = 102, bw = 118, sl = 62;
    var ax = bx + sl * Math.cos(a * Math.PI / 180);
    var ay = by - sl * Math.sin(a * Math.PI / 180);
    var tx2 = bx + bw + (ax - bx);
    var s = '';
    s += '<polygon class="fg-line" points="' + bx + ',' + by + ' ' + (bx + bw) + ',' + by + ' ' +
      (Math.round(tx2 * 10) / 10) + ',' + (Math.round(ay * 10) / 10) + ' ' +
      (Math.round(ax * 10) / 10) + ',' + (Math.round(ay * 10) / 10) + '"/>';
    s += '<path class="fg-arc" d="M' + (bx + 30) + ',' + by + ' A 30,30 0 0 0 ' +
      (Math.round((bx + 30 * Math.cos(a * Math.PI / 180)) * 10) / 10) + ',' +
      (Math.round((by - 30 * Math.sin(a * Math.PI / 180)) * 10) / 10) + '"/>';
    s += tx(bx + 34, by - 10, a + '°', 'fg-angle', 'start');
    s += tx(bx + bw - 18, by - 8, '?', 'fg-q', 'middle');
    return svg(232, 124, s, 'fig-quad');
  }

  /* 겹쳐 이은 종이 띠 */
  function stripFig(L, n, x, total) {
    var span = n * L - (n - 1) * x;
    var k = 255 / span;
    var w = L * k, ov = x * k, pad = 12, rowH = 38, bh = 22;
    var W = pad * 2 + (n - 1) * (w - ov) + w;
    var H = pad + n * rowH + 16;
    var s = '';
    for (var i = 0; i < n; i++) {
      var sx = pad + i * (w - ov), sy = pad + i * rowH;
      s += rect(sx, sy, w, bh, 'fg-strip', 2);
      s += tx(sx + w - 12, sy + 15, L + 'cm', 'fg-note', 'end');
      if (i > 0) {
        s += rect(sx, sy, ov, bh, 'fg-overlap', 2);
        s += tx(sx + ov / 2, sy + bh + 12, '?', 'fg-q', 'middle');
      }
    }
    s += tx(W / 2, H - 2, '전체 ' + total + 'cm', 'fg-note', 'middle');
    return svg(W, H, s, 'fig-strips');
  }

  /* 정삼각형 격자 */
  function triGridFig(n) {
    var S = 34, Hh = S * Math.sqrt(3) / 2, pad = 12;
    var W = (n + 1) * S + pad * 2, H = n * Hh + pad * 2;
    function px(r, j) { return [pad + j * S + r * S / 2, pad + (n - r) * Hh]; }
    var s = '';
    for (var r = 0; r <= n; r++) {
      for (var j = 0; j <= n - r; j++) {
        var p = px(r, j);
        if (j < n - r) { var q = px(r, j + 1); s += line(p[0], p[1], q[0], q[1]); }
        if (r < n && j <= n - r - 1) { var q1 = px(r + 1, j); s += line(p[0], p[1], q1[0], q1[1]); }
        if (r < n && j > 0 && j - 1 <= n - r - 1) {
          var q2 = px(r + 1, j - 1); s += line(p[0], p[1], q2[0], q2[1]);
        }
      }
    }
    return svg(W, H, s, 'fig-trigrid');
  }

  /* ================================================================
     1. 0~9 중 □에 공통으로 들어갈 수 있는 숫자들의 합 (3점)
     ================================================================ */
  def('g4digitCondition', function (rng) {
    var pre = String(rng.int(11, 88));
    var suf = String(rng.int(1000, 9999));
    var lo = rng.int(1, 4), hi = rng.int(lo + 1, 7);
    var sum = 0, list = [];
    for (var d = lo; d <= hi; d++) { sum += d; list.push(d); }
    var nLo = pre + (lo - 1) + suf, nHi = pre + (hi + 1) + suf;
    var stem = ['0부터 9까지의 숫자 중에서 ', BX('dig'), ' 안에 공통으로 들어갈 수 있는 숫자들의 합은 얼마입니까?', br(),
      '• ', T(pre), BX('dig'), T(suf + ' > ' + nLo), br(),
      '• ', T(pre), BX('dig'), T(suf + ' < ' + nHi)];
    return mcNum(rng, stem, [], sum, '', [sum + 1, sum - 1, lo + hi, sum + hi, hi, lo],
      '□에 0부터 9까지 차례로 넣어 보면 ' + list.join(', ') + '일 때 두 조건을 모두 만족하므로 합은 ' +
      list.join(' + ') + ' = ' + sum + '입니다.');
  });

  /* ================================================================
     2. 약속된 연산 { } [ ] 의 역산 (3점)
     ================================================================ */
  def('g4promiseOp', function (rng) {
    function v1(n) { return Math.floor(n / 4) + Math.floor(n / 3); }
    function v2(n) { return (n % 4) + (n % 3); }
    var A = 0, cand = [], a1 = 0, a2 = 0;
    for (var t = 0; t < 80; t++) {
      A = rng.int(13, 96);
      if (A === 38) continue;
      a1 = v1(A); a2 = v2(A);
      cand = [];
      for (var n = 10; n <= 99; n++) if (v1(n) === a1 && v2(n) === a2) cand.push(n);
      if (cand.indexOf(38) < 0 && cand.length > 0) break;
    }
    if (!cand.length || cand.indexOf(38) >= 0) { a1 = v1(47); a2 = v2(47); cand = [47]; }
    var big = rng.next() < 0.5;
    var ans = big ? cand[cand.length - 1] : cand[0];
    var ask = cand.length === 1 ? '두 자리 수 A를 구하시오.'
      : '두 자리 수 A 중 가장 ' + (big ? '큰' : '작은') + ' 수를 구하시오.';
    var stem = ['{ }는 { } 안의 수를 4로 나눈 몫과 3으로 나눈 몫의 합을 나타내고, [ ]는 [ ] 안의 수를 4로 나눈 나머지와 3으로 나눈 나머지의 합을 나타냅니다.',
      br(), '예를 들어 {38} = 9 + 12 = 21, [38] = 2 + 2 = 4입니다.', br(),
      '{A} = ' + a1 + ', [A] = ' + a2 + '인 ' + ask];
    var show = cand.slice(0, 5).join(', ') + (cand.length > 5 ? ' …' : '');
    return mcNum(rng, stem, [], ans, '', [ans + (big ? -1 : 1), ans + 4, ans - 4, ans + 8],
      '{A}와 [A]를 차례로 살펴보면 조건을 만족하는 수는 ' + show + '이고, ' +
      (cand.length === 1 ? 'A는 ' + ans + '입니다.'
        : '그중 가장 ' + (big ? '큰' : '작은') + ' 수는 ' + ans + '입니다.'));
  });

  /* ================================================================
     3. 몫과 나머지가 같은 두 자리 수 (3점)
     ================================================================ */
  def('g4sameQuotient', function (rng) {
    var d = rng.int(5, 9), list = [];
    for (var q = 1; q < d; q++) {
      var n = q * (d + 1);
      if (n >= 10 && n <= 99) list.push(n);
    }
    var sum = list.reduce(function (a, b) { return a + b; }, 0);
    var stem = ['어떤 수를 ' + d + josaRo(d) + ' 나누었을 때 몫과 나머지가 같습니다. 이렇게 되는 두 자리 수를 모두 더하면 얼마입니까?'];
    return mcNum(rng, stem, [], sum, '', [sum + d, sum - d, sum + list[0], list[list.length - 1]],
      '몫과 나머지가 같으므로 몫을 q라고 하면 수는 ' + d + ' × q + q = ' + (d + 1) + ' × q입니다. 두 자리 수는 ' +
      list.join(', ') + '이므로 합은 ' + sum + '입니다.');
  });

  /* ================================================================
     4. 잘못 계산한 식에서 바른 답 (3점)
     ================================================================ */
  def('g4reverseCalc', function (rng) {
    var x = rng.int(2, 9), a = rng.int(2, 9), b = rng.int(2, 9);
    while (a === b) b = rng.int(2, 9);
    var M = x * b + a;             /* 잘못한 계산: ×b 하고 +a */
    var right = (x + a) * b;       /* 바른 계산: +a 하고 ×b */
    var stem = ['어떤 수에 ' + a + josaNum(a, '을', '를') + ' 더한 다음 ' + b + josaNum(b, '을', '를') +
      ' 곱해야 할 것을 잘못하여 어떤 수에 ' + b + josaNum(b, '을', '를') + ' 곱한 다음 ' + a +
      josaNum(a, '을', '를') + ' 더했더니 ' + M + josaNum(M, '이', '가') + ' 되었습니다. 바르게 계산한 답을 구하시오.'];
    return mcNum(rng, stem, [], right, '', [M, x, (x + b) * a, right + b, (x * a + b)],
      '잘못한 식에서 어떤 수는 (' + M + ' − ' + a + ') ÷ ' + b + ' = ' + x + '입니다. 바르게 계산하면 (' +
      x + ' + ' + a + ') × ' + b + ' = ' + right + '입니다.');
  });

  /* ================================================================
     5. 달력에서 네 수의 합 (3점)
     ================================================================ */
  def('g4calendarBlock', function (rng) {
    var days = rng.pick([30, 31]);
    var first = rng.int(0, 6), r0 = 0, c0 = 0, n0 = 0, ok = false;
    for (var t = 0; t < 40 && !ok; t++) {
      r0 = rng.int(0, 3); c0 = rng.int(0, 5);
      first = rng.int(0, 6);
      n0 = 1 + (r0 * 7 + c0) - first;
      if (n0 >= 1 && n0 + 8 <= days) ok = true;
    }
    if (!ok) { first = 0; r0 = 2; c0 = 0; n0 = 15; }
    var sum = 4 * n0 + 16;
    var biggest = rng.next() < 0.5;
    var ans = biggest ? n0 + 8 : n0;
    var stem = ['어떤 달의 달력에서 색칠한 네 수의 합은 ' + sum + '입니다. 이 네 수 중 가장 ' +
      (biggest ? '큰' : '작은') + ' 수는 얼마입니까?'];
    return mcNum(rng, stem, fig(calendarFig(first, days, r0, c0)), ans, '',
      [biggest ? n0 : n0 + 8, n0 + 4, n0 + 7, sum - n0, n0 + 16],
      '달력에서 네 수는 작은 수부터 n, n+1, n+7, n+8이므로 합은 4n+16=' + sum + '이고 n=' + n0 +
      '입니다. 가장 ' + (biggest ? '큰 수는 ' + (n0 + 8) : '작은 수는 ' + n0) + '입니다.');
  });

  /* ================================================================
     6. 시침과 분침이 이루는 각 (4점)
     ================================================================ */
  def('g4clockAngle', function (rng) {
    var h = 1, m = 0, hAng = 0, mAng = 0, diff = 0, small = 0, t = 0;
    do {
      h = rng.int(1, 12); m = rng.pick([0, 10, 20, 30, 40, 50]);
      hAng = (h % 12) * 30 + m * 0.5; mAng = m * 6;
      diff = Math.abs(hAng - mAng);
      small = diff > 180 ? 360 - diff : diff;
      t++;
    } while (t < 40 && (small < 25 || small > 155));
    var stem = ['시계가 ' + h + '시' + (m ? ' ' + m + '분' : '') +
      '을 가리킬 때, 긴바늘과 짧은바늘이 이루는 작은 각은 몇 도입니까?'];
    return mcNum(rng, stem, fig(Fig.clock(h, m)), small, '도',
      [diff > 180 ? diff : 360 - diff, 30, small + 30, Math.abs(hAng - mAng) + 10],
      '짧은바늘은 ' + hAng + '°, 긴바늘은 ' + mAng + '°를 가리키므로 두 각의 차는 ' + diff +
      '°이고 작은 각은 ' + small + '°입니다.');
  });

  /* ================================================================
     7. 디지털 숫자를 180° 돌리기 (4점)
     ================================================================ */
  def('g4digitalRead', function (rng) {
    var MAP = { '0': '0', '1': '1', '2': '2', '5': '5', '6': '9', '8': '8', '9': '6' };
    var MIRROR = { '0': '0', '1': '1', '2': '5', '5': '2', '6': '9', '8': '8', '9': '6' };
    var pool = ['1', '2', '5', '6', '8', '9'];
    var num = '', correct = '', guard = 0;
    while (guard++ < 60) {
      var ds = [rng.int(0, 5), rng.int(0, 5), rng.int(0, 5)];
      num = ds.map(function (i) { return pool[i]; }).join('');
      correct = num.split('').reverse().map(function (c) { return MAP[c]; }).join('');
      if (correct === num) continue;          /* 180° 돌려도 그대로인 수는 피한다 */
      if (correct.charAt(0) === '0') continue;
      break;
    }
    if (!correct || correct === num) { num = '269'; correct = '692'; }
    var same = num.split('').map(function (c) { return MAP[c]; }).join('');
    var upside = num.split('').reverse().join('');
    var flip = num.split('').reverse().map(function (c) { return MIRROR[c]; }).join('');
    var mirror = num.split('').map(function (c) { return MIRROR[c]; }).join('');
    var wrongs = [];
    function add(w) {
      if (!w || w === correct || wrongs.indexOf(w) >= 0) return;
      if (!/^[0-9]{3}$/.test(w)) return;
      wrongs.push(w);
    }
    add(same); add(upside); add(flip); add(mirror);
    add(correct.charAt(2) + correct.charAt(1) + correct.charAt(0));
    add(correct.charAt(0) + correct.charAt(2) + correct.charAt(1));
    add(correct.charAt(1) + correct.charAt(0) + correct.charAt(2));
    var base = Number(correct);
    [100, -100, 10, -10, 1, -1, 11, -11, 40, -40].forEach(function (d) {
      if (wrongs.length < 6 && base + d >= 100 && base + d <= 999) add(String(base + d));
    });
    var stem = ['다음 수를 시계 방향으로 180°만큼 돌리면 어떤 수가 됩니까?'];
    return mc(rng, {
      stem: stem, figs: fig(sevenSeg(num)),
      correct: correct + '',
      wrongs: wrongs,
      expl: '180° 돌리면 마지막 자리부터 거꾸로 읽고 6은 9로, 9는 6으로 바뀝니다. ' + num +
        josaNum(num, '을', '를') + ' 돌리면 ' + correct + josaNum(correct, '이', '가') + ' 됩니다.'
    });
  });

  /* ================================================================
     8. 삼각형의 외각 (4점)
     ================================================================ */
  def('g4triangleExterior', function (rng) {
    var ext = rng.int(100, 140);
    var inA = rng.int(28, ext - 28);
    var ans = ext - inA;
    var stem = ['삼각형에서 한 변을 늘여 만든 외각의 크기가 ' + ext + '°이고, 이웃하지 않은 한 내각의 크기가 ' +
      inA + '°입니다. 나머지 한 내각의 크기는 몇 도입니까?'];
    return mcNum(rng, stem, fig(triExtFig(ext, inA)), ans, '도',
      [180 - ext, ext + inA, 180 - inA, ans + 10],
      '삼각형의 한 외각은 이웃하지 않은 두 내각의 크기의 합과 같으므로 ' + ext + ' − ' + inA + ' = ' +
      ans + '°입니다.');
  });

  /* ================================================================
     9. 사각형의 성질(각·둘레) (4점)
     ================================================================ */
  def('g4quadProp', function (rng) {
    if (rng.next() < 0.55) {
      var a = rng.pick([52, 58, 64, 68, 72, 76, 108, 112, 116, 124]);
      var ans = 180 - a;
      var stem = ['평행사변형에서 한 각의 크기가 ' + a + '°입니다. 이 각과 이웃한 각의 크기는 몇 도입니까?'];
      return mcNum(rng, stem, fig(paraFig(a)), ans, '도', [a, 360 - a, ans + 10, 90],
        '평행사변형에서 한 변의 양 끝 각의 크기의 합은 180°이므로 180 − ' + a + ' = ' + ans + '°입니다.');
    }
    var a = rng.int(9, 15), b = rng.int(5, 12);
    if (b === a) b = a + 2;
    var per = 2 * (a + b);
    var stem = ['평행사변형의 둘레가 ' + per + 'cm이고 한 변의 길이가 ' + a + 'cm입니다. 이 변과 이웃한 변의 길이는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(paraSideFig(per, a)), b, 'cm', [per / 2 - a + a, per - a, a + 2, per / 2],
      '평행사변형은 마주 보는 두 변의 길이가 같으므로 이웃한 두 변의 길이의 합은 ' + per +
      ' ÷ 2 = ' + (per / 2) + 'cm입니다. ' + (per / 2) + ' − ' + a + ' = ' + b + 'cm입니다.');
  });

  /* ================================================================
     10. 겹쳐 이은 종이 띠 (4점)
     ================================================================ */
  def('g4stripOverlap', function (rng) {
    var L = rng.pick([18, 21, 24, 27, 30]);
    var n = rng.pick([2, 3]);
    var x = rng.int(3, 9);
    var total = n * L - (n - 1) * x;
    var stem = ['길이가 ' + L + 'cm인 종이 띠 ' + n + '장을 그림과 같이 똑같은 길이만큼 겹쳐 이었더니 전체 길이가 ' +
      total + 'cm가 되었습니다. 한 곳에서 겹친 부분의 길이는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(stripFig(L, n, x, total)), x, 'cm',
      [n * L - total, total - (n - 1) * L, L - x, (L * n - total) * 2],
      '겹치지 않게 이으면 ' + L + ' × ' + n + ' = ' + (L * n) + 'cm이고, 줄어든 ' + (L * n - total) +
      'cm가 겹친 부분 ' + (n - 1) + '곳의 길이이므로 한 곳은 ' + x + 'cm입니다.');
  });

  /* ================================================================
     11. 성냥개비로 만든 도형의 수 (4점)
     ================================================================ */
  def('g4matchPattern', function (rng) {
    var k = rng.int(6, 15);
    var ans = 3 * k + 1;
    function squares(num) {
      var s = '', u = 22, pad = 10;
      for (var i = 0; i < num; i++) s += rect(pad + i * u, pad + 6, u, u, 'fg-line2');
      return svg(pad * 2 + num * u, u + pad * 2 + 4, s, 'fig-match');
    }
    var stem = ['성냥개비로 정사각형을 그림과 같이 한 줄로 이어 붙입니다. 정사각형을 ' + k +
      '개 만들 때 필요한 성냥개비는 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(squares(4)), ans, '개', [4 * k, 3 * k, ans + 3, 2 * k + 1],
      '첫 정사각형에 4개, 정사각형이 하나 늘 때마다 3개씩 더 필요하므로 4 + 3 × ' + (k - 1) + ' = ' + ans + '개입니다.');
  });

  /* ================================================================
     12. 숫자 카드로 만든 세 자리 수 중 배수 (4점)
     ================================================================ */
  def('g4cardMultiple', function (rng) {
    var m = rng.pick([3, 4, 6, 7, 9]);
    var dig = null, hits = null, tries = 0;
    while (tries++ < 200 && !hits) {
      dig = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 5);
      var found = [];
      for (var i = 0; i < 5; i++) {
        for (var j = 0; j < 5; j++) {
          if (j === i) continue;
          for (var k = 0; k < 5; k++) {
            if (k === i || k === j) continue;
            if (dig[i] === 0) continue;
            var n = dig[i] * 100 + dig[j] * 10 + dig[k];
            if (n % m === 0) found.push(n);
          }
        }
      }
      found = found.filter(function (v, idx) { return found.indexOf(v) === idx; });
      if (found.length >= 2) hits = found.sort(function (a, b) { return a - b; });
    }
    if (!hits) { dig = [1, 0, 2, 4, 5]; hits = [105, 140, 210, 245].filter(function (v) { return v % m === 0; }); }
    var stem = ['숫자 카드 5장을 한 번씩만 사용하여 세 자리 수를 만들 때, ' + m +
      '의 배수는 모두 몇 개입니까? (0은 맨 앞에 올 수 없습니다.)'];
    var listTxt = hits.length <= 6 ? hits.join(', ') : hits.slice(0, 6).join(', ') + ' …';
    return mcNum(rng, stem, fig(cardsFig(dig)), hits.length, '개',
      [hits.length + 1, hits.length - 1, hits.length + 2, hits.length * 2],
      '만들 수 있는 수 중 ' + m + '의 배수는 ' + listTxt + '로 모두 ' + hits.length + '개입니다.');
  });

  /* ================================================================
     13. 분수 카드를 짝지어 합이 5 (4점)
     ================================================================ */
  def('g4fracCard', function (rng) {
    var d = rng.pick([7, 9, 11]);
    function gcd2(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
    function val(c) { return c.w * d + c.n; }
    var ns = [];
    for (var k = 1; k < d; k++) if (gcd2(k, d) === 1) ns.push(k);
    var cards = [], guard = 0;
    while (cards.length < 4 && guard++ < 400) {
      var ww = rng.int(1, 3), nn = rng.pick(ns);
      var p1 = { w: ww, n: nn, d: d }, p2 = { w: 4 - ww, n: d - nn, d: d };
      var v1 = ww * d + nn, v2 = p2.w * d + p2.n;
      if (cards.some(function (c) { return val(c) === v1 || val(c) === v2; })) continue;
      cards.push(p1); cards.push(p2);
    }
    var tries = 0, left = null;
    while (tries++ < 200 && left === null) {
      var cand = { w: rng.int(1, 4), n: rng.pick(ns), d: d };
      if (cards.some(function (c) { return val(c) === val(cand); })) continue;
      var five = cards.concat([cand]);
      var target = 5 * d, cnt = 0, idx = -1;
      for (var i = 0; i < 5; i++) {
        var rest = [];
        for (var j = 0; j < 5; j++) if (j !== i) rest.push(j);
        if (val(five[rest[0]]) + val(five[rest[1]]) === target &&
          val(five[rest[2]]) + val(five[rest[3]]) === target) { cnt++; idx = i; }
      }
      if (cnt === 1) { cards = five; left = idx; }
    }
    if (left === null) {
      d = 9;
      cards = [{ w: 4, n: 7, d: 9 }, { w: 1, n: 2, d: 9 }, { w: 2, n: 7, d: 9 }, { w: 3, n: 7, d: 9 }, { w: 2, n: 2, d: 9 }];
      left = 0;
    }
    var ordered = rng.shuffle([0, 1, 2, 3, 4]);
    var shown = ordered.map(function (i) { return cards[i]; });
    var leftShown = ordered.indexOf(left);
    var correct = Exam.fracTok(cards[left].w * d + cards[left].n, d);
    var wrongs = [];
    for (var w = 0; w < 5; w++) {
      if (w === leftShown) continue;
      var c = shown[w];
      wrongs.push(Exam.fracTok(c.w * d + c.n, d));
    }
    var stem = ['다음 분수 카드 중 두 장씩 모아 합이 5가 되도록 만들려고 합니다. 남는 한 장의 카드를 고르시오.'];
    var rest = [0, 1, 2, 3, 4].filter(function (i) { return i !== left; });
    var pairTxt = [], used = {};
    for (var i2 = 0; i2 < rest.length; i2++) {
      if (used[rest[i2]]) continue;
      for (var j2 = i2 + 1; j2 < rest.length; j2++) {
        if (used[rest[j2]]) continue;
        if (val(cards[rest[i2]]) + val(cards[rest[j2]]) === 5 * d) {
          pairTxt.push(Exam.text(Exam.fracTok(val(cards[rest[i2]]), d)) + ' + ' +
            Exam.text(Exam.fracTok(val(cards[rest[j2]]), d)) + ' = 5');
          used[rest[i2]] = used[rest[j2]] = 1;
          break;
        }
      }
    }
    return mc(rng, {
      stem: stem, figs: fig(fracCardsFig(shown)),
      correct: correct, wrongs: wrongs,
      expl: (pairTxt.length === 2 ? pairTxt.join(', ') + '이므로 ' : '서로 합이 5가 되는 두 장을 찾으면 ') +
        Exam.text(correct) + '이 남습니다.'
    });
  });

  /* ================================================================
     14. 몇 배인지 비교해 가장 작은 수 찾기 (4점)
     ================================================================ */
  def('g4decMultiple', function (rng) {
    var factors = rng.shuffle([10, 100, 1000, 0.1, 0.01, 0.001]).slice(0, 5);
    var bases = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 12, 15, 24]);
    function fmt(v) {
      var s = String(Math.round(v * 1000) / 1000);
      return s;
    }
    var opts = [], minF = null, minTxt = '';
    for (var i = 0; i < 5; i++) {
      var f = factors[i], a = bases[i];
      var b = Math.round((a / f) * 1000) / 1000;
      if (b <= 0) b = 0.5;
      var sent = fmt(b) + '의 □배는 ' + fmt(a) + '입니다.';
      opts.push(sent);
      if (minF === null || f < minF) { minF = f; minTxt = sent; }
    }
    return mc(rng, {
      stem: ['□ 안에 들어갈 수가 가장 작은 것을 고르시오.'],
      figs: [], correct: minTxt,
      wrongs: opts.filter(function (s) { return s !== minTxt; }),
      meta: { noShort: true },
      expl: '각 □에 들어갈 수는 ' + factors.join(', ') + '이고, 가장 작은 수는 ' + fmt(minF) +
        '이므로 ' + minTxt
    });
  });

  /* ================================================================
     15. 막대그래프에서 빠진 값 알아내기 (4점)
     ================================================================ */
  def('g4barReverse', function (rng) {
    var labels = ['상록', '한솔', '가람', '북면', '개나리'];
    var vals = rng.shuffle([54, 62, 78, 86, 91]);
    var mi = rng.int(0, 4);
    var total = vals.reduce(function (a, b) { return a + b; }, 0);
    var ans = vals[mi];
    var known = vals.slice(); known[mi] = 0;
    var unit = rng.pick(['상자', '봉지', '개']);
    var stem = ['막대그래프는 다섯 마을에서 생산한 사과의 양을 나타낸 것입니다. 다섯 마을에서 생산한 사과가 모두 ' +
      comma(total) + unit + '일 때, ' + labels[mi] + ' 마을에서 생산한 사과는 몇 ' + unit + '입니까?'];
    return mcNum(rng, stem, fig(barFig(labels, vals, { unit: unit, missing: mi })), ans, unit,
      [total, ans + 8, ans - 8, total - ans],
      '다섯 마을의 합이 ' + comma(total) + unit + '이므로 나머지 네 마을의 합 ' +
      comma(total - ans) + unit + (hasBatchim(unit) ? '을' : '를') + ' 빼면 ' + comma(ans) + unit + '입니다.');
  });

  /* ================================================================
     16. 곱셈 복면산 (5점)
     ================================================================ */
  def('g4mulCipher', function (rng) {
    var SYM = ['A', 'B', 'C'];
    var A, B, d1, d2, d3, P1, P2, P, maskVals, sol;
    var tries = 0;
    while (tries++ < 300 && !sol) {
      var a0 = rng.int(1, 9), a1 = rng.int(0, 9), a2 = rng.int(0, 9);
      var e = rng.int(2, 9), dd = rng.int(1, 9);
      A = a0 * 100 + a1 * 10 + a2; B = dd * 10 + e;
      if (a0 === a1 || a1 === a2 || a0 === a2) continue;
      if (a2 === e || a1 === dd) continue;
      P1 = A * e; P2 = A * dd; P = A * B;
      if (P1 < 100 || P1 > 999) continue;
      if (P2 < 1000 || P2 > 9999) continue;
      if (P < 10000 || P > 99999) continue;
      maskVals = [a0, a1, a2, e];       /* 이 가운데 세 개를 가린다 */
      /* A=십의 자리, B=일의 자리, C=곱하는 수의 일의 자리 */
      var mask = [a1, a2, e];
      if (mask[0] === mask[1] || mask[1] === mask[2] || mask[0] === mask[2]) continue;
      var lines = [String(A), String(B), String(P1), String(P2), String(P)];
      var sols = [];
      var digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      for (var x = 0; x < 10 && sols.length < 2; x++) {
        for (var y = 0; y < 10 && sols.length < 2; y++) {
          if (y === x) continue;
          for (var z = 0; z < 10 && sols.length < 2; z++) {
            if (z === x || z === y) continue;
            var map = {};
            map[mask[0]] = x; map[mask[1]] = y; map[mask[2]] = z;
            var okAll = true, nums = [];
            for (var li = 0; li < lines.length && okAll; li++) {
              var s = '', ln = lines[li];
              for (var ci = 0; ci < ln.length; ci++) {
                var ch = ln.charAt(ci);
                s += (map[ch] === undefined) ? ch : String(map[ch]);
              }
              nums.push(parseInt(s, 10));
            }
            if (nums[0] * (nums[1] % 10) !== nums[2]) okAll = false;
            if (nums[0] * Math.floor(nums[1] / 10) !== nums[3]) okAll = false;
            if (nums[0] * nums[1] !== nums[4]) okAll = false;
            if (nums[1] % 10 === 0) okAll = false;
            if (okAll) sols.push([x, y, z, nums[0], nums[1]]);
          }
        }
      }
      if (sols.length === 1) sol = sols[0];
    }
    if (!sol) sol = [0, 6, 3, 306, 43];   /* 306 × 43 = 13158 (A=0, B=6, C=3) */
    var show = [String(sol[3]), String(sol[4]), String(sol[3] * (sol[4] % 10)),
      String(sol[3] * Math.floor(sol[4] / 10)), String(sol[3] * sol[4])];
    function maskLine(ln, isA, isB) {
      var out = '';
      for (var i = 0; i < ln.length; i++) {
        var ch = ln.charAt(i);
        var hit = -1;
        if (isA && i === ln.length - 2) hit = 0;
        if (isA && i === ln.length - 1) hit = 1;
        if (isB && i === ln.length - 1) hit = 2;
        out += hit >= 0 ? SYM[hit] : ch;
      }
      return out;
    }
    var rows = [
      { t: maskLine(show[0], true, false) },
      { t: (sol[4] < 10 ? ' ' : '') + maskLine(show[1], false, true), op: '×' },
      { t: '', rule: true },
      { t: show[2] },
      { t: show[3] },
      { t: '', rule: true },
      { t: show[4] }
    ];
    var ansSum = sol[0] + sol[1] + sol[2];
    var stem = ['다음 식에서 A, B, C는 서로 다른 숫자를 나타냅니다. A + B + C의 값을 구하시오.'];
    return mcNum(rng, stem, fig(cipherGrid(rows)), ansSum, '',
      [ansSum + 1, ansSum - 1, ansSum + 2, ansSum - 2, sol[0] + sol[1]],
      'A=' + sol[0] + ', B=' + sol[1] + ', C=' + sol[2] + '일 때 ' + sol[3] + ' × ' + sol[4] + ' = ' +
      sol[3] * sol[4] + '이므로 합은 ' + ansSum + '입니다.');
  });

  /* ================================================================
     17. 정삼각형 격자에서 삼각형의 수 (5점)
     ================================================================ */
  def('g4triangleCount', function (rng) {
    var n = rng.pick([3, 4]);
    var pts = [], r, j;
    for (r = 0; r <= n; r++) for (j = 0; j <= n - r; j++) pts.push([2 * j + r, 2 * r]);
    /* 세 변이 모두 격자의 선을 따라 놓인 정삼각형만 센다 */
    function side(p, q) {
      var du = q[0] - p[0], dv = q[1] - p[1];
      if (!du && !dv) return null;
      if (dv === 0 && du % 2 === 0) return Math.abs(du) / 2;
      if (dv !== 0 && Math.abs(dv) === 2 * Math.abs(du)) return Math.abs(du);
      return null;
    }
    var bySide = {}, total = 0;
    for (var i = 0; i < pts.length; i++) {
      for (var j2 = i + 1; j2 < pts.length; j2++) {
        for (var k = j2 + 1; k < pts.length; k++) {
          var s1 = side(pts[i], pts[j2]), s2 = side(pts[j2], pts[k]), s3 = side(pts[k], pts[i]);
          if (s1 === null || s1 !== s2 || s2 !== s3) continue;
          bySide[s1] = (bySide[s1] || 0) + 1;
          total++;
        }
      }
    }
    var sides = Object.keys(bySide).map(Number).sort(function (a, b) { return a - b; });
    var parts = sides.map(function (s) { return '한 변이 ' + s + '인 것 ' + bySide[s] + '개'; });
    var stem = ['그림과 같이 정삼각형을 크기가 같은 작은 정삼각형으로 나누었습니다. 크고 작은 정삼각형은 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(triGridFig(n)), total, '개', [total - 2, total + 2, n * n, total - 4],
      parts.join(', ') + '로 모두 ' + total + '개입니다.');
  });

  /* ================================================================
     18. 격자 도형을 돌리거나 뒤집은 모양 (5점)
     ================================================================ */
  def('g4turnShape', function (rng) {
    var shapes = [
      [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]],
      [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]],
      [[0, 2], [0, 1], [1, 1], [2, 1], [2, 0]],
      [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
      [[0, 1], [1, 1], [2, 1], [1, 0], [1, 2]]
    ];
    function sig(cells) { return cells.map(function (c) { return c[0] + ',' + c[1]; }).sort().join(' '); }
    var cells = null, sg = null;
    for (var t = 0; t < 60 && !cells; t++) {
      var cand = shapes[rng.int(0, shapes.length - 1)];
      var sgs = {
        same: sig(cand), rot90: sig(Fig.transformCells(cand, 'rot90')),
        rot180: sig(Fig.transformCells(cand, 'rot180')),
        rot270: sig(Fig.transformCells(cand, 'rot270')),
        flipH: sig(Fig.transformCells(cand, 'flipH'))
      };
      var uq = {};
      Object.keys(sgs).forEach(function (k) { uq[sgs[k]] = 1; });
      if (Object.keys(uq).length === 5) { cells = cand; sg = sgs; }
    }
    if (!cells) { cells = shapes[0]; sg = { same: sig(cells), rot90: sig(Fig.transformCells(cells, 'rot90')), rot180: sig(Fig.transformCells(cells, 'rot180')), rot270: sig(Fig.transformCells(cells, 'rot270')), flipH: sig(Fig.transformCells(cells, 'flipH')) }; }
    var want = rng.pick(['rot90', 'rot180', 'rot270', 'flipH']);
    var label = { rot90: '시계 방향으로 90°만큼 돌린', rot180: '시계 방향으로 180°만큼 돌린',
      rot270: '시계 방향으로 270°만큼 돌린', flipH: '오른쪽으로 한 번 뒤집은' }[want];
    function make(k) { return { svg: Fig.turnGrid(k === 'same' ? cells : Fig.transformCells(cells, k)) }; }
    return mc(rng, {
      stem: ['다음 도형을 ' + label + ' 모양을 고르시오.'],
      figs: fig(Fig.turnGrid(cells)),
      correct: make(want),
      wrongs: ['same', 'rot90', 'rot180', 'rot270', 'flipH'].filter(function (k) { return k !== want; }).map(make),
      expl: '칸의 위치를 ' + label + ' 모양이 되도록 옮겨 보면 됩니다.'
    });
  });

  /* ================================================================
     19. 다각형의 대각선 수 (5점)
     ================================================================ */
  def('g4polygonDiag', function (rng) {
    var n = rng.int(8, 12);
    var fromOne = n - 3;
    var total = n * (n - 3) / 2;
    var stem = ['한 꼭짓점에서 그을 수 있는 대각선이 ' + fromOne + '개인 다각형이 있습니다. 이 다각형의 대각선은 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(polyDiagFig(n)), total, '개',
      [fromOne, n, total + n, total - n, total * 2],
      '한 꼭짓점에서 대각선이 ' + fromOne + '개이면 ' + n + '각형이고, 대각선은 모두 ' +
      n + ' × ' + fromOne + ' ÷ 2 = ' + total + '개입니다.');
  });

  /* ================================================================
     20. 꺾은선그래프에서 빠진 값 (5점)
     ================================================================ */
  def('g4lineGraph', function (rng) {
    var labels = ['월', '화', '수', '목', '금'];
    var mean = rng.int(32, 50);
    var vals = null, t = 0;
    while (t++ < 80 && !vals) {
      var o1 = rng.int(-9, 9), o2 = rng.int(-9, 9), o3 = rng.int(-9, 9), o5 = rng.int(-9, 9);
      var o4 = -(o1 + o2 + o3 + o5);
      if (o4 === 0 || o4 < -12 || o4 > 12) continue;
      if (mean + o4 < 5 || mean + o4 > 95) continue;
      vals = [mean + o1, mean + o2, mean + o3, mean + o4, mean + o5];
    }
    if (!vals) vals = [mean - 8, mean + 5, mean - 2, mean - 1, mean + 6];
    var ans = vals[3];
    var rest = vals[0] + vals[1] + vals[2] + vals[4];
    var stem = ['꺾은선그래프는 어떤 학생이 월요일부터 금요일까지 하루에 독서한 시간을 나타낸 것입니다. 목요일 시간을 물에 젖어 읽을 수 없습니다. 닷새 동안 하루 평균 독서 시간이 ' +
      mean + '분일 때, 목요일에 독서한 시간은 몇 분입니까?'];
    return mcNum(rng, stem, fig(lineFig(labels, vals, { unit: '분', missing: 3, step: 10 })), ans, '분',
      [mean, rest, ans + 10, ans - 10],
      '닷새 동안의 합은 ' + mean + ' × 5 = ' + (5 * mean) + '분이고, 나머지 네 날의 합 ' + rest +
      '분을 빼면 ' + ans + '분입니다.');
  });

  /* ================================================================
     21. 순서·참거짓 추론 (6점)
     ================================================================ */
  def('g4logicOrder', function (rng) {
    var names = ['가영', '나래', '다온', '하람', '소율'];
    var order = rng.shuffle(names);
    function nm(s, withB, noB) { return s + (hasBatchim(s) ? withB : noB); }
    var clueTxt = [], i;
    for (i = 0; i < 4; i++) {
      var a = order[i], b = order[i + 1];
      clueTxt.push(i % 2 === 0
        ? nm(a, '은 ', '는 ') + nm(b, '보다', '보다') + ' 빨랐습니다.'
        : nm(b, '은 ', '는 ') + nm(a, '보다', '보다') + ' 느렸습니다.');
    }
    var ans = order[0];
    var stem = ['다섯 사람이 달리기를 했습니다. 다음 말이 모두 맞을 때, 가장 빨리 달린 사람은 누구입니까?', br()];
    for (i = 0; i < 4; i++) { stem.push(T('• ' + clueTxt[i])); if (i < 3) stem.push(br()); }
    return mc(rng, {
      stem: stem, figs: [], correct: ans,
      wrongs: names.filter(function (n) { return n !== ans; }),
      expl: '말을 차례로 이으면 ' + order.join(' > ') + ' 순서이므로 가장 빠른 사람은 ' + ans + '입니다.'
    });
  });

  /* ================================================================
     22. 경기 수 (6점)
     ================================================================ */
  def('g4matchCount', function (rng) {
    var kind = rng.next() < 0.5 ? 'league' : 'tour';
    var n = kind === 'league' ? rng.pick([6, 7, 8, 9, 10]) : rng.pick([8, 16, 32]);
    var ans = kind === 'league' ? n * (n - 1) / 2 : n - 1;
    var stem = kind === 'league'
      ? [n + '개 팀이 서로 한 번씩 경기를 하여 순위를 정하려고 합니다. 모두 몇 경기를 해야 합니까?']
      : [n + '개 팀이 토너먼트 방식으로 경기를 하여 우승 팀 하나를 가릴 때, 모두 몇 경기를 해야 합니까?'];
    return mcNum(rng, stem, [], ans, '경기',
      [kind === 'league' ? n * (n - 1) : n, ans + n, ans - 1, n],
      kind === 'league'
        ? n + '개 팀에서 두 팀을 고르는 경우와 같으므로 ' + n + ' × ' + (n - 1) + ' ÷ 2 = ' + ans + '경기입니다.'
        : '한 경기마다 팀이 하나씩 떨어지므로 우승 팀 하나가 남을 때까지 ' + n + ' − 1 = ' + ans + '경기입니다.');
  });

  /* ================================================================
     23. 동전의 개수 (6점)
     ================================================================ */
  def('g4coinCount', function (rng) {
    var cnt = rng.int(6, 12), big = rng.int(1, cnt - 1);
    var total = 500 * big + 100 * (cnt - big);
    if (rng.next() < 0.5) {
      var stem1 = ['500원짜리 동전과 100원짜리 동전을 합하여 ' + cnt + '개 사용하여 ' + comma(total) +
        '원을 만들었습니다. 500원짜리 동전은 몇 개입니까?'];
      return mcNum(rng, stem1, [], big, '개', [cnt - big, big + 1, big - 1, cnt],
        '모두 100원짜리라고 하면 ' + (100 * cnt) + '원이므로 ' + comma(total - 100 * cnt) +
        '원이 더 많습니다. 500원짜리 한 개마다 400원씩 늘어나므로 ' + comma(total - 100 * cnt) +
        ' ÷ 400 = ' + big + '개입니다.');
    }
    var stem2 = ['100원짜리 동전과 50원짜리 동전을 합하여 ' + cnt + '개 사용하여 ' + comma(50 * cnt + 50 * big) +
      '원을 만들었습니다. 100원짜리 동전은 몇 개입니까?'];
    return mcNum(rng, stem2, [], big, '개', [cnt - big, big + 1, big - 1, cnt],
      '모두 50원짜리라고 하면 ' + (50 * cnt) + '원이므로 ' + comma(50 * big) +
      '원이 더 많습니다. 100원짜리 한 개마다 50원씩 늘어나므로 ' + big + '개입니다.');
  });

  /* ================================================================
     24. 거듭곱한 수의 일의 자리 숫자 (6점)
     ================================================================ */
  def('g4unitDigit', function (rng) {
    var base = rng.pick([2, 3, 4, 7, 8, 9]);
    var power = rng.pick([50, 64, 80, 100, 121, 200]);
    var seq = [], cur = 1, p = 0;
    for (var i = 0; i < 10; i++) {
      cur = (cur * base) % 10;
      if (i > 0 && cur === seq[0]) { p = i; break; }
      seq.push(cur);
    }
    if (!p) { p = 4; seq = seq.slice(0, 4); }
    var last = seq[(power - 1) % p];
    var q = Math.floor(power / p), rem = power % p;
    var cycStr = seq.join(', ');
    var expl = base + josaNum(base, '을', '를') + ' 곱할 때마다 일의 자리 숫자는 ' + cycStr +
      (p === 1 ? '입니다. ' : '가 반복됩니다. ') +
      (rem === 0
        ? power + ' = ' + p + ' × ' + q + '이므로 마지막 숫자는 ' + seq[p - 1] + '입니다.'
        : power + ' ÷ ' + p + ' = ' + q + ' … ' + rem + '이므로 ' + rem + '번째 숫자인 ' + last + '입니다.');
    var stem = [base + josaNum(base, '을', '를') + ' ' + power + '번 곱한 수의 일의 자리 숫자는 얼마입니까?'];
    return mcNum(rng, stem, [], last, '', [seq[0], seq[(p > 1 ? 1 : 0)], 0, (last + 2) % 10, (last + 4) % 10],
      expl);
  });

  /* ================================================================
     25. 남고 모자라는 문장제 (6점)
     ================================================================ */
  def('g4excessDeficit', function (rng) {
    var n = rng.int(8, 20), a = rng.int(3, 7), rest = rng.int(2, 9);
    var total = a * n + rest;
    var short = n - rest;
    if (short < 1) { rest = rng.int(1, Math.max(1, n - 2)); total = a * n + rest; short = n - rest; }
    var thing = rng.pick(['공책', '사탕', '연필']);
    var stem = ['학생들에게 ' + thing + '을 나누어 주려고 합니다. 한 사람에게 ' + a + '개씩 주면 ' + rest +
      '개가 남고, ' + (a + 1) + '개씩 주면 ' + short + '개가 모자랍니다. 학생은 모두 몇 명입니까?'];
    return mcNum(rng, stem, [], n, '명',
      [rest + short + a, a + 1, total, rest],
      a + '개씩 줄 때 남는 ' + rest + '개와 ' + (a + 1) + '개씩 줄 때 모자라는 ' + short +
      '개를 더하면 ' + (rest + short) + '개이고, 한 사람에게 1개씩 더 준 것이므로 학생은 ' +
      (rest + short) + '명입니다.');
  });
})();
