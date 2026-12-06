/* exam-g6-think.js — 초6 3·6·9·12월 심화·경시 100유형의 문제 생성기
   초4 6월(exam-g4-6.js)·초4 12월(exam-g4-think.js)·초5(exam-g5-think.js)와 같은
   잠수네 사고력 시험지 결로, 초6 진도(3월 6-1 초반 / 6월 6-1 총정리 / 9월 6-2 중반 /
   12월 6-2 총정리)에 맞춘 사고력 25유형을 세트마다 한 번씩만 쓴다.
   단순 계산만 하는 문제는 넣지 않는다. 그림은 모두 코드로 그린 SVG이다. */
(function () {
  'use strict';
  if (typeof Exam === 'undefined' || typeof Fig === 'undefined') return;
  var T = Exam.T, BX = Exam.BX, FIG = Exam.FIG;
  var mc = Exam.mc, mcNum = Exam.mcNum, mcDec = Exam.mcDec;
  var def = Exam.def, gcd = Exam.gcd, lcm = Exam.lcm;
  var PI = 3.14;

  function fig(s) { return s ? [FIG(s)] : []; }
  function br() { return { k: 'br' }; }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function svg(w, h, inner, cls) { return Fig.wrap(w, h, inner, cls); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function d2(n) { return Math.round(n * 100) / 100; }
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
    return '<circle class="' + (cls || 'fg-dot') + '" cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r) + '"/>';
  }
  function poly(pts, cls) {
    return '<polygon class="' + (cls || 'fg-line') + '" points="' + pts.map(function (p) {
      return r1(p[0]) + ',' + r1(p[1]);
    }).join(' ') + '"/>';
  }
  function path(d, cls, extra) {
    return '<path class="' + (cls || 'fg-line') + '" d="' + d + '"' + (extra ? ' ' + extra : '') + '/>';
  }

  /* ---- 조사 ---- */
  function josaNum(n, withB, noB) {
    var d = Math.abs(Math.round(n)) % 10;
    return [0, 1, 3, 6, 7, 8].indexOf(d) >= 0 ? withB : noB;
  }
  function ro(n) {
    var d = Math.abs(Math.round(n)) % 10;
    return (d === 0 || d === 3 || d === 6) ? '으로' : '로';
  }
  function decJosa(v, withB, noB) {
    var s = String(v);
    return josaNum(Number(s.charAt(s.length - 1)), withB, noB);
  }
  function perms(arr, k) {
    var out = [];
    (function walk(cur, rest) {
      if (cur.length === k) { out.push(cur.slice()); return; }
      for (var i = 0; i < rest.length; i++) {
        walk(cur.concat([rest[i]]), rest.slice(0, i).concat(rest.slice(i + 1)));
      }
    })([], arr);
    return out;
  }
  function divisors(n) {
    var out = [];
    for (var d = 1; d <= n; d++) if (n % d === 0) out.push(d);
    return out;
  }

  /* ---- 분수 계산 ---- */
  function fs(p) { return p[0] + '/' + p[1]; }
  function nGak(n) {
    var m = { 3: '삼', 4: '사', 5: '오', 6: '육', 7: '칠', 8: '팔', 9: '구', 10: '십', 11: '십일', 12: '십이' };
    return (m[n] || n) + '각형';
  }
  function fred(n, d) { var g = gcd(Math.abs(n), Math.abs(d)) || 1; return [n / g, d / g]; }
  function fadd(a, b) { return fred(a[0] * b[1] + b[0] * a[1], a[1] * b[1]); }
  function fsub(a, b) { return fred(a[0] * b[1] - b[0] * a[1], a[1] * b[1]); }
  function fmul(a, b) { return fred(a[0] * b[0], a[1] * b[1]); }
  function fdiv(a, b) { return fred(a[0] * b[1], a[1] * b[0]); }
  /* 분수 보기: 정답과 겹치지 않는 오답 4개를 채운다 */
  function uniqTokens(correct, cands, n, d, unit) {
    var out = [], seen = {};
    seen[Exam.text(correct)] = 1;
    function add(t) {
      if (!t) return;
      var k = Exam.text(t);
      if (seen[k]) return;
      seen[k] = 1; out.push(t);
    }
    (cands || []).forEach(add);
    var i = 1;
    while (out.length < 4 && i < 80) {
      var pairs = [[n + i, d], [n, d + i], [n + i, d + 1], [n + 1, d + i], [n + i, d - 1], [n - i, d + 1]];
      for (var j = 0; j < pairs.length && out.length < 4; j++) {
        var p = pairs[j];
        if (p[0] <= 0 || p[1] <= 0) continue;
        var t = Exam.fracTok(p[0], p[1]);
        if (unit) t = t.concat([{ k: 't', v: ' ' + unit }]);
        add(t);
      }
      i++;
    }
    return out;
  }
  function fracMC(rng, o) {
    var correct = o.unit ? Exam.fracTok(o.n, o.d).concat([{ k: 't', v: ' ' + o.unit }]) : Exam.fracTok(o.n, o.d);
    var cands = (o.wrongs || []).map(function (w) {
      var t = Exam.fracTok(w[0], w[1]);
      return o.unit ? t.concat([{ k: 't', v: ' ' + o.unit }]) : t;
    });
    return mc(rng, {
      stem: o.stem, figs: o.figs, correct: correct,
      wrongs: uniqTokens(correct, cands, o.n, o.d, o.unit),
      expl: o.expl, meta: o.meta
    });
  }
  function wrongTexts(correct, cands, n) {
    var out = [], seen = {};
    seen[String(correct)] = 1;
    (cands || []).forEach(function (c) {
      var s = String(c);
      if (seen[s]) return;
      seen[s] = 1; out.push(s);
    });
    return out.slice(0, n || 4);
  }

  /* ================================================================
     그림 도우미
     ================================================================ */
  /* 분수 띠 (den칸 중 num칸 색칠, k묶음) */
  function fracBarFig(d, n, k, label) {
    k = k || 1;
    var W = 288, pad = 12, gap = 8, y = 12, h = 26;
    var bw = (W - pad * 2 - gap * (k - 1)) / (k * d);
    var s = '';
    for (var t = 0; t < k; t++) {
      var x0 = pad + t * (d * bw + gap);
      for (var i = 0; i < d; i++) s += rect(x0 + i * bw, y, bw, h, i < n ? 'fg-fill-sq' : 'fg-cell');
      s += rect(x0, y, d * bw, h, 'fg-line');
    }
    if (label) s += tx(W / 2, y + h + 18, label, 'fg-note', 'middle');
    return svg(W, y + h + 26, s, 'fig-strip');
  }
  /* 같은 길이로 자른 막대 (k도막) */
  function pieceBarFig(k, label) {
    var W = 290, pad = 10, y = 14, h = 30;
    var bw = (W - pad * 2) / k;
    var s = '';
    for (var i = 0; i < k; i++) {
      s += rect(pad + i * bw, y, bw, h, i % 2 ? 'fg-cell' : 'fg-fill-sq');
      s += tx(pad + i * bw + bw / 2, y + h + 16, String(i + 1), 'fg-tick', 'middle');
    }
    s += rect(pad, y, bw * k, h, 'fg-line');
    if (label) s += tx(W / 2, y - 2, label, 'fg-note', 'middle');
    return svg(W, y + h + 24, s, 'fig-strip');
  }
  /* 직사각형 (가로·세로 이름표) */
  function rectFig(labW, labH, o) {
    o = o || {};
    var W = 216, H = 134, x = 46, y = 14, w = 128, h = 78;
    var s = rect(x, y, w, h, 'fg-line');
    s += tx(x + w / 2, y + h + 20, labW, 'fg-note', 'middle');
    s += tx(x - 9, y + h / 2 + 4, labH, 'fg-note', 'end');
    if (o.mark) s += tx(x + w / 2, y + h / 2 + 5, o.mark, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-rect2');
  }
  /* 각기둥 (밑면 n각형, 세로로 선 기둥) */
  function prismFig(n, o) {
    o = o || {};
    var W = 236, H = 178, cx = 110, cy = 54, rx = Math.min(72, 30 + n * 5.4), ry = rx * 0.4, h = 78;
    var base = [], i;
    for (i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      base.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    function back(i) { return base[i][1] < cy - 0.6; }
    var s = '';
    for (i = 0; i < n; i++) {
      var p = base[i], q = base[(i + 1) % n];
      s += line(p[0], p[1] + h, q[0], q[1] + h, back(i) && back((i + 1) % n) ? 'fg-dash' : 'fg-line');
    }
    for (i = 0; i < n; i++) s += line(base[i][0], base[i][1], base[i][0], base[i][1] + h, back(i) ? 'fg-dash' : 'fg-line');
    for (i = 0; i < n; i++) {
      s += line(base[i][0], base[i][1], base[(i + 1) % n][0], base[(i + 1) % n][1],
        back(i) && back((i + 1) % n) ? 'fg-dash' : 'fg-line');
    }
    if (o.cut) {
      var yy = cy + h * 0.5;
      s += '<path class="fg-dash2" d="M' + r1(cx - rx - 6) + ',' + r1(yy) + ' Q' + r1(cx) + ',' + r1(yy + 12) +
        ' ' + r1(cx + rx + 6) + ',' + r1(yy) + '"/>';
    }
    if (o.label) s += tx(W / 2, H - 6, o.label, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-prism');
  }
  /* 각뿔 (밑면 n각형 + 꼭짓점) */
  function pyramidFig(n, o) {
    o = o || {};
    var W = 236, H = 186, cx = 112, cy = 140, rx = Math.min(74, 34 + n * 6.4), ry = rx * 0.4, ay = 24;
    var base = [], i;
    for (i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      base.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    function back(i) { return base[i][1] < cy - 0.6; }
    var s = '';
    for (i = 0; i < n; i++) {
      var p = base[i], q = base[(i + 1) % n];
      s += line(p[0], p[1], q[0], q[1], back(i) && back((i + 1) % n) ? 'fg-dash' : 'fg-line');
      s += line(p[0], p[1], cx, ay, back(i) ? 'fg-dash' : 'fg-line');
    }
    s += circ(cx, ay, 2, 'fg-dot');
    if (o.label) s += tx(W / 2, H - 6, o.label, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-pyramid');
  }
  /* 각기둥 전개도 */
  function prismNetFig(n, o) {
    o = o || {};
    var rw = Math.min(34, 250 / n), rh = 46, pad = 14, g = 22;
    var W = pad * 2 + n * rw, H = pad * 2 + g + rh + g + 10;
    var s = '', i;
    for (i = 0; i < n; i++) s += rect(pad + i * rw, pad + g, rw, rh, 'fg-cell');
    s += rect(pad, pad + g, n * rw, rh, 'fg-line');
    for (i = 1; i < n; i++) s += line(pad + i * rw, pad + g, pad + i * rw, pad + g + rh, 'fg-line');
    /* 밑면 두 개 (n각형) */
    var R = rh * 0.42, cx1 = pad + rw / 2, cy1 = pad + g - R - 4, cx2 = W - pad - rw / 2, cy2 = pad + g + rh + R + 4;
    var p1 = [], p2 = [];
    for (i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      p1.push([cx1 + Math.cos(a) * R, cy1 + Math.sin(a) * R * 0.8]);
      p2.push([cx2 + Math.cos(a) * R, cy2 + Math.sin(a) * R * 0.8]);
    }
    s += poly(p1);
    s += poly(p2);
    if (o.label) s += tx(W / 2, H - 2, o.label, 'fg-note', 'middle');
    return svg(W, H + (o.label ? 10 : 0), s, 'fig-net');
  }
  /* 각뿔 전개도 */
  function pyramidNetFig(n, o) {
    o = o || {};
    var W = 250, H = 236, cx = 125, cy = 118, R = 34, L = 62;
    var base = [], i;
    for (i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      base.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
    }
    var s = '';
    for (i = 0; i < n; i++) {
      var p = base[i], q = base[(i + 1) % n];
      var mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      var dx = mx - cx, dy = my - cy, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var ax = mx + dx / len * L, ay = my + dy / len * L;
      s += poly([p, q, [ax, ay]]);
    }
    s += poly(base, 'fg-cell');
    if (o.label) s += tx(W / 2, H - 6, o.label, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-net');
  }
  /* 위에서 본 쌓기나무 (칸마다 높이, 필요하면 숫자/?) */
  function stackTopFig(grid, opts) {
    opts = opts || {};
    var R = grid.length, C = grid[0].length, S = 30, pad = 10;
    var W = C * S + pad * 2, H = R * S + pad * 2 + (opts.label ? 18 : 0);
    var s = '', r, c;
    for (r = 0; r < R; r++) {
      for (c = 0; c < C; c++) {
        var x = pad + c * S, y = pad + r * S, h = grid[r][c];
        s += rect(x, y, S, S, h > 0 ? 'fg-fill-sq' : 'fg-cell');
        if (opts.nums) {
          var v = (opts.hide && opts.hide[r + ',' + c]) ? '?' : String(h);
          s += tx(x + S / 2, y + S / 2 + 5, v, 'fg-cardnum', 'middle');
        }
      }
    }
    if (opts.label) s += tx(W / 2, H - 4, opts.label, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-topview');
  }
  /* 쌓기나무 입체 그림 (grid[r][c] 높이, r=0 뒤) */
  function stackIsoFig(grid, lab) {
    var R = grid.length, C = grid[0].length, u = 17, dx = 9, dy = 8;
    var maxH = 1, r, c, k;
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) if (grid[r][c] > maxH) maxH = grid[r][c];
    var W = 46 + C * u + R * dx, H = 26 + R * dy + maxH * u;
    var baseY = H - 12, ox = 20;
    var s = '';
    for (r = 0; r < R; r++) {
      for (c = 0; c < C; c++) {
        var h = grid[r][c];
        for (k = 0; k < h; k++) {
          var x = ox + c * u + (R - 1 - r) * dx, y = baseY - (R - 1 - r) * dy - (k + 1) * u;
          s += poly([[x, y], [x + u, y], [x + u + dx, y - dy], [x + dx, y - dy]], 'fg-cell');
          s += poly([[x + u, y], [x + u + dx, y - dy], [x + u + dx, y + u - dy], [x + u, y + u]], 'fg-cell');
          s += rect(x, y, u, u, 'fg-cell');
        }
      }
    }
    if (lab) s += tx(W / 2, 12, lab, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-stack');
  }
  /* 한 방향에서 본 모양 (칸 수 = 기둥 높이) */
  function viewFig(heights, label) {
    var S = 17, pad = 12, n = heights.length, m = 0, i, j;
    for (i = 0; i < n; i++) if (heights[i] > m) m = heights[i];
    var need = label ? String(label).length * 12 + 8 : 0;
    var W = Math.max(n * S + pad * 2 + 10, need), H = m * S + pad * 2 + 14;
    var s = '';
    for (i = 0; i < n; i++) {
      for (j = 0; j < heights[i]; j++) {
        s += rect(pad + i * S, H - 14 - (j + 1) * S, S, S, 'fg-fill-sq');
      }
    }
    for (i = 0; i < n; i++) s += line(pad + i * S, H - 14, pad + i * S, H - 14 - m * S, 'fg-dash2');
    if (label) s += tx(W / 2, H - 2, label, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-view');
  }
  /* 원 (반지름·지름 이름표) */
  function circleFig(o) {
    o = o || {};
    var W = 168, H = 152, cx = 84, cy = 74, r = 52;
    var s = circ(cx, cy, r, 'fg-line') + circ(cx, cy, 2.4, 'fg-dot') + tx(cx + 4, cy - 5, 'O');
    if (o.radius) {
      s += line(cx, cy, cx + r, cy, 'fg-mark');
      s += tx(cx + r / 2, cy + 15, o.radius, 'fg-note', 'middle');
    }
    if (o.diameter) {
      s += line(cx - r, cy, cx + r, cy, 'fg-mark');
      s += tx(cx, cy + 16, o.diameter, 'fg-note', 'middle');
    }
    return svg(W, H, s, 'fig-circle2');
  }
  /* 부채꼴 */
  function sectorFig(deg, o) {
    o = o || {};
    var W = 176, H = 158, cx = 82, cy = 128, r = 96;
    var a1 = -deg * Math.PI / 180;
    var ex = cx + r * Math.cos(a1), ey = cy + r * Math.sin(a1);
    var large = deg > 180 ? 1 : 0;
    var s = path('M' + r1(cx) + ',' + r1(cy) + ' L' + r1(cx + r) + ',' + r1(cy) +
      ' A' + r + ',' + r + ' 0 ' + large + ' 0 ' + r1(ex) + ',' + r1(ey) + ' Z', o.plain ? 'fg-line' : 'fg-fill-sq');
    s += line(cx, cy, cx + r, cy, 'fg-line');
    s += line(cx, cy, ex, ey, 'fg-line');
    s += '<path class="fg-arc" d="M' + r1(cx + 26) + ',' + r1(cy) + ' A26,26 0 0 0 ' +
      r1(cx + 26 * Math.cos(a1)) + ',' + r1(cy + 26 * Math.sin(a1)) + '"/>';
    s += tx(cx + 46 * Math.cos(a1 / 2), cy + 46 * Math.sin(a1 / 2) + 4, (o.angle || (deg + '°')), 'fg-angle', 'middle');
    if (o.rlabel) s += tx(cx + r * 0.55, cy + 16, o.rlabel, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-sector');
  }
  /* 고리 모양 (큰 원 - 작은 원) */
  function ringFig(rOut, rIn, o) {
    o = o || {};
    var W = 180, H = 172, cx = 90, cy = 86;
    var s = '<path class="fg-fill-sq" fill-rule="evenodd" d="M' + (cx - rOut) + ',' + cy +
      ' a' + rOut + ',' + rOut + ' 0 1 0 ' + (2 * rOut) + ',0 a' + rOut + ',' + rOut + ' 0 1 0 ' + (-2 * rOut) + ',0 ' +
      'M' + (cx - rIn) + ',' + cy + ' a' + rIn + ',' + rIn + ' 0 1 0 ' + (2 * rIn) + ',0 a' + rIn + ',' + rIn +
      ' 0 1 0 ' + (-2 * rIn) + ',0"/>';
    s += circ(cx, cy, rOut, 'fg-line') + circ(cx, cy, rIn, 'fg-line');
    if (o.out) s += tx(cx, cy - rOut - 6, o.out, 'fg-note', 'middle');
    if (o.in) s += tx(cx, cy + rIn + 14, o.in, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-ring');
  }
  /* 원기둥 */
  function cylFig(o) {
    o = o || {};
    var W = 182, H = 186, cx = 88, rx = 46, ry = 15, top = 42, bot = 152;
    var s = '<path class="fg-line" d="M' + (cx - rx) + ',' + top + ' L' + (cx - rx) + ',' + bot +
      ' A' + rx + ',' + ry + ' 0 0 0 ' + (cx + rx) + ',' + bot + ' L' + (cx + rx) + ',' + top + '"/>';
    s += '<ellipse class="fg-line" cx="' + cx + '" cy="' + top + '" rx="' + rx + '" ry="' + ry + '"/>';
    s += '<path class="fg-dash2" d="M' + (cx - rx) + ',' + bot + ' A' + rx + ',' + ry + ' 0 0 1 ' + (cx + rx) + ',' + bot + '"/>';
    if (o.r) s += line(cx, top, cx + rx, top, 'fg-mark');
    var cap = [];
    if (o.r) cap.push('반지름 ' + o.r);
    if (o.h) cap.push('높이 ' + o.h);
    if (cap.length) s += tx(W / 2, H - 2, cap.join(' · '), 'fg-note', 'middle');
    return svg(W, H, s, 'fig-cyl2');
  }
  /* 원뿔 */
  function coneFig(o) {
    o = o || {};
    var W = 176, H = 186, cx = 84, rx = 48, ry = 15, top = 26, bot = 152;
    var s = '<path class="fg-line" d="M' + (cx - rx) + ',' + bot + ' L' + cx + ',' + top + ' L' + (cx + rx) + ',' + bot + '"/>';
    s += '<ellipse class="fg-line" cx="' + cx + '" cy="' + bot + '" rx="' + rx + '" ry="' + ry + '"/>';
    s += '<path class="fg-dash2" d="M' + (cx - rx) + ',' + bot + ' A' + rx + ',' + ry + ' 0 0 1 ' + (cx + rx) + ',' + bot + '"/>';
    if (o.r) s += line(cx, bot, cx + rx, bot, 'fg-mark');
    var cap2 = [];
    if (o.r) cap2.push('반지름 ' + o.r);
    if (o.h) cap2.push('높이 ' + o.h);
    if (cap2.length) s += tx(W / 2, H - 2, cap2.join(' · '), 'fg-note', 'middle');
    return svg(W, H, s, 'fig-cone2');
  }
  /* 직육면체 (가로·높이·세로 이름표) */
  function boxFig(w, h, d, labels) {
    var W = 320, H = 186, x = 58, y = 62, px = 118, py = 74, dx = 46, dy = -26;
    var s = poly([[x, y + py], [x + px, y + py], [x + px + dx, y + py + dy], [x + dx, y + py + dy]]);
    s += poly([[x, y], [x + px, y], [x + px + dx, y + dy], [x + dx, y + dy]]);
    s += poly([[x + px, y], [x + px + dx, y + dy], [x + px + dx, y + py + dy], [x + px, y + py]]);
    s += line(x, y, x, y + py, 'fg-line');
    var lab = labels || [];
    if (lab[0]) s += tx(x + px / 2, y + py + 18, lab[0], 'fg-note', 'middle');
    if (lab[1]) s += tx(x + 6, y + py / 2 + 4, lab[1], 'fg-note');
    if (lab[2]) s += tx(x + px + dx + 8, y + py / 2 + dy / 2 + 4, lab[2], 'fg-note');
    return svg(W, H, s, 'fig-box2');
  }
  /* 띠그래프 (? = 빈칸) */
  function bandQ(parts, o) {
    o = o || {};
    var W = 300, H = 100, L = 10, T = 34, bw = W - L * 2 - 76, bh = 30;
    var total = 0, i;
    parts.forEach(function (p) { total += (p.v == null ? p.q : p.v); });
    var s = '';
    if (o.title) s += '<text class="fg-title" x="' + (W / 2) + '" y="13" text-anchor="middle">' + Fig.esc(o.title) + '</text>';
    s += tx(L + 68, T + 20, '전체', 'fg-lab', 'end');
    var x = L + 76;
    parts.forEach(function (p, k) {
      var v = (p.v == null ? p.q : p.v);
      var w = bw * v / total;
      s += rect(x, T, w, bh, 'fg-seg' + (k % 2 ? ' alt' : ''));
      s += tx(x + w / 2, T + 19, p.label, 'fg-note', 'middle');
      s += tx(x + w / 2, T + bh + 15, (p.v == null ? '?' : p.v) + '%', 'fg-tick', 'middle');
      x += w;
    });
    if (o.label) s += tx(W / 2, H - 2, o.label, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-band');
  }
  /* 원그래프 (? = 빈칸) */
  function pieQ(parts, o) {
    o = o || {};
    var W = 262, H = 158, cx = 76, cy = 82, r = 58;
    var total = 0, i;
    parts.forEach(function (p) { total += (p.v == null ? p.q : p.v); });
    var a0 = -Math.PI / 2, s = '';
    parts.forEach(function (p, k) {
      var v = (p.v == null ? p.q : p.v);
      var a1 = a0 + v / total * Math.PI * 2;
      var x0 = cx + Math.cos(a0) * r, y0 = cy + Math.sin(a0) * r;
      var x1 = cx + Math.cos(a1) * r, y1 = cy + Math.sin(a1) * r;
      var large = (a1 - a0) > Math.PI ? 1 : 0;
      s += path('M' + cx + ',' + cy + ' L' + r1(x0) + ',' + r1(y0) + ' A' + r + ',' + r + ' 0 ' + large + ' 1 ' +
        r1(x1) + ',' + r1(y1) + ' Z', 'fg-seg' + (k % 2 ? ' alt' : ''));
      var am = (a0 + a1) / 2;
      s += tx(cx + Math.cos(am) * (r * 0.6), cy + Math.sin(am) * (r * 0.6) + 4,
        (p.v == null ? '?' : p.v + '%'), 'fg-note', 'middle');
      a0 = a1;
    });
    parts.forEach(function (p, k) {
      s += rect(154, 36 + k * 20, 10, 10, 'fg-seg' + (k % 2 ? ' alt' : ''));
      s += tx(170, 45 + k * 20, p.label, 'fg-note');
    });
    if (o.title) s += '<text class="fg-title" x="' + (W / 2) + '" y="11" text-anchor="middle">' + Fig.esc(o.title) + '</text>';
    return svg(W, H, s, 'fig-pie');
  }
  /* 표 */
  function tableFig(head, rows, o) {
    o = o || {};
    var cw = o.cw || 62, rh = 27, pad = 6;
    var W = cw * head.length + pad * 2, H = rh * (rows.length + 1) + pad * 2;
    var s = '', c, r;
    for (c = 0; c < head.length; c++) {
      var x = pad + c * cw;
      s += rect(x, pad, cw, rh, 'fg-cell');
      s += tx(x + cw / 2, pad + rh - 9, String(head[c]), 'fg-note', 'middle');
    }
    for (r = 0; r < rows.length; r++) {
      for (c = 0; c < head.length; c++) {
        var xx = pad + c * cw, yy = pad + (r + 1) * rh;
        s += rect(xx, yy, cw, rh, 'fg-cell');
        s += tx(xx + cw / 2, yy + rh - 9, String(rows[r][c]), 'fg-cardnum', 'middle');
      }
    }
    return svg(W, H, s, 'fig-table');
  }
  /* 톱니바퀴 (맞물린 두 개) */
  function gearPairFig(t1, t2, lab1, lab2) {
    var W = 280, H = 150, r1 = 26 + t1 * 0.5, r2 = 26 + t2 * 0.5;
    var c1 = [24 + r1, 78], c2 = [24 + r1 * 2 + r2, 78];
    function gear(cx, cy, r, t, lab) {
      var s = circ(cx, cy, r, 'fg-line');
      for (var i = 0; i < t; i++) {
        var a = i * 2 * Math.PI / t;
        var x1 = cx + Math.cos(a) * (r - 3), y1 = cy + Math.sin(a) * (r - 3);
        var x2 = cx + Math.cos(a) * (r + 4), y2 = cy + Math.sin(a) * (r + 4);
        s += line(x1, y1, x2, y2, 'fg-line');
      }
      s += circ(cx, cy, 3, 'fg-line');
      s += tx(cx, cy + r + 15, String(t) + '개', 'fg-note', 'middle');
      if (lab) s += tx(cx, cy - r - 10, lab, 'fg-note', 'middle');
      return s;
    }
    var s = gear(c1[0], c1[1], r1, t1, lab1) + gear(c2[0], c2[1], r2, t2, lab2);
    return svg(W, H, s, 'fig-gear');
  }
  function gearTripleFig(t1, t2, t3) {
    var W = 300, H = 150, r1 = 20 + t1 * 0.42, r2 = 20 + t2 * 0.42, r3 = 20 + t3 * 0.42;
    var cy = 80, x1 = 20 + r1, x2 = x1 + r1 + r2, x3 = x2 + r2 + r3;
    function gear(cx, r, t, lab) {
      var s = circ(cx, cy, r, 'fg-line');
      for (var i = 0; i < t; i++) {
        var a = i * 2 * Math.PI / t;
        s += line(cx + Math.cos(a) * (r - 2.5), cy + Math.sin(a) * (r - 2.5),
          cx + Math.cos(a) * (r + 3.5), cy + Math.sin(a) * (r + 3.5), 'fg-line');
      }
      s += circ(cx, cy, 3, 'fg-line');
      s += tx(cx, cy + r + 14, t + '개', 'fg-note', 'middle');
      if (lab) s += tx(cx, cy - r - 8, lab, 'fg-note', 'middle');
      return s;
    }
    return svg(W, H, gear(x1, r1, t1, '가') + gear(x2, r2, t2, '나') + gear(x3, r3, t3, '다'), 'fig-gear');
  }
  /* 격자 길 (가로 w, 세로 h 칸) */
  function gridPathFig(w, h) {
    var S = 32, pad = 40, W = w * S + pad * 2, H = h * S + pad * 2;
    var s = '', i;
    for (i = 0; i <= w; i++) s += line(pad + i * S, pad, pad + i * S, pad + h * S, 'fg-line');
    for (i = 0; i <= h; i++) s += line(pad, pad + i * S, pad + w * S, pad + i * S, 'fg-line');
    s += circ(pad, pad + h * S, 4, 'fg-dot') + circ(pad + w * S, pad, 4, 'fg-dot');
    s += tx(pad - 8, pad + h * S + 4, '출발', 'fg-note', 'end');
    s += tx(pad + w * S + 4, pad - 8, '도착', 'fg-note');
    return svg(W, H, s, 'fig-grid-path');
  }
  /* 비율 띠 (두 줄) */
  function ratioBarFig(rows) {
    var W = 286, pad = 12, y = 14, h = 26, gap = 20;
    var H = pad * 2 + rows.length * h + (rows.length - 1) * gap + 8;
    var s = '';
    rows.forEach(function (r, k) {
      var tot = r.parts.reduce(function (a, b) { return a + b; }, 0);
      var x = pad, yy = y + k * (h + gap);
      if (r.name) s += tx(pad, yy - 5, r.name, 'fg-note');
      r.parts.forEach(function (v, i) {
        var w = (W - pad * 2) * v / tot;
        s += rect(x, yy, w, h, i % 2 ? 'fg-cell' : 'fg-fill-sq');
        s += tx(x + w / 2, yy + h / 2 + 5, String(v), 'fg-cardnum', 'middle');
        x += w;
      });
      s += rect(pad, yy, W - pad * 2, h, 'fg-line');
    });
    return svg(W, H, s, 'fig-ratiobar');
  }
  /* 닮은 두 직사각형 */
  function similarFig(r1, r2, lab1, lab2) {
    var W = 272, H = 130, pad = 14;
    var hh = 74, w1 = hh * r1, w2 = hh * r2;
    var sc = Math.min(1, (W - pad * 3) / (w1 + w2));
    w1 *= sc; w2 *= sc;
    var s = rect(pad, 26, w1, hh * sc, 'fg-cell') + rect(pad * 2 + w1, 26, w2, hh * sc, 'fg-cell');
    s += line(pad * 2 + w1, 20, pad * 2 + w1, 26 + hh * sc, 'fg-dash2');
    s += tx(pad + w1 / 2, 26 + hh * sc + 16, lab1, 'fg-note', 'middle');
    s += tx(pad * 2 + w1 + w2 / 2, 26 + hh * sc + 16, lab2, 'fg-note', 'middle');
    return svg(W, H + 8, s, 'fig-similar');
  }
  /* 정사각형 안의 사분원 두 개 (겹친 부분) */
  function squareQuarterFig(S) {
    var pad = 20, W = S + pad * 2, H = S + pad * 2 + 16, x = pad, y = pad;
    var s = rect(x, y, S, S, 'fg-line');
    s += path('M' + r1(x + S) + ',' + r1(y + S) + ' A' + S + ',' + S + ' 0 0 1 ' + r1(x) + ',' + r1(y + S) + ' Z',
      'fg-fill-sq');
    s += path('M' + r1(x) + ',' + r1(y + S) + ' A' + S + ',' + S + ' 0 0 1 ' + r1(x + S) + ',' + r1(y + S) + ' Z',
      'fg-cell');
    s += path('M' + r1(x) + ',' + r1(y + S) + ' A' + S + ',' + S + ' 0 0 0 ' + r1(x + S) + ',' + r1(y + S),
      'fg-dash');
    s += path('M' + r1(x + S) + ',' + r1(y + S) + ' A' + S + ',' + S + ' 0 0 0 ' + r1(x) + ',' + r1(y + S),
      'fg-dash');
    s += tx(W / 2, H - 2, '두 사분원이 겹치는 부분', 'fg-note', 'middle');
    return svg(W, H, s, 'fig-sq4');
  }
  /* 정사각형 네 모서리의 사분원 */
  function squareFourFig(S) {
    var pad = 20, W = S + pad * 2, H = S + pad * 2 + 16, x = pad, y = pad, r = S / 2;
    var s = rect(x, y, S, S, 'fg-line');
    s += path('M' + r1(x) + ',' + r1(y + r) + ' A' + r + ',' + r + ' 0 0 1 ' + r1(x + r) + ',' + r1(y) +
      ' L' + r1(x) + ',' + r1(y) + ' Z', 'fg-fill-sq');
    s += path('M' + r1(x + S) + ',' + r1(y + r) + ' A' + r + ',' + r + ' 0 0 0 ' + r1(x + S - r) + ',' + r1(y) +
      ' L' + r1(x + S) + ',' + r1(y) + ' Z', 'fg-fill-sq');
    s += path('M' + r1(x) + ',' + r1(y + S - r) + ' A' + r + ',' + r + ' 0 0 0 ' + r1(x + r) + ',' + r1(y + S) +
      ' L' + r1(x) + ',' + r1(y + S) + ' Z', 'fg-fill-sq');
    s += path('M' + r1(x + S) + ',' + r1(y + S - r) + ' A' + r + ',' + r + ' 0 0 1 ' + r1(x + S - r) + ',' + r1(y + S) +
      ' L' + r1(x + S) + ',' + r1(y + S) + ' Z', 'fg-fill-sq');
    s += tx(W / 2, H - 2, '가운데 남는 부분', 'fg-note', 'middle');
    return svg(W, H, s, 'fig-sq4');
  }
  /* n개 중 k개를 고르는 경우의 수 */
  function comb(n, k) {
    if (k < 0 || k > n) return 0;
    if (k > n - k) k = n - k;
    var r = 1, i;
    for (i = 1; i <= k; i++) r = r * (n - k + i) / i;
    return Math.round(r);
  }
  /* 소금물 컵 */
  function beakerFig(label, shade) {
    var W = 150, H = 126, cx = 66, ty = 24, by = 98, halfTop = 34, halfBot = 26;
    function hw(y) { var t = (y - ty) / (by - ty); return halfTop + (halfBot - halfTop) * t; }
    var s = path('M' + (cx - halfTop) + ',' + ty + ' L' + (cx + halfTop) + ',' + ty + ' L' + (cx + halfBot) +
      ',' + by + ' L' + (cx - halfBot) + ',' + by + ' Z', 'fg-line');
    var ly = ty + (by - ty) * 0.36;
    s += path('M' + r1(cx - hw(ly)) + ',' + r1(ly) + ' L' + r1(cx + hw(ly)) + ',' + r1(ly) + ' L' +
      (cx + halfBot - 1) + ',' + (by - 1) + ' L' + (cx - halfBot + 1) + ',' + (by - 1) + ' Z',
      shade ? 'fg-fill' : 'fg-fill-sq');
    s += line(cx - hw(ly), ly, cx + hw(ly), ly, 'fg-line');
    if (label) s += tx(W / 2, by + 18, label, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-beaker');
  }

  /* ================================================================
     3월 — 6학년 1학기 초반(분수의 나눗셈·각기둥과 각뿔) + 5학년 연계 사고력
     ================================================================ */

  /* 1. 분수의 나눗셈 역산 (3점) */
  def('g63fracDivReverse', function (rng) {
    var P = rng.pick([[3, 4, 6], [2, 3, 9], [5, 6, 4], [3, 5, 10], [4, 5, 5], [5, 8, 4], [2, 5, 15], [7, 8, 4]]);
    var dn = P[0], dd = P[1], q = P[2];
    var num = dn * q, den = dd;
    var red = fred(num, den);
    var stem = ['□ ÷ ' + dn + '/' + dd + ' = ' + q + '일 때, □ 안에 알맞은 수를 구하시오.'];
    return fracMC(rng, {
      stem: stem, figs: fig(fracBarFig(dd, dn, 1, '나누는 수 ' + dn + '/' + dd)),
      n: red[0], d: red[1],
      wrongs: [[q, dn * dd], [dn, dd * q], [dd, dn * q], [q + dn, dd]],
      expl: '□를 구하려면 몫 ' + q + josaNum(q, '과', '와') + ' 나누는 수 ' + dn + '/' + dd + '를 곱합니다. ' +
        q + ' × ' + dn + '/' + dd + ' = ' + num + '/' + dd + ' = ' + Exam.text(Exam.fracTok(num, dd)) + '입니다.',
      meta: { nn: red[0], dd: red[1] }
    });
  });

  /* 2. 분수 길이를 몇 도막으로 (3점) */
  def('g63fracDivStrip', function (rng) {
    var pn = 0, pd = 0, k = rng.int(3, 8), guard = 0;
    while (guard++ < 400) {
      pn = rng.int(1, 5); pd = rng.pick([5, 6, 7, 8, 9, 10, 12]);
      if (pn < pd && gcd(pn, pd) === 1 && (pn * k) % pd !== 0) break;
    }
    var num = pn * k, den = pd;
    var red = fred(num, den);
    var tot = Exam.text(Exam.fracTok(num, den));
    var stem = ['길이가 ' + tot + ' m인 철사를 한 도막의 길이가 ' + pn + '/' + pd +
      ' m가 되게 똑같이 자르려고 합니다. 모두 몇 도막으로 자를 수 있습니까?'];
    return mcNum(rng, stem, fig(fracBarFig(pd, pn, 1, '한 도막 ' + pn + '/' + pd + ' m')), k, '도막',
      [k + 1, k - 1, k + 2, num],
      tot + ' m를 ' + pn + '/' + pd + ' m씩 나누면 ' + num + '/' + den + ' ÷ ' + pn + '/' + pd + ' = ' +
      num + '/' + den + ' × ' + pd + '/' + pn + ' = ' + k + '도막입니다.',
      { num: k, pn: pn, pd: pd, k: k });
  });

  /* 3. 각기둥의 모서리 → 면의 수 (3점) */
  def('g63prismEdges', function (rng) {
    var n = rng.pick([4, 5, 6, 7, 8, 9, 10]);
    var edges = 3 * n, faces = n + 2;
    var stem = ['어떤 각기둥의 모서리는 모두 ' + edges + '개입니다. 이 각기둥의 면은 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(prismFig(n, { label: '밑면이 정' + nGak(n) })), faces, '개',
      [n, edges, n + 1, n + 3],
      '각기둥의 모서리는 밑면의 변의 수의 3배이므로 밑면은 ' + n + '각형입니다. ' +
      '각기둥의 면은 밑면 2개와 옆면 ' + n + '개를 합하여 ' + faces + '개입니다.',
      { num: faces, n: n, edges: edges });
  });

  /* 4. 각뿔의 변+옆면 조건 (3점) */
  def('g63pyramidApex', function (rng) {
    var n = rng.pick([4, 5, 6, 7, 8]);
    var sum = 2 * n, ans = n + 1;
    var stem = ['어떤 각뿔에서 밑면의 변의 수와 옆면의 수를 더하면 ' + sum + '입니다. ' +
      '이 각뿔의 꼭짓점은 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(pyramidFig(n, { label: '밑면의 변 ' + n + '개 · 옆면 ' + n + '개' })), ans, '개',
      [n, sum, n + 2, n - 1],
      '각뿔의 밑면의 변의 수와 옆면의 수는 같습니다. ' + sum + ' ÷ 2 = ' + n + '이므로 밑면은 ' + n +
      '각형인 각뿔입니다. 각뿔의 꼭짓점은 밑면의 꼭짓점 ' + n + '개와 꼭짓점 1개를 합하여 ' + ans + '개입니다.',
      { num: ans, n: n, sum: sum });
  });

  /* 5. 몫이 가장 큰 식 (3점) */
  def('g63fracCompareDiv', function (rng) {
    var pool = [], guard = 0;
    function add(s, v) {
      for (var i = 0; i < pool.length; i++) if (Math.abs(pool[i].v - v) < 1e-9) return;
      if (v <= 0) return;
      pool.push({ s: s, v: v });
    }
    var ds = [2, 3, 4, 5, 6, 8];
    while (pool.length < 7 && guard++ < 400) {
      var n1 = rng.int(1, 5), d1 = rng.pick(ds), n2 = rng.int(1, 5), e2 = rng.pick(ds), k = rng.int(2, 6);
      if (n1 >= d1) continue;
      var kind = rng.int(0, 2);
      if (kind === 0) add(n1 + '/' + d1 + ' ÷ ' + k, n1 / (d1 * k));
      else if (kind === 1) add(k + ' ÷ ' + n1 + '/' + d1, k * d1 / n1);
      else add(n1 + '/' + d1 + ' ÷ ' + n2 + '/' + e2, (n1 * e2) / (d1 * n2));
    }
    var five = rng.shuffle(pool).slice(0, 5);
    var best = 0;
    five.forEach(function (e, i) { if (e.v > five[best].v + 1e-9) best = i; });
    var correct = five[best].s;
    var wrongs = five.filter(function (e, i) { return i !== best; }).map(function (e) { return e.s; });
    var stem = ['다음 중 나눗셈의 몫이 가장 큰 것은?'];
    return mc(rng, {
      stem: stem, figs: [], correct: correct, wrongs: wrongs,
      expl: '분수의 나눗셈은 나누는 수의 역수를 곱하여 계산합니다. 다섯 식의 몫을 비교하면 ' +
        five.map(function (e) { return e.s + ' = ' + d2(e.v); }).join(', ') +
        '이므로 몫이 가장 큰 식은 ' + correct + '입니다.',
      meta: { noShort: true, vals: five.map(function (e) { return d2(e.v); }) }
    });
  });

  /* 6. 우유를 몇 병에 (4점) */
  def('g63fracDivRemainderStory', function (rng) {
    var pn = 0, pd = 0, k = rng.int(3, 7), guard = 0;
    while (guard++ < 400) {
      pn = rng.pick([2, 3, 5]); pd = rng.pick([4, 5, 8, 10]);
      if (pn < pd && gcd(pn, pd) === 1 && (pn * k) % pd !== 0) break;
    }
    var num = pn * k, tot = Exam.text(Exam.fracTok(num, pd));
    var stem = ['우유 ' + tot + ' L를 한 병에 ' + pn + '/' + pd + ' L씩 나누어 담으려고 합니다. ' +
      '우유를 다 담으려면 병이 모두 몇 개 필요합니까?'];
    return mcNum(rng, stem, fig(fracBarFig(pd, pn, 1, '한 병 ' + pn + '/' + pd + ' L')), k, '개',
      [k + 1, k - 1, k + 2, pd],
      tot + ' L = ' + num + '/' + pd + ' L이므로 ' + num + '/' + pd + ' ÷ ' + pn + '/' + pd + ' = ' + k + '병입니다.',
      { num: k, pn: pn, pd: pd, k: k });
  });

  /* 7. 나누고 또 나누기 (4점) */
  def('g63fracDivChain', function (rng) {
    var a = 0, b = 0, n = 0, d = 0, k = 0, guard = 0;
    while (guard++ < 400) {
      a = rng.pick([1, 2, 3, 4, 5]); b = rng.pick([2, 3, 4, 5]);
      n = rng.pick([2, 3, 4, 5]); d = rng.pick([3, 4, 5]); k = rng.int(2, 6);
      if (a < b && n < d && gcd(a, b) === 1 && gcd(n, d) === 1) break;
    }
    var x = fred(a, b);
    var res = fmul(x, [n, d]);
    var ans = fred(a * k, b);
    var stem = ['어떤 수를 ' + n + '/' + d + '로 나누었더니 ' + Exam.text(Exam.fracTok(res[0], res[1])) +
      '이 되었습니다. 이 어떤 수를 1/' + k + '로 나눈 몫은 얼마입니까?'];
    return fracMC(rng, {
      stem: stem, figs: fig(fracBarFig(b, a, 1, '어떤 수 ' + a + '/' + b)),
      n: ans[0], d: ans[1],
      wrongs: [[a, b * k], [a * k, b * k], [n * k, d], [a + k, b]],
      expl: '어떤 수 = ' + Exam.text(Exam.fracTok(res[0], res[1])) + ' ÷ ' + n + '/' + d + ' = ' +
        a + '/' + b + '입니다. 이 수를 1/' + k + '로 나누면 ' + a + '/' + b + ' × ' + k + ' = ' +
        Exam.text(Exam.fracTok(ans[0], ans[1])) + '입니다.',
      meta: { nn: ans[0], dd: ans[1] }
    });
  });

  /* 8. 전개도에서 밑면 둘레 (4점) */
  def('g63prismNetCond', function (rng) {
    var n = rng.pick([4, 5, 6, 7, 8]), side = rng.pick([4, 5, 6, 7, 8]), h = rng.pick([3, 4, 5]);
    var area = side * h, ans = n * side;
    var stem = ['어떤 각기둥의 전개도입니다. 옆면은 모두 합동인 직사각형이고 옆면의 수는 ' + n +
      '개이며, 옆면 한 개의 넓이는 ' + area + ' cm², 각기둥의 높이는 ' + h + ' cm입니다. ' +
      '이 각기둥의 밑면의 둘레는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(prismNetFig(n)), ans, 'cm',
      [ans + side, ans - side, area, n + h],
      '옆면 한 개의 가로는 밑면의 한 변과 같습니다. ' + area + ' ÷ ' + h + ' = ' + side +
      ' cm이므로 밑면의 한 변은 ' + side + ' cm입니다. 밑면은 ' + n + '각형이므로 둘레는 ' +
      side + ' × ' + n + ' = ' + ans + ' cm입니다.',
      { num: ans, n: n, side: side, h: h, area: area });
  });

  /* 9. 면+모서리 합 (4점) */
  def('g63prismFaceSum', function (rng) {
    var n = rng.pick([5, 6, 7, 8, 9]), S = 4 * n + 2, ans = 2 * n;
    var stem = ['어떤 각기둥의 면의 수와 모서리의 수를 더하면 ' + S + '입니다. ' +
      '이 각기둥의 꼭짓점은 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(prismFig(n, { label: '꼭짓점은 몇 개?' })), ans, '개',
      [n, S - n, ans + 2, n + 2],
      '밑면이 ' + n + '각형인 각기둥은 면이 ' + (n + 2) + '개, 모서리가 ' + (3 * n) + '개입니다. ' +
      '(' + (n + 2) + ' + ' + (3 * n) + ' = ' + S + ') 따라서 밑면은 ' + n + '각형이고 꼭짓점은 ' +
      (2 * n) + '개입니다.',
      { num: ans, n: n, S: S });
  });

  /* 10. 정사각뿔의 옆 모서리 (4점) */
  def('g63pyramidEdgeSum', function (rng) {
    var a = rng.pick([4, 5, 6, 7]), b = rng.pick([6, 7, 8, 9]), n = 4;
    var T = n * a + n * b;
    var stem = ['밑면이 한 변의 길이가 ' + a + ' cm인 정사각형인 각뿔이 있습니다. ' +
      '이 각뿔의 모든 모서리의 길이의 합이 ' + T + ' cm일 때, 옆 모서리의 길이는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(pyramidFig(4, { label: '밑면은 정사각형' })), b, 'cm',
      [b + 1, b - 1, a, T - a],
      '밑면의 모서리 4개의 길이의 합은 ' + a + ' × 4 = ' + (4 * a) + ' cm입니다. ' +
      '옆 모서리 4개의 길이의 합은 ' + T + ' − ' + (4 * a) + ' = ' + (T - 4 * a) + ' cm이므로 ' +
      '옆 모서리 한 개는 ' + (T - 4 * a) + ' ÷ 4 = ' + b + ' cm입니다.',
      { num: b, a: a, T: T });
  });

  /* 11. 분수 나눗셈 혼합 계산 (4점) */
  def('g63fracDivMixedCalc', function (rng) {
    var a, b, c, q, ans, guard = 0;
    while (guard++ < 400) {
      a = [rng.int(1, 5), rng.pick([2, 3, 4, 5, 6])];
      b = [rng.int(1, 4), rng.pick([2, 3, 4, 5])];
      c = [rng.int(1, 3), rng.pick([2, 3, 4, 6])];
      if (a[0] >= a[1] || b[0] >= b[1] || c[0] >= c[1]) continue;
      if (gcd(a[0], a[1]) !== 1 || gcd(b[0], b[1]) !== 1 || gcd(c[0], c[1]) !== 1) continue;
      q = fdiv(a, b); ans = fadd(q, c);
      if (ans[0] < ans[1] * 3) break;
    }
    var stem = [fs(a) + ' ÷ ' + fs(b) + ' + ' + fs(c) + '의 값을 구하시오.'];
    return fracMC(rng, {
      stem: stem, figs: fig(fracBarFig(a[1], a[0], 1, '나누어지는 수 ' + Exam.text(a))),
      n: ans[0], d: ans[1],
      wrongs: [[a[0] * b[0], a[1] * b[1]], [q[0] + c[0], q[1] + c[1]], [ans[0] + 1, ans[1]], [a[0], a[1] * b[0] * c[1]]],
      expl: '나눗셈을 먼저 계산합니다. ' + fs(a) + ' ÷ ' + fs(b) + ' = ' + fs(a) +
        ' × ' + b[1] + '/' + b[0] + ' = ' + fs(q) + '입니다. ' + fs(q) + ' + ' +
        fs(c) + ' = ' + Exam.text(Exam.fracTok(ans[0], ans[1])) + '입니다.',
      meta: { nn: ans[0], dd: ans[1] }
    });
  });

  /* 12. 남은 것의 몇 분의 몇 (4점) */
  def('g63fracOfRemainder', function (rng) {
    var N = rng.pick([40, 80, 120, 160]);
    var first = rng.pick([3, 5]);   // 8분의 3, 8분의 5
    var left = N - N * first / 8;
    var second = rng.pick([2, 3]);
    var ans = left * (1 - second / 5);
    var stem = ['상자에 사과가 ' + N + '개 있습니다. 전체의 ' + first + '/8을 꺼내 먹고, ' +
      '남은 사과의 ' + second + '/5를 더 꺼냈습니다. 상자에 남은 사과는 몇 개입니까?'];
    return mcNum(rng, stem, fig(fracBarFig(8, first, 1, '전체의 ' + first + '/8')), ans, '개',
      [ans + 5, ans - 5, N - N * first / 8, N * second / 5],
      '먼저 꺼낸 사과는 ' + N + ' × ' + first + '/8 = ' + (N * first / 8) + '개이므로 남은 사과는 ' +
      left + '개입니다. 남은 사과의 ' + second + '/5를 더 꺼내면 ' + left + ' × ' + second + '/5 = ' +
      (left * second / 5) + '개를 꺼내므로 ' + left + ' − ' + (left * second / 5) + ' = ' + ans + '개가 남습니다.',
      { num: ans, N: N, first: first, second: second, left: left });
  });

  /* 13. □가 들어간 분수 등식 (4점) */
  def('g63fracEqPuzzle', function (rng) {
    var div, add, x, guard = 0;
    while (guard++ < 400) {
      div = [rng.int(1, 3), rng.pick([2, 3, 4, 5])];
      add = [rng.int(1, 2), rng.pick([3, 4, 5, 6])];
      x = [rng.int(1, 4), rng.pick([3, 4, 5, 6])];
      if (div[0] < div[1] && x[0] < x[1] && add[0] < add[1] &&
        gcd(x[0], x[1]) === 1 && gcd(div[0], div[1]) === 1 && gcd(add[0], add[1]) === 1) break;
    }
    var left = fmul(x, [div[1], div[0]]);          // x ÷ div = x × 1/div
    var E = fadd(left, add);
    var stem = ['□ ÷ ' + fs(div) + ' + ' + fs(add) + ' = ' + fs(E) +
      '일 때, □ 안에 알맞은 수를 구하시오.'];
    return fracMC(rng, {
      stem: stem, figs: fig(fracBarFig(x[1], x[0], 1, '□를 분수로 나타내면 ' + fs(x))),
      n: x[0], d: x[1],
      wrongs: [[E[0], E[1]], [left[0], left[1]], [x[1], x[0]], [x[0] + 1, x[1]]],
      expl: '□ ÷ ' + fs(div) + ' = ' + fs(E) + ' − ' + fs(add) + ' = ' +
        fs(left) + '입니다. 따라서 □ = ' + fs(left) + ' × ' + fs(div) + ' = ' +
        Exam.text(Exam.fracTok(x[0], x[1])) + '입니다.',
      meta: { nn: x[0], dd: x[1] }
    });
  });

  /* 14. 꼭짓점과 면의 차 (4점) */
  def('g63prismVertexEdgeDiff', function (rng) {
    var n = rng.pick([5, 6, 7, 8, 9, 10]), diff = n - 2, ans = 3 * n;
    var stem = ['어떤 각기둥은 꼭짓점의 수가 면의 수보다 ' + diff + '개 많습니다. ' +
      '이 각기둥의 모서리는 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(prismFig(n)), ans, '개',
      [n * 2, n * 3 + 3, ans - 3, n + 2],
      '밑면이 ' + n + '각형인 각기둥은 꼭짓점이 ' + (2 * n) + '개, 면이 ' + (n + 2) + '개입니다. ' +
      (2 * n) + ' − ' + (n + 2) + ' = ' + diff + '이므로 밑면은 ' + n + '각형입니다. ' +
      '따라서 모서리는 ' + (3 * n) + '개입니다.',
      { num: ans, n: n, diff: diff });
  });

  /* 15. 각기둥을 나란히 자르기 (4점) */
  def('g63cutPrism', function (rng) {
    var n = rng.pick([3, 4, 5, 6]), ans = 2 * (n + 2);
    var stem = ['밑면이 ' + nGak(n) + '인 각기둥을 밑면과 나란한 방향으로 한 번 잘라 두 개의 각기둥으로 나누었습니다. ' +
      '이때 생기는 두 각기둥의 면의 수의 합은 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(prismFig(n, { cut: true, label: '밑면과 나란히 자르기' })), ans, '개',
      [n + 2, ans + 2, n + 4, 2 * n + 2],
      '한 번 자르면 각각 밑면이 ' + n + '각형인 각기둥 두 개가 됩니다. 각기둥의 면은 ' + (n + 2) +
      '개이므로 두 개를 합하면 ' + (n + 2) + ' × 2 = ' + ans + '개입니다. (자른 면도 각각의 면에 들어갑니다.)',
      { num: ans, n: n });
  });

  /* 16. 여러 명이 나누어 마시기 (5점) */
  def('g63fracDivMultiStep', function (rng) {
    var tn, td, p, q, guard = 0;
    while (guard++ < 400) {
      tn = rng.pick([2, 3, 4, 5]); td = rng.pick([3, 4, 5, 6, 8]);
      p = rng.pick([3, 4, 5, 6]); q = rng.pick([2, 3]);
      if (tn < td && q < p && gcd(tn, td) === 1) break;
    }
    var one = fred(tn, td * p), ans = fred(tn * q, td * p);
    var stem = ['주스 ' + tn + '/' + td + ' L를 ' + p + '명이 똑같이 나누어 마시려고 합니다. ' +
      '그중 ' + q + '명이 마신 주스는 모두 몇 L입니까?'];
    return fracMC(rng, {
      stem: stem, figs: fig(fracBarFig(td, tn, 1, '전체 ' + tn + '/' + td + ' L')),
      n: ans[0], d: ans[1],
      wrongs: [[tn, td * p], [tn * q, td], [tn, td * q], [tn * p, td * q]],
      expl: '한 명이 마시는 양은 ' + tn + '/' + td + ' ÷ ' + p + ' = ' + Exam.text(Exam.fracTok(one[0], one[1])) +
        ' L입니다. ' + q + '명이 마시는 양은 ' + Exam.text(Exam.fracTok(one[0], one[1])) + ' × ' + q + ' = ' +
        Exam.text(Exam.fracTok(ans[0], ans[1])) + ' L입니다.',
      meta: { nn: ans[0], dd: ans[1] }
    });
  });

  /* 17. 넓이와 세로로 가로 구하기 (5점) */
  def('g63fracDivArea', function (rng) {
    var wn, wd, hn, hd, guard = 0;
    while (guard++ < 400) {
      wn = rng.pick([1, 2, 3]); wd = rng.pick([2, 3, 4, 5]);
      hn = rng.pick([2, 3]); hd = rng.pick([3, 4, 5]);
      if (wn < wd && hn < hd && gcd(wn, wd) === 1 && gcd(hn, hd) === 1) break;
    }
    var area = fmul([wn, wd], [hn, hd]);
    var stem = ['넓이가 ' + Exam.text(Exam.fracTok(area[0], area[1])) + ' m²인 직사각형 모양의 꽃밭이 있습니다. ' +
      '세로의 길이가 ' + hn + '/' + hd + ' m일 때, 가로의 길이는 몇 m입니까?'];
    return fracMC(rng, {
      stem: stem, figs: fig(rectFig(Exam.text(Exam.fracTok(area[0], area[1])) + ' m²', hn + '/' + hd + ' m')),
      n: wn, d: wd,
      wrongs: [[wd, wn], [area[0], area[1]], [wn * hn, wd], [wn, wd * hd]],
      expl: '(가로) × (세로) = 넓이이므로 가로 = 넓이 ÷ 세로입니다. ' +
        Exam.text(Exam.fracTok(area[0], area[1])) + ' ÷ ' + hn + '/' + hd + ' = ' +
        Exam.text(Exam.fracTok(area[0], area[1])) + ' × ' + hd + '/' + hn + ' = ' +
        Exam.text(Exam.fracTok(wn, wd)) + ' m입니다.',
      meta: { nn: wn, dd: wd }
    });
  });

  /* 18. 정오각뿔 옆면의 높이 (5점) */
  def('g63pyramidSideArea', function (rng) {
    var n = rng.pick([4, 5, 6]), a = rng.pick([4, 6, 8]), hgt = rng.pick([5, 6, 7, 9]);
    var area = a * hgt / 2;
    var stem = ['옆면이 모두 합동인 이등변삼각형인 정' + n + '각뿔이 있습니다. 옆면 한 개의 넓이가 ' +
      area + ' cm²이고 밑면의 한 변의 길이가 ' + a + ' cm일 때, 옆면 삼각형의 높이는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(pyramidFig(n, { label: '옆면 ' + n + '개' })), hgt, 'cm',
      [hgt + 1, hgt - 1, a, area - a],
      '삼각형의 넓이 = 밑변 × 높이 ÷ 2이므로 높이 = 넓이 × 2 ÷ 밑변입니다. ' + area + ' × 2 ÷ ' + a +
      ' = ' + hgt + ' cm입니다.',
      { num: hgt, a: a, area: area, n: n });
  });

  /* 19. 각뿔 전개도의 밑면 둘레 (5점) */
  def('g63pyramidNet', function (rng) {
    var n = rng.pick([5, 6, 7, 8]), a = rng.pick([3, 4, 5, 6]), ans = n * a;
    var stem = ['옆면이 모두 합동인 삼각형 ' + n + '개로 이루어진 각뿔의 전개도입니다. ' +
      '옆면 삼각형의 밑변의 길이가 ' + a + ' cm일 때, 전개도를 접어 만든 각뿔의 밑면의 둘레는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(pyramidNetFig(n)), ans, 'cm',
      [ans + a, ans - a, n + a, a * 2],
      '전개도에서 옆면 삼각형의 밑변은 접었을 때 밑면 다각형의 한 변이 됩니다. ' + '밑면은 ' + n +
      '각형이고 한 변이 ' + a + ' cm이므로 둘레는 ' + a + ' × ' + n + ' = ' + ans + ' cm입니다.',
      { num: ans, n: n, a: a });
  });

  /* 20. 몫이 3보다 작은 자연수 (5점) */
  def('g63fracDivCompareBox', function (rng) {
    var n, d, k, guard = 0;
    while (guard++ < 400) {
      n = rng.pick([2, 3, 4, 5]); d = rng.pick([3, 4, 5, 6]); k = rng.pick([2, 3, 4]);
      if (n < d && gcd(n, d) === 1) break;
    }
    var cnt = 0, list = [], m;
    for (m = 1; m <= 60; m++) if (m * d / n < k) { cnt++; if (list.length < 6) list.push(m); }
    var stem = ['□ ÷ ' + n + '/' + d + '의 몫이 ' + k + '보다 작게 되는 자연수 □는 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(fracBarFig(d, n, 1, n + '/' + d)), cnt, '개',
      [cnt + 1, cnt - 1, cnt + 2, k],
      '□ ÷ ' + n + '/' + d + ' = □ × ' + d + '/' + n + '=' + d + '□/' + n + '입니다. 이것이 ' + k + '보다 작으려면 ' +
      '□ < ' + d2(k * n / d) + '이어야 합니다. 따라서 □는 ' + list.join(', ') + '입니다. 모두 ' + cnt + '개입니다.',
      { num: cnt, n: n, d: d, k: k, list: list });
  });

  /* 21. 잘못 곱한 계산 바로잡기 (6점) */
  def('g63fracDivWordReverse', function (rng) {
    var x, a, guard = 0;
    while (guard++ < 400) {
      x = [rng.pick([3, 5, 7]), rng.pick([2, 4, 5, 8])];
      a = [rng.pick([2, 3, 5]), rng.pick([3, 4, 5, 6])];
      if (x[0] > x[1] && a[0] < a[1] && gcd(x[0], x[1]) === 1 && gcd(a[0], a[1]) === 1) break;
    }
    var wrong = fmul(x, a);
    var ans = fdiv(x, a);
    var stem = ['어떤 수를 ' + fs(a) + '로 나누어야 할 것을 잘못하여 ' + fs(a) +
      '을 곱했더니 ' + Exam.text(Exam.fracTok(wrong[0], wrong[1])) + '이 되었습니다. ' +
      '바르게 계산한 결과는 얼마입니까?'];
    return fracMC(rng, {
      stem: stem, figs: [],
      n: ans[0], d: ans[1],
      wrongs: [[x[0], x[1]], [wrong[0], wrong[1]], [a[0] * a[0], a[1] * a[1]], [ans[0] + 1, ans[1]]],
      expl: '어떤 수 × ' + fs(a) + ' = ' + Exam.text(Exam.fracTok(wrong[0], wrong[1])) +
        '이므로 어떤 수 = ' + Exam.text(Exam.fracTok(wrong[0], wrong[1])) + ' ÷ ' + fs(a) + ' = ' +
        Exam.text(Exam.fracTok(x[0], x[1])) + '입니다. 바르게 계산하면 ' + Exam.text(Exam.fracTok(x[0], x[1])) +
        ' ÷ ' + fs(a) + ' = ' + Exam.text(Exam.fracTok(ans[0], ans[1])) + '입니다.',
      meta: { nn: ans[0], dd: ans[1] }
    });
  });

  /* 22. 면이 가장 많은 각기둥 (6점) */
  def('g63prismMaxMin', function (rng) {
    var E = rng.pick([24, 27, 30, 33, 36]);
    var n = Math.floor((E - 1) / 3), ans = 2 * n;
    var stem = ['모서리의 수가 ' + E + '개보다 적은 각기둥 중에서 면의 수가 가장 많은 각기둥의 꼭짓점은 몇 개입니까?'];
    return mcNum(rng, stem, fig(prismFig(n)), ans, '개',
      [n, n + 2, ans + 2, ans - 2],
      '각기둥의 모서리는 밑면의 변의 수의 3배입니다. 모서리가 ' + E + '개보다 적으려면 밑면의 변의 수는 ' +
      n + '개 이하입니다. 면의 수가 가장 많은 것은 밑면이 ' + n + '각형일 때(' + (n + 2) + '개)이고, ' +
      '꼭짓점은 ' + ans + '개입니다.',
      { num: ans, n: n, E: E });
  });

  /* 23. 통에 담고 상자에 담기 (6점) */
  def('g63fracDivTwice', function (rng) {
    var pn, pd, guard = 0, bottles = rng.pick([4, 6, 8]), per = 2;
    while (guard++ < 400) {
      pn = rng.pick([2, 3, 5]); pd = rng.pick([3, 4, 5, 6]);
      if (pn < pd && gcd(pn, pd) === 1 && (pn * bottles) % pd !== 0) break;
    }
    var num = pn * bottles, tot = Exam.text(Exam.fracTok(num, pd));
    var boxes = bottles / per;
    var stem = ['주스 ' + tot + ' L를 한 통에 ' + pn + '/' + pd + ' L씩 담았습니다. 이 통을 ' + per +
      '개씩 한 상자에 담으려면 상자는 모두 몇 개 필요합니까?'];
    return mcNum(rng, stem, fig(fracBarFig(pd, pn, 1, '한 통 ' + pn + '/' + pd + ' L')), boxes, '개',
      [boxes + 1, boxes - 1, bottles, boxes + 2],
      tot + ' L ÷ ' + pn + '/' + pd + ' L = ' + bottles + '통입니다. 통 ' + per + '개씩 담으면 ' +
      bottles + ' ÷ ' + per + ' = ' + boxes + '상자입니다.',
      { num: boxes, pn: pn, pd: pd, bottles: bottles, per: per });
  });

  /* 24. 이어지는 분수의 합 (6점) */
  def('g63fracTelescope', function (rng) {
    var n = rng.pick([8, 9, 10, 11]);
    var ans = [n, n + 1];
    var parts = [];
    for (var i = 1; i <= 3; i++) parts.push('1/(' + i + '×' + (i + 1) + ')');
    var stem = [parts.join(' + ') + ' + … + 1/(' + n + '×' + (n + 1) + ')의 값을 구하시오.'];
    return fracMC(rng, {
      stem: stem, figs: [],
      n: ans[0], d: ans[1],
      wrongs: [[n, n + 1 + 1], [n + 1, n + 2], [1, n + 1], [n - 1, n]],
      expl: '1/(1×2) = 1 − 1/2, 1/(2×3) = 1/2 − 1/3처럼 각 항을 두 분수의 차로 나타낼 수 있습니다. ' +
        '모두 더하면 가운데 항이 지워져 1 − 1/' + (n + 1) + ' = ' + n + '/' + (n + 1) + '입니다.',
      meta: { nn: ans[0], dd: ans[1] }
    });
  });

  /* 25. 모서리 합으로 밑면 찾기 (6점) */
  def('g63prismEdgeLengthSum', function (rng) {
    var n = rng.pick([4, 5, 6, 7]), a = rng.pick([3, 4, 5, 6]), h = rng.pick([4, 5, 6, 8]);
    var T = n * (2 * a + h);
    var stem = ['어떤 각기둥의 모든 모서리의 길이의 합이 ' + T + ' cm입니다. 이 각기둥의 밑면의 한 변이 ' +
      a + ' cm이고 높이가 ' + h + ' cm일 때, 이 각기둥의 밑면은 몇 각형입니까?'];
    return mcNum(rng, stem, fig(prismFig(n, { label: '모서리 합 ' + T + ' cm' })), n, '각형',
      [n + 1, n - 1, T / (a + h), n + 2],
      '밑면의 둘레는 밑면의 모서리 2개의 길이의 합과 같으므로 (밑면의 둘레) × 2 + (옆 모서리 길이) × ' +
      n + josaNum(n, '이', '가') + ' 모든 모서리의 합입니다. 한 변이 ' + a + ' cm일 때 밑면 둘레는 ' + (a * n) +
      ' cm이고, 이것이 2개 있으므로 ' + (2 * a * n) + ' cm, 옆 모서리는 ' + (h * n) + ' cm가 되어 모두 ' +
      T + ' cm입니다. 따라서 밑면은 ' + n + '각형입니다.',
      { num: n, a: a, h: h, T: T });
  });
  /* ================================================================
     6월 — 6학년 1학기 총정리
     (소수의 나눗셈 · 비와 비율·백분율 · 그래프 · 직육면체 부피와 겉넓이)
     ================================================================ */

  /* 돈 금액 보기: 정답과 겹치지 않는 4개 (쉼표 포함) */
  function moneyWrongs(ans, cands) {
    var out = [];
    (cands || []).forEach(function (v) {
      v = Math.round(v);
      if (v <= 0 || v === ans || out.indexOf(v) >= 0) return;
      out.push(v);
    });
    var d = 100;
    while (out.length < 4) {
      if (out.indexOf(ans + d) < 0 && ans + d !== ans) out.push(ans + d);
      d += 100;
    }
    return out.slice(0, 4).map(function (v) { return comma(v) + '원'; });
  }
  /* 1. 소수 나눗셈의 나머지 (3점) */
  def('g66decDivQuotRem', function (rng) {
    var b = rng.pick([0.7, 0.8, 0.9, 1.2, 1.4, 1.6, 2.5]);
    var q = rng.int(4, 12);
    var k = rng.int(1, Math.max(1, Math.round(b * 10) - 1));
    var r = k / 10;
    var a = d2(b * q + r);
    var stem = [a + ' ÷ ' + b + '의 몫을 자연수로 구할 때, 나머지는 얼마입니까?'];
    return mcDec(rng, {
      stem: stem, figs: [],
      value: r, wrongs: [d2(b - r), d2(r + 0.1), d2(r * 10), d2(b)], unit: '',
      expl: '나누는 수 ' + b + '를 자연수로 만들기 위해 두 수에 10을 곱하면 ' + d2(a * 10) + ' ÷ ' +
        Math.round(b * 10) + '입니다. 몫이 ' + q + '이므로 ' + Math.round(b * 10) + ' × ' + q + ' = ' +
        (Math.round(b * 10) * q) + '이고, ' + d2(a * 10) + ' − ' + (Math.round(b * 10) * q) + ' = ' + (k) +
        '입니다. 이 값을 10으로 나누면 나머지는 ' + r + '입니다.',
      meta: { b: b, q: q, r: r, a: a, num: r }
    });
  });

  /* 2. 소수 곱셈 역산 (3점) */
  def('g66decDivReverse', function (rng) {
    var b = rng.pick([0.4, 0.5, 0.6, 0.8, 1.2, 1.5, 2.4]);
    var ans = rng.int(2, 12) / 2;
    var p = d2(b * ans);
    var stem = ['□ × ' + b + ' = ' + p + '일 때, □ 안에 알맞은 수를 구하시오.'];
    return mcDec(rng, {
      stem: stem, figs: [],
      value: ans, wrongs: [d2(ans * 10), d2(ans / 10), d2(p + ans), d2(p * b)],
      expl: '□ = ' + p + ' ÷ ' + b + '입니다. 두 수에 10을 곱해 ' + d2(p * 10) + ' ÷ ' + Math.round(b * 10) +
        josaNum(Math.round(b * 10), '을', '를') + ' 계산하면 ' + ans + '입니다.',
      meta: { b: b, p: p, num: ans }
    });
  });

  /* 3. 띠그래프의 빈칸 (3점) */
  def('g66percentBar', function (rng) {
    var pool = [10, 15, 20, 25, 30, 35], pick = rng.shuffle(pool), three, guard = 0;
    while (guard++ < 200) {
      three = pick.slice(0, 3);
      var s = three[0] + three[1] + three[2];
      if (s <= 80 && 100 - s >= 5) break;
      pick = rng.shuffle(pool);
    }
    var rest = 100 - (three[0] + three[1] + three[2]);
    var labels = ['운동', '독서', '게임'];
    var parts = three.map(function (v, i) { return { label: labels[i], v: v }; });
    parts.push({ label: '기타', v: null, q: rest });
    var stem = ['어느 반 학생들이 좋아하는 활동을 조사하여 띠그래프로 나타내었습니다. ' +
      '기타가 차지하는 비율은 몇 %입니까?'];
    return mcNum(rng, stem, fig(bandQ(parts, { title: '좋아하는 활동' })), rest, '%',
      [rest + 5, rest - 5, 100 - three[0], three[0]],
      '띠그래프 전체는 100%입니다. ' + three[0] + '% + ' + three[1] + '% + ' + three[2] + '% = ' +
      (three[0] + three[1] + three[2]) + '%이므로 기타는 100 − ' + (three[0] + three[1] + three[2]) +
      ' = ' + rest + '%입니다.',
      { num: rest, three: three });
  });

  /* 4. 비를 간단한 자연수의 비로 (3점) */
  def('g66ratioSimplify', function (rng) {
    var a, b, guard = 0;
    while (guard++ < 200) {
      a = rng.int(2, 9); b = rng.int(11, 30);
      if (gcd(a, b) === 1 && b % 10 !== 0) break;
    }
    var x = a / 10, y = b / 10;
    var correct = a + ' : ' + b;
    var stem = [x + ' : ' + y + '를 가장 간단한 자연수의 비로 나타내시오.'];
    return mc(rng, {
      stem: stem, figs: [],
      correct: correct,
      wrongs: wrongTexts(correct, [a * 10 + ' : ' + b * 10, a + ' : ' + b * 2, (a * 10) + ' : ' + b,
        a + ' : ' + (b * 10), (a + 1) + ' : ' + b], 4),
      expl: '두 수에 똑같이 10을 곱하면 ' + (a) + ' : ' + b + '입니다. 두 수의 공약수가 1뿐이므로 ' +
        '더 간단히 할 수 없습니다. 따라서 ' + correct + '입니다.',
      meta: { noShort: true, a: a, b: b }
    });
  });

  /* 5. 몫과 나머지로 나누어지는 수 (3점) */
  def('g66decDivWordReverse', function (rng) {
    var b = rng.pick([1.2, 1.5, 2.4, 0.8, 0.9]);
    var q = rng.int(3, 9);
    var r = d2(rng.int(1, Math.round(b * 10) - 1) / 10);
    var a = d2(b * q + r);
    var stem = ['어떤 수를 ' + b + '로 나누었더니 몫이 ' + q + '이고 나머지가 ' + r + '이었습니다. ' +
      '어떤 수는 얼마입니까?'];
    return mcDec(rng, {
      stem: stem, figs: [],
      value: a, wrongs: [d2(b * q), d2(b * q - r), d2(a + r), d2(r * q)],
      expl: '(나누어지는 수) = (나누는 수) × (몫) + (나머지)입니다. ' + b + ' × ' + q + ' = ' +
        d2(b * q) + '이고 ' + d2(b * q) + ' + ' + r + ' = ' + a + '입니다.',
      meta: { b: b, q: q, r: r, num: a }
    });
  });

  /* 6. 할인 금액 (4점) */
  def('g66percentOf', function (rng) {
    var P = rng.pick([2000, 3000, 4000, 5000, 6000, 8000]);
    var rate = rng.pick([5, 10, 15, 20, 25, 30]);
    var ans = P * rate / 100;
    var stem = ['정가가 ' + comma(P) + '원인 물건을 ' + rate + '% 할인하여 팔고 있습니다. ' +
      '할인하는 금액은 얼마입니까?'];
    return mcNum(rng, stem, [], ans, '원',
      [ans + 100, ans - 100, P - ans, P * rate / 10, ans * 2],
      '할인 금액은 정가의 ' + rate + '%입니다. ' + comma(P) + ' × ' + rate + '/100 = ' + comma(ans) + '원입니다.',
      { num: ans, P: P, rate: rate });
  });

  /* 7. 할인가에서 정가 구하기 (4점) */
  def('g66discountRate', function (rng) {
    var P = rng.pick([4000, 5000, 6000, 8000, 10000]);
    var rate = rng.pick([10, 15, 20, 25, 30, 40]);
    var sale = P * (100 - rate) / 100;
    var stem = ['어떤 물건을 정가의 ' + rate + '%를 할인하여 ' + comma(sale) + '원에 샀습니다. ' +
      '이 물건의 정가는 얼마입니까?'];
    return mcNum(rng, stem, [], P, '원',
      [sale + 500, sale - 500, sale * 2, P + 1000, P - 1000],
      '할인한 가격은 정가의 ' + (100 - rate) + '%입니다. 정가를 □원이라 하면 □ × ' + (100 - rate) +
      '/100 = ' + comma(sale) + '이므로 □ = ' + comma(sale) + ' ÷ ' + (100 - rate) + '/100 = ' +
      comma(P) + '원입니다.',
      { num: P, sale: sale, rate: rate });
  });

  /* 8. 소금물의 농도 (4점) */
  def('g66saltMix', function (rng) {
    var T = rng.pick([200, 300, 400, 500]);
    var pct = rng.pick([2, 4, 5, 8, 10]);
    var s = T * pct / 100;
    var stem = ['소금물 ' + T + ' g에 소금 ' + s + ' g이 녹아 있습니다. 이 소금물의 농도는 몇 %입니까?'];
    return mcNum(rng, stem, fig(beakerFig('소금물 ' + T + ' g', true)), pct, '%',
      [pct + 1, pct - 1, pct * 2, 100 - pct],
      '소금물의 농도는 (소금의 양) ÷ (소금물의 양) × 100입니다. ' + s + ' ÷ ' + T + ' × 100 = ' +
      pct + '%입니다.',
      { num: pct, T: T, s: s });
  });

  /* 9. 원그래프에서 전체 구하기 (4점) */
  def('g66pieReverse', function (rng) {
    var pct = rng.pick([20, 25, 40, 50]);
    var total = rng.pick([120, 160, 200, 240]);
    var amt = total * pct / 100;
    var other = 100 - pct;
    var parts = [{ label: '축구', v: pct }, { label: '야구', v: Math.round(other / 2) },
      { label: '농구', v: other - Math.round(other / 2) }];
    var stem = ['어느 학교 학생들이 좋아하는 운동을 조사하여 원그래프로 나타내었습니다. ' +
      '축구를 좋아하는 학생이 ' + amt + '명일 때, 조사한 학생은 모두 몇 명입니까?'];
    return mcNum(rng, stem, fig(pieQ(parts, { title: '좋아하는 운동' })), total, '명',
      [total + 40, total - 40, amt * 2, 200],
      '축구를 좋아하는 학생은 전체의 ' + pct + '%이고 그 수가 ' + amt + '명입니다. 전체를 □명이라 하면 ' +
      '□ × ' + pct + '/100 = ' + amt + '이므로 □ = ' + amt + ' ÷ ' + pct + '/100 = ' + total + '명입니다.',
      { num: total, pct: pct, amt: amt });
  });

  /* 10. 세 수의 비 (4점) */
  def('g66ratioThree', function (rng) {
    var a, b, c, d, guard = 0;
    while (guard++ < 300) {
      a = rng.int(1, 4); b = rng.int(2, 6); c = rng.int(1, 4); d = rng.int(2, 6);
      if (gcd(a, b) === 1 && gcd(c, d) === 1 && a !== b && c !== d) break;
    }
    var x = a * c, y = b * c, z = b * d;
    var g = gcd(gcd(x, y), z);
    x /= g; y /= g; z /= g;
    var correct = x + ' : ' + y + ' : ' + z;
    var stem = ['가 : 나 = ' + a + ' : ' + b + '이고 나 : 다 = ' + c + ' : ' + d + '입니다. ' +
      '가 : 나 : 다를 가장 간단한 자연수의 비로 나타내시오.'];
    return mc(rng, {
      stem: stem, figs: fig(ratioBarFig([{ name: '가', parts: [a, b] }])),
      correct: correct,
      wrongs: wrongTexts(correct, (function () {
        var out = [], i, t;
        for (i = 0; i < 3; i++) {
          t = [x, y, z]; t[i] += 1; out.push(t.join(' : '));
          t = [x, y, z]; t[i] -= 1; if (t[i] > 0) out.push(t.join(' : '));
        }
        out.push([y, x, z].join(' : '), [x, z, y].join(' : '), [a, b, d].join(' : '), [b, c, d].join(' : '));
        return out;
      })(), 4),
      expl: '나의 수를 같게 맞춥니다. 가 : 나 = ' + a + ' : ' + b + '이고 나 : 다 = ' + c + ' : ' + d +
        '이므로 나를 ' + (b * c) + ro(b * c) + ' 같게 하면 가 = ' + (a * c) + ', 나 = ' + (b * c) + ', 다 = ' +
        (b * d) + '입니다. 이를 간단히 하면 ' + correct + '입니다.',
      meta: { noShort: true, a: a, b: b, c: c, d: d }
    });
  });

  /* 11. 부피와 밑넓이로 높이 (4점) */
  def('g66boxVolume', function (rng) {
    var w = rng.int(4, 12), d = rng.int(3, 9), h = rng.int(2, 8);
    var V = w * d * h, A = w * d;
    var stem = ['부피가 ' + V + ' cm³인 직육면체가 있습니다. 밑면의 넓이가 ' + A + ' cm²일 때, ' +
      '이 직육면체의 높이는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(boxFig(w, h, d, ['가로 ' + w + ' cm', '높이 ? cm', '세로 ' + d + ' cm'])), h, 'cm',
      [h + 1, h - 1, h + 2, V / w],
      '(직육면체의 부피) = (밑면의 넓이) × (높이)이므로 높이 = 부피 ÷ 밑넓이입니다. ' + V + ' ÷ ' + A +
      ' = ' + h + ' cm입니다.',
      { num: h, w: w, d: d, V: V, A: A });
  });

  /* 12. 겉넓이 (4점) */
  def('g66surfaceArea', function (rng) {
    var w = rng.int(4, 10), d = rng.int(3, 8), h = rng.int(2, 7);
    var A = 2 * (w * d + w * h + d * h);
    var stem = ['가로 ' + w + ' cm, 세로 ' + d + ' cm, 높이 ' + h + ' cm인 직육면체의 겉넓이는 몇 cm²입니까?'];
    return mcNum(rng, stem, fig(boxFig(w, h, d, [w + ' cm', h + ' cm', d + ' cm'])), A, 'cm²',
      [A + 10, A - 10, w * d * h, 2 * (w + d) * h],
      '직육면체의 겉넓이는 (가로 × 세로 + 가로 × 높이 + 세로 × 높이) × 2입니다. (' + w + '×' + d +
      ' + ' + w + '×' + h + ' + ' + d + '×' + h + ') × 2 = ' + A + ' cm²입니다.',
      { num: A, w: w, d: d, h: h });
  });

  /* 13. 잘라낸 입체의 부피 (4점) */
  def('g66cutBox', function (rng) {
    var w = rng.int(6, 12), d = rng.int(5, 9), h = rng.int(4, 8), s = rng.int(2, 3);
    var V = w * d * h - s * s * s;
    var stem = ['가로 ' + w + ' cm, 세로 ' + d + ' cm, 높이 ' + h + ' cm인 직육면체의 한 모서리에서 ' +
      '한 모서리가 ' + s + ' cm인 정육면체를 잘라내었습니다. 남은 입체의 부피는 몇 cm³입니까?'];
    return mcNum(rng, stem, fig(boxFig(w, h, d, [w + ' cm', h + ' cm', d + ' cm'])), V, 'cm³',
      [V + s * s * s, V - s * s * s, w * d * h, V + s * s],
      '처음 직육면체의 부피는 ' + w + ' × ' + d + ' × ' + h + ' = ' + (w * d * h) + ' cm³입니다. ' +
      '잘라낸 정육면체의 부피는 ' + s + ' × ' + s + ' × ' + s + ' = ' + (s * s * s) + ' cm³이므로 ' +
      (w * d * h) + ' − ' + (s * s * s) + ' = ' + V + ' cm³입니다.',
      { num: V, w: w, d: d, h: h, s: s });
  });

  /* 14. 몫이 10보다 큰 식 (4점) */
  def('g66decDivCompare', function (rng) {
    var pool = [], guard = 0;
    function add(s, v) {
      for (var i = 0; i < pool.length; i++) if (Math.abs(pool[i].v - v) < 1e-9) return;
      if (v <= 0) return;
      pool.push({ s: s, v: v });
    }
    while (pool.length < 6 && guard++ < 300) {
      var a = d2(rng.int(11, 99) / 10), b = rng.pick([0.3, 0.4, 0.5, 0.6, 0.8, 1.2, 1.5]);
      add(a + ' ÷ ' + b, d2(a / b));
    }
    var five = rng.shuffle(pool).slice(0, 5);
    var best = 0;
    five.forEach(function (e, i) { if (e.v > five[best].v + 1e-9) best = i; });
    var correct = five[best].s;
    var wrongs = five.filter(function (e, i) { return i !== best; }).map(function (e) { return e.s; });
    return mc(rng, {
      stem: ['다음 중 나눗셈의 몫이 가장 큰 것은?'], figs: [],
      correct: correct, wrongs: wrongs,
      expl: '나누는 수가 1보다 작으면 몫은 나누어지는 수보다 커집니다. 다섯 식의 몫은 ' +
        five.map(function (e) { return e.s + ' = ' + d2(e.v); }).join(', ') +
        '이므로 몫이 가장 큰 식은 ' + correct + '입니다.',
      meta: { noShort: true, vals: five.map(function (e) { return d2(e.v); }) }
    });
  });

  /* 15. 표에서 백분율 구하기 (4점) */
  def('g66percentTable', function (rng) {
    var tot, pctA, pctB, guard = 0;
    while (guard++ < 300) {
      tot = rng.pick([40, 50, 80, 100]);
      pctA = rng.pick([25, 30, 40, 45]);
      pctB = rng.pick([10, 15, 20, 25]);
      if (pctA + pctB < 85 && tot * pctA % 100 === 0 && tot * pctB % 100 === 0) break;
    }
    var a = tot * pctA / 100;
    var b = tot * pctB / 100;
    var c = tot - a - b;
    var rows = [['전체', tot, 100], ['가', a, '?'], ['나', b, Math.round(b * 100 / tot)], ['다', c, Math.round(c * 100 / tot)]];
    var stem = ['어느 반 학생들이 좋아하는 과목을 조사하여 나타낸 표입니다. 가를 좋아하는 학생은 전체의 몇 %입니까?'];
    return mcNum(rng, stem, fig(tableFig(['구분', '학생 수', '백분율(%)'], rows, { cw: 74 })), pctA, '%',
      [pctA + 5, pctA - 5, 100 - pctA, a],
      '백분율 = (부분의 수량) ÷ (전체의 수량) × 100입니다. ' + a + ' ÷ ' + tot + ' × 100 = ' +
      pctA + '%입니다.',
      { num: pctA, tot: tot, a: a, b: b, c: c });
  });

  /* 16. 소금을 더 넣었을 때의 농도 (5점) */
  def('g66saltAdd', function (rng) {
    var T, pct, add, newpct, guard = 0;
    while (guard++ < 300) {
      T = rng.pick([200, 300, 400]); pct = rng.pick([2, 4, 5, 10]); add = rng.pick([10, 20, 30, 40, 50]);
      var s = T * pct / 100;
      newpct = (s + add) / (T + add) * 100;
      if (newpct === Math.round(newpct) && newpct > pct) break;
    }
    var salt = T * pct / 100;
    var stem = [pct + '% 소금물 ' + T + ' g에 소금 ' + add + ' g을 더 넣었습니다. 새로 만들어진 소금물의 농도는 몇 %입니까?'];
    return mcNum(rng, stem, fig(beakerFig('소금물 ' + T + ' g', true)), newpct, '%',
      [newpct + 2, newpct - 2, pct + add, 100 - newpct],
      '처음 소금은 ' + T + ' × ' + pct + '/100 = ' + salt + ' g입니다. 소금을 더 넣으면 소금은 ' +
      (salt + add) + ' g, 소금물은 ' + (T + add) + ' g이므로 농도는 ' + (salt + add) + ' ÷ ' + (T + add) +
      ' × 100 = ' + newpct + '%입니다.',
      { num: newpct, T: T, pct: pct, add: add, salt: salt });
  });

  /* 17. 두 소금물을 섞은 농도 (5점) */
  def('g66mixedConcentration', function (rng) {
    var T1, p1, T2, p2, ans, guard = 0;
    while (guard++ < 400) {
      T1 = rng.pick([100, 200, 300]); T2 = rng.pick([100, 200, 300, 400]);
      p1 = rng.pick([2, 4, 5, 8]); p2 = rng.pick([10, 12, 15]);
      var s1 = T1 * p1 / 100, s2 = T2 * p2 / 100;
      ans = (s1 + s2) / (T1 + T2) * 100;
      if (ans === Math.round(ans)) break;
    }
    var s1 = T1 * p1 / 100, s2 = T2 * p2 / 100;
    var stem = [p1 + '% 소금물 ' + T1 + ' g과 ' + p2 + '% 소금물 ' + T2 + ' g을 섞었습니다. ' +
      '섞은 소금물의 농도는 몇 %입니까?'];
    return mcNum(rng, stem, fig(beakerFig('섞은 뒤 ' + (T1 + T2) + ' g', true)), ans, '%',
      [ans + 1, ans - 1, Math.round((p1 + p2) / 2), p2],
      '소금의 양은 ' + s1 + ' + ' + s2 + ' = ' + (s1 + s2) + ' g이고 소금물의 양은 ' + T1 + ' + ' + T2 +
      ' = ' + (T1 + T2) + ' g입니다. 따라서 농도는 ' + (s1 + s2) + ' ÷ ' + (T1 + T2) + ' × 100 = ' +
      ans + '%입니다.',
      { num: ans, T1: T1, p1: p1, T2: T2, p2: p2, s1: s1, s2: s2 });
  });

  /* 18. 두 수의 비 구하기 (5점) */
  def('g66percentCompare', function (rng) {
    var a, b, guard = 0;
    while (guard++ < 300) {
      a = rng.pick([20, 30, 40, 45, 60]); b = rng.pick([25, 30, 40, 50, 75]);
      if (a !== b) break;
    }
    var g = gcd(b, a);
    var correct = (b / g) + ' : ' + (a / g);
    var stem = ['가의 ' + a + '%와 나의 ' + b + '%가 같습니다. 가 : 나를 가장 간단한 자연수의 비로 나타내시오.'];
    return mc(rng, {
      stem: stem, figs: [],
      correct: correct,
      wrongs: wrongTexts(correct, [a + ' : ' + b, (a / g) + ' : ' + (b / g), b + ' : ' + a,
        (b / g + 1) + ' : ' + (a / g)], 4),
      expl: '가 × ' + a + '/100 = 나 × ' + b + '/100이므로 가 : 나 = ' + b + ' : ' + a + '입니다. ' +
        '이를 간단히 하면 ' + correct + '입니다.',
      meta: { noShort: true, a: a, b: b }
    });
  });

  /* 19. 부피가 몇 배 (5점) */
  def('g66boxChange', function (rng) {
    var a, b, c, ans, guard = 0;
    while (guard++ < 500) {
      a = rng.pick([2, 3]); b = rng.pick([2, 3, 4]); c = rng.pick([2, 3]);
      ans = a * b / c;
      if (ans === Math.floor(ans)) break;
    }
    var stem = ['어떤 직육면체의 가로를 ' + a + '배, 세로를 ' + b + '배, 높이를 1/' + c +
      '로 늘리거나 줄였습니다. 부피는 처음의 몇 배가 됩니까?'];
    return mcDec(rng, {
      stem: stem, figs: fig(boxFig(6, 4, 3, ['가로 × ' + a, '높이 × 1/' + c, '세로 × ' + b])),
      value: d2(ans), wrongs: [d2(a + b - 1), d2(a * b), d2(1 / c), d2(a * c)],
      expl: '부피는 (가로) × (세로) × (높이)이므로 각각의 변화를 곱하면 됩니다. ' + a + ' × ' + b +
        ' × 1/' + c + ' = ' + (a * b) + '/' + c + ' = ' + d2(ans) + '배입니다.',
      meta: { num: d2(ans), a: a, b: b, c: c }
    });
  });

  /* 20. 정육면체 겉넓이 색칠 비용 (5점) */
  def('g66cubePaint', function (rng) {
    var a = rng.int(3, 9), cost = rng.pick([2, 3, 4, 5]);
    var area = 6 * a * a, ans = area * cost;
    var stem = ['한 모서리의 길이가 ' + a + ' cm인 정육면체의 겉면을 모두 색칠하려고 합니다. ' +
      '1 cm²를 색칠하는 데 ' + cost + '원이 든다면 모두 몇 원이 필요합니까?'];
    return mcNum(rng, stem, fig(boxFig(a * 4, a * 4, a * 4, [a + ' cm', a + ' cm', a + ' cm'])), ans, '원',
      [ans + 100, ans - 100, a * a * cost, 12 * a * a * cost],
      '정육면체의 겉넓이는 한 면의 넓이 × 6입니다. ' + a + ' × ' + a + ' = ' + (a * a) + ' cm²이고 ' +
      '6 × ' + (a * a) + ' = ' + area + ' cm²입니다. 비용은 ' + area + ' × ' + cost + ' = ' + comma(ans) + '원입니다.',
      { num: ans, a: a, cost: cost, area: area });
  });

  /* 21. 두 번 할인한 비율 (6점) */
  def('g66percentChange', function (rng) {
    var p = rng.pick([10, 20, 25, 30]), q = rng.pick([10, 20]);
    var remain = (100 - p) * (100 - q) / 100;
    var paid = remain, disc = 100 - remain;
    var stem = ['정가의 ' + p + '%를 할인한 가격에서 다시 그 가격의 ' + q + '%를 할인하여 물건을 샀습니다. ' +
      '처음 정가의 몇 %를 낸 것입니까?'];
    return mcNum(rng, stem, [], paid, '%',
      [disc, p + q, 100 - p - q, paid + 10],
      '처음 할인 후의 가격은 정가의 ' + (100 - p) + '%입니다. 여기서 다시 ' + q + '%를 할인하면 정가의 ' +
      (100 - p) + '% × ' + (100 - q) + '/100 = ' + paid + '%를 내는 것입니다. (할인율은 ' + disc + '%입니다.)',
      { num: paid, p: p, q: q, disc: disc });
  });

  /* 22. 소금의 양 구하기 (6점) */
  def('g66concentrationReverse', function (rng) {
    var p, w, s, guard = 0;
    while (guard++ < 400) {
      p = rng.pick([5, 8, 10, 12, 20]);
      w = rng.pick([120, 160, 180, 240, 300]);
      s = w * p / (100 - p);
      if (s === Math.round(s) && s > 0) break;
    }
    var stem = ['물 ' + w + ' g에 소금을 넣어 ' + p + '% 소금물을 만들려고 합니다. ' +
      '넣어야 하는 소금은 몇 g입니까?'];
    return mcNum(rng, stem, fig(beakerFig('물 ' + w + ' g', false)), s, 'g',
      [s + 5, s - 5, w * p / 100, s + 10],
      '소금을 □ g이라 하면 소금물은 (' + w + ' + □) g이므로 □ ÷ (' + w + ' + □) × 100 = ' + p +
      '입니다. □ × 100 = ' + p + ' × (' + w + ' + □)이므로 □ × ' + (100 - p) + ' = ' + p + ' × ' + w +
      '이고 □ = ' + s + ' g입니다.',
      { num: s, p: p, w: w });
  });

  /* 23. 두 반을 합한 찬성률 (6점) */
  def('g66twoClassRate', function (rng) {
    var n1, n2, p1, p2, y1, y2, total, guard = 0;
    while (guard++ < 3000) {
      n1 = rng.pick([30, 40]); n2 = rng.pick([20, 30]);
      p1 = rng.pick([20, 25, 30, 40]); p2 = rng.pick([50, 60, 70]);
      y1 = n1 * p1 / 100; y2 = n2 * p2 / 100;
      total = (y1 + y2) / (n1 + n2) * 100;
      if (y1 === Math.floor(y1) && y2 === Math.floor(y2) && total === Math.floor(total)) break;
    }
    var rows = [['1반', n1, y1, p1], ['2반', n2, y2, p2]];
    var stem = ['두 반 학생들을 대상으로 찬성 여부를 조사한 표입니다. 두 반을 합하여 찬성한 학생은 ' +
      '전체의 몇 %입니까?'];
    return mcNum(rng, stem,
      fig(tableFig(['반', '학생 수', '찬성', '찬성률(%)'], rows, { cw: 60 })), Math.round(total), '%',
      [Math.round(total) + 2, Math.round(total) - 2, Math.round((p1 + p2) / 2), p2],
      '1반의 찬성 학생은 ' + y1 + '명, 2반은 ' + y2 + '명입니다. 두 반 전체 학생은 ' + n1 + ' + ' + n2 +
      ' = ' + (n1 + n2) + '명이고 찬성한 학생은 ' + y1 + ' + ' + y2 + ' = ' + (y1 + y2) + '명이므로 ' +
      (y1 + y2) + ' ÷ ' + (n1 + n2) + ' × 100 = ' + Math.round(total) + '%입니다.',
      { num: Math.round(total), n1: n1, n2: n2, p1: p1, p2: p2, y1: y1, y2: y2 });
  });

  /* 24. 잘라낸 뒤 겉넓이 (6점) */
  def('g66cutSurface', function (rng) {
    var w = rng.int(6, 10), d = rng.int(5, 8), h = rng.int(4, 6);
    var correct = '변하지 않는다';
    var stem = ['가로 ' + w + ' cm, 세로 ' + d + ' cm, 높이 ' + h + ' cm인 직육면체의 한 꼭짓점에서 ' +
      '한 모서리가 2 cm인 정육면체를 잘라내었습니다. 처음 직육면체와 비교하여 남은 입체의 겉넓이는 어떻게 됩니까?'];
    return mc(rng, {
      stem: stem, figs: fig(boxFig(w, h, d, [w + ' cm', h + ' cm', d + ' cm'])),
      correct: correct,
      wrongs: ['2 cm²만큼 늘어난다', '4 cm²만큼 줄어든다', '8 cm²만큼 늘어난다', '8 cm²만큼 줄어든다'],
      expl: '정육면체를 잘라내면 없어지는 면은 3개(각 2 × 2 = 4 cm²)이고, 새로 생기는 면도 3개입니다. ' +
        '없어진 면과 새로 생긴 면의 넓이가 같으므로 겉넓이는 변하지 않습니다.',
      meta: { noShort: true, w: w, d: d, h: h }
    });
  });

  /* 25. 세 번 이어지는 백분율 (6점) */
  def('g66ratioPercentMix', function (rng) {
    var p, q, total, b, c, guard = 0;
    while (guard++ < 500) {
      p = rng.pick([20, 25, 40, 50]); q = rng.pick([20, 25, 40, 50]);
      total = rng.pick([200, 300, 400, 500]);
      b = total * p / 100; c = b * q / 100;
      if (b === Math.floor(b) && c === Math.floor(c) && c > 0) break;
    }
    var stem = ['어느 마을 사람들의 ' + p + '%는 어른이고, 어른의 ' + q + '%는 남자입니다. ' +
      '남자가 ' + c + '명일 때, 이 마을 사람은 모두 몇 명입니까?'];
    var pp = p * q / 100;
    return mcNum(rng, stem, fig(pieQ([{ label: '어른 남자', v: pp },
      { label: '어른 여자', v: p - pp }, { label: '어린이', v: 100 - p }], { title: '마을 사람' })), total, '명',
      [total + 100, total - 100, c * 2, b],
      '어른은 전체의 ' + p + '%이고 남자는 어른의 ' + q + '%이므로 남자는 전체의 ' + p + ' × ' + q +
      '/100 = ' + (p * q / 100) + '%입니다. 전체를 □명이라 하면 □ × ' + (p * q / 100) + '/100 = ' + c +
      '이므로 □ = ' + total + '명입니다.',
      { num: total, p: p, q: q, b: b, c: c });
  });
  /* ================================================================
     9월 — 6학년 2학기 중반
     (분수·소수 혼합 나눗셈 · 공간과 입체 · 비례식과 비례배분 · 닮음비 기초)
     ================================================================ */

  /* 쌓기나무 겉면의 수 (바닥 포함) */
  function surfaceFaces(grid) {
    var R = grid.length, C = grid[0].length, cells = 0, side = 0, r, c;
    function h(r2, c2) {
      if (r2 < 0 || r2 >= R || c2 < 0 || c2 >= C) return 0;
      return grid[r2][c2];
    }
    for (r = 0; r < R; r++) {
      for (c = 0; c < C; c++) {
        if (grid[r][c] > 0) cells++;
        side += Math.max(0, grid[r][c] - h(r - 1, c));
        side += Math.max(0, grid[r][c] - h(r + 1, c));
        side += Math.max(0, grid[r][c] - h(r, c - 1));
        side += Math.max(0, grid[r][c] - h(r, c + 1));
      }
    }
    return 2 * cells + side;
  }
  function gridTotal(grid) {
    var t = 0, r, c;
    for (r = 0; r < grid.length; r++) for (c = 0; c < grid[0].length; c++) t += grid[r][c];
    return t;
  }
  function frontHeights(grid) {
    var out = [], c, r;
    for (c = 0; c < grid[0].length; c++) {
      var m = 0;
      for (r = 0; r < grid.length; r++) if (grid[r][c] > m) m = grid[r][c];
      out.push(m);
    }
    return out;
  }
  function sideHeights(grid) {
    var out = [], r, c;
    for (r = 0; r < grid.length; r++) {
      var m = 0;
      for (c = 0; c < grid[0].length; c++) if (grid[r][c] > m) m = grid[r][c];
      out.push(m);
    }
    return out;
  }
  function randGrid(rng, R, C, maxH) {
    var g = [], r, c;
    for (r = 0; r < R; r++) {
      g.push([]);
      for (c = 0; c < C; c++) g[r].push(rng.int(0, maxH));
    }
    if (gridTotal(g) === 0) g[0][0] = 1;
    return g;
  }

  /* 1. 분수와 소수가 섞인 나눗셈 (3점) */
  def('g69mixDivCond', function (rng) {
    var decs = [[0.2, [1, 5]], [0.25, [1, 4]], [0.5, [1, 2]], [0.75, [3, 4]], [1.5, [3, 2]]];
    var dc = rng.pick(decs);
    var n = rng.pick([2, 3, 4, 5]), d = rng.pick([3, 4, 5, 6, 8]), guard = 0;
    while (guard++ < 200) {
      n = rng.pick([2, 3, 4, 5]); d = rng.pick([3, 4, 5, 6, 8]);
      if (n < d && gcd(n, d) === 1) break;
    }
    var ans = fmul([n, d], [dc[1][1], dc[1][0]]);
    var stem = [n + '/' + d + ' ÷ ' + dc[0] + '의 몫을 분수로 나타내시오.'];
    return fracMC(rng, {
      stem: stem, figs: fig(fracBarFig(d, n, 1, '나누어지는 수 ' + n + '/' + d)),
      n: ans[0], d: ans[1],
      wrongs: [[n, d * Math.round(dc[0] * 10)], [n * dc[1][0], d], [ans[1], ans[0]], [n * 2, d]],
      expl: '소수 ' + dc[0] + '을 분수로 나타내면 ' + dc[1][0] + '/' + dc[1][1] + '입니다. ' +
        n + '/' + d + ' ÷ ' + dc[1][0] + '/' + dc[1][1] + ' = ' + n + '/' + d + ' × ' + dc[1][1] + '/' +
        dc[1][0] + ' = ' + Exam.text(Exam.fracTok(ans[0], ans[1])) + '입니다.',
      meta: { nn: ans[0], dd: ans[1] }
    });
  });

  /* 2. 쌓기나무의 개수 (3점) */
  def('g69stackTotal', function (rng) {
    var g, guard = 0;
    while (guard++ < 200) {
      g = randGrid(rng, 3, 3, 3);
      var t = gridTotal(g);
      if (t >= 7 && t <= 14) break;
    }
    var total = gridTotal(g);
    var stem = ['쌓기나무를 쌓아 만든 모양입니다. 쌓기나무는 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(stackIsoFig(g)), total, '개',
      [total + 1, total - 1, total + 2, total + 3],
      '보이는 기둥의 높이를 세어 더합니다. 높이가 1인 곳, 2인 곳, 3인 곳의 쌓기나무를 모두 더하면 ' +
      total + '개입니다.',
      { num: total, grid: g });
  });

  /* 3. 위에서 본 그림으로 빈칸 찾기 (3점) */
  def('g69stackTopNum', function (rng) {
    var g = randGrid(rng, 2, 3, 3), r, c, total = gridTotal(g);
    /* 높이가 가장 큰 칸 하나를 가린다 */
    var best = null;
    for (r = 0; r < 2; r++) for (c = 0; c < 3; c++) if (!best || g[r][c] > g[best[0]][best[1]]) best = [r, c];
    var hide = {}; hide[best[0] + ',' + best[1]] = 1;
    var ans = g[best[0]][best[1]];
    var stem = ['쌓기나무를 위에서 본 그림에 각 칸에 쌓은 쌓기나무의 수를 적었습니다. ' +
      '쌓기나무는 모두 ' + total + '개일 때, ?에 알맞은 수는 얼마입니까?'];
    var wrongs = [ans + 1, ans - 1, total, ans + 2];
    return mcNum(rng, stem, fig(stackTopFig(g, { nums: true, hide: hide })), ans, '개',
      wrongs,
      '위에서 본 그림의 수를 모두 더하면 쌓기나무의 전체 수가 됩니다. 전체 ' + total + '개에서 나머지 칸의 수의 합 ' +
      (total - ans) + josaNum(total - ans, '을', '를') + ' 빼면 ' + ans + '개입니다.',
      { num: ans, total: total, grid: g });
  });

  /* 4. 비례식의 빈칸 (3점) */
  def('g69proportionBasic', function (rng) {
    var a = rng.int(2, 6), b = rng.int(3, 9), k = rng.int(2, 6), guard = 0;
    while (guard++ < 100) {
      a = rng.int(2, 6); b = rng.int(3, 9); k = rng.int(2, 6);
      if (a !== b && gcd(a, b) === 1) break;
    }
    var x = a * k, y = b * k;
    var stem = [a + ' : ' + b + ' = ' + x + ' : □일 때, □ 안에 알맞은 수를 구하시오.'];
    return mcNum(rng, stem, [], y, '',
      [y + b, y - b, x, a + b],
      '비례식에서 안쪽 두 수의 곱과 바깥쪽 두 수의 곱이 같습니다. ' + b + ' × ' + x + ' = ' + a +
      ' × □이므로 □ = ' + (b * x) + ' ÷ ' + a + ' = ' + y + '입니다.',
      { num: y, a: a, b: b, k: k });
  });

  /* 5. 비례배분 기본 (3점) */
  def('g69ratioShare', function (rng) {
    var a, b, unit = rng.pick([20, 30, 40, 50]), guard = 0;
    while (guard++ < 200) {
      a = rng.int(2, 5); b = rng.int(3, 7);
      if (gcd(a, b) === 1) break;
    }
    var total = (a + b) * unit;
    var big = b * unit;
    var stem = ['사탕 ' + total + '개를 ' + a + ' : ' + b + ro(b) + ' 나누어 가질 때, 더 많이 갖는 사람은 몇 개를 갖습니까?'];
    return mcNum(rng, stem, fig(ratioBarFig([{ name: '나눈 결과', parts: [a, b] }])), big, '개',
      [big + unit, big - unit, a * unit, total],
      '전체를 ' + (a + b) + '부분으로 나누면 한 부분은 ' + total + ' ÷ ' + (a + b) + ' = ' + unit +
      '개입니다. 더 많이 갖는 사람은 ' + b + '부분이므로 ' + b + ' × ' + unit + ' = ' + big + '개입니다.',
      { num: big, a: a, b: b, unit: unit, total: total });
  });

  /* 6. 혼합 나눗셈 역산 (4점) */
  def('g69mixDivReverse', function (rng) {
    var decs = [[0.25, 1, 4], [0.5, 1, 2], [0.75, 3, 4], [0.2, 1, 5], [1.5, 3, 2]];
    var dc = rng.pick(decs);
    var rn = rng.pick([1, 2, 3]), rd = rng.pick([3, 4, 5]), guard = 0;
    while (guard++ < 200) {
      rn = rng.pick([1, 2, 3]); rd = rng.pick([3, 4, 5]);
      if (rn < rd && gcd(rn, rd) === 1) break;
    }
    var ans = fmul([rn, rd], [dc[1], dc[2]]);
    var stem = ['□ ÷ ' + dc[0] + ' = ' + rn + '/' + rd + '일 때, □ 안에 알맞은 수를 구하시오.'];
    return fracMC(rng, {
      stem: stem, figs: dc[0] < 1 ? fig(fracBarFig(dc[2], dc[1], 1, '소수 ' + dc[0] + ' = ' + dc[1] + '/' + dc[2])) : [],
      n: ans[0], d: ans[1],
      wrongs: [[rn, rd * 2], [ans[1], ans[0]], [ans[0] + 1, ans[1]], [rn * 2, rd]],
      expl: '□는 몫 ' + rn + '/' + rd + '와 나누는 수 ' + dc[0] + '를 곱해서 구합니다. ' +
        dc[0] + ' = ' + dc[1] + '/' + dc[2] + '이므로 ' + rn + '/' + rd + ' × ' + dc[1] + '/' + dc[2] + ' = ' +
        Exam.text(Exam.fracTok(ans[0], ans[1])) + '입니다.',
      meta: { nn: ans[0], dd: ans[1] }
    });
  });

  /* 7. 앞·옆에서 본 모양으로 가장 많이 (4점) */
  def('g69stackFrontMax', function (rng) {
    var g, guard = 0;
    while (guard++ < 300) {
      g = randGrid(rng, 2, 3, 3);
      if (gridTotal(g) >= 6) break;
    }
    var f = frontHeights(g), s = sideHeights(g);
    var maxTotal = 0, i, j;
    for (j = 0; j < s.length; j++) for (i = 0; i < f.length; i++) maxTotal += Math.min(f[i], s[j]);
    var stem = ['쌓기나무를 쌓아 만든 모양을 앞에서 본 모양과 오른쪽에서 본 모양입니다. ' +
      '이렇게 보이는 모양이 되도록 쌓을 때, 쌓기나무를 가장 많이 사용한 경우는 모두 몇 개입니까?'];
    return mcNum(rng, stem, [FIG(viewFig(f, '앞에서 본 모양')), FIG(viewFig(s, '오른쪽에서 본 모양'))], maxTotal, '개',
      [maxTotal + 1, maxTotal - 2, maxTotal + 2, gridTotal(g)],
      '앞에서 본 모양의 각 열의 높이와 오른쪽에서 본 모양의 각 줄의 높이 중 작은 값을 그 칸에 놓을 때 ' +
      '가장 많이 쌓을 수 있습니다. 각 칸의 값을 더하면 ' + maxTotal + '개입니다.',
      { num: maxTotal, front: f, side: s, grid: g });
  });

  /* 8. 앞에서 본 모양의 칸 수 (4점) */
  def('g69stackViewCount', function (rng) {
    var g, guard = 0;
    while (guard++ < 300) {
      g = randGrid(rng, 3, 3, 3);
      if (gridTotal(g) >= 8) break;
    }
    var f = frontHeights(g), cells = 0, i;
    for (i = 0; i < f.length; i++) cells += f[i];
    var stem = ['쌓기나무를 쌓아 만든 모양입니다. 이 모양을 앞에서 보았을 때 보이는 정사각형 모양의 칸은 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(stackIsoFig(g)), cells, '개',
      [cells + 1, cells - 1, cells + 2, gridTotal(g)],
      '앞에서 보면 각 열에서 가장 높은 기둥의 높이만큼 칸이 보입니다. 앞에서 본 높이는 ' +
      f.join(', ') + '이므로 모두 ' + cells + '칸입니다.',
      { num: cells, front: f, grid: g });
  });

  /* 9. 비례식 문장제 (4점) */
  def('g69proportionStory', function (rng) {
    var h1 = rng.pick([2, 3, 4]), d1 = h1 * rng.pick([40, 50, 60]), h2 = h1 + rng.int(1, 3);
    var d2 = d1 / h1 * h2;
    var stem = ['자동차가 같은 빠르기로 ' + h1 + '시간 동안 ' + d1 + ' km를 달렸습니다. ' +
      '이 빠르기로 ' + h2 + '시간 동안 달리면 몇 km를 갈 수 있습니까?'];
    return mcNum(rng, stem, [], d2, 'km',
      [d2 + 20, d2 - 20, d1 + h2, d1 * h2],
      '시간과 거리는 비례합니다. ' + h1 + ' : ' + h2 + ' = ' + d1 + ' : □이므로 □ = ' + d1 + ' × ' +
      h2 + ' ÷ ' + h1 + ' = ' + d2 + ' km입니다.',
      { num: d2, h1: h1, h2: h2, d1: d1 });
  });

  /* 10. 세 사람에게 비례배분 (4점) */
  def('g69shareThree', function (rng) {
    var parts = rng.shuffle([[2, 3, 5], [1, 3, 4], [2, 4, 6], [3, 4, 5], [1, 2, 5]]);
    var p = parts[0], unit = rng.pick([20, 30, 40, 50]);
    var total = (p[0] + p[1] + p[2]) * unit;
    var mx = Math.max(p[0], p[1], p[2]) * unit;
    var stem = ['구슬 ' + total + '개를 세 사람에게 ' + p[0] + ' : ' + p[1] + ' : ' + p[2] +
      ro(p[2]) + ' 나누어 주려고 합니다. 가장 많이 받는 사람은 몇 개를 받습니까?'];
    return mcNum(rng, stem, fig(ratioBarFig([{ name: '세 사람의 몫', parts: p }])), mx, '개',
      [mx + unit, mx - unit, total, unit],
      '전체를 ' + (p[0] + p[1] + p[2]) + '부분으로 나누면 한 부분은 ' + total + ' ÷ ' +
      (p[0] + p[1] + p[2]) + ' = ' + unit + '개입니다. 가장 많은 사람은 ' + Math.max(p[0], p[1], p[2]) +
      '부분이므로 ' + mx + '개입니다.',
      { num: mx, p: p, unit: unit, total: total });
  });

  /* 11. 맞물린 톱니바퀴 (4점) */
  def('g69gearTeeth', function (rng) {
    var turns = rng.pick([2, 3, 4, 6]), t1 = rng.pick([12, 15, 20, 24]);
    var ds = divisors(turns * t1).filter(function (v) { return v >= 12 && v <= 48 && v !== t1; });
    var t2 = ds.length ? rng.pick(ds) : t1 * 2;
    var ans = turns * t1 / t2;
    var stem = ['톱니가 ' + t1 + '개인 톱니바퀴 가와 ' + t2 + '개인 톱니바퀴 나가 맞물려 있습니다. ' +
      '가가 ' + turns + '바퀴 도는 동안 나는 몇 바퀴 돕니까?'];
    return mcDec(rng, {
      stem: stem, figs: fig(gearPairFig(t1, t2, '가', '나')),
      value: ans, unit: '바퀴', wrongs: [d2(turns * t2 / t1), turns, d2(ans + 1), d2(ans * 2)],
      expl: '맞물린 두 톱니바퀴는 움직인 톱니의 수가 같습니다. 가가 ' + turns + '바퀴 돌면 톱니는 ' +
        (turns * t1) + '개 지나가므로 나는 ' + (turns * t1) + ' ÷ ' + t2 + ' = ' + ans + '바퀴 돕니다.',
      meta: { num: ans, t1: t1, t2: t2, turns: turns }
    });
  });

  /* 12. 닮음비와 둘레 (4점) */
  def('g69similarPeri', function (rng) {
    var a = rng.pick([1, 2]), b = a === 1 ? rng.pick([2, 3]) : 3, unit = rng.pick([4, 5, 6, 8, 10]);
    var p1 = a * unit, p2 = b * unit;
    var stem = ['닮은 두 직사각형이 있습니다. 작은 직사각형과 큰 직사각형의 닮음비가 ' + a + ' : ' + b +
      '이고 작은 직사각형의 둘레가 ' + p1 + ' cm일 때, 큰 직사각형의 둘레는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(similarFig(a, b, '작은 사각형', '큰 사각형')), p2, 'cm',
      [p2 + a, p2 - a, p1 * b, p1 + b],
      '닮은 도형에서 대응하는 변의 길이의 비는 닮음비와 같습니다. 둘레의 비도 닮음비와 같으므로 ' +
      p1 + ' : □ = ' + a + ' : ' + b + '이고 □ = ' + p1 + ' × ' + b + ' ÷ ' + a + ' = ' + p2 + ' cm입니다.',
      { num: p2, a: a, b: b, p1: p1 });
  });

  /* 13. 닮음비와 넓이 (4점) */
  def('g69similarArea', function (rng) {
    var a = rng.pick([1, 2]), b = a + rng.int(1, 2), unit = rng.pick([3, 4, 5, 6]);
    var ar1 = a * a * unit, ar2 = b * b * unit;
    var stem = ['닮음비가 ' + a + ' : ' + b + '인 두 도형이 있습니다. 작은 도형의 넓이가 ' + ar1 +
      ' cm²일 때, 큰 도형의 넓이는 몇 cm²입니까?'];
    return mcNum(rng, stem, fig(similarFig(a, b, ar1 + ' cm²', '? cm²')), ar2, 'cm²',
      [ar2 + b, ar2 - b, ar1 * b / a, ar2 + ar1],
      '닮은 두 도형의 넓이의 비는 닮음비의 제곱과 같습니다. ' + a + '×' + a + ' : ' + b + '×' + b + ' = ' +
      (a * a) + ' : ' + (b * b) + '이므로 넓이는 ' + ar1 + ' × ' + (b * b) + ' ÷ ' + (a * a) + ' = ' +
      ar2 + ' cm²입니다.',
      { num: ar2, a: a, b: b, ar1: ar1 });
  });

  /* 14. 쌓기나무의 겉넓이 (4점) */
  def('g69stackSurface', function (rng) {
    var g, guard = 0;
    while (guard++ < 300) {
      g = randGrid(rng, 2, 3, 2);
      if (gridTotal(g) >= 5 && gridTotal(g) <= 9) break;
    }
    var faces = surfaceFaces(g);
    var stem = ['쌓기나무를 쌓아 만든 모양입니다. 이 모양의 겉면(바닥에 닿는 면도 포함)은 모두 몇 면입니까?'];
    return mcNum(rng, stem, fig(stackIsoFig(g)), faces, '면',
      [faces + 2, faces - 2, 6 * gridTotal(g), faces + 4],
      '위에서 보는 면과 바닥에 닿는 면은 각각 쌓기나무가 있는 칸의 수와 같고, 옆에서 보이는 면은 ' +
      '기둥의 높이 차이마다 생깁니다. 위·아래에서 보는 면이 ' + (2 * (faces - (faces - 2 * gridTotal(g)) > 0 ? 1 : 1)) + '' +
      '칸씩이고, 옆면을 모두 더하면 겉면은 모두 ' + faces + '면입니다.',
      { num: faces, grid: g });
  });

  /* 15. 두 항에 같은 수 더하기 (4점) */
  def('g69ratioDouble', function (rng) {
    var a, b, c, d, x, guard = 0;
    while (guard++ < 400) {
      a = rng.int(1, 5); b = a + rng.int(1, 4);
      c = rng.int(1, 4); d = c + rng.int(1, 3);
      x = (c * b - d * a) / (d - c);
      if (x >= 1 && x === Math.round(x) && gcd(a, b) === 1 && gcd(c, d) === 1) break;
    }
    var stem = ['비 ' + a + ' : ' + b + '의 두 항에 같은 수를 더하였더니 두 수의 비가 ' + c + ' : ' + d +
      '가 되었습니다. 더한 수는 얼마입니까?'];
    return mcNum(rng, stem, [], x, '',
      [x + 1, x - 1, x + 2, b - a],
      '더한 수를 □라 하면 (' + a + ' + □) : (' + b + ' + □) = ' + c + ' : ' + d + '입니다. ' +
      '안쪽 두 수의 곱과 바깥쪽 두 수의 곱이 같으므로 ' + c + ' × (' + b + ' + □) = ' + d + ' × (' + a +
      ' + □)이고, □ = ' + x + '입니다.',
      { num: x, a: a, b: b, c: c, d: d });
  });

  /* 16. 연속 혼합 나눗셈 (5점) */
  def('g69mixDivChain', function (rng) {
    var a = rng.pick([1, 2, 3]), b = rng.pick([2, 3, 4, 5]), decs = [[0.5, 1, 2], [0.25, 1, 4], [0.2, 1, 5]];
    var dc = rng.pick(decs);
    var c = rng.pick([1, 2, 3]), d = rng.pick([2, 3, 4, 5]), guard = 0;
    while (guard++ < 300) {
      a = rng.pick([1, 2, 3]); b = rng.pick([2, 3, 4, 5]);
      c = rng.pick([1, 2, 3]); d = rng.pick([2, 3, 4, 5]);
      if (a < b && c < d && gcd(a, b) === 1 && gcd(c, d) === 1) break;
    }
    var one = fdiv([a, b], [dc[1], dc[2]]);
    var ans = fdiv(one, [c, d]);
    var stem = [a + '/' + b + ' ÷ ' + dc[0] + ' ÷ ' + c + '/' + d + '의 값을 구하시오.'];
    return fracMC(rng, {
      stem: stem, figs: fig(fracBarFig(b, a, 1, '처음 수 ' + a + '/' + b)),
      n: ans[0], d: ans[1],
      wrongs: [[a * d, b * c], [a * dc[1] * d, b * dc[2] * c * 2], [ans[1], ans[0]], [a, b * c * d]],
      expl: '나눗셈은 앞에서부터 차례대로 계산합니다. ' + a + '/' + b + ' ÷ ' + dc[0] + ' = ' +
        Exam.text(Exam.fracTok(one[0], one[1])) + '이고, 이 수를 ' + c + '/' + d + '로 나누면 ' +
        Exam.text(Exam.fracTok(one[0], one[1])) + ' × ' + d + '/' + c + ' = ' +
        Exam.text(Exam.fracTok(ans[0], ans[1])) + '입니다.',
      meta: { nn: ans[0], dd: ans[1] }
    });
  });

  /* 17. 정육면체로 쌓은 쌓기나무의 겉면 (5점) */
  def('g69stackCube', function (rng) {
    var n = rng.int(3, 6);
    var total = n * n * n, faces = 6 * n * n;
    var stem = ['쌓기나무 ' + total + '개를 정육면체 모양으로 빈틈없이 쌓았습니다. 이 정육면체의 겉면은 모두 몇 면입니까?'];
    var g = [], r, c;
    for (r = 0; r < n; r++) { g.push([]); for (c = 0; c < n; c++) g[r].push(n); }
    return mcNum(rng, stem, fig(stackIsoFig(g)), faces, '면',
      [faces + 6, faces - 6, total, 4 * n * n],
      '쌓기나무 ' + total + '개로 만든 정육면체는 한 변에 쌓기나무가 ' + n + '개씩 있습니다. ' +
      '한 면은 ' + n + ' × ' + n + ' = ' + (n * n) + '개의 겉면으로 이루어지고 이런 면이 6개이므로 ' +
      faces + '면입니다.',
      { num: faces, n: n, total: total });
  });

  /* 18. 세 개의 톱니바퀴 (5점) */
  def('g69gearChain', function (rng) {
    var t1, t2, t3, turns, ans, guard = 0;
    while (guard++ < 400) {
      t1 = rng.pick([12, 16, 20]); t2 = rng.pick([24, 32, 40]); t3 = rng.pick([8, 10, 12, 15]);
      turns = rng.pick([2, 3, 4, 5]);
      ans = turns * t1 / t3;
      if (ans === Math.floor(ans) && ans >= 1 && ans !== turns) break;
    }
    var stem = ['톱니가 ' + t1 + '개, ' + t2 + '개, ' + t3 + '개인 톱니바퀴 가, 나, 다가 차례대로 맞물려 있습니다. ' +
      '가가 ' + turns + '바퀴 도는 동안 다는 몇 바퀴 돕니까?'];
    return mcDec(rng, {
      stem: stem, figs: fig(gearTripleFig(t1, t2, t3)),
      value: d2(ans), unit: '바퀴', wrongs: [d2(turns * t1 / t2), d2(turns * t2 / t3), turns, d2(ans + 1)],
      expl: '이웃한 두 톱니바퀴가 지나간 톱니의 수는 같습니다. 가가 ' + turns + '바퀴 돌면 톱니 ' +
        (turns * t1) + '개가 지나가고, 나도 ' + (turns * t1) + '개가 지나갑니다. 다는 ' + (turns * t1) +
        ' ÷ ' + t3 + ' = ' + d2(ans) + '바퀴 돕니다.',
      meta: { num: d2(ans), t1: t1, t2: t2, t3: t3, turns: turns }
    });
  });

  /* 19. 축척 (5점) */
  def('g69proportionScale', function (rng) {
    var scale = rng.pick([10000, 20000, 25000, 50000]);
    var cm = rng.pick([4, 5, 6, 8, 10]);
    var realCm = cm * scale, km = realCm / 100000;
    var stem = ['어느 지도에서 두 지점 사이의 거리가 ' + cm + ' cm입니다. 이 지도의 축척이 1 : ' +
      comma(scale) + '일 때, 실제 거리는 몇 km입니까?'];
    return mcDec(rng, {
      stem: stem, figs: [],
      value: d2(km), unit: 'km', wrongs: [d2(km * 10), d2(km / 10), d2(km + 1), d2(realCm / 1000)],
      expl: '축척 1 : ' + comma(scale) + '은 지도에서 1 cm가 실제로 ' + comma(scale) + ' cm임을 뜻합니다. ' +
        cm + ' × ' + comma(scale) + ' = ' + comma(realCm) + ' cm이고, 1 km = 100000 cm이므로 ' +
        d2(km) + ' km입니다.',
      meta: { num: d2(km), scale: scale, cm: cm }
    });
  });

  /* 20. 비례배분으로 차이 알기 (5점) */
  def('g69shareDifference', function (rng) {
    var a = rng.int(2, 4), b = a + rng.int(1, 3), unit = rng.pick([50, 100, 150, 200]);
    var total = (a + b) * unit, diff = (b - a) * unit;
    var stem = ['용돈 ' + comma(total) + '원을 형과 동생이 ' + a + ' : ' + b + ro(b) + ' 나누어 가졌더니 ' +
      '두 사람이 받은 금액의 차가 ' + comma(diff) + '원이었습니다. 처음 용돈은 얼마였습니까?'];
    return mcNum(rng, stem, [], total, '원',
      [total + unit, total - unit, diff, total * 2],
      '두 사람의 몫의 차는 (' + b + ' − ' + a + ') = ' + (b - a) + '부분입니다. 한 부분을 □원이라 하면 ' +
      (b - a) + ' × □ = ' + comma(diff) + '이므로 □ = ' + comma(unit) + '원입니다. 전체는 ' +
      (a + b) + '부분이므로 ' + (a + b) + ' × ' + comma(unit) + ' = ' + comma(total) + '원입니다.',
      { num: total, a: a, b: b, unit: unit, diff: diff });
  });

  /* 21. 몫의 범위로 자연수 세기 (6점) */
  def('g69mixDivInequality', function (rng) {
    var decs = [[0.6, 3, 5], [0.4, 2, 5], [0.75, 3, 4], [0.8, 4, 5], [0.25, 1, 4]];
    var dc, k, cnt = 0, m, list = [], guard = 0;
    while (guard++ < 400) {
      dc = rng.pick(decs); k = rng.pick([3, 4, 5, 6]);
      if (k * dc[2] % dc[1] === 0) continue;   /* m/소수가 딱 k가 되는 경계는 피한다 */
      cnt = 0; list = [];
      for (m = 1; m <= 60; m++) if (m * dc[2] < k * dc[1]) { cnt++; if (list.length < 6) list.push(m); }
      if (cnt >= 2 && cnt <= 8) break;
    }
    var stem = ['□ ÷ ' + dc[0] + '의 몫이 ' + k + '보다 작게 되는 자연수 □는 모두 몇 개입니까?'];
    return mcNum(rng, stem, [], cnt, '개',
      [cnt + 1, cnt - 1, cnt + 2, k],
      '□ ÷ ' + dc[0] + ' = □ × ' + dc[2] + '/' + dc[1] + '입니다. 이것이 ' + k + '보다 작으려면 □ < ' +
      d2(k * dc[0]) + '이어야 하므로 □는 ' + list.join(', ') + '입니다. 모두 ' + cnt + '개입니다.',
      { num: cnt, dec: dc[0], dn: dc[1], dd: dc[2], k: k, list: list });
  });

  /* 22. 두 모양의 겉면 비교 (6점) */
  def('g69stackCompare', function (rng) {
    var g1, g2, guard = 0;
    while (guard++ < 400) {
      g1 = randGrid(rng, 2, 3, 2); g2 = randGrid(rng, 2, 3, 2);
      if (gridTotal(g1) === gridTotal(g2) && gridTotal(g1) >= 5 && surfaceFaces(g1) !== surfaceFaces(g2)) break;
    }
    var f1 = surfaceFaces(g1), f2 = surfaceFaces(g2);
    var stem = ['두 사람이 같은 수의 쌓기나무를 쌓아 만든 모양 가와 나입니다. 겉면의 수가 더 많은 모양은 어느 것입니까?'];
    var correct = f1 > f2 ? '가' : '나';
    return mc(rng, {
      stem: stem, figs: [FIG(stackIsoFig(g1, '가')), FIG(stackIsoFig(g2, '나'))],
      correct: correct,
      wrongs: [f1 === f2 ? '가와 나가 같다' : (correct === '가' ? '나' : '가'), '가와 나가 같다',
        '비교할 수 없다', '가와 나 모두 겉면의 수가 같다'],
      expl: '가의 겉면은 ' + f1 + '면, 나의 겉면은 ' + f2 + '면입니다. 쌓기나무의 수가 같아도 서로 붙어 있는 면이 많을수록 ' +
        '겉면의 수가 적어지므로 겉면의 수가 더 많은 것은 ' + correct + '입니다.',
      meta: { noShort: true, f1: f1, f2: f2 }
    });
  });

  /* 23. 닮음비와 넓이의 합 (6점) */
  def('g69similarSum', function (rng) {
    var a = rng.pick([1, 2]), b = a === 1 ? rng.pick([2, 3]) : 3;
    var sa = a * a, sb = b * b, unit = rng.pick([3, 4, 5, 6]);
    var sum = (sa + sb) * unit, big = sb * unit;
    var stem = ['닮음비가 ' + a + ' : ' + b + '인 두 도형의 넓이의 합이 ' + sum + ' cm²입니다. ' +
      '큰 도형의 넓이는 몇 cm²입니까?'];
    return mcNum(rng, stem, fig(similarFig(a, b, '작은 도형', '큰 도형')), big, 'cm²',
      [big + unit, big - unit, sum - big, sum],
      '넓이의 비는 닮음비의 제곱과 같으므로 ' + sa + ' : ' + sb + '입니다. 합은 ' + (sa + sb) +
      '부분이므로 한 부분은 ' + sum + ' ÷ ' + (sa + sb) + ' = ' + unit + ' cm²입니다. 큰 도형은 ' +
      sb + '부분이므로 ' + sb + ' × ' + unit + ' = ' + big + ' cm²입니다.',
      { num: big, a: a, b: b, sum: sum, unit: unit });
  });

  /* 24. 표시가 다시 만나는 동안 (6점) */
  def('g69gearTime', function (rng) {
    var t1 = rng.pick([12, 18, 20, 24]), t2 = rng.pick([30, 36, 45, 48]);
    var L = lcm(t1, t2), turns = L / t1;
    var stem = ['톱니가 ' + t1 + '개인 톱니바퀴 가와 ' + t2 + '개인 톱니바퀴 나가 맞물려 있습니다. ' +
      '두 톱니바퀴에 표시를 하고 돌리기 시작하여 표시가 처음으로 다시 만날 때까지 가는 몇 바퀴 돕니까?'];
    return mcNum(rng, stem, fig(gearPairFig(t1, t2, '가', '나')), turns, '바퀴',
      [turns + 1, turns - 1, lcm(t1, t2) / t2, turns + 2],
      '표시가 다시 만나려면 두 톱니바퀴가 지나간 톱니의 수가 같아야 하고, 그 수는 ' + t1 + josaNum(t1, '과', '와') + ' ' + t2 +
      '의 공배수입니다. 처음 만나는 때는 최소공배수인 ' + L + '개의 톱니가 지나갈 때이므로 가는 ' +
      L + ' ÷ ' + t1 + ' = ' + turns + '바퀴 돕니다.',
      { num: turns, t1: t1, t2: t2, L: L });
  });

  /* 25. 비례배분 종합 (6점) */
  def('g69shareMix', function (rng) {
    var p = rng.shuffle([[2, 3, 4], [1, 2, 4], [3, 4, 5], [2, 3, 5]])[0];
    var unit = rng.pick([40, 60, 80, 100]);
    var total = (p[0] + p[1] + p[2]) * unit;
    var mx = Math.max(p[0], p[1], p[2]), mid = p.slice().sort(function (x, y) { return x - y; })[1];
    var diff = (mx - mid) * unit;
    var stem = ['전체 ' + total + '개를 ' + p[0] + ' : ' + p[1] + ' : ' + p[2] +
      '로 나누었습니다. 가장 많이 받은 사람과 두 번째로 많이 받은 사람의 차가 ' + diff +
      '개일 때, 전체는 몇 개입니까?'];
    return mcNum(rng, stem, fig(ratioBarFig([{ name: '나눈 결과', parts: p }])), total, '개',
      [total + unit, total - unit, diff, total * 2],
      '가장 많은 몫과 두 번째 몫의 차는 ' + mx + ' − ' + mid + ' = ' + (mx - mid) + '부분입니다. ' +
      '한 부분은 ' + diff + ' ÷ ' + (mx - mid) + ' = ' + unit + '개이고 전체는 ' +
      (p[0] + p[1] + p[2]) + '부분이므로 ' + total + '개입니다.',
      { num: total, p: p, unit: unit, diff: diff });
  });
  /* ================================================================
     12월 — 6학년 2학기 총정리
     (원의 둘레와 넓이 · 원기둥·원뿔 · 비례와 속력·일 · 경우의 수 · 논리 추론)
     ================================================================ */
  function piArea(r) { return d2(PI * r * r); }
  function piPeri(d) { return d2(PI * d); }

  /* 1. 원의 둘레 (3점) */
  def('g612circlePeri', function (rng) {
    var d = rng.pick([4, 6, 8, 10, 12, 14, 20]);
    var ans = piPeri(d);
    var stem = ['지름의 길이가 ' + d + ' cm인 원의 둘레는 몇 cm입니까? (원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(circleFig({ diameter: '지름 ' + d + ' cm' })),
      value: ans, unit: 'cm',
      wrongs: [d2(ans * 2), d2(ans / 2), d2(PI * d * d), d2(ans + 6.28)],
      expl: '(원의 둘레) = (지름) × 3.14입니다. ' + d + ' × 3.14 = ' + ans + ' cm입니다.',
      meta: { num: ans, d: d }
    });
  });

  /* 2. 원의 넓이 (3점) */
  def('g612circleArea', function (rng) {
    var r = rng.pick([3, 4, 5, 6, 8, 10]);
    var ans = piArea(r);
    var stem = ['반지름의 길이가 ' + r + ' cm인 원의 넓이는 몇 cm²입니까? (원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(circleFig({ radius: '반지름 ' + r + ' cm' })),
      value: ans, unit: 'cm²',
      wrongs: [d2(PI * 2 * r), d2(PI * r), d2(ans * 2), d2(PI * (2 * r) * (2 * r))],
      expl: '(원의 넓이) = (반지름) × (반지름) × 3.14입니다. ' + r + ' × ' + r + ' × 3.14 = ' + ans + ' cm²입니다.',
      meta: { num: ans, r: r }
    });
  });

  /* 3. 부채꼴의 둘레 (3점) */
  def('g612sectorPeri', function (rng) {
    var r = rng.pick([6, 10, 12, 20]), deg = rng.pick([90, 180, 270]);
    var arc = d2(2 * PI * r * deg / 360);
    var ans = d2(2 * r + arc);
    var stem = ['반지름의 길이가 ' + r + ' cm이고 중심각의 크기가 ' + deg + '°인 부채꼴의 둘레는 몇 cm입니까? ' +
      '(원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(sectorFig(deg, { rlabel: '반지름 ' + r + ' cm' })),
      value: ans, unit: 'cm',
      wrongs: [d2(arc), d2(2 * r), d2(ans + r), d2(2 * PI * r)],
      expl: '(부채꼴의 둘레) = (반지름) × 2 + (호의 길이)입니다. 호의 길이는 ' + 2 * r + ' × 3.14 × ' +
        deg + '/360 = ' + arc + ' cm이므로 ' + 2 * r + ' + ' + arc + ' = ' + ans + ' cm입니다.',
      meta: { num: ans, r: r, deg: deg, arc: arc }
    });
  });

  /* 4. 원기둥의 옆넓이 (3점) */
  def('g612cylinderLateral', function (rng) {
    var r = rng.pick([3, 4, 5, 6, 10]), h = rng.pick([4, 5, 6, 8, 10]);
    var ans = d2(2 * PI * r * h);
    var stem = ['밑면의 반지름이 ' + r + ' cm, 높이가 ' + h + ' cm인 원기둥의 옆넓이는 몇 cm²입니까? ' +
      '(원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(cylFig({ r: r + ' cm', h: h + ' cm' })),
      value: ans, unit: 'cm²',
      wrongs: [d2(PI * r * r), d2(ans + PI * r * r), d2(ans / 2), d2(PI * 2 * r)],
      expl: '원기둥의 옆넓이는 밑면의 둘레 × 높이입니다. ' + 2 * r + ' × 3.14 × ' + h + ' = ' + ans +
        ' cm²입니다.',
      meta: { num: ans, r: r, h: h }
    });
  });

  /* 5. 격자 길의 경우의 수 (3점) */
  def('g612casePath', function (rng) {
    var w = rng.int(2, 4), h = rng.int(2, 4);
    var ans = comb(w + h, w);
    var stem = ['가로로 ' + w + '칸, 세로로 ' + h + '칸인 길이 있습니다. 왼쪽 위에서 오른쪽 아래로 ' +
      '가장 짧게 가는 방법은 모두 몇 가지입니까?'];
    return mcNum(rng, stem, fig(gridPathFig(w, h)), ans, '가지',
      [ans + 2, ans - 2, w * h, ans + w],
      '가장 짧게 가려면 오른쪽으로 가는 ' + w + '번과 아래로 가는 ' + h + '번을 순서를 정해 놓으면 됩니다. ' +
      '서로 다른 자리에 놓는 경우의 수는 ' + (w + h) + '개 중 ' + w + '개를 고르는 것과 같아 ' + ans + '가지입니다.',
      { num: ans, w: w, h: h });
  });

  /* 6. 고리 모양의 넓이 (4점) */
  def('g612shadedRing', function (rng) {
    var R = rng.pick([8, 10, 12, 15]), r = rng.pick([3, 4, 5, 6]);
    if (r >= R) r = Math.max(2, R - 4);
    var ans = d2(PI * (R * R - r * r));
    var stem = ['지름이 ' + 2 * R + ' cm인 원 안에 지름이 ' + 2 * r + ' cm인 원이 있습니다. ' +
      '두 원 사이의 색칠한 부분의 넓이는 몇 cm²입니까? (원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(ringFig(R * 4, r * 4, { out: '지름 ' + 2 * R + ' cm', in: '지름 ' + 2 * r + ' cm' })),
      value: ans, unit: 'cm²',
      wrongs: [d2(PI * (R * R + r * r)), d2(PI * R * R), d2(PI * (R - r) * (R - r)), d2(ans / 2)],
      expl: '큰 원의 넓이는 ' + R + ' × ' + R + ' × 3.14 = ' + piArea(R) + ' cm²이고, 작은 원의 넓이는 ' +
        r + ' × ' + r + ' × 3.14 = ' + piArea(r) + ' cm²입니다. 색칠한 부분은 ' + piArea(R) + ' − ' +
        piArea(r) + ' = ' + ans + ' cm²입니다.',
      meta: { num: ans, R: R, r: r }
    });
  });

  /* 7. 부채꼴의 중심각 (4점) */
  def('g612sectorAngle', function (rng) {
    var r = rng.pick([10, 20]), deg = rng.pick([45, 72, 90, 144, 180]);
    var area = d2(PI * r * r * deg / 360);
    var stem = ['반지름의 길이가 ' + r + ' cm인 부채꼴의 넓이가 ' + area + ' cm²입니다. ' +
      '이 부채꼴의 중심각의 크기는 몇 도입니까? (원주율은 3.14로 계산합니다.)'];
    return mcNum(rng, stem, fig(sectorFig(deg, { rlabel: '반지름 ' + r + ' cm', angle: '?' })),
      deg, '°', [deg + 15, deg - 15, 360 - deg, deg * 2],
      '반지름이 ' + r + ' cm인 원의 넓이는 ' + piArea(r) + ' cm²입니다. 부채꼴의 넓이는 원의 넓이에 ' +
      '중심각을 360으로 나눈 값을 곱한 것이므로 ' + area + ' ÷ ' + piArea(r) + ' × 360 = ' + deg + '°입니다.',
      { num: deg, r: r, deg: deg, area: area });
  });

  /* 8. 원기둥의 겉넓이 (4점) */
  def('g612cylSurface', function (rng) {
    var r = rng.pick([3, 4, 5]), h = rng.pick([6, 8, 10]);
    var base = piArea(r), lat = d2(2 * PI * r * h), ans = d2(2 * base + lat);
    var stem = ['밑면의 반지름이 ' + r + ' cm, 높이가 ' + h + ' cm인 원기둥의 겉넓이는 몇 cm²입니까? ' +
      '(원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(cylFig({ r: r + ' cm', h: h + ' cm' })),
      value: ans, unit: 'cm²',
      wrongs: [d2(lat + base), lat, d2(ans + base), d2(lat * 2)],
      expl: '원기둥의 겉넓이 = (밑면의 넓이) × 2 + (옆넓이)입니다. 밑면의 넓이는 ' + base +
        ' cm², 옆넓이는 ' + lat + ' cm²이므로 ' + base + ' × 2 + ' + lat + ' = ' + ans + ' cm²입니다.',
      meta: { num: ans, r: r, h: h }
    });
  });

  /* 9. 원기둥의 부피 (4점) */
  def('g612cylVolume', function (rng) {
    var r = rng.pick([3, 4, 5, 6, 10]), h = rng.pick([5, 8, 10, 12]);
    var ans = d2(piArea(r) * h);
    var stem = ['밑면의 반지름이 ' + r + ' cm, 높이가 ' + h + ' cm인 원기둥의 부피는 몇 cm³입니까? ' +
      '(원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(cylFig({ r: r + ' cm', h: h + ' cm' })),
      value: ans, unit: 'cm³',
      wrongs: [d2(piArea(r)), d2(2 * PI * r * h), d2(ans / 3), d2(ans * 2)],
      expl: '(원기둥의 부피) = (밑면의 넓이) × (높이)입니다. 밑면의 넓이는 ' + piArea(r) +
        ' cm²이므로 ' + piArea(r) + ' × ' + h + ' = ' + ans + ' cm³입니다.',
      meta: { num: ans, r: r, h: h }
    });
  });

  /* 10. 원뿔의 부피 (4점) */
  def('g612coneVolume', function (rng) {
    var r = rng.pick([3, 6, 9]), h = rng.pick([5, 10, 15]);
    var ans = d2(piArea(r) * h / 3);
    var stem = ['밑면의 반지름이 ' + r + ' cm, 높이가 ' + h + ' cm인 원뿔의 부피는 몇 cm³입니까? ' +
      '(원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(coneFig({ r: r + ' cm', h: h + ' cm' })),
      value: ans, unit: 'cm³',
      wrongs: [d2(piArea(r) * h), d2(ans * 3), d2(piArea(r)), d2(ans / 2)],
      expl: '원뿔의 부피는 같은 밑면과 높이를 가진 원기둥의 부피의 1/3입니다. ' + piArea(r) + ' × ' +
        h + ' ÷ 3 = ' + ans + ' cm³입니다.',
      meta: { num: ans, r: r, h: h }
    });
  });

  /* 11. 직사각형을 돌려 만든 입체 (4점) */
  def('g612rotation', function (rng) {
    var w = rng.pick([3, 4, 5]), h = rng.pick([6, 8, 10]);
    var ans = d2(piArea(w) * h);
    var stem = ['가로 ' + w + ' cm, 세로 ' + h + ' cm인 직사각형을 세로인 변을 축으로 하여 한 바퀴 돌렸을 때 ' +
      '만들어지는 입체의 부피는 몇 cm³입니까? (원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(cylFig({ r: w + ' cm', h: h + ' cm' })),
      value: ans, unit: 'cm³',
      wrongs: [d2(piArea(h) * w), d2(piArea(w)), d2(2 * PI * w * h), d2(ans / 3)],
      expl: '세로인 변을 축으로 돌리면 밑면의 반지름이 ' + w + ' cm, 높이가 ' + h + ' cm인 원기둥이 됩니다. ' +
        '부피는 ' + piArea(w) + ' × ' + h + ' = ' + ans + ' cm³입니다.',
      meta: { num: ans, w: w, h: h }
    });
  });

  /* 12. 속력으로 거리 (4점) */
  def('g612speed', function (rng) {
    var speed = rng.pick([40, 50, 60, 80]), min = rng.pick([15, 20, 30, 45]);
    var ans = d2(speed * min / 60);
    var stem = ['자동차가 시속 ' + speed + ' km로 ' + min + '분 동안 달렸습니다. 달린 거리는 몇 km입니까?'];
    return mcDec(rng, {
      stem: stem, figs: [],
      value: ans, unit: 'km',
      wrongs: [d2(speed * min), d2(ans * 2), d2(speed / min), d2(ans + 5)],
      expl: '시간을 시 단위로 바꾸면 ' + min + '분 = ' + min + '/60시간입니다. (거리) = (속력) × (시간)이므로 ' +
        speed + ' × ' + min + '/60 = ' + ans + ' km입니다.',
      meta: { num: ans, speed: speed, min: min }
    });
  });

  /* 13. 함께 하면 며칠 (4점) */
  def('g612work', function (rng) {
    var pairs = [[4, 12], [6, 12], [6, 3], [10, 15], [8, 24], [12, 6], [20, 5]];
    var p = rng.pick(pairs), a = p[0], b = p[1];
    var ans = d2(1 / (1 / a + 1 / b));
    var stem = ['어떤 일을 가는 혼자 하면 ' + a + '일, 나는 혼자 하면 ' + b + '일 걸립니다. ' +
      '두 사람이 함께 하면 며칠 만에 끝낼 수 있습니까?'];
    return mcDec(rng, {
      stem: stem, figs: [],
      value: ans, unit: '일',
      wrongs: [d2(a + b), d2((a + b) / 2), d2(ans * 2), d2(Math.abs(a - b))],
      expl: '전체 일을 1이라 하면 가는 하루에 1/' + a + ', 나는 1/' + b + '씩 합니다. 함께 하면 하루에 1/' +
        a + ' + 1/' + b + ' = ' + d2(1 / a + 1 / b) + '씩 하므로 1 ÷ ' + d2(1 / a + 1 / b) + ' = ' +
        ans + '일 걸립니다.',
      meta: { num: ans, a: a, b: b }
    });
  });

  /* 14. 짝을 지어 뽑는 경우의 수 (4점) */
  def('g612caseSelect', function (rng) {
    var boys = rng.int(3, 5), girls = rng.int(2, 4);
    var ans = boys * girls;
    var stem = ['남학생 ' + boys + '명과 여학생 ' + girls + '명 중에서 남학생 1명과 여학생 1명을 뽑아 ' +
      '대표를 만들려고 합니다. 대표를 뽑는 방법은 모두 몇 가지입니까?'];
    return mcNum(rng, stem, [], ans, '가지',
      [ans + 2, ans - 1, boys + girls, ans * 2],
      '남학생을 뽑는 방법이 ' + boys + '가지, 여학생을 뽑는 방법이 ' + girls + '가지입니다. ' +
      '두 가지 일이 함께 일어나는 경우의 수는 ' + boys + ' × ' + girls + ' = ' + ans + '가지입니다.',
      { num: ans, boys: boys, girls: girls });
  });

  /* 15. 순서 알아내기 (4점) */
  def('g612logicOrder', function (rng) {
    var correct = '가, 다, 나';
    var stem = ['가, 나, 다 세 사람이 한 줄로 서 있습니다. 다음 세 가지를 모두 만족할 때, ' +
      '앞에서부터 세 사람의 순서를 쓰시오.', br(),
      '· 가는 나보다 앞에 있습니다.', br(),
      '· 다는 가보다 뒤에 있습니다.', br(),
      '· 나는 다보다 뒤에 있습니다.'];
    return mc(rng, {
      stem: stem, figs: [],
      correct: correct,
      wrongs: ['가, 나, 다', '나, 다, 가', '다, 나, 가', '나, 가, 다'],
      expl: '가는 나보다 앞에 있고 다는 가보다 뒤에 있습니다. 나는 다보다 뒤에 있으므로 가장 앞은 가, ' +
        '그 다음이 다, 맨 뒤가 나입니다. 따라서 ' + correct + ' 순서입니다.',
      meta: { noShort: true }
    });
  });

  /* 16. 사분원 두 개가 겹친 부분 (5점) */
  def('g612squareQuarter', function (rng) {
    var s = rng.pick([10, 20]);
    var ans = d2(2 * (PI * s * s / 4) - s * s);
    var stem = ['한 변의 길이가 ' + s + ' cm인 정사각형 안에 두 꼭짓점을 중심으로 반지름이 ' + s +
      ' cm인 사분원을 두 개 그렸습니다. 두 사분원이 겹치는 색칠한 부분의 넓이는 몇 cm²입니까? ' +
      '(원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(squareQuarterFig(Math.min(s * 5, 150))),
      value: ans, unit: 'cm²',
      wrongs: [d2(PI * s * s / 4), d2(s * s - PI * s * s / 4), d2(ans + s), d2(2 * ans)],
      expl: '사분원 한 개의 넓이는 ' + s + ' × ' + s + ' × 3.14 ÷ 4 = ' + d2(PI * s * s / 4) + ' cm²입니다. ' +
        '두 사분원의 넓이를 더하면 정사각형보다 겹친 부분만큼 더 크므로 ' + d2(2 * PI * s * s / 4) +
        ' − ' + (s * s) + ' = ' + ans + ' cm²입니다.',
      meta: { num: ans, s: s }
    });
  });

  /* 17. 호의 길이 (5점) */
  def('g612arcLength', function (rng) {
    var r = rng.pick([5, 10, 20]), deg = rng.pick([36, 72, 90, 120, 144]);
    var ans = d2(2 * PI * r * deg / 360);
    var stem = ['반지름의 길이가 ' + r + ' cm이고 중심각의 크기가 ' + deg + '°인 부채꼴의 호의 길이는 몇 cm입니까? ' +
      '(원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(sectorFig(deg, { rlabel: '반지름 ' + r + ' cm' })),
      value: ans, unit: 'cm',
      wrongs: [d2(2 * PI * r), d2(PI * r * r * deg / 360), d2(ans + 2 * r), d2(ans * 2)],
      expl: '호의 길이는 원의 둘레에 중심각을 360으로 나눈 값을 곱한 것입니다. ' + 2 * r + ' × 3.14 × ' +
        deg + '/360 = ' + ans + ' cm입니다.',
      meta: { num: ans, r: r, deg: deg }
    });
  });

  /* 18. 원기둥과 원뿔의 관계 (5점) */
  def('g612cylToCone', function (rng) {
    var r = rng.pick([3, 4, 5, 6]), h = rng.pick([6, 9, 12]);
    var cyl = d2(piArea(r) * h), cone = d2(cyl / 3);
    var stem = ['밑면의 반지름이 ' + r + ' cm, 높이가 ' + h + ' cm인 원기둥이 있습니다. ' +
      '이 원기둥과 밑면과 높이가 같은 원뿔의 부피는 몇 cm³입니까? (원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: [FIG(cylFig({ r: r + ' cm', h: h + ' cm' })),
        FIG(coneFig({ r: r + ' cm', h: h + ' cm' }))],
      value: cone, unit: 'cm³',
      wrongs: [cyl, d2(cone * 2), d2(piArea(r)), d2(cyl / 2)],
      expl: '밑면과 높이가 같은 원뿔의 부피는 원기둥의 부피의 1/3입니다. 원기둥의 부피가 ' + cyl +
        ' cm³이므로 원뿔의 부피는 ' + cyl + ' ÷ 3 = ' + cone + ' cm³입니다.',
      meta: { num: cone, r: r, h: h, cyl: cyl }
    });
  });

  /* 19. 왕복 평균 속력 (5점) */
  def('g612speedReverse', function (rng) {
    var a = rng.pick([30, 40, 60]), b = rng.pick([60, 80, 120]);
    while (b === a) b = rng.pick([60, 80, 120]);
    var ans = d2(2 * a * b / (a + b));
    var stem = ['어떤 사람이 갈 때는 시속 ' + a + ' km, 올 때는 시속 ' + b + ' km로 같은 거리를 오갔습니다. ' +
      '왕복한 전체의 평균 속력은 시속 몇 km입니까?'];
    return mcDec(rng, {
      stem: stem, figs: [],
      value: ans, unit: 'km',
      wrongs: [d2((a + b) / 2), d2(ans + 5), d2(a), d2(b)],
      expl: '평균 속력은 (전체 거리) ÷ (전체 시간)입니다. 거리를 1이라 하면 걸린 시간은 1/' + a + ' + 1/' +
        b + '이고 전체 거리는 2이므로 2 ÷ (1/' + a + ' + 1/' + b + ') = ' + ans + ' km입니다. ' +
        '(두 속력의 평균인 ' + d2((a + b) / 2) + ' km와 다릅니다.)',
      meta: { num: ans, a: a, b: b }
    });
  });

  /* 20. 넓은 격자 길의 경우의 수 (5점) */
  def('g612caseGrid', function (rng) {
    var w = rng.int(3, 5), h = rng.int(2, 4);
    var ans = comb(w + h, h);
    var stem = ['가로로 ' + w + '칸, 세로로 ' + h + '칸인 길이 있습니다. 왼쪽 아래에서 오른쪽 위로 ' +
      '가장 짧게 가는 방법은 모두 몇 가지입니까?'];
    return mcNum(rng, stem, fig(gridPathFig(w, h)), ans, '가지',
      [ans + 5, ans - 5, ans + w, w * h * 2],
      '가장 짧게 가려면 오른쪽으로 ' + w + '번, 위로 ' + h + '번을 순서를 정해 놓으면 됩니다. ' +
      (w + h) + '번 중 위로 가는 ' + h + '번의 자리를 고르는 경우의 수와 같아 ' + ans + '가지입니다.',
      { num: ans, w: w, h: h });
  });

  /* 21. 정사각형에서 사분원 네 개를 뺀 넓이 (6점) */
  def('g612squareFour', function (rng) {
    var s = rng.pick([8, 12, 20]);
    var r = s / 2, ans = d2(s * s - PI * r * r);
    var stem = ['한 변의 길이가 ' + s + ' cm인 정사각형의 네 꼭짓점에서 반지름이 ' + r + ' cm인 사분원을 ' +
      '네 개 그렸습니다. 정사각형에서 사분원을 뺀 가운데 색칠한 부분의 넓이는 몇 cm²입니까? ' +
      '(원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(squareFourFig(Math.min(s * 7, 150))),
      value: ans, unit: 'cm²',
      wrongs: [d2(s * s), d2(PI * r * r), d2(ans + 10), d2(PI * s * s / 4)],
      expl: '사분원 네 개를 모으면 반지름이 ' + r + ' cm인 원 한 개가 됩니다. 원의 넓이는 ' +
        r + ' × ' + r + ' × 3.14 = ' + d2(PI * r * r) + ' cm²이고 정사각형의 넓이는 ' + s + ' × ' +
        s + ' = ' + (s * s) + ' cm²이므로 ' + (s * s) + ' − ' + d2(PI * r * r) + ' = ' + ans + ' cm²입니다.',
      meta: { num: ans, s: s, r: r }
    });
  });

  /* 22. 원기둥을 자른 단면 (6점) */
  def('g612cylCut', function (rng) {
    var r = rng.pick([3, 4, 5, 6]), h = rng.pick([6, 8, 10, 12]);
    var ans = 2 * r * h;
    var stem = ['밑면의 반지름이 ' + r + ' cm, 높이가 ' + h + ' cm인 원기둥을 밑면의 지름을 지나도록 ' +
      '세로로 한 번 잘랐습니다. 잘린 단면의 넓이는 몇 cm²입니까?'];
    return mcNum(rng, stem, fig(cylFig({ r: r + ' cm', h: h + ' cm' })),
      ans, 'cm²', [ans + h, ans - h, PI * r * r, ans * 2],
      '세로로 자른 단면은 가로가 지름(' + 2 * r + ' cm), 세로가 높이(' + h + ' cm)인 직사각형입니다. ' +
      '넓이는 ' + 2 * r + ' × ' + h + ' = ' + ans + ' cm²입니다.',
      { num: ans, r: r, h: h });
  });

  /* 23. 하다 남은 일 (6점) */
  def('g612workMix', function (rng) {
    var a = rng.pick([4, 6, 8, 10]), k = rng.pick([2, 3]), b = a * k;
    var x = rng.int(1, a - 1), ans = (a - x) * k;
    var stem = ['어떤 일을 가는 혼자 하면 ' + a + '일, 나는 혼자 하면 ' + b + '일 걸립니다. ' +
      '가가 먼저 ' + x + '일 동안 일을 하고 나머지를 나가 혼자 마무리했습니다. 나는 며칠 동안 일했습니까?'];
    return mcDec(rng, {
      stem: stem, figs: [],
      value: ans, unit: '일',
      wrongs: [d2(b - x), d2(b), d2(ans + 1), d2(a - x)],
      expl: '전체 일을 1이라 하면 가는 하루에 1/' + a + '씩 합니다. 가가 ' + x + '일 동안 한 일은 ' +
        x + '/' + a + '이므로 남은 일은 ' + d2(1 - x / a) + '입니다. 나는 하루에 1/' + b + '씩 하므로 ' +
        d2(1 - x / a) + ' ÷ 1/' + b + ' = ' + ans + '일 걸립니다.',
      meta: { num: ans, a: a, b: b, x: x }
    });
  });

  /* 24. 누가 거짓말을 했나 (6점) */
  def('g612logicTruth', function (rng) {
    var correct = '가';
    var stem = ['유리창을 깨뜨린 범인은 가, 나, 다, 라 중 한 명입니다. 네 사람은 다음과 같이 말했습니다.', br(),
      '· 가 : 범인은 나입니다.', br(),
      '· 나 : 나는 범인이 아닙니다.', br(),
      '· 다 : 나는 범인이 아닙니다.', br(),
      '· 라 : 나는 범인이 아닙니다.', br(),
      '네 사람 중 거짓말을 한 사람이 한 명뿐일 때, 범인은 누구입니까?'];
    return mc(rng, {
      stem: stem, figs: [],
      correct: correct,
      wrongs: ['나', '다', '라', '알 수 없다'],
      expl: '범인이 가라고 하면 가의 말만 거짓이고 나, 다, 라의 말은 모두 참이 되어 거짓말을 한 사람이 한 명입니다. ' +
        '범인이 나, 다, 라 중 한 명이라면 가의 말도 거짓이고 그 사람의 말도 거짓이 되어 거짓말을 한 사람이 ' +
        '두 명이 됩니다. 따라서 범인은 가입니다.',
      meta: { noShort: true }
    });
  });

  /* 25. 원 모양 화단의 일부 (6점) */
  def('g612finalPuzzle', function (rng) {
    var r = rng.pick([5, 10, 20]), pct = rng.pick([20, 25, 40, 50, 75]);
    var whole = piArea(r), ans = d2(whole * pct / 100);
    var stem = ['반지름이 ' + r + ' m인 원 모양 화단의 ' + pct + '%에 꽃을 심었습니다. ' +
      '꽃을 심은 부분의 넓이는 몇 m²입니까? (원주율은 3.14로 계산합니다.)'];
    return mcDec(rng, {
      stem: stem, figs: fig(sectorFig(360 * pct / 100, { rlabel: '반지름 ' + r + ' m' })),
      value: ans, unit: 'm²',
      wrongs: [d2(whole - ans), whole, d2(ans + r), d2(ans / 2)],
      expl: '화단 전체의 넓이는 ' + r + ' × ' + r + ' × 3.14 = ' + whole + ' m²입니다. 그중 ' + pct +
        '%이므로 ' + whole + ' × ' + pct + '/100 = ' + ans + ' m²입니다.',
      meta: { num: ans, r: r, pct: pct }
    });
  });
})();
