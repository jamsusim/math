/* exam-high.js — 초4·초5·초6 심화·경시 문제 생성기 (Exam.GEN 에 등록) */
(function () {
  'use strict';
  if (typeof Exam === 'undefined') return;
  var T = Exam.T, FR = Exam.FR, MX = Exam.MX, BX = Exam.BX, FIG = Exam.FIG;
  var mc = Exam.mc, short = Exam.short, mcNum = Exam.mcNum, shortNum = Exam.shortNum;
  var def = Exam.def, gcd = Exam.gcd, lcm = Exam.lcm;

  function fig(svg) { return svg ? [FIG(svg)] : []; }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function fracTok(n, d) {
    var g = gcd(n, d) || 1;
    n = n / g; d = d / g;
    if (d === 1) return [T(String(n))];
    if (n > d) return [MX(Math.floor(n / d), n % d, d)];
    return [FR(n, d)];
  }

  /* ---------------- 큰 수 ---------------- */
  def('bignumPlace', function (rng, cfg) {
    var t = cfg.tier;
    var kind = t === 'h' ? 'jump' : (rng.next() < 0.5 ? 'digit' : 'value');
    if (kind === 'digit') {
      var n = rng.int(1, 9) * 1000000 + rng.int(1, 9) * 100000 + rng.int(1, 9) * 10000 +
        rng.int(1, 9) * 1000 + rng.int(1, 9) * 100 + rng.int(1, 9) * 10 + rng.int(1, 9);
      var d = rng.pick([10000, 1000, 100]);
      var digit = Math.floor(n / d) % 10;
      return mcNum(rng, ['수 ' + comma(n) + '에서 ' + (d === 10000 ? '만' : d === 1000 ? '천' : '백') + '의 자리 숫자는 얼마입니까?'],
        [], digit, '', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (x) { return x !== digit; }),
        comma(n) + '의 ' + (d === 10000 ? '만' : d === 1000 ? '천' : '백') + '의 자리 숫자는 ' + digit + '입니다.');
    }
    if (kind === 'value') {
      var man = rng.int(2, 9), chun = rng.int(1, 9), bek = rng.int(1, 9);
      var v = man * 1000000 + chun * 100000 + bek * 10000;
      var times = v / 10000;
      return mcNum(rng, [comma(v) + '은 10000이 몇 개인 수입니까?'], [], times, '개',
        [times * 10, times / 10, times + 100],
        comma(v) + ' ÷ 10000 = ' + comma(times) + '개입니다.');
    }
    var start = rng.int(2, 6) * 1000000 + rng.int(1, 9) * 100000;
    var step = rng.pick([100000, 10000, 1000000]);
    var times2 = rng.int(3, 6);
    var end = start + step * times2;
    return mcNum(rng, [comma(start) + '에서 ' + comma(step) + '씩 ' + times2 + '번 뛰어세면 얼마입니까?'],
      [], end, '', [end + step, end - step, start + step * (times2 - 1)],
      comma(step) + ' × ' + times2 + ' = ' + comma(step * times2) + '이고, ' + comma(start) + ' + ' + comma(step * times2) + ' = ' + comma(end) + '입니다.');
  });

  /* ---------------- 각도 ---------------- */
  def('angleBasic', function (rng, cfg) {
    var t = cfg.tier;
    var kind = rng.int(0, 2);
    if (kind === 0) {
      var a = rng.int(20, 70), b = 90 - a;
      return mcNum(rng, ['직각삼각형에서 한 예각이 ' + a + '°일 때, 다른 예각의 크기는 몇 도입니까?'],
        fig(Fig.triangle({ angles: [[100, 46, a + '°']] })), b, '도', [a, 90 + a, 180 - a],
        '직각삼각형의 두 예각의 합은 90°이므로 90 − ' + a + ' = ' + b + '°입니다.');
    }
    if (kind === 1) {
      var k = rng.pick([3, 4, 5, 6]);
      var ang = 180 / k;
      return mcNum(rng, ['평각을 똑같이 ' + k + '로 나눈 한 각의 크기는 몇 도입니까?'],
        fig(Fig.straightFan(k)), ang, '도', [90 / k, 360 / k, ang + 10],
        '평각은 180°이므로 180 ÷ ' + k + ' = ' + ang + '°입니다.');
    }
    var h = rng.pick([1, 2, 4, 5, 7, 8, 10, 11]);
    var deg = Math.min(Math.abs(h * 30 - 0), 360);
    var small = deg > 180 ? 360 - deg : deg;
    return mcNum(rng, [h + '시 정각에 시계의 긴바늘과 짧은바늘이 이루는 작은 각은 몇 도입니까?'],
      fig(Fig.clock(h, 0)), small, '도', [deg, 30, small + 30],
      '한 시간은 30°이므로 ' + h + '시는 ' + (h * 30) + '°이고, 작은 각은 ' + small + '°입니다.');
  });

  /* ---------------- 다각형의 각 ---------------- */
  def('polygonAngle', function (rng, cfg) {
    var t = cfg.tier, kind = t === 'h' ? 'exterior' : rng.int(0, 1);
    if (kind === 'sum') {
      var n = rng.int(4, 8);
      return mcNum(rng, [n + '각형의 내각의 크기의 합은 몇 도입니까?'],
        fig(Fig.polygon(n)), (n - 2) * 180, '도', [(n - 1) * 180, n * 180, (n - 2) * 90],
        '(' + n + ' − 2) × 180 = ' + ((n - 2) * 180) + '°입니다.');
    }
    if (kind === 'one') {
      var n2 = rng.pick([3, 4, 5, 6, 8, 9, 10, 12]);
      var one = (n2 - 2) * 180 / n2;
      return mcNum(rng, ['정' + n2 + '각형의 한 내각의 크기는 몇 도입니까?'],
        fig(Fig.polygon(n2, { marks: true })), one, '도', [180 - one, one + 10, 360 / n2],
        '(' + n2 + ' − 2) × 180 ÷ ' + n2 + ' = ' + one + '°입니다.');
    }
    var n3 = rng.pick([5, 6, 8, 9, 10, 12]);
    var ext = 360 / n3;
    return mcNum(rng, ['한 외각의 크기가 ' + ext + '°인 정다각형은 몇 각형입니까?'],
      [], n3, '각형', [n3 + 1, n3 - 1, 360 - n3],
      '정다각형의 외각의 크기의 합은 360°이므로 360 ÷ ' + ext + ' = ' + n3 + '각형입니다.');
  });

  /* ---------------- 각도 추론(직선·접기) ---------------- */
  def('angleLine', function (rng, cfg) {
    var t = cfg.tier;
    if (t === 'h') {
      var a = rng.int(25, 65), b = rng.int(25, 65);
      var x = 180 - a - b;
      if (x < 20) { a = 40; b = 50; x = 90; }
      return mcNum(rng, ['한 직선 위에 세 각이 있습니다. 두 각이 ' + a + '°와 ' + b + '°일 때 나머지 한 각은 몇 도입니까?'],
        fig(straightFigs(a, b)), x, '도', [a + b, 180 - a, 180 - b],
        '직선은 180°이므로 180 − ' + a + ' − ' + b + ' = ' + x + '°입니다.');
    }
    var k = rng.int(30, 80);
    return mcNum(rng, ['직선을 따라 종이를 접었더니 한 각이 ' + k + '°가 되었습니다. 접힌 각의 크기는 몇 도입니까?'],
      [], 2 * k, '도', [k, 180 - k, 180 - 2 * k],
      '접으면 각이 겹쳐서 두 배가 되므로 ' + k + ' × 2 = ' + (2 * k) + '°입니다.');
  });
  function straightFigs(a, b) {
    var s = '<line class="fg-line" x1="12" y1="106" x2="210" y2="106"/>';
    var x1 = 50 + Math.cos(a * Math.PI / 180) * 82, y1 = 106 - Math.sin(a * Math.PI / 180) * 82;
    var x2 = 168 - Math.cos(b * Math.PI / 180) * 62, y2 = 106 - Math.sin(b * Math.PI / 180) * 82;
    s += '<line class="fg-line" x1="50" y1="106" x2="' + x1.toFixed(1) + '" y2="' + y1.toFixed(1) + '"/>';
    s += '<line class="fg-line" x1="168" y1="106" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';
    s += '<text class="fg-angle" x="' + (50 + Math.cos(a / 2 * Math.PI / 180) * 30).toFixed(1) + '" y="' +
      (98 - Math.sin(a / 2 * Math.PI / 180) * 30).toFixed(1) + '" text-anchor="middle">' + a + '°</text>';
    s += '<text class="fg-angle" x="' + (168 - Math.cos(b / 2 * Math.PI / 180) * 26).toFixed(1) + '" y="' +
      (98 - Math.sin(b / 2 * Math.PI / 180) * 26).toFixed(1) + '" text-anchor="middle">' + b + '°</text>';
    s += '<text class="fg-q" x="109" y="66" text-anchor="middle">?</text>';
    return Fig.wrap(222, 128, s, 'fig-angle');
  }

  /* ---------------- 종이 접기 각도 ---------------- */
  def('foldAngle', function (rng, cfg) {
    var a = rng.int(20, 70);
    var rest = 90 - a;
    return mcNum(rng, ['직사각형 모양 종이의 한 모서리를 그림과 같이 접었더니 접힌 부분의 각이 ' + a +
      '°가 되었습니다. 접히지 않은 남은 모서리의 각은 몇 도입니까?'],
      fig(Fig.fold(a)), rest, '도',
      [a, 180 - a, rest + 10],
      '모서리의 각은 직각이므로 90 − ' + a + ' = ' + rest + '°입니다.');
  });

  /* ---------------- 도형 뒤집기·돌리기 ---------------- */
  def('turnShape', function (rng, cfg) {
    var shapes = [
      [[0, 0], [1, 0], [1, 1], [2, 1]],
      [[0, 2], [1, 1], [1, 2], [2, 0]],
      [[0, 0], [0, 1], [1, 1], [2, 2]],
      [[0, 1], [0, 2], [1, 0], [2, 0]],
      [[0, 0], [1, 0], [1, 1], [1, 2]],
      [[0, 2], [1, 0], [1, 2], [2, 1]],
      [[0, 0], [1, 1], [2, 1], [2, 2]],
      [[0, 1], [1, 1], [2, 1], [2, 0]]
    ];
    function sig(cells) {
      return cells.map(function (c) { return c[0] + ',' + c[1]; }).sort().join(' ');
    }
    var kinds = { same: function (c) { return c; }, rot90: null, rot180: null, rot270: null, flipH: null };
    var cells = null, sigs = null;
    for (var t = 0; t < 60; t++) {
      var cand = shapes[rng.int(0, shapes.length - 1)];
      var sg = {};
      sg.same = sig(cand);
      sg.rot90 = sig(Fig.transformCells(cand, 'rot90'));
      sg.rot180 = sig(Fig.transformCells(cand, 'rot180'));
      sg.rot270 = sig(Fig.transformCells(cand, 'rot270'));
      sg.flipH = sig(Fig.transformCells(cand, 'flipH'));
      var vals = Object.keys(sg).map(function (k) { return sg[k]; });
      var uniq = {};
      vals.forEach(function (v) { uniq[v] = 1; });
      if (Object.keys(uniq).length === 5) { cells = cand; sigs = sg; break; }
    }
    if (!cells) { cells = shapes[0]; }
    var want = rng.pick(['rot90', 'rot180', 'rot270', 'flipH']);
    var label = { rot90: '시계 방향으로 90° 돌린 것', rot180: '시계 방향으로 180° 돌린 것',
      rot270: '시계 방향으로 270° 돌린 것', flipH: '오른쪽으로 뒤집은 것' }[want];
    var make = function (k) {
      return { svg: Fig.turnGrid(k === 'same' ? cells : Fig.transformCells(cells, k)) };
    };
    var correct = make(want);
    var wrongs = ['same', 'rot90', 'rot180', 'rot270', 'flipH'].filter(function (k) { return k !== want; }).map(make);
    return mc(rng, {
      stem: ['다음 도형을 ' + label + ' 모양을 고르시오.'],
      figs: fig(Fig.turnGrid(cells)),
      correct: correct,
      wrongs: wrongs,
      expl: '각 칸의 위치를 ' + label + ' 규칙에 맞게 옮기면 됩니다.'
    });
  });

  /* ---------------- 무늬 채우기 ---------------- */
  def('tileMissing', function (rng, cfg) {
    var type = rng.pick(['quarter', 'tri']);
    /* 같은 조각을 시계 방향으로 90°씩 돌려 가며 붙인 무늬 (좌상 → 우상 → 우하 → 좌하) */
    var params = [[0, false], [90, false], [180, false], [270, false]];
    var blank = rng.int(0, 3);
    var cells = params.map(function (p, i) {
      if (i === blank) return null;
      return { t: type, r: p[0], f: p[1] };
    });
    var ans = params[blank];
    var correct = { svg: Fig.motifCell(type, ans[0], ans[1]) };
    var wrongs = [];
    params.forEach(function (p) {
      if (p[0] === ans[0]) return;
      wrongs.push({ svg: Fig.motifCell(type, p[0], p[1]) });
    });
    wrongs.push({ svg: Fig.motifCell(type, ans[0] + 45, true) });
    wrongs.push({ svg: Fig.motifCell(type, ans[0], true) });
    return mc(rng, {
      stem: ['그림과 같이 같은 조각을 시계 방향으로 90°씩 돌려 가며 만든 무늬입니다. ', BX(), ' 자리에 알맞은 조각은 어느 것입니까?'],
      figs: fig(Fig.tiles(cells)),
      correct: correct,
      wrongs: wrongs,
      expl: '조각이 시계 방향으로 90°씩 돌아가며 놓이므로, 빈 칸에는 바로 앞 칸의 조각을 90° 더 돌린 모양이 들어갑니다.'
    });
  });

  /* ---------------- 곱셈 복면산 ---------------- */
  def('mulCipher', function (rng, cfg) {
    var d = 0, b = 0, a = 0, c = 0, found = false;
    for (var tries = 0; tries < 200 && !found; tries++) {
      d = rng.int(1, 9); b = rng.int(2, 9);
      a = 10 * d + 3;
      c = a * b;
      if (c >= 100 && c < 1000 && Math.floor(c / 10) % 10 === d) found = true;
    }
    if (!found) { d = 3; b = 4; a = 33; c = 132; }
    /* ○3 × b = c, c의 십의 자리가 ○ */
    var stem = [T('○3 × ' + b + ' = ' + c + '일 때, ○ 안에 알맞은 수를 구하시오. (○는 같은 수입니다.)')];
    return mcNum(rng, stem, [], d, '', [d + 1, d - 1, b, Math.floor(c / 100)],
      '○3 × ' + b + ' = ' + c + '이므로 ' + c + ' ÷ ' + b + ' = ' + a + '이고, ○ = ' + d + '입니다.');
  });

  /* ---------------- 규칙 찾기(표) ---------------- */
  def('ruleTable', function (rng, cfg) {
    var a = rng.int(2, 5), b = rng.int(1, 6);
    var xs = [1, 2, 3, 4], ys = xs.map(function (x) { return a * x + b; });
    var q = rng.int(5, 9);
    var ans = a * q + b;
    return mcNum(rng,
      ['규칙에 따라 수를 짝지었습니다. ', T('1→' + ys[0] + ',  2→' + ys[1] + ',  3→' + ys[2] + ',  4→' + ys[3] + '일 때, ' + q + '→'), BX()],
      [], ans, '', [ans + a, ans - b, a * q],
      '앞의 수에 ' + a + '를 곱하고 ' + b + '를 더하는 규칙입니다. ' + a + ' × ' + q + ' + ' + b + ' = ' + ans + '입니다.');
  });

  /* ---------------- 삼각형의 각 ---------------- */
  def('triangleProp', function (rng, cfg) {
    var t = cfg.tier;
    if (t === 'h') {
      var apex = rng.pick([30, 40, 50, 60, 70, 80, 100]);
      if (apex % 2) apex += 1;
      var base = (180 - apex) / 2;
      return mcNum(rng, ['이등변삼각형에서 꼭지각이 ' + apex + '°일 때, 한 밑각의 크기는 몇 도입니까?'],
        fig(Fig.triangle({ angles: [[100, 40, apex + '°']] })), base, '도', [180 - apex, base + 10, apex / 2 + 10],
        '두 밑각의 크기가 같으므로 (180 − ' + apex + ') ÷ 2 = ' + base + '°입니다.');
    }
    var a = rng.int(35, 80), b = rng.int(35, 80), c = 180 - a - b;
    if (c < 20) { a = 60; b = 60; c = 60; }
    return mcNum(rng, ['삼각형에서 두 각의 크기가 ' + a + '°와 ' + b + '°일 때, 나머지 한 각은 몇 도입니까?'],
      fig(Fig.triangle({ angles: [[100, 44, a + '°']] })), c, '도', [a + b, 180 - a, 360 - a - b],
      '삼각형 세 각의 합은 180°이므로 180 − ' + a + ' − ' + b + ' = ' + c + '°입니다.');
  });

  /* ---------------- 사각형의 성질 ---------------- */
  def('quadProp', function (rng, cfg) {
    var a = rng.int(50, 130), b = 180 - a;
    if (cfg.tier === 'h') {
      return mcNum(rng, ['사다리꼴에서 한 각이 ' + a + '°일 때, 그 각과 이웃한 아래쪽 각의 크기는 몇 도입니까?'],
        [], b, '도', [a, 360 - a, b + 10],
        '사다리꼴에서 한 변의 양 끝 각의 합은 180°이므로 180 − ' + a + ' = ' + b + '°입니다.');
    }
    return mcNum(rng, ['평행사변형에서 한 각이 ' + a + '°일 때, 그 각과 마주 보는 각의 크기는 몇 도입니까?'],
      [], a, '도', [b, 180 - a + 10, 90],
      '평행사변형에서 마주 보는 두 각의 크기는 같으므로 ' + a + '°입니다.');
  });

  /* ---------------- 막대그래프 해석(초4) ---------------- */
  def('barDeep', function (rng, cfg) {
    var labels = ['1반', '2반', '3반', '4반', '5반'];
    var vals = rng.shuffle([24, 28, 30, 32, 36]);
    var total = vals.reduce(function (a, b) { return a + b; }, 0);
    var mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals);
    if (cfg.tier === 'h') {
      return mcNum(rng, ['막대그래프에서 다섯 반의 학생 수를 모두 더하면 몇 명입니까?'],
        fig(Fig.bar(labels, vals, { unit: '명', step: 4 })), total, '명',
        [total + 4, total - 4, mx * 5],
        vals.join(' + ') + ' = ' + total + '명입니다.');
    }
    return mcNum(rng, ['막대그래프에서 학생이 가장 많은 반과 가장 적은 반의 차는 몇 명입니까?'],
      fig(Fig.bar(labels, vals, { unit: '명', step: 4 })), mx - mn, '명',
      [mx, mn, mx - mn + 4],
      '가장 많은 반은 ' + mx + '명, 가장 적은 반은 ' + mn + '명이므로 ' + (mx - mn) + '명입니다.');
  });

  /* ---------------- 혼합 계산(초5) ---------------- */
  def('mixedCalc', function (rng, cfg) {
    var a = rng.int(2, 9), b = rng.int(2, 9), c = rng.int(2, 9), d = rng.int(11, 30);
    var kind = rng.int(0, 2);
    if (kind === 0) {
      var expr = d + ' + ' + a + ' × ' + b + ' − ' + c;
      var ans = d + a * b - c;
      return mcNum(rng, ['다음을 계산하시오. ', T(expr)], [], ans, '',
        [d + a * b - c + a, (d + a) * b - c, d + a * (b - c)],
        '곱셈을 먼저 계산하면 ' + a + ' × ' + b + ' = ' + (a * b) + '이고, ' + d + ' + ' + (a * b) + ' − ' + c + ' = ' + ans + '입니다.');
    }
    if (kind === 1) {
      var e1 = a * (b + c);
      return mcNum(rng, ['다음을 계산하시오. ', T(a + ' × (' + b + ' + ' + c + ')')], [], e1, '',
        [a * b + c, a * b + a * c + a, e1 + a],
        '괄호 안을 먼저 계산하면 ' + b + ' + ' + c + ' = ' + (b + c) + '이고, ' + a + ' × ' + (b + c) + ' = ' + e1 + '입니다.');
    }
    var f = d * 2, g = a + b;
    var ans2 = f / g;
    if (ans2 !== Math.floor(ans2) || ans2 < 1) { f = g * 3; ans2 = 3; }
    return mcNum(rng, ['다음을 계산하시오. ', T(f + ' ÷ (' + a + ' + ' + b + ')')], [], ans2, '',
      [f / a + b, ans2 + 1, f - (a + b)],
      '괄호 안 ' + a + ' + ' + b + ' = ' + g + '을 먼저 계산하고 ' + f + ' ÷ ' + g + ' = ' + ans2 + '입니다.');
  });

  /* ---------------- 약수와 배수 ---------------- */
  def('divisorMultiple', function (rng, cfg) {
    var t = cfg.tier, kind = t === 'h' ? 'count' : rng.int(0, 1);
    if (kind === 'count') {
      var n = rng.int(12, 60);
      var cnt = 0;
      for (var i = 1; i <= n; i++) if (n % i === 0) cnt++;
      return mcNum(rng, [n + '의 약수는 모두 몇 개입니까?'], [], cnt, '개', [cnt + 2, cnt - 1, cnt + 1],
        n + '의 약수를 차례로 찾으면 모두 ' + cnt + '개입니다.');
    }
    if (kind === 'multiple') {
      var k = rng.pick([3, 4, 6, 7, 8, 9]), lim = rng.pick([50, 60, 100]);
      return mcNum(rng, ['1부터 ' + lim + '까지의 자연수 중에서 ' + k + '의 배수는 모두 몇 개입니까?'],
        [], Math.floor(lim / k), '개', [Math.floor(lim / k) + 1, Math.floor(lim / k) - 1, k],
        lim + ' ÷ ' + k + ' = ' + Math.floor(lim / k) + '이므로 ' + Math.floor(lim / k) + '개입니다.');
    }
    var a = rng.int(2, 9), b = rng.int(2, 9), n2 = a * b * rng.int(2, 6);
    var divs = [];
    for (var j = 1; j <= n2; j++) if (n2 % j === 0) divs.push(j);
    var d2 = divs[rng.int(0, divs.length - 1)];
    return mcNum(rng, [n2 + '의 약수 중에서 가장 큰 수는 얼마입니까?'], [], n2, '',
      [n2 / 2, n2 + 1, n2 - 1],
      '어떤 수의 약수 중 가장 큰 수는 그 수 자신이므로 ' + n2 + '입니다.');
  });

  /* ---------------- 최대공약수·최소공배수 활용 ---------------- */
  def('gcdLcm', function (rng, cfg, tier) {
    var t = cfg.tier, kind = rng.int(0, 2);
    if (kind === 0 || t === 'h') {
      var g = rng.int(2, 9), a = g * rng.int(2, 5), b = g * rng.int(2, 5);
      if (a === b) b = a + g;
      var G = gcd(a, b);
      var A = a / G, B = b / G;
      return mcNum(rng, ['사과 ' + a + '개와 귤 ' + b + '개를 남김없이 똑같이 나누어 여러 봉지에 담으려고 합니다. 가장 많은 봉지 수는 몇 봉지입니까?'],
        [], G, '봉지', [G * 2, G + 1, A * B * G],
        '최대공약수를 구하면 됩니다. ' + a + '와 ' + b + '의 최대공약수는 ' + G + '입니다.');
    }
    if (kind === 1) {
      var a2 = rng.pick([6, 8, 9, 10, 12]), b2 = rng.pick([8, 10, 12, 15]);
      if (a2 === b2) b2 = a2 + 2;
      var L = lcm(a2, b2);
      return mcNum(rng, ['두 버스가 각각 ' + a2 + '분, ' + b2 + '분 간격으로 출발합니다. 두 버스가 동시에 출발한 뒤 다시 동시에 출발할 때까지 걸리는 시간은 몇 분입니까?'],
        [], L, '분', [L * 2, gcd(a2, b2), a2 + b2],
        '최소공배수를 구하면 됩니다. ' + a2 + '와 ' + b2 + '의 최소공배수는 ' + L + '입니다.');
    }
    var w = rng.pick([12, 15, 18, 20]), h = rng.pick([8, 10, 12, 16]);
    var G2 = gcd(w, h);
    return mcNum(rng, ['가로 ' + w + 'cm, 세로 ' + h + 'cm인 직사각형을 빈틈없이 가장 큰 정사각형으로 나누려고 합니다. 정사각형의 한 변은 몇 cm입니까?'],
      [], G2, 'cm', [lcm(w, h), G2 + 2, G2 - 1],
      w + '와 ' + h + '의 최대공약수 ' + G2 + 'cm입니다.');
  });

  /* ---------------- 분수의 곱셈(초5) ---------------- */
  def('fracMul', function (rng, cfg) {
    var d1 = rng.pick([2, 3, 4, 5]), n1 = rng.int(1, d1 - 1);
    var d2 = rng.pick([3, 4, 6]), n2 = rng.int(1, d2 - 1);
    var num = n1 * n2, den = d1 * d2;
    if (cfg.tier === 'h') {
      var w = rng.int(1, 3);
      var tot = (w * d1 + n1) * n2, dd = d1 * d2;
      return Exam.mcFrac(rng, {
        stem: ['다음을 계산하시오. ', MX(w, n1, d1), ' × ', FR(n2, d2), ' = ', BX()], figs: [],
        n: tot, d: dd,
        wrongs: [[w * d1 + n1 + n2, dd], [tot, dd * 2], [tot + 1, dd], [n1 * n2, d1 + d2]],
        expl: '대분수를 가분수로 바꾸어 ' + (w * d1 + n1) + '/' + d1 + ' × ' + n2 + '/' + d2 + ' = ' + tot + '/' + dd +
          ' = ' + Exam.text(Exam.fracTok(tot, dd)) + '입니다.'
      });
    }
    return Exam.mcFrac(rng, {
      stem: ['다음을 계산하시오. ', FR(n1, d1), ' × ', FR(n2, d2), ' = ', BX()], figs: [],
      n: num, d: den,
      wrongs: [[n1 + n2, d1 + d2], [num, den * 2], [num + 1, den], [n1 * d2, d1 * n2]],
      expl: '분자끼리, 분모끼리 곱하면 ' + num + '/' + den + ' = ' + Exam.text(Exam.fracTok(num, den)) + '입니다.'
    });
  });

  /* ---------------- 소수의 곱셈(초5) ---------------- */
  def('decMul', function (rng, cfg) {
    var a = rng.int(11, 49) / 10, b = rng.int(11, 29) / 10;
    var ans = Math.round(a * b * 100) / 100;
    var A = a.toFixed(1), B = b.toFixed(1), R = String(ans);
    return Exam.mcDec(rng, {
      stem: ['다음을 계산하시오. ', T(A), ' × ', T(B), ' = ', BX()], figs: [],
      value: R, wrongs: [Math.round(ans * 10) / 10, ans * 10, Math.round(ans + 0.1), Math.round((a + b) * 10) / 10],
      expl: '소수 두 자리 수의 곱이므로 ' + A + ' × ' + B + ' = ' + R + '입니다.'
    });
  });

  /* ---------------- 어림·수의 범위 ---------------- */
  def('rangeApprox', function (rng, cfg) {
    var t = cfg.tier, kind = t === 'h' ? 'range' : rng.int(0, 1);
    if (kind === 'round') {
      var n = rng.int(1234, 9876), place = rng.pick([10, 100]);
      var r = Math.round(n / place) * place;
      return mcNum(rng, [comma(n) + '을 반올림하여 ' + (place === 10 ? '십' : '백') + '의 자리까지 나타내면 얼마입니까?'],
        [], r, '', [r + place, r - place, Math.floor(n / place) * place],
        (place === 10 ? '일의 자리' : '십의 자리') + ' 숫자를 보고 반올림하므로 ' + comma(r) + '입니다.');
    }
    if (kind === 'down') {
      var n2 = rng.int(1234, 9876), p2 = rng.pick([10, 100]);
      var d = Math.floor(n2 / p2) * p2;
      return mcNum(rng, [comma(n2) + '을 버림하여 ' + (p2 === 10 ? '십' : '백') + '의 자리까지 나타내면 얼마입니까?'],
        [], d, '', [d + p2, Math.ceil(n2 / p2) * p2, d - p2],
        '버림은 그 아래 자리를 모두 0으로 만드므로 ' + comma(d) + '입니다.');
    }
    var base = rng.int(3, 8) * 10;
    return mcNum(rng, ['반올림하여 십의 자리까지 나타내면 ' + base + '이 되는 수의 범위는 ' + (base - 5) + ' 이상 ' + (base + 5) +
      ' 미만입니다. 이 범위에 들어가는 수는 모두 몇 개입니까? (자연수)'], [], 10, '개', [9, 11, 5],
      (base - 5) + '부터 ' + (base + 4) + '까지이므로 모두 10개입니다.');
  });

  /* ---------------- 합동 ---------------- */
  def('congruence', function (rng, cfg) {
    var a = rng.int(3, 9), b = rng.int(4, 9), c = 12 - a + rng.int(0, 3);
    var shapes = ['삼각형', '사각형'];
    return mcNum(rng, ['삼각형 ㄱㄴㄷ과 삼각형 ㄹㅁㅂ이 합동입니다. 변 ㄱㄴ의 길이가 ' + a + 'cm, 변 ㄴㄷ의 길이가 ' + b +
      'cm일 때, 변 ㄹㅁ의 길이는 몇 cm입니까?'],
      [], a, 'cm', [b, a + b, b - a + 2],
      '합동인 도형에서 대응하는 변의 길이는 같으므로 변 ㄹㅁ은 변 ㄱㄴ과 같아 ' + a + 'cm입니다.');
  });

  /* ---------------- 대칭 ---------------- */
  def('symmetry', function (rng, cfg) {
    var t = cfg.tier, kind = rng.int(0, 2);
    if (kind === 0) {
      var shape = rng.pick([['정사각형', 4], ['정삼각형', 3], ['직사각형', 2], ['이등변삼각형', 1], ['원', '무수히']]);
      return mc(rng, {
        stem: [shape[0] + '의 대칭축은 몇 개입니까?'],
        figs: [],
        correct: shape[1] === '무수히' ? '무수히 많다' : shape[1] + '개',
        wrongs: ['1개', '2개', '3개', '4개', '5개', '6개', '무수히 많다'].filter(function (x) { return x !== shape[1] + '개' && x !== (shape[1] === '무수히' ? '무수히 많다' : ''); }),
        expl: shape[0] + '의 대칭축은 ' + (shape[1] === '무수히' ? '무수히 많습니다.' : shape[1] + '개입니다.')
      });
    }
    if (kind === 1) {
      return mc(rng, {
        stem: ['다음 도형 중 점대칭도형인 것은? (점 O를 중심으로 180° 돌렸을 때 처음과 겹치는 도형)'],
        figs: fig(Fig.sym('point')),
        correct: '평행사변형',
        wrongs: ['정삼각형', '이등변삼각형', '직각삼각형', '정오각형'],
        expl: '평행사변형은 점 O를 중심으로 180° 돌리면 처음과 겹칩니다.'
      });
    }
    var n = rng.pick([4, 5, 6, 8]);
    return mcNum(rng, ['정' + n + '각형은 대칭축이 모두 몇 개입니까?'], fig(Fig.polygon(n)), n, '개', [n - 1, n + 1, n * 2],
      '정' + n + '각형의 대칭축은 꼭짓점과 변의 중점을 잇는 선으로 모두 ' + n + '개입니다.');
  });

  /* ---------------- 둘레와 넓이(초5) ---------------- */
  def('perimeterArea', function (rng, cfg) {
    var t = cfg.tier, kind = t === 'h' ? 'trapezoid' : rng.int(0, 2);
    if (kind === 0) {
      var s = rng.int(4, 12);
      var q = rng.next() < 0.5 ? '둘레' : '넓이';
      var ans = q === '둘레' ? 4 * s : s * s;
      return mcNum(rng, ['한 변의 길이가 ' + s + 'cm인 정사각형의 ' + q + '는 얼마입니까?'],
        [], ans, q === '둘레' ? 'cm' : 'cm²', [q === '둘레' ? s * s : 4 * s, ans + s, ans - s],
        q === '둘레' ? '4 × ' + s + ' = ' + ans + 'cm입니다.' : s + ' × ' + s + ' = ' + ans + 'cm²입니다.');
    }
    if (kind === 1) {
      var b = rng.int(4, 12), h = rng.int(3, 9);
      var area = b * h / 2;
      return mcNum(rng, ['밑변이 ' + b + 'cm, 높이가 ' + h + 'cm인 삼각형의 넓이는 몇 cm²입니까?'],
        [], area, 'cm²', [b * h, b * h / 2 + b, b + h],
        b + ' × ' + h + ' ÷ 2 = ' + area + 'cm²입니다.');
    }
    if (kind === 2) {
      var b2 = rng.int(5, 12), h2 = rng.int(3, 9);
      return mcNum(rng, ['밑변이 ' + b2 + 'cm, 높이가 ' + h2 + 'cm인 평행사변형의 넓이는 몇 cm²입니까?'],
        [], b2 * h2, 'cm²', [b2 * h2 / 2, b2 + h2, b2 * h2 + b2],
        b2 + ' × ' + h2 + ' = ' + (b2 * h2) + 'cm²입니다.');
    }
    var a1 = rng.int(4, 8), b3 = rng.int(9, 14), h3 = rng.pick([4, 6, 8]);
    var ar = (a1 + b3) * h3 / 2;
    return mcNum(rng, ['윗변이 ' + a1 + 'cm, 아랫변이 ' + b3 + 'cm, 높이가 ' + h3 + 'cm인 사다리꼴의 넓이는 몇 cm²입니까?'],
      [], ar, 'cm²', [(a1 + b3) * h3, ar + h3, a1 * b3 / 2],
      '(' + a1 + ' + ' + b3 + ') × ' + h3 + ' ÷ 2 = ' + ar + 'cm²입니다.');
  });

  /* ---------------- 평균 ---------------- */
  def('meanValue', function (rng, cfg) {
    var t = cfg.tier, kind = t === 'h' ? 'missing' : 'basic';
    if (kind === 'basic') {
      var a = rng.int(60, 90), b = rng.int(60, 90), c = rng.int(60, 90);
      var m = (a + b + c) / 3;
      if (m !== Math.floor(m)) { c += 1; m = (a + b + c) / 3; }
      return mcNum(rng, ['세 수 ' + a + ', ' + b + ', ' + c + '의 평균은 얼마입니까?'], [], m, '',
        [a + b + c, Math.round(m) + 2, Math.round(m) - 2],
        '(' + a + ' + ' + b + ' + ' + c + ') ÷ 3 = ' + m + '입니다.');
    }
    var m2 = rng.int(70, 85), n = 4, sum = m2 * n;
    var x = rng.int(60, 90), y = rng.int(60, 90), z = rng.int(60, 90);
    var w = sum - x - y - z;
    if (w < 40 || w > 100) { x = 70; y = 80; z = 75; w = sum - 225; }
    return mcNum(rng, [n + '명의 키 평균이 ' + m2 + 'cm입니다. 세 명의 키가 ' + x + 'cm, ' + y + 'cm, ' + z +
      'cm일 때 나머지 한 명의 키는 몇 cm입니까?'], [], m2 * n - x - y - z, 'cm',
      [m2, m2 * n, m2 + x],
      n + '명의 키의 합은 ' + m2 + ' × ' + n + ' = ' + (m2 * n) + 'cm이므로 ' + (m2 * n) + ' − ' + x + ' − ' + y + ' − ' + z + ' = ' + (m2 * n - x - y - z) + 'cm입니다.');
  });

  /* ---------------- 가능성 ---------------- */
  def('chance', function (rng, cfg) {
    var r = rng.int(2, 5), b = rng.int(2, 5);
    while (r === b) b = rng.int(2, 5);
    var t = r + b;
    return Exam.mcFrac(rng, {
      stem: ['주머니에 빨간 공 ' + r + '개와 파란 공 ' + b + '개가 들어 있습니다. 공을 한 개 꺼낼 때, 빨간 공이 나올 가능성을 기약분수로 나타내시오.'],
      figs: [], n: r, d: t,
      wrongs: [[b, t], [r, b], [t, r], [r + 1, t]],
      expl: '전체 공은 ' + t + '개이고 빨간 공은 ' + r + '개이므로 가능성은 ' + r + '/' + t + '입니다.'
    });
  });

  /* ---------------- 주사위 가능성 ---------------- */
  def('diceChance', function (rng, cfg) {
    var face = rng.int(1, 6);
    var kind = rng.int(0, 1);
    if (kind === 0) {
      return Exam.mcFrac(rng, {
        stem: ['주사위를 한 번 던질 때, 눈이 ' + face + '인 면이 나올 가능성을 분수로 나타내시오.'],
        figs: fig(Fig.dice(face)), n: 1, d: 6,
        wrongs: [[face, 6], [1, face], [5, 6], [face, 5]],
        expl: '주사위의 눈은 모두 6가지이고 그중 ' + face + '는 1가지이므로 가능성은 1/6입니다.'
      });
    }
    return Exam.mcFrac(rng, {
      stem: ['주사위를 한 번 던질 때, 눈이 짝수인 면이 나올 가능성을 분수로 나타내시오.'],
      figs: fig(Fig.dice(face)), n: 3, d: 6,
      wrongs: [[1, 2], [1, 6], [3, 3], [2, 6]],
      expl: '짝수 눈은 2, 4, 6의 3가지이므로 가능성은 3/6 = 1/2입니다.'
    });
  });

  /* ---------------- 직육면체(초5·초6) ---------------- */
  def('rectSolid', function (rng, cfg) {
    var a = rng.int(3, 8), b = rng.int(2, 6), c = rng.int(2, 5);
    var vol = a * b * c;
    var surf = 2 * (a * b + b * c + c * a);
    var kind = rng.next() < 0.5 ? 'vol' : 'surf';
    return mcNum(rng, ['가로 ' + a + 'cm, 세로 ' + b + 'cm, 높이 ' + c + 'cm인 직육면체의 ' +
      (kind === 'vol' ? '부피' : '겉넓이') + '는 얼마입니까?'],
      fig(Fig.box(70, 46, 30, { labels: [a + 'cm', c + 'cm', b + 'cm'] })),
      kind === 'vol' ? vol : surf, kind === 'vol' ? 'cm³' : 'cm²',
      kind === 'vol' ? [a + b + c, vol * 2, a * b * c + a] : [vol, surf + 2, a + b + c],
      kind === 'vol' ? a + ' × ' + b + ' × ' + c + ' = ' + vol + 'cm³입니다.'
        : '2 × (' + a + '×' + b + ' + ' + b + '×' + c + ' + ' + c + '×' + a + ') = ' + surf + 'cm²입니다.');
  });

  /* ---------------- 분수 나눗셈(초6) ---------------- */
  def('fracDiv', function (rng, cfg) {
    var d1 = rng.pick([2, 3, 4, 5]), n1 = rng.int(1, d1 - 1);
    var d2 = rng.pick([2, 3, 4]), n2 = rng.int(1, d2 - 1);
    var num = n1 * d2, den = d1 * n2;
    if (cfg.tier === 'h') {
      var w = rng.int(1, 3);
      num = (w * d1 + n1) * d2;
      return Exam.mcFrac(rng, {
        stem: ['다음을 계산하시오. ', MX(w, n1, d1), ' ÷ ', FR(n2, d2), ' = ', BX()], figs: [],
        n: num, d: den,
        wrongs: [[n1 * n2, d1 * d2], [num + 1, den], [den, num], [num, den * 2]],
        expl: '나누는 수의 역수를 곱합니다. ' + (w * d1 + n1) + '/' + d1 + ' × ' + d2 + '/' + n2 + ' = ' + num + '/' + den +
          ' = ' + Exam.text(Exam.fracTok(num, den)) + '입니다.'
      });
    }
    return Exam.mcFrac(rng, {
      stem: ['다음을 계산하시오. ', FR(n1, d1), ' ÷ ', FR(n2, d2), ' = ', BX()], figs: [],
      n: num, d: den,
      wrongs: [[n1 * n2, d1 * d2], [num + 1, den], [den, num], [num, den * 2]],
      expl: '나누는 수의 분모와 분자를 바꾸어 곱하면 ' + n1 + '/' + d1 + ' × ' + d2 + '/' + n2 + ' = ' + num + '/' + den +
        ' = ' + Exam.text(Exam.fracTok(num, den)) + '입니다.'
    });
  });

  /* ---------------- 소수 나눗셈(초6) ---------------- */
  def('decDiv', function (rng, cfg) {
    var q = rng.int(11, 45) / 10, b = rng.int(11, 35) / 10;
    var a = Math.round(q * b * 100) / 100;
    var A = a.toFixed(2).replace(/0$/, ''), B = b.toFixed(1), Q = String(q);
    return Exam.mcDec(rng, {
      stem: ['다음을 계산하시오. ', T(A), ' ÷ ', T(B), ' = ', BX()], figs: [],
      value: Q, wrongs: [Math.round(q * 10) / 10, q * 10, Math.round(a + b), Math.round(q) + 1],
      expl: '나누는 수와 나누어지는 수의 소수점을 똑같이 옮겨 계산하면 ' + A + ' ÷ ' + B + ' = ' + Q + '입니다.'
    });
  });

  /* ---------------- 비와 비율(초6) ---------------- */
  def('ratioPercent', function (rng, cfg) {
    var t = cfg.tier, kind = t === 'h' ? 'pctOf' : rng.int(0, 1);
    if (kind === 'write') {
      var a = rng.int(2, 9), b = rng.int(2, 9);
      return mc(rng, {
        stem: ['사탕 ' + a + '개에 대한 초콜릿 ' + b + '개의 비를 ' + a + ' : ' + b + '라고 할 때, 사탕 수에 대한 초콜릿 수의 비율을 분수로 나타내시오.'],
        figs: [],
        correct: fracTok(b, a),
        wrongs: [fracTok(a, b), fracTok(b, a + b), fracTok(a, a + b), fracTok(a + 1, b)],
        expl: '비율 = 비교하는 양 ÷ 기준량 = ' + b + ' ÷ ' + a + ' = ' + b + '/' + a + '입니다.'
      });
    }
    if (kind === 'pct') {
      var n = rng.int(1, 9), d = rng.pick([10, 20, 25, 50]);
      var pct = n / d * 100;
      return mcNum(rng, ['비율 ' + n + '/' + d + '을 백분율로 나타내면 몇 %입니까?'], [], pct, '%',
        [pct + 10, pct - 5, pct * 2],
        n + ' ÷ ' + d + ' × 100 = ' + pct + '%입니다.');
    }
    var total = rng.pick([200, 300, 400, 500]), p = rng.pick([15, 20, 25, 30, 40]);
    return mcNum(rng, ['전체 ' + total + '명 중 ' + p + '%가 안경을 썼습니다. 안경을 쓴 학생은 몇 명입니까?'],
      [], total * p / 100, '명', [total * p / 100 + 10, total - p, total / p],
      total + ' × ' + p + '/100 = ' + (total * p / 100) + '명입니다.');
  });

  /* ---------------- 비례식·비례배분(초6) ---------------- */
  def('proportion', function (rng, cfg) {
    var t = cfg.tier, kind = t === 'h' ? 'share' : 'blank';
    if (kind === 'blank') {
      var a = rng.int(2, 6), b = rng.int(2, 6), k = rng.int(2, 5);
      var x = b * k;
      return mcNum(rng, ['비례식 ' + a + ' : ' + b + ' = ' + (a * k) + ' : ', BX(), '에서 ', BX(), ' 안에 알맞은 수는 얼마입니까?'],
        [], x, '', [x + a, a * k, b + k],
        '안쪽 두 수의 곱과 바깥쪽 두 수의 곱이 같으므로 ' + b + ' × ' + (a * k) + ' ÷ ' + a + ' = ' + x + '입니다.');
    }
    var r1 = rng.int(1, 4), r2 = rng.int(2, 6);
    var parts = r1 + r2;
    var total = parts * rng.int(4, 12);
    var ans = total * r1 / parts;
    return mcNum(rng, [total + '개의 사탕을 ' + r1 + ' : ' + r2 + '로 나누어 가질 때, ' + r1 + '에 해당하는 양은 몇 개입니까?'],
      [], ans, '개', [total * r2 / parts, total / parts, Math.round(ans) + 5],
      '전체를 ' + parts + '로 나누면 한 부분은 ' + (total / parts) + '개이므로 ' + r1 + '부분은 ' + ans + '개입니다.');
  });

  /* ---------------- 원의 넓이(초6) ---------------- */
  def('circleArea', function (rng, cfg) {
    var t = cfg.tier, kind = t === 'h' ? 'shade' : rng.int(0, 1);
    var PI = 3.14;
    if (kind === 'area') {
      var r = rng.pick([2, 3, 4, 5, 10]);
      return mcNum(rng, ['반지름이 ' + r + 'cm인 원의 넓이는 몇 cm²입니까? (원주율 3.14)'],
        fig(Fig.circle({ r: 46, radius: r + 'cm' })), Math.round(r * r * PI * 100) / 100, 'cm²',
        [Math.round(2 * r * PI * 100) / 100, Math.round(r * r * PI * 10) / 10, r * r * 3],
        r + ' × ' + r + ' × 3.14 = ' + (Math.round(r * r * PI * 100) / 100) + 'cm²입니다.');
    }
    if (kind === 'round') {
      var r2 = rng.pick([3, 4, 5, 6, 8]);
      return mcNum(rng, ['지름이 ' + (2 * r2) + 'cm인 원의 둘레는 몇 cm입니까? (원주율 3.14)'],
        fig(Fig.circle({ r: 46, diameter: (2 * r2) + 'cm' })), Math.round(2 * r2 * PI * 100) / 100, 'cm',
        [Math.round(r2 * r2 * PI * 100) / 100, Math.round(r2 * PI * 100) / 100, 2 * r2 * 3],
        (2 * r2) + ' × 3.14 = ' + (Math.round(2 * r2 * PI * 100) / 100) + 'cm입니다.');
    }
    var s = 10;
    return mcNum(rng, ['한 변이 10cm인 정사각형 안에 가장 큰 원을 그렸습니다. 색칠하지 않은 부분(정사각형에서 원을 뺀 부분)의 넓이는 몇 cm²입니까? (원주율 3.14)'],
      fig(Fig.circleInSquare('inscribed')), Math.round((100 - 78.5) * 100) / 100, 'cm²',
      [78.5, 100, 21],
      '정사각형 넓이 100cm²에서 원의 넓이 5 × 5 × 3.14 = 78.5cm²를 빼면 21.5cm²입니다.');
  });

  /* ---------------- 원기둥·원뿔·구(초6) ---------------- */
  def('cylinderSolid', function (rng, cfg) {
    var t = cfg.tier, kind = t === 'h' ? 'volume' : rng.int(0, 2);
    var PI = 3.14;
    if (kind === 'volume') {
      var r = rng.pick([2, 3, 4, 5]), h = rng.pick([5, 10, 20]);
      var v = Math.round(r * r * PI * h * 100) / 100;
      return mcNum(rng, ['밑면의 반지름이 ' + r + 'cm, 높이가 ' + h + 'cm인 원기둥의 부피는 몇 cm³입니까? (원주율 3.14)'],
        fig(Fig.cylinder(34, 70, { labels: [r + 'cm', h + 'cm'] })), v, 'cm³',
        [Math.round(2 * r * PI * h * 100) / 100, Math.round(v / 3 * 100) / 100, Math.round(r * r * 3 * h)],
        '밑넓이 ' + r + '×' + r + '×3.14 = ' + (Math.round(r * r * PI * 100) / 100) + 'cm²에 높이 ' + h + '를 곱하면 ' + v + 'cm³입니다.');
    }
    if (kind === 'parts') {
      return mcNum(rng, ['원기둥에서 밑면은 몇 개입니까?'], fig(Fig.cylinder(34, 70)), 2, '개', [1, 3, 4],
        '원기둥은 위와 아래에 밑면이 하나씩 있어 모두 2개입니다.');
    }
    return mcNum(rng, ['반지름이 ' + 3 + 'cm인 구의 반지름은 몇 cm입니까?'], fig(Fig.sphere(46)), 3, 'cm', [6, 9, 3 * 3],
      '구의 반지름은 중심에서 겉면까지의 거리이므로 3cm입니다.');
  });

  /* ---------------- 띠그래프·원그래프(초6) ---------------- */
  def('bandPie', function (rng, cfg) {
    var parts = [{ label: '축구', v: 40 }, { label: '야구', v: 25 }, { label: '농구', v: 20 }, { label: '기타', v: 15 }];
    var total = rng.pick([200, 400]);
    if (cfg.tier === 'h') {
      return mcNum(rng, ['띠그래프는 전체 ' + total + '명 중에서 좋아하는 운동을 나타낸 것입니다. 축구를 좋아하는 학생은 몇 명입니까? (축구 40%)'],
        fig(Fig.band(parts, { title: '좋아하는 운동' })), total * 0.4, '명',
        [total * 0.25, total * 0.4 / 2, total * 0.15],
        total + ' × 0.4 = ' + (total * 0.4) + '명입니다.');
    }
    var i = rng.int(1, 3);
    return mcNum(rng, ['원그래프에서 ' + parts[i].label + '를 좋아하는 학생은 전체의 몇 %입니까?'],
      fig(Fig.pie(parts)), parts[i].v, '%',
      [parts[i].v + 5, 100 - parts[i].v, parts[i].v - 5],
      '원그래프에서 ' + parts[i].label + '가 차지하는 비율은 ' + parts[i].v + '%입니다.');
  });

  /* ---------------- 경우의 수(초6) ---------------- */
  def('caseCount', function (rng, cfg) {
    var t = cfg.tier, kind = t === 'h' ? 'three' : rng.int(0, 1);
    if (kind === 'pair') {
      var n = rng.pick([3, 4, 5]);
      return mcNum(rng, ['학생 ' + n + '명 중에서 대표 2명을 뽑는 경우의 수는 몇 가지입니까?'],
        [], n * (n - 1) / 2, '가지', [n * (n - 1), n * n, n + 1],
        n + ' × ' + (n - 1) + ' ÷ 2 = ' + (n * (n - 1) / 2) + '가지입니다.');
    }
    if (kind === 'path') {
      return mcNum(rng, ['집에서 학교까지 가는 길이 3가지, 학교에서 도서관까지 가는 길이 4가지입니다. 집에서 도서관까지 가는 경우의 수는 몇 가지입니까?'],
        [], 12, '가지', [7, 3 * 3, 4 * 4],
        '3 × 4 = 12가지입니다.');
    }
    var d = rng.pick([3, 4, 5]);
    return mcNum(rng, ['0, 1, 2, ' + d + ' 중에서 서로 다른 숫자 카드 3장을 골라 세 자리 수를 만들 때, 만들 수 있는 수는 모두 몇 개입니까? (0은 맨 앞에 올 수 없습니다.)'],
      [], 18, '개', [24, 12, 36],
      '백의 자리에는 0이 올 수 없으므로 3가지, 십의 자리 3가지, 일의 자리 2가지이므로 3 × 3 × 2 = 18개입니다.');
  });

  /* ---------------- 각기둥·각뿔(초6) ---------------- */
  def('prismPyramid', function (rng, cfg) {
    var n = rng.pick([3, 4, 5]);
    if (cfg.tier === 'h') {
      return mcNum(rng, [n + '각뿔의 꼭짓점의 수와 모서리의 수의 합은 얼마입니까?'],
        [], (n + 1) + (n * 2), '', [n + 1 + n, n * 2, (n + 2) + n * 2],
        n + '각뿔의 꼭짓점은 ' + (n + 1) + '개, 모서리는 ' + (2 * n) + '개이므로 ' + ((n + 1) + 2 * n) + '개입니다.');
    }
    var kind = rng.int(0, 1);
    if (kind === 0) {
      return mcNum(rng, [n + '각기둥의 면의 수는 몇 개입니까?'], [], n + 2, '개', [n, n + 1, n * 2],
        '옆면 ' + n + '개와 밑면 2개를 더해 ' + (n + 2) + '개입니다.');
    }
    return mcNum(rng, [n + '각기둥의 모서리의 수는 몇 개입니까?'], [], n * 3, '개', [n * 2, n + 2, n * 3 + 3],
      '밑면의 모서리 ' + n + '개가 위아래로 있어 ' + (n * 2) + '개, 옆면의 모서리 ' + n + '개를 더해 ' + (n * 3) + '개입니다.');
  });

  /* ---------------- 쌓기나무(공간과 입체) ---------------- */
  def('cubeStack', function (rng, cfg) {
    var cols = rng.shuffle([3, 2, 1, 2]);
    if (cfg.tier === 'h') { cols = [3, 1, 2, 1]; }
    var total = cols.reduce(function (a, b) { return a + b; }, 0);
    return mcNum(rng, ['다음과 같이 쌓은 쌓기나무는 모두 몇 개입니까? (보이지 않는 곳에도 빠짐없이 쌓여 있습니다.)'],
      fig(Fig.cubes(cols)), total, '개', [total + 1, total - 1, total + 2],
      '줄마다 높이가 ' + cols.join(', ') + '이므로 모두 ' + total + '개입니다.');
  });
})();
