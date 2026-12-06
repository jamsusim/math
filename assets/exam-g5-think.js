/* exam-g5-think.js — 초5 3·6·9·12월 심화·경시 100유형의 문제 생성기
   초4 6월(exam-g4-6.js)·초4 12월(exam-g4-think.js)과 같은 잠수네 사고력 시험지 결로,
   초5 진도(3월 5-1 초반 / 6월 5-1 총정리 / 9월 5-2 중반 / 12월 5-2 총정리)에 맞춘
   사고력 25유형을 세트마다 한 번씩만 쓴다. 기본 계산만 하는 문제는 넣지 않는다. */
(function () {
  'use strict';
  if (typeof Exam === 'undefined' || typeof Fig === 'undefined') return;
  var T = Exam.T, BX = Exam.BX, FIG = Exam.FIG;
  var mc = Exam.mc, mcNum = Exam.mcNum, def = Exam.def;
  var gcd = Exam.gcd, lcm = Exam.lcm;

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
    return '<circle class="' + (cls || 'fg-dot') + '" cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r) + '"/>';
  }
  function poly(pts, cls) {
    return '<polygon class="' + (cls || 'fg-line') + '" points="' + pts.map(function (p) {
      return r1(p[0]) + ',' + r1(p[1]);
    }).join(' ') + '"/>';
  }
  /* 0·1·3·6·7·8로 끝나는 수는 받침이 있다 */
  function hasBatchim(s) {
    var str = String(s), c = str.charCodeAt(str.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }
  function josaNum(n, withB, noB) {
    var d = Math.abs(Math.round(n)) % 10;
    return [0, 1, 3, 6, 7, 8].indexOf(d) >= 0 ? withB : noB;
  }
  /* 소수는 소수점 아래 마지막 숫자로 조사를 고른다 */
  function decJosa(v, withB, noB) {
    var str = String(v);
    return josaNum(Number(str.charAt(str.length - 1)), withB, noB);
  }
  /* 0·3·6으로 끝나는 수는 '으로', 나머지는 '로' */
  function ro(n) {
    var d = Math.abs(Math.round(n)) % 10;
    return (d === 0 || d === 3 || d === 6) ? '으로' : '로';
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
      var pairs = [[n + i, d], [n, d + i], [n + i, d + 1], [n + 1, d + i], [n + i, d - 1]];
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

  /* 글자 보기: 정답과 겹치지 않는 오답 4개를 고른다 */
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

  /* 분수 보기 문제 (정답·오답을 분수 토큰으로) */
  function fracMC(rng, o) {
    var correct = Exam.fracTok(o.n, o.d);
    var cands = (o.wrongs || []).map(function (w) { return Exam.fracTok(w[0], w[1]); });
    return mc(rng, {
      stem: o.stem, figs: o.figs, correct: correct,
      wrongs: uniqTokens(correct, cands, o.n, o.d),
      expl: o.expl, meta: o.meta
    });
  }

  /* ================================================================
     그림 도우미
     ================================================================ */
  /* 숫자 카드 */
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
    var CW = 13, CH = 22, RULE = 9, pad = 8;
    var maxLen = 0;
    rows.forEach(function (r) { if (r.t.length > maxLen) maxLen = r.t.length; });
    var W = pad * 2 + (maxLen + 1) * CW, H = pad * 2;
    rows.forEach(function (r) { H += r.rule ? RULE : CH; });
    var s = '', y = pad;
    rows.forEach(function (r) {
      if (r.rule) { s += line(pad, y + 2, W - pad, y + 2, 'fg-rule'); y += RULE; return; }
      var startX = pad + CW + (maxLen - r.t.length) * CW;
      for (var k = 0; k < r.t.length; k++) {
        s += tx(startX + k * CW + CW / 2, y + 16, r.t.charAt(k), 'fg-cipher', 'middle');
      }
      if (r.op) s += tx(startX - CW / 2 - 2, y + 16, r.op, 'fg-note', 'middle');
      y += CH;
    });
    return svg(W, H, s, 'fig-cipher');
  }
  /* 눈금 있는 수직선 */
  function numberLineFig(min, max, marks, o) {
    o = o || {};
    var W = 320, L = 22, R = 22, Y = 52, H = 78;
    var pw = W - L - R;
    function X(v) { return L + pw * (v - min) / (max - min); }
    var s = line(L, Y, W - R, Y, 'fg-line');
    for (var v = min; v <= max; v += (o.step || 1)) {
      s += line(X(v), Y - 5, X(v), Y + 5, 'fg-line');
      if ((o.labels !== false) && ((v - min) % (o.labelStep || (o.step || 1) * 5) === 0 || v === max)) {
        s += tx(X(v), Y + 20, String(v), 'fg-tick', 'middle');
      }
    }
    (marks || []).forEach(function (m) {
      var x = X(m.v);
      s += circ(x, Y, 4, 'fg-dot2');
      s += line(x, Y - 30, x, Y, 'fg-dash2');
      if (m.label) s += tx(x, Y - 36, m.label, 'fg-note', 'middle');
    });
    return svg(W, H, s, 'fig-nline');
  }
  /* 직사각형 (가로·세로 이름표) */
  function rectFig(labW, labH, o) {
    o = o || {};
    var W = 210, H = 132, x = 42, y = 14, w = 128, h = 76;
    var s = rect(x, y, w, h, 'fg-line');
    if (o.dashV) s += line(x + w / 2, y, x + w / 2, y + h, 'fg-dash');
    s += tx(x + w / 2, y + h + 20, labW, 'fg-note', 'middle');
    s += tx(x - 9, y + h / 2 + 4, labH, 'fg-note', 'end');
    return svg(W, H, s, 'fig-rect');
  }
  /* 사각형과 각 이름표 */
  function quadAngleFig(labels) {
    var W = 214, H = 150, pad = 30;
    var pts = [[pad + 16, pad + 10], [W - pad - 4, pad + 26], [W - pad - 16, H - pad], [pad, H - pad - 12]];
    var s = poly(pts);
    var inside = [[12, 24], [-22, 24], [-14, -12], [22, -10]];
    pts.forEach(function (p, i) {
      s += tx(p[0] + inside[i][0], p[1] + inside[i][1], labels[i], 'fg-angle', 'middle');
    });
    return svg(W, H, s, 'fig-tri');
  }
  /* 격자 위에 칠한 칸 */
  function gridPolyFig(cells, o) {
    o = o || {};
    var n = o.n || 6, S = o.cell || 24, pad = 16;
    var W = n * S + pad * 2, H = n * S + pad * 2 + (o.unit ? 18 : 0);
    var s = '';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        s += rect(pad + c * S, pad + r * S, S, S, 'fg-cell');
      }
    }
    cells.forEach(function (rc) {
      s += rect(pad + rc[1] * S, pad + rc[0] * S, S, S, 'fg-fill-sq');
    });
    if (o.unit) s += tx(pad, H - 4, o.unit, 'fg-note');
    return svg(W, H, s, 'fig-grid');
  }
  /* 성냥개비로 이어 붙인 정사각형 (1~3단계) */
  function matchFig(stages) {
    var S = 26, gap = 26, pad = 12, rowH = 42;
    var W = 300, H = pad * 2 + stages.length * rowH;
    var s = '';
    stages.forEach(function (k, si) {
      var y = pad + si * rowH + 12;
      for (var i = 0; i < k; i++) {
        s += rect(pad + i * S, y, S, S, 'fg-line');
      }
      s += tx(pad + k * S + 14, y + 18, k + '개 → ' + (3 * k + 1) + '개', 'fg-note');
    });
    return svg(W, H, s, 'fig-match');
  }
  /* 1~100 수판 (색칠한 수에 동그라미) */
  function hundredChartFig(marked) {
    var S = 28, pad = 6;
    var W = S * 10 + pad * 2, H = S * 10 + pad * 2;
    var s = '';
    for (var r = 0; r < 10; r++) {
      for (var c = 0; c < 10; c++) {
        var n = r * 10 + c + 1;
        var x = pad + c * S, y = pad + r * S;
        s += rect(x, y, S, S, 'fg-cell');
        if (marked[n]) s += rect(x + 2, y + 2, S - 4, S - 4, 'fg-fill-sq', 3);
        s += tx(x + S / 2, y + S / 2 + 4, String(n), marked[n] ? 'fg-cardnum' : 'fg-tick', 'middle');
      }
    }
    return svg(W, H, s, 'fig-100');
  }
  /* 자리값 표 */
  function placeTableFig(head, digits) {
    var cw = 42, rh = 28, pad = 6;
    var W = cw * head.length + pad * 2, H = rh * 2 + pad * 2;
    var s = '';
    head.forEach(function (h, i) {
      var x = pad + i * cw;
      s += rect(x, pad, cw, rh, 'fg-cell');
      s += tx(x + cw / 2, pad + rh - 8, h, 'fg-note', 'middle');
      s += rect(x, pad + rh, cw, rh, 'fg-cell');
      s += tx(x + cw / 2, pad + rh * 2 - 8, digits[i], 'fg-cardnum', 'middle');
    });
    return svg(W, H, s, 'fig-place');
  }
  /* ㄱ자 도형 */
  function lShapeFig(w, h, s, labW, labH, labS) {
    var W = 230, H = 160, pad = 34, sc = Math.min((W - pad * 2) / w, (H - pad * 2) / h);
    var pw = w * sc, ph = h * sc, cut = s * sc;
    var x = pad + 8, y = 20;
    var pts = [[x, y], [x + pw, y], [x + pw, y + ph - cut], [x + pw - cut, y + ph - cut],
      [x + pw - cut, y + ph], [x, y + ph]];
    var st = poly(pts);
    st += line(x + pw - cut, y + ph - cut, x + pw - cut, y + ph - cut, 'fg-dash');
    st += tx(x + pw / 2, y - 6, labW, 'fg-note', 'middle');
    st += tx(x - 8, y + ph / 2, labH, 'fg-note', 'end');
    st += tx(x + pw - cut / 2, y + ph - cut - 5, labS, 'fg-note', 'middle');
    return svg(W, H, st, 'fig-l');
  }
  /* 수 배열표 */
  function arrayFig(grid, blanks) {
    var cw = 46, rh = 30, pad = 8;
    var rows = grid.length, cols = grid[0].length;
    var W = cw * cols + pad * 2, H = rh * rows + pad * 2;
    var s = '';
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = pad + c * cw, y = pad + r * rh;
        s += rect(x, y, cw, rh, 'fg-cell');
        var key = r + ',' + c;
        s += tx(x + cw / 2, y + rh - 9, blanks[key] ? '?' : String(grid[r][c]), 'fg-cardnum', 'middle');
      }
    }
    return svg(W, H, s, 'fig-array');
  }
  /* 분수 카드 */
  function fracCardsFig(list) {
    var cw = 56, chh = 66, gap = 12, pad = 8;
    var W = pad * 2 + list.length * cw + (list.length - 1) * gap, H = chh + pad * 2;
    var s = '';
    for (var i = 0; i < list.length; i++) {
      var x = pad + i * (cw + gap), cx = x + cw / 2;
      s += rect(x, pad, cw, chh, 'fg-card', 6);
      s += tx(cx, pad + 25, String(list[i][0]), 'fg-cardnum', 'middle');
      s += line(cx - 15, pad + 33, cx + 15, pad + 33, 'fg-line');
      s += tx(cx, pad + 55, String(list[i][1]), 'fg-cardnum', 'middle');
    }
    return svg(W, H, s, 'fig-fracs');
  }
  /* 띠 분수 (den 칸 중 num 칸 색칠) */
  function stripFig(den, num, o) {
    o = o || {};
    var W = 276, H = 56, pad = 8, y = 16, h = 26;
    var w = (W - pad * 2) / den, s = '';
    for (var i = 0; i < den; i++) {
      s += rect(pad + i * w, y, w, h, i < num ? 'fg-fill-sq' : 'fg-cell');
    }
    s += rect(pad, y, w * den, h, 'fg-line');
    if (o.label) s += tx(W / 2, H - 4, o.label, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-strip');
  }
  /* 표 (머리글 + 행) */
  function tableFig(head, rows, o) {
    o = o || {};
    var cw = o.cw || 58, rh = 27, pad = 6;
    var W = cw * head.length + pad * 2, H = rh * (rows.length + 1) + pad * 2;
    var s = '';
    for (var c = 0; c < head.length; c++) {
      var x = pad + c * cw;
      s += rect(x, pad, cw, rh, 'fg-cell');
      s += tx(x + cw / 2, pad + rh - 9, String(head[c]), 'fg-note', 'middle');
    }
    for (var r = 0; r < rows.length; r++) {
      for (var c2 = 0; c2 < head.length; c2++) {
        var xx = pad + c2 * cw, yy = pad + (r + 1) * rh;
        s += rect(xx, yy, cw, rh, 'fg-cell');
        s += tx(xx + cw / 2, yy + rh - 9, String(rows[r][c2]), 'fg-cardnum', 'middle');
      }
    }
    return svg(W, H, s, 'fig-table');
  }

  /* ================================================================
     3월 — 5학년 1학기 초반(혼합 계산·약수와 배수) + 4학년 연계 사고력
     ================================================================ */

  /* 1. 혼합 계산 역산 (3점) */
  def('g53reverseCalc', function (rng) {
    var c = rng.int(4, 9), q = rng.int(7, 19), a = rng.int(6, 18), b = rng.int(4, 15);
    var d = q * c, ans = q + a + b;
    var stem = ['다음 식에서 □ 안에 알맞은 수를 구하시오.', br(),
      '{□ − (' + a + ' + ' + b + ')} × ' + c + ' = ' + d];
    return mcNum(rng, stem, [], ans, '', [ans + c, ans - 1, d + a, q + a, ans + b],
      '{ } 안을 먼저 계산해야 합니다. {□ − ' + (a + b) + '} × ' + c + ' = ' + d + '이므로 □ − ' +
      (a + b) + ' = ' + d + ' ÷ ' + c + ' = ' + q + '입니다. 따라서 □ = ' + q + ' + ' + (a + b) +
      ' = ' + ans + '입니다.',
      { num: ans, c: c, q: q, d: d, a: a, b: b });
  });

  /* 2. 약속된 연산 ★ (3점) */
  def('g53promiseStar', function (rng) {
    var x = 0, y = 0, p = 0, q2 = 0, A = 0, B = 0, guard = 0;
    function star(a, b) { return a * b + a + b; }
    while (guard++ < 200) {
      x = rng.int(3, 9); y = rng.int(2, 9); p = rng.int(2, 8); q2 = rng.int(2, 8);
      A = star(x, y); B = star(p, q2);
      var key1 = x * 10 + y, key2 = p * 10 + q2;
      if (key1 === key2) continue;
      if (A < B) { var tw = x; x = p; p = tw; tw = y; y = q2; q2 = tw; tw = A; A = B; B = tw; }
      if (A - B >= 6) break;
    }
    var ans = A - B;
    var stem = ['어떤 두 수 a, b에 대하여 a★b = a × b + a + b로 약속합니다.', br(),
      '(' + x + '★' + y + ') − (' + p + '★' + q2 + ')의 값을 구하시오.'];
    return mcNum(rng, stem, [], ans, '',
      [A + B, x * y - p * q2, (x * y + x - y) - B, A - (p * q2 - p + q2), ans + 2],
      x + '★' + y + ' = ' + x + ' × ' + y + ' + ' + x + ' + ' + y + ' = ' + A + '이고, ' + p + '★' +
      q2 + ' = ' + p + ' × ' + q2 + ' + ' + p + ' + ' + q2 + ' = ' + B + '입니다. 따라서 ' + A +
      ' − ' + B + ' = ' + ans + '입니다.',
      { num: ans, A: A, B: B });
  });

  /* 3. 약수가 3개인 수의 개수 (3점) */
  def('g53divisor3Count', function (rng) {
    var N = rng.pick([30, 40, 50, 60, 80, 100, 120, 150, 200]);
    var count = 0, list = [];
    for (var n = 1; n <= N; n++) {
      var dc = 0;
      for (var d = 1; d * d <= n; d++) if (n % d === 0) dc += (d * d === n ? 1 : 2);
      if (dc === 3) { count++; if (list.length < 5) list.push(n); }
    }
    var stem = ['1부터 ' + N + '까지의 자연수 중에서 약수가 3개인 수는 모두 몇 개입니까?'];
    return mcNum(rng, stem, [], count, '개', [count + 1, count - 1, count + 2, Math.floor(N / 10)],
      '약수가 3개인 수는 1과 자기 자신, 그리고 두 수의 곱으로만 나타나는 수, 곧 (소수) × (소수) 꼴입니다. ' +
      '1부터 ' + N + '까지에서는 ' + list.join(', ') + (count > 5 ? ' …' : '') + '로 모두 ' + count + '개입니다.',
      { num: count, N: N, list: list });
  });

  /* 4. 카드로 만든 세 자리 수 중 5의 배수 (3점) */
  def('g53cardsFiveMultiple', function (rng) {
    var cards = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
    if (cards.indexOf(0) < 0 && cards.indexOf(5) < 0) cards[0] = 0;
    var cnt = 0, list = [];
    perms(cards, 3).forEach(function (p) {
      if (p[0] === 0) return;
      var n = p[0] * 100 + p[1] * 10 + p[2];
      if (n % 5 === 0) { cnt++; if (list.length < 6) list.push(n); }
    });
    var stem = ['숫자 카드 4장을 한 장씩만 사용하여 세 자리 수를 만들 때, 5의 배수는 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(cardsFig(cards)), cnt, '개', [cnt + 2, cnt - 1, cnt + 3, 12],
      '5의 배수는 일의 자리 숫자가 0 또는 5입니다. 카드에 ' + (cards.indexOf(0) >= 0 ? '0' : '5') +
      '이 있으므로 끝자리를 ' + (cards.indexOf(0) >= 0 ? '0' : '5') + ro(cards.indexOf(0) >= 0 ? 0 : 5) + ' 정하고 앞의 두 자리에 남은 카드를 놓습니다. ' +
      '만들어지는 수는 ' + list.join(', ') + (cnt > 6 ? ' …' : '') + '입니다. 모두 ' + cnt + '개입니다.',
      { num: cnt, cards: cards, list: list });
  });

  /* 5. 남는 수가 같은 나눗셈 (3점) */
  def('g53sameRemainder', function (rng) {
    var g = 0, r = 0, qs = null, a = 0, b = 0, c = 0, ans = 0, guard = 0;
    while (guard++ < 200) {
      g = rng.pick([6, 8, 9, 10, 12, 15]);
      r = rng.int(0, g - 2);
      qs = rng.shuffle([2, 3, 4, 5, 6, 7]).slice(0, 3);
      a = g * qs[0] + r; b = g * qs[1] + r; c = g * qs[2] + r;
      ans = gcd(gcd(Math.abs(a - b), Math.abs(b - c)), Math.abs(a - c));
      if (ans >= 6 && ans <= 40) break;
    }
    var stem = ['귤 ' + a + '개, ' + b + '개, ' + c + '개를 ○명에게 똑같이 나누어 주면 세 무더기 모두 남는 귤의 수가 같습니다. ' +
      '○명이 될 수 있는 수 중에서 가장 큰 수를 구하시오.'];
    return mcNum(rng, stem, [], ans, '명', [ans + 1, ans - 1, g, r + 1],
      '세 수의 나머지가 같으려면 ○는 세 수의 차를 모두 나누어떨어지게 해야 합니다. ' +
      a + ' − ' + b + ' = ' + Math.abs(a - b) + ', ' + b + ' − ' + c + ' = ' + Math.abs(b - c) + '의 최대공약수는 ' +
      ans + '이고, ' + a + ' ÷ ' + ans + ' = ' + Math.floor(a / ans) + ' … ' + (a % ans) + '처럼 나머지가 ' +
      (a % ans) + ro(a % ans) + ' 모두 같습니다.',
      { num: ans, a: a, b: b, c: c });
  });

  /* 6. 가장 큰 정사각형 타일의 한 변 (4점) */
  def('g53gcdTileSide', function (rng) {
    var pair = rng.pick([[48, 36], [60, 45], [72, 48], [56, 42], [84, 60], [90, 54], [96, 72]]);
    var a = pair[0], b = pair[1], ans = gcd(a, b);
    var stem = ['가로 ' + a + ' cm, 세로 ' + b + ' cm인 직사각형 모양의 벽을 크기가 같은 정사각형 타일로 빈틈없이 채우려고 합니다. ' +
      '가장 큰 정사각형 타일을 사용할 때, 타일 한 변의 길이는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(rectFig(a + ' cm', b + ' cm')), ans, 'cm', [ans + 2, ans - 2, a - b, ans * 2],
      '타일 한 변의 길이는 가로와 세로를 모두 나누어떨어지게 하는 수, 곧 ' + a + josaNum(a, '과', '와') + ' ' + b + '의 공약수입니다. ' +
      '그중 가장 큰 수가 최대공약수이므로 ' + ans + ' cm입니다. ' + a + ' ÷ ' + ans + ' = ' + (a / ans) +
      ', ' + b + ' ÷ ' + ans + ' = ' + (b / ans) + '이므로 빈틈없이 채울 수 있습니다.',
      { num: ans, a: a, b: b });
  });

  /* 7. 두 신호등이 다시 함께 켜지는 시각 (4점) */
  def('g53lcmSignal', function (rng) {
    var pair = rng.pick([[4, 6], [6, 8], [8, 12], [10, 15], [12, 18], [9, 12], [8, 10]]);
    var L = lcm(pair[0], pair[1]);
    var h = rng.int(8, 11), m = rng.pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
    var tot = h * 60 + m + L;
    var eh = Math.floor(tot / 60), em = tot % 60;
    var correct = eh + '시 ' + em + '분';
    var wrongs = wrongTexts(correct, [
      h + '시 ' + ((m + L) % 60) + '분', eh + '시 ' + ((em + L) % 60) + '분',
      (eh + 1) + '시 ' + em + '분', (eh + 2) + '시 ' + em + '분',
      eh + '시 ' + ((em + 10) % 60) + '분', eh + '시 ' + ((em + 30) % 60) + '분',
      (eh - 1) + '시 ' + em + '분', eh + '시 ' + ((em + 1) % 60) + '분',
      (eh + 1) + '시 ' + ((em + 10) % 60) + '분'
    ], 4);
    var stem = ['어느 도로에 신호등 가와 나가 있습니다. 가는 ' + pair[0] + '분마다, 나는 ' + pair[1] +
      '분마다 켜집니다. 오전 ' + h + '시 ' + m + '분에 두 신호등이 동시에 켜졌을 때, 다음에 두 신호등이 동시에 켜지는 시각은 언제입니까?'];
    return mc(rng, {
      stem: stem, figs: fig(Fig.clock(h, m)), correct: correct, wrongs: wrongs,
      expl: '두 신호등이 다시 동시에 켜질 때까지 걸리는 시간은 ' + pair[0] + josaNum(pair[0], '과', '와') + ' ' + pair[1] +
        '의 공배수입니다. 가장 가까운 때는 최소공배수인 ' + L + '분 뒤이고, ' + h + '시 ' + m +
        '분에서 ' + L + '분이 지나면 ' + correct + '입니다.',
      meta: { L: L, h: h, m: m }
    });
  });

  /* 8. 사각형의 같은 두 각 (4점) */
  def('g53quadAngle', function (rng) {
    var a = 0, b = 0, same = 0, guard = 0;
    do {
      a = rng.int(95, 135); b = rng.int(75, 115);
      same = (360 - a - b) / 2;
      guard++;
    } while (guard < 300 && ((360 - a - b) % 2 !== 0 || same < 55 || same > 100 || same === a || same === b));
    if ((360 - a - b) % 2 !== 0) { a = 110; b = 90; same = 80; }
    var stem = ['사각형의 네 각 중에서 두 각의 크기는 같고, 나머지 두 각의 크기는 ' + a + '°와 ' + b +
      '°입니다. 크기가 같은 두 각은 한 각의 크기가 몇 도입니까?'];
    return mcNum(rng, stem, fig(quadAngleFig([a + '°', '?', b + '°', '?'])), same, '도',
      [a + b, 360 - a - b, same + 10, 180 - same],
      '사각형의 네 각의 크기의 합은 360°입니다. 크기가 같은 두 각의 크기의 합은 360 − ' + a + ' − ' + b +
      ' = ' + (360 - a - b) + '°이므로 한 각은 ' + (360 - a - b) + ' ÷ 2 = ' + same + '°입니다.',
      { num: same, a: a, b: b });
  });

  /* 9. 격자에 그린 도형의 둘레 (4점) */
  def('g53gridPerimeter', function (rng) {
    var cells = null, P = 0, guard = 0;
    while (guard++ < 80) {
      var n = 6, k = rng.int(5, 9);
      cells = [[2, 2]];
      var set = { '2,2': 1 }, g2 = 0;
      while (cells.length < k && g2++ < 200) {
        var base = cells[rng.int(0, cells.length - 1)];
        var d = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
        var nr = base[0] + d[0], nc = base[1] + d[1];
        if (nr < 0 || nc < 0 || nr >= n || nc >= n || set[nr + ',' + nc]) continue;
        set[nr + ',' + nc] = 1; cells.push([nr, nc]);
      }
      if (cells.length < k) continue;
      var s2 = {};
      cells.forEach(function (c) { s2[c[0] + ',' + c[1]] = 1; });
      P = 0;
      cells.forEach(function (c) {
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (dd) {
          if (!s2[(c[0] + dd[0]) + ',' + (c[1] + dd[1])]) P++;
        });
      });
      if (P >= 12 && P <= 26) break;
    }
    var stem = ['그림과 같이 한 칸의 한 변이 1 cm인 격자에 도형을 그렸습니다. 이 도형의 둘레는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(gridPolyFig(cells, { n: 6, cell: 22, unit: '한 칸의 한 변 = 1 cm' })), P, 'cm',
      [P + 2, P - 2, cells.length * 2, P + 4],
      '도형의 둘레는 색칠한 칸에서 바깥으로 드러난 변의 수와 같습니다. 한 변이 1 cm이므로 변을 하나씩 세면 ' +
      P + '개, 곧 ' + P + ' cm입니다.',
      { num: P, cells: cells });
  });

  /* 10. 두 장씩 짝 지어 곱한 값의 합 (4점) */
  def('g53pairProduct', function (rng) {
    var nums = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).sort(function (a, b) { return a - b; });
    var ways = [
      [nums[0] * nums[1] + nums[2] * nums[3]],
      [nums[0] * nums[2] + nums[1] * nums[3]],
      [nums[0] * nums[3] + nums[1] * nums[2]]
    ].map(function (w) { return w[0]; });
    var ans = Math.max.apply(null, ways);
    var stem = ['숫자 카드 4장을 두 장씩 짝을 지어 곱한 다음 더하려고 합니다. 계산한 값이 가장 클 때 그 값은 얼마입니까?'];
    return mcNum(rng, stem, fig(cardsFig(nums)), ans, '',
      [Math.min.apply(null, ways), ways[1] === ans ? ways[2] : ways[1], ans + 6, ans - 6, nums[3] * nums[2]],
      '곱한 값을 크게 하려면 큰 수끼리 짝을 지어야 합니다. ' + nums[3] + ' × ' + nums[2] + ' + ' +
      nums[1] + ' × ' + nums[0] + ' = ' + ans + '이고, 다른 짝은 ' + ways.filter(function (v) { return v !== ans; }).join(', ') +
      '이고 더 작습니다.',
      { num: ans, nums: nums });
  });

  /* 11. 몫과 나머지의 합이 정해진 수 (4점) */
  def('g53quotRemSum', function (rng) {
    var d = rng.pick([6, 7, 8, 9]), S = rng.int(9, 18);
    var ans = d * S;
    var stem = ['어떤 자연수를 ' + d + ro(d) + ' 나눈 몫과 나머지를 더하면 ' + S + '입니다. 이런 수 중에서 가장 큰 수를 구하시오.'];
    return mcNum(rng, stem, [], ans, '', [ans - 1, d * (S - 1), (d - 1) * S, ans + d],
      '몫을 □, 나머지를 △라 하면 □ + △ = ' + S + '입니다. 어떤 수는 ' + d + ' × □ + △ = ' + d +
      ' × (' + S + ' − △) + △ = ' + ans + ' − ' + (d - 1) + ' × △입니다. △가 작을수록 수가 커지므로 △ = 0일 때 가장 커서 ' +
      ans + '입니다. (' + ans + ' ÷ ' + d + ' = ' + S + ' … 0)',
      { num: ans, d: d, S: S });
  });

  /* 12. 나누면 하나씩 모자라는 수 (4점) */
  def('g53lcmRemainder', function (rng) {
    var ms = rng.shuffle([3, 4, 5, 6, 8]).slice(0, 3).sort(function (a, b) { return a - b; });
    var L = lcm(lcm(ms[0], ms[1]), ms[2]);
    if (L > 120) { ms = [3, 4, 5]; L = 60; }
    var ans = L - 1;
    var stem = ['어떤 자연수를 ' + ms[0] + ro(ms[0]) + ' 나누면 ' + (ms[0] - 1) + '이 남고, ' + ms[1] + ro(ms[1]) +
      ' 나누면 ' + (ms[1] - 1) + '이 남고, ' + ms[2] + ro(ms[2]) + ' 나누면 ' + (ms[2] - 1) +
      '이 남습니다. 이런 수 중에서 가장 작은 수를 구하시오.'];
    return mcNum(rng, stem, [], ans, '', [L, L + 1, ans - 1, 2 * L - 1],
      '나누면 ' + (ms[0] - 1) + ', ' + (ms[1] - 1) + ', ' + (ms[2] - 1) + '이 남는 수는 ' + ms[0] + ', ' +
      ms[1] + ', ' + ms[2] + ro(ms[2]) + ' 나누면 항상 1이 모자라는 수입니다. 곧 (공배수) − 1 꼴이고, 가장 작은 것은 ' +
      '최소공배수 ' + L + '에서 1을 뺀 ' + ans + '입니다.',
      { num: ans, L: L });
  });

  /* 13. 어떤 수의 100배 (4점) */
  def('g53placeCalc', function (rng) {
    var q = rng.int(20, 90);
    var T2 = q * 1000;
    var base = T2 - 3000;
    var ans = base / 100;
    var dg = String(T2).split('');
    var stem = ['어떤 수의 100배는 ' + comma(base + 3000) + '보다 3000 작은 수입니다. 어떤 수는 얼마입니까?'];
    return mcNum(rng, stem, fig(placeTableFig(['만', '천', '백', '십', '일'],
      (T2 >= 10000 ? dg.slice(0, 5) : ['0'].concat(dg).slice(-5)))), ans, '',
      [ans * 10, ans / 10, ans + 30, ans - 30],
      '어떤 수의 100배는 ' + comma(T2) + ' − 3000 = ' + comma(base) + '입니다. ' +
      comma(base) + '을 100으로 나누면 ' + comma(ans) + '이므로 어떤 수는 ' + comma(ans) + '입니다.',
      { num: ans, T: T2 });
  });

  /* 14. 두 수의 공약수의 개수 (4점) */
  def('g53commonDivisorCount', function (rng) {
    var pair = rng.pick([[12, 18], [18, 24], [24, 36], [20, 30], [16, 24], [30, 45], [36, 48], [24, 60], [40, 60]]);
    var g = gcd(pair[0], pair[1]);
    var list = divisors(g);
    var ans = list.length;
    var stem = ['두 수 ' + pair[0] + josaNum(pair[0], '과', '와') + ' ' + pair[1] + '의 공약수는 모두 몇 개입니까?'];
    return mcNum(rng, stem, [], ans, '개', [ans + 1, ans - 1, g, ans + 2],
      '두 수의 공약수는 최대공약수의 약수입니다. ' + pair[0] + josaNum(pair[0], '과', '와') + ' ' + pair[1] +
      '의 최대공약수는 ' + g + '이고, 그 약수는 ' + list.join(', ') + '입니다. 모두 ' + ans + '개입니다.',
      { num: ans, g: g });
  });

  /* 15. 성냥개비 규칙 (4점) */
  def('g53matchstick', function (rng) {
    var n = rng.int(8, 15), ans = 3 * n + 1;
    var stem = ['그림과 같이 성냥개비로 정사각형을 한 줄로 이어 붙입니다. 정사각형을 ' + n +
      '개 만들 때 필요한 성냥개비는 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(matchFig([1, 2, 3])), ans, '개', [4 * n, ans + 1, ans - 1, 3 * n],
      '정사각형 1개에는 성냥개비가 4개 필요합니다. 정사각형을 하나 더 붙일 때마다 이미 있는 변 하나를 함께 쓰므로 ' +
      '3개씩만 더 필요합니다. 따라서 ' + n + '개일 때는 4 + 3 × ' + (n - 1) + ' = ' + ans + '개입니다.',
      { num: ans, n: n });
  });

  /* 16. 범위 안의 공배수의 합 (5점) */
  def('g53commonMultipleSum', function (rng) {
    var pair = rng.pick([[4, 6], [6, 8], [8, 12], [9, 12], [6, 9], [10, 15]]);
    var L = lcm(pair[0], pair[1]);
    var lo = rng.pick([100, 200, 300]), hi = lo + rng.pick([200, 300, 400]);
    var first = Math.floor(lo / L + 1) * L, sum = 0, cnt = 0;
    for (var v = first; v <= hi; v += L) { sum += v; cnt++; }
    if (cnt < 2) { lo = 100; hi = 500; first = Math.floor(lo / L + 1) * L; sum = 0; cnt = 0;
      for (var v2 = first; v2 <= hi; v2 += L) { sum += v2; cnt++; } }
    var stem = [lo + '보다 크고 ' + hi + '보다 작은 자연수 중에서 ' + pair[0] + josaNum(pair[0], '과', '와') + ' ' +
      pair[1] + '의 공배수를 모두 더하면 얼마입니까?'];
    return mcNum(rng, stem, [], sum, '', [sum + L, sum - L, sum + first, L * cnt],
      pair[0] + josaNum(pair[0], '과', '와') + ' ' + pair[1] + '의 최소공배수는 ' + L + '이므로 공배수는 ' + L +
      '의 배수입니다. ' + lo + '보다 크고 ' + hi + '보다 작은 수는 ' + first + '부터 ' + L + '씩 커지며 ' + cnt +
      '개이고, 그 합은 ' + sum + '입니다.',
      { num: sum, L: L, cnt: cnt, first: first });
  });

  /* 17. 수판에서 색칠한 수의 합 (5점) */
  def('g53hundredChart', function (rng) {
    var start = rng.int(2, 12), cnt = rng.int(6, 8);
    var marked = {}, list = [], sum = 0;
    for (var i = 0; i < cnt; i++) {
      var v = start + i * 11;
      marked[v] = 1; list.push(v); sum += v;
    }
    var stem = ['1부터 100까지의 수를 차례로 적은 표에서 그림과 같이 색칠한 수들의 합은 얼마입니까?'];
    return mcNum(rng, stem, fig(hundredChartFig(marked)), sum, '',
      [sum + 11, sum - 11, sum + cnt, list[cnt - 1] * cnt],
      '색칠한 수는 오른쪽으로 한 칸, 아래로 한 칸씩 움직인 자리이므로 수가 ' + list[0] + ', ' + list[1] +
      ', ' + list[2] + '처럼 11씩 커집니다. ' + list[0] + '부터 ' + list[cnt - 1] + '까지 ' + cnt +
      '개를 더하면 (' + list[0] + ' + ' + list[cnt - 1] + ') × ' + cnt + ' ÷ 2 = ' + sum + '입니다.',
      { num: sum, start: start, cnt: cnt, list: list });
  });

  /* 18. 둘레로 넓이 구하기 (5점) */
  def('g53areaFromPeri', function (rng) {
    var h = rng.int(4, 11), d = rng.int(2, 6), w = h + d;
    var P = 2 * (w + h), A = w * h;
    var stem = ['둘레가 ' + P + ' cm인 직사각형이 있습니다. 가로가 세로보다 ' + d +
      ' cm 길 때, 이 직사각형의 넓이는 몇 ㎠입니까?'];
    return mcNum(rng, stem, fig(rectFig('가로', '세로')), A, '㎠',
      [P * 2, A + d, A - d, w * w],
      '직사각형의 둘레는 (가로 + 세로) × 2이므로 가로 + 세로 = ' + P + ' ÷ 2 = ' + (w + h) + ' cm입니다. ' +
      '가로가 세로보다 ' + d + ' cm 길므로 세로 = (' + (w + h) + ' − ' + d + ') ÷ 2 = ' + h +
      ' cm, 가로 = ' + w + ' cm입니다. 넓이는 ' + w + ' × ' + h + ' = ' + A + ' ㎠입니다.',
      { num: A, w: w, h: h });
  });

  /* 19. 시계 바늘이 이루는 각 (5점) */
  def('g53clockAngle', function (rng) {
    var h = rng.int(1, 11), m = rng.pick([0, 10, 20, 30, 40, 50]);
    var hourA = (h % 12) * 30 + m * 0.5, minA = m * 6;
    var diff = Math.abs(hourA - minA);
    if (diff > 180) diff = 360 - diff;
    var ans = Math.round(diff);
    var stem = ['시계가 ' + h + '시 ' + m + '분을 가리킬 때, 긴 바늘과 짧은 바늘이 이루는 작은 각의 크기는 몇 도입니까?'];
    return mcNum(rng, stem, fig(Fig.clock(h, m)), ans, '도', [ans + 30, ans - 30, 180 - ans, h * 30],
      '긴 바늘은 1분에 6°씩 움직이므로 ' + m + '분이면 ' + (m * 6) + '°입니다. 짧은 바늘은 1시간에 30°씩 움직이므로 ' +
      h + '시 ' + m + '분이면 ' + h + ' × 30 + ' + m + ' × 0.5 = ' + hourA + '°입니다. 두 각의 차는 ' +
      Math.round(Math.abs(hourA - minA)) + '°이고, 180°보다 크면 360°에서 빼서 ' + ans + '°입니다.',
      { num: ans, h: h, m: m });
  });

  /* 20. 덧셈 복면산 (5점) */
  def('g53addCrypt', function (rng) {
    var SYM = ['가', '나', '다'];
    var found = null, guard = 0;
    while (guard++ < 300 && !found) {
      var A = rng.int(130, 860), B = rng.int(130, 860);
      var S = A + B;
      var sA = String(A), sB = String(B), sS = String(S);
      var spots = [];
      for (var i = 1; i < sA.length; i++) spots.push([0, i]);
      for (var j = 1; j < sB.length; j++) spots.push([1, j]);
      for (var k = 1; k < sS.length; k++) spots.push([2, k]);
      if (spots.length < 3) continue;
      var chosen = rng.shuffle(spots).slice(0, 3);
      var digits = chosen.map(function (sp) {
        return Number([sA, sB, sS][sp[0]].charAt(sp[1]));
      });
      var uq = {}; digits.forEach(function (d) { uq[d] = 1; });
      if (Object.keys(uq).length < 3) continue;
      var sols = 0, sol = null;
      for (var x = 0; x < 10; x++) {
        for (var y = 0; y < 10; y++) {
          if (y === x) continue;
          for (var z = 0; z < 10; z++) {
            if (z === x || z === y) continue;
            var mapv = [x, y, z], nums = [], ok = true;
            [[sA, 3], [sB, 3], [sS, 4]].forEach(function (pair, li) {
              var str = pair[0], out = '';
              for (var ci = 0; ci < str.length; ci++) {
                var hit = -1;
                for (var m2 = 0; m2 < 3; m2++) if (chosen[m2][0] === li && chosen[m2][1] === ci) hit = m2;
                out += hit >= 0 ? String(mapv[hit]) : str.charAt(ci);
              }
              nums.push(Number(out));
            });
            if (String(nums[0]).length !== sA.length || String(nums[1]).length !== sB.length) ok = false;
            if (String(nums[2]).length !== sS.length) ok = false;
            if (nums[0] + nums[1] !== nums[2]) ok = false;
            if (ok) { sols++; sol = [x, y, z]; }
          }
        }
      }
      if (sols === 1) found = { A: A, B: B, S: S, chosen: chosen, sol: sol };
    }
    if (!found) {
      found = { A: 286, B: 359, S: 645, chosen: [[0, 1], [1, 2], [2, 1]], sol: [4, 7, 3] };
    }
    function mask(str, li) {
      var out = '';
      for (var ci = 0; ci < str.length; ci++) {
        var hit = -1;
        for (var m2 = 0; m2 < 3; m2++) if (found.chosen[m2][0] === li && found.chosen[m2][1] === ci) hit = m2;
        out += hit >= 0 ? SYM[hit] : str.charAt(ci);
      }
      return out;
    }
    var rows = [{ t: mask(String(found.A), 0) }, { t: mask(String(found.B), 1), op: '+' },
      { t: '', rule: true }, { t: mask(String(found.S), 2) }];
    var ans = found.sol[0] + found.sol[1] + found.sol[2];
    var stem = ['다음 덧셈식에서 가, 나, 다는 서로 다른 숫자를 나타냅니다. 가 + 나 + 다의 값을 구하시오.'];
    return mcNum(rng, stem, fig(cipherGrid(rows)), ans, '',
      [ans + 1, ans - 1, ans + 2, found.sol[0] + found.sol[1]],
      '세로셈을 자리끼리 더해 봅니다. ' + found.A + ' + ' + found.B + ' = ' + found.S +
      '이므로 가 = ' + found.sol[0] + ', 나 = ' + found.sol[1] + ', 다 = ' + found.sol[2] +
      '이고, 가 + 나 + 다 = ' + ans + '입니다.',
      { num: ans, A: found.A, B: found.B, sol: found.sol, rows: rows });
  });

  /* 21. 자리 숫자의 합과 일의 자리 (6점) */
  def('g53digitSumMax', function (rng) {
    var S = rng.int(13, 21), u = rng.int(3, 9);
    var hi = Math.min(9, S - u);
    var tens = S - u - hi;
    if (tens < 0 || tens > 9) { S = 18; u = 5; hi = 9; tens = 4; }
    var ans = hi * 100 + tens * 10 + u;
    var stem = ['각 자리 숫자의 합이 ' + S + '이고 일의 자리 숫자가 ' + u + '인 세 자리 수 중에서 가장 큰 수를 구하시오.'];
    return mcNum(rng, stem, [], ans, '', [ans - 100, ans - 10, ans + 100, ans + 10],
      '가장 큰 세 자리 수가 되려면 백의 자리 숫자가 가장 커야 합니다. 백의 자리 숫자를 9로 하면 십의 자리는 ' +
      S + ' − ' + u + ' − 9 = ' + tens + '입니다. 따라서 가장 큰 수는 ' + ans + '입니다. (각 자리 숫자의 합 ' +
      (hi + tens + u) + ')',
      { num: ans, S: S, u: u });
  });

  /* 22. 4와 9의 배수가 되는 네 자리 수 (6점) */
  def('g53multipleDigitPuzzle', function (rng) {
    var head = rng.int(1, 8), tens = rng.int(0, 9);
    var best = -1, cnt = 0, list = [];
    for (var x = 0; x <= 9; x++) {
      for (var y = 0; y <= 9; y++) {
        var n = head * 1000 + x * 100 + tens * 10 + y;
        if (n % 36 === 0) { cnt++; list.push(n); if (n > best) best = n; }
      }
    }
    if (cnt < 1) { head = 3; tens = 7; best = 3672; cnt = 1; list = [3672]; }
    var stem = ['네 자리 수 ' + head + '□' + tens + '△가 4의 배수도 되고 9의 배수도 됩니다. 이 수 중에서 가장 큰 수를 구하시오.'];
    return mcNum(rng, stem, [], best, '', [best - 36, best + 36, best - 100, list[0]],
      '4의 배수는 끝 두 자리 수가 4의 배수이고, 9의 배수는 각 자리 숫자의 합이 9의 배수입니다. 두 조건을 모두 만족하는 수는 ' +
      list.join(', ') + '이고, 그중 가장 큰 수는 ' + best + '입니다.',
      { num: best, head: head, tens: tens, list: list });
  });

  /* 23. 곱과 최대공약수로 두 수의 합 구하기 (6점) */
  def('g53gcdLcmRelation', function (rng) {
    var g = rng.pick([6, 8, 9, 10, 12, 15]);
    var pair = rng.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 6], [5, 6]]);
    var a = g * pair[0], b = g * pair[1], prod = a * b;
    var P = pair[0] * pair[1];
    var best = null, cands = [];
    divisors(P).forEach(function (d) {
      if (gcd(d, P / d) !== 1) return;
      var s = g * (d + P / d);
      cands.push(s);
      if (best === null || s < best) best = s;
    });
    var stem = ['곱이 ' + comma(prod) + '이고 최대공약수가 ' + g + '인 두 자연수가 있습니다. 두 수의 합이 가장 작을 때, 그 합을 구하시오.'];
    return mcNum(rng, stem, [], best, '', [g * (1 + P), prod / g, g + P, best + g],
      '두 수의 최소공배수는 (두 수의 곱) ÷ (최대공약수) = ' + comma(prod) + ' ÷ ' + g + ' = ' + (prod / g) +
      '입니다. 두 수를 ' + g + ' × □, ' + g + ' × △라 하면 □와 △는 서로소이고 □ × △ = ' + P +
      '입니다. 짝을 지어 보면 ' + cands.join(', ') + ' 중 합이 가장 작은 것은 ' + best + '입니다.',
      { num: best, prod: prod, g: g, cands: cands });
  });

  /* 24. 직사각형에서 정사각형을 잘라낸 넓이 (6점) */
  def('g53cutArea', function (rng) {
    var w = rng.int(14, 22), h = rng.int(9, 15), s = rng.int(4, 8);
    if (s >= h) s = h - 3;
    if (s >= w) s = w - 3;
    var A = w * h - s * s;
    var stem = ['그림과 같이 가로 ' + w + ' cm, 세로 ' + h + ' cm인 직사각형 모양의 종이에서 한 변이 ' + s +
      ' cm인 정사각형을 잘라내었습니다. 남은 도형의 넓이는 몇 ㎠입니까?'];
    return mcNum(rng, stem, fig(lShapeFig(w, h, s, w + ' cm', h + ' cm', s + ' cm')), A, '㎠',
      [w * h + s * s, A + s * s, A - s, (w - s) * h],
      '처음 직사각형의 넓이는 ' + w + ' × ' + h + ' = ' + (w * h) + ' ㎠이고, 잘라낸 정사각형의 넓이는 ' +
      s + ' × ' + s + ' = ' + (s * s) + ' ㎠입니다. 남은 넓이는 ' + (w * h) + ' − ' + (s * s) + ' = ' + A + ' ㎠입니다.',
      { num: A, w: w, h: h, s: s });
  });

  /* 25. 수 배열표의 규칙 (6점) */
  def('g53arrayRule', function (rng) {
    var r0 = rng.int(3, 9), dr = rng.int(3, 6), dc = rng.int(2, 5);
    var grid = [];
    for (var i = 0; i < 4; i++) {
      grid.push([]);
      for (var j = 0; j < 4; j++) grid[i].push(r0 + i * dr + j * dc);
    }
    var blanks = {};
    blanks['3,3'] = 1;
    var ans = grid[3][3];
    var stem = ['다음 수 배열표에서 각 수는 바로 위의 수보다 ' + dr + ' 큰 수이고, 바로 왼쪽의 수보다 ' + dc +
      ' 큰 수입니다. 빈칸에 알맞은 수를 구하시오.'];
    return mcNum(rng, stem, fig(arrayFig(grid, blanks)), ans, '',
      [grid[2][3] + dr + dc, grid[3][2] + dc, ans - dc, grid[2][2] + dr],
      '빈칸은 바로 위의 수 ' + grid[2][3] + '보다 ' + dr + ' 큰 수이고, 바로 왼쪽의 수 ' + grid[3][2] +
      '보다 ' + dc + ' 큰 수입니다. ' + grid[2][3] + ' + ' + dr + ' = ' + ans + '이고 ' + grid[3][2] +
      ' + ' + dc + ' = ' + ans + ro(ans) + ' 같습니다.',
      { num: ans, grid: grid, dr: dr, dc: dc });
  });
  /* ================================================================
     6월 — 5학년 1학기 총정리(약분·통분, 분수 덧셈·뺄셈, 규칙, 다각형의 둘레와 넓이)
     ================================================================ */
  /* 정사각형과 직사각형을 나란히 */
  function twoShapeFig(a, w, h) {
    var W = 262, H = 158, pad = 16;
    var s1 = 58, y1 = H - pad - s1 - 14;
    var s = rect(pad, y1, s1, s1, 'fg-line');
    s += tx(pad + s1 / 2, H - pad, a + ' cm', 'fg-note', 'middle');
    var sc = Math.min(88 / w, 88 / h);
    var rw = w * sc, rh = h * sc, x2 = pad + s1 + 46, y2 = H - pad - rh - 14;
    s += rect(x2, y2, rw, rh, 'fg-line');
    s += tx(x2 + rw / 2, H - pad, w + ' cm', 'fg-note', 'middle');
    s += tx(x2 + rw + 6, y2 + rh / 2 + 4, h + ' cm', 'fg-note');
    return svg(W, H, s, 'fig-two');
  }
  /* 사다리꼴 */
  function trapezoidFig(top, bottom, h, labT, labB, labL, labR) {
    var W = 300, H = 168, pad = 34, y0 = 38;
    var sc = Math.min((W - 2 * pad) / bottom, (H - 2 * pad - 24) / h);
    var bt = bottom * sc, tp = top * sc;
    var xl = pad, x0 = pad + (bt - tp) / 2, yb = y0 + h * sc;
    var pts = [[x0, y0], [x0 + tp, y0], [xl + bt, yb], [xl, yb]];
    var s = poly(pts);
    s += tx(x0 + tp / 2, y0 - 10, labT, 'fg-note', 'middle');
    s += tx(xl + bt / 2, yb + 18, labB, 'fg-note', 'middle');
    s += tx(xl + 8, (y0 + yb) / 2 + 4, labL, 'fg-note');
    if (labR) s += tx(xl + bt - 8, (y0 + yb) / 2 + 4, labR, 'fg-note', 'end');
    return svg(W, H, s, 'fig-trap');
  }
  /* 가로로 겹쳐 붙인 직사각형 두 개 */
  function overlapRectsFig(A, B, s) {
    var W = 288, H = 154, pad = 22, top = 30;
    var total = 2 * A - s;
    var sc = Math.min((W - 2 * pad) / total, (H - 2 * pad - 22) / B);
    var rw = A * sc, rh = B * sc, x1 = pad, y1 = top;
    var st = rect(x1, y1, rw, rh, 'fg-line');
    st += rect(x1 + rw - s * sc, y1, rw, rh, 'fg-line');
    st += rect(x1 + rw - s * sc, y1, s * sc, rh, 'fg-fill-sq');
    st += tx(x1 + rw / 2, y1 + rh + 16, A + ' cm', 'fg-note', 'middle');
    st += tx(x1 + 7, y1 + rh / 2 + 4, B + ' cm', 'fg-note');
    st += tx(x1 + rw - s * sc / 2, y1 + rh / 2 + 4, s + ' cm', 'fg-note', 'middle');
    return svg(W, H, st, 'fig-overlap');
  }
  /* 가로를 늘린 직사각형 */
  function rectExtendFig(w, h, add) {
    var W = 286, H = 160, pad = 22, top = 30;
    var sc = Math.min((W - 2 * pad) / (w + add), (H - 2 * pad - 22) / h);
    var rw = w * sc, rh = h * sc, x = pad, y = top;
    var s = rect(x, y, rw, rh, 'fg-line');
    s += rect(x + rw, y, add * sc, rh, 'fg-dashbox');
    s += tx(x + rw / 2, y + rh + 16, w + ' cm', 'fg-note', 'middle');
    s += tx(x + rw + add * sc / 2, y + rh + 16, add + ' cm', 'fg-note', 'middle');
    s += tx(x + 7, y + rh / 2 + 4, h + ' cm', 'fg-note');
    return svg(W, H, s, 'fig-extend');
  }
  /* 평행사변형 (높이 점선) */
  function paraFig(base, h, side) {
    var W = 252, H = 152, pad = 20, top = 28;
    var sc = Math.min((W - 2 * pad - 34) / base, (H - 2 * pad - 20) / h);
    var bw = base * sc, hh = h * sc, off = Math.min(34, bw * 0.35);
    var x = pad + 22, y = top + 10;
    var pts = [[x, y + hh], [x + bw, y + hh], [x + bw + off, y], [x + off, y]];
    var s = poly(pts);
    s += line(x + off, y, x + off, y + hh, 'fg-dash2');
    s += line(x + off - 6, y + hh, x + off + 6, y + hh, 'fg-line');
    s += tx(x + bw / 2, y + hh + 20, base + ' cm', 'fg-note', 'middle');
    s += tx(x + off - 10, y + hh / 2, h + ' cm', 'fg-note', 'end');
    s += tx(x + bw + off + 6, y + hh / 2, side + ' cm', 'fg-note');
    return svg(W, H, s, 'fig-para');
  }
  /* 삼각형 (밑변·높이) */
  function triFig(base, h, labBase, labH) {
    var W = 236, H = 150, pad = 22, top = 26;
    var sc = Math.min((W - 2 * pad) / base, (H - 2 * pad - 18) / h);
    var bw = base * sc, hh = h * sc, x = pad + (W - 2 * pad - bw) / 2, y = top + hh;
    var s = poly([[x, y], [x + bw, y], [x + bw / 2, top]]);
    s += line(x + bw / 2, top, x + bw / 2, y, 'fg-dash2');
    s += tx(x + bw / 2, y + 17, labBase, 'fg-note', 'middle');
    s += tx(x + bw / 2 + 8, top + hh / 2, labH, 'fg-note');
    return svg(W, H, s, 'fig-tri2');
  }
  /* 평행사변형 안의 삼각형 (색칠) */
  function paraShadeFig(base, h) {
    var W = 252, H = 152, pad = 20, top = 28;
    var sc = Math.min((W - 2 * pad - 34) / base, (H - 2 * pad - 20) / h);
    var bw = base * sc, hh = h * sc, off = Math.min(34, bw * 0.35);
    var x = pad + 22, y = top + 10;
    var s = poly([[x, y + hh], [x + bw, y + hh], [x + bw + off, y], [x + off, y]]);
    s += '<polygon class="fg-fill" points="' + r1(x) + ',' + r1(y + hh) + ' ' + r1(x + bw) + ',' + r1(y + hh) +
      ' ' + r1(x + bw / 2 + off) + ',' + r1(y) + '"/>';
    s += poly([[x, y + hh], [x + bw, y + hh], [x + bw / 2 + off, y]], 'fg-line');
    s += tx(x + bw / 2, y + hh + 20, base + ' cm', 'fg-note', 'middle');
    s += tx(x + off - 10, y + hh / 2, h + ' cm', 'fg-note', 'end');
    return svg(W, H, s, 'fig-para-shade');
  }
  /* 1×1, 2×2, 3×3 점판 */
  function sqRowFig() {
    var W = 260, H = 110, pad = 12, gap = 24, u = 22, y = 26;
    var s = '', x = pad;
    [1, 2, 3].forEach(function (k, i) {
      var sz = k * u;
      for (var r = 0; r < k; r++) {
        for (var c = 0; c < k; c++) {
          s += circ(x + u / 2 + c * u, y + u / 2 + r * u, 4.2, 'fg-pip');
        }
      }
      s += tx(x + sz / 2, y + sz + 15, String(k * k), 'fg-note', 'middle');
      x += sz + gap;
    });
    return svg(W, H, s, 'fig-sqrow');
  }
  /* 1, 3, 6, 10 … 삼각형 모양으로 놓은 점 */
  function triDotsFig(k) {
    var u = 20, W = 240, H = 120, s = '', x0 = 14;
    for (var i = 1; i <= k; i++) {
      for (var j = 0; j < i; j++) {
        s += circ(x0 + j * u + (k - i) * u / 2, H - 16 - (k - i) * u * 0.78, 4, 'fg-pip');
      }
    }
    return svg(W, H, s, 'fig-tridots');
  }
  /* 위가 넓고 아래가 좁은 ‾자 모양 도형 */
  function compositeLFig(w1, h1, w2, h2) {
    var W = 250, H = 160, pad = 26;
    var sc = Math.min((W - 2 * pad) / w1, (H - 2 * pad - 16) / (h1 + h2));
    var a = w1 * sc, b = h1 * sc, c = w2 * sc, d = h2 * sc;
    var x = pad, y = 18;
    var pts = [[x, y], [x + a, y], [x + a, y + b], [x + c, y + b], [x + c, y + b + d], [x, y + b + d]];
    var s = poly(pts);
    s += line(x, y + b, x + c, y + b, 'fg-dash2');
    s += tx(x + a / 2, y - 6, w1 + ' cm', 'fg-note', 'middle');
    s += tx(x + a + 6, y + b / 2, h1 + ' cm', 'fg-note');
    s += tx(x + c / 2, y + b + d + 16, w2 + ' cm', 'fg-note', 'middle');
    s += tx(x - 8, y + b + d / 2, h2 + ' cm', 'fg-note', 'end');
    return svg(W, H, s, 'fig-comp');
  }

  /* 1. 세 분수 중 가장 큰 분수 (3점) */
  def('g56fracMax', function (rng) {
    var dens = [3, 4, 5, 6, 8, 10, 12], fr = null, guard = 0;
    while (guard++ < 200) {
      var ds = rng.shuffle(dens).slice(0, 3);
      fr = ds.map(function (d) { return [rng.int(1, d - 1), d]; });
      var vals = fr.map(function (f) { return f[0] / f[1]; });
      var uq = {};
      vals.forEach(function (v) { uq[v.toFixed(4)] = 1; });
      if (Object.keys(uq).length === 3) break;
    }
    var best = 0;
    for (var i = 1; i < 3; i++) {
      if (fr[i][0] / fr[i][1] > fr[best][0] / fr[best][1]) best = i;
    }
    var wrongs = fr.filter(function (f, idx) { return idx !== best; });
    var lc = lcm(lcm(fr[0][1], fr[1][1]), fr[2][1]);
    var stem = ['그림의 세 분수 중에서 가장 큰 분수를 구하시오.'];
    return fracMC(rng, {
      stem: stem, figs: fig(fracCardsFig(fr)),
      n: fr[best][0], d: fr[best][1],
      wrongs: wrongs.map(function (w) { return [w[0], w[1]]; }),
      expl: '세 분수를 분모의 최소공배수 ' + lc + ro(lc) + ' 통분하면 ' +
        fr.map(function (f) { return (f[0] * lc / f[1]) + '/' + lc; }).join(', ') +
        '입니다. 분자가 가장 큰 ' + fr[best][0] + '/' + fr[best][1] + '이 가장 큽니다.',
      meta: { fr: fr, best: best }
    });
  });

  /* 2. 약분과 분자·분모의 합 (3점) */
  def('g56reduceCond', function (rng) {
    var a = rng.int(1, 4), b = rng.int(a + 1, a + 4), k = rng.int(2, 6);
    var n = a * k, d = b * k, sum = n + d;
    var correct = [{ k: 'f', n: String(n), d: String(d) }];
    var wrongs = [
      [{ k: 'f', n: String(n + k), d: String(d) }],
      [{ k: 'f', n: String(n), d: String(d + k) }],
      [{ k: 'f', n: String(n + 1), d: String(d - 1) }],
      [{ k: 'f', n: String(d), d: String(n) }],
      [{ k: 'f', n: String(n - k), d: String(d - k) }]
    ];
    var stem = ['분모와 분자의 합이 ' + sum + '이고, 약분하면 ' + a + '/' + b + '인 분수를 구하시오.'];
    return mc(rng, {
      stem: stem, figs: [], correct: correct, wrongs: wrongs,
      expl: '약분하면 ' + a + '/' + b + '인 분수는 ' + a + ' : ' + b + '의 비로 나타낼 수 있으므로 ' +
        a + ' × □ / ' + b + ' × □ 꼴입니다. 분자와 분모의 합은 (' + a + ' + ' + b + ') × □ = ' + sum +
        '이므로 □ = ' + k + '이고, 구하는 분수는 ' + n + '/' + d + '입니다.',
      meta: { n: n, d: d, k: k }
    });
  });

  /* 3. 두 분수 사이에 있는 분수 (3점) */
  def('g56commonDenom', function (rng) {
    var L = rng.pick([12, 18, 20, 24]);
    var m = rng.int(3, L - 3);
    var lo = [m - 1, L], hi = [m + 1, L];
    function red(n, d) { var g = gcd(n, d); return [n / g, d / g]; }
    var l = red(lo[0], lo[1]), h = red(hi[0], hi[1]);
    var ans = red(m, L);
    if (l[0] === h[0] && l[1] === h[1]) { m = Math.floor(L / 2); lo = [m - 1, L]; hi = [m + 1, L]; l = red(lo[0], lo[1]); h = red(hi[0], hi[1]); ans = red(m, L); }
    var correct = [{ k: 'f', n: String(m), d: String(L) }];
    var wrongs = uniqTokens(correct[0], [
      [{ k: 'f', n: String(m - 2), d: String(L) }],
      [{ k: 'f', n: String(m + 2), d: String(L) }],
      [{ k: 'f', n: String(m), d: String(m + L) }],
      [{ k: 'f', n: String(lo[0]), d: String(L) }],
      [{ k: 'f', n: String(hi[0]), d: String(L) }]
    ], m, L);
    var stem = ['분모가 ' + L + '인 분수 중에서 ' + l[0] + '/' + l[1] + '보다 크고 ' + h[0] + '/' + h[1] +
      '보다 작은 분수를 구하시오.'];
    return mc(rng, {
      stem: stem, figs: [], correct: correct, wrongs: wrongs, meta: { m: m, L: L },
      expl: '두 분수를 분모가 ' + L + '인 분수로 나타내면 ' + lo[0] + '/' + L + josaNum(lo[0], '과', '와') + ' ' + hi[0] + '/' + L +
        '입니다. 그 사이에 있는 분모 ' + L + '인 분수는 ' + m + '/' + L + ' 하나입니다.'
    });
  });

  /* 4. 남은 양 구하기 (3점) */
  def('g56fracSubStory', function (rng) {
    var d1 = rng.pick([6, 8, 9, 10, 12]);
    var n1 = d1 - rng.int(1, Math.max(2, Math.floor(d1 / 3)));
    var d2 = rng.pick([2, 3, 4, 6]);
    var n2 = rng.int(1, d2 - 1);
    var L = lcm(d1, d2);
    var res = n1 * (L / d1) - n2 * (L / d2);
    if (res <= 0) { n1 = d1 - 1; n2 = 1; d2 = 2; L = lcm(d1, d2); res = n1 * (L / d1) - n2 * (L / d2); }
    var g = gcd(res, L);
    var sn = res / g, sd = L / g;
    var correct = Exam.fracTok(sn, sd).concat([{ k: 't', v: ' L' }]);
    var wrongs = uniqTokens(correct, [[sn + 1, sd], [sn, sd + 1], [sn + 2, sd], [res, L + 2], [sd, sn]]
      .map(function (w) {
        return Exam.fracTok(w[0], w[1]).concat([{ k: 't', v: ' L' }]);
      }), sn, sd, 'L');
    var stem = ['우유 ' + n1 + '/' + d1 + ' L 중에서 ' + n2 + '/' + d2 + ' L를 마셨습니다. 남은 우유는 몇 L입니까?'];
    return mc(rng, {
      stem: stem, figs: fig(stripFig(d1, n1, { label: n1 + '/' + d1 + ' L' })),
      correct: correct, wrongs: wrongs, meta: { sn: sn, sd: sd },
      expl: '분모의 최소공배수 ' + L + ro(L) + ' 통분하면 ' + (n1 * L / d1) + '/' + L + ' − ' + (n2 * L / d2) +
        '/' + L + ' = ' + res + '/' + L + '이고, 약분하면 ' + sn + '/' + sd + ' L입니다.'
    });
  });

  /* 5. 둘레가 같은 정사각형과 직사각형의 넓이 차 (3점) */
  def('g56periSame', function (rng) {
    var a = rng.int(5, 9), P = 4 * a;
    var b = rng.int(a + 1, a + 3), h = 2 * a - b;
    if (h < 1) { b = a + 1; h = 2 * a - b; }
    var A1 = a * a, A2 = b * h, diff = Math.abs(A1 - A2);
    var stem = ['둘레가 ' + P + ' cm인 정사각형과 둘레가 ' + P + ' cm인 직사각형이 있습니다. 직사각형의 가로가 ' +
      b + ' cm일 때, 두 도형의 넓이의 차는 몇 ㎠입니까?'];
    return mcNum(rng, stem, fig(twoShapeFig(a, b, h)), diff, '㎠',
      [A1 + A2, diff + a, diff - 1, a * b],
      '정사각형의 한 변은 ' + P + ' ÷ 4 = ' + a + ' cm이므로 넓이는 ' + a + ' × ' + a + ' = ' + A1 +
      ' ㎠입니다. 직사각형의 세로는 ' + P + ' ÷ 2 − ' + b + ' = ' + h + ' cm이므로 넓이는 ' + b + ' × ' + h +
      ' = ' + A2 + ' ㎠입니다. 차는 ' + diff + ' ㎠입니다.',
      { num: diff, a: a, b: b, h: h });
  });

  /* 6. 대응 관계 표 (4점) */
  def('g56ruleTable', function (rng) {
    var m = rng.int(2, 5), c = rng.int(1, 9), x0 = rng.int(6, 9);
    var rows = [];
    for (var x = 1; x <= 4; x++) rows.push([String(x), String(m * x + c)]);
    rows.push([String(x0), '?']);
    var ans = m * x0 + c;
    var stem = ['다음 표는 □와 △의 대응 관계를 나타낸 것입니다. □가 ' + x0 + '일 때 △는 얼마입니까?'];
    return mcNum(rng, stem, fig(tableFig(['□', '△'], rows)), ans, '',
      [ans + m, ans - m, m * x0, ans + c],
      '□가 1일 때 △는 ' + (m + c) + ', 2일 때 ' + (2 * m + c) + '이므로 △는 □ × ' + m + ' + ' + c +
      '입니다. □ ＝ ' + x0 + '이면 ' + x0 + ' × ' + m + ' + ' + c + ' = ' + ans + '입니다.',
      { num: ans, m: m, c: c });
  });

  /* 7. 두 분수 사이 분수들의 합 (4점) */
  def('g56fracRangeSum', function (rng) {
    var L = rng.pick([12, 18, 20, 24]);
    var a = rng.int(1, Math.floor(L / 2) - 2), b = a + 3;
    var sum = (a + 1) + (a + 2);
    var g = gcd(sum, L), sn = sum / g, sd = L / g;
    function red(n, d) { var gg = gcd(n, d); return [n / gg, d / gg]; }
    var lo = red(a, L), hi = red(b, L);
    var stem = ['분모가 ' + L + '인 분수 중에서 ' + lo[0] + '/' + lo[1] + '보다 크고 ' + hi[0] + '/' + hi[1] +
      '보다 작은 분수를 모두 더하면 얼마입니까?'];
    return fracMC(rng, {
      stem: stem, figs: [], n: sn, d: sd,
      wrongs: [[a + 3, L], [sum + 1, L], [sum, L + 1], [a + 1, L]],
      expl: '분모가 ' + L + '인 분수로 나타내면 ' + a + '/' + L + '보다 크고 ' + b + '/' + L +
        '보다 작은 분수는 ' + (a + 1) + '/' + L + ', ' + (a + 2) + '/' + L + '입니다. 합은 ' + sum + '/' + L +
        '이고 약분하면 ' + sn + '/' + sd + '입니다.',
      meta: { sn: sn, sd: sd }
    });
  });

  /* 8. 사다리꼴의 둘레에서 모르는 변 (4점) */
  def('g56quadPerimeter', function (rng) {
    var top = rng.int(6, 11), bot = top + rng.int(3, 7);
    var left = rng.int(4, 8), right = rng.int(5, 9);
    var P = top + bot + left + right;
    var stem = ['사다리꼴의 둘레가 ' + P + ' cm입니다. 윗변 ' + top + ' cm, 아랫변 ' + bot + ' cm, 한 변이 ' +
      left + ' cm일 때, 나머지 한 변의 길이는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(trapezoidFig(top, bot, Math.min(left, right), top + ' cm', bot + ' cm',
      left + ' cm', '? cm')), right, 'cm', [right + 2, right - 1, P - top - bot, top + bot],
      '사다리꼴의 둘레는 네 변의 길이의 합입니다. 나머지 한 변은 ' + P + ' − ' + top + ' − ' + bot +
      ' − ' + left + ' = ' + right + ' cm입니다.',
      { num: right, P: P });
  });

  /* 9. 겹쳐 붙인 직사각형의 넓이 (4점) */
  def('g56rectOverlap', function (rng) {
    var A = rng.int(9, 15), B = rng.int(5, 9), s = rng.int(2, Math.min(5, A - 2));
    var area = 2 * A * B - s * B;
    var stem = ['가로 ' + A + ' cm, 세로 ' + B + ' cm인 직사각형 모양의 종이 두 장을 그림과 같이 가로로 ' +
      s + ' cm 겹치게 이어 붙였습니다. 이어 붙인 도형의 넓이는 몇 ㎠입니까?'];
    return mcNum(rng, stem, fig(overlapRectsFig(A, B, s)), area, '㎠',
      [2 * A * B, area + s * B, area - s * B, A * B],
      '직사각형 두 장의 넓이는 ' + A * B + ' × 2 = ' + (2 * A * B) + ' ㎠입니다. 겹친 부분은 가로 ' + s +
      ' cm, 세로 ' + B + ' cm인 직사각형이므로 ' + s * B + ' ㎠입니다. 따라서 ' + (2 * A * B) + ' − ' +
      (s * B) + ' = ' + area + ' ㎠입니다.',
      { num: area, A: A, B: B, s: s });
  });

  /* 10. 가로를 늘렸을 때 늘어난 넓이 (4점) */
  def('g56cutStrip', function (rng) {
    var h = rng.int(5, 9), w = rng.int(8, 14), add = rng.int(2, 4);
    var A1 = w * h, A2 = (w + add) * h;
    var stem = ['넓이가 ' + A1 + ' ㎠인 직사각형이 있습니다. 이 직사각형의 가로를 ' + add +
      ' cm 늘였더니 넓이가 ' + A2 + ' ㎠가 되었습니다. 처음 직사각형의 세로는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(rectExtendFig(w, h, add)), h, 'cm', [h + 1, h - 1, add, A2 - A1],
      '늘어난 넓이는 ' + A2 + ' − ' + A1 + ' = ' + (A2 - A1) + ' ㎠입니다. 가로를 ' + add +
      ' cm 늘였으므로 늘어난 부분은 가로 ' + add + ' cm, 세로가 처음 세로인 직사각형입니다. 세로는 ' +
      (A2 - A1) + ' ÷ ' + add + ' = ' + h + ' cm입니다.',
      { num: h, A1: A1, A2: A2, add: add });
  });

  /* 11. 평행사변형의 넓이 (4점) */
  def('g56parallelogram', function (rng) {
    var base = rng.int(7, 14), h = rng.int(4, 9), side = h + rng.int(1, 4);
    var area = base * h;
    var stem = ['그림과 같은 평행사변형의 넓이는 몇 ㎠입니까?'];
    return mcNum(rng, stem, fig(paraFig(base, h, side)), area, '㎠',
      [base * side, area * 2, area + base, base + h],
      '평행사변형의 넓이는 (밑변) × (높이)입니다. 옆변의 길이 ' + side + ' cm는 높이가 아니므로 쓰지 않습니다. ' +
      base + ' × ' + h + ' = ' + area + ' ㎠입니다.',
      { num: area, base: base, h: h });
  });

  /* 12. 삼각형의 높이 역추론 (4점) */
  def('g56triArea', function (rng) {
    var base = rng.int(6, 14) * 2 / 2, h = 0, area = 0;
    base = rng.int(3, 7) * 2;
    h = rng.int(4, 10);
    area = base * h / 2;
    var stem = ['넓이가 ' + area + ' ㎠인 삼각형의 밑변이 ' + base + ' cm입니다. 이 삼각형의 높이는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(triFig(base, h, base + ' cm', '? cm')), h, 'cm',
      [h + 2, h - 1, area / base, area * 2],
      '삼각형의 넓이는 (밑변) × (높이) ÷ 2입니다. 높이 = 넓이 × 2 ÷ 밑변 = ' + area + ' × 2 ÷ ' + base +
      ' = ' + h + ' cm입니다.',
      { num: h, base: base, area: area });
  });

  /* 13. 사다리꼴의 넓이 (4점) */
  def('g56trapezoid', function (rng) {
    var top = rng.int(4, 9), bot = top + rng.int(3, 7), h = rng.int(4, 9);
    if ((top + bot) % 2 !== 0) bot += 1;
    var area = (top + bot) * h / 2;
    var stem = ['그림과 같은 사다리꼴의 넓이는 몇 ㎠입니까?'];
    return mcNum(rng, stem, fig(trapezoidFig(top, bot, h, top + ' cm', bot + ' cm', h + ' cm', '')),
      area, '㎠', [area * 2, top * bot, area + h, (top + bot) * h],
      '사다리꼴의 넓이는 (윗변 + 아랫변) × (높이) ÷ 2입니다. (' + top + ' + ' + bot + ') × ' + h +
      ' ÷ 2 = ' + area + ' ㎠입니다.',
      { num: area, top: top, bot: bot, h: h });
  });

  /* 14. 분수와 소수의 크기 차 (4점) */
  def('g56fracDecCompare', function (rng) {
    var d = rng.pick([4, 5, 8, 10, 20]), n = rng.int(1, d - 1);
    var dec = rng.pick([0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85]);
    var fv = n / d;
    var diff = Math.abs(fv - dec);
    if (diff < 0.001) { n = 3; d = 5; dec = 0.65; diff = Math.abs(0.6 - 0.65); }
    diff = Math.round(diff * 1000) / 1000;
    var stem = ['분수 ' + n + '/' + d + '와 소수 ' + dec + ' 중에서 큰 수에서 작은 수를 뺀 값은 얼마입니까?'];
    return Exam.mcDec(rng, {
      stem: stem, figs: [], value: diff,
      wrongs: [Math.round((fv + dec) * 100) / 100, diff + 0.1, Math.abs(diff - 0.1), Math.round(fv * 100) / 100],
      expl: n + '/' + d + ' = ' + (Math.round(fv * 1000) / 1000) + '이므로 두 수의 차는 ' +
        (Math.round(fv * 1000) / 1000) + ' − ' + dec + ' = ' + diff + '입니다.',
      meta: { num: diff, fv: fv }
    });
  });

  /* 15. 제곱수 규칙 (4점) */
  def('g56seqNth', function (rng) {
    var k = rng.int(3, 5);
    var ans = (k + 6) * (k + 6);
    var start = k;
    var shown = [];
    for (var i = 0; i < 6; i++) shown.push((start + i) * (start + i));
    var seq = [];
    for (var j = 1; j <= 6; j++) seq.push(j * j);
    var stem = ['그림과 같이 점을 늘어놓으면 1번째는 1개, 2번째는 4개, 3번째는 9개입니다. 이와 같은 규칙으로 늘어놓을 때 ' +
      (start + 5) + '번째에 놓이는 점은 모두 몇 개입니까?'];
    ans = (start + 5) * (start + 5);
    return mcNum(rng, stem, fig(sqRowFig()), ans, '개',
      [ans - (2 * (start + 5) - 1), ans + 2 * (start + 5) + 1, (start + 5) * 2, (start + 4) * (start + 4)],
      '점의 수는 차례로 1, 4, 9, 16, … 으로 한 변에 놓인 점의 수를 제곱한 수입니다. ' + (start + 5) +
      '번째는 한 변에 ' + (start + 5) + '개씩 ' + (start + 5) + '줄이므로 ' + (start + 5) + ' × ' +
      (start + 5) + ' = ' + ans + '개입니다.',
      { num: ans, k: start + 5 });
  });

  /* 16. 가장 큰 정사각형 타일의 개수 (5점) */
  def('g56tileCount', function (rng) {
    var pair = rng.pick([[48, 36], [60, 40], [72, 48], [56, 42], [84, 60], [90, 54], [64, 48]]);
    var a = pair[0], b = pair[1], g = gcd(a, b);
    var cnt = (a / g) * (b / g);
    var stem = ['가로 ' + a + ' cm, 세로 ' + b + ' cm인 직사각형을 크기가 같은 가장 큰 정사각형 타일로 빈틈없이 채우려고 합니다. ' +
      '필요한 타일은 모두 몇 장입니까?'];
    return mcNum(rng, stem, fig(rectFig(a + ' cm', b + ' cm')), cnt, '장',
      [cnt + 1, cnt - 1, a * b / g, g],
      '가장 큰 정사각형 타일의 한 변은 ' + a + josaNum(a, '과', '와') + ' ' + b + '의 최대공약수인 ' + g + ' cm입니다. 가로에 ' +
      (a / g) + '장, 세로에 ' + (b / g) + '장이 들어가므로 타일은 ' + (a / g) + ' × ' + (b / g) + ' = ' +
      cnt + '장 필요합니다.',
      { num: cnt, g: g });
  });

  /* 17. 가장 큰 분수와 가장 작은 분수의 차 (5점) */
  def('g56fracMinMax', function (rng) {
    var dens = [4, 6, 8, 9, 10, 12, 15], fr = null, guard = 0;
    while (guard++ < 200) {
      var ds = rng.shuffle(dens).slice(0, 3);
      fr = ds.map(function (d) { return [rng.int(1, d - 1), d]; });
      var uq = {};
      fr.forEach(function (f) { uq[(f[0] / f[1]).toFixed(4)] = 1; });
      if (Object.keys(uq).length === 3) break;
    }
    var ord = fr.slice().sort(function (x, y) { return x[0] / x[1] - y[0] / y[1]; });
    var lo = ord[0], hi = ord[2];
    var L = lcm(lcm(lo[1], hi[1]), 1);
    var num = hi[0] * (L / hi[1]) - lo[0] * (L / lo[1]);
    var g = gcd(num, L);
    var stem = ['세 분수 ' + fr.map(function (f) { return f[0] + '/' + f[1]; }).join(', ') +
      ' 중에서 가장 큰 분수에서 가장 작은 분수를 뺀 값을 구하시오.'];
    return fracMC(rng, {
      stem: stem, figs: fig(fracCardsFig(fr)), n: num / g, d: L / g,
      wrongs: [[num + 1, L], [num, L + 1], [hi[0], hi[1]], [lo[0], lo[1]]],
      expl: '분모의 공배수 ' + L + ro(L) + ' 통분하면 가장 큰 분수는 ' + (hi[0] * L / hi[1]) + '/' + L +
        ', 가장 작은 분수는 ' + (lo[0] * L / lo[1]) + '/' + L + '입니다. 차는 ' + num + '/' + L +
        '이고 약분하면 ' + (num / g) + '/' + (L / g) + '입니다.',
      meta: { fn: num / g, fd: L / g }
    });
  });

  /* 18. 분자와 분모의 차로 분수 찾기 (5점) */
  def('g56fracPuzzle', function (rng) {
    var a = rng.int(1, 3), b = a + rng.int(1, 3);
    var D = (b - a) * rng.int(2, 5);
    var k = D / (b - a);
    var n = a * k, d = b * k;
    var correct = [{ k: 'f', n: String(n), d: String(d) }];
    var stem = ['분모가 분자보다 ' + D + ' 큰 진분수가 있습니다. 이 분수를 약분하면 ' + a + '/' + b +
      '입니다. 처음 분수를 구하시오.'];
    return mc(rng, {
      stem: stem, figs: [], correct: correct,
      wrongs: uniqTokens(correct[0], [[{ k: 'f', n: String(n + 1), d: String(d + 1) }],
        [{ k: 'f', n: String(a * (k + 1)), d: String(b * (k + 1)) }],
        [{ k: 'f', n: String(d), d: String(n) }],
        [{ k: 'f', n: String(n - 1), d: String(d - 1) }]], n, d),
      expl: '약분하면 ' + a + '/' + b + '인 분수는 ' + a + ' × □ / ' + b + ' × □ 꼴입니다. 분모와 분자의 차는 (' +
        b + ' − ' + a + ') × □ = ' + D + '이므로 □ = ' + k + '입니다. 따라서 처음 분수는 ' + n + '/' + d + '입니다.',
      meta: { n: n, d: d }
    });
  });

  /* 19. 대응식을 거꾸로 (5점) */
  def('g56ruleEquation', function (rng) {
    var m = rng.int(3, 6), c = rng.int(2, 9);
    var x = rng.int(6, 12), y = m * x + c;
    var rows = [];
    for (var i = 1; i <= 3; i++) rows.push([String(i), String(m * i + c)]);
    rows.push(['?', String(y)]);
    var stem = ['표는 □와 △가 △ = □ × ' + m + ' + ' + c + '의 관계에 있을 때의 값을 나타낸 것입니다. ' +
      '△가 ' + y + '일 때 □는 얼마입니까?'];
    return mcNum(rng, stem, fig(tableFig(['□', '△'], rows)), x, '',
      [x + 1, x - 1, y - c, Math.floor(y / m)],
      '△ = □ × ' + m + ' + ' + c + '이므로 □ = (△ − ' + c + ') ÷ ' + m + '입니다. (' + y + ' − ' + c +
      ') ÷ ' + m + ' = ' + (y - c) + ' ÷ ' + m + ' = ' + x + '입니다.',
      { num: x, y: y, m: m, c: c });
  });

  /* 20. 둘레와 넓이로 가로 구하기 (5점) */
  def('g56periAreaPuzzle', function (rng) {
    var w = rng.int(7, 14), h = rng.int(3, w - 2);
    var P = 2 * (w + h), A = w * h;
    var stem = ['둘레가 ' + P + ' cm이고 넓이가 ' + A + ' ㎠인 직사각형이 있습니다. 이 직사각형의 가로는 몇 cm입니까? (가로가 세로보다 깁니다.)'];
    return mcNum(rng, stem, [], w, 'cm', [h, w + 1, w - 1, P - w],
      '가로 + 세로 = ' + P + ' ÷ 2 = ' + (w + h) + ' cm이고, 가로 × 세로 = ' + A + ' ㎠입니다. ' +
      '곱이 ' + A + '이고 합이 ' + (w + h) + '인 두 수를 찾으면 ' + w + josaNum(w, '과', '와') + ' ' + h + '이므로 가로는 ' +
      w + ' cm입니다.',
      { num: w, A: A, P: P });
  });

  /* 21. ‾자 도형의 넓이 (6점) */
  def('g56compoundArea', function (rng) {
    var w1 = rng.int(10, 16), h1 = rng.int(5, 9);
    var w2 = rng.int(4, 8), h2 = rng.int(4, 8);
    var A = w1 * h1 + w2 * h2;
    var stem = ['그림과 같은 모양의 도형의 넓이는 몇 ㎠입니까?'];
    return mcNum(rng, stem, fig(compositeLFig(w1, h1, w2, h2)), A, '㎠',
      [w1 * h1, w1 * (h1 + h2), A + w2 * h1, A - h2],
      '도형을 가로 ' + w1 + ' cm, 세로 ' + h1 + ' cm인 직사각형과 가로 ' + w2 + ' cm, 세로 ' + h2 +
      ' cm인 직사각형으로 나누어 더합니다. ' + w1 + ' × ' + h1 + ' + ' + w2 + ' × ' + h2 + ' = ' +
      A + ' ㎠입니다.',
      { num: A, w1: w1, h1: h1, w2: w2, h2: h2 });
  });

  /* 22. 두 분수 사이 분모가 18인 분수들의 합 (6점) */
  def('g56fracBetween', function (rng) {
    var d1 = rng.pick([3, 4, 6]), n1 = rng.int(1, d1 - 1);
    var d2 = rng.pick([6, 9, 12]), n2 = rng.int(1, d2 - 1);
    if (n1 / d1 >= n2 / d2) { var t = [n1, d1]; n1 = n2; d1 = d2; n2 = t[0]; d2 = t[1]; }
    var L = 18, lo = n1 * L / d1, hi = n2 * L / d2;
    var list = [];
    for (var m = 1; m < L; m++) {
      if (m > lo && m < hi) list.push(m);
    }
    if (!list.length) { n1 = 2; d1 = 3; n2 = 5; d2 = 6; lo = 12; hi = 15; list = [13, 14]; }
    var sum = list.reduce(function (a, b) { return a + b; }, 0);
    var g = gcd(sum, L);
    var stem = ['분모가 ' + L + '인 분수 중에서 ' + n1 + '/' + d1 + '보다 크고 ' + n2 + '/' + d2 +
      '보다 작은 분수를 모두 더하면 얼마입니까?'];
    return fracMC(rng, {
      stem: stem, figs: [], n: sum / g, d: L / g,
      wrongs: [[sum + 1, L], [sum, L + 1], [list[0], L], [sum - 2, L]],
      expl: '두 분수를 분모가 18인 분수로 나타내면 ' + lo + '/18과 ' + hi + '/18입니다. 그 사이의 분수는 ' +
        list.map(function (v) { return v + '/18'; }).join(', ') + '이고, 합은 ' + sum + '/18 = ' +
        (sum / g) + '/' + (L / g) + '입니다.',
      meta: { n: sum / g, d: L / g }
    });
  });

  /* 23. 삼각수 규칙 (6점) */
  def('g56seqSum', function (rng) {
    var k = rng.int(8, 14);
    var ans = k * (k + 1) / 2;
    var prev = (k - 1) * k / 2;
    var stem = ['수를 다음과 같이 늘어놓았습니다. 1, 3, 6, 10, 15, … 이와 같은 규칙으로 늘어놓을 때 ' + k +
      '번째 수는 얼마입니까?'];
    return mcNum(rng, stem, fig(triDotsFig(4)), ans, '',
      [ans - 1, ans + k, prev, k * k],
      '첫째 수는 1, 둘째 수는 1 + 2, 셋째 수는 1 + 2 + 3, … 이므로 ' + k + '번째 수는 1부터 ' + k +
      '까지의 합입니다. ' + k + ' × ' + (k + 1) + ' ÷ 2 = ' + ans + '입니다.',
      { num: ans, k: k });
  });

  /* 24. 평행사변형 안의 색칠한 삼각형 (6점) */
  def('g56shadedArea', function (rng) {
    var base = rng.int(8, 16), h = rng.int(5, 10);
    var para = base * h, ans = para / 2;
    var stem = ['그림과 같이 평행사변형 안에 색칠한 삼각형이 있습니다. 색칠한 삼각형의 넓이는 몇 ㎠입니까?'];
    return mcNum(rng, stem, fig(paraShadeFig(base, h)), ans, '㎠',
      [para, ans * 2, base + h, ans + base],
      '색칠한 삼각형은 평행사변형과 밑변이 같고 높이도 같습니다. 삼각형의 넓이는 (밑변) × (높이) ÷ 2이므로 ' +
      base + ' × ' + h + ' ÷ 2 = ' + ans + ' ㎠이고, 평행사변형의 넓이 ' + para + ' ㎠의 절반입니다.',
      { num: ans, base: base, h: h });
  });

  /* 25. 울타리로 밭을 만들 때 가장 넓은 넓이 (6점) */
  def('g56fenceMax', function (rng) {
    var P = rng.pick([24, 28, 32, 36, 40, 44]);
    var side = P / 4, ans = side * side;
    var alt = (side - 1) * (side + 1);
    var stem = ['길이가 ' + P + ' m인 울타리로 직사각형 모양의 밭을 만들려고 합니다. 가로와 세로가 자연수일 때, ' +
      '밭의 넓이가 가장 클 때의 넓이는 몇 ㎡입니까?'];
    return mcNum(rng, stem, fig(rectFig('가로', '세로')), ans, '㎡',
      [alt, ans - 1, P * P, ans + side],
      '직사각형의 둘레가 같을 때 넓이는 가로와 세로가 가까울수록 커집니다. 가로 + 세로 = ' + P + ' ÷ 2 = ' +
      (P / 2) + ' m이므로 가로와 세로가 같을 때, 곧 한 변이 ' + side + ' m인 정사각형일 때 넓이가 가장 큽니다. ' +
      side + ' × ' + side + ' = ' + ans + ' ㎡입니다.',
      { num: ans, P: P, side: side });
  });
  /* ================================================================
     9월 — 5학년 2학기 중반(수의 범위와 어림하기, 분수의 곱셈, 합동과 대칭)
     ================================================================ */
  /* 띠 여러 개를 이어 붙인 그림 */
  function stripRepFig(d, n, k, label) {
    var W = 276, H = 26 * k + 30, pad = 10, h = 20, w = (W - pad * 2) / d, s = '';
    for (var j = 0; j < k; j++) {
      var y = 14 + j * (h + 6);
      for (var i = 0; i < d; i++) s += rect(pad + i * w, y, w, h, i < n ? 'fg-fill-sq' : 'fg-cell');
      s += rect(pad, y, w * d, h, 'fg-line');
    }
    s += tx(W / 2, H - 6, label || ('한 묶음 = ' + n + '/' + d + ' m'), 'fg-note', 'middle');
    return svg(W, H, s, 'fig-strips');
  }
  /* 분수 × 분수의 넓이 모형 */
  function areaModelFig(d1, n1, d2, n2) {
    var S = Math.min(24, Math.floor(200 / Math.max(d1, d2)));
    var W = d1 * S + 86, H = d2 * S + 44, x0 = 62, y0 = 16, s = '';
    for (var r = 0; r < d2; r++) {
      for (var c = 0; c < d1; c++) {
        s += rect(x0 + c * S, y0 + r * S, S, S, (r < n2 && c < n1) ? 'fg-fill-sq' : 'fg-cell');
      }
    }
    s += rect(x0, y0, d1 * S, d2 * S, 'fg-line');
    s += tx(x0 + d1 * S / 2, y0 - 5, n1 + '/' + d1 + ' m', 'fg-note', 'middle');
    s += tx(x0 - 9, y0 + d2 * S / 2 + 4, n2 + '/' + d2 + ' m', 'fg-note', 'end');
    return svg(W, H, s, 'fig-area');
  }
  /* 격자 위 미니 도형 (합동 고르기) */
  function miniGridFig(cells, n) {
    var N = n || 4, S = 20, pad = 8, W = N * S + pad * 2, s = '';
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) s += rect(pad + c * S, pad + r * S, S, S, 'fg-cell');
    cells.forEach(function (rc) { s += rect(pad + rc[1] * S, pad + rc[0] * S, S, S, 'fg-fill-sq'); });
    return svg(W, W, s, 'fig-mini');
  }
  /* 대칭축이 있는 격자 도형 */
  function symGridFig(cells, axisCol, n, o) {
    o = o || {};
    n = n || 8;
    var S = o.cell || 24, pad = 12, W = n * S + pad * 2, H = n * S + pad * 2 + 16, s = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) s += rect(pad + c * S, pad + r * S, S, S, 'fg-cell');
    cells.forEach(function (rc) { s += rect(pad + rc[1] * S, pad + rc[0] * S, S, S, 'fg-fill-sq'); });
    if (axisCol !== null && axisCol !== undefined) {
      s += line(pad + axisCol * S, pad, pad + axisCol * S, pad + n * S, 'fg-dash2');
    }
    if (o.center) {
      s += circ(pad + (o.center[1] + 0.5) * S, pad + (o.center[0] + 0.5) * S, 3.4, 'fg-dot2');
      s += tx(pad + (o.center[1] + 0.5) * S + 6, pad + (o.center[0] + 0.5) * S - 6, 'O', 'fg-note');
    }
    s += tx(pad, H - 4, o.unit || '한 칸의 한 변 = 1 cm', 'fg-note');
    return svg(W, H, s, 'fig-symgrid');
  }
  /* 좌표 격자: 가로는 왼쪽부터 1, 세로는 아래부터 1 */
  function coordFig(n, pts, axisCol, center) {
    var S = 26, pad = 30, W = n * S + pad * 2 + 6, H = n * S + pad * 2, s = '';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) s += rect(pad + c * S, pad + r * S, S, S, 'fg-cell');
    }
    for (var i = 0; i < n; i++) {
      s += tx(pad + (i + 0.5) * S, pad + n * S + 16, String(i + 1), 'fg-tick', 'middle');
    }
    for (var rr = 0; rr < n; rr++) {
      s += tx(pad - 8, pad + (rr + 0.5) * S + 4, String(n - rr), 'fg-tick', 'end');
    }
    if (axisCol !== null && axisCol !== undefined) {
      s += line(pad + axisCol * S, pad, pad + axisCol * S, pad + n * S, 'fg-dash2');
    }
    (pts || []).forEach(function (p) {
      s += circ(pad + (p.c + 0.5) * S, pad + (p.r + 0.5) * S, 4, 'fg-dot2');
      s += tx(pad + (p.c + 0.5) * S + 7, pad + (p.r + 0.5) * S - 6, p.name, 'fg-note');
    });
    if (center) {
      s += circ(pad + (center.c + 0.5) * S, pad + (center.r + 0.5) * S, 3.4, 'fg-dot');
      s += tx(pad + (center.c + 0.5) * S + 7, pad + (center.r + 0.5) * S + 13, 'O', 'fg-note');
    }
    return svg(W, H, s, 'fig-coord');
  }
  /* 합동인 두 삼각형 */
  function twoTriFig(lab1, lab2) {
    var W = 284, H = 148, s = '';
    var A1 = [16, 116], B1 = [108, 116], C1 = [58, 36];
    s += poly([A1, B1, C1]);
    s += tx(A1[0] - 7, A1[1] + 13, lab1[0], 'fg-note');
    s += tx(B1[0] + 4, B1[1] + 13, lab1[1], 'fg-note');
    s += tx(C1[0], C1[1] - 7, lab1[2], 'fg-note', 'middle');
    var A2 = [160, 116], B2 = [252, 116], C2 = [206, 46];
    s += poly([A2, B2, C2]);
    s += tx(A2[0] - 7, A2[1] + 13, lab2[0], 'fg-note');
    s += tx(B2[0] + 4, B2[1] + 13, lab2[1], 'fg-note');
    s += tx(C2[0], C2[1] - 7, lab2[2], 'fg-note', 'middle');
    return svg(W, H, s, 'fig-2tri');
  }
  /* 등변사다리꼴의 각 (아래 두 각 표시, 위는 ?) */
  function symTrapAngleFig(base) {
    var W = 250, H = 156, pad = 26, top = 34;
    var tp = 92, bt = 168, hh = 78;
    var xl = pad, x0 = pad + (bt - tp) / 2, yb = top + hh;
    var s = poly([[x0, top], [x0 + tp, top], [xl + bt, yb], [xl, yb]]);
    s += line((xl + bt / 2) + 22, top, (xl + bt / 2) + 22, yb, 'fg-dash2');
    s += tx(x0 + 12, top + 16, '?', 'fg-angle', 'middle');
    s += tx(x0 + tp - 12, top + 16, '?', 'fg-angle', 'middle');
    s += tx(xl + 16, yb - 10, base + '°', 'fg-angle', 'middle');
    s += tx(xl + bt - 16, yb - 10, base + '°', 'fg-angle', 'middle');
    return svg(W, H, s, 'fig-trap-angle');
  }

  /* 좌표 보기: 정답과 겹치지 않는 오답 4개를 채운다 */
  function pickCoordWrong(correct, cands, n) {
    var out = [], seen = {};
    seen[String(correct)] = 1;
    function add(v) {
      var s = String(v);
      if (seen[s]) return;
      seen[s] = 1; out.push(s);
    }
    (cands || []).forEach(add);
    for (var x = 1; x <= n && out.length < 4; x++) {
      for (var y = 1; y <= n && out.length < 4; y++) add('(가로 ' + x + ', 세로 ' + y + ')');
    }
    return out.slice(0, 4);
  }

  /* 1. 반올림하여 정해진 수가 되는 범위 (3점) */
  def('g59roundRange', function (rng) {
    var place = rng.pick([10, 100]);
    var R = place === 10 ? rng.int(4, 9) * 10 : rng.int(12, 48) * 100;
    var lo = R - place / 2, hi = R + place / 2 - 1;
    var ans = hi;
    var stem = ['어떤 자연수를 ' + (place === 10 ? '십' : '백') + '의 자리에서 반올림하여 ' + comma(R) +
      '이 되었습니다. 이런 수 중에서 가장 큰 수를 구하시오.'];
    return mcNum(rng, stem, fig(numberLineFig(lo - place * 2, hi + place * 2,
      [{ v: lo, label: comma(lo) }, { v: hi, label: comma(hi) }],
      { step: place / 10, labelStep: place })), ans, '',
      [R, ans + 1, lo, R + place / 2],
      '반올림하여 ' + comma(R) + '이 되는 수는 ' + comma(lo) + '부터 ' + comma(hi) + '까지입니다. ' +
      '그 아래 자리 숫자가 5 이상이면 올리고 4 이하면 버리므로 ' + (place === 10 ? '십' : '백') +
      '의 자리 아래 숫자가 4인 수까지 ' + comma(R) + ro(R) + ' 어림됩니다. 가장 큰 수는 ' + comma(ans) + '입니다.',
      { num: ans, R: R, lo: lo, hi: hi });
  });

  /* 2. 올림하여 필요한 것의 수 (3점) */
  def('g59ceilDivide', function (rng) {
    var per = rng.pick([30, 40, 45, 50]), buses = rng.int(5, 12);
    var cnt = per * buses - rng.int(1, per - 1);
    var ans = Math.ceil(cnt / per);
    var stem = ['학생 ' + cnt + '명이 버스 한 대에 ' + per + '명씩 나누어 타고 소풍을 가려고 합니다. 버스는 적어도 몇 대 필요합니까?'];
    return mcNum(rng, stem, [], ans, '대', [ans - 1, ans + 1, Math.floor(cnt / per), cnt - per],
      cnt + ' ÷ ' + per + ' = ' + Math.floor(cnt / per) + ' … ' + (cnt % per) + '이므로 ' + per +
      '명씩 다 타고도 ' + (cnt % per) + '명이 남습니다. 남은 학생도 타야 하므로 버스는 ' +
      Math.floor(cnt / per) + '대보다 한 대 더 많은 ' + ans + '대 필요합니다.',
      { num: ans, cnt: cnt, per: per });
  });

  /* 3. 반올림하여 어림한 곱 (3점) */
  def('g59approxMul', function (rng) {
    var a = rng.int(280, 480), b = rng.int(14, 39);
    var ea = Math.round(a / 100) * 100, eb = Math.round(b / 10) * 10;
    var ans = ea * eb;
    var stem = [a + ' × ' + b + '를 어림하여 계산하려고 합니다. ' + a + josaNum(a, '은', '는') + ' 백의 자리에서, ' + b +
      josaNum(b, '은', '는') + ' 십의 자리에서 반올림하여 어림한 값은 얼마입니까?'];
    return mcNum(rng, stem, [], ans, '',
      [a * b, ea * b, a * eb, ea * (eb + 10)],
      a + '를 백의 자리에서 반올림하면 ' + ea + ', ' + b + '를 십의 자리에서 반올림하면 ' + eb +
      '입니다. 따라서 어림한 값은 ' + ea + ' × ' + eb + ' = ' + comma(ans) + '입니다.',
      { num: ans, ea: ea, eb: eb });
  });

  /* 4. 분수 × 자연수 (3점) */
  def('g59fracTimesWhole', function (rng) {
    var d = rng.pick([3, 4, 5, 6, 8]), n = rng.int(1, d - 1), k = rng.int(2, 5);
    var num = n * k;
    var stem = ['길이가 1 m인 끈을 똑같이 ' + d + ro(d) + ' 나눈 것 중 ' + n + '만큼이 한 묶음입니다. 이런 묶음 ' +
      k + '개를 이어 놓으면 길이는 몇 m입니까?'];
    return fracMC(rng, {
      stem: stem, figs: fig(stripRepFig(d, n, k)), n: num, d: d,
      wrongs: [[num + 1, d], [num, d + 1], [n, d * k], [n + k, d]],
      expl: '한 묶음은 ' + n + '/' + d + ' m이므로 ' + k + '개를 이으면 ' + n + '/' + d + ' × ' + k +
        ' = ' + num + '/' + d + ' m입니다.',
      meta: { nn: num, dd: d }
    });
  });

  /* 5. 분수 × 분수 (넓이 모형) (4점) */
  def('g59fracTimesFrac', function (rng) {
    var d1 = rng.pick([2, 3, 4, 5]), n1 = rng.int(1, d1 - 1);
    var d2 = rng.pick([2, 3, 4, 5]), n2 = rng.int(1, d2 - 1);
    var num = n1 * n2, den = d1 * d2;
    var stem = ['가로 ' + n1 + '/' + d1 + ' m, 세로 ' + n2 + '/' + d2 + ' m인 직사각형의 넓이는 몇 ㎡입니까?'];
    return fracMC(rng, {
      stem: stem, figs: fig(areaModelFig(d1, n1, d2, n2)), n: num, d: den,
      wrongs: [[num, d1 + d2], [n1 + n2, d1 + d2], [num + 1, den], [n1 * d2, d1 * n2]],
      expl: '넓이는 가로 × 세로이므로 ' + n1 + '/' + d1 + ' × ' + n2 + '/' + d2 + ' = ' + num + '/' + den +
        ' ㎡입니다. 그림에서 전체 ' + d1 + ' × ' + d2 + '칸 중 ' + num + '칸이 색칠되어 있습니다.',
      meta: { nn: num, dd: den }
    });
  });

  /* 6. 대분수 × 자연수 (겹친 부분) (4점) */
  def('g59mixedMul', function (rng) {
    var w = rng.int(1, 3), d = rng.pick([3, 4, 5]), n = rng.int(1, d - 1), k = rng.int(2, 4);
    var whole = (w * d + n) * k;
    var ovD = rng.pick([d, 2 * d]), ovN = 1;
    var num = whole * ovD - (k - 1) * ovN * d;
    var den = d * ovD;
    var stem = [w + ' ' + n + '/' + d + ' m인 리본 ' + k + '개를 이어 붙이는데 이웃한 리본끼리 ' + ovN + '/' + ovD +
      ' m씩 겹치게 하였습니다. 이어 붙인 리본의 길이는 몇 m입니까?'];
    var tok = Exam.fracTok(num, den);
    return mc(rng, {
      stem: stem, figs: [], correct: tok,
      wrongs: uniqTokens(tok, [Exam.fracTok(whole, d), Exam.fracTok(num + 1, den),
        Exam.fracTok(whole * ovD + ovN * d, den), Exam.fracTok(whole, d + 1)], num, den),
      expl: w + ' ' + n + '/' + d + ' m짜리 ' + k + '개를 그냥 이으면 ' + (w * d + n) + '/' + d + ' × ' + k +
        ' = ' + whole + '/' + d + ' m입니다. 리본 ' + k + '개를 이으면 겹치는 곳이 ' + (k - 1) + '군데이고 ' +
        '겹친 길이는 모두 ' + ovN + '/' + ovD + ' × ' + (k - 1) + ' m입니다. 따라서 ' + whole + '/' + d + ' − ' +
        (k - 1) + ' × ' + ovN + '/' + ovD + ' = ' + Exam.text(tok) + ' m입니다.',
      meta: { nn: num, dd: den }
    });
  });

  /* 7. 곱의 결과가 1보다 큰 식 (4점) */
  def('g59mulCompare', function (rng) {
    var pool = [[3, 4, 5, 6], [7, 8, 9, 10], [2, 3, 4, 5], [5, 6, 7, 8], [3, 5, 6, 7], [4, 5, 5, 6],
      [2, 5, 5, 8], [3, 4, 2, 3], [7, 9, 9, 10], [5, 8, 7, 9]];
    var smalls = rng.shuffle(pool).slice(0, 4);
    var big = rng.pick([[9, 8, 7, 6], [5, 4, 6, 5], [8, 7, 9, 8], [4, 3, 5, 4], [7, 5, 3, 2]]);
    function expr(p) {
      return [{ k: 'f', n: String(p[0]), d: String(p[1]) }, { k: 't', v: ' × ' },
        { k: 'f', n: String(p[2]), d: String(p[3]) }];
    }
    var correct = expr(big);
    var wrongs = smalls.map(expr);
    var stem = ['다음 중 곱의 결과가 1보다 큰 것은 어느 것입니까?'];
    return mc(rng, {
      stem: stem, figs: [], correct: correct, wrongs: wrongs, meta: { noShort: true },
      expl: '진분수끼리 곱하면 1보다 작습니다. ' + big[0] + '/' + big[1] + ' × ' + big[2] + '/' + big[3] +
        ' = ' + (big[0] * big[2]) + '/' + (big[1] * big[3]) + '으로 분자가 분모보다 크므로 1보다 큽니다.'
    });
  });

  /* 8. 전체의 몇 분의 몇 (4점) */
  def('g59fracOfFraction', function (rng) {
    var d1 = rng.pick([3, 4, 5]), n1 = rng.int(1, d1 - 1);
    var d2 = rng.pick([2, 3, 4, 5]), n2 = rng.int(1, d2 - 1);
    var num = n1 * n2, den = d1 * d2;
    var stem = ['어떤 마을 사람들의 ' + n1 + '/' + d1 + josaNum(n1, '은', '는') + ' 어른이고, 어른의 ' + n2 + '/' + d2 +
      josaNum(n2, '은', '는') + ' 남자입니다. 마을 사람 전체의 몇 분의 몇이 남자입니까?'];
    return fracMC(rng, {
      stem: stem, figs: fig(stripRepFig(d1, n1, 1, '전체의 ' + n1 + '/' + d1)), n: num, d: den,
      wrongs: [[n1 + n2, d1 + d2], [num, d1 + d2], [num + 1, den], [n1, d1 * d2]],
      expl: '전체의 ' + n1 + '/' + d1 + '의 ' + n2 + '/' + d2 + '이므로 ' + n1 + '/' + d1 + ' × ' + n2 +
        '/' + d2 + ' = ' + num + '/' + den + '입니다.',
      meta: { nn: num, dd: den }
    });
  });

  /* 9. 곱이 자연수가 되는 가장 작은 수 (4점) */
  def('g59fracMulWhole', function (rng) {
    var pairs = [[3, 8], [5, 9], [7, 10], [3, 10], [5, 12], [7, 12], [11, 15], [3, 4], [5, 6], [7, 8]];
    var pr = rng.pick(pairs), n = pr[0], d = pr[1];
    var ans = d;
    var stem = ['분수 ' + n + '/' + d + '에 자연수 □를 곱한 값이 자연수가 되게 하는 가장 작은 자연수 □는 얼마입니까?'];
    return mcNum(rng, stem, [], ans, '', [ans + 1, ans - 1, n, ans * 2],
      n + '/' + d + ' × □ = ' + n + ' × □ / ' + d + '입니다. 이것이 자연수가 되려면 ' + d + '가 ' +
      n + ' × □를 나누어떨어지게 해야 합니다. ' + n + josaNum(n, '과', '와') + ' ' + d + josaNum(d, '은', '는') + ' 서로소이므로 □는 ' + d +
      '의 배수여야 하고, 가장 작은 수는 ' + ans + '입니다. (' + n + '/' + d + ' × ' + ans + ' = ' + n + ')',
      { num: ans, n: n, d: d });
  });

  /* 10. 시간의 분수 (4점) */
  def('g59minuteFraction', function (rng) {
    var d1 = rng.pick([2, 3, 4]), n1 = 1, d2 = rng.pick([2, 3, 4, 5]), n2 = 1;
    n1 = rng.int(1, d1 - 1); n2 = rng.int(1, d2 - 1);
    var mins = 60 * n1 * n2 / (d1 * d2);
    if (mins !== Math.round(mins)) { n1 = 2; d1 = 3; n2 = 3; d2 = 4; mins = 30; }
    var stem = ['1시간의 ' + n1 + '/' + d1 + '의 ' + n2 + '/' + d2 + josaNum(n2, '은', '는') + ' 몇 분입니까?'];
    return mcNum(rng, stem, [], mins, '분', [mins + 10, mins - 10, mins * 2, 60 - mins],
      '1시간은 60분입니다. 60 × ' + n1 + '/' + d1 + ' = ' + (60 * n1 / d1) + '분이고, 그 ' + n2 + '/' + d2 +
      '는 ' + (60 * n1 / d1) + ' × ' + n2 + '/' + d2 + ' = ' + mins + '분입니다.',
      { num: mins });
  });

  /* 11. 이어지는 분수의 곱 (4점) */
  def('g59fracChain', function (rng) {
    var k = rng.int(4, 7);
    var parts = [];
    for (var i = 1; i <= k; i++) parts.push(i + '/' + (i + 1));
    var stem = [parts.join(' × ') + '의 값을 구하시오.'];
    return fracMC(rng, {
      stem: stem, figs: [], n: 1, d: k + 1,
      wrongs: [[1, k], [1, k + 2], [k, k + 1], [2, k + 1]],
      expl: '앞 분수의 분모와 뒤 분수의 분자가 차례로 약분됩니다. ' + k + '개를 곱하면 맨 앞의 분자 1과 ' +
        '맨 뒤의 분모 ' + (k + 1) + '만 남으므로 1/' + (k + 1) + '입니다.',
      meta: { nn: 1, dd: k + 1 }
    });
  });

  /* 12. 합동인 도형 찾기 (4점) */
  function normShape(cells, n) {
    var forms = [], cur = cells.map(function (rc) { return [rc[0], rc[1]]; });
    for (var t = 0; t < 4; t++) {
      var rot = cur.map(function (rc) { return [rc[1], n - 1 - rc[0]]; });
      forms.push(rot.map(function (rc) { return rc[0] + ',' + rc[1]; }).sort().join(';'));
      forms.push(rot.map(function (rc) { return rc[0] + ',' + (n - 1 - rc[1]); }).sort().join(';'));
      cur = rot;
    }
    forms.sort();
    return forms[0];
  }
  function mutateShape(cells, n, rng) {
    var g = 0;
    while (g++ < 60) {
      var cand = cells.map(function (rc) { return [rc[0], rc[1]]; });
      var i = rng.int(0, cand.length - 1);
      var d = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      var nr = cand[i][0] + d[0], nc = cand[i][1] + d[1];
      if (nr < 0 || nc < 0 || nr >= n || nc >= n) continue;
      var used = {};
      cand.forEach(function (rc, k) { if (k !== i) used[rc[0] + ',' + rc[1]] = 1; });
      if (used[nr + ',' + nc]) continue;
      cand[i] = [nr, nc];
      return cand;
    }
    return null;
  }
  def('g59congruent', function (rng) {
    var base = null, guard = 0;
    while (guard++ < 100) {
      base = [[rng.int(1, 2), rng.int(1, 2)]];
      var set = {}; set[base[0][0] + ',' + base[0][1]] = 1;
      var g2 = 0;
      while (base.length < 4 && g2++ < 80) {
        var b2 = base[rng.int(0, base.length - 1)];
        var dd = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
        var nr = b2[0] + dd[0], nc = b2[1] + dd[1];
        if (nr < 0 || nc < 0 || nr > 3 || nc > 3 || set[nr + ',' + nc]) continue;
        set[nr + ',' + nc] = 1; base.push([nr, nc]);
      }
      if (base.length === 4) break;
    }
    var kinds = [
      function (c) { return [c[1], 3 - c[0]]; },
      function (c) { return [3 - c[0], 3 - c[1]]; },
      function (c) { return [3 - c[1], c[0]]; },
      function (c) { return [c[0], 3 - c[1]]; },
      function (c) { return [3 - c[0], c[1]]; }
    ];
    var variant = base.map(kinds[rng.int(0, 4)]);
    var nk = normShape(base, 4), wrongs = [], seen = {}, g3 = 0;
    function pushShape(cells) {
      var key = normShape(cells, 4);
      if (key === nk || seen[key]) return;
      seen[key] = 1;
      wrongs.push({ svg: miniGridFig(cells) });
    }
    while (wrongs.length < 4 && g3++ < 300) {
      var mut = mutateShape(base, 4, rng);
      if (mut) pushShape(mut);
    }
    var poolShapes = [
      [[0, 0], [0, 1], [1, 0], [1, 1]],
      [[0, 0], [0, 1], [0, 2], [1, 0]],
      [[0, 0], [1, 0], [2, 0], [3, 0]],
      [[0, 0], [0, 1], [0, 2], [1, 2]],
      [[0, 0], [1, 0], [1, 1], [2, 1]],
      [[0, 0], [0, 1], [1, 1], [1, 2]],
      [[0, 0], [0, 1], [0, 2], [1, 1]],
      [[1, 0], [0, 1], [1, 1], [2, 1]]
    ];
    poolShapes.forEach(pushShape);
    var stem = ['다음 중에서 도형 ㄱ과 합동인 것을 고르시오.'];
    return mc(rng, {
      stem: stem, figs: fig(miniGridFig(base)), correct: { svg: miniGridFig(variant) }, wrongs: wrongs,
      expl: '합동인 도형은 모양과 크기가 같아서 돌리거나 뒤집으면 겹쳐집니다. 정사각형 4개로 만든 모양 중에서 ' +
        '칸을 옮기지 않고 돌리거나 뒤집어 ㄱ과 겹쳐지는 것이 ㄱ과 합동입니다.',
      meta: { base: base, variant: variant }
    });
  });

  /* 13. 합동인 삼각형의 대응하는 변 (4점) */
  def('g59congruentAngle', function (rng) {
    var s1 = rng.int(5, 8), s2 = rng.int(6, 9), s3 = rng.int(4, 7);
    if (s1 === s2) s2 = s1 + 1;
    if (s3 === s1 || s3 === s2) s3 = s1 + 2;
    var idx = rng.int(0, 2);
    var names1 = ['ㄱ', 'ㄴ', 'ㄷ'], names2 = ['ㄹ', 'ㅁ', 'ㅂ'];
    var sides = [[s1, 'ㄱㄴ'], [s2, 'ㄴㄷ'], [s3, 'ㄷㄱ']];
    var ansSide = ['ㄹㅁ', 'ㅁㅂ', 'ㅂㄹ'][idx];
    var ans = [s1, s2, s3][idx];
    var stem = ['삼각형 ㄱㄴㄷ과 삼각형 ㄹㅁㅂ은 서로 합동입니다. ' + sides[0][1] + ' = ' + s1 + ' cm, ' +
      sides[1][1] + ' = ' + s2 + ' cm, ' + sides[2][1] + ' = ' + s3 + ' cm일 때, ' + ansSide +
      '의 길이는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(twoTriFig(names1, names2)), ans, 'cm',
      [s1, s2, s3, ans + 2, ans + 4, ans - 2].filter(function (v) { return v !== ans && v > 0; }),
      '합동인 두 삼각형에서 꼭짓점은 ㄱ↔ㄹ, ㄴ↔ㅁ, ㄷ↔ㅂ이 차례로 대응합니다. 따라서 ' + ansSide + '은 ' +
      sides[idx][1] + '과 대응하므로 ' + ans + ' cm입니다.',
      { num: ans });
  });

  /* 14. 정다각형의 대칭축 수 (4점) */
  def('g59symAxes', function (rng) {
    var n = rng.pick([3, 4, 5, 6, 8, 10, 12]);
    var name = n === 3 ? '삼' : n === 4 ? '사' : n === 5 ? '오' : n === 6 ? '육' : n === 8 ? '팔' : n === 10 ? '십' : '십이';
    var stem = ['그림과 같은 정' + name + '각형의 대칭축은 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(Fig.polygon(n, {})), n, '개',
      [n + 1, n - 1, n + 2, n * 2],
      '정다각형은 꼭짓점과 마주 보는 변의 가운데를 잇는 선, 또는 마주 보는 두 꼭짓점을 잇는 선이 대칭축입니다. ' +
      '정' + name + '각형은 꼭짓점의 수만큼 대칭축이 있어 모두 ' + n + '개입니다.',
      { num: n, n: n });
  });

  /* 15. 선대칭이동한 점의 자리 (4점) */
  def('g59symPoint', function (rng) {
    var n = 8, ax = 4;
    var c = rng.int(1, 2), r = rng.int(1, 6);
    var mc2 = 2 * ax - 1 - c;
    var ans = '(가로 ' + (mc2 + 1) + ', 세로 ' + (n - r) + ')';
    var stem = ['그림에서 점 ㄱ을 세로 점선을 대칭축으로 하여 대칭이동한 점은 점 ㄴ입니다. 점 ㄴ의 위치를 ' +
      '(가로, 세로)로 나타내시오.'];
    var pts = [{ c: c, r: r, name: 'ㄱ' }, { c: mc2, r: r, name: 'ㄴ' }];
    return mc(rng, {
      stem: stem, figs: fig(coordFig(n, pts, ax, null)), correct: ans,
      wrongs: pickCoordWrong(ans, ['(가로 ' + (c + 1) + ', 세로 ' + (n - r) + ')',
        '(가로 ' + (mc2 + 1) + ', 세로 ' + (n - r - 1) + ')',
        '(가로 ' + (ax - c + 1) + ', 세로 ' + (n - r) + ')',
        '(가로 ' + (mc2 + 2) + ', 세로 ' + (n - r) + ')'], n),
      meta: { noShort: true },
      expl: '대칭축에서 점 ㄱ까지는 ' + (ax - 1 - c) + '칸 떨어져 있습니다. 대칭축의 반대쪽에 같은 거리만큼 떨어진 곳에 ' +
        '점 ㄴ이 있으므로 가로는 ' + (mc2 + 1) + ', 세로는 그대로 ' + (n - r) + '입니다.'
    });
  });

  /* 16. 점대칭이동한 점의 자리 (4점) */
  def('g59pointSym', function (rng) {
    var n = 8, oc = 3, orr = 4;
    var c = rng.int(0, 2), r = rng.int(2, 3);
    var c2 = 2 * oc - c, r2 = 2 * orr - r;
    var ans = '(가로 ' + (c2 + 1) + ', 세로 ' + (n - r2) + ')';
    var stem = ['그림에서 점 ㄱ을 점 O에 대하여 점대칭이동한 점은 점 ㄴ입니다. 점 ㄴ의 위치를 (가로, 세로)로 나타내시오.'];
    var pts = [{ c: c, r: r, name: 'ㄱ' }, { c: c2, r: r2, name: 'ㄴ' }];
    return mc(rng, {
      stem: stem, figs: fig(coordFig(n, pts, null, { c: oc, r: orr })), correct: ans,
      wrongs: pickCoordWrong(ans, ['(가로 ' + (c2 + 1) + ', 세로 ' + (n - r2 + 1) + ')',
        '(가로 ' + (c + 1) + ', 세로 ' + (n - r2) + ')',
        '(가로 ' + (oc + 1) + ', 세로 ' + (n - orr) + ')',
        '(가로 ' + (c2 + 2) + ', 세로 ' + (n - r2) + ')'], n),
      meta: { noShort: true },
      expl: '점대칭이동하면 점 O가 두 점을 잇는 선분의 가운데가 됩니다. 가로는 ' + (oc + 1) + ' × 2 − ' +
        (c + 1) + ' = ' + (c2 + 1) + ', 세로는 ' + (n - orr) + ' × 2 − ' + (n - r) + ' = ' + (n - r2) +
        '입니다.'
    });
  });

  /* 17. 선대칭 도형의 각 (4점) */
  def('g59symAngle', function (rng) {
    var base = rng.int(60, 80);
    var top = 180 - base;
    var stem = ['그림과 같은 선대칭 도형에서 각 가의 크기는 몇 도입니까?'];
    return mcNum(rng, stem, fig(symTrapAngleFig(base)), top, '도',
      [base, 180 - base * 2, base * 2, 360 - base],
      '선대칭 도형에서 대칭축의 양쪽은 서로 겹쳐지므로 아랫변의 두 각은 모두 ' + base + '°입니다. ' +
      '사각형의 네 각의 합은 360°이고 윗변의 두 각도 서로 같으므로 각 가 = (360 − ' + base + ' × 2) ÷ 2 = ' +
      top + '°입니다.',
      { num: top, base: base });
  });

  /* 18. 선대칭 도형의 둘레 (5점) */
  def('g59symPerimeter', function (rng) {
    var top = rng.int(5, 9), bot = top + rng.int(4, 9), leg = rng.int(5, 9);
    var P = top + bot + 2 * leg;
    var stem = ['그림과 같은 선대칭 도형의 둘레는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(trapezoidFig(top, bot, leg, top + ' cm', bot + ' cm', leg + ' cm', leg + ' cm')),
      P, 'cm', [top + bot + leg, P + leg, P - leg, top + bot + 2 * leg + 2],
      '선대칭 도형이므로 양쪽 두 변의 길이가 같습니다. 둘레는 ' + top + ' + ' + bot + ' + ' + leg + ' × 2 = ' +
      P + ' cm입니다.',
      { num: P, top: top, bot: bot, leg: leg });
  });

  /* 19. 선대칭 도형의 넓이 (5점) */
  def('g59symArea', function (rng) {
    var n = 8, ax = 4, cells = [], half = rng.int(5, 9), guard = 0;
    while (cells.length < half && guard++ < 200) {
      var r = rng.int(1, 6), c = rng.int(0, 3);
      var dup = false;
      cells.forEach(function (x) { if (x[0] === r && x[1] === c) dup = true; });
      if (!dup) cells.push([r, c]);
    }
    var area = cells.length * 2;
    var stem = ['그림의 색칠한 부분은 대칭축의 한쪽 부분입니다. 이 도형을 대칭축을 따라 접었을 때 겹쳐지는 부분 없이 ' +
      '만들어지는 선대칭 도형의 넓이는 몇 ㎠입니까? (한 칸의 한 변은 1 cm입니다.)'];
    return mcNum(rng, stem, fig(symGridFig(cells, ax, n)), area, '㎠',
      [cells.length, area + 2, area - 2, cells.length + 2],
      '대칭축의 한쪽에 색칠한 칸은 ' + cells.length + '칸입니다. 선대칭 도형은 대칭축의 양쪽 모양이 같으므로 ' +
      '전체 넓이는 ' + cells.length + ' × 2 = ' + area + ' ㎠입니다.',
      { num: area, half: cells.length });
  });

  /* 20. 대칭축 수로 정다각형 알아내기 (5점) */
  def('g59regularSym', function (rng) {
    var n = rng.pick([3, 4, 5, 6, 8, 9, 10, 12]);
    var inner = 180 * (n - 2) / n;
    var stem = ['어떤 정다각형의 대칭축은 모두 ' + n + '개입니다. 이 정다각형의 한 내각의 크기는 몇 도입니까?'];
    return mcNum(rng, stem, fig(Fig.polygon(n, {})), inner, '도',
      [360 / n, inner + 10, inner - 10, 180 - 360 / n],
      '정다각형은 꼭짓점의 수와 대칭축의 수가 같으므로 대칭축이 ' + n + '개인 정다각형은 정' + n +
      '각형입니다. 한 내각은 180 × (' + n + ' − 2) ÷ ' + n + ' = ' + inner + '°입니다.',
      { num: inner, n: n });
  });

  /* 21. 선대칭도 되고 점대칭도 되는 도형 (5점) */
  def('g59bothSym', function (rng) {
    var correct = rng.pick(['정사각형', '직사각형', '마름모']);
    var wrongs = ['정삼각형', '정오각형', '이등변삼각형', '평행사변형'];
    var stem = ['다음 중에서 선대칭도 되고 점대칭도 되는 도형은 어느 것입니까?'];
    return mc(rng, {
      stem: stem, figs: [], correct: correct, wrongs: wrongs,
      meta: { noShort: true },
      expl: correct + '은 대칭축이 있고, 한 점을 중심으로 180° 돌렸을 때 처음 도형과 겹쳐지므로 선대칭도 되고 ' +
        '점대칭도 됩니다. 정삼각형과 이등변삼각형은 점대칭이 아니고, 평행사변형은 대칭축이 없습니다.'
    });
  });

  /* 22. 반올림한 두 수의 합과 실제 합의 차 (5점) */
  def('g59roundSum', function (rng) {
    var a = rng.int(120, 480), b = rng.int(120, 480);
    var ea = Math.round(a / 10) * 10, eb = Math.round(b / 10) * 10;
    var est = ea + eb, real = a + b;
    var diff = Math.abs(est - real);
    if (diff === 0) { a = a + 3; ea = Math.round(a / 10) * 10; est = ea + eb; real = a + b; diff = Math.abs(est - real); }
    var stem = ['두 수 ' + a + josaNum(a, '과', '와') + ' ' + b + '를 각각 십의 자리에서 반올림하여 더한 값과 실제로 더한 값의 차는 얼마입니까?'];
    return mcNum(rng, stem, [], diff, '', [diff + 10, Math.max(1, diff - 5), est, 10 - diff],
      a + '를 십의 자리에서 반올림하면 ' + ea + ', ' + b + '를 십의 자리에서 반올림하면 ' + eb +
      '이므로 어림한 합은 ' + est + '입니다. 실제 합은 ' + real + '이고 두 값의 차는 ' + diff + '입니다.',
      { num: diff, ea: ea, eb: eb });
  });

  /* 23. 대칭이동한 도형과 겹치는 칸 (6점) */
  def('g59symOverlap', function (rng) {
    var n = 8, ax = 4, cells = [], guard = 0;
    var want = rng.int(4, 7);
    while (cells.length < want && guard++ < 200) {
      var r = rng.int(0, 6), c = rng.int(0, 6), dup = false;
      cells.forEach(function (x) { if (x[0] === r && x[1] === c) dup = true; });
      if (!dup) cells.push([r, c]);
    }
    var set = {};
    cells.forEach(function (rc) { set[rc[0] + ',' + rc[1]] = 1; });
    var ov = 0;
    cells.forEach(function (rc) {
      var mm = [rc[0], 2 * ax - 1 - rc[1]];
      if (set[mm[0] + ',' + mm[1]]) ov++;
    });
    if (ov < 1) {
      cells = [[1, 2], [1, 3], [2, 2], [2, 3], [3, 3]];
      set = {}; cells.forEach(function (rc) { set[rc[0] + ',' + rc[1]] = 1; });
      ov = 0;
      cells.forEach(function (rc) {
        var mm = [rc[0], 2 * ax - 1 - rc[1]];
        if (set[mm[0] + ',' + mm[1]]) ov++;
      });
    }
    var stem = ['그림의 도형을 세로 점선을 대칭축으로 하여 대칭이동하였습니다. 처음 도형과 대칭이동한 도형이 ' +
      '겹치는 칸은 모두 몇 칸입니까?'];
    return mcNum(rng, stem, fig(symGridFig(cells, ax, n)), ov, '칸',
      [cells.length, ov + 1, Math.max(1, ov - 1), cells.length * 2],
      '대칭축에서 같은 거리만큼 떨어진 자리끼리 겹칩니다. 칸을 하나씩 옮겨 보면 겹치는 칸은 ' + ov + '칸입니다.',
      { num: ov, cells: cells });
  });

  /* 24. 곱이 어떤 범위에 있는 자연수의 개수 (6점) */
  def('g59mulInequality', function (rng) {
    var d = rng.pick([3, 4, 5, 6]), n = rng.int(1, d - 1);
    var cnt = 0;
    for (var x = 1; x <= 30; x++) {
      var v = n * x / d;
      if (v > 1 && v < 2) cnt++;
    }
    if (cnt < 1) { d = 3; n = 2; cnt = 0; for (var x2 = 1; x2 <= 30; x2++) { var v2 = n * x2 / d; if (v2 > 1 && v2 < 2) cnt++; } }
    var stem = [n + '/' + d + ' × □의 값이 1보다 크고 2보다 작게 하는 자연수 □는 모두 몇 개입니까?'];
    return mcNum(rng, stem, [], cnt, '개', [cnt + 1, cnt - 1, cnt + 2, 2],
      n + '/' + d + ' × □ = ' + n + ' × □ / ' + d + '입니다. 1보다 크려면 ' + n + ' × □ > ' + d +
      '이고, 2보다 작으려면 ' + n + ' × □ < ' + (2 * d) + '입니다. 이 사이에 있는 ' + n + '의 배수는 ' +
      cnt + '개입니다.',
      { num: cnt, n: n, d: d });
  });

  /* 25. 잘못 계산한 식 찾기 (6점) */
  def('g59findError', function (rng) {
    var picks = rng.shuffle([[2, 3, 3, 4], [3, 5, 5, 6], [1, 3, 3, 5], [2, 5, 5, 8], [4, 5, 5, 7],
      [3, 4, 2, 5], [5, 6, 3, 4], [1, 4, 4, 7], [2, 3, 4, 5], [3, 7, 2, 3]]).slice(0, 5);
    var wrongIdx = rng.int(0, 4);
    var correct = null, wrongs = [];
    picks.forEach(function (p, i) {
      var num = p[0] * p[2], den = p[1] * p[3], g = gcd(num, den);
      var rn = num / g, rd = den / g;
      var shownN = rn, shownD = rd;
      if (i === wrongIdx) {
        shownN = rn + 1;
        if (shownN === rd) shownN = rn - 1;
      }
      var tok = [{ k: 'f', n: String(p[0]), d: String(p[1]) }, { k: 't', v: ' × ' },
        { k: 'f', n: String(p[2]), d: String(p[3]) }, { k: 't', v: ' = ' },
        { k: 'f', n: String(shownN), d: String(shownD) }];
      if (i === wrongIdx) correct = tok; else wrongs.push(tok);
    });
    var stem = ['다음 계산 중에서 잘못 계산한 것은 어느 것입니까?'];
    return mc(rng, {
      stem: stem, figs: [], correct: correct, wrongs: wrongs, meta: { noShort: true },
      expl: '분수끼리 곱할 때는 분자끼리, 분모끼리 곱하고 약분합니다. 잘못 계산한 식은 약분한 결과의 분자나 분모가 ' +
        '맞지 않습니다. 나머지 네 식은 모두 바르게 계산되었습니다.'
    });
  });
  /* ================================================================
     12월 — 5학년 2학기 총정리(소수의 곱셈, 직육면체, 평균과 가능성, 경우의 수)
     ================================================================ */
  /* 소수 세로셈 */
  function vertDecFig(rows) {
    var W = 132, H = rows.length * 26 + 14, s = '', y = 20;
    rows.forEach(function (r) {
      if (r.rule) { s += line(16, y - 10, W - 16, y - 10, 'fg-rule'); y += 26; return; }
      s += tx(W - 18, y + 2, r.t, 'fg-cipher', 'end');
      if (r.op) s += tx(18, y + 2, r.op, 'fg-note', 'middle');
      y += 26;
    });
    return svg(W, H, s, 'fig-decvert');
  }
  /* 직육면체 전개도 (십자 모양) */
  function netBoxFig(labels, equal) {
    var cw = equal ? 34 : 40, ch = equal ? 34 : 30, pad = 14;
    var W = cw * 4 + pad * 2, H = ch * 3 + pad * 2, s = '';
    var pos = [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]];
    pos.forEach(function (p, i) {
      var x = pad + p[0] * cw, y = pad + p[1] * ch;
      s += rect(x, y, cw, ch, 'fg-cell');
      s += tx(x + cw / 2, y + ch / 2 + 4, labels[i], 'fg-note', 'middle');
    });
    return svg(W, H, s, 'fig-net');
  }
  /* 주머니 속 공 */
  function bagFig(colors) {
    var W = 250, H = 132, pad = 16, s = '';
    s += '<path class="fg-line" d="M' + 24 + ',' + 30 + ' Q12,' + 118 + ' 60,' + 118 + ' L' + 190 +
      ',' + 118 + ' Q238,' + 118 + ' 226,' + 30 + ' Q125,8 24,30 Z"/>';
    var order = [];
    Object.keys(colors).forEach(function (k) {
      for (var i = 0; i < colors[k]; i++) order.push(k);
    });
    var per = Math.min(10, order.length);
    order.forEach(function (k, i) {
      var col = i % 7, row = Math.floor(i / 7);
      var cx = 52 + col * 26, cy = 48 + row * 24;
      var cls = k === 'red' ? 'fg-dot2' : (k === 'blue' ? 'fg-dot' : 'fg-pip');
      s += '<circle class="' + cls + '" cx="' + cx + '" cy="' + cy + '" r="8"/>';
    });
    return svg(W, H, s, 'fig-bag');
  }
  /* 길찾기 격자 */
  function pathFig(cols, rows) {
    var S = 40, pad = 26, W = (cols - 1) * S + pad * 2, H = (rows - 1) * S + pad * 2 + 16, s = '';
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = pad + c * S, y = H - pad - r * S - 16;
        s += circ(x, y, 3.4, 'fg-dot2');
        if (r < rows - 1) s += line(x, y, x, y - S, 'fg-line');
        if (c < cols - 1) s += line(x, y, x + S, y, 'fg-line');
      }
    }
    s += tx(pad, H - 6, 'A', 'fg-note', 'middle');
    s += tx(pad + (cols - 1) * S, H - 6, 'B', 'fg-note', 'middle');
    return svg(W, H, s, 'fig-path');
  }
  /* 평균선이 있는 막대 */
  function meanBarFig(labels, values, mean) {
    var W = 300, L = 34, R = 12, T = 20, B = 28, H = 160;
    var maxV = Math.max.apply(null, values.concat([mean, 1])) + 2;
    var ph = H - T - B, pw = W - L - R;
    var s = '';
    for (var v = 0; v <= maxV; v += Math.ceil(maxV / 6)) {
      var y = T + ph - (v / maxV) * ph;
      s += line(L, y, W - R, y, 'fg-grid');
      s += tx(L - 4, y + 4, String(v), 'fg-tick', 'end');
    }
    var n = labels.length, slot = pw / n, bw = Math.min(30, slot * 0.55);
    for (var i = 0; i < n; i++) {
      var cx = L + slot * i + slot / 2, bh = (values[i] / maxV) * ph;
      s += rect(cx - bw / 2, T + ph - bh, bw, bh, 'fg-bar');
      s += tx(cx, H - 10, labels[i], 'fg-lab', 'middle');
      s += tx(cx, T + ph - bh - 4, String(values[i]), 'fg-tick', 'middle');
    }
    var my = T + ph - (mean / maxV) * ph;
    s += line(L, my, W - R, my, 'fg-dash2');
    s += tx(W - R, my - 5, '평균 ' + mean, 'fg-unit', 'end');
    return svg(W, H, s, 'fig-meanbar');
  }

  /* 쌓기나무 (한 줄로 쌓은 모양) */
  function stackFig(cols) {
    var u = 22, d = 10, pad = 18, n = cols.length;
    var maxH = Math.max.apply(null, cols);
    var W = n * u + d + pad * 2;
    var H = maxH * u + d + 30;
    var base = H - 16;
    var s = '';
    for (var i = 0; i < n; i++) {
      var x = pad + i * u;
      for (var h = 0; h < cols[i]; h++) {
        var y = base - h * u;
        s += '<polygon class="fg-cell" points="' + r1(x) + ',' + r1(y - u) + ' ' + r1(x + u) + ',' +
          r1(y - u) + ' ' + r1(x + u + d) + ',' + r1(y - u - d) + ' ' + r1(x + d) + ',' + r1(y - u - d) + '"/>';
        s += '<polygon class="fg-cell" points="' + r1(x + u) + ',' + r1(y - u) + ' ' + r1(x + u + d) + ',' +
          r1(y - u - d) + ' ' + r1(x + u + d) + ',' + r1(y - d) + ' ' + r1(x + u) + ',' + r1(y) + '"/>';
        s += rect(x, y - u, u, u, 'fg-cell');
      }
    }
    return svg(W, H, s, 'fig-stack');
  }

  /* 정육면체 (모서리 길이가 같은 입체) */
  function cubeFig(lab) {
    var u = 62, d = 22, pad = 22;
    var W = u + d + pad * 2, H = u + d + pad * 2 + 12;
    var x = pad + 4, y = H - pad - 12;
    var s = '';
    s += '<polygon class="fg-cell" points="' + r1(x) + ',' + r1(y - u) + ' ' + r1(x + u) + ',' + r1(y - u) +
      ' ' + r1(x + u + d) + ',' + r1(y - u - d) + ' ' + r1(x + d) + ',' + r1(y - u - d) + '"/>';
    s += '<polygon class="fg-cell" points="' + r1(x + u) + ',' + r1(y - u) + ' ' + r1(x + u + d) + ',' +
      r1(y - u - d) + ' ' + r1(x + u + d) + ',' + r1(y - d) + ' ' + r1(x + u) + ',' + r1(y) + '"/>';
    s += rect(x, y - u, u, u, 'fg-cell');
    if (lab) s += tx(x + u / 2, H - 4, lab, 'fg-note', 'middle');
    return svg(W, H, s, 'fig-cube');
  }

  /* 1. 소수를 곱했을 때의 범위 (3점) */
  def('g512decRange', function (rng) {
    var k = 0, P = 0, list = [], guard = 0;
    while (guard++ < 200) {
      k = rng.pick([3, 4, 5, 6, 7]);
      P = rng.int(3, 9);
      list = [];
      for (var n = 1; n <= 99; n++) {
        var x = n / 10;
        if (x > P / k && x < (P + 1) / k) list.push(x);
      }
      if (list.length >= 2 && list.length <= 5) break;
    }
    if (!list.length) { k = 4; P = 6; list = [1.6, 1.7]; }
    var stem = ['어떤 소수를 ' + k + '배 했더니 ' + P + '보다 크고 ' + (P + 1) +
      '보다 작은 수가 되었습니다. 이런 소수 중에서 소수 첫째 자리까지 있는 소수는 모두 몇 개입니까?'];
    return mcNum(rng, stem, [], list.length, '개', [list.length + 1, list.length - 1, list.length + 2, k],
      P + '보다 크고 ' + (P + 1) + '보다 작은 수를 ' + k + '로 나누면 ' + (Math.round(P / k * 100) / 100) +
      '보다 크고 ' + (Math.round((P + 1) / k * 100) / 100) + '보다 작습니다. 이 범위에서 소수 첫째 자리까지 있는 소수는 ' +
      list.join(', ') + '로 모두 ' + list.length + '개입니다.',
      { num: list.length, k: k, P: P });
  });

  /* 2. 소수 곱셈 역산 (3점) */
  def('g512decPlace', function (rng) {
    var d = rng.int(2, 9), k = rng.int(2, 9);
    var ans = k / 10;
    var prod = Math.round(ans * d * 100) / 100;
    var stem = ['□ × ' + d + ' = ' + prod + '일 때, □ 안에 알맞은 소수를 구하시오.'];
    return Exam.mcDec(rng, {
      stem: stem, figs: [], value: ans,
      wrongs: [Math.round(ans * 10 * 10) / 100, Math.round(ans / 10 * 1000) / 1000, ans + 0.1, ans + 1],
      expl: '□ = ' + prod + ' ÷ ' + d + '입니다. ' + prod + '를 ' + d + ro(d) + ' 나누면 ' + ans + '입니다.',
      meta: { num: ans }
    });
  });

  /* 3. 곱의 결과가 처음 수보다 큰 식 (3점) */
  def('g512decCompare', function (rng) {
    var base = rng.int(2, 9) / 10;
    var correctT = [{ k: 't', v: String(base) }, { k: 't', v: ' × ' }, { k: 't', v: '1.4' }];
    var wrongs = [
      [{ k: 't', v: String(base) }, { k: 't', v: ' × ' }, { k: 't', v: '0.9' }],
      [{ k: 't', v: String(base) }, { k: 't', v: ' × ' }, { k: 't', v: '1' }],
      [{ k: 't', v: String(base) }, { k: 't', v: ' × ' }, { k: 't', v: '0.6' }],
      [{ k: 't', v: String(base) }, { k: 't', v: ' × ' }, { k: 't', v: '0.75' }]
    ];
    var stem = ['다음 중 곱의 결과가 ' + base + '보다 큰 것은 어느 것입니까?'];
    return mc(rng, {
      stem: stem, figs: [], correct: correctT, wrongs: wrongs, meta: { noShort: true },
      expl: '1보다 큰 수를 곱하면 결과는 처음 수보다 커지고, 1보다 작은 수를 곱하면 결과는 처음 수보다 작아집니다. ' +
        '1.4는 1보다 크므로 ' + base + ' × 1.4의 결과가 ' + base + '보다 큽니다.'
    });
  });

  /* 4. 소수 곱으로 넓이 구하기 (4점) */
  def('g512decArea', function (rng) {
    var w = rng.int(15, 45) / 10, h = rng.int(12, 35) / 10;
    var ans = Math.round(w * h * 100) / 100;
    var stem = ['가로 ' + w + ' m, 세로 ' + h + ' m인 직사각형 모양의 화단의 넓이는 몇 ㎡입니까?'];
    return Exam.mcDec(rng, {
      stem: stem, figs: fig(rectFig(w + ' m', h + ' m')), value: ans,
      wrongs: [Math.round(w * h * 10) / 10, Math.round((w + h) * 100) / 100, ans + 0.1, Math.round(ans * 10)],
      expl: '직사각형의 넓이는 가로 × 세로이므로 ' + w + ' × ' + h + ' = ' + ans + ' ㎡입니다. 소수 두 자리 수의 곱이므로 ' +
        '소수점 아래 두 자리까지 나타냅니다.',
      meta: { num: ans }
    });
  });

  /* 5. 소수 곱셈식의 □ (4점) */
  def('g512decCrypt', function (rng) {
    var t = rng.int(11, 29), k = rng.int(2, 6);
    if (t % 10 === 0) t += 1;
    var a = t / 10, prod = Math.round(a * k * 100) / 100;
    var aStr = a.toFixed(1), pStr = String(prod);
    var hideInA = rng.int(0, 1) === 1;
    var shownA = aStr, shownP = pStr, ans = 0;
    if (hideInA) {
      var parts = aStr.split('.');
      var dgt = Number(parts[1]);
      ans = dgt;
      shownA = parts[0] + '.□';
    } else {
      var idx = pStr.length - 1;
      for (var i = pStr.length - 1; i >= 0; i--) { if (pStr.charAt(i) !== '.') { idx = i; break; } }
      ans = Number(pStr.charAt(idx));
      shownP = pStr.slice(0, idx) + '□' + pStr.slice(idx + 1);
    }
    var rows = [{ t: shownA }, { t: String(k), op: '×' }, { t: '', rule: true }, { t: shownP }];
    var stem = ['다음 곱셈식에서 □ 안에 알맞은 숫자를 구하시오.'];
    return mcNum(rng, stem, fig(vertDecFig(rows)), ans, '',
      [ans + 1, ans - 1, (ans + 2) % 10, k],
      a + ' × ' + k + ' = ' + prod + '이므로 □에 알맞은 숫자는 ' + ans + '입니다.',
      { num: ans, a: a, k: k, prod: prod });
  });

  /* 6. 소수의 배로 어떤 수 구하기 (4점) */
  def('g512decReverse', function (rng) {
    var ans = rng.int(12, 48) / 10, k = rng.int(2, 5) / 10 + 1;
    k = Math.round(k * 10) / 10;
    var prod = Math.round(ans * k * 100) / 100;
    var stem = ['어떤 소수의 ' + k + '배가 ' + prod + '입니다. 어떤 소수는 얼마입니까?'];
    return Exam.mcDec(rng, {
      stem: stem, figs: [], value: ans,
      wrongs: [Math.round(prod * k * 100) / 100, ans + 1, Math.round(ans / 10 * 100) / 100, ans + 0.1],
      expl: '어떤 소수 = ' + prod + ' ÷ ' + k + ' = ' + ans + '입니다.',
      meta: { num: ans }
    });
  });

  /* 7. 모서리 길이의 합으로 높이 (4점) */
  def('g512edgeSum', function (rng) {
    var a = rng.int(5, 9), b = rng.int(3, 6), h = rng.int(2, 5);
    var sum = 4 * (a + b + h);
    var stem = ['직육면체의 모든 모서리의 길이의 합이 ' + sum + ' cm입니다. 가로가 ' + a + ' cm, 세로가 ' +
      b + ' cm일 때, 높이는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(Fig.box(110, 70, 40, { labels: [a + ' cm', '?', b + ' cm'] })), h, 'cm',
      [h + 1, h - 1, a + b, sum - a - b],
      '직육면체에는 가로, 세로, 높이가 각각 4개씩 있으므로 (가로 + 세로 + 높이) × 4 = ' + sum +
      '입니다. 가로 + 세로 + 높이 = ' + (a + b + h) + '이므로 높이 = ' + (a + b + h) + ' − ' + a + ' − ' + b +
      ' = ' + h + ' cm입니다.',
      { num: h, sum: sum });
  });

  /* 8. 정육면체 모서리 합으로 한 면의 넓이 (4점) */
  def('g512cubeFace', function (rng) {
    var a = rng.int(3, 9);
    var sum = 12 * a, area = a * a;
    var stem = ['정육면체의 모든 모서리의 길이의 합이 ' + sum + ' cm입니다. 이 정육면체의 한 면의 넓이는 몇 ㎠입니까?'];
    return mcNum(rng, stem, fig(cubeFig('? cm')), area, '㎠',
      [a * 2, sum / 4, area + a, a * a * 6],
      '정육면체는 길이가 같은 모서리가 12개이므로 한 모서리는 ' + sum + ' ÷ 12 = ' + a + ' cm입니다. ' +
      '한 면은 한 변이 ' + a + ' cm인 정사각형이므로 넓이는 ' + a + ' × ' + a + ' = ' + area + ' ㎠입니다.',
      { num: area, a: a });
  });

  /* 9. 전개도로 만드는 입체 (4점) */
  def('g512netSolid', function (rng) {
    var equal = rng.int(0, 1) === 1;
    var label = equal ? ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ'] : ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ'];
    var stem = ['그림과 같은 전개도를 접어 만든 입체는 무엇입니까?'];
    var correct = equal ? '정육면체' : '직육면체';
    return mc(rng, {
      stem: stem, figs: fig(netBoxFig(label, equal)), correct: correct,
      wrongs: ['사각뿔', '삼각기둥', '원기둥', '삼각뿔'],
      meta: { noShort: true },
      expl: '전개도는 길이가 같은 네 면이 나란히 있고 위아래에 한 면씩 있는 모양입니다. 네 면의 길이가 모두 같으면 ' +
        '정육면체, 가로와 세로가 다르면 직육면체가 됩니다.'
    });
  });

  /* 10. 전개도에서 마주 보는 면 (4점) */
  def('g512netOpposite', function (rng) {
    var labels = ['ㅁ', 'ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅂ'];
    var pairs = [[1, 3], [2, 4], [0, 5]];
    var pr = pairs[rng.int(0, 2)];
    var ask = pr[rng.int(0, 1)], other = ask === pr[0] ? pr[1] : pr[0];
    var stem = ['그림과 같은 전개도를 접어 직육면체를 만들 때, 면 ' + labels[ask] + '과 마주 보는 면은 어느 것입니까?'];
    var wrongs = [0, 1, 2, 3, 4, 5].filter(function (i) { return i !== ask && i !== other; })
      .map(function (i) { return labels[i]; });
    return mc(rng, {
      stem: stem, figs: fig(netBoxFig(labels, false)), correct: labels[other], wrongs: wrongs,
      meta: { noShort: true },
      expl: '전개도를 접으면 나란히 붙어 있는 네 면이 옆면이 되어 서로 둘러쌉니다. 한 줄에 놓인 네 면 중에서 ' +
        '한 면을 사이에 두고 떨어진 두 면이 마주 보므로 ' + labels[ask] + '과 마주 보는 면은 ' + labels[other] + '입니다.'
    });
  });

  /* 11. 직육면체의 겉넓이 (4점) */
  def('g512surfaceArea', function (rng) {
    var a = rng.int(3, 8), b = rng.int(2, 6), c = rng.int(2, 5);
    var area = 2 * (a * b + b * c + a * c);
    var stem = ['가로 ' + a + ' cm, 세로 ' + b + ' cm, 높이 ' + c + ' cm인 직육면체의 겉넓이는 몇 ㎠입니까?'];
    return mcNum(rng, stem, fig(Fig.box(104, 64, 38, { labels: [a + ' cm', c + ' cm', b + ' cm'] })), area, '㎠',
      [a * b * c, a * b + b * c + a * c, area + 2, 2 * (a + b + c)],
      '직육면체의 겉넓이는 서로 마주 보는 세 쌍의 면의 넓이를 더한 것입니다. (' + a + ' × ' + b + ' + ' +
      b + ' × ' + c + ' + ' + a + ' × ' + c + ') × 2 = ' + area + ' ㎠입니다.',
      { num: area });
  });

  /* 12. 정육면체 겉넓이로 모서리 (4점) */
  def('g512cubeSurface', function (rng) {
    var a = rng.int(2, 9), area = 6 * a * a;
    var stem = ['정육면체의 겉넓이가 ' + area + ' ㎠입니다. 이 정육면체의 한 모서리의 길이는 몇 cm입니까?'];
    return mcNum(rng, stem, fig(cubeFig('? cm')), a, 'cm',
      [a + 1, a - 1, area / 3, a * 2],
      '정육면체는 넓이가 같은 면이 6개이므로 한 면의 넓이는 ' + area + ' ÷ 6 = ' + (a * a) + ' ㎠입니다. ' +
      '한 면의 넓이가 ' + (a * a) + ' ㎠인 정사각형의 한 변은 ' + a + ' cm입니다.',
      { num: a, area: area });
  });

  /* 13. 쌓기나무의 개수 (5점) */
  def('g512stackCount', function (rng) {
    var cols = [];
    var n = rng.int(4, 6);
    for (var i = 0; i < n; i++) cols.push(rng.int(1, 4));
    var ans = cols.reduce(function (a, b) { return a + b; }, 0);
    var stem = ['그림과 같이 쌓기나무를 쌓았습니다. 쌓기나무는 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(stackFig(cols)), ans, '개', [ans + 1, ans - 1, cols.length, ans + 2],
      '줄마다 쌓인 높이를 더합니다. ' + cols.join(' + ') + ' = ' + ans + '개입니다.',
      { num: ans, cols: cols });
  });

  /* 14. 쌓기나무의 겉넓이 (5점) */
  def('g512stackSurface', function (rng) {
    var cols = [];
    var n = rng.int(3, 5);
    for (var i = 0; i < n; i++) cols.push(rng.int(1, 3));
    var sum = cols.reduce(function (a, b) { return a + b; }, 0);
    var side = cols[0] + cols[cols.length - 1];
    for (var j = 0; j + 1 < cols.length; j++) side += Math.abs(cols[j] - cols[j + 1]);
    var area = 2 * sum + 2 * cols.length + side;
    var stem = ['그림과 같이 한 모서리가 1 cm인 쌓기나무를 쌓았습니다. 이 도형의 겉넓이는 몇 ㎠입니까? (바닥에 닿은 면도 포함합니다.)'];
    return mcNum(rng, stem, fig(stackFig(cols)), area, '㎠',
      [area - cols.length, area + cols.length, 2 * sum, sum * 6],
      '앞에서 보이는 면은 ' + sum + '칸, 뒤에서 보이는 면도 ' + sum + '칸입니다. 위에서 보면 ' + cols.length +
      '칸, 양옆과 계단진 곳을 합하면 ' + (2 * cols.length + side) + '칸입니다. 모두 ' + area + ' ㎠입니다.',
      { num: area, cols: cols });
  });

  /* 15. 표에서 평균 구하기 (5점) */
  def('g512meanTable', function (rng) {
    var vals = rng.shuffle([62, 68, 71, 75, 78, 82, 85, 88, 91, 95]).slice(0, 5);
    var sum = vals.reduce(function (a, b) { return a + b; }, 0);
    if (sum % 5 !== 0) { vals[4] += (5 - sum % 5) % 5; sum = vals.reduce(function (a, b) { return a + b; }, 0); }
    var mean = sum / 5;
    var labels = ['월', '화', '수', '목', '금'];
    var rows = [labels, vals.map(String)];
    var stem = ['다음은 어느 학생이 월요일부터 금요일까지 하루에 읽은 책의 쪽수를 나타낸 표입니다. 하루 평균 몇 쪽을 읽었습니까?'];
    return mcNum(rng, stem, fig(tableFig(['요일'].concat(labels), [['쪽수'].concat(vals.map(String))], { cw: 52 })),
      mean, '쪽', [mean + 1, mean - 1, sum, Math.round(sum / 4)],
      '쪽수의 합은 ' + vals.join(' + ') + ' = ' + sum + '쪽입니다. 평균은 합을 날수로 나눈 값이므로 ' +
      sum + ' ÷ 5 = ' + mean + '쪽입니다.',
      { num: mean, vals: vals });
  });

  /* 16. 평균에서 빠진 값 구하기 (5점) */
  def('g512meanReverse', function (rng) {
    var n = 4, mean1 = rng.int(70, 85), mean2 = mean1 + rng.int(1, 4);
    var sum1 = mean1 * n, sum2 = mean2 * (n + 1);
    var fifth = sum2 - sum1;
    if (fifth > 100) { mean1 = 70; mean2 = 74; sum1 = 280; sum2 = 370; fifth = 90; }
    var stem = ['지수는 책을 ' + n + '일 동안 읽었습니다. 하루 평균 ' + mean1 + '쪽을 읽었는데, ' + (n + 1) +
      '일째 되는 날에도 읽어 ' + (n + 1) + '일 동안의 하루 평균이 ' + mean2 + '쪽이 되었습니다. ' + (n + 1) +
      '일째 읽은 책은 몇 쪽입니까?'];
    return mcNum(rng, stem, [], fifth, '쪽', [fifth + 5, fifth - 5, mean2, mean2 * (n + 1) - sum1],
      n + '일 동안 읽은 쪽수의 합은 ' + mean1 + ' × ' + n + ' = ' + sum1 + '쪽입니다. ' + (n + 1) +
      '일 동안의 합은 ' + mean2 + ' × ' + (n + 1) + ' = ' + sum2 + '쪽이므로 ' + (n + 1) + '일째 읽은 쪽수는 ' +
      sum2 + ' − ' + sum1 + ' = ' + fifth + '쪽입니다.',
      { num: fifth });
  });

  /* 17. 평균이 같아지게 옮기기 (5점) */
  def('g512meanMove', function (rng) {
    var mean = rng.int(6, 12), kk = rng.int(3, 6);
    var a = mean + kk, c = mean - kk, b = mean;
    var diff = kk;
    var stem = ['세 상자에 구슬이 ' + a + '개, ' + b + '개, ' + c + '개 들어 있습니다. 세 상자의 구슬 수의 평균을 ' +
      '그대로 유지하면서 가장 많은 상자에서 가장 적은 상자로 구슬을 몇 개 옮기면 세 상자의 구슬 수가 모두 같아집니까?'];
    return mcNum(rng, stem, fig(meanBarFig(['가', '나', '다'], [a, b, c], mean)), diff, '개',
      [diff + 1, diff - 1, diff * 2, mean - c],
      '세 상자의 평균은 (' + a + ' + ' + b + ' + ' + c + ') ÷ 3 = ' + mean + '개입니다. 모두 ' + mean +
      '개씩 되려면 가장 많은 상자에서 ' + mean + '개보다 많은 ' + diff + '개를 가장 적은 상자로 옮기면 됩니다.',
      { num: diff });
  });

  /* 18. 가능성 구하기 (5점) */
  def('g512chanceBag', function (rng) {
    var r = rng.int(2, 5), b = rng.int(3, 6), y = rng.int(1, 4);
    var total = r + b + y;
    var g = gcd(b, total);
    var stem = ['주머니에 빨간 공 ' + r + '개, 파란 공 ' + b + '개, 노란 공 ' + y +
      '개가 들어 있습니다. 공을 한 개 꺼낼 때 파란 공이 나올 가능성은 전체의 몇 분의 몇입니까?'];
    return fracMC(rng, {
      stem: stem, figs: fig(bagFig({ red: r, blue: b, yellow: y })), n: b, d: total,
      wrongs: [[b, r + y], [r, total], [y, total], [b + 1, total]],
      expl: '공은 모두 ' + total + '개이고 그중 파란 공이 ' + b + '개이므로 파란 공이 나올 가능성은 ' +
        b + '/' + total + (g > 1 ? ' = ' + (b / g) + '/' + (total / g) : '') + '입니다.',
      meta: { nn: b / g, dd: total / g }
    });
  });

  /* 19. 주사위의 가능성 (5점) */
  def('g512diceChance', function (rng) {
    var kinds = [
      { desc: '3의 배수의 눈', hit: [3, 6], n: 2 },
      { desc: '5 이상의 눈', hit: [5, 6], n: 2 },
      { desc: '짝수의 눈', hit: [2, 4, 6], n: 3 },
      { desc: '4보다 작은 눈', hit: [1, 2, 3], n: 3 },
      { desc: '소수의 눈', hit: [2, 3, 5], n: 3 },
      { desc: '1 또는 6의 눈', hit: [1, 6], n: 2 }
    ];
    var k = rng.pick(kinds);
    var g = gcd(k.n, 6);
    var stem = ['주사위 한 개를 던질 때 ' + k.desc + '이 나올 가능성은 전체의 몇 분의 몇입니까?'];
    return fracMC(rng, {
      stem: stem, figs: fig(Fig.dice(1, 54)), n: k.n, d: 6,
      wrongs: [[k.n + 1, 6], [k.n, 5], [6 - k.n, 6], [k.n, 7]],
      expl: '주사위의 눈은 1부터 6까지 6가지이고, 그중 ' + k.desc + '은 ' + k.n + '가지입니다. 가능성은 ' +
        k.n + '/6' + (g > 1 ? ' = ' + (k.n / g) + '/' + (6 / g) : '') + '입니다.',
      meta: { nn: k.n / g, dd: 6 / g }
    });
  });

  /* 20. 가능성을 같게 만들기 (6점) */
  def('g512chanceAdd', function (rng) {
    var r = rng.int(3, 6), b = rng.int(1, r - 1);
    var need = r * 2 - (r + b);
    if (need <= 0) need = 2;
    var stem = ['주머니에 빨간 공 ' + r + '개와 파란 공 ' + b + '개가 들어 있습니다. 파란 공을 몇 개 더 넣으면 ' +
      '빨간 공이 나올 가능성과 파란 공이 나올 가능성이 같아집니까?'];
    return mcNum(rng, stem, fig(bagFig({ red: r, blue: b })), need, '개',
      [r - b + 1, r - b - 1, b, r],
      '가능성이 같으려면 빨간 공과 파란 공의 수가 같아야 합니다. 빨간 공이 ' + r + '개이므로 파란 공도 ' +
      r + '개가 되어야 합니다. 지금 ' + b + '개이므로 ' + (r - b) + '개를 더 넣으면 됩니다.',
      { num: r - b });
  });

  /* 21. 길찾기 경우의 수 (6점) */
  def('g512casePath', function (rng) {
    var w = rng.int(2, 4), h = rng.int(2, 3);
    function comb(n, k) { var v = 1; for (var i = 0; i < k; i++) v = v * (n - i) / (i + 1); return Math.round(v); }
    var ans = comb(w + h, w);
    var stem = ['그림과 같이 A에서 B까지 가려고 합니다. 오른쪽과 위쪽으로만 움직일 때, 가는 길은 모두 몇 가지입니까?'];
    return mcNum(rng, stem, fig(pathFig(w + 1, h + 1)), ans, '가지',
      [ans + 2, ans - 2, w * h, (w + h) * 2],
      '오른쪽으로 ' + w + '번, 위쪽으로 ' + h + '번 모두 ' + (w + h) + '번 움직입니다. 그중 오른쪽으로 갈 ' +
      w + '번의 자리를 고르는 경우의 수와 같으므로 ' + ans + '가지입니다.',
      { num: ans, w: w, h: h });
  });

  /* 22. 조건이 있는 줄 세우기 (6점) */
  def('g512caseOrder', function (rng) {
    var boys = rng.int(2, 3), girls = 2;
    var ans = 2 * (function () { var v = 1; for (var i = 2; i <= boys + 1; i++) v *= i; return v; })();
    var stem = ['남학생 ' + boys + '명과 여학생 ' + girls + '명이 한 줄로 서려고 합니다. 여학생끼리 이웃하여 서는 경우는 모두 몇 가지입니까?'];
    return mcNum(rng, stem, [], ans, '가지',
      [ans + 12, ans - 12, ans * 2, boys * girls * 2],
      '여학생 2명을 한 묶음으로 생각하면 남학생 ' + boys + '명과 묶음 1개, 모두 ' + (boys + 1) +
      '가지를 줄 세우는 경우는 ' + (boys + 1) + '! = ' + (ans / 2) + '가지입니다. 묶음 안에서 여학생 2명이 서는 ' +
      '경우가 2가지이므로 ' + (ans / 2) + ' × 2 = ' + ans + '가지입니다.',
      { num: ans, boys: boys });
  });

  /* 23. 색칠한 정육면체 (6점) */
  def('g512cutSolid', function (rng) {
    var a = rng.int(4, 6), b = rng.int(3, 5), c = rng.int(3, 5);
    var ans = 4 * ((a - 2) + (b - 2) + (c - 2));
    var stem = ['가로 ' + a + ' cm, 세로 ' + b + ' cm, 높이 ' + c +
      ' cm인 직육면체의 겉면을 모두 색칠한 뒤, 한 모서리가 1 cm인 작은 정육면체로 모두 잘랐습니다. ' +
      '색칠된 면이 2개인 작은 정육면체는 모두 몇 개입니까?'];
    return mcNum(rng, stem, fig(Fig.box(104, 64, 38, { labels: [a + ' cm', c + ' cm', b + ' cm'] })),
      ans, '개', [ans + 4, ans - 4, a * b * c, 8],
      '색칠된 면이 2개인 것은 두 면이 만나는 모서리 가운데에 있는 조각입니다. 모서리마다 양 끝의 꼭짓점 조각을 뺀 ' +
      (a - 2) + ', ' + (b - 2) + ', ' + (c - 2) + '개씩 있고 이런 모서리가 4개씩 있으므로 ' +
      '(' + (a - 2) + ' + ' + (b - 2) + ' + ' + (c - 2) + ') × 4 = ' + ans + '개입니다.',
      { num: ans });
  });

  /* 24. 가장 적은 비용으로 사기 (6점) */
  def('g512optimize', function (rng) {
    var pack = rng.pick([5, 6, 8]), packPrice = rng.pick([4000, 5000, 6000]);
    var q = rng.int(4, 8), r = rng.int(1, pack - 1);
    var need = pack * q + r;
    var each = Math.round(packPrice / pack) + rng.pick([300, 400, 500]);
    each = Math.round(each / 100) * 100;
    var best = null, bestP = 0;
    for (var p = 0; p <= q; p++) {
      var rest = need - p * pack;
      var cost = p * packPrice + rest * each;
      if (best === null || cost < best) { best = cost; bestP = p; }
    }
    var stem = ['학생 ' + need + '명에게 공책을 한 권씩 나누어 주려고 합니다. 필요한 만큼만 사려고 합니다. ' +
      pack + '권 묶음은 ' + comma(packPrice) + '원, 낱개는 한 권에 ' + comma(each) + '원입니다. 가장 적게 드는 비용은 얼마입니까?'];
    return mcNum(rng, stem, fig(tableFig(['묶음', '낱개'], [[pack + '권', comma(packPrice) + '원'],
      ['1권', comma(each) + '원']], { cw: 90 })), best, '원',
      [best + packPrice, best - each, need * each, (q + 1) * packPrice],
      pack + '권 묶음은 한 권에 ' + comma(Math.round(packPrice / pack)) + '원꼴이고 낱개보다 쌉니다. 묶음 수를 하나씩 늘려 가며 비용을 비교하면 ' +
      '묶음 ' + bestP + '개와 낱개 ' + (need - bestP * pack) + '권을 살 때 가장 적게 들어 ' + comma(best) + '원입니다.',
      { num: best, need: need, pack: pack });
  });

  /* 25. 평균과 최댓값 (6점) */
  def('g512meanMax', function (rng) {
    var n = 5, mean = rng.int(14, 24);
    var total = mean * n;
    var others = 1 + 2 + 3 + 4;
    var ans = total - others;
    var stem = [n + '개의 서로 다른 자연수의 평균이 ' + mean + '입니다. 이 중에서 가장 큰 수는 얼마입니까?'];
    return mcNum(rng, stem, [], ans, '', [ans + 1, ans - 1, total, mean * 2],
      n + '개 수의 합은 ' + mean + ' × ' + n + ' = ' + total + '입니다. 가장 큰 수가 되려면 나머지 ' +
      (n - 1) + '개가 가장 작아야 하므로 1, 2, 3, 4일 때 가장 큽니다. 가장 큰 수는 ' + total + ' − (' +
      others + ') = ' + ans + '입니다.',
      { num: ans, total: total });
  });
})();
