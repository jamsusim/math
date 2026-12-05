/* figures.js — 심화·경시 문제에 쓰는 SVG 그림 (도형·시계·그래프·입체)
   Fig.<name>(...) -> '<svg class="fig ...">…</svg>' 문자열. 인쇄해도 도형이 깨지지 않게
   선은 CSS 클래스(fg-*)로만 그리고, 색은 옅게 쓴다. */
var Fig = (function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function wrap(w, h, inner, cls) {
    return '<svg class="fig' + (cls ? ' ' + cls : '') + '" viewBox="0 0 ' + w + ' ' + h +
      '" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">' + inner + '</svg>';
  }
  function f(n) { return (Math.round(n * 100) / 100).toString(); }

  /* ---------------- 시계 ---------------- */
  function clock(h, m) {
    if (typeof Render !== 'undefined' && Render.clockSVG) return Render.clockSVG(h, m);
    return '';
  }

  /* ---------------- 막대그래프 ---------------- */
  function bar(labels, values, o) {
    o = o || {};
    var W = 330, L = 40, R = 10, T = o.title ? 26 : 14, B = 30;
    var max = o.max || Math.max.apply(null, values);
    var step = o.step || (max <= 10 ? 1 : max <= 20 ? 2 : max <= 50 ? 5 : max <= 100 ? 10 : 20);
    var top = Math.ceil(max / step) * step;
    var H = o.height || 180;
    var pw = W - L - R, ph = H - T - B;
    var s = '';
    if (o.title) s += '<text class="fg-title" x="' + (W / 2) + '" y="13" text-anchor="middle">' + esc(o.title) + '</text>';
    for (var v = 0; v <= top; v += step) {
      var y = T + ph - (v / top) * ph;
      s += '<line class="fg-grid" x1="' + L + '" y1="' + f(y) + '" x2="' + (W - R) + '" y2="' + f(y) + '"/>';
      s += '<text class="fg-tick" x="' + (L - 4) + '" y="' + f(y + 3.5) + '" text-anchor="end">' + v + '</text>';
    }
    var n = labels.length, slot = pw / n, bw = Math.min(32, slot * 0.58);
    for (var i = 0; i < n; i++) {
      var cx = L + slot * i + slot / 2;
      var bh = (values[i] / top) * ph;
      s += '<rect class="fg-bar" x="' + f(cx - bw / 2) + '" y="' + f(T + ph - bh) + '" width="' + f(bw) +
        '" height="' + f(bh) + '"/>';
      s += '<text class="fg-lab" x="' + f(cx) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(labels[i]) + '</text>';
    }
    s += '<line class="fg-axis" x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + f(T + ph) + '"/>';
    s += '<line class="fg-axis" x1="' + L + '" y1="' + f(T + ph) + '" x2="' + (W - R) + '" y2="' + f(T + ph) + '"/>';
    if (o.unit) s += '<text class="fg-unit" x="' + (L - 34) + '" y="' + (T - 4) + '">(' + esc(o.unit) + ')</text>';
    return wrap(W, H, s, 'fig-bar');
  }

  /* ---------------- 그림그래프 ---------------- */
  function symbol(kind, x, y, size) {
    size = size || 12;
    var h = size / 2;
    if (kind === 'circle') return '<circle class="fg-sym" cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(h) + '"/>';
    if (kind === 'triangle') return '<polygon class="fg-sym" points="' + f(x) + ',' + f(y - h) + ' ' +
      f(x + h) + ',' + f(y + h) + ' ' + f(x - h) + ',' + f(y + h) + '"/>';
    return '<rect class="fg-sym" x="' + f(x - h) + '" y="' + f(y - h) + '" width="' + f(size) + '" height="' + f(size) + '"/>';
  }
  /* values: 개수(>0). per: 한 그림이 나타내는 양 */
  function pic(labels, values, per, kind, o) {
    o = o || {};
    var W = 300, L = 58, T = 30, B = 24, rowH = 20;
    var H = T + rowH * labels.length + B;
    var s = '';
    if (o.title) s += '<text class="fg-title" x="' + (W / 2) + '" y="13" text-anchor="middle">' + esc(o.title) + '</text>';
    s += '<line class="fg-axis" x1="' + L + '" y1="' + (T - 6) + '" x2="' + L + '" y2="' + (T + rowH * labels.length) + '"/>';
    for (var i = 0; i < labels.length; i++) {
      var y = T + rowH * i + rowH / 2;
      s += '<text class="fg-lab" x="' + (L - 8) + '" y="' + f(y + 4) + '" text-anchor="end">' + esc(labels[i]) + '</text>';
      var cnt = Math.round(values[i] / per);
      for (var k = 0; k < cnt; k++) s += symbol(kind, L + 12 + k * 15, y, 11);
    }
    s += '<text class="fg-note" x="' + L + '" y="' + (H - 6) + '">(' + per + '개 = 1그림)</text>';
    return wrap(W, H, s, 'fig-pic');
  }

  /* ---------------- 도형 개수 세기 ---------------- */
  function countFig(kind) {
    var s = '', W = 190, H = 150;
    if (kind === 'sq2') {
      var o = 25, sz = 50;
      s += '<rect class="fg-line" x="' + o + '" y="' + o + '" width="' + (sz * 2) + '" height="' + (sz * 2) + '"/>';
      s += '<line class="fg-line" x1="' + (o + sz) + '" y1="' + o + '" x2="' + (o + sz) + '" y2="' + (o + sz * 2) + '"/>';
      s += '<line class="fg-line" x1="' + o + '" y1="' + (o + sz) + '" x2="' + (o + sz * 2) + '" y2="' + (o + sz) + '"/>';
    } else if (kind === 'tri3') {
      var ax = 95, ay = 20, bx = 30, by = 125, cx = 160, cy = 125;
      s += '<polygon class="fg-line" points="' + ax + ',' + ay + ' ' + bx + ',' + by + ' ' + cx + ',' + cy + '"/>';
      var p1 = 30 + (160 - 30) * 1 / 3, p2 = 30 + (160 - 30) * 2 / 3;
      s += '<line class="fg-line" x1="' + ax + '" y1="' + ay + '" x2="' + p1 + '" y2="' + by + '"/>';
      s += '<line class="fg-line" x1="' + ax + '" y1="' + ay + '" x2="' + p2 + '" y2="' + by + '"/>';
    } else if (kind === 'house') {
      s += '<polygon class="fg-line" points="95,18 30,62 160,62"/>';
      s += '<rect class="fg-line" x="30" y="62" width="130" height="70"/>';
      s += '<rect class="fg-line" x="70" y="96" width="34" height="36"/>';
    } else if (kind === 'tri2') {
      s += '<polygon class="fg-line" points="95,20 20,125 170,125"/>';
      s += '<line class="fg-line" x1="95" y1="20" x2="95" y2="125"/>';
    } else if (kind === 'sq3') {
      var o3 = 25, sz3 = 40;
      s += '<rect class="fg-line" x="' + o3 + '" y="' + o3 + '" width="' + (sz3 * 3) + '" height="' + sz3 + '"/>';
      s += '<line class="fg-line" x1="' + (o3 + sz3) + '" y1="' + o3 + '" x2="' + (o3 + sz3) + '" y2="' + (o3 + sz3) + '"/>';
      s += '<line class="fg-line" x1="' + (o3 + sz3 * 2) + '" y1="' + o3 + '" x2="' + (o3 + sz3 * 2) + '" y2="' + (o3 + sz3) + '"/>';
    }
    return wrap(W, H, s, 'fig-count');
  }

  /* ---------------- 무늬(2×2 격자, 한 칸 비우기) ---------------- */
  function motif(type, x, y, sz, rot, flip) {
    var cx = x + sz / 2, cy = y + sz / 2;
    var tr = 'translate(' + f(cx) + ',' + f(cy) + ')';
    if (rot) tr += ' rotate(' + rot + ')';
    if (flip) tr += ' scale(-1,1)';
    tr += ' translate(' + f(-sz / 2) + ',' + f(-sz / 2) + ')';
    var h = sz / 2;
    var path;
    if (type === 'quarter') path = '<path class="fg-fill" d="M0,' + f(sz) + ' L0,0 A' + f(sz) + ',' + f(sz) + ' 0 0 1 ' + f(sz) + ',' + f(sz) + ' Z"/>';
    else if (type === 'half') path = '<path class="fg-fill" d="M0,' + f(sz) + ' L0,' + f(h) + ' A' + f(h) + ',' + f(h) + ' 0 0 1 ' + f(sz) + ',' + f(h) + ' L' + f(sz) + ',' + f(sz) + ' Z"/>';
    else if (type === 'tri') path = '<polygon class="fg-fill" points="0,' + f(sz) + ' 0,0 ' + f(sz) + ',' + f(sz) + '"/>';
    else path = '<rect class="fg-fill" x="0" y="0" width="' + f(sz) + '" height="' + f(h) + '"/>';
    return '<g transform="' + tr + '">' + path + '</g>';
  }
  /* cells: [{t:'quarter', r:0, f:false} | null] 4칸(좌상·우상·좌하·우하) */
  function tiles(cells, o) {
    o = o || {};
    var sz = o.size || 46, pad = o.pad || 12;
    var W = sz * 2 + pad * 2, H = W;
    var s = '';
    for (var i = 0; i < 4; i++) {
      var x = pad + (i % 2) * sz, y = pad + Math.floor(i / 2) * sz;
      s += '<rect class="fg-cell" x="' + x + '" y="' + y + '" width="' + sz + '" height="' + sz + '"/>';
      var c = cells[i];
      if (c) s += motif(c.t, x, y, sz, c.r || 0, c.f);
      else s += '<text class="fg-q" x="' + f(x + sz / 2) + '" y="' + f(y + sz / 2 + 7) + '" text-anchor="middle">?</text>';
    }
    return wrap(W, H, s, 'fig-tiles');
  }
  function motifCell(type, rot, flip, o) {
    o = o || {};
    var sz = o.size || 40, pad = 6;
    var W = sz + pad * 2, H = sz + pad * 2;
    var s = '<rect class="fg-cell" x="' + pad + '" y="' + pad + '" width="' + sz + '" height="' + sz + '"/>' +
      motif(type, pad, pad, sz, rot, flip);
    return wrap(W, H, s, 'fig-motif');
  }

  /* ---------------- 격자 위 도형(뒤집기·돌리기) ---------------- */
  var GRID = 26;
  function turnGrid(cells, o) {
    o = o || {};
    var n = o.n || 3, pad = 8, W = n * GRID + pad * 2;
    var s = '';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        s += '<rect class="fg-cell" x="' + (pad + c * GRID) + '" y="' + (pad + r * GRID) + '" width="' + GRID + '" height="' + GRID + '"/>';
      }
    }
    cells.forEach(function (rc) {
      s += '<rect class="fg-fill-sq" x="' + (pad + rc[1] * GRID) + '" y="' + (pad + rc[0] * GRID) +
        '" width="' + GRID + '" height="' + GRID + '"/>';
    });
    return wrap(W, W, s, 'fig-turn');
  }
  /* 3×3 격자에서의 변환 */
  function transformCells(cells, kind) {
    var n = 3;
    function map(fn) {
      return cells.map(function (rc) { return fn(rc[0], rc[1]); });
    }
    if (kind === 'rot90') return map(function (r, c) { return [c, n - 1 - r]; });
    if (kind === 'rot180') return map(function (r, c) { return [n - 1 - r, n - 1 - c]; });
    if (kind === 'rot270') return map(function (r, c) { return [n - 1 - c, r]; });
    if (kind === 'flipH') return map(function (r, c) { return [r, n - 1 - c]; });
    if (kind === 'flipV') return map(function (r, c) { return [n - 1 - r, c]; });
    return cells.slice();
  }

  /* ---------------- 다각형·각도 ---------------- */
  function polygon(n, o) {
    o = o || {};
    var R = o.r || 58, pad = 16, cx = 90, cy = 84;
    var W = 180, H = 168;
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
    }
    var s = '<polygon class="fg-line" points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '"/>';
    if (o.marks) {
      pts.forEach(function (p) {
        var a = Math.atan2(p[1] - cy, p[0] - cx);
        var q1 = [cx + Math.cos(a) * (R - 16), cy + Math.sin(a) * (R - 16)];
        var q2 = [cx + Math.cos(a) * (R - 24), cy + Math.sin(a) * (R - 24)];
        s += '<line class="fg-mark" x1="' + f(q1[0]) + '" y1="' + f(q1[1]) + '" x2="' + f(q2[0]) + '" y2="' + f(q2[1]) + '"/>';
      });
    }
    if (o.labels) {
      pts.forEach(function (p, i) {
        var a = Math.atan2(p[1] - cy, p[0] - cx);
        s += '<text class="fg-note" x="' + f(cx + Math.cos(a) * (R + 12)) + '" y="' + f(cy + Math.sin(a) * (R + 12) + 3) + '" text-anchor="middle">' + esc(o.labels[i]) + '</text>';
      });
    }
    if (o.center) s += '<circle class="fg-dot" cx="' + cx + '" cy="' + cy + '" r="2.4"/>';
    return wrap(W, H, s, 'fig-poly');
  }
  /* 삼각형: 꼭짓점 이름, 각 표시 */
  function triangle(o) {
    o = o || {};
    var W = 200, H = 140;
    var A = o.A || [100, 16], B = [22, 120], C = [180, 120];
    var s = '<polygon class="fg-line" points="' + A[0] + ',' + A[1] + ' ' + B[0] + ',' + B[1] + ' ' + C[0] + ',' + C[1] + '"/>';
    if (o.labels !== false) {
      s += '<text class="fg-note" x="' + A[0] + '" y="' + (A[1] - 5) + '" text-anchor="middle">ㄱ</text>';
      s += '<text class="fg-note" x="' + (B[0] - 9) + '" y="' + (B[1] + 11) + '" text-anchor="middle">ㄴ</text>';
      s += '<text class="fg-note" x="' + (C[0] + 9) + '" y="' + (C[1] + 11) + '" text-anchor="middle">ㄷ</text>';
    }
    (o.angles || []).forEach(function (a) {
      s += '<text class="fg-angle" x="' + a[0] + '" y="' + a[1] + '" text-anchor="middle">' + esc(a[2]) + '</text>';
    });
    return wrap(W, H, s, 'fig-tri');
  }
  /* 각도: 한 꼭짓점에서 갈라진 두 반직선 */
  function angle(deg, o) {
    o = o || {};
    var W = 190, H = 120, cx = 60, cy = 96, R = 105;
    var r2 = (deg || 60) * Math.PI / 180;
    var p1 = [cx + R, cy], p2 = [cx + Math.cos(r2) * R, cy - Math.sin(r2) * R];
    var s = '<line class="fg-line" x1="' + cx + '" y1="' + cy + '" x2="' + f(p1[0]) + '" y2="' + f(p1[1]) + '"/>';
    s += '<line class="fg-line" x1="' + cx + '" y1="' + cy + '" x2="' + f(p2[0]) + '" y2="' + f(p2[1]) + '"/>';
    var mid = r2 / 2, rr = 30;
    s += '<path class="fg-arc" d="M' + (cx + rr) + ',' + cy + ' A' + rr + ',' + rr + ' 0 0 0 ' +
      f(cx + Math.cos(mid) * rr) + ',' + f(cy - Math.sin(mid) * rr) + '"/>';
    if (o.label) s += '<text class="fg-angle" x="' + f(cx + Math.cos(mid) * (rr + 22)) + '" y="' + f(cy - Math.sin(mid) * (rr + 22) + 4) + '" text-anchor="middle">' + esc(o.label) + '</text>';
    return wrap(W, H, s, 'fig-angle');
  }
  /* 평각(직선)을 n등분한 그림 */
  function straightFan(n) {
    var W = 220, H = 110, cx = 110, cy = 88, R = 92;
    var s = '<line class="fg-line" x1="' + (cx - R) + '" y1="' + cy + '" x2="' + (cx + R) + '" y2="' + cy + '"/>';
    var arc = 'M' + (cx - R) + ',' + cy + ' A' + R + ',' + R + ' 0 0 1 ' + (cx + R) + ',' + cy;
    s += '<path class="fg-arc" d="' + arc + '"/>';
    for (var i = 1; i < n; i++) {
      var a = Math.PI * i / n;
      s += '<line class="fg-line" x1="' + cx + '" y1="' + cy + '" x2="' + f(cx - Math.cos(a) * R) + '" y2="' + f(cy - Math.sin(a) * R) + '"/>';
    }
    return wrap(W, H, s, 'fig-fan');
  }

  /* 종이를 접었을 때: 직사각형 + 접힌 삼각형 */
  function fold(deg) {
    var W = 230, H = 120;
    var s = '<polygon class="fg-line" points="20,20 190,20 190,95 20,95"/>';
    /* 오른쪽 위 모서리를 왼쪽 아래로 접은 모양 */
    s += '<polygon class="fg-line" points="190,20 92,20 190,80"/>';
    s += '<polygon class="fg-fill" points="92,20 190,20 190,80"/>';
    s += '<text class="fg-angle" x="150" y="48" text-anchor="middle">' + esc(deg) + '°</text>';
    s += '<text class="fg-note" x="30" y="34">ㄱ</text><text class="fg-note" x="182" y="112">ㄴ</text>';
    return wrap(W, H, s, 'fig-fold');
  }
  /* 원: 중심·반지름·지름 */
  function circle(o) {
    o = o || {};
    var W = 170, H = 150, cx = 85, cy = 74, r = o.r || 50;
    var s = '<circle class="fg-line" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
    s += '<circle class="fg-dot" cx="' + cx + '" cy="' + cy + '" r="2.2"/>';
    s += '<text class="fg-note" x="' + (cx + 5) + '" y="' + (cy - 4) + '">O</text>';
    if (o.radius) {
      s += '<line class="fg-mark" x1="' + cx + '" y1="' + cy + '" x2="' + (cx + r) + '" y2="' + cy + '"/>';
      s += '<text class="fg-note" x="' + (cx + r / 2) + '" y="' + (cy - 6) + '" text-anchor="middle">' + esc(o.radius) + '</text>';
    }
    if (o.diameter) {
      s += '<line class="fg-mark" x1="' + (cx - r) + '" y1="' + cy + '" x2="' + (cx + r) + '" y2="' + cy + '"/>';
      s += '<text class="fg-note" x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle">' + esc(o.diameter) + '</text>';
    }
    (o.points || []).forEach(function (p) {
      s += '<circle class="fg-dot" cx="' + p[0] + '" cy="' + p[1] + '" r="2"/>';
      s += '<text class="fg-note" x="' + (p[0] + 5) + '" y="' + (p[1] - 4) + '">' + esc(p[2]) + '</text>';
    });
    return wrap(W, H, s, 'fig-circle');
  }
  /* 정사각형과 반원 색칠 */
  function circleInSquare(kind) {
    var W = 160, H = 160, x = 20, y = 20, s = 110;
    var out = '';
    if (kind === 'inscribed') {
      out += '<rect class="fg-line" x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '"/>';
      out += '<circle class="fg-fill" cx="' + (x + s / 2) + '" cy="' + (y + s / 2) + '" r="' + (s / 2) + '"/>';
      out += '<circle class="fg-line" cx="' + (x + s / 2) + '" cy="' + (y + s / 2) + '" r="' + (s / 2) + '"/>';
    } else if (kind === 'quarter') {
      out += '<rect class="fg-line" x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '"/>';
      out += '<path class="fg-fill" d="M' + x + ',' + (y + s) + ' A' + s + ',' + s + ' 0 0 1 ' + (x + s) + ',' + y + ' L' + x + ',' + y + ' Z"/>';
    } else if (kind === 'fourQuarter') {
      out += '<rect class="fg-line" x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '"/>';
      var m = s / 2;
      out += '<path class="fg-fill" d="M' + x + ',' + (y + m) + ' A' + m + ',' + m + ' 0 0 1 ' + (x + m) + ',' + y + ' L' + x + ',' + y + ' Z"/>';
      out += '<path class="fg-fill" d="M' + (x + s) + ',' + (y + m) + ' A' + m + ',' + m + ' 0 0 0 ' + (x + m) + ',' + y + ' L' + (x + s) + ',' + y + ' Z"/>';
      out += '<path class="fg-fill" d="M' + x + ',' + (y + m) + ' A' + m + ',' + m + ' 0 0 0 ' + (x + m) + ',' + (y + s) + ' L' + x + ',' + (y + s) + ' Z"/>';
      out += '<path class="fg-fill" d="M' + (x + s) + ',' + (y + m) + ' A' + m + ',' + m + ' 0 0 1 ' + (x + m) + ',' + (y + s) + ' L' + (x + s) + ',' + (y + s) + ' Z"/>';
    }
    return wrap(W, H, out, 'fig-csq');
  }

  /* ---------------- 주사위 ---------------- */
  var PIPS = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[7, 7], [12, 12], [17, 17]],
    4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]],
    6: [[7, 7], [17, 7], [7, 12], [17, 12], [7, 17], [17, 17]] };
  function dice(n, size) {
    var sz = size || 54, pad = 4;
    var s = '<rect class="fg-die" x="' + pad + '" y="' + pad + '" width="' + sz + '" height="' + sz + '" rx="' + (sz * 0.18) + '"/>';
    var sc = sz / 24;
    (PIPS[n] || []).forEach(function (p) {
      s += '<circle class="fg-pip" cx="' + f(pad + p[0] * sc) + '" cy="' + f(pad + p[1] * sc) + '" r="' + f(sz * 0.09) + '"/>';
    });
    return wrap(sz + pad * 2, sz + pad * 2, s, 'fig-dice');
  }

  /* ---------------- 입체 ---------------- */
  function box(w, h, d, o) {
    o = o || {};
    var W = 240, H = 170, x = 40, y = 60, dx = 40, dy = -26;
    var s = '<polygon class="fg-line" points="' + x + ',' + (y + h) + ' ' + (x + w) + ',' + (y + h) + ' ' + (x + w + dx) + ',' + (y + h + dy) + ' ' + (x + dx) + ',' + (y + h + dy) + '"/>';
    s += '<polygon class="fg-line" points="' + x + ',' + y + ' ' + (x + w) + ',' + y + ' ' + (x + w + dx) + ',' + (y + dy) + ' ' + (x + dx) + ',' + (y + dy) + '"/>';
    s += '<polygon class="fg-line" points="' + (x + w) + ',' + y + ' ' + (x + w + dx) + ',' + (y + dy) + ' ' + (x + w + dx) + ',' + (y + h + dy) + ' ' + (x + w) + ',' + (y + h) + '"/>';
    s += '<line class="fg-line" x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y + h) + '"/>';
    var lab = o.labels || [];
    if (lab[0]) s += '<text class="fg-note" x="' + (x + w / 2) + '" y="' + (y + h + 16) + '" text-anchor="middle">' + esc(lab[0]) + '</text>';
    if (lab[1]) s += '<text class="fg-note" x="' + (x - 8) + '" y="' + (y + h / 2) + '" text-anchor="end">' + esc(lab[1]) + '</text>';
    if (lab[2]) s += '<text class="fg-note" x="' + (x + w + 20) + '" y="' + (y + h / 2 - 4) + '">' + esc(lab[2]) + '</text>';
    return wrap(W, H, s, 'fig-box');
  }
  function cylinder(r, h, o) {
    o = o || {};
    var W = 180, H = 190, cx = 90, ry = r * 0.35, top = 34, bot = 150;
    var s = '<path class="fg-line" d="M' + (cx - r) + ',' + top + ' L' + (cx - r) + ',' + bot + ' A' + r + ',' + f(ry) + ' 0 0 0 ' + (cx + r) + ',' + bot + ' L' + (cx + r) + ',' + top + '"/>';
    s += '<ellipse class="fg-line" cx="' + cx + '" cy="' + top + '" rx="' + r + '" ry="' + f(ry) + '"/>';
    s += '<path class="fg-dash" d="M' + (cx - r) + ',' + bot + ' A' + r + ',' + f(ry) + ' 0 0 1 ' + (cx + r) + ',' + bot + '"/>';
    if (o.labels && o.labels[0]) s += '<text class="fg-note" x="' + cx + '" y="' + (top - ry - 8) + '" text-anchor="middle">' + esc(o.labels[0]) + '</text>';
    if (o.labels && o.labels[1]) s += '<text class="fg-note" x="' + (cx + r + 14) + '" y="' + ((top + bot) / 2) + '">' + esc(o.labels[1]) + '</text>';
    return wrap(W, H, s, 'fig-cyl');
  }
  function cone(r, h) {
    var W = 170, H = 190, cx = 85, ry = r * 0.35, top = 30, bot = 150;
    var s = '<path class="fg-line" d="M' + (cx - r) + ',' + bot + ' L' + cx + ',' + top + ' L' + (cx + r) + ',' + bot + '"/>';
    s += '<ellipse class="fg-line" cx="' + cx + '" cy="' + bot + '" rx="' + r + '" ry="' + f(ry) + '"/>';
    s += '<path class="fg-dash" d="M' + (cx - r) + ',' + bot + ' A' + r + ',' + f(ry) + ' 0 0 1 ' + (cx + r) + ',' + bot + '"/>';
    return wrap(W, H, s, 'fig-cone');
  }
  function sphere(r) {
    var W = 160, H = 160, cx = 80, cy = 80;
    var s = '<circle class="fg-line" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
    s += '<ellipse class="fg-dash" cx="' + cx + '" cy="' + cy + '" rx="' + r + '" ry="' + f(r * 0.32) + '"/>';
    return wrap(W, H, s, 'fig-sphere');
  }

  /* ---------------- 띠그래프·원그래프 ---------------- */
  function band(parts, o) {
    o = o || {};
    var W = 300, H = 96, L = 10, T = 34, bw = W - L * 2 - 84, bh = 30;
    var s = '';
    if (o.title) s += '<text class="fg-title" x="' + (W / 2) + '" y="13" text-anchor="middle">' + esc(o.title) + '</text>';
    var total = parts.reduce(function (a, p) { return a + p.v; }, 0);
    var x = L + 84;
    s += '<text class="fg-lab" x="' + (L + 76) + '" y="' + (T + 19) + '" text-anchor="end">전체</text>';
    parts.forEach(function (p, i) {
      var w = bw * p.v / total;
      s += '<rect class="fg-seg' + (i % 2 ? ' alt' : '') + '" x="' + f(x) + '" y="' + T + '" width="' + f(w) + '" height="' + bh + '"/>';
      s += '<text class="fg-note" x="' + f(x + w / 2) + '" y="' + (T + 19) + '" text-anchor="middle">' + esc(p.label) + '</text>';
      s += '<text class="fg-tick" x="' + f(x + w / 2) + '" y="' + (T + bh + 15) + '" text-anchor="middle">' + p.v + '%</text>';
      x += w;
    });
    return wrap(W, H, s, 'fig-band');
  }
  function pie(parts, o) {
    o = o || {};
    var W = 260, H = 150, cx = 75, cy = 78, r = 55;
    var total = parts.reduce(function (a, p) { return a + p.v; }, 0);
    var a0 = -Math.PI / 2, s = '';
    parts.forEach(function (p, i) {
      var a1 = a0 + p.v / total * Math.PI * 2;
      var x0 = cx + Math.cos(a0) * r, y0 = cy + Math.sin(a0) * r;
      var x1 = cx + Math.cos(a1) * r, y1 = cy + Math.sin(a1) * r;
      var large = (a1 - a0) > Math.PI ? 1 : 0;
      s += '<path class="fg-seg' + (i % 2 ? ' alt' : '') + '" d="M' + cx + ',' + cy + ' L' + f(x0) + ',' + f(y0) +
        ' A' + r + ',' + r + ' 0 ' + large + ' 1 ' + f(x1) + ',' + f(y1) + ' Z"/>';
      var am = (a0 + a1) / 2;
      s += '<text class="fg-note" x="' + f(cx + Math.cos(am) * (r * 0.62)) + '" y="' + f(cy + Math.sin(am) * (r * 0.62) + 4) + '" text-anchor="middle">' + p.v + '%</text>';
      a0 = a1;
    });
    parts.forEach(function (p, i) {
      s += '<rect class="fg-seg" x="' + (150) + '" y="' + (40 + i * 20) + '" width="10" height="10"/>';
      s += '<text class="fg-note" x="' + (166) + '" y="' + (49 + i * 20) + '">' + esc(p.label) + '</text>';
    });
    return wrap(W, H, s, 'fig-pie');
  }

  /* ---------------- 대칭 ---------------- */
  function sym(kind) {
    var W = 220, H = 140, s = '';
    if (kind === 'axis') {
      s += '<polyline class="fg-line" points="20,110 60,110 60,40 100,40 100,110 140,110 140,40 180,40" fill="none"/>';
      s += '<line class="fg-dash2" x1="80" y1="14" x2="80" y2="126"/>';
    } else if (kind === 'point') {
      s += '<polygon class="fg-line" points="30,100 30,40 90,40 90,100"/>';
      s += '<polygon class="fg-line" points="190,40 190,100 130,100 130,40"/>';
      s += '<circle class="fg-dot" cx="110" cy="70" r="2.6"/>';
      s += '<text class="fg-note" x="110" y="88" text-anchor="middle">O</text>';
    }
    return wrap(W, H, s, 'fig-sym');
  }

  /* ---------------- 무늬 띠(규칙) ---------------- */
  function beads(seq, o) {
    o = o || {};
    var sz = 22, gap = 8, pad = 10, n = seq.length + (o.blank ? 1 : 0);
    var W = pad * 2 + n * (sz + gap), H = sz + pad * 2 + 14;
    var s = '';
    seq.forEach(function (item, i) {
      var x = pad + i * (sz + gap);
      if (item === '?') s += '<text class="fg-q" x="' + (x + sz / 2) + '" y="' + (pad + sz / 2 + 7) + '" text-anchor="middle">?</text>';
      else s += symbol(item, x + sz / 2, pad + sz / 2, sz);
    });
    if (o.blank) s += '<text class="fg-q" x="' + (pad + seq.length * (sz + gap) + sz / 2) + '" y="' + (pad + sz / 2 + 7) + '" text-anchor="middle">?</text>';
    return wrap(W, H, s, 'fig-beads');
  }
  /* 색이 다른 무늬: kind = 'c'(동그라미) 't'(삼각) 's'(네모), fill 클래스 순환 */
  function beadSeq(specs) {
    var sz = 22, gap = 9, pad = 10, W = pad * 2 + specs.length * (sz + gap), H = sz + pad * 2 + 12;
    var s = '';
    specs.forEach(function (it, i) {
      var x = pad + i * (sz + gap), y = pad + sz / 2;
      var cls = 'fg-sym' + (it.c ? ' c' + it.c : '');
      if (it.k === '?') { s += '<text class="fg-q" x="' + (x + sz / 2) + '" y="' + (y + 7) + '" text-anchor="middle">?</text>'; return; }
      if (it.k === 'c') s += '<circle class="' + cls + '" cx="' + (x + sz / 2) + '" cy="' + y + '" r="' + (sz / 2) + '"/>';
      else if (it.k === 't') s += '<polygon class="' + cls + '" points="' + (x + sz / 2) + ',' + (y - sz / 2) + ' ' + (x + sz) + ',' + (y + sz / 2) + ' ' + x + ',' + (y + sz / 2) + '"/>';
      else s += '<rect class="' + cls + '" x="' + x + '" y="' + (y - sz / 2) + '" width="' + sz + '" height="' + sz + '"/>';
    });
    return wrap(W, H, s, 'fig-beads');
  }

  /* ---------------- 쌓기나무 ---------------- */
  function cubes(cols) {
    /* cols: 앞줄부터 각 줄의 탑 높이 */
    var u = 20, W = 240, H = 150, ox = 40, oy = 120, s = '';
    for (var i = cols.length - 1; i >= 0; i--) {
      for (var h = 0; h < cols[i]; h++) {
        var x = ox + i * u, y = oy - h * u - i * 4;
        s += '<polygon class="fg-line" points="' + x + ',' + y + ' ' + (x + u) + ',' + y + ' ' + (x + u + 10) + ',' + (y - 10) + ' ' + (x + 10) + ',' + (y - 10) + '"/>';
        s += '<polygon class="fg-line" points="' + x + ',' + y + ' ' + (x + u) + ',' + y + ' ' + (x + u) + ',' + (y + u) + ' ' + x + ',' + (y + u) + '"/>';
        s += '<polygon class="fg-line" points="' + (x + u) + ',' + y + ' ' + (x + u + 10) + ',' + (y - 10) + ' ' + (x + u + 10) + ',' + (y + u - 10) + ' ' + (x + u) + ',' + (y + u) + '"/>';
      }
    }
    return wrap(W, H, s, 'fig-cubes');
  }

  return {
    clock: clock, bar: bar, pic: pic, count: countFig, tiles: tiles, motifCell: motifCell,
    turnGrid: turnGrid, transformCells: transformCells, polygon: polygon, triangle: triangle,
    angle: angle, straightFan: straightFan, fold: fold, circle: circle, circleInSquare: circleInSquare,
    box: box, cylinder: cylinder, cone: cone, sphere: sphere, dice: dice,
    band: band, pie: pie, sym: sym, beads: beads, beadSeq: beadSeq, cubes: cubes,
    wrap: wrap, esc: esc
  };
})();
if (typeof module !== 'undefined') module.exports = Fig;
