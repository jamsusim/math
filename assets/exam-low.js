/* exam-low.js — 초1·초2·초3 심화·경시 문제 생성기 (Exam.GEN 에 등록) */
(function () {
  'use strict';
  if (typeof Exam === 'undefined') return;
  var T = Exam.T, FR = Exam.FR, MX = Exam.MX, BX = Exam.BX, FIG = Exam.FIG;
  var mc = Exam.mc, short = Exam.short, mcNum = Exam.mcNum, shortNum = Exam.shortNum;
  var def = Exam.def, gcd = Exam.gcd;

  function fig(svg) { return svg ? [FIG(svg)] : []; }

  /* ---------------- 숫자 카드 ---------------- */
  def('numCard', function (rng, cfg) {
    var g = cfg.grade, n = g <= 1 ? 2 : (g === 2 ? 3 : 4);
    var pool = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    var digs = pool.slice(0, n);
    if (g >= 3 && rng.next() < 0.45) digs[n - 1] = 0;
    var asc = digs.slice().sort(function (a, b) { return a - b; });
    var big = Number(asc.slice().reverse().join(''));
    var small;
    if (asc[0] !== 0) small = Number(asc.join(''));
    else {
      var i = 0; while (asc[i] === 0) i++;
      var out = [asc[i]];
      for (var k = 0; k < asc.length; k++) if (k !== i) out.push(asc[k]);
      small = Number(out.join(''));
    }
    var diff = big - small;
    return mcNum(rng,
      ['숫자 카드 ', T(asc.join(', ')), Exam.josa(asc[0], '을', '를') + ' 한 번씩만 사용하여 만들 수 있는 가장 큰 수와 가장 작은 수의 차를 구하시오.'],
      [], diff, '',
      Exam.numWrongs(diff, [big + small, big, small]),
      '가장 큰 수는 ' + big + ', 가장 작은 수는 ' + small + '이므로 ' + big + ' − ' + small + ' = ' + diff + '입니다.');
  });

  /* ---------------- 역산(□를 구하기) ---------------- */
  def('reverseOp', function (rng, cfg) {
    var g = cfg.grade, t = cfg.tier;
    if (g <= 1) {
      var b1 = rng.int(12, 38), a1 = rng.int(21, 60);
      return mcNum(rng,
        ['어떤 수에 ', T(b1), Exam.josa(b1, '을', '를') + ' 더했더니 ', T(a1), Exam.josa(a1, '이', '가') + ' 되었습니다. 어떤 수는 얼마입니까?'],
        [], a1 - b1, '',
        [a1 + b1, a1, b1, a1 - b1 + 10],
        a1 + ' − ' + b1 + ' = ' + (a1 - b1) + '입니다.');
    }
    if (g === 2 || t !== 'h') {
      var b2 = rng.int(3, 8), q2 = rng.int(4, 9), a2 = b2 * q2;
      return mcNum(rng,
        ['어떤 수를 ', T(b2), '배 했더니 ', T(a2), Exam.josa(a2, '이', '가') + ' 되었습니다. 어떤 수는 얼마입니까?'],
        [], q2, '',
        [a2 + b2, a2 - b2, q2 + 2, q2 - 1],
        a2 + ' ÷ ' + b2 + ' = ' + q2 + '입니다.');
    }
    var b3 = rng.int(3, 6), k3 = rng.int(4, 9), c3 = rng.int(7, 20), r3 = b3 * k3 + c3;
    return shortNum(rng,
      ['어떤 수를 ', T(b3), '배 하고 ', T(c3), Exam.josa(c3, '을', '를') + ' 더했더니 ', T(r3), Exam.josa(r3, '이', '가') + ' 되었습니다. 어떤 수는 얼마입니까?'],
      [], k3, '',
      '(' + r3 + ' − ' + c3 + ') ÷ ' + b3 + ' = ' + k3 + '입니다.');
  });

  /* ---------------- 수의 규칙 ---------------- */
  def('seqRule', function (rng, cfg) {
    var g = cfg.grade, t = cfg.tier;
    if (g <= 1) {
      var d = rng.int(2, 5);
      var st = d * 5 + rng.int(1, 9);
      if (rng.next() < 0.3) { d = -d; st = Math.abs(d) * 5 + rng.int(1, 9); }
      var arr = [], v = st;
      for (var i = 0; i < 5; i++) { arr.push(v); v += d; }
      if (arr[4] < 0) { d = Math.abs(d); }
      var hole = rng.int(2, 3), out = arr.slice();
      var ans = out[hole]; out[hole] = '?';
      return mcNum(rng,
        ['다음 수를 차례로 늘어놓은 규칙을 보고 ', BX(), ' 안에 알맞은 수를 구하시오. ',
          T(out.join(', '))],
        [], ans, '',
        Exam.numWrongs(ans, [ans + d, ans - d]),
        '앞의 수에 ' + (d > 0 ? '' : '') + d + '씩 ' + (d > 0 ? '더해' : '빼') + ' 가는 규칙입니다.');
    }
    if (t === 'h') {
      var a0 = rng.int(1, 3), k = rng.int(2, 3), add = rng.int(1, 3);
      var seq = [], cur = a0;
      for (var j = 0; j < 5; j++) { seq.push(cur); cur = cur * k + add; }
      return mcNum(rng,
        ['다음 수의 배열에서 규칙을 찾아 여섯째 수를 구하시오. ', T(seq.join(', ')), ', ', BX()],
        [], seq[4] * k + add, '',
        Exam.numWrongs(seq[4] * k + add),
        '앞의 수를 ' + k + '배 하고 ' + add + '을 더하는 규칙입니다. ' + seq[4] + ' × ' + k + ' + ' + add + ' = ' + (seq[4] * k + add) + '입니다.');
    }
    var s2 = rng.int(2, 12), d2 = rng.int(3, 9), n2 = 5;
    var arr2 = [], v2 = s2;
    for (var m = 0; m < n2; m++) { arr2.push(v2); v2 += d2; }
    return mcNum(rng,
      ['수의 배열 ', T(arr2.join(', ')), '에서 열째 수를 구하시오.'],
      [], s2 + d2 * 9, '',
      Exam.numWrongs(s2 + d2 * 9),
      '첫째 수 ' + s2 + '에서 시작하여 ' + d2 + '씩 커지므로 열째 수는 ' + s2 + ' + ' + d2 + ' × 9 = ' + (s2 + d2 * 9) + '입니다.');
  });

  /* ---------------- 시계 ---------------- */
  def('clockRead', function (rng, cfg) {
    var g = cfg.grade;
    if (g <= 1) {
      var h = rng.int(1, 12), mm = rng.pick([0, 30]);
      var after = rng.pick([30, 60]);
      var tot = h * 60 + mm + after;
      var nh = Math.floor(tot / 60) % 12; if (nh === 0) nh = 12;
      var nm = tot % 60;
      return Exam.mcTime(rng,
        ['그림의 시계가 나타내는 시각에서 ' + after + '분 후의 시각은 몇 시 몇 분입니까?'],
        fig(Fig.clock(h, mm)), nh, nm,
        '지금은 ' + h + '시 ' + (mm === 0 ? '정각' : mm + '분') + '이고, ' + after + '분 후는 ' +
        nh + '시 ' + nm + '분입니다.');
    }
    var h2 = rng.int(1, 11);
    if (cfg.tier === 'h') {
      var startM = rng.pick([40, 50]);
      var dur = rng.pick([25, 35, 45]);
      var t1 = h2 * 60 + startM, t2 = t1 + dur;
      var eh = Math.floor(t2 / 60), em = t2 % 60;
      return Exam.mcTime(rng,
        ['민수는 ' + h2 + '시 ' + startM + '분에 집을 나와 ' + dur + '분 동안 걸어서 도서관에 도착했습니다. 도서관에 도착한 시각은 몇 시 몇 분입니까?'],
        [], eh, em,
        startM + '분 + ' + dur + '분 = ' + (startM + dur) + '분이므로 ' + eh + '시 ' + em + '분입니다.');
    }
    var sh = rng.int(9, 12), sm = rng.pick([10, 20, 40, 50]), addM = rng.pick([20, 30, 40]);
    var tt = sh * 60 + sm + addM;
    var rh = Math.floor(tt / 60), rm = tt % 60;
    return Exam.mcTime(rng,
      ['그림의 시계보다 ' + addM + '분 후의 시각은 몇 시 몇 분입니까?'],
      fig(Fig.clock(sh, sm)), rh, rm,
      sm + '분 + ' + addM + '분 = ' + (sm + addM) + '분이므로 ' + rh + '시 ' + rm + '분입니다.');
  });

  /* ---------------- 도형 개수 세기 ---------------- */
  def('shapeCount', function (rng, cfg) {
    var g = cfg.grade;
    if (g <= 1) {
      var kind = rng.pick(['tri3', 'sq2', 'tri2', 'sq3']);
      var table = {
        tri3: [6, '삼각형', '작은 삼각형 3개, 두 개씩 합한 삼각형 3개로 모두 6개입니다.'],
        sq2: [5, '사각형', '작은 사각형 4개와 큰 사각형 1개로 모두 5개입니다.'],
        tri2: [3, '삼각형', '왼쪽·오른쪽 삼각형 2개와 전체 삼각형 1개로 모두 3개입니다.'],
        sq3: [6, '사각형', '낱개 사각형 3개, 두 개씩 합한 2개, 전체 1개로 모두 6개입니다.']
      };
      var t1 = table[kind];
      return mcNum(rng, ['다음 그림에서 크고 작은 ' + t1[1] + '은 모두 몇 개입니까?'],
        fig(Fig.count(kind)), t1[0], '개', Exam.numWrongs(t1[0]), t1[2]);
    }
    var c = rng.pick([['sq2', 5, '사각형', '작은 사각형 4개와 큰 사각형 1개로 5개입니다.'],
      ['tri3', 6, '삼각형', '작은 삼각형 3개와 두 개를 합한 삼각형 3개로 6개입니다.'],
      ['sq3', 6, '사각형', '낱개 3개, 두 개씩 합한 2개, 전체 1개로 6개입니다.'],
      ['tri2', 3, '삼각형', '작은 삼각형 2개와 전체 1개로 3개입니다.']]);
    return mcNum(rng, ['다음 그림에서 크고 작은 ' + c[2] + '은 모두 몇 개입니까?'],
      fig(Fig.count(c[0])), c[1], '개', Exam.numWrongs(c[1]), c[3]);
  });

  /* ---------------- 무늬(모양) 규칙 ---------------- */
  def('beadPattern', function (rng, cfg) {
    var g = cfg.grade;
    var shapeName = { c: '동그라미', t: '세모', s: '네모' };
    var colorName = { 1: '노란', 2: '파란' };
    var kinds = rng.shuffle(['c', 't', 's']);
    var period = g <= 1 ? 3 : 4;
    var pat = [];
    for (var i = 0; i < period; i++) pat.push({ k: kinds[i % 3], c: (i % 2) + 1 });
    if (g >= 2 && rng.next() < 0.5) { pat[1].c = 1; pat[2].c = 2; }
    var len = g <= 1 ? 7 : 9;
    var specs = [];
    for (var j = 0; j < len; j++) specs.push(pat[j % period]);
    specs.push({ k: '?' });
    var answer = pat[len % period];
    var ansName = colorName[answer.c] + ' ' + shapeName[answer.k];
    var all = [];
    [1, 2].forEach(function (c) {
      ['c', 't', 's'].forEach(function (k) {
        var nm = colorName[c] + ' ' + shapeName[k];
        if (nm !== ansName) all.push(nm);
      });
    });
    var pos = (len + 1) + '번째';
    return mc(rng, {
      stem: [pos + '에 올 모양은 무엇입니까? (같은 모양이 되풀이됩니다.)'],
      figs: fig(Fig.beadSeq(specs)),
      correct: ansName,
      wrongs: all,
      expl: '모양이 ' + pat.map(function (p) { return colorName[p.c] + ' ' + shapeName[p.k]; }).join(' → ') +
        ' 순서로 되풀이되므로 ' + pos + '에는 ' + ansName + '이 옵니다.'
    });
  });

  /* ---------------- 똑같이 나누기 ---------------- */
  def('shareCandy', function (rng, cfg) {
    var g = cfg.grade, t = cfg.tier;
    if (g <= 1) {
      var people = rng.int(2, 5), each = rng.int(2, 6), total = people * each;
      return mcNum(rng, ['사탕 ' + total + '개를 ' + people + '명이 똑같이 나누어 먹으면 한 명은 몇 개를 먹게 됩니까?'],
        [], each, '개', [total - people, each + 1, each - 1, total],
        total + ' ÷ ' + people + ' = ' + each + '개입니다.');
    }
    if (g === 2) {
      var per = rng.int(3, 9), bags = rng.int(3, 8), tot = per * bags;
      return mcNum(rng, ['구슬이 ' + tot + '개 있습니다. 한 봉지에 ' + per + '개씩 담으면 몇 봉지가 됩니까?'],
        [], bags, '봉지', [bags + 1, bags - 1, per, tot - per],
        tot + ' ÷ ' + per + ' = ' + bags + '봉지입니다.');
    }
    var p3 = rng.int(4, 7), e3 = rng.int(5, 9), extra = rng.int(1, p3 - 1);
    var tot3 = p3 * e3 + extra;
    return mc(rng, {
      stem: ['사탕 ' + tot3 + '개를 ' + p3 + '명에게 똑같이 나누어 주려고 합니다. 한 명에게 몇 개씩 주고 몇 개가 남습니까?'],
      figs: [],
      correct: e3 + '개씩 주고 ' + extra + '개 남음',
      wrongs: [(e3 + 1) + '개씩 주고 ' + (p3 - extra) + '개 남음', e3 + '개씩 주고 ' + (extra + 1) + '개 남음',
        (e3 - 1) + '개씩 주고 ' + extra + '개 남음', (e3 + 1) + '개씩 주고 ' + extra + '개 남음',
        (e3 + 2) + '개씩 주고 ' + extra + '개 남음', e3 + '개씩 주고 ' + (extra + 2) + '개 남음'],
      expl: tot3 + ' ÷ ' + p3 + ' = ' + e3 + ' … ' + extra + '이므로 한 명에게 ' + e3 + '개씩 주고 ' + extra + '개가 남습니다.'
    });
  });

  /* ---------------- 줄 세우기·나이 ---------------- */
  def('logicOrder', function (rng, cfg) {
    var g = cfg.grade;
    if (g <= 1) {
      var front = rng.int(2, 7);
      return mcNum(rng, ['줄을 서 있는데 지민이 앞에 ' + front + '명이 있습니다. 지민이는 앞에서 몇 번째입니까?'],
        [], front + 1, '번째', [front, front + 2, front - 1],
        '앞에 ' + front + '명이 있으므로 지민이는 ' + (front + 1) + '번째입니다.');
    }
    if (g === 2) {
      var total = rng.int(9, 15), back = rng.int(2, 5);
      return mcNum(rng, ['한 줄로 서 있는 ' + total + '명 중에서 지우는 뒤에서 ' + back + '번째입니다. 지우는 앞에서 몇 번째입니까?'],
        [], total - back + 1, '번째', [back, total - back, back + 1],
        total + ' − ' + back + ' + 1 = ' + (total - back + 1) + '번째입니다.');
    }
    var a = rng.int(9, 12), b = a + rng.int(2, 4), c = a - rng.int(1, 3);
    return mcNum(rng, ['세 사람의 나이를 더하면 ' + (a + b + c) + '살입니다. 지우는 민수보다 ' + (b - a) + '살 적고, 민수는 ' + b + '살입니다. 지우는 몇 살입니까?'],
      [], a, '살', [b, c, a + 1, a - 1],
      '민수가 ' + b + '살이고 지우는 민수보다 ' + (b - a) + '살 적으므로 ' + b + ' − ' + (b - a) + ' = ' + a + '살입니다.');
  });

  /* ---------------- 동전·금액 ---------------- */
  def('coinsMoney', function (rng, cfg) {
    var g = cfg.grade;
    if (g <= 1) {
      var c100 = rng.int(1, 4), c50 = rng.int(1, 3), c10 = rng.int(1, 5);
      var sum = c100 * 100 + c50 * 50 + c10 * 10;
      return mcNum(rng, ['100원짜리 동전 ' + c100 + '개, 50원짜리 동전 ' + c50 + '개, 10원짜리 동전 ' + c10 +
        '개를 모두 모으면 얼마입니까?'], [], sum, '원', [sum + 100, sum - 50, sum + 10],
        c100 * 100 + ' + ' + c50 * 50 + ' + ' + c10 * 10 + ' = ' + sum + '원입니다.');
    }
    if (g === 2) {
      var p500 = rng.int(1, 3), p100 = rng.int(1, 4), p50 = rng.int(0, 3);
      var tot = p500 * 500 + p100 * 100 + p50 * 50;
      return mcNum(rng, ['500원짜리 ' + p500 + '개, 100원짜리 ' + p100 + '개, 50원짜리 ' + p50 +
        '개로 만들 수 있는 금액은 얼마입니까?'], [], tot, '원', [tot + 100, tot - 50, tot + 50],
        p500 * 500 + ' + ' + p100 * 100 + ' + ' + p50 * 50 + ' = ' + tot + '원입니다.');
    }
    var have = rng.pick([1000, 2000]), price = rng.int(3, 9) * 100 + rng.int(1, 9) * 10;
    return mcNum(rng, [have + '원을 가지고 ' + price + '원짜리 공책을 샀습니다. 거스름돈은 얼마입니까?'],
      [], have - price, '원', [have - price + 100, have - price - 10, price],
      have + ' − ' + price + ' = ' + (have - price) + '원입니다.');
  });

  /* ---------------- 자릿수 ---------------- */
  def('placeValue', function (rng, cfg) {
    var g = cfg.grade;
    if (g <= 2) {
      var hd = rng.int(1, 9), td = rng.int(0, 9), od = rng.int(0, 9);
      var val = hd * 100 + td * 10 + od;
      return mcNum(rng, ['백의 자리 숫자가 ' + hd + ', 십의 자리 숫자가 ' + td + ', 일의 자리 숫자가 ' + od + '인 수는 얼마입니까?'],
        [], val, '', [td * 100 + hd * 10 + od, hd * 100 + od * 10 + td, val + 10],
        '백의 자리 ' + hd + ', 십의 자리 ' + td + ', 일의 자리 ' + od + '이므로 ' + val + '입니다.');
    }
    if (cfg.tier === 'h') {
      var maxD = 9, minD = 1;
      var sum = rng.int(13, 17);
      var a = Math.min(9, sum - 1 - 1), b = Math.min(9, sum - a - 1), c = sum - a - b;
      if (c < 1) { a = 9; b = sum - 10; c = 1; }
      var big = a * 100 + b * 10 + c;
      return mcNum(rng, ['각 자리 숫자의 합이 ' + sum + '인 세 자리 수 중에서 가장 큰 수는 얼마입니까?'],
        [], big, '', [a * 100 + c * 10 + b, (a - 1) * 100 + 9 * 10 + (sum - a + 1 - 9), big - 100],
        '백의 자리에 가장 큰 숫자 ' + a + '를 놓고, 십의 자리에 ' + b + ', 일의 자리에 ' + c + '를 놓으면 ' + big + '입니다.');
    }
    var number = rng.int(100, 999), d = rng.pick([1, 10, 100]);
    var digit = Math.floor(number / d) % 10;
    return mcNum(rng, ['수 ' + number + '에서 ' + (d === 100 ? '백' : d === 10 ? '십' : '일') + '의 자리 숫자는 얼마입니까?'],
      [], digit, '', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (x) { return x !== digit; }),
      number + '의 ' + (d === 100 ? '백' : d === 10 ? '십' : '일') + '의 자리 숫자는 ' + digit + '입니다.');
  });

  /* ---------------- 수 읽기 ---------------- */
  def('numRead', function (rng, cfg) {
    var g = cfg.grade;
    function read4(th, hu, te, on) {
      return th + '천' + hu + '백' + te + '십' + on;
    }
    var d4 = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
    var n2 = d4[0] * 1000 + d4[1] * 100 + d4[2] * 10 + d4[3];
    if (g <= 2) {
      var correct = read4(d4[0], d4[1], d4[2], d4[3]);
      var perm = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).filter(function (x) { return d4.indexOf(x) < 0; });
      if (!perm.length) perm = [d4[0]];
      var wrongs = [
        read4(d4[1], d4[0], d4[2], d4[3]),
        read4(d4[0], d4[1], d4[3], d4[2]),
        read4(d4[0], d4[2], d4[1], d4[3]),
        read4(perm[0], d4[1], d4[2], d4[3]),
        read4(d4[0], d4[1], d4[2], perm[0])
      ];
      return mc(rng, {
        stem: ['수 ' + n2 + '을 바르게 읽은 것은 어느 것입니까?'],
        figs: [], correct: correct, wrongs: wrongs,
        expl: n2 + '은 ' + correct + '이라고 읽습니다.'
      });
    }
    var man = d4[0] + 1 > 9 ? 9 : d4[0], chun = d4[1], bek = d4[2];
    var num = man * 10000 + chun * 1000 + bek * 100;
    var nm = man + '만 ' + chun + '천 ' + bek + '백';
    return mc(rng, {
      stem: ['수 ' + num + '을 바르게 읽은 것은 어느 것입니까?'],
      figs: [], correct: nm,
      wrongs: [
        man + '만 ' + chun + '백 ' + bek + '천',
        chun + '만 ' + man + '천 ' + bek + '백',
        man + '만 ' + chun + '천 ' + bek + '십',
        (man * 10) + '만 ' + chun + '천 ' + bek + '백',
        man + '천 ' + chun + '만 ' + bek + '백'
      ],
      expl: num + '은 ' + nm + '이라고 읽습니다.'
    });
  });

  /* ---------------- 길이·들이·무게 ---------------- */
  def('measureConv', function (rng, cfg) {
    var g = cfg.grade, t = cfg.tier;
    if (g <= 2) {
      var m = rng.int(1, 9), cm = rng.int(1, 99);
      var tot = m * 100 + cm;
      return mcNum(rng, [m + 'm ' + cm + 'cm는 몇 cm입니까?'], [], tot, 'cm',
        [m * 10 + cm, tot + 10, tot - 10],
        '1m = 100cm이므로 ' + m + 'm ' + cm + 'cm = ' + m + ' × 100 + ' + cm + ' = ' + tot + 'cm입니다.');
    }
    if (t === 'h') {
      var kg = rng.int(1, 9), gg = rng.int(1, 9) * 100 + rng.int(0, 9) * 10;
      var gtot = kg * 1000 + gg;
      var correct = kg + 'kg ' + gg + 'g';
      return mc(rng, {
        stem: ['무게가 ' + gtot + 'g인 상자는 몇 kg 몇 g입니까?'],
        figs: [],
        correct: correct,
        wrongs: [(kg + 1) + 'kg ' + gg + 'g', kg + 'kg ' + (gg + 100) + 'g', (kg + 10) + 'kg ' + gg + 'g',
          kg + 'kg ' + Math.max(1, gg - 100) + 'g'],
        expl: '1000g = 1kg이므로 ' + gtot + 'g = ' + correct + '입니다.'
      });
    }
    var km = rng.int(1, 5), m2 = rng.int(1, 9) * 100;
    var totm = km * 1000 + m2;
    return mcNum(rng, [km + 'km ' + m2 + 'm는 몇 m입니까?'], [], totm, 'm',
      [km * 100 + m2, totm + 100, totm - 100],
      '1km = 1000m이므로 ' + km + 'km ' + m2 + 'm = ' + totm + 'm입니다.');
  });

  /* ---------------- 시각과 시간 계산 ---------------- */
  def('timeCalc', function (rng, cfg) {
    var g = cfg.grade;
    if (g <= 2) {
      var h = rng.int(1, 11), mi = rng.pick([10, 20, 40, 50]), add = rng.pick([20, 30, 40]);
      var tt = h * 60 + mi + add, rh = Math.floor(tt / 60), rm = tt % 60;
      return Exam.mcTime(rng,
        [h + '시 ' + mi + '분에서 ' + add + '분 후의 시각은 몇 시 몇 분입니까?'],
        [], rh, rm,
        mi + ' + ' + add + ' = ' + (mi + add) + '분이므로 ' + rh + '시 ' + rm + '분입니다.');
    }
    var hh = rng.int(2, 4), mm2 = rng.int(20, 50), sub = rng.pick([20, 30, 45]);
    var t1 = hh * 60 + mm2, t2 = t1 - sub;
    var ch = Math.floor(t2 / 60), cm = t2 % 60;
    function dur(n) { return n + '시간 ' + cm + '분'; }
    return mc(rng, {
      stem: [hh + '시간 ' + mm2 + '분에서 ' + sub + '분을 빼면 몇 시간 몇 분입니까?'],
      figs: [],
      correct: dur(ch),
      wrongs: [dur(ch + 1), dur(ch - 1 < 0 ? 0 : ch - 1), (ch) + '시간 ' + ((cm + 10) % 60) + '분',
        (ch + 1) + '시간 ' + ((cm + 5) % 60) + '분', (hh) + '시간 ' + ((mm2 + sub) % 60) + '분'],
      expl: hh + '시간 ' + mm2 + '분 = ' + t1 + '분이고, ' + t1 + ' − ' + sub + ' = ' + t2 + '분이므로 ' +
        ch + '시간 ' + cm + '분입니다.'
    });
  });

  /* ---------------- 곱셈구구·곱셈 활용 ---------------- */
  def('mulApply', function (rng, cfg) {
    var g = cfg.grade;
    if (g <= 2) {
      var a = rng.int(3, 9), b = rng.int(3, 9);
      var th2 = rng.pick([['사탕', '이'], ['연필', '이'], ['공', '이'], ['딱지', '가']]);
      return mcNum(rng, ['한 봉지에 ' + th2[0] + th2[1] + ' ' + a + '개씩 들어 있습니다. ' + b + '봉지에는 ' + th2[0] + th2[1] + ' 모두 몇 개 들어 있습니까?'],
        [], a * b, '개', [a + b, a * b + a, a * b - b],
        a + ' × ' + b + ' = ' + (a * b) + '개입니다.');
    }
    var per = rng.int(112, 248), box = rng.int(3, 6);
    return mcNum(rng, ['한 상자에 사과가 ' + per + '개씩 들어 있습니다. ' + box + '상자에 들어 있는 사과는 모두 몇 개입니까?'],
      [], per * box, '개', [per * box + 10, per * box - per, per + box],
      per + ' × ' + box + ' = ' + (per * box) + '개입니다.');
  });

  /* ---------------- 표·그래프 ---------------- */
  def('tableGraph', function (rng, cfg) {
    var g = cfg.grade;
    var labels = ['가', '나', '다', '라', '마'];
    var vals = rng.shuffle([2, 4, 6, 8, 10]).map(function (v, i) { return v + (g >= 3 ? 5 : 0); });
    var mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals);
    if (g <= 2) {
      return mcNum(rng, ['다음 막대그래프에서 가장 많은 마을과 가장 적은 마을의 수의 차는 얼마입니까?'],
        fig(Fig.bar(labels, vals, { unit: '권' })), mx - mn, '권',
        [mx, mn, mx - mn + 2, mx - mn - 2],
        '가장 많은 것은 ' + mx + '권, 가장 적은 것은 ' + mn + '권이므로 차는 ' + (mx - mn) + '권입니다.');
    }
    var per = rng.pick([2, 5]);
    var cnts = [3, 4, 5, 6, 7];
    var bvals = cnts.map(function (c) { return c * per; });
    return mcNum(rng, ['그림그래프에서 한 그림은 ' + per + '명을 나타냅니다. 다 마을 사람은 몇 명입니까?'],
      fig(Fig.pic(['가', '나', '다', '라', '마'], bvals, per, 'circle')), bvals[2], '명',
      [bvals[2] + per, bvals[2] - per, cnts[2]],
      '다 마을은 그림이 ' + cnts[2] + '개이므로 ' + per + ' × ' + cnts[2] + ' = ' + bvals[2] + '명입니다.');
  });

  /* ---------------- 세 수의 계산·규칙(초3) ---------------- */
  def('addSubThree', function (rng, cfg) {
    var t = cfg.tier;
    if (t === 'h') {
      var a = rng.int(120, 480), b = rng.int(120, 480), c = rng.int(120, 480);
      if (a + b <= c) c = a + b - rng.int(10, 50);
      var ans = a + b - c;
      return mcNum(rng, [a + ' + ' + b + ' − ' + c + '을 계산하면 얼마입니까?'], [], ans, '',
        [ans + 10, ans - 10, a + b + c],
        '앞에서부터 차례로 계산하면 ' + a + ' + ' + b + ' = ' + (a + b) + ', ' + (a + b) + ' − ' + c + ' = ' + ans + '입니다.');
    }
    var x = rng.int(20, 60), y = rng.int(10, 40), z = rng.int(5, 30);
    var tot = x + y + z;
    return mcNum(rng, [x + ' + ' + y + ' + ' + z + '을 계산하면 얼마입니까?'], [], tot, '',
      [tot + 10, tot - 10, x * 3],
      x + ' + ' + y + ' = ' + (x + y) + '이고, ' + (x + y) + ' + ' + z + ' = ' + tot + '입니다.');
  });

  /* ---------------- 몫과 나머지 조건 ---------------- */
  def('divRemainder', function (rng, cfg) {
    var t = cfg.tier;
    var d = rng.int(3, 8), q = rng.int(4, 9), r = rng.int(1, d - 1);
    var n = d * q + r;
    if (t === 'h') {
      return mcNum(rng, ['어떤 수를 ' + d + '로 나누었더니 몫이 ' + q + '이고 나머지가 ' + r +
        '이었습니다. 어떤 수는 얼마입니까?'], [], n, '',
        [d * q, d * q + r + d, d + q + r],
        '나누어지는 수 = 나누는 수 × 몫 + 나머지 = ' + d + ' × ' + q + ' + ' + r + ' = ' + n + '입니다.');
    }
    return mc(rng, {
      stem: [n + ' ÷ ' + d + '의 몫과 나머지를 바르게 나타낸 것은?'],
      figs: [],
      correct: '몫 ' + q + ', 나머지 ' + r,
      wrongs: ['몫 ' + (q + 1) + ', 나머지 ' + r, '몫 ' + q + ', 나머지 ' + (r + 1),
        '몫 ' + (q - 1) + ', 나머지 ' + r, '몫 ' + r + ', 나머지 ' + q, '몫 ' + (q + 2) + ', 나머지 ' + r,
        '몫 ' + q + ', 나머지 ' + (r + 2)],
      expl: n + ' = ' + d + ' × ' + q + ' + ' + r + '이므로 몫은 ' + q + ', 나머지는 ' + r + '입니다.'
    });
  });

  /* ---------------- 분수 ---------------- */
  def('fracBasic', function (rng, cfg) {
    var g = cfg.grade, t = cfg.tier;
    if (g === 3) {
      var pick = rng.int(0, 2);
      if (pick === 0) {
        var d1 = rng.pick([3, 4, 5, 6, 8]), n1 = rng.int(1, d1 - 2), n2 = rng.int(1, d1 - n1);
        var s1 = n1 + n2;
        return Exam.mcFrac(rng, {
          stem: ['다음을 계산하시오. ', FR(n1, d1), ' + ', FR(n2, d1), ' = ', BX()], figs: [],
          n: s1, d: d1,
          wrongs: [[Math.abs(n1 - n2), d1], [s1, d1 * 2], [s1, d1 + 1], [n1 * n2, d1]],
          expl: '분모가 같으므로 분자끼리 더합니다. ' + n1 + ' + ' + n2 + ' = ' + s1 + '이므로 ' +
            Exam.text(Exam.fracTok(s1, d1)) + '입니다.',
          meta: { op: 'fracAdd', a: [n1, d1], b: [n2, d1] }
        });
      }
      if (pick === 1) {
        var d2 = rng.pick([4, 5, 6, 7, 8]);
        var n3 = rng.int(1, d2 - 2), n4 = rng.int(n3 + 1, d2 - 1);
        var diff = n4 - n3;
        return Exam.mcFrac(rng, {
          stem: ['다음을 계산하시오. ', FR(n4, d2), ' − ', FR(n3, d2), ' = ', BX()], figs: [],
          n: diff, d: d2,
          wrongs: [[n3 + n4, d2], [diff, d2 * 2], [diff + 1, d2], [n4, n3]],
          expl: '분모가 같으므로 분자끼리 뺍니다. ' + n4 + ' − ' + n3 + ' = ' + diff + '이므로 ' +
            Exam.text(Exam.fracTok(diff, d2)) + '입니다.',
          meta: { op: 'fracSub', a: [n4, d2], b: [n3, d2] }
        });
      }
      var den = rng.pick([6, 8, 9]), num = rng.int(1, den - 1);
      return mcNum(rng, [FR(num, den), '은 전체를 똑같이 ', T(den), '으로 나눈 것 중의 몇 개입니까?'],
        [], num, '개', [den - num, num + 1, den],
        '분모 ' + den + '은 전체를 나눈 수, 분자 ' + num + '은 그중의 개수입니다.');
    }
    if (t === 'h') {
      var w1 = rng.int(1, 2), n5 = rng.int(1, 5), d5 = rng.int(n5 + 1, 9);
      var w2 = rng.int(1, 2), n6 = rng.int(1, d5 - 1);
      var i1 = w1 * d5 + n5, i2 = w2 * d5 + n6;
      var sum = i1 + i2;
      return Exam.mcFrac(rng, {
        stem: ['다음을 계산하시오. ', MX(w1, n5, d5), ' + ', MX(w2, n6, d5), ' = ', BX()], figs: [],
        n: sum, d: d5,
        wrongs: [[i1 + i2 + d5, d5], [i1 * i2, d5], [sum, d5 * 2], [sum + 1, d5]],
        expl: '대분수를 가분수로 바꾸면 ' + i1 + '/' + d5 + ' + ' + i2 + '/' + d5 + ' = ' + sum + '/' + d5 +
          ' = ' + Exam.text(Exam.fracTok(sum, d5)) + '입니다.',
        meta: { op: 'fracAdd', a: [i1, d5], b: [i2, d5] }
      });
    }
    var wh = rng.int(1, 4), dn = rng.pick([3, 4, 5, 6]), nu = rng.int(1, dn - 1);
    var res = wh * dn - nu;
    return Exam.mcFrac(rng, {
      stem: ['다음을 계산하시오. ', T(wh), ' − ', FR(nu, dn), ' = ', BX()], figs: [],
      n: res, d: dn,
      wrongs: [[res + dn, dn], [res - 1, dn], [nu, dn], [wh * dn + nu, dn]],
      expl: wh + Exam.josa(wh, '을', '를') + ' ' + (wh * dn) + '/' + dn + '으로 바꾸어 ' + (wh * dn) + '/' + dn + ' − ' + nu + '/' + dn +
        ' = ' + res + '/' + dn + ' = ' + Exam.text(Exam.fracTok(res, dn)) + '입니다.',
      meta: { op: 'natFrac', a: [wh * dn, dn], b: [nu, dn] }
    });
  });

  /* 이분모 분수 (초5) */
  def('fracDiffDenom', function (rng, cfg) {
    var d1 = rng.pick([2, 3, 4, 5, 6]), d2 = rng.pick([3, 4, 6, 8]);
    if (d1 === d2) d2 = d1 + 2;
    var n1 = rng.int(1, d1 - 1), n2 = rng.int(1, d2 - 1);
    var L = d1 / gcd(d1, d2) * d2;
    var a = n1 * (L / d1), b = n2 * (L / d2);
    var s = a + b;
    return Exam.mcFrac(rng, {
      stem: ['다음을 계산하시오. ', FR(n1, d1), ' + ', FR(n2, d2), ' = ', BX()], figs: [],
      n: s, d: L,
      wrongs: [[a - b > 0 ? a - b : b - a, L], [n1 + n2, d1 + d2], [s, L * 2], [s + 1, L]],
      expl: '통분하면 ' + a + '/' + L + ' + ' + b + '/' + L + ' = ' + s + '/' + L + ' = ' +
        Exam.text(Exam.fracTok(s, L)) + '입니다.',
      meta: { op: 'fracAdd', a: [n1, d1], b: [n2, d2] }
    });
  });

  /* ---------------- 소수 덧셈·뺄셈 ---------------- */
  def('decCalc', function (rng, cfg) {
    var g = cfg.grade, t = cfg.tier;
    if (g === 3) {
      var a1 = Math.round((rng.int(11, 49) + rng.int(11, 49)) ) / 10;
      var b1 = rng.int(11, 49) / 10;
      var r1 = Math.round((a1 + b1) * 10) / 10;
      var A1 = a1.toFixed(1), B1 = b1.toFixed(1), R1 = String(r1);
      return Exam.mcDec(rng, {
        stem: ['다음을 계산하시오. ', T(A1), ' + ', T(B1), ' = ', BX()], figs: [],
        value: R1, wrongs: [r1 + 1, r1 - 0.1, Math.round((a1 * 10 + b1 * 10) * 10) / 10, r1 + 0.2],
        expl: '소수점을 맞추어 계산하면 ' + A1 + ' + ' + B1 + ' = ' + R1 + '입니다.',
        meta: { op: 'decAdd', a: A1, b: B1, ans: R1 }
      });
    }
    if (t === 'b') {
      var a2 = rng.int(15, 45) / 10 + rng.int(1, 9) / 100;
      var b2 = rng.int(11, 29) / 10;
      var r2 = Math.round((a2 + b2) * 100) / 100;
      var A2 = a2.toFixed(2), B2 = b2.toFixed(2), R2 = String(r2);
      return Exam.mcDec(rng, {
        stem: ['다음을 계산하시오. ', T(A2), ' + ', T(B2), ' = ', BX()], figs: [],
        value: R2, wrongs: [r2 + 0.1, r2 - 0.01, r2 * 10, r2 + 1],
        expl: '소수점을 맞추어 계산하면 ' + A2 + ' + ' + B2 + ' = ' + R2 + '입니다.',
        meta: { op: 'decAdd', a: A2, b: B2, ans: R2 }
      });
    }
    var a3 = rng.int(35, 95) / 10, b3 = rng.int(11, 34) / 10;
    var r3 = Math.round((a3 - b3) * 100) / 100;
    var A3 = a3.toFixed(1), B3 = b3.toFixed(1), R3 = String(r3);
    return Exam.mcDec(rng, {
      stem: ['다음을 계산하시오. ', T(A3), ' − ', T(B3), ' = ', BX()], figs: [],
      value: R3, wrongs: [r3 + 0.1, r3 - 0.1, r3 + 1, Math.round((a3 + b3) * 10) / 10],
      expl: '소수점을 맞추어 계산하면 ' + A3 + ' − ' + B3 + ' = ' + R3 + '입니다.',
      meta: { op: 'decSub', a: A3, b: B3, ans: R3 }
    });
  });

  /* ---------------- 원 ---------------- */
  def('circleProp', function (rng, cfg) {
    var g = cfg.grade;
    if (g === 3) {
      var d = rng.int(4, 16) * 2;
      return mcNum(rng, ['지름이 ' + d + 'cm인 원의 반지름은 몇 cm입니까?'],
        fig(Fig.circle({ r: 46, diameter: d + 'cm' })), d / 2, 'cm', [d, d * 2, d / 2 + 2],
        '반지름은 지름의 절반이므로 ' + d + ' ÷ 2 = ' + (d / 2) + 'cm입니다.');
    }
    var r5 = rng.int(2, 9);
    return mcNum(rng, ['반지름이 ' + r5 + 'cm인 원의 지름은 몇 cm입니까?'],
      fig(Fig.circle({ r: 46, radius: r5 + 'cm' })), r5 * 2, 'cm', [r5, r5 * 4, r5 * 2 + 2],
      '지름은 반지름의 2배이므로 ' + r5 + ' × 2 = ' + (r5 * 2) + 'cm입니다.');
  });

  /* ---------------- 그림그래프(초3) ---------------- */
  def('picGraph', function (rng, cfg) {
    var per = rng.pick([2, 4, 5]);
    var labels = ['가', '나', '다', '라', '마'];
    var cnts = rng.shuffle([2, 3, 4, 5, 6]);
    var vals = cnts.map(function (c) { return c * per; });
    var i = rng.int(0, 4);
    var t = cfg.tier;
    if (t === 'h') {
      var total = vals.reduce(function (a, b) { return a + b; }, 0);
      return mcNum(rng, ['그림그래프에서 한 그림은 ' + per + '명을 나타냅니다. 다섯 마을 사람은 모두 몇 명입니까?'],
        fig(Fig.pic(labels, vals, per, 'triangle')), total, '명',
        [total + per, total - per, total * 2],
        '그림이 모두 ' + (total / per) + '개이므로 ' + per + ' × ' + (total / per) + ' = ' + total + '명입니다.');
    }
    return mcNum(rng, ['그림그래프에서 한 그림은 ' + per + '명을 나타냅니다. ' + labels[i] + ' 마을 사람은 몇 명입니까?'],
      fig(Fig.pic(labels, vals, per, 'circle')), vals[i], '명',
      [vals[i] + per, vals[i] - per, cnts[i]],
      labels[i] + ' 마을은 그림이 ' + cnts[i] + '개이므로 ' + per + ' × ' + cnts[i] + ' = ' + vals[i] + '명입니다.');
  });

  /* ---------------- 수 비교(초1) ---------------- */
  def('compareBig', function (rng, cfg) {
    var a = rng.int(10, 99), b = rng.int(10, 99);
    if (a === b) b = a + 3;
    var big = Math.max(a, b), small = Math.min(a, b);
    return mcNum(rng, ['두 수 ' + a + Exam.josa(a, '과', '와') + ' ' + b + '의 차를 구하시오.'], [], big - small, '',
      [big + small, big - small + 10, big - small - 1],
      '큰 수 ' + big + '에서 작은 수 ' + small + '을 빼면 ' + (big - small) + '입니다.');
  });

  /* ---------------- 덧셈·뺄셈 문장제 ---------------- */
  def('addSubStory', function (rng, cfg) {
    var g = cfg.grade, t = cfg.tier;
    var thingSet = [['사과', '가'], ['연필', '이'], ['구슬', '이'], ['딱지', '가'], ['색종이', '가']];
    var th = rng.pick(thingSet), things = th[0], thingJosa = th[1];
    if (g <= 1) {
      var a = rng.int(2, 5), b = rng.int(2, 4);
      if (a + b > 9) b = 9 - a;
      var add = rng.next() < 0.5;
      var ans = add ? a + b : a;
      var stem = add
        ? ['상자에 ' + things + thingJosa + ' ' + a + '개 있습니다. ' + b + '개를 더 넣으면 모두 몇 개입니까?']
        : ['상자에 ' + things + thingJosa + ' ' + (a + b) + '개 있습니다. ' + b + '개를 꺼내면 몇 개가 남습니까?'];
      return mcNum(rng, stem, [], ans, '개', [a + b + 1, a + b - 1, b],
        add ? a + ' + ' + b + ' = ' + (a + b) + '개입니다.' : (a + b) + ' − ' + b + ' = ' + a + '개입니다.');
    }
    if (g === 2) {
      var x = rng.int(120, 480), y = rng.int(120, 480);
      var w = rng.int(50, 200);
      return mcNum(rng, ['문구점에 ' + things + thingJosa + ' ' + x + '개 있었습니다. ' + y + '개를 더 받아 왔는데 그중 ' + w +
        '개를 팔았습니다. 남은 ' + things + '은(는) 몇 개입니까?'], [], x + y - w, '개',
        [x + y + w, x + w - y, x + y],
        x + ' + ' + y + ' = ' + (x + y) + ', ' + (x + y) + ' − ' + w + ' = ' + (x + y - w) + '개입니다.');
    }
    var m = rng.int(120, 560), n = rng.int(120, 560), k = rng.int(100, 400);
    return mcNum(rng, ['창고에 ' + things + thingJosa + ' ' + m + '개 있었습니다. ' + n + '개를 더 가져오고 ' + k +
      '개를 사용했습니다. 남은 ' + things + '은(는) 몇 개입니까?'], [], m + n - k, '개',
      [m + n + k, m + k - n, m + n],
      m + ' + ' + n + ' = ' + (m + n) + ', ' + (m + n) + ' − ' + k + ' = ' + (m + n - k) + '개입니다.');
  });

  /* ---------------- 수의 크기 순서 ---------------- */
  def('numberOrder', function (rng, cfg) {
    var nums = rng.shuffle([rng.int(11, 29), rng.int(31, 49), rng.int(51, 69), rng.int(71, 89)]);
    var asc = nums.slice().sort(function (a, b) { return a - b; });
    var desc = asc.slice().reverse();
    var askSmall = rng.next() < 0.5;
    var correct = (askSmall ? asc : desc).join(askSmall ? ' < ' : ' > ');
    var wrongs = [
      (askSmall ? desc : asc).join(askSmall ? ' < ' : ' > '),
      asc.join(askSmall ? ' > ' : ' < '),
      asc[1] + (askSmall ? ' < ' : ' > ') + asc[0] + (askSmall ? ' < ' : ' > ') + asc[2] + (askSmall ? ' < ' : ' > ') + asc[3],
      asc[0] + (askSmall ? ' < ' : ' > ') + asc[2] + (askSmall ? ' < ' : ' > ') + asc[1] + (askSmall ? ' < ' : ' > ') + asc[3],
      asc.join(', ')
    ];
    return mc(rng, {
      stem: ['네 수 ' + nums.join(', ') + '를 ' + (askSmall ? '작은 수부터' : '큰 수부터') + ' 차례로 나타낸 것은?'],
      figs: [],
      correct: correct,
      wrongs: wrongs,
      expl: (askSmall ? '작은 수부터' : '큰 수부터') + ' 차례로 나타내면 ' + correct + '입니다.'
    });
  });

  /* ---------------- 열까지의 수 가르기(초1) ---------------- */
  def('makeTen', function (rng, cfg) {
    var total = rng.int(11, 18), a = rng.int(5, 9);
    var b = total - a;
    return mcNum(rng, ['수가 ' + total + '입니다. ' + a + Exam.josa(a, '과', '와') + ' ', BX(),
        '를 더하면 ' + total + '이 됩니다. ', BX(), ' 안에 알맞은 수는 얼마입니까?'],
      [], b, '', [total, a, total - 10 > 0 ? total - 10 : total + 1, b + 10],
      total + ' − ' + a + ' = ' + b + '입니다.');
  });
})();
