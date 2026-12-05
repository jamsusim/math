/* solver.js — 10×10칸 '화면에서 바로 풀기' 화면
   커스텀 숫자 키패드 · 초 단위 스톱워치 · 자동 채점 · 결과 표시 (기록 저장은 app.js 가 맡는다) */
var Solver = (function () {
  'use strict';

  var st = {
    open: false, sheet: null, setIndex: 0, setCount: 1, grid: null,
    cells: [], inputs: [], sel: 0, phase: 'ready',
    startMs: 0, elapsedSec: 0, timer: null, result: null, saved: false,
    lock: false, pending: null,
    onSaved: null, onShowRecords: null
  };
  var WRONG_PAUSE_MS = 400;   /* 오답이면 이만큼 빨갛게 보여 주고 다음 칸으로 */
  var bound = false;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------------- 열기 · 닫기 ---------------- */
  function open(sheet, opts) {
    opts = opts || {};
    st.sheet = sheet;
    st.setCount = Solve.setCountOf(sheet);
    st.onSaved = opts.onSaved || null;
    st.onShowRecords = opts.onShowRecords || null;
    st.setIndex = 0;
    resetRun();
    st.phase = 'ready';
    st.open = true;
    if (!bound) { bind(); bound = true; }
    $('solveOverlay').classList.add('on');
    document.body.style.overflow = 'hidden';
    $('solveOverlay').scrollTop = 0;
    render();
  }

  function close() {
    stopTimer();
    st.open = false;
    $('solveOverlay').classList.remove('on');
    if (!$('overlay').classList.contains('on') && !$('recOverlay').classList.contains('on')) {
      document.body.style.overflow = '';
    }
  }

  function resetRun() {
    stopTimer();
    cancelPending();
    st.grid = Solve.gridOf(st.sheet, st.setIndex);
    st.cells = Solve.cellsOf(st.grid);
    st.inputs = [];
    for (var i = 0; i < st.cells.length; i++) st.inputs.push('');
    st.sel = 0;
    st.elapsedSec = 0;
    st.result = null;
    st.saved = false;
  }

  /* ---------------- 타이머 ---------------- */
  function startTimer() {
    st.startMs = Date.now();
    st.elapsedSec = 0;
    stopTimer();
    st.timer = setInterval(tick, 250);
  }
  function stopTimer() {
    if (st.timer) { clearInterval(st.timer); st.timer = null; }
  }
  function tick() {
    st.elapsedSec = Math.max(0, Math.round((Date.now() - st.startMs) / 1000));
    paintClock();
  }
  function paintClock() {
    var a = $('svClock'), b = $('svClock2'), box = $('svTimer');
    if (a) a.textContent = Solve.fmtSec(st.elapsedSec);
    if (b) b.textContent = Solve.fmtClock(st.elapsedSec);
    if (box) box.classList.toggle('over', st.elapsedSec > Solve.TARGET_SEC);
  }

  /* ---------------- 그리기 ---------------- */
  function render() {
    var body = $('svBody');
    if (!body) return;
    $('svTitle').textContent = (st.sheet && st.sheet.subtitle) || '10×10칸 바로 풀기';
    if (st.phase === 'run') body.innerHTML = runHTML();
    else if (st.phase === 'done') body.innerHTML = resultHTML();
    else body.innerHTML = readyHTML();
    if (st.phase === 'run') {
      updateStatus();
      updateSel();
      paintClock();
    }
  }

  function headerChips() {
    if (st.setCount < 2) return '';
    var h = '<div class="sv-sets">';
    for (var i = 0; i < st.setCount; i++) {
      h += '<button type="button" class="chip' + (i === st.setIndex ? ' on' : '') + '" data-set="' + i + '">' +
        (i + 1) + '판</button>';
    }
    return h + '</div>';
  }

  function readyHTML() {
    var g = st.grid || {};
    var h = '<div class="sv-card">';
    h += '<h3>' + esc((st.sheet && st.sheet.subtitle) || '10×10칸') + ' · 화면에서 바로 풀기</h3>';
    h += '<p class="sv-guide">10×10칸 <b>' + (st.cells.length || 100) + '칸</b>을 폰 화면에서 그대로 풀어요.<br>' +
      '<b>시작</b>을 누르면 0초부터 시간이 흐르고, 다 풀면 바로 채점돼요. 한 판 목표는 <b>2분</b>입니다.</p>';
    h += headerChips();
    h += '<div class="sv-mini">' + miniTable(g) + '</div>';
    h += '<button type="button" class="sv-start" data-act="start">시작</button>';
    h += '<p class="sv-note">답을 넣으면 <b>정답은 바로, 틀리면 살짝 보여 주고</b> 다음 칸으로 넘어가요. ' +
      '실수했을 때는 <b>⌫</b>를 누르면 방금 칸으로 돌아가 고칠 수 있어요. ' +
      '100칸을 다 채우면 자동으로 채점됩니다.</p>';
    return h + '</div>';
  }

  function miniTable(g) {
    if (!g || !g.cols) return '';
    var h = '<table class="sv-grid sv-mini-grid"><thead><tr><th class="op">' + esc(g.op) + '</th>';
    for (var c = 0; c < g.cols.length; c++) h += '<th>' + esc(g.cols[c]) + '</th>';
    h += '</tr></thead><tbody>';
    for (var r = 0; r < g.rows.length; r++) {
      h += '<tr><th>' + esc(g.rows[r]) + '</th>';
      for (var c2 = 0; c2 < g.cols.length; c2++) h += '<td></td>';
      h += '</tr>';
    }
    return h + '</tbody></table>';
  }

  function runHTML() {
    var h = '<div class="sv-run">';
    /* 위: 시간 · 몇 칸 했는지 */
    h += '<div class="sv-top">';
    h += '<div class="sv-timer" id="svTimer"><b id="svClock">0초</b><i id="svClock2">00:00</i></div>';
    h += '<div class="sv-count"><b id="svFilled">0</b> / ' + st.cells.length + '칸<em>목표 2분</em></div>';
    h += '</div>';
    /* 가운데: 크게 키운 표 (머릿줄은 붙박이) */
    h += '<div class="sv-gridwrap">' + gridHTML(false) + '</div>';
    /* 아래: 키패드 바로 위 '지금 · 다음' 미리보기 + 키패드 */
    h += '<div class="sv-foot">';
    h += '<div class="sv-peek">';
    h += '<div class="sv-peek-now"><span>지금</span><b id="svQ"></b><em>=</em><i id="svType">?</i></div>';
    h += '<div class="sv-peek-next"><span>다음</span><b id="svNext"></b><i id="svNext2"></i></div>';
    h += '</div>';
    h += padHTML();
    h += '</div>';
    return h + '</div>';
  }

  function gridHTML(review) {
    var g = st.grid || {};
    if (!g.cols || !g.rows) return '';
    var h = '<table class="sv-grid' + (review ? ' sv-review' : '') + '"><thead><tr>';
    h += '<th class="op">' + esc(g.op) + '</th>';
    for (var c = 0; c < g.cols.length; c++) h += '<th data-hc="' + c + '">' + esc(g.cols[c]) + '</th>';
    h += '</tr></thead><tbody>';
    for (var r = 0; r < g.rows.length; r++) {
      h += '<tr><th data-hr="' + r + '">' + esc(g.rows[r]) + '</th>';
      for (var c2 = 0; c2 < g.cols.length; c2++) {
        var i = r * g.cols.length + c2;
        if (review) {
          var mk = st.result && st.result.marks ? st.result.marks[i] : null;
          var cls = mk ? mk.status : 'blank';
          var inner = '';
          if (!mk) inner = '';
          else if (mk.status === 'ok') inner = esc(mk.given);
          else if (mk.status === 'no') inner = '<s>' + esc(mk.given) + '</s><b>' + esc(mk.answer) + '</b>';
          else inner = '<b>' + esc(mk.answer) + '</b>';
          h += '<td class="' + cls + '" data-cell="' + i + '">' + inner + '</td>';
        } else {
          h += '<td data-cell="' + i + '"></td>';
        }
      }
      h += '</tr>';
    }
    return h + '</tbody></table>';
  }

  function padHTML() {
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    var h = '<div class="sv-pad">';
    keys.forEach(function (k) {
      h += '<button type="button" class="sv-key k' + k + '" data-key="' + k + '" aria-label="' + k + '">' + k + '</button>';
    });
    h += '<button type="button" class="sv-key k-del" data-key="del" aria-label="지우기">⌫</button>';
    h += '<button type="button" class="sv-key k-next" data-key="next">다음 칸 →</button>';
    h += '<button type="button" class="sv-key k-zero" data-key="0">0</button>';
    h += '<button type="button" class="sv-key k-grade" data-key="grade">채점하기</button>';
    return h + '</div>';
  }

  function resultHTML() {
    var g = st.result || { correct: 0, total: 0, wrong: 0, blank: 0, errorRate: 0 };
    var gl = Solve.goal(st.elapsedSec, Solve.TARGET_SEC);
    var h = '<div class="sv-result">';
    h += '<div class="sv-hero"><b>' + esc(Solve.fmtSec(st.elapsedSec)) + '</b><i>' + esc(Solve.fmtClock(st.elapsedSec)) + '</i></div>';
    h += '<div class="sv-goal ' + (gl.achieved ? 'ok' : 'bad') + '">' + esc(gl.text) + '</div>';
    h += '<div class="sv-kpis">';
    h += '<div class="sv-kpi"><span>맞은 칸</span><b>' + g.correct + ' / ' + g.total + '</b></div>';
    h += '<div class="sv-kpi"><span>오답률</span><b>' + esc((Math.round(Number(g.errorRate) * 10) / 10) + '%') + '</b></div>';
    h += '<div class="sv-kpi"><span>안 쓴 칸</span><b>' + g.blank + '</b></div>';
    h += '</div>';
    h += '<div class="sv-legend"><span class="ok">맞음</span><span class="no">틀림 (내 답 → 정답)</span></div>';
    h += '<div class="sv-reviewwrap">' + gridHTML(true) + '</div>';
    h += '<div class="sv-actions">';
    h += '<button type="button" class="primary" data-act="records">한 달 기록 보기</button>';
    h += '<button type="button" data-act="again">다시 풀기</button>';
    h += '<button type="button" data-act="close">닫기</button>';
    h += '</div>';
    h += '<p class="sv-note">' + (g.blank > 0
      ? '안 쓴 칸이 ' + g.blank + '칸 있어서 이번 판은 기록에 저장하지 않았어요. 100칸을 다 채워 채점하면 자동으로 쌓입니다.'
      : '채점한 기록은 이 기기에 자동으로 쌓여 한 달 그래프에 그려집니다.') + '</p>';
    return h + '</div>';
  }

  /* ---------------- 칸 · 상태바 갱신 ---------------- */
  function cellEl(i) {
    return $('svBody').querySelector('[data-cell="' + i + '"]');
  }
  function paintCell(i) {
    var td = cellEl(i);
    if (!td) return;
    td.textContent = st.inputs[i] || '';
    td.classList.toggle('filled', !!st.inputs[i]);
  }
  function updateStatus() {
    var cell = st.cells[st.sel];
    var q = $('svQ'), t = $('svType'), f = $('svFilled');
    var nx = $('svNext'), nx2 = $('svNext2');
    if (q) q.textContent = Solve.labelOf(cell);
    if (t) t.textContent = st.inputs[st.sel] || '?';
    if (f) f.textContent = String(st.inputs.filter(function (v) { return v !== ''; }).length);
    if (nx) nx.textContent = Solve.peekLabel(st.cells, st.sel, 1) || '—';
    if (nx2) nx2.textContent = Solve.peekLabel(st.cells, st.sel, 2);
    if (nx) nx.classList.toggle('last', st.sel >= st.cells.length - 1);
  }
  function updateSel() {
    var body = $('svBody');
    if (!body) return;
    Array.prototype.forEach.call(body.querySelectorAll('td.sel'), function (td) { td.classList.remove('sel'); });
    Array.prototype.forEach.call(body.querySelectorAll('th.on'), function (th) { th.classList.remove('on'); });
    var cell = st.cells[st.sel];
    if (!cell) return;
    var td = cellEl(st.sel);
    if (td) td.classList.add('sel');
    var hr = body.querySelector('th[data-hr="' + cell.row + '"]');
    var hc = body.querySelector('th[data-hc="' + cell.col + '"]');
    if (hr) hr.classList.add('on');
    if (hc) hc.classList.add('on');
    centerCell(td);
  }

  /* 고른 칸이 표 영역 한가운데 오도록 부드럽게 스크롤 (머릿줄에 가리지 않게) */
  function centerCell(td) {
    if (!td || !td.getBoundingClientRect) return;
    var wrap = $('svBody').querySelector('.sv-gridwrap');
    if (!wrap) return;
    var rt = td.getBoundingClientRect(), rw = wrap.getBoundingClientRect();
    var head = wrap.querySelectorAll('thead th');
    var headH = head.length ? head[0].getBoundingClientRect().height : 0;
    var headW = head.length ? head[0].getBoundingClientRect().width : 0;
    var wantTop = headH + (rw.height - headH) / 2 - rt.height / 2;
    var wantLeft = headW + (rw.width - headW) / 2 - rt.width / 2;
    var top = Math.max(0, wrap.scrollTop + (rt.top - rw.top) - wantTop);
    var left = Math.max(0, wrap.scrollLeft + (rt.left - rw.left) - wantLeft);
    try {
      wrap.scrollTo({ top: top, left: left, behavior: 'smooth' });
    } catch (e) { wrap.scrollTop = top; wrap.scrollLeft = left; }
  }

  /* ---------------- 입력 ---------------- */
  function cancelPending() {
    if (st.pending) { clearTimeout(st.pending); st.pending = null; }
    st.lock = false;
    var body = $('svBody');
    if (body) Array.prototype.forEach.call(body.querySelectorAll('td.flash-no, td.flash-ok'), function (td) {
      td.classList.remove('flash-no'); td.classList.remove('flash-ok');
    });
  }

  function inputDigit(ch) {
    if (st.phase !== 'run' || st.lock) return;
    var cur = st.inputs[st.sel] || '';
    if (cur.length >= Solve.MAX_DIGITS) return;
    st.inputs[st.sel] = cur + ch;
    paintCell(st.sel);
    updateStatus();
    judgeAndGo(st.sel);
  }

  /* 한 칸 채점 → 정답이면 바로(0초), 틀리면 살짝 보여 주고 다음 칸으로 */
  function judgeAndGo(i) {
    var cell = st.cells[i];
    var verdict = Solve.judgeCell(cell, st.inputs[i]);
    if (verdict === 'wait') { maybeAutoGrade(); return; }
    var td = cellEl(i);
    if (verdict === 'ok') {
      cancelPending();
      if (td) td.classList.add('flash-ok');
      goNext(i);
      return;
    }
    st.lock = true;
    if (td) td.classList.add('flash-no');
    st.pending = setTimeout(function () {
      st.pending = null;
      st.lock = false;
      if (!st.open || st.phase !== 'run') return;
      var el = cellEl(i);
      if (el) el.classList.remove('flash-no');
      goNext(i);
    }, WRONG_PAUSE_MS);
  }

  /* i 다음 칸으로 (다 찼으면 안 쓴 첫 칸) */
  function goNext(i) {
    moveTo(Solve.advanceIndex(st.cells, st.inputs, i));
    maybeAutoGrade();
  }

  /* ⌫ — 지금 칸이 비어 있으면 방금 지나온 이전 칸으로 돌아가 지우고 다시 쓸 수 있게 */
  function backspace() {
    if (st.phase !== 'run' || st.lock) return;
    var cur = st.inputs[st.sel] || '';
    if (cur) {
      st.inputs[st.sel] = cur.slice(0, -1);
      paintCell(st.sel);
      updateStatus();
      return;
    }
    var prev = Solve.prevFilled(st.inputs, st.sel);
    if (prev < 0) return;
    st.inputs[prev] = '';
    moveTo(prev);
    paintCell(prev);
    updateStatus();
  }

  function moveTo(i) {
    if (!st.cells.length) return;
    st.sel = ((i % st.cells.length) + st.cells.length) % st.cells.length;
    updateStatus();
    updateSel();
  }
  function nextCell() {
    var n = st.cells.length;
    for (var k = 1; k <= n; k++) {
      var i = (st.sel + k) % n;
      if (!st.inputs[i]) { moveTo(i); return; }
    }
    moveTo(st.sel + 1);
  }
  function allFilled() {
    for (var i = 0; i < st.inputs.length; i++) if (!st.inputs[i]) return false;
    return st.inputs.length > 0;
  }
  function maybeAutoGrade() {
    if (!allFilled()) return;
    setTimeout(function () {
      if (st.open && st.phase === 'run' && allFilled()) gradeNow();
    }, 400);
  }

  function begin() {
    resetRun();
    st.phase = 'run';
    render();
    startTimer();
    paintClock();
  }

  function gradeNow() {
    if (st.phase !== 'run') return;
    cancelPending();
    st.elapsedSec = Math.max(0, Math.round((Date.now() - st.startMs) / 1000));
    stopTimer();
    st.result = Solve.grade(st.cells, st.inputs);
    st.phase = 'done';
    if (!st.saved && Solve.shouldSave(st.result)) {
      st.saved = true;
      if (st.onSaved) {
        try {
          st.onSaved(Solve.recordInput(st.result, st.elapsedSec), {
            result: st.result, sec: st.elapsedSec, setIndex: st.setIndex
          });
        } catch (e) { /* 기록 저장 실패해도 결과는 보여 준다 */ }
      }
    }
    render();
    var body = $('svBody');
    if (body) body.scrollTop = 0;
  }

  /* ---------------- 이벤트 ---------------- */
  function bind() {
    var body = $('svBody');
    body.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target : null;
      if (!el) return;
      var setBtn = el.closest('[data-set]');
      if (setBtn) {
        st.setIndex = parseInt(setBtn.getAttribute('data-set'), 10) || 0;
        resetRun();
        st.phase = 'ready';
        render();
        return;
      }
      var act = el.closest('[data-act]');
      if (act) {
        var a = act.getAttribute('data-act');
        if (a === 'start') begin();
        else if (a === 'again') { resetRun(); st.phase = 'ready'; render(); }
        else if (a === 'close') close();
        else if (a === 'records') {
          var fn = st.onShowRecords;
          close();
          if (fn) fn();
        }
        return;
      }
      var key = el.closest('[data-key]');
      if (key) {
        var k = key.getAttribute('data-key');
        if (k === 'next') cancelPending();
        if (/^\d$/.test(k)) inputDigit(k);
        else if (k === 'del') backspace();
        else if (k === 'next') nextCell();
        else if (k === 'grade') gradeNow();
        return;
      }
      var td = el.closest('[data-cell]');
      if (td && st.phase === 'run') { cancelPending(); moveTo(parseInt(td.getAttribute('data-cell'), 10) || 0); }
    });

    $('svClose').onclick = close;
    $('solveOverlay').addEventListener('click', function (e) {
      if (e.target === $('solveOverlay')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (!st.open || st.phase !== 'run') return;
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (/^\d$/.test(e.key)) { inputDigit(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { backspace(); e.preventDefault(); }
      else if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'Tab') { nextCell(); e.preventDefault(); }
      else if (e.key === 'Escape') { close(); }
    });
  }

  return {
    open: open,
    close: close,
    isOpen: function () { return st.open; },
    phase: function () { return st.phase; }
  };
})();
