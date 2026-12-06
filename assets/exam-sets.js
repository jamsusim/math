/* exam-sets.js — 초1~초6 × 3·6·9·12월 = 24세트 구성과 등록
   각 세트는 25문항 · 60분 · 배점 3/4/5/6점. 앞 5문항은 기본(3점), 6~15번 응용(4점),
   16~20번 심화(5점), 21~25번 고난도(6점) 순서로 난도가 올라간다. */
(function () {
  'use strict';
  if (typeof Exam === 'undefined' || typeof MathGen === 'undefined') return;

  var MONTH_LABEL = { '3': '3월', '6': '6월', '9': '9월', '12': '12월' };
  var MONTH_NOTE = {
    '3': '1학기 초반 단원',
    '6': '1학기 총정리',
    '9': '1학기 + 2학기 초반',
    '12': '1·2학기 총정리'
  };
  var G6_NOTE = {
    '3': '1학기 초반 · 분수의 나눗셈·각기둥과 각뿔',
    '6': '1학기 총정리 · 소수의 나눗셈·비와 비율',
    '9': '2학기 중반 · 공간과 입체·비례식',
    '12': '1·2학기 총정리 · 원·원기둥·경우의 수'
  };
  var GRADE_LABEL = { 1: '초1', 2: '초2', 3: '초3', 4: '초4', 5: '초5', 6: '초6' };

    var PLANS = {
    /* ---------------- 초1 ---------------- */
    1: {
      '3': 'makeTen addSubStory compareBig numberOrder seqRule shapeCount beadPattern numCard shareCandy '
        + 'logicOrder makeTen addSubStory compareBig numberOrder seqRule shapeCount beadPattern numCard '
        + 'shareCandy makeTen addSubStory compareBig numberOrder seqRule shapeCount ',
      '6': 'makeTen addSubStory compareBig numberOrder seqRule shapeCount beadPattern numCard coinsMoney '
        + 'reverseOp shareCandy logicOrder makeTen addSubStory compareBig numberOrder seqRule '
        + 'shapeCount beadPattern numCard coinsMoney reverseOp shareCandy logicOrder addSubStory ',
      '9': 'numCard compareBig numberOrder makeTen addSubStory reverseOp seqRule shapeCount shareCandy '
        + 'logicOrder coinsMoney numCard compareBig numberOrder makeTen addSubStory reverseOp seqRule '
        + 'shapeCount shareCandy coinsMoney numCard compareBig addSubStory reverseOp ',
      '12': 'clockRead beadPattern numCard compareBig addSubStory reverseOp shareCandy logicOrder '
        + 'coinsMoney seqRule makeTen clockRead beadPattern numCard compareBig addSubStory reverseOp '
        + 'shareCandy logicOrder coinsMoney seqRule clockRead beadPattern reverseOp shareCandy '
    },
    /* ---------------- 초2 ---------------- */
    2: {
      '3': 'placeValue numCard compareBig reverseOp addSubStory seqRule shapeCount logicOrder coinsMoney '
        + 'placeValue numCard compareBig reverseOp addSubStory seqRule shapeCount coinsMoney placeValue '
        + 'numCard compareBig reverseOp addSubStory seqRule shapeCount placeValue ',
      '6': 'placeValue numCard reverseOp mulApply measureConv seqRule shapeCount tableGraph compareBig '
        + 'coinsMoney addSubStory placeValue numCard reverseOp mulApply measureConv seqRule shapeCount '
        + 'tableGraph compareBig coinsMoney addSubStory placeValue mulApply measureConv ',
      '9': 'numRead placeValue numCard mulApply measureConv timeCalc tableGraph seqRule clockRead '
        + 'shareCandy reverseOp numRead placeValue numCard mulApply measureConv timeCalc tableGraph '
        + 'seqRule clockRead shareCandy reverseOp numRead mulApply measureConv ',
      '12': 'timeCalc clockRead mulApply numRead placeValue measureConv tableGraph seqRule beadPattern '
        + 'timeCalc clockRead mulApply numRead placeValue measureConv tableGraph seqRule beadPattern '
        + 'timeCalc clockRead mulApply numRead placeValue measureConv beadPattern '
    },
    /* ---------------- 초3 ---------------- */
    3: {
      '3': 'addSubThree reverseOp numCard compareBig seqRule shapeCount shareCandy logicOrder coinsMoney '
        + 'addSubStory addSubThree reverseOp numCard compareBig seqRule shapeCount shareCandy '
        + 'logicOrder coinsMoney addSubStory addSubThree reverseOp numCard seqRule shapeCount ',
      '6': 'addSubThree shapeCount divRemainder mulApply measureConv timeCalc fracBasic decCalc '
        + 'reverseOp numCard coinsMoney tableGraph addSubThree shapeCount divRemainder mulApply '
        + 'measureConv timeCalc fracBasic decCalc reverseOp numCard coinsMoney measureConv fracBasic ',
      '9': 'mulApply divRemainder addSubThree measureConv timeCalc fracBasic decCalc numCard seqRule '
        + 'circleProp shareCandy coinsMoney mulApply divRemainder addSubThree measureConv timeCalc '
        + 'fracBasic decCalc numCard seqRule circleProp coinsMoney mulApply divRemainder ',
      '12': 'circleProp fracBasic decCalc measureConv picGraph mulApply divRemainder timeCalc tableGraph '
        + 'coinsMoney addSubThree circleProp fracBasic decCalc measureConv picGraph mulApply '
        + 'divRemainder timeCalc coinsMoney addSubThree circleProp fracBasic decCalc measureConv '
    },
    /* ---------------- 초4 ---------------- */
    4: {
      '3': 'bignumPlace numCard mulCipher mulApply divRemainder angleBasic angleLine ruleTable seqRule '
        + 'addSubStory bignumPlace numCard mulCipher mulApply divRemainder angleBasic angleLine '
        + 'ruleTable seqRule addSubStory bignumPlace divRemainder angleBasic ruleTable seqRule ',
      /* 초4 6월은 잠수네 심화 시험지(4학년 1학기 6월) 사진 4장의 발상으로 짠 사고력 25유형을
         한 번씩만 쓴다 (assets/exam-g4-6.js). 1학기 전 단원 결이라 기본 계산 문제는 없다. */
      '6': 'g46cardBig g46angleSumDiff g46divRemMax g46slideMove g46barRead '
        + 'g46digitalFive g46angleAround g46squareOverlap g46trapezRegular g46mulCrypt '
        + 'g46promiseQuotRem g46albumFlip g46digitalExpr g46barCellUnit g46tableRule '
        + 'g46twoBarChain g46seqArray g46polygonInterior g46digit8Count g46intervalTime '
        + 'g46arrangeCount g46seqSum g46condCount g46foldHole g46sumPuzzle ',
      '9': 'bignumPlace tileMissing turnShape angleLine polygonAngle mulCipher barDeep ruleTable '
        + 'divRemainder fracBasic decCalc angleBasic numCard foldAngle bignumPlace tileMissing '
        + 'turnShape polygonAngle mulCipher barDeep ruleTable fracBasic decCalc angleBasic numCard ',
      /* 초4 12월은 잠수네 심화 시험지(2회분 50문항)의 발상으로 새로 짠 사고력 25유형을
         한 번씩만 쓴다 (assets/exam-g4-think.js). 기본 연산·같은 유형 반복 없음. */
      '12': 'g4digitCondition g4promiseOp g4sameQuotient g4reverseCalc g4calendarBlock '
        + 'g4clockAngle g4digitalRead g4triangleExterior g4quadProp g4stripOverlap '
        + 'g4matchPattern g4cardMultiple g4fracCard g4decMultiple g4barReverse '
        + 'g4mulCipher g4triangleCount g4turnShape g4polygonDiag g4lineGraph '
        + 'g4logicOrder g4matchCount g4coinCount g4unitDigit g4excessDeficit '
    },
    /* ---------------- 초5 ---------------- */
    /* 초5 3·6·9·12월은 초4 6월·12월과 같은 잠수네 사고력 결로 새로 짠 25유형을
       세트마다 한 번씩만 쓴다 (assets/exam-g5-think.js). 기본 계산만 하는 문제는 없다. */
    5: {
      '3': 'g53reverseCalc g53promiseStar g53divisor3Count g53cardsFiveMultiple g53sameRemainder '
        + 'g53gcdTileSide g53lcmSignal g53quadAngle g53gridPerimeter g53pairProduct '
        + 'g53quotRemSum g53lcmRemainder g53placeCalc g53commonDivisorCount g53matchstick '
        + 'g53commonMultipleSum g53hundredChart g53areaFromPeri g53clockAngle g53addCrypt '
        + 'g53digitSumMax g53multipleDigitPuzzle g53gcdLcmRelation g53cutArea g53arrayRule',
      '6': 'g56fracMax g56reduceCond g56commonDenom g56fracSubStory g56periSame '
        + 'g56ruleTable g56fracRangeSum g56quadPerimeter g56rectOverlap g56cutStrip '
        + 'g56parallelogram g56triArea g56trapezoid g56fracDecCompare g56seqNth '
        + 'g56tileCount g56fracMinMax g56fracPuzzle g56ruleEquation g56periAreaPuzzle '
        + 'g56compoundArea g56fracBetween g56seqSum g56shadedArea g56fenceMax',
      '9': 'g59roundRange g59ceilDivide g59approxMul g59fracTimesWhole g59fracTimesFrac '
        + 'g59mixedMul g59mulCompare g59fracOfFraction g59fracMulWhole g59minuteFraction '
        + 'g59fracChain g59congruent g59congruentAngle g59symAxes g59symPoint '
        + 'g59pointSym g59symAngle g59symPerimeter g59symArea g59regularSym '
        + 'g59bothSym g59roundSum g59symOverlap g59mulInequality g59findError',
      '12': 'g512decRange g512decPlace g512decCompare g512decArea g512decCrypt '
        + 'g512decReverse g512edgeSum g512cubeFace g512netSolid g512netOpposite '
        + 'g512surfaceArea g512cubeSurface g512stackCount g512stackSurface g512meanTable '
        + 'g512meanReverse g512meanMove g512chanceBag g512diceChance g512chanceAdd '
        + 'g512casePath g512caseOrder g512cutSolid g512optimize g512meanMax'
    },
    /* ---------------- 초6 ---------------- */
    /* 초6 3·6·9·12월은 초4 6월·12월·초5와 같은 잠수네 사고력 결로 새로 짠 25유형을
       세트마다 한 번씩만 쓴다 (assets/exam-g6-think.js). 기본 계산만 하는 문제는 없다. */
    6: {
      '3': 'g63fracDivReverse g63fracDivStrip g63prismEdges g63pyramidApex g63fracCompareDiv '
        + 'g63fracDivRemainderStory g63fracDivChain g63prismNetCond g63prismFaceSum g63pyramidEdgeSum '
        + 'g63fracDivMixedCalc g63fracOfRemainder g63fracEqPuzzle g63prismVertexEdgeDiff g63cutPrism '
        + 'g63fracDivMultiStep g63fracDivArea g63pyramidSideArea g63pyramidNet g63fracDivCompareBox '
        + 'g63fracDivWordReverse g63prismMaxMin g63fracDivTwice g63fracTelescope g63prismEdgeLengthSum',
      '6': 'g66decDivQuotRem g66decDivReverse g66percentBar g66ratioSimplify g66decDivWordReverse '
        + 'g66percentOf g66discountRate g66saltMix g66pieReverse g66ratioThree '
        + 'g66boxVolume g66surfaceArea g66cutBox g66decDivCompare g66percentTable '
        + 'g66saltAdd g66mixedConcentration g66percentCompare g66boxChange g66cubePaint '
        + 'g66percentChange g66concentrationReverse g66twoClassRate g66cutSurface g66ratioPercentMix',
      '9': 'g69mixDivCond g69stackTotal g69stackTopNum g69proportionBasic g69ratioShare '
        + 'g69mixDivReverse g69stackFrontMax g69stackViewCount g69proportionStory g69shareThree '
        + 'g69gearTeeth g69similarPeri g69similarArea g69stackSurface g69ratioDouble '
        + 'g69mixDivChain g69stackCube g69gearChain g69proportionScale g69shareDifference '
        + 'g69mixDivInequality g69stackCompare g69similarSum g69gearTime g69shareMix',
      '12': 'g612circlePeri g612circleArea g612sectorPeri g612cylinderLateral g612casePath '
        + 'g612shadedRing g612sectorAngle g612cylSurface g612cylVolume g612coneVolume '
        + 'g612rotation g612speed g612work g612caseSelect g612logicOrder '
        + 'g612squareQuarter g612arcLength g612cylToCone g612speedReverse g612caseGrid '
        + 'g612squareFour g612cylCut g612workMix g612logicTruth g612finalPuzzle'
    }
  };

  function tierAt(i) {
    if (i < 5) return 'b';
    if (i < 15) return 'm';
    return 'h';
  }

  /* 단답형으로 낼 자리 (객관식·단답형을 섞는다) */
  var SHORT_SLOTS = [[2, 5, 9, 12, 16, 20, 23], [3, 6, 10, 13, 17, 21, 24],
    [1, 4, 8, 11, 15, 19, 22], [2, 6, 9, 13, 16, 20, 24]];
  var MONTH_ORDER = ['3', '6', '9', '12'];

  function toShort(p, T, textOf) {
    if (p.type !== 'mc' || !p.choices) return p;
    if (p.meta && p.meta.noShort) return p;   // 문장 보기 문제는 단답형으로 바꾸지 않는다
    var val = p.choices[p.ans];
    if (val && val.svg) return p;               // 그림 답은 객관식으로 둔다
    var txt = textOf(val);
    if (!txt || txt.length > 16) return p;      // 긴 문장 답은 객관식으로 둔다
    p.type = 'short';
    p.answer = Array.isArray(val) ? val : [T(txt)];
    p.ansText = txt;
    p.choices = null;
    p.ans = null;
    return p;
  }

  function build(grade, month, rng) {
    var keys = PLANS[grade][month].trim().split(/\s+/);
    if (keys.length !== 25) throw new Error('초' + grade + ' ' + month + '월 문항 수가 ' + keys.length + '입니다');
    var slots = SHORT_SLOTS[MONTH_ORDER.indexOf(String(month)) % 4];
    var out = [], seen = {};
    keys.forEach(function (key, i) {
      var fn = Exam.GEN[key];
      if (!fn) throw new Error('문제 생성기 없음: ' + key);
      var p = null, k = '', tries = 0;
      while (tries < 12) {
        p = fn(rng, { grade: grade, month: month, tier: tierAt(i) });
        k = JSON.stringify(p.stem) + '|' + JSON.stringify(p.figs);
        if (!seen[k]) break;
        tries++;
      }
      seen[k] = 1;
      p.n = i + 1;
      p.points = Exam.pointsAt(i);
      p.genKey = key;
      if (slots.indexOf(i) >= 0) toShort(p, Exam.T, Exam.text);
      out.push(p);
    });
    return out;
  }

  function rules(grade, month) {
    return [
      '문제는 25문항이고 시험 시간은 60분입니다.',
      '객관식은 ①~⑤ 중에서 하나를 골라 답란에 쓰고, 단답형은 답만 쓰시오.',
      '계산은 문제지의 빈 곳을 이용하고, 답에는 알맞은 단위를 쓰시오.'
    ];
  }

  Object.keys(PLANS).forEach(function (g) {
    var grade = Number(g);
    Object.keys(PLANS[g]).forEach(function (m) {
      var label = GRADE_LABEL[grade] + ' · ' + MONTH_LABEL[m];
      var title = label + ' 심화·경시 테스트';
      var note = (grade === 4 && m === '12')
        ? '사고력 확장 25유형'
        : (grade === 4 && m === '6')
          ? '사고력 25유형 · 1학기 총정리'
          : (grade === 5)
            ? '사고력 25유형 · ' + MONTH_NOTE[m]
            : (grade === 6)
              ? '사고력 25유형 · ' + G6_NOTE[m]
              : MONTH_NOTE[m] + ' · 25문항 · 배점 3~6점';
      MathGen.register({
        id: 'exam-' + grade + '-' + m,
        tab: 'exam', grade: String(grade), month: m,
        label: title,
        subtitle: note,
        title: title,
        gradeLabel: GRADE_LABEL[grade],
        monthLabel: MONTH_LABEL[m],
        minutes: 60,
        rules: rules(grade, m),
        kind: 'exam',
        fixedCount: 25,
        layout: 'cols1',
        make: (function (gg, mm) {
          return function (rng, n) { return build(gg, mm, rng); };
        })(grade, m)
      });
    });
  });

  /* 화면에서 학년·월을 빠르게 찾기 위한 목록 */
  MathGen.examSets = [];
  for (var gi = 1; gi <= 6; gi++) {
    for (var mi = 0; mi < 4; mi++) {
      var mm = ['3', '6', '9', '12'][mi];
      MathGen.examSets.push({ id: 'exam-' + gi + '-' + mm, grade: String(gi), month: mm,
        title: GRADE_LABEL[gi] + ' · ' + MONTH_LABEL[mm] + ' 심화·경시 테스트' });
    }
  }
})();
