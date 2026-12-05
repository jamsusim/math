/* solve.js — 10×10칸 '화면에서 바로 풀기' 계산 로직
   DOM 을 쓰지 않고 값만 만든다. 화면(solver.js)과 자동 테스트(run_tests.py)가 같이 쓴다. */
var Solve = (function () {
  'use strict';

  var TARGET_SEC = 120;     /* 한 판(100칸) 2분 목표 */
  var MAX_DIGITS = 3;       /* 답은 최대 세 자리 */

  /* 칸의 답: 표의 세로 머리글(op 앞 숫자)과 가로 머리글(op 뒤 숫자)로 계산한다.
     인쇄지(Render.calc)와 같은 순서 — 뺄셈은 (가로 머리글) - (세로 머리글). */
  function answerOf(op, a, b) {
    a = Number(a); b = Number(b);
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '×') return a * b;
    return null;
  }

  /* 문제지(sheet)의 한 판(세트)을 {op, cols, rows} 로 꺼낸다 */
  function gridOf(sheet, setIndex) {
    if (!sheet || !sheet.problems || !sheet.problems.length) return null;
    var p = sheet.problems[setIndex || 0];
    if (!p) return null;
    if (p.cols && p.rows) return p;
    if (p.tokens && p.tokens.length && p.tokens[0] && p.tokens[0].cols) return p.tokens[0];
    return null;
  }

  function setCountOf(sheet) {
    return (sheet && sheet.problems && sheet.problems.length) || 1;
  }

  /* 표 한 판 → 칸 100개 (행 우선 순서) */
  function cellsOf(grid) {
    var out = [];
    if (!grid || !grid.cols || !grid.rows) return out;
    for (var r = 0; r < grid.rows.length; r++) {
      for (var c = 0; c < grid.cols.length; c++) {
        out.push({
          i: out.length, row: r, col: c,
          a: grid.cols[c], b: grid.rows[r], op: grid.op,
          answer: answerOf(grid.op, grid.cols[c], grid.rows[r])
        });
      }
    }
    return out;
  }

  /* 상태바에 크게 보여 줄 문제: '7 × 8' */
  function labelOf(cell) {
    if (!cell) return '';
    return cell.a + ' ' + cell.op + ' ' + cell.b;
  }

  /* 입력한 글자에서 숫자만, 세 자리까지 */
  function digitsOf(text) {
    return String(text === null || text === undefined ? '' : text).replace(/\D+/g, '').slice(0, MAX_DIGITS);
  }

  function numText(v) {
    return String(v === null || v === undefined ? '' : v);
  }

  /* 정답 자리수만큼 쳤는가 — 이만큼 치면 바로 채점하고 다음 칸으로 넘어간다.
     예) 답이 56 이면 '5' 는 아직, '56' 이면 다 씀. 답이 7 이면 '7' 에서 다 씀. */
  function isComplete(cell, given) {
    var g = digitsOf(given);
    if (!cell || g === '') return false;
    return g.length >= numText(cell.answer).length;
  }

  /* 한 칸 채점: 'ok'(정답) | 'no'(오답) | 'wait'(아직 다 안 씀) */
  function judgeCell(cell, given) {
    var g = digitsOf(given);
    if (!cell || g === '') return 'wait';
    if (!isComplete(cell, given)) return 'wait';
    return Number(g) === Number(cell.answer) ? 'ok' : 'no';
  }

  /* 다음에 갈 칸: 바로 뒤에서부터 처음 만나는 빈 칸, 다 찼으면 그다음 칸 */
  function advanceIndex(cells, inputs, sel) {
    var n = (cells && cells.length) || 0;
    if (!n) return 0;
    inputs = inputs || [];
    for (var k = 1; k <= n; k++) {
      var i = (sel + k) % n;
      if (!inputs[i]) return i;
    }
    return (sel + 1) % n;
  }

  /* ⌫ 로 되돌아갈 칸: 앞쪽에서 가장 가까운, 답을 써 둔 칸 (없으면 -1) */
  function prevFilled(inputs, sel) {
    inputs = inputs || [];
    for (var i = Math.min(sel, inputs.length) - 1; i >= 0; i--) if (inputs[i]) return i;
    return -1;
  }

  /* 미리보기: sel 다음으로 몇 번째 칸인지(k=1,2)의 문제 글자 */
  function peekLabel(cells, sel, k) {
    var n = (cells && cells.length) || 0;
    if (!n) return '';
    return labelOf(cells[(sel + (k || 1)) % n]);
  }

  /* 채점: 칸 목록 + 입력값 배열 → 맞은/틀린/안 쓴 칸 */
  function grade(cells, inputs) {
    inputs = inputs || [];
    var list = cells || [];
    var marks = [], correct = 0, wrong = 0, blank = 0;
    for (var i = 0; i < list.length; i++) {
      var cell = list[i];
      var given = digitsOf(inputs[i]);
      var status;
      if (given === '') { status = 'blank'; blank++; }
      else if (Number(given) === Number(cell.answer)) { status = 'ok'; correct++; }
      else { status = 'no'; wrong++; }
      marks.push({
        i: i, row: cell.row, col: cell.col,
        given: given, answer: cell.answer, status: status
      });
    }
    var total = list.length;
    return {
      total: total,
      correct: correct,
      wrong: wrong,
      blank: blank,
      filled: total - blank,
      errorRate: total ? Math.round((total - correct) / total * 1000) / 10 : 0,
      marks: marks
    };
  }

  /* 42 → '42초' (초 단위 그대로) */
  function fmtSec(sec) {
    var t = Number(sec);
    if (!isFinite(t) || t < 0) t = 0;
    return Math.round(t) + '초';
  }
  /* 75 → '01:15' (분:초, 두 자리) */
  function fmtClock(sec) {
    var t = Number(sec);
    if (!isFinite(t) || t < 0) t = 0;
    t = Math.round(t);
    var m = Math.floor(t / 60), s = t % 60;
    return (m < 10 ? '0' + m : String(m)) + ':' + (s < 10 ? '0' + s : String(s));
  }

  /* 목표(2분) 대비 결과 */
  function goal(sec, targetSec) {
    var target = (targetSec === undefined || targetSec === null) ? TARGET_SEC : Number(targetSec);
    var t = Math.round(Number(sec) || 0);
    var achieved = t <= target;
    var diff = Math.abs(target - t);
    return {
      targetSec: target,
      achieved: achieved,
      diffSec: diff,
      text: achieved ? ('2분 목표 달성 · 목표보다 ' + diff + '초 빨라요')
        : ('목표보다 ' + diff + '초 느려요 · 2분 안에 다시 도전!')
    };
  }

  /* 기록으로 저장할 결과인가 — 100칸을 다 채워 채점한 판만 남긴다.
     중간에 '채점하기'를 눌러 안 쓴 칸이 있으면 결과만 보여 주고 기록은 남기지 않는다. */
  function shouldSave(result) {
    result = result || {};
    return (Number(result.total) || 0) > 0 && (Number(result.blank) || 0) === 0;
  }

  /* 채점 결과 → 기록 저장 입력값 (한 판 = 100칸, sets 1) */
  function recordInput(result, sec) {    result = result || {};
    var total = Number(result.total) || 0;
    return {
      total: total,
      wrong: Math.max(0, total - (Number(result.correct) || 0)),
      sets: 1,
      timeSec: Math.round(Number(sec) || 0)
    };
  }

  /* 30일 창의 시작 날짜(포함). '2026-12-04', 30 → '2026-11-05' */
  function windowStart(todayIso, days) {
    var p = String(todayIso || '').split('-');
    if (p.length !== 3) return '';
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() - (Math.max(1, Number(days) || 1) - 1));
    var m = d.getMonth() + 1, dd = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (dd < 10 ? '0' + dd : dd);
  }

  return {
    TARGET_SEC: TARGET_SEC,
    MAX_DIGITS: MAX_DIGITS,
    answerOf: answerOf,
    gridOf: gridOf,
    setCountOf: setCountOf,
    cellsOf: cellsOf,
    labelOf: labelOf,
    digitsOf: digitsOf,
    numText: numText,
    isComplete: isComplete,
    judgeCell: judgeCell,
    advanceIndex: advanceIndex,
    prevFilled: prevFilled,
    peekLabel: peekLabel,
    grade: grade,
    fmtSec: fmtSec,
    fmtClock: fmtClock,
    goal: goal,
    shouldSave: shouldSave,
    recordInput: recordInput,
    windowStart: windowStart
  };
})();
if (typeof module !== 'undefined') module.exports = Solve;
