/* exam-g4-6.js — 초4 6월(1학기 총정리) 사고력 25유형 세트(exam-4-6)의 문제 생성기
   도연 님이 보내 준 4학년 1학기 6월 심화 시험지 사진 4장의 발상(디지털 숫자 180° 돌리기,
   한 점에서 겹친 각, 정사각형 종이를 겹친 각, 사다리꼴을 이어 붙여 만든 정다각형,
   곱셈 복면산, 약속된 연산, 앨범 뒤집고 돌리기, 디지털 식 180° 돌리기,
   눈금 없는 막대그래프, 두 막대그래프 연계, 2×2 표 소수 규칙)을 초4 1학기
   (큰 수·각도·곱셈과 나눗셈·평면도형의 이동·막대그래프·규칙 찾기) 결로 다시 짠 것이다.
   한 시험지 안에서 같은 유형이 두 번 나오지 않게 25종을 각각 한 번씩만 쓴다. */
(function () {
  'use strict';
  if (typeof Exam === 'undefined' || typeof Fig === 'undefined') return;
  var T = Exam.T, BX = Exam.BX, FIG = Exam.FIG;
  var mc = Exam.mc, mcNum = Exam.mcNum, def = Exam.def;

  function fig(s) { return s ? [FIG(s)] : []; }
  function br() { return { k: 'br' }; }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function svg(w, h, inner, cls) { return Fig.wrap(w, h, inner, cls); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function tx(x, y, s, cls, anchor) {
    return '<text class="' + (cls || 'fg-note') + '" x="' + r1(x) + '" y="' + r1(y) + '"' +
      (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + Fig.esc(s) + '</text>';
  }
  function line(x1, y1, x2, y2, cls) {
    return '<line class="' + (cls || 'fg-line') + '" x1="' + r1(x1) + '" y1="' + r1(y1) +
      '" x2="' + r1(x2) + '" y2="' + r1(y2) + '"/>';
  }
  function rect(x, y, w, h, cls, rx) {
    return '<rect class="' + cls + '" x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) +
      '" height="' + r1(h) + '"' + (rx ? ' rx="' + rx + '"' : '') + '/>';
  }
  function circ(cx, cy, r, cls) {
    return '<circle class="' + cls + '" cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r) + '"/>';
  }
  /* 각도(도, 반시계) 자리의 점 */
  function P(cx, cy, R, deg) {
    var a = deg * Math.PI / 180;
    return [cx + Math.cos(a) * R, cy - Math.sin(a) * R];
  }
  /* 중심 (cx,cy), 반지름 R, a1°→a2°(반시계) 호 */
  function arc(cx, cy, R, a1, a2, cls) {
    var s = P(cx, cy, R, a1), e = P(cx, cy, R, a2);
    var large = (a2 - a1) > 180 ? 1 : 0;
    return '<path class="' + (cls || 'fg-arc') + '" d="M' + r1(s[0]) + ',' + r1(s[1]) + ' A' +
      R + ',' + R + ' 0 ' + large + ' 0 ' + r1(e[0]) + ',' + r1(e[1]) + '"/>';
  }
  function polygon(points, cls) {
    return '<polygon class="' + (cls || 'fg-line') + '" points="' + points.map(function (p) {
      return r1(p[0]) + ',' + r1(p[1]);
    }).join(' ') + '"/>';
  }
  /* 0·1·3·6·7·8로 끝나는 수는 받침이 있다 */
  function hasBatchim(s) {
    var str = String(s), c = str.charCodeAt(str.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }
  function withJosa(word, withB, noB) { return word + (hasBatchim(word) ? withB : noB); }
  function josaNum(n, withB, noB) {
    var d = Math.abs(Math.round(n)) % 10;
    return [0, 1, 3, 6, 7, 8].indexOf(d) >= 0 ? withB : noB;
  }
  /* 0·3·6으로 끝나는 수는 '으로', 나머지는 '로' */
  function ro(n) {
    var d = Math.abs(Math.round(n)) % 10;
    return (d === 0 || d === 3 || d === 6) ? '으로' : '로';
  }

  /* ================================================================
     그림 도우미
     ================================================================ */

  /* 일곱 살 디지털 숫자 (한 글자 22×38) */
  var SEG = {
    '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
    '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abfgcd'
  };
  function segGlyph(ox, oy, ch) {
    var W = 22, H = 38, t = 3, m = 2;
    var hw = W - 2 * m - 2 * t, vh = (H - t) / 2 - m - t;
    var segs = {
      a: [ox + m + t, oy + m, hw, t],
      g: [ox + m + t, oy + (H - t) / 2, hw, t],
      d: [ox + m + t, oy + H - m - t, hw, t],
      f: [ox + m, oy + m + t, t, vh],
      b: [ox + W - m - t, oy + m + t, t, vh],
      e: [ox + m, oy + (H + t) / 2, t, vh],
      c: [ox + W - m - t, oy + (H + t) / 2, t, vh]
    };
    var on = SEG[String(ch)] || '', s = '';
    for (var k = 0; k < on.length; k++) {
      var r = segs[on.charAt(k)];
      if (r) s += rect(r[0], r[1], r[2], r[3], 'fg-seg7', 0.8);
    }
    return s;
  }
  /* 0~9 카드 한 줄 */
  function cards0to9() {
    var cw = 25, chh = 40, gap = 3, pad = 5;
    var W = pad * 2 + 10 * cw + 9 * gap, H = chh + pad * 2;
    var s = '';
    for (var i = 0; i < 10; i++) {
      var x = pad + i * (cw + gap);
      s += rect(x, pad, cw, chh, 'fg-card', 4);
      s += '<g transform="translate(' + r1(x + (cw - 22) / 2) + ',' + (pad + 1) + ')">' +
        segGlyph(0, 0, String(i)) + '</g>';
    }
    return svg(W, H, s, 'fig-digital');
  }
  /* 디지털 식: 글자 배열('6','+','□') */
  function digitalExpr(chars) {
    var s = '', x = 8, y = 8;
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (ch === '+') { s += tx(x + 7, y + 27, '+', 'fg-cipher', 'middle'); x += 17; }
      else if (ch === '□') { s += rect(x, y, 22, 38, 'fg-dashbox', 3); x += 27; }
      else { s += segGlyph(x, y, ch); x += 27; }
    }
    return svg(x + 2, 54, s, 'fig-digital');
  }
  /* 숫자 카드 4장 */
  function cardsFig(cards) {
    var cw = 36, ch = 48, gap = 7, pad = 7;
    var W = pad * 2 + cards.length * cw + (cards.length - 1) * gap, H = ch + pad * 2;
    var s = '';
    for (var i = 0; i < cards.length; i++) {
      var x = pad + i * (cw + gap);
      s += rect(x, pad, cw, ch, 'fg-card', 5);
      s += tx(x + cw / 2, pad + ch / 2 + 7, String(cards[i]), 'fg-cardnum', 'middle');
    }
    return svg(W, H, s, 'fig-cards');
  }
  /* 세로셈 복면산 */
  function cipherGrid(rows) {
    var CW = 11, CH = 20, RULE = 9, pad = 7;
    var maxLen = 0;
    rows.forEach(function (r) { if (r.t.length > maxLen) maxLen = r.t.length; });
    var W = pad * 2 + (maxLen + 1) * CW, H = pad * 2;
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
  /* 세로 막대그래프 (눈금·값 표시를 골라서) */
  function barFig(labels, values, o) {
    o = o || {};
    var W = 310, L = 36, R = 10, T = 22, B = 30;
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
    var n = labels.length, slot = pw / n, bw = Math.min(28, slot * 0.56);
    for (var i = 0; i < n; i++) {
      var cx = L + slot * i + slot / 2;
      var bh = (values[i] / top) * ph;
      s += rect(cx - bw / 2, T + ph - bh, bw, bh, 'fg-bar', 2);
      s += tx(cx, H - 8, labels[i], 'fg-lab', 'middle');
    }
    s += line(L, T, L, T + ph, 'fg-axis');
    s += line(L, T + ph, W - R, T + ph, 'fg-axis');
    if (o.unit) s += tx(L - 24, T - 6, '(' + o.unit + ')', 'fg-unit');
    return svg(W, H, s, 'fig-bar');
  }
  /* 막대그래프 — 한 칸을 '?'로 비울 수 있다 (눈금 없는 칸 수 막대) */
  function unitBarFig(labels, counts, o) {
    o = o || {};
    var U = 13, bw = 24, gap = 14, L = 40, T = 20;
    var maxC = Math.max.apply(null, counts);
    var n = labels.length;
    var W = L + n * (bw + gap) + 10, H = T + maxC * U + 30;
    var base = T + maxC * U;
    var s = '';
    if (o.title) s += tx(W / 2, 12, o.title, 'fg-title', 'middle');
    for (var k = 0; k <= maxC; k++) {
      var y = base - k * U;
      s += line(L, y, W - 10, y, 'fg-grid');
    }
    for (var i = 0; i < n; i++) {
      var x = L + i * (bw + gap) + gap / 2;
      for (var c = 0; c < counts[i]; c++) {
        s += rect(x, base - (c + 1) * U, bw, U, 'fg-cell');
      }
      s += tx(x + bw / 2, H - 8, labels[i], 'fg-lab', 'middle');
    }
    s += line(L, T, L, base, 'fg-axis');
    s += line(L, base, W - 10, base, 'fg-axis');
    return svg(W, H, s, 'fig-bar');
  }
  /* 요일별 두 가지 막대 (가로) — '?'로 비울 수 있다 */
  function groupBarFig(labels, a, b, o) {
    o = o || {};
    var W = 300, L = 32, R = 12, T = 18, rowH = 36, B = 30;
    var H = T + labels.length * rowH + B + 16;
    var maxV = Math.max.apply(null, a.concat(b, [1]));
    var step = o.step || (maxV <= 20 ? 5 : maxV <= 50 ? 10 : maxV <= 120 ? 20 : 50);
    var top = Math.ceil(maxV / step) * step;
    var pw = W - L - R;
    var s = '';
    if (o.title) s += tx(W / 2, 12, o.title, 'fg-title', 'middle');
    for (var v = 0; v <= top; v += step) {
      var x = L + pw * v / top;
      s += line(x, T, x, T + labels.length * rowH, 'fg-grid');
      s += tx(x, T + labels.length * rowH + 13, String(v), 'fg-tick', 'middle');
    }
    for (var i = 0; i < labels.length; i++) {
      var y = T + i * rowH + 5;
      s += tx(L - 6, y + 16, labels[i], 'fg-lab', 'end');
      if (o.missing === i) {
        s += rect(L, y, 54, 11, 'fg-dashbox');
        s += rect(L, y + 15, 54, 11, 'fg-dashbox');
        s += tx(L + 27, y + 9, '?', 'fg-q', 'middle');
        s += tx(L + 27, y + 24, '?', 'fg-q', 'middle');
      } else {
        s += rect(L, y, Math.max(2, pw * a[i] / top), 11, 'fg-bar');
        s += rect(L, y + 15, Math.max(2, pw * b[i] / top), 11, 'fg-fill-sq');
      }
    }
    s += line(L, T, L, T + labels.length * rowH, 'fg-axis');
    var ly = H - 12;
    s += rect(L, ly - 9, 14, 9, 'fg-bar');
    s += tx(L + 19, ly, o.nameA || '젤리', 'fg-lab', 'start');
    s += rect(L + 70, ly - 9, 14, 9, 'fg-fill-sq');
    s += tx(L + 89, ly, o.nameB || '사탕', 'fg-lab', 'start');
    s += tx(W - R, ly, '(개)', 'fg-unit', 'end');
    return svg(W, H, s, 'fig-bar');
  }
  /* 세로 막대 — 값은 정해진 날만 보여 주고 나머지는 '?' */
  function valueBarFig(labels, values, o) {
    o = o || {};
    var W = 300, L = 46, R = 10, T = 24, B = 28, H = 172;
    var maxV = Math.max.apply(null, values.concat([1]));
    var step = o.step || 10000;
    var top = Math.ceil(maxV / step) * step;
    var pw = W - L - R, ph = H - T - B;
    var s = '';
    if (o.title) s += tx(W / 2, 13, o.title, 'fg-title', 'middle');
    for (var v = 0; v <= top; v += step) {
      var y = T + ph - (v / top) * ph;
      s += line(L, y, W - R, y, 'fg-grid');
      s += tx(L - 4, y + 3.5, comma(v), 'fg-tick', 'end');
    }
    var n = labels.length, slot = pw / n, bw = Math.min(26, slot * 0.5);
    for (var i = 0; i < n; i++) {
      var cx = L + slot * i + slot / 2;
      var show = (o.shown || []).indexOf(i) >= 0;
      if (show) {
        var bh = (values[i] / top) * ph;
        s += rect(cx - bw / 2, T + ph - bh, bw, bh, 'fg-bar', 2);
        s += tx(cx, T + ph - bh - 5, comma(values[i]), 'fg-tick', 'middle');
      } else {
        s += rect(cx - bw / 2, T + ph - 26, bw, 26, 'fg-dashbox');
        s += tx(cx, T + ph - 8, '?', 'fg-q', 'middle');
      }
      s += tx(cx, H - 8, labels[i], 'fg-lab', 'middle');
    }
    s += line(L, T, L, T + ph, 'fg-axis');
    s += line(L, T + ph, W - R, T + ph, 'fg-axis');
    s += tx(L - 36, T - 8, '(원)', 'fg-unit');
    return svg(W, H, s, 'fig-bar');
  }
  /* 한 직선 위의 한 점 O에서 그은 세 반직선과 두 개의 겹친 각 */
  function raysLineFig(sectors, arcs) {
    var cx = 118, cy = 150, R = 100, W = 236, H = 176;
    var s = '';
    s += line(cx - R, cy, cx + R, cy);
    var angs = [0];
    for (var i = 0; i < sectors.length - 1; i++) angs.push(angs[i] + sectors[i]);
    angs.push(180);
    for (var j = 1; j < angs.length - 1; j++) {
      var p = P(cx, cy, R - 4, angs[j]);
      s += line(cx, cy, p[0], p[1]);
    }
    s += circ(cx, cy, 2.4, 'fg-dot2');
    s += tx(cx - 2, cy + 13, 'O', 'fg-note', 'end');
    (arcs || []).forEach(function (a) {
      s += arc(cx, cy, a.R, angs[a.i], angs[a.j], 'fg-arc');
      var mid = (angs[a.i] + angs[a.j]) / 2;
      var q = P(cx, cy, a.R + 12, mid);
      s += tx(q[0], q[1] + 3, a.label, a.label === '?' ? 'fg-q' : 'fg-angle', 'middle');
    });
    return svg(W, H, s, 'fig-angle');
  }
  /* 한 점에 꼭짓점을 둔 정사각형 3장 */
  function threeSquaresFig(thetas, gaps) {
    var cx = 130, cy = 130, side = 80, W = 260, H = 260;
    var s = '';
    thetas.forEach(function (th) {
      var p1 = P(cx, cy, side, th), p2 = P(cx, cy, side, th + 90);
      s += polygon([[cx, cy], p1, [p1[0] + (p2[0] - cx), p1[1] + (p2[1] - cy)], p2], 'fg-line');
    });
    s += circ(cx, cy, 2.4, 'fg-dot2');
    [0, 1, 2].forEach(function (i) {
      var a1 = thetas[i] + 90;
      var a2 = i === 2 ? thetas[0] + 360 : thetas[i + 1];
      s += arc(cx, cy, 38, a1, a2, 'fg-arc');
      var q = P(cx, cy, 54, (a1 + a2) / 2);
      var lab = gaps[i] === null ? '?' : gaps[i] + '°';
      s += tx(q[0], q[1] + 3, lab, gaps[i] === null ? 'fg-q' : 'fg-angle', 'middle');
    });
    return svg(W, H, s, 'fig-poly');
  }
  /* 정n각형의 변 위에 세운 사다리꼴 이어 붙이기 */
  function trapezoidChain(n, t, k) {
    var cx = 118, cy = 118, R = 96, W = 236, H = 236;
    var verts = [], i;
    for (i = 0; i < n; i++) {
      var a = -90 - i * 360 / n;
      verts.push(P(cx, cy, R, a));
    }
    var start = n >= 6 ? Math.round(n * 0.62) : 0;
    var s = '', red = [], ins = [];
    var tanT = Math.tan(t * Math.PI / 180);
    for (var j = 0; j < k; j++) {
      var i0 = (start + j) % n, i1 = (i0 + 1) % n;
      var A = verts[i0], B = verts[i1];
      var dx = B[0] - A[0], dy = B[1] - A[1];
      var len = Math.sqrt(dx * dx + dy * dy);
      var ux = dx / len, uy = dy / len;
      var nx = -uy, ny = ux;                    /* 안쪽 법선 */
      if (Math.hypot(cx - (A[0] + nx), cy - (A[1] + ny)) > Math.hypot(cx - A[0], cy - A[1])) {
        nx = -nx; ny = -ny;
      }
      var h = len * 0.24;
      var inset = h / tanT;
      var q1 = [A[0] + nx * h + ux * inset, A[1] + ny * h + uy * inset];
      var q2 = [B[0] + nx * h - ux * inset, B[1] + ny * h - uy * inset];
      s += polygon([A, B, q2, q1], 'fg-line2');
      red.push(A); ins.push(B);
    }
    red.push(verts[(start + k) % n]);
    s += '<polyline points="' + red.map(function (p) { return r1(p[0]) + ',' + r1(p[1]); }).join(' ') +
      '" fill="none" stroke="#d9534f" stroke-width="2.4" stroke-linejoin="round"/>';
    /* 이어진 부분이 계속된다는 표시 */
    var first = red[0], last = red[red.length - 1];
    s += tx(first[0] - 10, first[1] - 6, '⋯', 'fg-note', 'middle');
    s += tx(last[0] + 10, last[1] - 6, '⋯', 'fg-note', 'middle');
    /* 꼭짓점 하나에서 사다리꼴의 각 두 개(각각 t°)를 표시 */
    var V = red[1], p0 = red[0], p2 = red[2];
    function mdeg(p) { return Math.atan2(V[1] - p[1], p[0] - V[0]) * 180 / Math.PI; }
    var a0 = mdeg(p0), a2 = mdeg(p2);
    var delta = ((a2 - a0) % 360 + 360) % 360;
    if (delta > 180) { var swap = a0; a0 = a2; a2 = swap; delta = 360 - delta; }
    s += arc(V[0], V[1], 25, a0, a0 + delta / 2, 'fg-arc');
    s += arc(V[0], V[1], 25, a0 + delta / 2, a0 + delta, 'fg-arc');
    var q = P(V[0], V[1], 38, a0 + delta / 4);
    s += tx(q[0], q[1] + 3, t + '°', 'fg-angle', 'middle');
    return svg(W, H, s, 'fig-poly');
  }
  /* 2×2 표 세 개 */
  function tablesFig(tabs) {
    var cw = 54, ch = 27, gap = 22, pad = 8;
    var W = pad * 2 + tabs.length * cw * 2 + (tabs.length - 1) * gap;
    var H = ch * 2 + pad * 2 + 4;
    var s = '';
    tabs.forEach(function (cells, ti) {
      var ox = pad + ti * (cw * 2 + gap);
      for (var k = 0; k < 4; k++) {
        var x = ox + (k % 2) * cw, y = pad + Math.floor(k / 2) * ch;
        s += rect(x, y, cw, ch, 'fg-cell');
        var v = cells[k];
        if (v === '' || v === null) continue;
        s += tx(x + cw / 2, y + ch / 2 + 4, String(v), v === '③' ? 'fg-q' : 'fg-note', 'middle');
      }
    });
    return svg(W, H, s, 'fig-cards');
  }
  /* 앨범 두 쪽에 그린 사람 8명 */
  function personGlyph(r, m) {
    var k = 1.6;
    var g = '<g transform="rotate(' + r + ') scale(' + (m ? -k : k) + ',' + k + ')">';
    g += circ(0, -9, 3.2, 'fg-dot2');
    g += line(0, -5.5, 0, 5, 'fg-line2');
    g += line(0, -2, -6, -7, 'fg-line2');       /* 왼팔(위) */
    g += line(0, -2, 6, 3, 'fg-line2');         /* 오른팔(아래) */
    g += line(0, 5, -4.5, 11, 'fg-line2');
    g += line(0, 5, 4.5, 11, 'fg-line2');
    return g + '</g>';
  }
  function albumFig(states) {
    var cw = 52, ch = 46, padX = 12, padY = 12;
    var pageW = 2 * cw + padX * 2, pageH = 2 * ch + padY * 2;
    var W = pageW * 2 + 12, H = pageH + 14;
    var s = '';
    s += rect(4, 8, pageW, pageH, 'fg-cell', 6);
    s += rect(8 + pageW, 8, pageW, pageH, 'fg-cell', 6);
    s += line(6 + pageW, 10, 6 + pageW, 6 + pageH, 'fg-rule');
    for (var i = 0; i < 8; i++) {
      var page = i < 4 ? 0 : 1, k = i % 4;
      var row = Math.floor(k / 2), col = k % 2;
      var cx = 4 + page * (pageW + 12) + padX + cw * (col + 0.5);
      var cy = 8 + padY + ch * (row + 0.5);
      s += '<g transform="translate(' + r1(cx) + ',' + r1(cy) + ')">' +
        personGlyph(states[i][0], states[i][1]) + '</g>';
    }
    return svg(W, H, s, 'fig-album');
  }
  /* 격자 위 도형 */
  function gridShapeFig(cells, o) {
    o = o || {};
    var n = o.n || 6, G = 27, pad = 8;
    var W = n * G + pad * 2, H = n * G + pad * 2;
    var s = '';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        s += rect(pad + c * G, pad + r * G, G, G, 'fg-cell');
      }
    }
    cells.forEach(function (rc) {
      s += rect(pad + rc[1] * G + 1, pad + rc[0] * G + 1, G - 2, G - 2, 'fg-fill-sq');
    });
    return svg(W, H, s, 'fig-turn');
  }
  /* 수 배열표 */
  function arrayTabFig(grid, blanks) {
    var cw = 42, ch = 28, pad = 8;
    var rows = grid.length, cols = grid[0].length;
    var W = pad * 2 + cols * cw, H = pad * 2 + rows * ch;
    var s = '';
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        s += rect(pad + c * cw, pad + r * ch, cw, ch, 'fg-cell');
        if (blanks && blanks[r + ',' + c]) {
          s += tx(pad + c * cw + cw / 2, pad + r * ch + ch / 2 + 5, '?', 'fg-q', 'middle');
        } else {
          s += tx(pad + c * cw + cw / 2, pad + r * ch + ch / 2 + 4, String(grid[r][c]), 'fg-note', 'middle');
        }
      }
    }
    return svg(W, H, s, 'fig-bar');
  }
  /* 접은 종이와 구멍: 원래 종이는 점선, 접힌 네 겹은 오른쪽 위 한 칸 */
  function foldedFig(holes) {
    var S = 58, x0 = 76, y0 = 22;         /* 접힌 종이(한 칸)의 왼쪽 위 */
    var W = 220, H = 172;
    var s = '';
    s += '<rect x="' + (x0 - S) + '" y="' + y0 + '" width="' + (2 * S) + '" height="' + (2 * S) +
      '" class="fg-dashbox" rx="3"/>';
    s += rect(x0, y0, S, S, 'fg-cell');
    s += line(x0, y0, x0, y0 + S, 'fg-dash');
    s += line(x0, y0 + S, x0 + S, y0 + S, 'fg-dash');
    s += tx(x0 + S - 3, y0 + S / 2 + 3, '접은 선', 'fg-unit', 'end');
    holes.forEach(function (h) {
      s += circ(x0 + h[0] * S / 50, y0 + h[1] * S / 50, 3.2, 'fg-dot2');
    });
    s += tx(W / 2, H - 6, '네 겹이 된 종이', 'fg-note', 'middle');
    return svg(W, H, s, 'fig-turn');
  }
  /* ================================================================
     1. 숫자 카드로 만든 가장 큰 수와 가장 작은 수의 차 (3점)
     ================================================================ */
  def('g46cardBig', function (rng) {
    var pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    var cards = rng.shuffle(pool).slice(0, 4);
    if (cards.every(function (v) { return v === 0; })) cards = [1, 2, 3, 4];
    var desc = cards.slice().sort(function (a, b) { return b - a; });
    var asc = cards.slice().sort(function (a, b) { return a - b; });
    if (asc[0] === 0) { asc = [asc[1], 0].concat(asc.slice(2)); }
    var big = Number(desc.join('')), small = Number(asc.join(''));
    var num = big - small;
    var stem = ['숫자 카드 4장을 한 번씩만 사용하여 네 자리 수를 만들려고 합니다. 만들 수 있는 가장 큰 수와 가장 작은 수의 차는 얼마입니까? (0은 맨 앞에 올 수 없습니다.)'];
    return mcNum(rng, stem, fig(cardsFig(cards)), num, '', [big + small, num + 90, num - 90, big],
      '가장 큰 수는 카드를 큰 수부터 늘어놓은 ' + comma(big) + ', 가장 작은 수는 작은 수부터 늘어놓은 ' +
      comma(small) + '입니다. ' + comma(big) + ' − ' + comma(small) + ' = ' + comma(num) + '입니다.',
      { num: num, cards: cards, big: big, small: small });
  });

  /* ================================================================
     2. 두 각의 합과 차 (3점)
     ================================================================ */
  def('g46angleSumDiff', function (rng) {
    var small = rng.pick([25, 30, 35, 40, 45, 50, 55, 60, 65]);
    var diff = rng.pick([10, 20, 30, 40, 50, 60, 70]);
    var big = small + diff, sum = big + small;
    if (sum > 179) { diff = 20; big = small + diff; sum = big + small; }
    var stem = ['두 각의 크기의 합은 ' + sum + '°이고, 두 각의 크기의 차는 ' + diff +
      '°입니다. 두 각 중에서 큰 각의 크기는 몇 도입니까?'];
    return mcNum(rng, stem, [], big, '도', [small, sum, diff + small * 2, sum - big / 2],
      '큰 각은 (합 + 차) ÷ 2 = (' + sum + ' + ' + diff + ') ÷ 2 = ' + big + '°이고, 작은 각은 ' +
      big + ' − ' + diff + ' = ' + small + '°입니다.',
      { num: big, sum: sum, diff: diff, big: big, small: small });
  });

  /* ================================================================
     3. 나머지가 가장 클 때의 어떤 수 (3점)
     ================================================================ */
  def('g46divRemMax', function (rng) {
    var d = rng.pick([4, 5, 6, 7, 8, 9]);
    var q = rng.int(11, 28);
    var n = d * q + (d - 1);
    var stem = ['어떤 수를 ' + d + ro(d) + ' 나누었을 때 몫이 ' + q + '입니다. 나머지가 될 수 있는 수 중에서 가장 클 때, 어떤 수는 얼마입니까?'];
    return mcNum(rng, stem, [], n, '', [d * q, n + 1, d * q + 1, n - 2],
      d + ro(d) + ' 나눌 때 나머지는 0부터 ' + (d - 1) + '까지이므로 가장 큰 나머지는 ' + (d - 1) +
      '입니다. 어떤 수 = ' + d + ' × ' + q + ' + ' + (d - 1) + ' = ' + n + '입니다.',
      { num: n, d: d, q: q });
  });

  /* ================================================================
     4. 격자 도형을 밀었을 때 겹치는 칸 (3점)
     ================================================================ */
  def('g46slideMove', function (rng) {
    function block(r0, c0, h, w) {
      var out = [];
      for (var r = 0; r < h; r++) for (var c = 0; c < w; c++) out.push([r0 + r, c0 + c]);
      return out;
    }
    var shapes = [
      block(2, 1, 2, 4), block(2, 1, 3, 3), block(2, 1, 2, 3),
      block(2, 1, 3, 2), block(2, 1, 2, 2), block(1, 2, 3, 3)
    ];
    var cands = [];
    shapes.forEach(function (cells) {
      for (var dx = 1; dx <= 2; dx++) {
        for (var dy = 1; dy <= 2; dy++) {
          var moved = cells.map(function (rc) { return [rc[0] - dy, rc[1] + dx]; });
          var okGrid = moved.every(function (rc) { return rc[0] >= 0 && rc[1] <= 5; });
          if (!okGrid) continue;
          var set = {};
          moved.forEach(function (rc) { set[rc[0] + ',' + rc[1]] = 1; });
          var ov = cells.filter(function (rc) { return set[rc[0] + ',' + rc[1]]; }).length;
          if (ov >= 2 && ov <= 4) cands.push({ cells: cells, dx: dx, dy: dy, ov: ov, set: set });
        }
      }
    });
    var pick = cands[rng.int(0, cands.length - 1)];
    var cells = pick.cells, dx = pick.dx, dy = pick.dy, overlap = pick.ov;
    var list = cells.filter(function (rc) { return pick.set[rc[0] + ',' + rc[1]]; })
      .map(function (rc) { return (rc[0] + 1) + '행 ' + (rc[1] + 1) + '열'; });
    var stem = ['그림과 같이 격자에 그린 도형을 오른쪽으로 ' + dx + '칸, 위로 ' + dy +
      '칸 밀었습니다. 처음 도형과 겹치는 칸은 모두 몇 칸입니까?'];
    return mcNum(rng, stem, fig(gridShapeFig(cells)), overlap, '칸',
      [cells.length, overlap + 1, Math.max(1, overlap - 1), dx * dy],
      '도형을 오른쪽으로 ' + dx + '칸, 위로 ' + dy + '칸 밀면 처음 도형과 겹치는 칸은 ' +
      list.join(', ') + '로 모두 ' + overlap + '칸입니다.',
      { num: overlap, cells: cells, dx: dx, dy: dy });
  });

  /* ================================================================
     5. 막대그래프 읽기 (3점)
     ================================================================ */
  def('g46barRead', function (rng) {
    var labels = ['1반', '2반', '3반', '4반', '5반'];
    var vals = rng.shuffle([32, 38, 45, 51, 58, 62, 67, 71]).slice(0, 5);
    var hi = vals.indexOf(Math.max.apply(null, vals));
    var lo = vals.indexOf(Math.min.apply(null, vals));
    var num = vals[hi] - vals[lo];
    var stem = ['막대그래프는 5개 반이 모은 사과의 수를 나타낸 것입니다. 사과를 가장 많이 모은 반과 가장 적게 모은 반의 사과 수의 차는 몇 개입니까?'];
    return mcNum(rng, stem, fig(barFig(labels, vals, { unit: '개', step: 10 })), num, '개',
      [vals[hi], num + 10, num - 10, vals[hi] + vals[lo]],
      '가장 많은 반은 ' + labels[hi] + '의 ' + vals[hi] + '개, 가장 적은 반은 ' + labels[lo] + '의 ' +
      vals[lo] + '개이므로 ' + vals[hi] + ' − ' + vals[lo] + ' = ' + num + '개입니다.',
      { num: num, vals: vals });
  });

  /* ================================================================
     6. 다섯 자리 디지털 수 180° 돌리기 (4점)
     ================================================================ */
  var ROT_MAP = { '0': '0', '1': '1', '2': '2', '5': '5', '6': '9', '8': '8', '9': '6' };
  function rotate180(str) {
    var out = '';
    for (var i = str.length - 1; i >= 0; i--) {
      var c = ROT_MAP[str.charAt(i)];
      if (c === undefined) return null;
      out += c;
    }
    return out;
  }
  def('g46digitalFive', function (rng) {
    /* 0~9 중 5장, 서로 다른 숫자, 180° 돌린 수가 처음보다 작아지는 경우를 모은다 */
    var groups = {};
    var S = ['0', '1', '2', '5', '6', '8', '9'];
    for (var a = 1; a < S.length; a++) {
      for (var b = 0; b < S.length; b++) {
        for (var c = 0; c < S.length; c++) {
          for (var d = 0; d < S.length; d++) {
            for (var e = 1; e < S.length; e++) {
              var ds = [S[a], S[b], S[c], S[d], S[e]];
              var uniq = {};
              ds.forEach(function (x) { uniq[x] = 1; });
              if (Object.keys(uniq).length < 5) continue;
              var n = Number(ds.join(''));
              var r = rotate180(String(n));
              if (r === null || r.charAt(0) === '0') continue;
              var diff = n - Number(r);
              if (diff <= 0) continue;
              if (!groups[diff]) groups[diff] = [];
              groups[diff].push(n);
            }
          }
        }
      }
    }
    var keys = Object.keys(groups).filter(function (k) { return groups[k].length >= 3; });
    var target = Number(rng.pick(keys));
    var list = groups[target].sort(function (x, y) { return x - y; });
    var num = list[list.length - 1];
    var stem = ['0부터 9까지의 수 카드 중에서 서로 다른 5장을 골라 한 번씩만 사용하여 다섯 자리 수를 만들었습니다. 이 수를 시계 방향으로 180°만큼 돌렸더니 처음 수보다 ' +
      comma(target) + '만큼 작은 수가 되었습니다. 처음 수가 될 수 있는 수 중에서 가장 큰 수를 구하시오. (0은 맨 앞에 올 수 없고, 돌린 수도 다섯 자리 수입니다.)'];
    /* 헷갈릴 만한 오답: 같은 조건의 다른 수 + 한 자리만 바꾼 수 */
    var wrongs = [];
    list.forEach(function (v) { if (v !== num && wrongs.indexOf(v) < 0) wrongs.push(v); });
    var ds = String(num).split('');
    for (var i = 0; i < 5; i++) {
      for (var k = 0; k < S.length; k++) {
        var nd = ds.slice(); nd[i] = S[k];
        var s2 = nd.join('');
        if (s2 === String(num) || s2.charAt(0) === '0' || s2.charAt(4) === '0') continue;
        var uq2 = {};
        nd.forEach(function (c) { uq2[c] = 1; });
        if (Object.keys(uq2).length < 5) continue;
        var v2 = Number(s2);
        if (wrongs.indexOf(v2) < 0) wrongs.push(v2);
      }
    }
    wrongs = wrongs.slice(0, 6);
    return mcNum(rng, stem, fig(cards0to9()), num, '', wrongs,
      '180° 돌리면 숫자의 차례가 거꾸로 되고 6은 9로, 9는 6으로 바뀝니다. 돌렸을 때 ' + comma(target) +
      '만큼 작아지는 수는 ' + list.slice(0, 5).join(', ') + (list.length > 5 ? ' …' : '') +
      ' 등이고, 그중 가장 큰 수는 ' + comma(num) + '입니다.',
      { num: num, target: target, all: list });
  });

  /* ================================================================
     7. 한 점에서 겹친 두 각 (4점)
     ================================================================ */
  def('g46angleAround', function (rng) {
    var a, b, c, d, g = 0;
    do {
      b = rng.int(35, 70);
      a = rng.int(25, 55);
      c = rng.int(20, 50);
      d = 180 - a - b - c;
    } while ((d < 20 || d > 70) && g++ < 200);
    if (d < 20 || d > 70) { a = 35; b = 55; c = 30; d = 60; }
    var x = a + b, y = b + c + d;
    var stem = ['한 직선 위의 한 점 O에서 세 개의 반직선을 그었습니다. 그림에서 두 호가 나타내는 각의 크기가 ' + x +
      '°와 ' + y + '°일 때, 각 가의 크기는 몇 도입니까?'];
    var figSvg = raysLineFig([a, b, c, d], [
      { i: 0, j: 2, R: 82, label: x + '°' },
      { i: 1, j: 4, R: 62, label: y + '°' },
      { i: 1, j: 2, R: 34, label: '?' }
    ]);
    return mcNum(rng, stem, fig(figSvg), b, '도',
      [x + y, 180 - x - y, x - a, y - b - c],
      '한 직선이 이루는 각의 크기는 180°입니다. 두 호의 각을 더하면 ' + x + ' + ' + y + ' = ' + (x + y) +
      '°인데, 이 값은 두 호가 겹친 각 가를 두 번 센 것이므로 180°보다 큽니다. 따라서 각 가 = ' + (x + y) +
      ' − 180 = ' + b + '°입니다.',
      { num: b, a: a, b: b, c: c, d: d, x: x, y: y });
  });

  /* ================================================================
     8. 정사각형 종이 3장을 겹친 각 (4점)
     ================================================================ */
  def('g46squareOverlap', function (rng) {
    var g1 = rng.int(18, 38), g2 = rng.int(18, 38);
    while (g1 + g2 > 72 || g1 === g2 || g1 + 2 * g2 === 90 || 2 * g1 + g2 === 90) {
      g1 = rng.int(18, 38); g2 = rng.int(18, 38);
    }
    var g3 = 90 - g1 - g2;
    var t1 = 0, t2 = 90 + g1, t3 = 180 + g1 + g2;
    var stem = ['모양과 크기가 같은 정사각형 종이 3장을 한 점에 꼭짓점이 오도록 겹쳐 놓았습니다. 그림에서 두 각의 크기가 ' +
      g1 + '°와 ' + g2 + '°일 때, 각 가의 크기는 몇 도입니까?'];
    return mcNum(rng, stem, fig(threeSquaresFig([t1, t2, t3], [g1, g2, null])), g3, '도',
      [g1 + g2, 180 - g1 - g2, 90 - g1, 45],
      '정사각형의 한 꼭짓점의 각은 90°이므로 세 정사각형의 각을 모두 합하면 90 × 3 = 270°입니다. ' +
      '한 점 주위의 각의 합은 360°이므로 가 = 360 − 270 − ' + g1 + ' − ' + g2 + ' = ' + g3 + '°입니다.',
      { num: g3, g1: g1, g2: g2 });
  });

  /* ================================================================
     9. 사다리꼴을 이어 붙여 만든 정다각형 (4점)
     ================================================================ */
  def('g46trapezRegular', function (rng) {
    var cand = [{ t: 54, n: 5 }, { t: 60, n: 6 }, { t: 72, n: 10 }, { t: 75, n: 12 }, { t: 80, n: 18 }];
    var pick = rng.pick(cand);
    var t = pick.t, n = pick.n;
    var k = Math.min(4, n - 1);
    var stem = ['모양과 크기가 같은 사다리꼴을 겹치지 않게 이어 붙여 빨간색 선을 변으로 하는 정다각형을 만들었습니다. 사다리꼴의 한 각의 크기가 ' +
      t + '°일 때, 이 정다각형은 몇 각형입니까?'];
    var ws = [n + 2, n - 2, n + 5, n - 5, n + 4].filter(function (v) { return v > 2 && v !== n; });
    return mcNum(rng, stem, fig(trapezoidChain(n, t, k)), n, '각형', ws,
      '빨간색 선이 만나는 꼭짓점마다 사다리꼴의 각이 두 개씩 모이므로 정다각형의 한 내각은 ' +
      t + ' × 2 = ' + (2 * t) + '°입니다. 정다각형의 한 내각이 ' + (2 * t) + '°이면 (한 외각) = 180 − ' +
      (2 * t) + ' = ' + (180 - 2 * t) + '°이므로 ' + (180 - 2 * t) + ' × □ = 360에서 □ = ' + n + '입니다.',
      { num: n, t: t, n: n });
  });

  /* ================================================================
     10. 곱셈 복면산 (4점)
     ================================================================ */
  def('g46mulCrypt', function (rng) {
    var SYM = ['가', '나', '다'];
    var found = null, guard = 0;
    while (guard++ < 400 && !found) {
      var a0 = rng.int(1, 9), a1 = rng.int(0, 9), a2 = rng.int(0, 9);
      var b1 = rng.int(1, 9), b2 = rng.int(1, 9);
      var A = a0 * 100 + a1 * 10 + a2, B = b1 * 10 + b2;
      var P1 = A * b2, P2 = A * b1, P = A * B;
      if (P1 < 100 || P1 > 999) continue;
      if (P2 < 1000 || P2 > 9999) continue;
      if (P < 10000 || P > 99999) continue;
      if (a0 === a1 || a1 === a2 || a0 === a2) continue;
      var rows = [String(A), String(B), String(P1), String(P2), String(P)];
      /* 가릴 수 있는 자리: 맨 앞자리는 빼고 */
      var spots = [];
      [[0, 1], [0, 2], [1, 1], [2, 1], [2, 2], [3, 1], [3, 2], [3, 3], [4, 2], [4, 3], [4, 4]]
        .forEach(function (sp) {
          if (sp[1] < rows[sp[0]].length) spots.push(sp);
        });
      var chosen = rng.shuffle(spots).slice(0, 3);
      var digits = chosen.map(function (sp) { return Number(rows[sp[0]].charAt(sp[1])); });
      var uq = {};
      digits.forEach(function (v) { uq[v] = 1; });
      if (Object.keys(uq).length < 3) continue;
      /* 유일해인지 확인 */
      var sols = 0, sol = null;
      for (var x = 0; x < 10; x++) {
        for (var y = 0; y < 10; y++) {
          if (y === x) continue;
          for (var z = 0; z < 10; z++) {
            if (z === x || z === y) continue;
            var map = {};
            map[SYM[0]] = x; map[SYM[1]] = y; map[SYM[2]] = z;
            var ok = true, nums = [];
            for (var li = 0; li < rows.length && ok; li++) {
              var s = '', ln = rows[li];
              for (var ci = 0; ci < ln.length; ci++) {
                var ch = ln.charAt(ci), hit = -1;
                for (var m = 0; m < chosen.length; m++) {
                  if (chosen[m][0] === li && chosen[m][1] === ci) hit = m;
                }
                s += hit >= 0 ? String(map[SYM[hit]]) : ch;
              }
              nums.push(Number(s));
            }
            if (nums[0] % 100 < 10 && rows[0].length === 3) { /* 앞자리 0 방지 */ }
            if (String(nums[0]).length !== 3 || String(nums[1]).length !== 2) ok = false;
            if (String(nums[2]).length !== 3 || String(nums[3]).length !== 4) ok = false;
            if (String(nums[4]).length !== 5) ok = false;
            if (ok) {
              var A2 = nums[0], B2 = nums[1];
              if (A2 * (B2 % 10) !== nums[2]) ok = false;
              if (A2 * Math.floor(B2 / 10) !== nums[3]) ok = false;
              if (A2 * B2 !== nums[4]) ok = false;
            }
            if (ok) { sols++; sol = [x, y, z]; }
          }
        }
      }
      if (sols !== 1) continue;
      found = { rows: rows, chosen: chosen, digits: digits, sol: sol, A: A, B: B };
    }
    if (!found) {
      /* 306 × 43 = 13158 에서 306의 0, 43의 3, 13158의 1 을 가린다 */
      found = { rows: ['306', '43', '918', '1224', '13158'], chosen: [[0, 1], [1, 1], [4, 2]],
        digits: [0, 3, 1], sol: [0, 3, 1], A: 306, B: 43 };
    }
    var rowsOut = found.rows.map(function (t, li) {
      var out = '';
      for (var ci = 0; ci < t.length; ci++) {
        var hit = -1;
        found.chosen.forEach(function (sp, m) { if (sp[0] === li && sp[1] === ci) hit = m; });
        out += hit >= 0 ? SYM[hit] : t.charAt(ci);
      }
      return out;
    });
    var grid = [
      { t: rowsOut[0] },
      { t: rowsOut[1], op: '×' },
      { t: '', rule: true },
      { t: rowsOut[2] },
      { t: rowsOut[3] },
      { t: '', rule: true },
      { t: rowsOut[4] }
    ];
    var sum = found.sol[0] + found.sol[1] + found.sol[2];
    var stem = ['다음 식에서 가, 나, 다는 서로 다른 숫자를 나타냅니다. 가 + 나 + 다의 값을 구하시오.'];
    return mcNum(rng, stem, fig(cipherGrid(grid)), sum, '',
      [sum + 1, sum - 1, sum + 2, found.sol[0] + found.sol[1]],
      '세 자리 수 ' + found.A + ' × ' + found.B + ' = ' + (found.A * found.B) + '에서 가 = ' +
      found.sol[0] + ', 나 = ' + found.sol[1] + ', 다 = ' + found.sol[2] + '이므로 합은 ' + sum + '입니다.',
      { num: sum, A: found.A, B: found.B, rows: found.rows, chosen: found.chosen, sol: found.sol });
  });

  /* ================================================================
     11. 약속된 연산 { } · [ ] (4점)
     ================================================================ */
  def('g46promiseQuotRem', function (rng) {
    function q(n, d) { return Math.floor(n / d); }
    function r(n, d) { return n % d; }
    var A = null, big = 0, small = 0, guard = 0;
    while (guard++ < 300 && A === null) {
      var cand = rng.int(10, 99);
      var b = q(cand, 5) + q(cand, 7), sm = r(cand, 5) + r(cand, 7);
      if (sm > 9) continue;
      var same = 0;
      for (var n = 10; n <= 99; n++) {
        if (q(n, 5) + q(n, 7) === b && r(n, 5) + r(n, 7) === sm) same++;
      }
      if (same === 1) { A = cand; big = b; small = sm; }
    }
    if (A === null) { A = 38; big = q(38, 5) + q(38, 7); small = r(38, 5) + r(38, 7); }
    var e1 = q(25, 5) + q(25, 7), e2 = r(25, 5) + r(25, 7);
    var stem = ['{ }는 { } 안의 수를 5로 나눈 몫과 7로 나눈 몫의 합을 나타내고, [ ]는 5로 나눈 나머지와 7로 나눈 나머지의 합을 나타냅니다.',
      br(), '예를 들어 {25} = 5 + 3 = ' + e1 + ', [25] = 0 + 4 = ' + e2 + '입니다.', br(),
      '{A} = ' + big + ', [A] = ' + small + '인 두 자리 수 A를 구하시오.'];
    return mcNum(rng, stem, [], A, '', [A + 1, A - 1, A + 7, A - 5],
      '두 자리 수를 5와 7로 나눈 몫과 나머지를 차례로 살펴보면 {A} = ' + big + ', [A] = ' + small +
      '인 수는 ' + A + ' 하나뿐입니다. ' + A + ' ÷ 5 = ' + q(A, 5) + ' … ' + r(A, 5) + ', ' +
      A + ' ÷ 7 = ' + q(A, 7) + ' … ' + r(A, 7) + '입니다.',
      { num: A, x1: big, x2: small });
  });

  /* ================================================================
     12. 앨범을 뒤집고 돌리기 (4점)
     ================================================================ */
  def('g46albumFlip', function (rng) {
    /* 오른쪽으로 5번 뒤집기 + 270° 씩 3번(시계 방향) → 머리가 오른쪽을 향한 사람이 똑바로 선다 */
    var need = 90;
    var states = [], want = rng.int(2, 4), used = 0, guard = 0;
    while (used < want && guard++ < 200) {
      states.push([need, rng.int(0, 1)]);
      used++;
    }
    var others = [0, 180, 270];
    while (states.length < 8) {
      states.push([rng.pick(others), rng.int(0, 1)]);
    }
    states = rng.shuffle(states);
    var stem = ['동화가 그림과 같은 앨범을 보고 있습니다. 이 앨범을 오른쪽으로 5번 뒤집은 다음 시계 방향으로 270°만큼 3번 돌렸을 때, 똑바로 서 있는 사람은 모두 몇 명입니까?'];
    return mcNum(rng, stem, fig(albumFig(states)), want, '명',
      [8 - want, want + 1, want - 1, 4],
      '앨범을 오른쪽으로 뒤집는 것은 사람이 머리를 향한 방향을 바꾸지 않습니다. 270°를 3번 돌리면 270 × 3 = 810°이고, 810°는 90°를 한 번 돌린 것과 같습니다. ' +
      '그래서 앨범을 90° 시계 방향으로 돌렸을 때 똑바로 서는 사람, 곧 지금 머리가 오른쪽을 향하고 있는 사람을 세면 ' + want + '명입니다.',
      { num: want, states: states, need: need });
  });

  /* ================================================================
     13. 디지털 식을 180° 돌리기 (4점)
     ================================================================ */
  def('g46digitalExpr', function (rng) {
    var POOL = [];
    ['1', '2', '5', '6', '8', '9'].forEach(function (t1) {
      ['0', '1', '2', '5', '6', '8', '9'].forEach(function (t2) {
        POOL.push(Number(t1 + t2));
      });
    });
    function rotNum(n) {
      var s = rotate180(String(n));
      if (!s || s.charAt(0) === '0') return null;
      return Number(s);
    }
    var found = null, guard = 0;
    while (guard++ < 400 && !found) {
      var fixed = rng.shuffle(POOL.filter(function (v) { return rotNum(v) !== null; })).slice(0, 4);
      var terms = [fixed[0], fixed[1], '□', fixed[2], fixed[3]];
      var sols = [];
      POOL.forEach(function (cand) {
        if (rotNum(cand) === null) return;
        var orig = 0, rot = 0;
        terms.forEach(function (t) { orig += t === '□' ? cand : t; });
        for (var i = terms.length - 1; i >= 0; i--) {
          var t = terms[i];
          rot += t === '□' ? rotNum(cand) : rotNum(t);
        }
        if (orig === rot) sols.push(cand);
      });
      if (sols.length === 1 && rotNum(sols[0]) !== null) found = { terms: terms, num: sols[0] };
    }
    if (!found) found = { terms: [16, 25, '□', 52, 61], num: 69 };
    var chars = [];
    found.terms.forEach(function (t, i) {
      if (i > 0) chars.push('+');
      if (t === '□') chars.push('□');
      else String(t).split('').forEach(function (c) { chars.push(c); });
    });
    var tot = 0;
    found.terms.forEach(function (t) { tot += t === '□' ? found.num : t; });
    var stem = ['수진이는 다음 식을 그대로 보고 계산했고, 정현이는 다음 식을 시계 방향으로 180°만큼 돌려 놓고 보고 계산했는데 두 사람이 계산한 값이 같았습니다. 수진이가 본 □ 안에 알맞은 두 자리 수를 구하시오.'];
    var w13 = POOL.filter(function (v) { return v !== found.num && rotNum(v) !== null; });
    w13 = rng.shuffle(w13).slice(0, 6);
    return mcNum(rng, stem, fig(digitalExpr(chars)), found.num, '', w13,
      '180° 돌리면 수의 차례가 거꾸로 되고 6은 9로, 9는 6으로 바뀝니다. □ = ' + found.num +
      '일 때 두 식의 값은 모두 ' + tot + '로 같습니다.',
      { num: found.num, terms: found.terms, total: tot });
  });

  /* ================================================================
     14. 눈금 없는 막대그래프 (4점)
     ================================================================ */
  def('g46barCellUnit', function (rng) {
    var labels = ['상록', '한솔', '가람', '북면', '개나리'];
    var counts = rng.shuffle([3, 4, 5, 6, 7, 8, 9]).slice(0, 5);
    var unit = rng.pick([10, 20, 25, 50, 100]);
    var cellsAll = counts.reduce(function (a, b) { return a + b; }, 0);
    var total = cellsAll * unit;
    var idx = rng.int(0, 4);
    var ans = counts[idx] * unit;
    var stem = ['마을별로 모은 사과의 수를 조사하여 막대그래프로 나타내었습니다. 그래프에는 눈금이 없고, 한 칸은 모두 같은 양을 나타냅니다. 다섯 마을에서 모은 사과가 모두 ' +
      comma(total) + '개일 때, ' + labels[idx] + ' 마을에서 모은 사과는 몇 개입니까?'];
    return mcNum(rng, stem, fig(unitBarFig(labels, counts)), ans, '개',
      [cellsAll, ans + unit, ans - unit, total - ans],
      '그래프의 칸을 모두 세면 ' + cellsAll + '칸입니다. ' + cellsAll + '칸이 ' + comma(total) +
      '개이므로 한 칸은 ' + comma(total) + ' ÷ ' + cellsAll + ' = ' + comma(unit) + '개입니다. ' +
      labels[idx] + ' 마을은 ' + counts[idx] + '칸이므로 ' + comma(unit) + ' × ' + counts[idx] + ' = ' +
      comma(ans) + '개입니다.',
      { num: ans, counts: counts, unit: unit, total: total, idx: idx });
  });

  /* ================================================================
     15. 2×2 표에서 소수의 규칙 (4점)
     ================================================================ */
  def('g46tableRule', function (rng) {
    function money2(v) { return (v / 100).toFixed(2); }
    function mkTable(u, d) {
      var rt = u, rb = d, lb = u + d, lt = 2 * u + d;
      return [money2(lt), money2(rt), money2(lb), money2(rb)];
    }
    var t1 = null, t2 = null, t3u = 0, t3d = 0;
    do {
      var u1 = rng.int(120, 480), d1 = rng.int(20, 260);
      var u2 = rng.int(120, 480), d2 = rng.int(20, 260);
      var u3 = rng.int(200, 700), d3 = rng.int(20, 300);
      if (u1 === u2 || d1 === d2) continue;
      t1 = mkTable(u1, d1); t2 = mkTable(u2, d2); t3u = u3; t3d = d3;
    } while (!t1 || !t2);
    var t3 = [money2(2 * t3u + t3d), money2(t3u), money2(t3u + t3d), '③'];
    var ans = money2(t3d);
    var stem = ['다음 표 안의 네 수는 모두 같은 규칙으로 쓰여진 것입니다. 규칙을 찾아 ③에 알맞은 수를 구하여 소수로 나타내시오.'];
    return Exam.mcDec(rng, {
      stem: stem, figs: fig(tablesFig([t1, t2, t3])), value: ans, wrongs: [t3u / 100, (2 * t3u + t3d) / 100,
        (t3u + 2 * t3d) / 100, (t3u - t3d) / 100], meta: { num: t3d / 100, u: t3u, d: t3d },
      expl: '왼쪽 위의 수에서 왼쪽 아래의 수를 빼면 오른쪽 위의 수가 되고, 왼쪽 아래의 수에서 오른쪽 아래의 수를 빼도 오른쪽 위의 수가 됩니다. ' +
        '그러므로 ③ = ' + money2(t3d) + '입니다.'
    });
  });

  /* ================================================================
     16. 두 막대그래프로 판매 금액 구하기 (5점)
     ================================================================ */
  def('g46twoBarChain', function (rng) {
    var labels = ['월', '화', '수', '목', '금'];
    var jelly = [], candy = [], i;
    for (i = 0; i < 5; i++) {
      if (i === 3) continue;
      jelly.push(rng.int(42, 88));
      candy.push(rng.int(35, 78));
    }
    /* 목요일: 젤리 J, 사탕 C, J + C = k */
    var J = rng.int(55, 85), C = rng.int(30, 60);
    var k = J + C;
    jelly.splice(3, 0, J); candy.splice(3, 0, C);
    var rev = jelly.map(function (j, idx) { return 500 * j + 400 * candy[idx]; });
    var hi = 0, lo = 0;
    for (i = 1; i < 5; i++) { if (rev[i] > rev[hi]) hi = i; if (rev[i] < rev[lo]) lo = i; }
    var num = rev[hi] - rev[lo];
    var stem = ['어떤 가게에서 월요일부터 금요일까지 판 젤리와 사탕의 수와 판매 금액을 조사하여 나타내었습니다. 젤리는 한 개에 500원, 사탕은 한 개에 400원입니다. 목요일에는 젤리와 사탕을 합하여 ' +
      k + '개 팔았습니다. 젤리와 사탕을 합한 판매 금액이 가장 많은 날과 가장 적은 날의 판매 금액의 차이는 얼마입니까?'];
    var figs = [
      { k: 'svg', v: groupBarFig(labels, jelly, candy, { missing: 3, step: 20, title: '요일별 젤리와 사탕의 수' }) },
      { k: 'svg', v: valueBarFig(labels, rev, { shown: [3], step: 10000, title: '요일별 판매 금액' }) }
    ];
    return mcNum(rng, stem, figs, num, '원',
      [rev[hi], rev[lo], num + 5000, Math.abs(rev[3] - rev[hi])],
      '목요일: 젤리와 사탕을 합하여 ' + k + '개이고 모두 사탕이라고 하면 ' + comma(400 * k) +
      '원입니다. 실제 판매 금액 ' + comma(rev[3]) + '원과의 차 ' + comma(rev[3] - 400 * k) +
      '원은 젤리를 한 개 더 팔 때마다 100원씩 늘어난 것이므로 젤리는 ' + J + '개, 사탕은 ' + C +
      '개입니다. 날마다 판매 금액을 계산하면 ' + labels.map(function (l, idx) {
        return l + ' ' + comma(rev[idx]) + '원';
      }).join(', ') + '이고, 가장 많은 날과 가장 적은 날의 차는 ' + comma(num) + '원입니다.',
      { num: num, jelly: jelly, candy: candy, rev: rev, k: k });
  });

  /* ================================================================
     17. 수 배열표의 규칙 (5점)
     ================================================================ */
  def('g46seqArray', function (rng) {
    var rows = 4, cols = 4;
    var r0 = rng.int(1, 4), sR = rng.int(2, 5);
    var c0 = rng.int(1, 3), sC = rng.int(2, 5);
    var grid = [];
    for (var i = 0; i < rows; i++) {
      grid.push([]);
      for (var j = 0; j < cols; j++) {
        if (i === 0) grid[i][j] = r0 + j * sR;
        else if (j === 0) grid[i][j] = c0 + i * sC;
        else grid[i][j] = grid[i - 1][j] + grid[i][j - 1];
      }
    }
    var blanks = {};
    blanks['3,3'] = 1;
    var stem = ['다음 수 배열표는 어떤 규칙에 따라 수를 적은 것입니다. 규칙을 찾아 빈칸에 알맞은 수를 구하시오.'];
    var ans = grid[3][3];
    return mcNum(rng, stem, fig(arrayTabFig(grid, blanks)), ans, '',
      [grid[3][2] + grid[2][3], grid[2][2], ans + grid[3][2], ans - grid[3][2]],
      '각 수는 바로 왼쪽 수와 바로 위 수를 더한 수입니다. ' + grid[2][3] +
      josaNum(grid[2][3], '과', '와') + ' ' + grid[3][2] + josaNum(grid[3][2], '을', '를') +
      ' 더하면 ' + ans + '입니다.',
      { num: ans, grid: grid });
  });

  /* ================================================================
     18. 정다각형의 내각과 외각 (5점)
     ================================================================ */
  def('g46polygonInterior', function (rng) {
    var k = rng.pick([2, 3, 4, 5, 8]);
    var n = 2 * (k + 1);
    var inner = 180 * k / (k + 1), outer = 180 / (k + 1);
    var stem = ['어느 정다각형에서 한 내각의 크기는 한 외각의 크기의 ' + k + '배입니다. 이 정다각형은 몇 각형입니까?'];
    return mcNum(rng, stem, [], n, '각형',
      [n + 2, n - 2, k + 2, 360 / inner],
      '한 내각과 한 외각의 크기의 합은 180°이므로 한 외각은 180 ÷ (' + k + ' + 1) = ' + outer +
      '°입니다. 정다각형의 한 외각의 크기가 ' + outer + '°이면 ' + outer + ' × □ = 360에서 □ = ' + n + '입니다.',
      { num: n, k: k, n: n, inner: inner, outer: outer });
  });

  /* ================================================================
     19. 8이 들어 있는 수의 개수 (5점)
     ================================================================ */
  def('g46digit8Count', function (rng) {
    var N = rng.pick([200, 300, 400, 500]);
    var count = 0;
    for (var n = 1; n <= N; n++) if (String(n).indexOf('8') >= 0) count++;
    var stem = ['1부터 ' + N + '까지의 수 중에서 8이 들어 있는 수는 모두 몇 개입니까?'];
    return mcNum(rng, stem, [], count, '개',
      [count + 19, count - 19, count + 1, count - 1],
      '1부터 99까지에서 8이 들어 있는 수는 일의 자리가 8인 수 10개와 십의 자리가 8인 수 10개 중 88을 한 번 빼서 19개입니다. ' +
      '100부터 ' + (N - 1) + '까지도 백의 자리마다 19개씩이므로 19 × ' + (N / 100) + ' = ' + count + '개입니다.',
      { num: count, N: N });
  });

  /* ================================================================
     20. 몇 분 간격으로 출발하는 버스의 수 (5점)
     ================================================================ */
  def('g46intervalTime', function (rng) {
    var sh = rng.int(8, 10), sm = rng.pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
    var iv = rng.pick([5, 10, 15, 20]);
    var start = sh * 60 + sm;
    var add = iv * rng.int(4, 8);
    var end = start + add;
    var cnt = Math.floor((end - start) / iv) + 1;
    var eh = Math.floor(end / 60), em = end % 60;
    var stem = ['버스가 오전 ' + sh + '시 ' + sm + '분부터 ' + iv + '분 간격으로 출발합니다. 오전 ' +
      eh + '시 ' + em + '분까지 출발하는 버스는 모두 몇 대입니까?'];
    return mcNum(rng, stem, fig(Fig.clock(sh, sm)), cnt, '대',
      [cnt + 1, cnt - 1, Math.floor(add / iv), add / iv + 1],
      '오전 ' + sh + '시 ' + sm + '분부터 ' + eh + '시 ' + em + '분까지는 ' + add + '분입니다. ' +
      add + ' ÷ ' + iv + ' = ' + (add / iv) + '이므로 ' + iv + '분 간격으로 ' + (add / iv) +
      '번 더 출발하고, 처음 버스까지 세면 ' + cnt + '대입니다.',
      { num: cnt, start: start, interval: iv, end: end });
  });

  /* ================================================================
     21. 조건에 맞게 줄 세우는 경우의 수 (6점)
     ================================================================ */
  def('g46arrangeCount', function (rng) {
    var names = ['가영', '나래', '다온', '하람', '소율'];
    var mode = rng.pick(['adjacent', 'frontBack', 'noFrontAdjacent']);
    function perms(arr) {
      if (arr.length <= 1) return [arr];
      var out = [];
      arr.forEach(function (v, i) {
        var rest = arr.slice(0, i).concat(arr.slice(i + 1));
        perms(rest).forEach(function (p) { out.push([v].concat(p)); });
      });
      return out;
    }
    var all = perms(names);
    function nm(s, withB, noB) { return s + (hasBatchim(s) ? withB : noB); }
    var cond = '', ok;
    if (mode === 'adjacent') {
      var a = names[0], b = names[1];
      cond = nm(a, '과', '와') + ' ' + nm(b, '은', '는') + ' 서로 이웃하여 섭니다.';
      ok = function (p) { return Math.abs(p.indexOf(a) - p.indexOf(b)) === 1; };
    } else if (mode === 'frontBack') {
      var c = names[2];
      cond = nm(c, '은', '는') + ' 맨 앞에 서지 않고, ' + nm(names[3], '은', '는') + ' 맨 뒤에 섭니다.';
      ok = function (p) { return p[0] !== c && p[4] === names[3]; };
    } else {
      var d = names[0];
      cond = nm(d, '은', '는') + ' ' + names[1] + ' 바로 앞에 섭니다.';
      ok = function (p) { return p[p.indexOf(names[1]) - 1] === d; };
    }
    var cnt = all.filter(ok).length;
    var stem = ['가영, 나래, 다온, 하람, 소율 다섯 사람이 한 줄로 서려고 합니다. ' + cond +
      ' 이렇게 줄을 서는 경우는 모두 몇 가지입니까?'];
    return mcNum(rng, stem, [], cnt, '가지',
      [cnt + 6, cnt - 6, 120, cnt * 2],
      '다섯 사람이 줄을 서는 경우는 모두 5 × 4 × 3 × 2 × 1 = 120가지입니다. 그중 조건을 만족하는 경우를 ' +
      '차례로 세면 ' + cnt + '가지입니다.',
      { num: cnt, mode: mode, names: names });
  });

  /* ================================================================
     22. 앞의 두 수를 더하는 규칙 (6점)
     ================================================================ */
  def('g46seqSum', function (rng) {
    var a1 = rng.int(1, 4), a2 = rng.int(a1 + 1, 6);
    var seq = [a1, a2];
    for (var i = 2; i < 10; i++) seq.push(seq[i - 1] + seq[i - 2]);
    var shown = seq.slice(0, 6);
    var ans = seq[9];
    var stem = ['어떤 수의 규칙은 앞의 두 수를 더한 수가 다음에 오는 것입니다. ' + shown.join(', ') +
      josaNum(shown[shown.length - 1], '과', '와') + ' 같이 수가 이어질 때, 열 번째 수는 얼마입니까?'];
    return mcNum(rng, stem, [], ans, '',
      [seq[8], ans + seq[8], ans - seq[8], seq[8] * 2],
      '수를 차례로 이어 가면 ' + seq.join(', ') + '이므로 열 번째 수는 ' + ans + '입니다.',
      { num: ans, seq: seq });
  });

  /* ================================================================
     23. 나누어떨어지는 수의 개수 (6점)
     ================================================================ */
  def('g46condCount', function (rng) {
    var m1 = rng.pick([4, 6, 8, 9]);
    var m2list = [12, 18, 24, 36, 45].filter(function (v) { return v % m1 !== 0; });
    var m2 = rng.pick(m2list);
    var N = rng.pick([200, 300, 400, 500, 600]);
    var cnt = 0;
    for (var n = 1; n <= N; n++) if (n % m1 === 0 && n % m2 !== 0) cnt++;
    var stem = ['1부터 ' + N + '까지의 수 중에서 ' + m1 + ro(m1) + ' 나누어떨어지고 ' + m2 +
      ro(m2) + '는 나누어떨어지지 않는 수는 모두 몇 개입니까?'];
    return mcNum(rng, stem, [], cnt, '개',
      [cnt + Math.floor(N / m1) - Math.floor(N / m2), N / m1, cnt - 5, cnt + m2],
      m1 + ro(m1) + ' 나누어떨어지는 수는 ' + Math.floor(N / m1) + '개이고, ' + m1 + '과 ' + m2 +
      '로 모두 나누어떨어지는 수(' + Exam.lcm(m1, m2) + '의 배수)는 ' + Math.floor(N / Exam.lcm(m1, m2)) +
      '개입니다. ' + Math.floor(N / m1) + ' − ' + Math.floor(N / Exam.lcm(m1, m2)) + ' = ' + cnt + '개입니다.',
      { num: cnt, m1: m1, m2: m2, N: N });
  });

  /* ================================================================
     24. 접은 종이에 뚫은 구멍의 수 (6점)
     ================================================================ */
  def('g46foldHole', function (rng) {
    /* 가운데에서 한 번 접고 다시 한 번 접어 네 겹, 구멍은 접은 선 위의 것 1개 + 보통 1개 */
    var holes = [[0, 26], [20, 30]];
    var pts = {};
    holes.forEach(function (h) {
      [[h[0], h[1]], [-h[0], h[1]], [h[0], -h[1]], [-h[0], -h[1]]]
        .forEach(function (p) { pts[p[0] + ',' + p[1]] = 1; });
    });
    var cnt = Object.keys(pts).length;
    var stem = ['그림과 같이 정사각형 종이를 가운데에서 반으로 한 번 접고, 다시 반으로 한 번 접어 네 겹이 되게 한 뒤 구멍 2개를 뚫었습니다. 종이를 모두 펴면 구멍은 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(foldedFig(holes)), cnt, '개',
      [8, cnt + 2, cnt - 1, 4],
      '접은 선 위에 뚫은 구멍은 위아래로만 겹쳐져 2개가 되고, 접은 선에서 떨어진 구멍은 네 겹 모두에 생겨 4개가 됩니다. ' +
      '그래서 2 + 4 = ' + cnt + '개입니다.',
      { num: cnt, holes: holes });
  });

  /* ================================================================
     25. 1~9 카드로 만드는 덧셈식 (6점)
     ================================================================ */
  var SUM_PUZZLE = null;
  function sumPuzzleTable() {
    if (SUM_PUZZLE) return SUM_PUZZLE;
    var best = null;
    var digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    function permute(arr, acc) {
      if (!arr.length) {
        var a = Number(acc.slice(0, 3).join(''));
        var b = Number(acc.slice(3, 6).join(''));
        var c = Number(acc.slice(6, 9).join(''));
        if (a + b === c && (!best || c > best[2])) best = [a, b, c];
        return;
      }
      for (var i = 0; i < arr.length; i++) {
        permute(arr.slice(0, i).concat(arr.slice(i + 1)), acc.concat([arr[i]]));
      }
    }
    permute(digits, []);
    SUM_PUZZLE = best;
    return best;
  }
  def('g46sumPuzzle', function (rng) {
    var best = sumPuzzleTable();
    var ans = best[2];
    var stem = ['1부터 9까지의 수 카드를 한 번씩만 사용하여 세 자리 수 + 세 자리 수 = 세 자리 수가 되도록 만들었습니다. 합이 될 수 있는 수 중에서 가장 큰 수를 구하시오.'];
    return mcNum(rng, stem, fig(cardsFig([1, 2, 3, 4, 5, 6, 7, 8, 9])), ans, '',
      [ans - 6, ans + 18, ans - 40, best[0]],
      '세 자리 수 두 개를 더해 세 자리 수가 되므로 합은 1000보다 작습니다. 1부터 9까지를 한 번씩 쓰면서 ' +
      '합을 가장 크게 만들면 ' + best[0] + ' + ' + best[1] + ' = ' + ans + '이고, ' + (ans + 1) +
      ' 이상이 되는 경우는 없습니다.',
      { num: ans, a: best[0], b: best[1], sum: best[2] });
  });
})();
