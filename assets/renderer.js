/* renderer.js — 문제 조각(token)을 화면·인쇄용 HTML 로 그린다 (DOM 없이 문자열만 만든다) */
var Render = (function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function fracHTML(n, d) {
    return '<span class="fr"><span class="fr-n">' + esc(n) + '</span><span class="fr-d">' + esc(d) + '</span></span>';
  }
  function mixedHTML(w, n, d) {
    return '<span class="mx"><span class="mx-w">' + esc(w) + '</span>' + fracHTML(n, d) + '</span>';
  }
  /* 거듭제곱: 밑(base)에 위첨자 */
  function pwHTML(t) {
    var b = t.p ? '(' + esc(t.b) + ')' : esc(t.b);
    return '<span class="pw">' + b + '<sup>' + esc(t.e) + '</sup></span>';
  }
  /* 근호: √ + 윗줄 */
  function sqHTML(t) {
    return '<span class="sq"><i class="sq-sym">√</i><span class="sq-in">' + tokensHTML(t["in"]) + '</span></span>';
  }
  /* 분자·분모에 식이 들어가는 분수 */
  function fxHTML(t) {
    return '<span class="fr"><span class="fr-n">' + tokensHTML(t.n) + '</span><span class="fr-d">' + tokensHTML(t.d) + '</span></span>';
  }
  /* 순환소수: 순환마디에 윗줄 */
  function recHTML(t) {
    return '<span class="rec">' + esc(t.pre) + '<span class="rec-rep">' + esc(t.rep) + '</span></span>';
  }
  /* 연립방정식: 왼쪽 큰 괄호 + 두 줄 */
  function sysHTML(t) {
    var h = '<span class="sys"><i class="sys-b" aria-hidden="true">{</i><span class="sys-rows">';
    for (var i = 0; i < t.rows.length; i++) h += '<span class="sys-row">' + tokensHTML(t.rows[i]) + '</span>';
    return h + '</span></span>';
  }

  function vertHTML(t) {
    var cls = 'vert' + (t.rows ? ' rows-' + t.rows : '');
    var h = '<span class="' + cls + '">';
    h += '<i class="op"></i><b class="num">' + esc(t.a) + '</b>';
    h += '<i class="op">' + esc(t.op) + '</i><b class="num">' + esc(t.b) + '</b>';
    h += '<i class="rule"></i>';
    if (t.rows) {
      for (var i = 0; i < t.rows; i++) {
        var pv = (t.partials && t.partials[i] !== undefined && t.partials[i] !== null) ? t.partials[i] : '';
        // 두 번째 부분곱(×10의 자리)은 한 자리 왼쪽으로 밀어 쓴다
        h += '<i class="op"></i><b class="num ans' + (i > 0 && pv !== '' ? ' shift' : '') + '">' + esc(pv) + '</b>';
      }
      h += '<i class="rule"></i>';
    }
    h += '<i class="op"></i><b class="num ans">' + (t.ans === null || t.ans === undefined ? '' : esc(t.ans)) + '</b>';
    return h + '</span>';
  }

  /* 소수점 자리를 맞춰 쓰는 소수 덧셈·뺄셈 세로셈 */
  function splitDec(s) {
    var p = String(s).split('.');
    return [p[0] === '' ? '0' : p[0], p[1] || ''];
  }
  function decVertHTML(t) {
    var A = splitDec(t.a), B = splitDec(t.b);
    var R = (t.ans === null || t.ans === undefined) ? null : splitDec(t.ans);
    var fd = Math.max(A[1].length, B[1].length, R ? R[1].length : 0);
    var fi = Math.max(A[0].length, B[0].length, R ? R[0].length : 0);
    var cols = fi + (fd ? 1 : 0) + fd;
    var NB = '\u00a0';
    function row(op, parts, cls, showDot) {
      var s = '<b class="dg dop ' + cls + '">' + (op || NB) + '</b>';
      var intStr = parts[0], frac = parts[1], i;
      for (i = 0; i < fi - intStr.length; i++) s += '<b class="dg pad ' + cls + '">' + NB + '</b>';
      for (i = 0; i < intStr.length; i++) s += '<b class="dg ' + cls + '">' + esc(intStr.charAt(i)) + '</b>';
      if (fd) {
        s += '<b class="dg dot ' + cls + '">' + (showDot ? '.' : NB) + '</b>';
        for (i = 0; i < fd; i++) s += '<b class="dg ' + cls + '">' + (frac.charAt(i) || NB) + '</b>';
      }
      return s;
    }
    var h = '<span class="dvert" style="grid-template-columns:1.15em repeat(' + cols + ',1.02em)">';
    h += row('', A, '', A[1].length > 0);
    h += row(t.op, B, '', B[1].length > 0);
    h += '<i class="drule"></i>';
    if (R) h += row('', R, 'dans', R[1].length > 0);
    else h += row('', ['', ''], 'dans', false);
    return h + '</span>';
  }

  function divHTML(t) {    var q = (t.q === null || t.q === undefined) ? '' : esc(t.q) + (t.r ? ' … ' + esc(t.r) : '');
    var h = '<span class="divv">';
    h += '<b class="dv-q">' + q + '</b>';
    h += '<b class="dv-d">' + esc(t.d) + '<i class="dv-bar">)</i></b>';
    h += '<b class="dv-n">' + esc(t.n) + '</b>';
    return h + '</span>';
  }

  function tvHTML(t) {
    var unit = t.unit === 'volume' ? ['L', 'mL'] : (t.unit === 'weight' ? ['kg', 'g'] : ['시간', '분', '초']);
    var isTime = !t.unit;
    var cols = isTime ? 3 : 2;
    var h = '<span class="tvert' + (isTime ? '' : ' tv2') + '">';
    h += '<i class="tv-row tv-head"><b></b><b>' + unit[0] + '</b><b>' + unit[1] + '</b>' +
      (isTime ? '<b>' + unit[2] + '</b>' : '') + '</i>';
    function row(op, arr, isAns) {
      var s = '<i class="tv-row' + (isAns ? ' tv-ans' : '') + '"><b class="tv-op">' + op + '</b>';
      for (var i = 0; i < cols; i++) {
        var v = '';
        if (arr && arr[i] !== undefined && arr[i] !== null && arr[i] !== '') {
          v = (i === 0) ? String(arr[0]) : (isTime ? pad2(arr[i]) : pad3(arr[i]));
        }
        s += '<b>' + esc(v) + '</b>';
      }
      return s + '</i>';
    }
    h += row('', t.a, false);
    h += row(t.op, t.b, false);
    h += '<i class="tv-rule"></i>';
    h += row('', t.res, true);
    return h + '</span>';
  }
  function pad2(v) { v = String(v); return v.length < 2 ? '0' + v : v; }
  function pad3(v) { v = String(v); while (v.length < 3) v = '0' + v; return v; }

  function clockSVG(h, m, opts) {
    opts = opts || {};
    var hd = (h % 12) * 30 + m * 0.5;
    var md = m * 6;
    var out = '<svg class="clock" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="시계">';
    out += '<circle cx="60" cy="60" r="55" class="ck-face"/>';
    out += '<circle cx="60" cy="60" r="52" class="ck-inner"/>';
    for (var i = 0; i < 60; i++) {
      var ang = (i * 6) * Math.PI / 180;
      var outer = 52, inner = i % 5 === 0 ? 46 : 49.5;
      var x1 = 60 + Math.sin(ang) * inner, y1 = 60 - Math.cos(ang) * inner;
      var x2 = 60 + Math.sin(ang) * outer, y2 = 60 - Math.cos(ang) * outer;
      out += '<line x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '" class="ck-tick' + (i % 5 === 0 ? ' big' : '') + '"/>';
    }
    for (var n = 1; n <= 12; n++) {
      var a2 = n * 30 * Math.PI / 180;
      var tx = 60 + Math.sin(a2) * 35, ty = 60 - Math.cos(a2) * 35;
      out += '<text x="' + tx.toFixed(2) + '" y="' + ty.toFixed(2) + '" class="ck-num" text-anchor="middle" dominant-baseline="central">' + n + '</text>';
    }
    function hand(deg, len, w) {
      var r = deg * Math.PI / 180;
      var x = 60 + Math.sin(r) * len, y = 60 - Math.cos(r) * len;
      return '<line x1="60" y1="60" x2="' + x.toFixed(2) + '" y2="' + y.toFixed(2) + '" stroke-width="' + w + '" stroke-linecap="round" class="ck-hand"/>';
    }
    out += hand(hd, 25, 5.4);  // 짧은바늘(시침)
    out += hand(md, 43, 2.6);  // 긴바늘(분침)
    out += '<circle cx="60" cy="60" r="3" class="ck-pin"/>';
    return out + '</svg>';
  }

  function tokenHTML(tok) {
    if (!tok) return '';
    switch (tok.k) {
      case 't': return esc(tok.v);
      case 'f': return fracHTML(tok.n, tok.d);
      case 'mx': return mixedHTML(tok.w, tok.n, tok.d);
      case 'b': return '<span class="bk ' + (tok.w || '') + '"></span>';
      case 'br': return '<br>';
      case 'v': return vertHTML(tok);
      case 'dv': return divHTML(tok);
      case 'vd': return decVertHTML(tok);
      case 'tv': return tvHTML(tok);
      case 'clk': return clockSVG(tok.h, tok.m);
      case 'pw': return pwHTML(tok);
      case 'sq': return sqHTML(tok);
      case 'fx': return fxHTML(tok);
      case 'rec': return recHTML(tok);
      case 'sys': return sysHTML(tok);
      case 'svg': return tok.v || '';
      case 'pre': return '<pre class="ex-pre">' + esc(tok.v) + '</pre>';
      case 'g': return tokensHTML(tok["in"]);
      default: return '';
    }
  }
  /* 문자열과 토큰이 섞인 문단 */
  function blocksHTML(parts) {
    if (!parts) return '';
    if (typeof parts === 'string') return esc(parts);
    var s = '';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p === null || p === undefined) continue;
      s += (typeof p === 'string') ? esc(p) : tokenHTML(p);
    }
    return s;
  }
  function answersHTML(list) {
    if (!list || !list.length) return '';
    var parts = [];
    for (var i = 0; i < list.length; i++) parts.push(tokenHTML(list[i]));
    return parts.join('<span class="sep"> · </span>');
  }

  function tokensHTML(list) {
    var s = '';
    for (var i = 0; i < list.length; i++) s += tokenHTML(list[i]);
    return s;
  }

  /* ---------- 문제지 ---------- */
  function paperHTML(sheet, opts) {
    opts = opts || {};
    var isAns = !!opts.answers;
    var h = '<section class="paper' + (isAns ? ' paper-ans' : '') + (sheet.kind === 'exam' ? ' paper-exam' : '') + '">';
    h += headHTML(sheet, isAns);
    if (sheet.kind === 'grid10') h += gridSheetHTML(sheet, isAns);
    else if (sheet.kind === 'clock') h += clockSheetHTML(sheet, isAns);
    else if (sheet.kind === 'exam') h += examSheetHTML(sheet, isAns);
    else h += listHTML(sheet, isAns);
    return h + '</section>';
  }

  /* ---------- 심화·경시 시험지 ---------- */
  var CIRC = ['①', '②', '③', '④', '⑤'];
  function examSheetHTML(sheet, isAns) {
    var h = '<div class="ex-rules">';
    (sheet.rules || []).forEach(function (r) { h += '<div class="ex-rule">· ' + esc(r) + '</div>'; });
    h += '<div class="ex-total">총 ' + (sheet.problems.reduce(function (a, p) { return a + (p.points || 0); }, 0)) +
      '점 · ' + sheet.problems.length + '문항</div></div>';
    h += '<div class="paper-meta"><span class="pm-no">이름<i></i></span>' +
      '<span class="pm-date">점수　　　　점　(&nbsp;&nbsp;분&nbsp;&nbsp;초)</span></div>';
    h += '<div class="ex-probs">';
    for (var i = 0; i < sheet.problems.length; i++) {
      var p = sheet.problems[i];
      h += '<div class="ex-prob' + (p.type === 'mc' ? ' is-mc' : ' is-short') + '">';
      h += '<div class="ex-top"><span class="ex-no">' + p.n + '</span><span class="ex-pt">' + (p.points || '') + '점</span>';
      if (isAns) h += '<span class="ex-anskey">답 ' + esc(p.ansText) + '</span>';
      h += '</div>';
      h += '<div class="ex-body"><div class="ex-stem">' + blocksHTML(p.stem) + '</div>';
      if (p.figs && p.figs.length) {
        h += '<div class="ex-figs">';
        for (var f2 = 0; f2 < p.figs.length; f2++) h += tokenHTML(p.figs[f2]);
        h += '</div>';
      }
      if (p.type === 'mc' && p.choices) {
        h += '<div class="ex-choices">';
        for (var c = 0; c < p.choices.length; c++) {
          h += '<span class="ex-choice"><b class="ex-circ">' + CIRC[c] + '</b>' +
            (p.choices[c] && p.choices[c].svg ? p.choices[c].svg : blocksHTML(p.choices[c])) + '</span>';
        }
        h += '</div>';
      } else {
        h += '<div class="ex-line">답 : <span class="ex-blankline"></span></div>';
      }
      h += '</div></div>';
    }
    h += '</div>';
    return h;
  }

  /* 정답·해설지 (25문항 전체) */
  function examKeyHTML(sheet) {
    var h = '<section class="paper paper-exam paper-key">';
    h += '<header class="paper-head"><div class="ph-left"><div class="ph-logo">정답·해설</div>' +
      '<div class="ph-txt"><span class="ph-course">' + esc(sheet.title) + '</span>' +
      '<span class="ph-badge">정답과 풀이</span>' +
      '<span class="ph-sub">' + sheet.problems.length + '문항 · ' + esc(sheet.minutes || 60) + '분 · ' +
      sheet.problems.reduce(function (a, p) { return a + (p.points || 0); }, 0) + '점 · ' + esc(sheet.sheetNo) + '</span></div></div></header>';
    h += '<div class="ex-keylist">';
    for (var i = 0; i < sheet.problems.length; i++) {
      var p = sheet.problems[i];
      h += '<div class="ex-keyitem">';
      h += '<div class="ex-keyrow"><span class="ex-kno">' + p.n + '번</span>' +
        '<span class="ex-kpt">' + (p.points || '') + '점</span>' +
        '<span class="ex-kans">' + esc(p.ansText) + '</span>' +
        (p.type === 'mc' ? '<span class="ex-ktype">객관식</span>' : '<span class="ex-ktype">단답형</span>') + '</div>';
      if (p.expl) h += '<div class="ex-kexpl">' + esc(p.expl) + '</div>';
      h += '</div>';
    }
    h += '</div></section>';
    return h;
  }

  function headHTML(sheet, isAns) {
    var isExam = sheet.kind === 'exam';
    var h = '<header class="paper-head">';
    h += '<div class="ph-left">';
    h += '<div class="ph-logo">' + (isExam ? '심화·경시' : (sheet.kind === 'clock' ? '초등 도형' : '연산 연습장')) + '</div>';
    h += '<div class="ph-txt"><span class="ph-course">' + esc(sheet.title || '') + '</span>';
    if (isAns) h += '<span class="ph-badge">정답지</span>';
    if (isExam) h += '<span class="ph-badge ph-time">시험시간 ' + esc(sheet.minutes || 60) + '분</span>';
    h += '<span class="ph-sub">' + esc(sheet.subtitle || '') + '</span></div>';
    h += '</div>';
    h += '<div class="ph-qr">';
    var url = opts_url(sheet);
    h += '<div class="qr">' + (typeof QR !== 'undefined' ? QR.svg(url, { module: 2, quiet: 2 }) : '') + '</div>';
    h += '<div class="ph-no"><span>문제번호</span><b>' + esc(sheet.sheetNo) + '</b>';
    h += '<span class="ph-qr-help">폰 카메라로 QR</span></div>';
    h += '</div></header>';
    return h;
  }
  /* QR 에 넣을 주소. 실제로 열려 있는 주소를 그대로 쓰고,
     로컬에서 확인할 때만 배포 주소로 대신한다(인쇄물이 localhost 를 가리키면 안 되므로). */
  var CANONICAL = 'https://jamsusim.github.io/math/';
  function siteBase() {
    if (typeof location === 'undefined' || !location.hostname) return CANONICAL;
    if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(location.hostname)) return CANONICAL;
    if (location.protocol === 'file:') return CANONICAL;
    return location.origin + location.pathname.replace(/[^/]*$/, '');
  }
  function opts_url(sheet) {
    return siteBase() + '#ans=' + encodeURIComponent(sheet.sheetNo) +
      '&type=' + encodeURIComponent(sheet.typeId) + '&count=' + encodeURIComponent(sheet.count);
  }

  function listHTML(sheet, isAns) {
    var h = '<div class="paper-meta"><span class="pm-no">No.<i></i></span>' +
      '<span class="pm-date">월　　　일　(&nbsp;&nbsp;분&nbsp;&nbsp;초)</span></div>';
    var sections = sheet.sections;
    var curSection = -1;
    var body = '';
    if (!sections) {
      body += '<div class="probs'; // 한 덩어리
      body += (sheet.layout === 'cols1') ? ' cols-1' : ' cols-2';
      body += '">';
      for (var i = 0; i < sheet.problems.length; i++) body += probHTML(sheet.problems[i], isAns);
      body += '</div>';
    } else {
      var groups = [];
      for (var k = 0; k < sheet.sections.length; k++) groups.push([]);
      for (var j = 0; j < sheet.problems.length; j++) {
        var p = sheet.problems[j];
        groups[p.section || 0].push(p);
      }
      for (var s = 0; s < sheet.sections.length; s++) {
        if (!groups[s].length) continue;
        body += '<div class="sec">';
        body += '<div class="sec-head">❖ ' + esc(sheet.sections[s][0]) + ' (' +
          groups[s][0].n + '~' + groups[s][groups[s].length - 1].n + '번)</div>';
        body += '<div class="probs ' + (sheet.layout === 'cols1' ? 'cols-1' : 'cols-2') + '">';
        for (var m = 0; m < groups[s].length; m++) body += probHTML(groups[s][m], isAns);
        body += '</div></div>';
      }
    }
    return h + body;
  }
  function hasVert(problems) {
    for (var i = 0; i < problems.length; i++) {
      for (var j = 0; j < problems[i].tokens.length; j++) if (problems[i].tokens[j].k === 'v' || problems[i].tokens[j].k === 'tv') return true;
    }
    return false;
  }

  function probHTML(p, isAns) {
    var toks = p.tokens;
    var ansToks = p.answer || [];
    if (isAns && ansToks.length === 1) {
      var a0 = ansToks[0];
      if (a0.k === 'v' || a0.k === 'tv' || a0.k === 'dv' || a0.k === 'vd') {
        toks = toks.map(function (t) { return t.k === a0.k ? a0 : t; });
        ansToks = [];
      }
    }
    var inline = isAns && ansToks.length > 0;
    var h = '<div class="prob" data-n="' + p.n + '">';
    h += '<span class="pno">(' + p.n + ')</span>';
    h += '<span class="ptxt">' + tokensHTML(toks);
    if (inline) {
      h += '<span class="pans inl">' +
        (ansToks.length > 1 ? '<span class="arrow">→ </span>' : '') +
        answersHTML(ansToks) + '</span>';
    }
    h += '</span>';
    return h + '</div>';
  }

  function gridSheetHTML(sheet, isAns) {
    var h = '';
    for (var g = 0; g < sheet.problems.length; g++) {
      var grid = sheet.problems[g].tokens ? sheet.problems[g].tokens[0] : sheet.problems[g];
      h += '<div class="g10set"><div class="paper-meta"><span class="pm-no">No.<i></i></span>' +
        '<span class="pm-date">월　　　일　(&nbsp;&nbsp;분&nbsp;&nbsp;초)</span></div>';
      h += '<table class="g10"><thead><tr><th class="op">' + esc(grid.op) + '</th>';
      for (var c = 0; c < grid.cols.length; c++) h += '<th>' + grid.cols[c] + '</th>';
      h += '</tr></thead><tbody>';
      for (var r = 0; r < grid.rows.length; r++) {
        h += '<tr><th>' + grid.rows[r] + '</th>';
        for (var c2 = 0; c2 < grid.cols.length; c2++) {
          var val = '';
          if (isAns) val = calc(grid.op, grid.cols[c2], grid.rows[r]);
          h += '<td>' + val + '</td>';
        }
        h += '</tr>';
      }
      h += '</tbody></table></div>';
    }
    return h;
  }
  function calc(op, a, b) {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '×') return a * b;
    return '';
  }

  function clockSheetHTML(sheet, isAns) {
    var h = '<div class="paper-meta"><span class="pm-no">No.<i></i></span>' +
      '<span class="pm-date">월　　　일　(&nbsp;&nbsp;분&nbsp;&nbsp;초)</span></div>';
    h += '<div class="clock-head">❖ 시계의 긴바늘과 짧은 바늘이 이루는 각이 각각 예각, 직각, 둔각 중 무엇인지 쓰시오. ' +
      '(' + sheet.problems[0].n + '~' + sheet.problems[sheet.problems.length - 1].n + '번)</div>';
    h += '<div class="clock-grid">';
    for (var i = 0; i < sheet.problems.length; i++) {
      var p = sheet.problems[i];
      var c = p.tokens[0];
      h += '<div class="clock-cell"><span class="clock-no">(' + p.n + ')</span>';
      h += clockSVG(c.h, c.m);
      h += '<div class="clock-ans">' + (isAns ? tokensHTML(p.answer) : '(　　　　　　)') + '</div>';
      h += '</div>';
    }
    h += '</div>';
    return h;
  }

  return {
    paperHTML: paperHTML,
    examKeyHTML: examKeyHTML,
    blocksHTML: blocksHTML,
    answersHTML: answersHTML,
    tokensHTML: tokensHTML,
    tokenHTML: tokenHTML,
    clockSVG: clockSVG,
    esc: esc,
    answerURL: opts_url,
    siteBase: siteBase
  };
})();
if (typeof module !== 'undefined') module.exports = Render;
