/* app.js — 화면 조립, 인쇄, 기록, QR 정답 보기 */
(function () {
  'use strict';

  var LS_SET = 'mathPractice.settings.v1';
  var LS_REC = 'mathPractice.records.v1';
  var LS_REC2 = 'mathPractice.records.v2';
  var LS_SOLVED = 'mathPractice.solved.v1';

  var state = {
    tab: 'diag',
    typeId: null,
    count: 10,
    custom: 20,
    customMode: false,
    pages: 1,
    base: randomBase(),
    diagGrade: '3-1',
    gradeGrade: '3-1',
    gradeSelected: '3',
    areaName: '10×10칸',
    examGrade: '4',
    examMonth: '9',
    sheets: []
  };

  /* ---------------- 도우미 ---------------- */
  function $(id) { return document.getElementById(id); }
  function pad5(n) { n = String(n % 100000); while (n.length < 5) n = '0' + n; return n; }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function randomBase() { return Math.floor(Math.random() * 100000); }
  function todayPrefix() {
    var d = new Date();
    return String(d.getFullYear()).slice(2) + pad2(d.getMonth() + 1) + pad2(d.getDate());
  }
  function sheetNoAt(i) { return todayPrefix() + '-' + pad5(state.base + i); }
  function todayLabel() {
    var d = new Date();
    return (d.getMonth() + 1) + '/' + d.getDate();
  }
  function load(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 사생활 모드 등 */ }
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }

  /* ---------------- 기록 저장소 (v2 · v1 자동 변환) ---------------- */
  function loadRecords() {
    var raw2 = load(LS_REC2, null);
    if (raw2 && raw2.items) return Records.migrate(raw2).items;
    var old = load(LS_REC, []);
    var data = Records.migrate(old);
    if (old && old.length && data.items.length) save(LS_REC2, data);
    return data.items;
  }
  function saveRecords(items) {
    save(LS_REC2, { v: 2, items: items.slice(-500) });
  }
  /* ---------------- 메뉴 ---------------- */
  function menuOf(tab, filter) {
    return MathGen.menu.filter(function (m) {
      if (m.tab !== tab) return false;
      return filter ? filter(m) : true;
    });
  }
  function descOf(m) {
    return m.subtitle || m.label;
  }

  function typeRowHTML(m, isOn) {
    var solved = load(LS_SOLVED, {})[m.id];
    var h = '<div class="typerow' + (isOn ? ' on' : '') + '" data-id="' + m.id + '" role="button" tabindex="0">';
    h += '<div class="tr-main"><span class="tr-label">' + Render.esc(m.label) + '</span></div>';
    h += '<div class="tr-tags">';
    if (m.badge) h += '<span class="badge">' + Render.esc(m.badge) + '</span>';
    if (solved) h += '<span class="solved-tag">풀었음</span>';
    h += '</div>';
    h += '<span class="chk' + (solved ? ' on' : '') + '" data-check="' + m.id + '" role="checkbox" aria-checked="' + (solved ? 'true' : 'false') + '" title="풀었음 체크">✓</span>';
    h += '</div>';
    return h;
  }

  function renderList(el, list) {
    if (!list.length) {
      el.innerHTML = '<div class="soon">이 목차는 아직 준비 중입니다.<br>다음 업데이트에서 추가됩니다.</div>';
      return;
    }
    var html = '', lastGroup = null;
    list.forEach(function (m) {
      var group = m.unit || m.area || '';
      if (group && group !== lastGroup) {
        html += '<div class="group-head">' + Render.esc(group) + '</div>';
      }
      lastGroup = group;
      html += typeRowHTML(m, m.id === state.typeId);
    });
    el.innerHTML = html;
  }

  function bindList(el) {
    el.addEventListener('click', function (e) {
      var chk = e.target.closest('.chk');
      if (chk) {
        e.stopPropagation();
        toggleSolved(chk.getAttribute('data-check'));
        return;
      }
      var row = e.target.closest('.typerow');
      if (row) selectType(row.getAttribute('data-id'));
    });
    el.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var row = e.target.closest('.typerow');
      if (row) { e.preventDefault(); selectType(row.getAttribute('data-id')); }
    });
  }

  function toggleSolved(id) {
    var solved = load(LS_SOLVED, {});
    if (solved[id]) delete solved[id];
    else solved[id] = { date: new Date().toISOString().slice(0, 10) };
    save(LS_SOLVED, solved);
    renderPanels();
    toast(solved[id] ? '풀었음으로 표시했어요' : '표시를 지웠어요');
  }

  /* ---------------- 패널 그리기 ---------------- */
  function chips(el, items, current, onPick) {
    el.innerHTML = '';
    items.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (it.value === current ? ' on' : '') + (it.soon ? ' soon' : '');
      b.textContent = it.label;
      if (it.disabled) b.disabled = true;
      b.addEventListener('click', function () { onPick(it.value, it); });
      el.appendChild(b);
    });
  }

  function gradeLabel(v) {
    var map = { '1': '초1', '2': '초2', '3': '초3', '4': '초4', '5': '초5', '6': '초6', 'm1': '중1', 'm2': '중2', 'm3': '중3' };
    return map[v] || v;
  }

  var GRADES = [
    { value: 'elementary', label: '초등' }, { value: 'middle', label: '중등' }
  ];

  function renderDiag() {
    chips($('diagChips'), [
      { value: '3-1', label: '초3 1학기' },
      { value: '3-2', label: '초3 2학기' },
      { value: '4-1', label: '초4 1학기' },
      { value: '4-2', label: '초4 2학기' },
      { value: '5-1', label: '초5 1학기' },
      { value: '5-2', label: '초5 2학기' },
      { value: '6-1', label: '초6 1학기' },
      { value: '6-2', label: '초6 2학기' },
      { value: 'm1-1', label: '중1 1학기' },
      { value: 'm2-1', label: '중2 1학기' },
      { value: 'm3-1', label: '중3 1학기' }
    ], state.diagGrade, function (v) { state.diagGrade = v; renderDiag(); });
    var list = menuOf('diag', function (m) { return m.grade === state.diagGrade; });
    renderList($('diagList'), list);
  }

  function soonText(label) {
    return '<div class="soon"><b>' + Render.esc(label) + '</b> 목차는 아직 준비 중입니다.<br>' +
      '지금은 초3~초6, 중1~중3 1학기 연산과 초4-1 각도까지 쓸 수 있어요.</div>';
  }

  var GRADE_TABS = [
    { value: '1', label: '초1', soon: true }, { value: '2', label: '초2', soon: true },
    { value: '3', label: '초3' }, { value: '4', label: '초4' },
    { value: '5', label: '초5' }, { value: '6', label: '초6' },
    { value: 'm1', label: '중1' }, { value: 'm2', label: '중2' },
    { value: 'm3', label: '중3' }
  ];
  var SEMESTERS = { '3': ['3-1', '3-2'], '4': ['4-1', '4-2'], '5': ['5-1', '5-2'],
    '6': ['6-1', '6-2'], 'm1': ['m1-1'], 'm2': ['m2-1'], 'm3': ['m3-1'] };
  var SEM_LABEL = {
    '3-1': '초3-1 (1학기)', '3-2': '초3-2 (2학기)',
    '4-1': '초4-1 (1학기)', '4-2': '초4-2 (2학기)',
    '5-1': '초5-1 (1학기)', '5-2': '초5-2 (2학기)',
    '6-1': '초6-1 (1학기)', '6-2': '초6-2 (2학기)',
    'm1-1': '중1-1 (1학기)', 'm2-1': '중2-1 (1학기)', 'm3-1': '중3-1 (1학기)'
  };

  function renderGrade() {
    chips($('gradeChips'), GRADE_TABS, state.gradeSelected || '3', function (v, item) {
      state.gradeSelected = v;
      renderGrade();
    });
    var sems = SEMESTERS[state.gradeSelected];
    if (!sems) {
      $('gradeSelects').innerHTML = '';
      $('gradeList').innerHTML = soonText(gradeLabel(state.gradeSelected));
      return;
    }
    if (sems.indexOf(state.gradeGrade) < 0) state.gradeGrade = sems[0];
    var semester = state.gradeGrade;
    var units = [];
    MathGen.menu.forEach(function (m) {
      if (m.tab === 'grade' && m.grade === semester && units.indexOf(m.unit) < 0) units.push(m.unit);
    });
    var sel = '<select id="gradeUnit">' + units.map(function (u) {
      return '<option value="' + Render.esc(u) + '">' + Render.esc(u) + '</option>';
    }).join('') + '</select>';
    var semi = '<select id="gradeSemi">' + sems.map(function (s) {
      return '<option value="' + s + '"' + (semester === s ? ' selected' : '') + '>' + Render.esc(SEM_LABEL[s] || s) + '</option>';
    }).join('') + '</select>';
    $('gradeSelects').innerHTML = semi + sel;
    $('gradeSemi').addEventListener('change', function () {
      state.gradeGrade = this.value; state.gradeUnit = null; renderGrade();
    });
    var unitSel = $('gradeUnit');
    if (unitSel) {
      unitSel.value = state.gradeUnit && units.indexOf(state.gradeUnit) >= 0 ? state.gradeUnit : units[0];
      state.gradeUnit = unitSel.value;
      unitSel.addEventListener('change', function () {
        state.gradeUnit = this.value; renderGrade();
      });
    }
    var list = menuOf('grade', function (m) { return m.grade === semester && m.unit === state.gradeUnit; });
    renderList($('gradeList'), list);
  }

  function renderArea() {
    var names = [];
    menuOf('area').forEach(function (m) { if (names.indexOf(m.area) < 0) names.push(m.area); });
    var items = names.map(function (n) { return { value: n, label: n }; });
    items.push({ value: '__soon3', label: '비와 비율', soon: true });
    chips($('areaChips'), items, state.areaName, function (v, item) {
      state.areaName = v;
      renderArea();
      if (item && item.soon) $('areaList').innerHTML = soonText(item.label);
    });
    if (String(state.areaName).indexOf('__soon') === 0) {
      $('areaList').innerHTML = soonText('비와 비율');
      return;
    }
    if (names.indexOf(state.areaName) < 0) state.areaName = names[0];
    var list = menuOf('area', function (m) { return m.area === state.areaName; });
    renderList($('areaList'), list);
  }

  function renderGeo() {
    chips($('geoChips'), [
      { value: '4-1', label: '초4-1' }, { value: '4-2', label: '초4-2', soon: true }
    ], '4-1', function (v, item) {
      if (item && item.soon) { $('geoList').innerHTML = soonText('초4-2'); }
    });
    renderList($('geoList'), menuOf('geo'));
  }

  /* ---------------- 심화·경시 (학년 × 3·6·9·12월) ---------------- */
  var EXAM_MONTHS = [
    { value: '3', label: '3월', note: '1학기 초반 단원' },
    { value: '6', label: '6월', note: '1학기 총정리' },
    { value: '9', label: '9월', note: '1학기 + 2학기 초반' },
    { value: '12', label: '12월', note: '1·2학기 총정리' }
  ];
  function examTypeId() { return 'exam-' + state.examGrade + '-' + state.examMonth; }

  function renderExam() {
    chips($('examGradeChips'), [
      { value: '1', label: '초1' }, { value: '2', label: '초2' }, { value: '3', label: '초3' },
      { value: '4', label: '초4' }, { value: '5', label: '초5' }, { value: '6', label: '초6' }
    ], state.examGrade, function (v) {
      state.examGrade = v;
      renderExam();
      selectType(examTypeId(), { keepScroll: true });
    });
    chips($('examMonthChips'), EXAM_MONTHS, state.examMonth, function (v) {
      state.examMonth = v;
      renderExam();
      selectType(examTypeId(), { keepScroll: true });
    });
    var def = MathGen.byId[examTypeId()];
    var note = examTypeId();
    var lead = $('examLead');
    if (lead && def) {
      lead.innerHTML = '<b>' + Render.esc(def.title) + '</b><br>' + Render.esc(def.subtitle) +
        '<div class="exam-open"><button type="button" id="examOpen">이 시험지 펴기 (25문항 · 60분)</button></div>';
      $('examOpen').onclick = function () { selectType(examTypeId()); };
    }
  }

  function renderPanels() {
    renderDiag(); renderGrade(); renderArea(); renderGeo(); renderExam();
  }

  /* ---------------- 문제지 만들기 ---------------- */
  function selectType(id, opts) {
    var m = MathGen.byId[id];
    if (!m) return;
    opts = opts || {};
    state.typeId = id;
    state.count = m.fixedCount || m.defaultCount || 10;
    if (m.kind === 'grid10') state.count = 2;
    if (m.kind === 'clock') state.count = 12;
    state.pages = 1;
    state.customMode = false;
    state.base = randomBase();
    saveSettings();
    renderPanels();
    buildSheets();
    updateSheetVisibility();
    if (!opts.keepScroll) $('sheetArea').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function countOptions(m) {
    if (m.kind === 'exam') return [{ v: m.fixedCount || 25, label: (m.fixedCount || 25) + '문항 (60분)' }];
    if (m.fixedCount) return [{ v: m.fixedCount, label: m.fixedCount + '문제 (고정)' }];
    if (m.kind === 'grid10') return [{ v: 2, label: '10×10칸 2세트' }];
    if (m.kind === 'clock') return [{ v: 12, label: '시계 12문제' }];
    return [{ v: 10, label: '10문제' }, { v: 20, label: '20문제' },
      { v: 30, label: '30문제' }, { v: 'custom', label: '직접 입력' }];
  }

  function buildSheets() {
    var m = MathGen.byId[state.typeId];
    if (!m) return;
    var opts = countOptions(m);
    var sel = $('selCount');
    sel.innerHTML = opts.map(function (o) {
      return '<option value="' + o.v + '">' + o.label + '</option>';
    }).join('');
    sel.value = String(state.count);
    if (opts.length === 1) sel.disabled = true; else sel.disabled = false;
    var custom = $('customCount');
    if (custom) {
      var isCustom = opts.some(function (o) { return o.v === 'custom'; });
      if (isCustom && state.customMode) {
        custom.classList.remove('hidden');
        custom.value = String(state.count);
        sel.value = 'custom';
      } else {
        custom.classList.add('hidden');
      }
    }
    $('selPages').value = String(state.pages);

    state.sheets = [];
    for (var i = 0; i < state.pages; i++) {
      state.sheets.push(MathGen.generate(state.typeId, sheetNoAt(i), state.count));
    }
    $('sheetArea').innerHTML = state.sheets.map(function (s) { return Render.paperHTML(s); }).join('');
    var first = state.sheets[0];
    var solveBtn = $('btnSolve');
    if (solveBtn) solveBtn.classList.toggle('hidden', !(first && first.kind === 'grid10'));
    var dockSolve = $('dockSolve');
    if (dockSolve) dockSolve.classList.toggle('hidden', !(first && first.kind === 'grid10'));
    $('sheetMeta').textContent = '문제번호 ' + first.sheetNo + ' · ' + first.title +
      ' · ' + (first.kind === 'grid10' ? '10×10칸 2세트(200문항) · 한 판 2분 목표'
        : first.kind === 'exam' ? first.problems.length + '문항 · 60분 · 배점 3~6점'
        : first.problems.length + '문제') +
      (state.pages > 1 ? ' · ' + state.pages + '장' : '');
    saveSettings();
  }

  function newSheet() {
    state.base = randomBase();
    buildSheets();
    toast('새 문제를 뽑았어요 · 문제번호 ' + state.sheets[0].sheetNo);
    $('sheetArea').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------- 10×10칸 화면에서 바로 풀기 ---------------- */
  function openSolver() {
    var sheet = state.sheets[0];
    if (!sheet || sheet.kind !== 'grid10') { toast('10×10칸 문제에서만 바로 풀 수 있어요'); return; }
    Solver.open(sheet, {
      onSaved: function (input) {
        var rec = addRecord(sheet, input);
        var t = Records.metricSec(rec);
        toast('기록에 저장했어요 · ' + rec.correct + '/' + rec.total +
          (t === null ? '' : ' · ' + Records.fmtClock(t)) + ' · 오답 ' + Records.pctText(rec.errorRate));
        return rec;
      },
      onShowRecords: function () {
        recView.period = '30';
        recView.op = 'all';
        openRecords('grid');
      }
    });
  }

  /* ---------------- 인쇄 ---------------- */
  function printPapers(withAnswers) {
    if (!state.sheets.length) return;
    var html = state.sheets.map(function (s) { return Render.paperHTML(s); }).join('');
    if (withAnswers) {
      html += state.sheets.map(function (s) {
        return s.kind === 'exam' ? Render.examKeyHTML(s) : Render.paperHTML(s, { answers: true });
      }).join('');
    }
    $('printRoot').innerHTML = html;
    window.print();
  }

  function printRecords() {
    var items = loadRecords();
    if (!items.length) { toast('아직 기록이 없어요'); return; }
    var rows = items.slice().reverse().map(function (r) {
      var t = Records.metricSec(r);
      return '<tr><td>' + r.date + '</td><td>' + Render.esc(Records.labelOf(r)) + '</td><td>' + Render.esc(r.sheetNo || '—') +
        '</td><td style="text-align:right">' + (t === null ? '' : Records.fmtClock(t)) + '</td>' +
        '<td style="text-align:right">' + r.correct + ' / ' + r.total + '</td>' +
        '<td style="text-align:right">' + Records.pctText(r.errorRate) + '</td></tr>';
    }).join('');
    var blank = '';
    for (var i = 0; i < 6; i++) {
      blank += '<tr class="blank"><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>';
    }
    var gs = Records.stats(Records.filter(items, { mode: 'grid' }));
    var gridLine = gs.n ? ('10×10칸 ' + gs.n + '회 · 판당 평균 ' + (gs.avgSec === null ? '—' : Records.fmtClock(gs.avgSec)) +
      ' · 최고 ' + (gs.bestSec === null ? '—' : Records.fmtClock(gs.bestSec)) + ' (목표 2:00) · 오답률 ' + Records.pctText(gs.errorRate)) : '';
    $('printRoot').innerHTML = '<div class="records-print"><h2>답지 체크 기록표</h2>' +
      (gridLine ? '<p class="rp-sub">' + Render.esc(gridLine) + '</p>' : '') +
      '<table><colgroup><col style="width:13%"><col><col style="width:17%"><col style="width:12%"><col style="width:14%"><col style="width:11%"></colgroup>' +
      '<thead><tr><th>날짜</th><th>문제지</th><th>문제번호</th><th>걸린 시간</th><th>맞은 개수</th><th>오답률</th></tr></thead>' +
      '<tbody>' + rows + blank + '</tbody></table>' +
      '<p class="rp-foot">빈 줄은 종이 문제지를 풀고 직접 적는 곳입니다. 앱의 <b>답지 보기 → 답지 체크</b>에 숫자를 넣으면 그래프가 그려집니다.</p></div>';
    window.print();
  }

  /* ---------------- 정답 보기 ---------------- */
  function openAnswer(typeId, sheetNo, count) {
    var sheet;
    try {
      sheet = MathGen.generate(typeId, sheetNo, count);
    } catch (e) {
      toast('문제를 되살릴 수 없어요: ' + e.message);
      return;
    }
    var isExam = sheet.kind === 'exam';
    $('ovTitle').textContent = isExam ? '정답과 풀이' : (sheet.title + ' · 정답');
    $('ovBody').innerHTML = isExam ? Render.examKeyHTML(sheet) : Render.paperHTML(sheet, { answers: true });
    var gradeBtn = $('ovGrade');
    if (sheet.kind === 'list' || sheet.kind === 'grid10' || sheet.kind === 'diag' || isExam) {
      gradeBtn.classList.remove('hidden');
      gradeBtn.onclick = function () { openGradeForm(sheet); };
    } else {
      gradeBtn.classList.add('hidden');
    }
    $('overlay').classList.add('on');
    document.body.style.overflow = 'hidden';
  }

  function closeAnswer() {
    $('overlay').classList.remove('on');
    $('overlay').querySelector('.ov-bar').classList.remove('grading');
    document.body.style.overflow = '';
    var box = document.getElementById('gradeForm');
    if (box) box.remove();
    if (location.hash.indexOf('ans=') >= 0) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  /* ---------------- 답지 체크 · 기록 ---------------- */
  function addRecord(sheet, input) {
    var items = loadRecords();
    var m = MathGen.byId[sheet.menuId || sheet.typeId] || {};
    var rec = Records.recordFromSheet(sheet, input, {
      unit: m.unit || m.area || '', grade: m.grade || '', area: m.area || '',
      seq: Date.now() % 1000000
    });
    items.push(rec);
    saveRecords(items);
    var solved = load(LS_SOLVED, {});
    solved[sheet.menuId || sheet.typeId] = { date: rec.date };
    save(LS_SOLVED, solved);
    renderPanels();
    renderRecords();
    if ($('recOverlay').classList.contains('on')) renderRecView();
    scheduleSync();
    return rec;
  }

  function openGradeForm(sheet) {
    var bar = $('overlay').querySelector('.ov-bar');
    var old = document.getElementById('gradeForm');
    if (old) old.remove();
    var isGrid = sheet.kind === 'grid10';
    var maxSets = isGrid ? Math.max(1, Math.min(4, sheet.count || 2)) : 1;
    var baseTotal = isGrid ? 100 * maxSets : sheet.problems.length;

    var div = document.createElement('div');
    div.id = 'gradeForm';
    div.className = 'grade-form';

    var setsOpts = '';
    for (var s = 1; s <= maxSets; s++) {
      setsOpts += '<option value="' + s + '"' + (s === 1 ? ' selected' : '') + '>' + s + '판</option>';
    }

    div.innerHTML =
      '<div class="gf-head"><b>답지 체크</b><span id="gfTotal">' + (isGrid ? '총 100칸' : '총 ' + baseTotal + '문항') + '</span></div>' +
      (isGrid ? '<div class="gf-row"><label for="gfSets">이번에 한 판</label><select id="gfSets">' + setsOpts + '</select>' +
        '<span class="gf-hint">1판 = 100칸</span></div>' : '') +
      '<div class="gf-row"><label for="gfWrong">틀린 개수</label>' +
      '<input id="gfWrong" type="number" min="0" max="' + baseTotal + '" value="0" inputmode="numeric">' +
      '<span class="gf-hint" id="gfRight">맞은 ' + baseTotal + '</span></div>' +
      '<div class="gf-row"><label for="gfMin">걸린 시간</label>' +
      '<input id="gfMin" type="number" min="0" max="180" placeholder="분" inputmode="numeric" aria-label="분">' +
      '<span class="gf-unit">분</span>' +
      '<input id="gfSec" type="number" min="0" max="59" placeholder="초" inputmode="numeric" aria-label="초">' +
      '<span class="gf-unit">초</span></div>' +
      '<p class="gf-note">' + (isGrid ? '한 판(100칸) 2분이 목표예요. 시간은 비워 두고 저장해도 됩니다.' : '시간은 비워 두고 저장해도 됩니다.') + '</p>' +
      '<div class="gf-actions"><button type="button" id="gfSave">저장</button></div>';

    bar.parentNode.insertBefore(div, $('ovBody'));

    function curSets() {
      var el = $('gfSets');
      return el ? (parseInt(el.value, 10) || 1) : 1;
    }
    function curTotal() { return isGrid ? 100 * curSets() : baseTotal; }
    function refresh() {
      var t = curTotal();
      var w = parseInt($('gfWrong').value, 10);
      if (isNaN(w)) w = 0;
      w = Math.max(0, Math.min(t, w));
      $('gfWrong').max = String(t);
      $('gfTotal').textContent = isGrid ? '총 ' + t + '칸' : '총 ' + t + '문항';
      $('gfRight').textContent = '맞은 ' + (t - w) + ' · 오답 ' + Records.pctText(Records.errorRate(t - w, t));
    }
    $('gfWrong').addEventListener('input', refresh);
    if ($('gfSets')) $('gfSets').addEventListener('change', refresh);
    refresh();

    $('gfSave').addEventListener('click', function () {
      var total = curTotal();
      var wrong = parseInt($('gfWrong').value, 10);
      if (isNaN(wrong)) wrong = 0;
      var min = parseInt($('gfMin').value, 10);
      var sec = parseInt($('gfSec').value, 10);
      var rec = addRecord(sheet, {
        total: total, wrong: wrong, sets: curSets(),
        min: isNaN(min) ? null : min, sec: isNaN(sec) ? null : sec
      });
      div.remove();
      var t = Records.metricSec(rec);
      toast('기록했어요 · ' + rec.correct + '/' + rec.total +
        (t === null ? '' : ' · ' + (isGrid ? '판당 ' : '') + Records.fmtClock(t)) +
        ' · 오답 ' + Records.pctText(rec.errorRate));
    });
  }

  /* ---------------- 기록 상자 (화면 아래) ---------------- */
  function rateClass(v) { return v >= 30 ? 'bad' : (v >= 10 ? 'mid' : 'good'); }
  function kpiCard(label, value, sub) {
    return '<div class="rec-kpi"><span>' + Render.esc(label) + '</span><b>' + value + '</b><i>' + Render.esc(sub) + '</i></div>';
  }
  function shortestDate(iso) { return String(iso || '').slice(5).replace('-', '/'); }

  function renderRecords() {
    var items = loadRecords();
    var box = $('recordsBody');
    if (!items.length) {
      box.innerHTML = '<div class="empty">아직 기록이 없어요. 10×10칸은 <b>화면에서 바로 풀기</b>로 풀면 시간·오답이 바로 쌓이고, ' +
        '종이 문제지는 <b>답지 보기 → 답지 체크</b>로 넣을 수 있어요.</div>' +
        '<div class="rec-actions"><button type="button" id="recOpenBtn">기록·그래프 열기</button>' +
        '<button type="button" id="recPrintBtn">기록표 인쇄</button></div>';
      return;
    }
    var grid = Records.filter(items, { mode: 'grid' });
    var calc = Records.filter(items, { mode: 'calc' });
    var gs = Records.stats(grid), cs = Records.stats(calc);

    var h = '<div class="rec-sum">';
    if (gs.n) {
      var latest = null;
      grid.slice().reverse().some(function (r) {
        var t = Records.metricSec(r);
        if (t !== null) { latest = t; return true; }
        return false;
      });
      var note = latest === null ? '목표 2:00' : (latest <= Records.TARGET_SEC
        ? '목표까지 ' + Records.fmtDur(Records.TARGET_SEC - latest) + ' 남음'
        : '목표보다 ' + Records.fmtDur(latest - Records.TARGET_SEC) + ' 느림');
      h += kpiCard('10×10칸 최근 판당', latest === null ? '—' : Records.fmtClock(latest), note);
    }
    if (cs.n) {
      var lastCalc = calc[calc.length - 1];
      h += kpiCard('연산·진단 최근 오답률', Records.pctText(lastCalc.errorRate),
        shortestDate(lastCalc.date) + ' · ' + cs.n + '회 기록');
    }
    h += '</div>';

    var recent = items.slice(-6).reverse().map(function (r) {
      var t = Records.metricSec(r);
      return '<tr><td>' + shortestDate(r.date) + '</td>' +
        '<td class="title">' + Render.esc(Records.labelOf(r)) + '</td>' +
        '<td class="num">' + (t === null ? '—' : Records.fmtClock(t)) + (Records.isGrid(r) && t !== null ? '<i class="u">판당</i>' : '') + '</td>' +
        '<td class="num"><span class="rate ' + rateClass(r.errorRate) + '">' + Records.pctText(r.errorRate) + '</span></td>' +
        '<td>' + (r.sheetNo ? '<button type="button" data-rec-answer="' + Render.esc(r.typeId) + '|' + Render.esc(r.sheetNo) + '|' + r.total + '">정답</button>' : '') + '</td></tr>';
    }).join('');

    h += '<table><colgroup><col style="width:56px"><col><col style="width:54px"><col style="width:46px"><col style="width:42px"></colgroup>' +
      '<thead><tr><th>날짜</th><th>문제지</th><th>시간</th><th>오답</th><th></th></tr></thead><tbody>' + recent + '</tbody></table>' +
      '<div class="rec-actions"><button type="button" id="recOpenBtn" class="primary">그래프로 보기</button>' +
      '<button type="button" id="recPrintBtn">기록표 인쇄</button></div>';
    box.innerHTML = h;
  }

  /* ---------------- 기록 · 그래프 화면 ---------------- */
  var recView = { open: false, tab: 'grid', op: 'all', period: '30', typeId: 'all', addOpen: false };
  var PERIODS = [['7', '최근 7일'], ['30', '한 달(30일)'], ['all', '전체']];

  function openRecords(tab) {
    if (tab === 'grid' || tab === 'calc') recView.tab = tab;
    else if (recView.tab !== 'grid' && recView.tab !== 'calc') recView.tab = 'grid';
    recView.open = true;
    renderRecView();
    $('recOverlay').classList.add('on');
    document.body.style.overflow = 'hidden';
    $('recOverlay').scrollTop = 0;
    maybePull();
  }
  function closeRecords() {
    recView.open = false;
    $('recOverlay').classList.remove('on');
    if (!$('overlay').classList.contains('on')) document.body.style.overflow = '';
  }

  function renderRecView() {
    var items = loadRecords();
    var seg = '<div class="seg">' +
      '<button type="button" data-seg="grid" class="' + (recView.tab === 'grid' ? 'on' : '') + '">10×10칸 2분</button>' +
      '<button type="button" data-seg="calc" class="' + (recView.tab === 'calc' ? 'on' : '') + '">연산·진단</button></div>';
    $('recBody').innerHTML = syncBarHTML() + seg + (recView.tab === 'grid' ? gridTabHTML(items) : calcTabHTML(items));
  }

  function gridTabHTML(items) {
    var all = Records.filter(items, { mode: 'grid' });
    var period = recView.period || '30';
    var days = period === 'all' ? null : Number(period);
    var today = Records.isoDate(new Date());
    var list = Records.filter(all, { op: recView.op, days: days, today: today });
    var st = Records.stats(list);
    /* 하루에 여러 판 풀면 판마다 점 하나 (날짜 평균으로 뭉개지 않는다) */
    var series = Records.roundSeries(list, { limit: 200 });
    var inTarget = 0;
    list.forEach(function (r) {
      var t = Records.metricSec(r);
      if (t !== null && t <= Records.TARGET_SEC) inTarget++;
    });

    var chips = '';
    [['all', '전체'], ['+', '덧셈'], ['-', '뺄셈'], ['×', '곱셈']].forEach(function (c) {
      chips += '<button type="button" class="chip' + (recView.op === c[0] ? ' on' : '') + '" data-op="' +
        Render.esc(c[0]) + '">' + c[1] + '</button>';
    });
    var perChips = '';
    PERIODS.forEach(function (c) {
      perChips += '<button type="button" class="chip' + (period === c[0] ? ' on' : '') + '" data-period="' +
        c[0] + '">' + c[1] + '</button>';
    });
    var rangeLabel = period === 'all' ? '전체 기록' : (period === '7' ? '최근 7일' : '최근 한 달(30일)');

    var h = '<div class="rec-card"><div class="chips">' + chips + '</div>';
    h += '<div class="chips">' + perChips + '</div>';
    if (!list.length) {
      h += '<div class="rec-empty">' + (all.length
        ? (rangeLabel + '에 기록이 없어요. 기간을 넓혀 보세요.')
        : '10×10칸 기록이 아직 없어요.<br>문제지에서 <b>화면에서 바로 풀기</b>로 풀면 시간·오답이 바로 기록되고,<br><b>답지 보기 → 답지 체크</b>로 종이 문제지를 넣을 수도 있어요.') + '</div>';
    } else {
      var latest = null;
      list.slice().reverse().some(function (r) {
        var t = Records.metricSec(r);
        if (t !== null) { latest = t; return true; }
        return false;
      });
      var goal = latest === null ? '목표 2:00' : (latest <= Records.TARGET_SEC
        ? '목표보다 ' + Records.fmtDur(Records.TARGET_SEC - latest) + ' 남음'
        : '목표보다 ' + Records.fmtDur(latest - Records.TARGET_SEC) + ' 느림');
      h += '<p class="rec-note">' + Render.esc(rangeLabel) + ' · ' + Records.dayCount(list) + '일 · ' + series.length +
        '판 · 2분 안에 ' + inTarget + '판</p>';
      h += '<div class="rec-sum">' +
        kpiCard('최근 판당', latest === null ? '—' : Records.fmtClock(latest), goal) +
        kpiCard('최고 기록', st.bestSec === null ? '—' : Records.fmtClock(st.bestSec), '목표 2:00') +
        kpiCard('오답률', Records.pctText(st.errorRate), st.n + '회 · ' + st.total + '칸') +
        '</div>';
      h += '<h4 class="rec-h">판당 걸린 시간 <em>점 하나 = 한 판 · 점선 = 2분 목표</em></h4>';
      h += Records.svgChart({
        points: series.map(function (d) { return { label: d.label, value: d.timeSec }; }),
        target: Records.TARGET_SEC, kind: 'time',
        aria: '10×10칸 판당 걸린 시간 그래프 (' + rangeLabel + ', 푼 판마다)'
      }) || '<div class="rec-empty">시간을 넣은 기록이 아직 없어요.</div>';
      h += '<h4 class="rec-h">오답률 <em>점 하나 = 한 판 · 날짜는 그날 첫 점</em></h4>';
      h += Records.svgChart({
        points: series.map(function (d) { return { label: d.label, value: d.errorRate }; }),
        kind: 'rate', aria: '10×10칸 오답률 그래프 (푼 판마다)'
      }) || '';
    }
    h += '</div>';

    if (list.length) {
      var rows = list.slice().reverse().slice(0, 20).map(function (r) {
        var t = Records.metricSec(r);
        return '<tr><td>' + shortestDate(r.date) + '</td>' +
          '<td>' + Render.esc(Records.opLabel(r.op)) + ' ' + r.sets + '판</td>' +
          '<td class="num">' + (t === null ? '—' : Records.fmtClock(t)) + '</td>' +
          '<td class="num">' + r.wrong + '칸</td>' +
          '<td class="num"><span class="rate ' + rateClass(r.errorRate) + '">' + Records.pctText(r.errorRate) + '</span></td>' +
          '<td><button type="button" class="x" data-del="' + Render.esc(r.id) + '" aria-label="이 기록 지우기">✕</button></td></tr>';
      }).join('');
      h += '<div class="rec-card"><h4 class="rec-h">기록 <em>최근 20</em></h4>' +
        '<table class="rec-table"><colgroup><col style="width:56px"><col style="width:62px"><col style="width:50px"><col style="width:40px"><col style="width:46px"><col style="width:26px"></colgroup>' +
        '<thead><tr><th>날짜</th><th>종류</th><th>판당</th><th>틀림</th><th>오답</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div>';
    }

    var gridTypes = menuOf('area', function (m) { return m.kind === 'grid10'; });
    var opts = gridTypes.map(function (m) {
      return '<option value="' + Render.esc(m.id) + '">' + Render.esc(m.subtitle || m.label) + '</option>';
    }).join('');
    h += '<div class="rec-card"><button type="button" class="rec-add-toggle" id="recAddToggle">' +
      (recView.addOpen ? '닫기' : '＋ 종이 문제지 기록 직접 추가') + '</button>';
    if (recView.addOpen) {
      h += '<div class="rec-form">' +
        '<div class="gf-row"><label for="recAddType">유형</label><select id="recAddType">' + opts + '</select></div>' +
        '<div class="gf-row"><label for="recAddDate">날짜</label><input id="recAddDate" type="date" value="' + Records.isoDate(new Date()) + '"></div>' +
        '<div class="gf-row"><label for="recAddSets">판 수</label><select id="recAddSets"><option value="1">1판(100칸)</option><option value="2">2판(200칸)</option></select></div>' +
        '<div class="gf-row"><label for="recAddWrong">틀린 칸</label><input id="recAddWrong" type="number" min="0" value="0" inputmode="numeric"></div>' +
        '<div class="gf-row"><label for="recAddMin">시간</label><input id="recAddMin" type="number" min="0" max="180" inputmode="numeric" aria-label="분">' +
        '<span class="gf-unit">분</span><input id="recAddSec" type="number" min="0" max="59" inputmode="numeric" aria-label="초">' +
        '<span class="gf-unit">초</span></div>' +
        '<button type="button" class="rec-save" id="recAddSave">저장</button></div>';
    }
    h += '</div>';
    return h;
  }

  function calcTabHTML(items) {
    var all = Records.filter(items, { mode: 'calc' });
    var h = '<div class="rec-card">';
    if (!all.length) {
      h += '<div class="rec-empty">연산·진단 기록이 아직 없어요.<br>문제지에서 <b>답지 보기 → 답지 체크</b>를 누르면 날짜별로 쌓입니다.</div></div>';
      return h;
    }
    var units = Records.unitStats(all);
    var known = units.some(function (u) { return u.typeId === recView.typeId; });
    if (recView.typeId !== 'all' && !known) recView.typeId = 'all';
    var list = Records.filter(all, { typeId: recView.typeId });
    var st = Records.stats(list);
    /* 연산·진단도 푼 회차마다 점 하나 */
    var series = Records.roundSeries(list, { limit: 60 });

    var groups = {}, order = [];
    units.forEach(function (u) {
      var key = u.grade || '기타';
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(u);
    });
    order.sort();
    var sel = '<select id="recTypeSel" aria-label="단원 고르기"><option value="all"' +
      (recView.typeId === 'all' ? ' selected' : '') + '>전체 (푼 순서대로)</option>';
    order.forEach(function (k) {
      sel += '<optgroup label="' + Render.esc(SEM_LABEL[k] || gradeLabel(k) || k) + '">';
      groups[k].forEach(function (u) {
        sel += '<option value="' + Render.esc(u.typeId) + '"' + (recView.typeId === u.typeId ? ' selected' : '') + '>' +
          Render.esc(u.label) + ' (' + u.count + '회)</option>';
      });
      sel += '</optgroup>';
    });
    sel += '</select>';

    h += sel;
    h += '<div class="rec-sum">' +
      kpiCard('최근 오답률', Records.pctText(st.errorRate), st.n + '회 · ' + st.total + '문항') +
      kpiCard('기록한 유형', units.length + '개', '전체 ' + all.length + '회') +
      '</div>';
    h += '<h4 class="rec-h">오답률 추이 <em>' + (recView.typeId === 'all' ? '점 하나 = 한 판' : '선택한 단원') + '</em></h4>';
    h += Records.svgChart({
      points: series.map(function (d) { return { label: d.label, value: d.errorRate }; }),
      kind: 'rate', aria: '오답률 추이 그래프 (푼 회차마다)'
    });
    if (series.some(function (d) { return d.timeSec !== null; })) {
      h += '<h4 class="rec-h">걸린 시간 <em>점 하나 = 한 판 · 날짜는 그날 첫 점</em></h4>';
      h += Records.svgChart({
        points: series.map(function (d) { return { label: d.label, value: d.timeSec }; }),
        kind: 'time', aria: '걸린 시간 그래프 (푼 회차마다)'
      });
    }
    h += '</div>';

    var weak = Records.weakUnits(all, 5);
    h += '<div class="rec-card"><h4 class="rec-h">약한 단원 <em>오답률 높은 순</em></h4>';
    if (!weak.length) {
      h += '<div class="rec-empty">아직 눈에 띄게 약한 단원이 없어요. (10문항 이상 푼 단원에서 찾습니다)</div>';
    } else {
      weak.forEach(function (u) {
        h += '<div class="weak-row"><div class="weak-main"><b>' + Render.esc(u.label) + '</b>' +
          '<span>' + Render.esc(u.unit || u.title || '') + ' · ' + u.count + '회 · 최근 ' + shortestDate(u.lastDate) + '</span></div>' +
          '<span class="rate ' + rateClass(u.errorRate) + '">' + Records.pctText(u.errorRate) + '</span>' +
          '<button type="button" data-repick="' + Render.esc(u.typeId) + '">다시 뽑기</button></div>';
      });
    }
    h += '</div>';

    var rows = list.slice().reverse().slice(0, 20).map(function (r) {
      var t = Records.metricSec(r);
      return '<tr><td>' + shortestDate(r.date) + '</td>' +
        '<td class="title">' + Render.esc(Records.labelOf(r)) + '</td>' +
        '<td class="num">' + (t === null ? '—' : Records.fmtClock(t)) + '</td>' +
        '<td class="num">' + r.correct + '/' + r.total + '</td>' +
        '<td class="num"><span class="rate ' + rateClass(r.errorRate) + '">' + Records.pctText(r.errorRate) + '</span></td>' +
        '<td><button type="button" class="x" data-del="' + Render.esc(r.id) + '" aria-label="이 기록 지우기">✕</button></td></tr>';
    }).join('');
    h += '<div class="rec-card"><h4 class="rec-h">기록 <em>최근 20</em></h4>' +
      '<table class="rec-table"><colgroup><col style="width:56px"><col><col style="width:46px"><col style="width:44px"><col style="width:44px"><col style="width:26px"></colgroup>' +
      '<thead><tr><th>날짜</th><th>문제지</th><th>시간</th><th>정답</th><th>오답</th><th></th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>';
    return h;
  }

  function deleteRecord(id) {
    var items = loadRecords();
    var idx = -1;
    for (var i = 0; i < items.length; i++) if (items[i].id === id) { idx = i; break; }
    if (idx < 0) return;
    var r = items[idx];
    if (!window.confirm(r.date + ' · ' + Records.labelOf(r) + ' 기록을 지울까요?')) return;
    items.splice(idx, 1);
    saveRecords(items);
    Sync.markDeleted(id);
    renderRecView();
    renderRecords();
    toast('기록을 지웠어요');
    scheduleSync();
  }

  function saveManualRecord() {
    var sel = $('recAddType');
    var def = sel ? MathGen.byId[sel.value] : null;
    if (!def) return;
    var sets = parseInt($('recAddSets').value, 10) || 1;
    var wrong = parseInt($('recAddWrong').value, 10);
    if (isNaN(wrong)) wrong = 0;
    var min = parseInt($('recAddMin').value, 10);
    var sec = parseInt($('recAddSec').value, 10);
    addRecord({
      typeId: def.genId || def.id, menuId: def.id, kind: 'grid10',
      title: def.title, subtitle: def.subtitle || def.label, count: sets
    }, {
      total: 100 * sets, wrong: wrong, sets: sets,
      date: $('recAddDate').value || Records.isoDate(new Date()),
      min: isNaN(min) ? null : min, sec: isNaN(sec) ? null : sec
    });
    recView.addOpen = false;
    renderRecView();
    toast('기록을 추가했어요');
  }

  function openTypeFromRecords(menuId) {
    var m = MathGen.byId[menuId];
    if (!m) { toast('그 유형을 찾을 수 없어요'); return; }
    closeRecords();
    if (state.tab === 'grade') {
      state.gradeGrade = m.grade;
      state.gradeSelected = String(m.grade || '').split('-')[0] || state.gradeSelected;
      state.gradeUnit = m.unit;
    } else if (m.tab === 'area') {
      state.areaName = m.area;
    } else if (m.tab === 'diag') {
      state.diagGrade = m.grade;
    } else if (m.tab === 'exam') {
      state.examGrade = m.grade;
      state.examMonth = m.month;
    }
    setTab(m.tab);
    selectType(m.id);
  }

  function onRecBodyClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var seg = t.closest('[data-seg]');
    if (seg) { recView.tab = seg.getAttribute('data-seg'); renderRecView(); return; }
    var op = t.closest('[data-op]');
    if (op) { recView.op = op.getAttribute('data-op'); renderRecView(); return; }
    var per = t.closest('[data-period]');
    if (per) { recView.period = per.getAttribute('data-period'); renderRecView(); return; }
    var del = t.closest('[data-del]');
    if (del) { deleteRecord(del.getAttribute('data-del')); return; }
    var rep = t.closest('[data-repick]');
    if (rep) { openTypeFromRecords(rep.getAttribute('data-repick')); return; }
    if (t.closest('#recAddToggle')) { recView.addOpen = !recView.addOpen; renderRecView(); return; }
    if (t.closest('#recAddSave')) { saveManualRecord(); return; }
    if (t.closest('#syncBadge')) { syncState.open = !syncState.open; renderRecView(); return; }
    if (t.closest('#syncConnect')) { connectSync(); return; }
    if (t.closest('#syncNow')) { runSync(true); return; }
    if (t.closest('#syncOff')) { disconnectSync(); return; }
    if (t.closest('#syncExport')) { exportBackup(); return; }
    if (t.closest('#syncImport')) { var f = $('syncFile'); if (f) f.click(); return; }
  }

  function onRecBodyChange(e) {
    if (e.target && e.target.id === 'recTypeSel') {
      recView.typeId = e.target.value;
      renderRecView();
    }
    if (e.target && e.target.id === 'syncFile') {
      importBackup(e.target.files && e.target.files[0]);
    }
  }

  /* ---------------- 기기 동기화 (폰 ↔ 맥북·아이패드 · 구글 시트) ----------------
     연결은 기기마다 딱 한 번. 그 뒤로는 저장할 때 올리고, 기록 화면을 열 때 받아온다. */
  var syncState = { busy: false, status: '', lastError: '', lastSyncAt: '', timer: 0, open: false };

  function syncCfg() { return Sync.cfg(); }

  function fmtSyncTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function syncStatusText() {
    var c = syncCfg();
    if (!Sync.ready(c)) return '연결 안 됨';
    if (syncState.busy) return '동기화 중…';
    if (syncState.status === 'error') return syncState.lastError || '연결을 확인해 주세요';
    var t = syncState.lastSyncAt || c.lastSyncAt;
    return t ? '연결됨 · 마지막 ' + fmtSyncTime(t) : '연결됨';
  }

  function syncBarHTML() {
    var c = syncCfg();
    var ready = Sync.ready(c);
    var cls = !ready ? 'off' : (syncState.busy ? 'busy' : (syncState.status === 'error' ? 'error' : 'on'));
    var label = !ready ? '기기 동기화' : (syncState.busy ? '동기화 중…' : (syncState.status === 'error' ? '기기 동기화 · 오류' : '기기 동기화 · 연결됨'));
    var when = !ready ? '폰·맥북 기록을 하나로' : syncStatusText();
    return '<div class="sync-bar">' +
      '<button type="button" class="sync-badge ' + cls + '" id="syncBadge">☁️ ' + Render.esc(label) + '</button>' +
      '<span class="sync-when">' + Render.esc(when) + '</span></div>' +
      (syncState.open ? syncSettingsHTML() : '');
  }

  function syncSettingsHTML() {
    var c = syncCfg();
    var ready = Sync.ready(c);
    var h = '<div class="sync-card">';
    if (!ready) {
      h += '<p class="sync-lead">구글 시트에 <b>한 번만</b> 연결해 두면, 시온이가 <b>폰</b>에서 풀어도 어머님이 <b>맥북·아이패드</b>에서 봐도 기록이 하나로 모입니다.</p>' +
        '<div class="gf-row"><label for="syncUrl">웹 앱 주소</label><input id="syncUrl" type="url" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec"></div>' +
        '<div class="gf-row"><label for="syncPin">동기화 암호</label><input id="syncPin" type="text" inputmode="numeric" autocomplete="off" autocapitalize="off" autocorrect="off" placeholder="4788"></div>' +
        '<p class="sync-hint">시트에 붙인 코드의 <b>SYNC_PIN</b> 값(4788)과 같게 적어 주세요. 주소는 <b>/exec</b>로 끝나야 합니다.</p>' +
        '<button type="button" class="sync-primary" id="syncConnect">연결하고 지금 동기화</button>';
    } else {
      h += '<p class="sync-lead">' + Render.esc(syncStatusText()) + '<br><span class="sync-url">' + Render.esc(c.url) + '</span></p>' +
        '<button type="button" class="sync-primary" id="syncNow">지금 동기화</button>' +
        '<button type="button" class="sync-plain" id="syncOff">이 기기에서 연결 해제</button>';
    }
    h += '<div class="sync-row"><button type="button" class="sync-plain" id="syncExport">JSON 백업 내보내기</button>' +
      '<button type="button" class="sync-plain" id="syncImport">JSON 백업 가져오기</button></div>' +
      '<input type="file" id="syncFile" accept=".json,application/json" class="hidden">' +
      '<p class="sync-hint">기록은 이 기기와 어머님 구글 시트에만 저장됩니다. 폰과 맥북은 같은 암호로 연결해 주세요.</p></div>';
    return h;
  }

  function idSig(list) { return (list || []).map(function (r) { return r && r.id; }).join(','); }

  function refreshRecordViews() {
    renderRecords();
    if (!$('recOverlay').classList.contains('on')) return;
    var a = document.activeElement;
    if (a && $('recBody').contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return;
    renderRecView();
  }

  function runSync(manual, okMsg) {
    var c = syncCfg();
    if (!Sync.ready(c)) {
      if (manual) { syncState.open = true; renderRecView(); }
      return;
    }
    if (syncState.busy) return;
    syncState.busy = true;
    syncState.status = '';
    if (manual) renderRecView();

    var local = loadRecords();
    var mineDeleted = Sync.deletedIds();
    Sync.post(c.url, Sync.buildUpsertBody(c.pin, local, mineDeleted))
      .catch(function () { return { unreadable: true }; })
      .then(function () { return Sync.pull(c.url, c.pin); })
      .then(function (res) {
        syncState.busy = false;
        if (!res || !res.ok) {
          syncState.status = 'error';
          syncState.lastError = Sync.errorText(res && res.code, res && res.error);
          if (manual) { renderRecView(); toast(syncState.lastError); }
          return;
        }
        var deleted = Sync.mergeDeleted(mineDeleted, res.deleted || []);
        var merged = Sync.mergeRecords(local, res.items || [], deleted);
        var changed = idSig(merged) !== idSig(local) || JSON.stringify(merged) !== JSON.stringify(local);
        var added = 0;
        var have = {};
        local.forEach(function (r) { have[r.id] = 1; });
        merged.forEach(function (r) { if (!have[r.id]) added++; });
        if (changed) { saveRecords(merged); refreshRecordViews(); }
        var at = res.updatedAt || new Date().toISOString();
        Sync.saveCfg({ url: c.url, pin: c.pin, auto: true, lastSyncAt: at });
        syncState.status = 'ok';
        syncState.lastSyncAt = at;
        if (manual) {
          if ($('recOverlay').classList.contains('on')) renderRecView();
          toast(okMsg || (added > 0 ? '동기화했어요 · ' + added + '건 새로 받았어요' : '동기화했어요'));
        }
      })
      .catch(function () {
        syncState.busy = false;
        syncState.status = 'error';
        syncState.lastError = '구글 시트에 연결하지 못했어요';
        if (manual) { renderRecView(); toast(syncState.lastError); }
      });
  }

  function maybePull() {
    var c = syncCfg();
    if (!Sync.ready(c) || syncState.busy) return;
    var last = syncState.lastSyncAt || c.lastSyncAt || '';
    var t = last ? new Date(last).getTime() : 0;
    if (t && (Date.now() - t) < 45000) return;
    runSync(false);
  }

  function scheduleSync() {
    if (!Sync.ready()) return;
    if (syncState.timer) clearTimeout(syncState.timer);
    syncState.timer = setTimeout(function () { syncState.timer = 0; runSync(false); }, 1200);
  }

  function connectSync() {
    var urlEl = $('syncUrl'), pinEl = $('syncPin');
    var url = Sync.normalizeUrl(urlEl ? urlEl.value : '');
    var pin = String((pinEl && pinEl.value) || '').trim();
    if (!/^https?:\/\//i.test(url)) {
      toast('웹 앱 주소(…/exec)를 붙여 넣어 주세요');
      if (urlEl) urlEl.focus();
      return;
    }
    if (!pin) {
      toast('동기화 암호(4788)를 적어 주세요');
      if (pinEl) pinEl.focus();
      return;
    }
    var old = syncCfg();
    Sync.saveCfg({ url: url, pin: pin, auto: true, lastSyncAt: old.lastSyncAt || '' });
    syncState.status = '';
    syncState.lastError = '';
    toast('연결을 확인하는 중…');
    runSync(true, '기기 동기화가 연결됐어요!');
  }

  function disconnectSync() {
    if (!window.confirm('이 기기에서 구글 시트 동기화를 끊을까요?\n시트에 저장된 기록은 그대로 남아 있어요.')) return;
    Sync.clearCfg();
    syncState.status = ''; syncState.lastError = ''; syncState.lastSyncAt = '';
    renderRecView();
    toast('이 기기에서 동기화를 끊었어요');
  }

  function exportBackup() {
    var data = { app: 'math-practice', v: 2, exportedAt: new Date().toISOString(), items: loadRecords() };
    var blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '연산기록_' + Records.isoDate(new Date()).replace(/-/g, '') + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e) { } }, 2000);
    toast('JSON 백업 파일을 내려받았어요');
  }

  function importBackup(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var data = null;
      try { data = JSON.parse(String(reader.result || '')); } catch (e) { data = null; }
      if (!data) { toast('JSON 파일을 읽지 못했어요'); return; }
      var list = Object.prototype.toString.call(data) === '[object Array]' ? data : (data.items || []);
      var incoming = Records.migrate(list).items;
      if (!incoming.length) { toast('가져올 기록이 없어요'); return; }
      var merged = Sync.mergeRecords(loadRecords(), incoming, Sync.deletedIds());
      saveRecords(merged);
      refreshRecordViews();
      toast('기록 ' + merged.length + '건으로 합쳤어요');
      scheduleSync();
    };
    reader.readAsText(file);
  }

  function stripSyncParams() {
    try {
      var q = new URLSearchParams(location.search || '');
      ['sync', 'url', 'pin'].forEach(function (k) { q.delete(k); });
      var h = String(location.hash || '').replace(/^#/, '');
      var hq = h ? new URLSearchParams(h) : null;
      if (hq && (hq.has('sync') || hq.has('url') || hq.has('pin'))) {
        hq.delete('sync'); hq.delete('url'); hq.delete('pin');
        h = hq.toString();
      }
      var qs = q.toString();
      var out = location.pathname + (qs ? '?' + qs : '') + (h ? '#' + h : '');
      history.replaceState(null, '', out);
    } catch (e) { /* 구형 브라우저는 그냥 둔다 */ }
  }

  /* ---------------- 설정 저장/복원 ---------------- */
  function saveSettings() {
    save(LS_SET, {
      tab: state.tab, typeId: state.typeId, count: state.count, pages: state.pages,
      base: state.base, diagGrade: state.diagGrade, gradeGrade: state.gradeGrade,
      gradeSelected: state.gradeSelected, gradeUnit: state.gradeUnit,
      areaName: state.areaName, custom: state.custom, customMode: state.customMode,
      examGrade: state.examGrade, examMonth: state.examMonth
    });
  }
  function restoreSettings() {
    var s = load(LS_SET, null);
    if (!s) return;
    state.tab = s.tab || state.tab;
    state.typeId = s.typeId || null;
    state.count = s.count || 10;
    state.pages = Math.min(5, Math.max(1, s.pages || 1));
    state.base = typeof s.base === 'number' ? s.base : state.base;
    state.diagGrade = s.diagGrade || '3-1';
    state.gradeGrade = s.gradeGrade || '3-1';
    state.gradeSelected = s.gradeSelected || '3';
    state.gradeUnit = s.gradeUnit || null;
    state.areaName = s.areaName || '10×10칸';
    state.examGrade = s.examGrade || '4';
    state.examMonth = s.examMonth || '9';
    state.custom = s.custom || 20;
    state.customMode = !!s.customMode;
  }

  /* ---------------- 탭 ---------------- */
  function typeFitsTab() {
    var def = MathGen.byId[state.typeId];
    if (!def || state.tab === 'qr') return false;
    if (def.tab !== state.tab) return false;
    if (state.tab === 'area' && def.area && def.area !== state.areaName) return false;
    if (state.tab === 'grade' && (def.grade !== state.gradeGrade || def.unit !== state.gradeUnit)) return false;
    if (state.tab === 'diag' && def.grade !== state.diagGrade) return false;
    if (state.tab === 'exam' && (def.grade !== state.examGrade || def.month !== state.examMonth)) return false;
    return true;
  }

  function updateSheetVisibility() {
    var show = typeFitsTab();
    $('controls').classList.toggle('hidden', !show);
    $('sheetArea').style.display = show ? '' : 'none';
    $('pickHint').classList.toggle('hidden', show || state.tab === 'qr');
    ['dockPrint', 'dockPrintAns', 'dockSolve'].forEach(function (id) {
      var b = $(id);
      if (!b) return;
      b.disabled = !show;
      b.style.opacity = show ? '' : '.45';
    });
  }

  function setTab(tab) {
    state.tab = tab;
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
      t.classList.toggle('on', t.getAttribute('data-tab') === tab);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.panel'), function (p) {
      p.classList.toggle('on', p.id === 'panel-' + tab);
    });
    updateSheetVisibility();
    saveSettings();
    if (tab === 'exam') {
      var def = MathGen.byId[state.typeId];
      if (!def || def.tab !== 'exam' || def.grade !== state.examGrade || def.month !== state.examMonth) {
        selectType(examTypeId(), { keepScroll: true });
      }
    }
  }

  /* ---------------- QR 정답확인 ---------------- */
  function fillQrTypes() {
    var groups = { diag: '진단테스트', grade: '학년별 연산', area: '영역별 연산', geo: '초등도형', exam: '심화·경시 (3·6·9·12월)' };
    var html = '';
    Object.keys(groups).forEach(function (tab) {
      html += '<optgroup label="' + groups[tab] + '">';
      menuOf(tab).forEach(function (m) {
        var gen = MathGen.byId[m.genId || m.id];
        html += '<option value="' + (m.genId || m.id) + '">' +
          Render.esc((m.grade ? '[' + (m.tab === 'exam' ? gradeLabel(m.grade) : m.grade) + '] ' : '') + m.label) + '</option>';
      });
      html += '</optgroup>';
    });
    $('qrType').innerHTML = html;
  }

  function parseHash() {
    var h = location.hash || '';
    if (h.indexOf('ans=') < 0) return null;
    var q = {};
    h.replace(/^#/, '').split('&').forEach(function (kv) {
      var p = kv.split('=');
      if (p.length === 2) q[p[0]] = decodeURIComponent(p[1]);
    });
    if (!q.ans || !q.type) return null;
    return { sheetNo: q.ans, typeId: q.type, count: parseInt(q.count || '10', 10) || 10 };
  }

  /* ---------------- 시작 ---------------- */
  function init() {
    restoreSettings();
    renderPanels();

    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
      t.addEventListener('click', function () { setTab(t.getAttribute('data-tab')); });
    });

    $('selCount').addEventListener('change', function () {
      var custom = $('customCount');
      if (this.value === 'custom') {
        state.customMode = true;
        state.count = state.custom;
        buildSheets();
        custom.focus();
        return;
      }
      state.customMode = false;
      custom.classList.add('hidden');
      state.count = parseInt(this.value, 10);
      buildSheets();
    });
    $('customCount').addEventListener('change', function () {
      var v = parseInt(this.value, 10);
      if (!v || v < 1) v = 1;
      if (v > 40) v = 40;
      this.value = String(v);
      state.custom = v;
      state.count = v;
      buildSheets();
    });
    $('selPages').addEventListener('change', function () {
      state.pages = parseInt(this.value, 10) || 1;
      buildSheets();
    });

    $('btnPrint').onclick = function () { printPapers(false); };
    $('btnPrintAns').onclick = function () { printPapers(true); };
    $('dockPrint').onclick = function () { printPapers(false); };
    $('dockPrintAns').onclick = function () { printPapers(true); };
    $('dockNew').onclick = newSheet;
    $('btnNew').onclick = newSheet;
    $('btnSolve').onclick = openSolver;
    $('dockSolve').onclick = openSolver;
    $('dockRecords').onclick = printRecords;
    $('btnRecords').onclick = function () { openRecords(); };
    $('recClose').onclick = closeRecords;
    $('recPrint').onclick = printRecords;
    $('recOverlay').addEventListener('click', function (e) {
      if (e.target === $('recOverlay')) closeRecords();
    });
    $('recBody').addEventListener('click', onRecBodyClick);
    $('recBody').addEventListener('change', onRecBodyChange);
    $('recordsBody').addEventListener('click', function (e) {
      if (!e.target.closest) return;
      if (e.target.closest('#recOpenBtn')) { openRecords(); return; }
      if (e.target.closest('#recPrintBtn')) { printRecords(); return; }
      var a = e.target.closest('[data-rec-answer]');
      if (a) {
        var p = a.getAttribute('data-rec-answer').split('|');
        openAnswer(p[0], p[1], parseInt(p[2], 10) || 10);
      }
    });
    $('btnAnswer').onclick = function () {
      if (!state.sheets.length) return;
      var s = state.sheets[0];
      openAnswer(s.typeId, s.sheetNo, s.count);
    };
    $('ovClose').onclick = closeAnswer;
    $('overlay').addEventListener('click', function (e) {
      if (e.target === $('overlay')) closeAnswer();
    });

    $('qrGo').onclick = function () {
      var no = $('qrNo').value.trim();
      if (!/^\d{6}-\d{5}$/.test(no)) { toast('문제번호를 261202-29806 처럼 넣어 주세요'); return; }
      openAnswer($('qrType').value, no, parseInt($('qrCount').value, 10) || 10);
    };
    fillQrTypes();
    $('qrType').addEventListener('change', function () {
      var def = MathGen.byId[this.value];
      if (!def) return;
      var n = def.fixedCount || (def.kind === 'grid10' ? 2 : (def.kind === 'clock' ? 12 : (def.defaultCount || 10)));      var opts = Array.prototype.map.call($('qrCount').options, function (o) { return o.value; });
      if (opts.indexOf(String(n)) >= 0) $('qrCount').value = String(n);
      else {
        var opt = document.createElement('option');
        opt.value = String(n); opt.textContent = n + '문제';
        $('qrCount').appendChild(opt);
        $('qrCount').value = String(n);
      }
    });

    bindList($('diagList'));
    bindList($('gradeList'));
    bindList($('areaList'));
    bindList($('geoList'));

    if (!state.typeId || !MathGen.byId[state.typeId]) {
      state.typeId = 'diag-31-total';
      state.count = 32;
    }
    setTab(state.tab === 'qr' ? 'qr' : state.tab);
    buildSheets();
    updateSheetVisibility();
    renderRecords();

    var parsed = parseHash();
    if (parsed) {
      setTab('qr');
      openAnswer(parsed.typeId, parsed.sheetNo, parsed.count);
    }
    window.addEventListener('hashchange', function () {
      var p = parseHash();
      if (p) openAnswer(p.typeId, p.sheetNo, p.count);
    });

    /* 원클릭 연결 링크(?sync=…&pin=…)로 들어오면 바로 연결하고 주소를 깔끔하게 지운다 */
    var link = Sync.parseSyncParams(location.search, location.hash);
    if (link) {
      Sync.saveCfg({ url: link.url, pin: link.pin, auto: true });
      stripSyncParams();
      toast('기기 동기화를 연결하는 중…');
      runSync(true, '기기 동기화가 연결됐어요!');
    } else if (Sync.ready()) {
      maybePull();
    }

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () { });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
