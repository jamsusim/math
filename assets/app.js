/* app.js — 화면 조립, 인쇄, 기록, QR 정답 보기 */
(function () {
  'use strict';

  var LS_SET = 'mathPractice.settings.v1';
  var LS_REC = 'mathPractice.records.v1';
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
      { value: '5-2', label: '초5 2학기' }
    ], state.diagGrade, function (v) { state.diagGrade = v; renderDiag(); });
    var list = menuOf('diag', function (m) { return m.grade === state.diagGrade; });
    renderList($('diagList'), list);
  }

  function soonText(label) {
    return '<div class="soon"><b>' + Render.esc(label) + '</b> 목차는 아직 준비 중입니다.<br>' +
      '지금은 초3~초5 연산과 초4-1 각도까지 쓸 수 있어요.</div>';
  }

  var GRADE_TABS = [
    { value: '1', label: '초1', soon: true }, { value: '2', label: '초2', soon: true },
    { value: '3', label: '초3' }, { value: '4', label: '초4' },
    { value: '5', label: '초5' }, { value: '6', label: '초6', soon: true },
    { value: 'm1', label: '중1', soon: true }, { value: 'm2', label: '중2', soon: true },
    { value: 'm3', label: '중3', soon: true }
  ];
  var SEMESTERS = { '3': ['3-1', '3-2'], '4': ['4-1', '4-2'], '5': ['5-1', '5-2'] };
  var SEM_LABEL = {
    '3-1': '초3-1 (1학기)', '3-2': '초3-2 (2학기)',
    '4-1': '초4-1 (1학기)', '4-2': '초4-2 (2학기)',
    '5-1': '초5-1 (1학기)', '5-2': '초5-2 (2학기)'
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

  function renderPanels() {
    renderDiag(); renderGrade(); renderArea(); renderGeo();
  }

  /* ---------------- 문제지 만들기 ---------------- */
  function selectType(id) {
    var m = MathGen.byId[id];
    if (!m) return;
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
    $('sheetArea').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function countOptions(m) {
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
    $('sheetMeta').textContent = '문제번호 ' + first.sheetNo + ' · ' + first.title +
      ' · ' + (first.kind === 'grid10' ? '10×10칸 2세트(200문항)' : first.problems.length + '문제') +
      (state.pages > 1 ? ' · ' + state.pages + '장' : '');
    saveSettings();
  }

  function newSheet() {
    state.base = randomBase();
    buildSheets();
    toast('새 문제를 뽑았어요 · 문제번호 ' + state.sheets[0].sheetNo);
    $('sheetArea').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------- 인쇄 ---------------- */
  function printPapers(withAnswers) {
    if (!state.sheets.length) return;
    var html = state.sheets.map(function (s) { return Render.paperHTML(s); }).join('');
    if (withAnswers) {
      html += state.sheets.map(function (s) { return Render.paperHTML(s, { answers: true }); }).join('');
    }
    $('printRoot').innerHTML = html;
    window.print();
  }

  function printRecords() {
    var recs = load(LS_REC, []);
    if (!recs.length) { toast('아직 기록이 없어요'); return; }
    var rows = recs.slice().reverse().map(function (r) {
      return '<tr><td>' + r.date + '</td><td>' + Render.esc(r.title) + '</td><td>' + r.sheetNo +
        '</td><td style="text-align:right">' + r.correct + ' / ' + r.total + '</td>' +
        '<td style="text-align:right">' + Math.round(r.correct / r.total * 100) + '%</td></tr>';
    }).join('');
    $('printRoot').innerHTML = '<div class="records-print"><h2>답지 체크 기록표</h2>' +
      '<table><thead><tr><th>날짜</th><th>문제지</th><th>문제번호</th><th>정답/문항</th><th>정답률</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>';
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
    $('ovTitle').textContent = sheet.title + ' · 정답';
    $('ovBody').innerHTML = Render.paperHTML(sheet, { answers: true });
    var gradeBtn = $('ovGrade');
    if (sheet.kind === 'list') {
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

  function openGradeForm(sheet) {
    var bar = $('overlay').querySelector('.ov-bar');
    var old = document.getElementById('gradeForm');
    if (old) old.remove();
    var total = sheet.problems.length;
    var div = document.createElement('div');
    div.id = 'gradeForm';
    div.style.cssText = 'background:#fff;border-radius:10px;padding:10px;margin-bottom:10px;display:flex;gap:8px;align-items:center;box-shadow:0 2px 10px rgba(0,0,0,.15)';
    div.innerHTML = '<span style="font-size:13px;font-weight:700">맞은 개수</span>' +
      '<input id="gradeInput" type="number" min="0" max="' + total + '" value="' + total + '" ' +
      'style="width:80px;padding:8px;border:1px solid #9aa0a8;border-radius:8px;font-size:15px;text-align:right">' +
      '<span style="font-size:13px">/ ' + total + '</span>' +
      '<span style="flex:1"></span>' +
      '<button type="button" id="gradeSave" style="background:#c62828;color:#fff;border:none;border-radius:8px;padding:8px 14px;font-weight:700">저장</button>';
    bar.parentNode.insertBefore(div, $('ovBody'));
    $('gradeSave').addEventListener('click', function () {
      var v = parseInt($('gradeInput').value, 10);
      if (isNaN(v)) v = 0;
      v = Math.max(0, Math.min(total, v));
      saveRecord(sheet, v, total);
      div.remove();
      toast('기록했습니다 · ' + v + ' / ' + total);
      renderRecords();
    });
  }

  function saveRecord(sheet, correct, total) {
    var recs = load(LS_REC, []);
    recs.push({
      date: new Date().toISOString().slice(0, 10),
      title: sheet.title + ' · ' + sheet.subtitle,
      typeId: sheet.typeId,
      sheetNo: sheet.sheetNo,
      correct: correct,
      total: total
    });
    if (recs.length > 200) recs = recs.slice(-200);
    save(LS_REC, recs);
    var solved = load(LS_SOLVED, {});
    solved[sheet.menuId || sheet.typeId] = { date: new Date().toISOString().slice(0, 10) };
    save(LS_SOLVED, solved);
    renderPanels();
  }

  function renderRecords() {
    var recs = load(LS_REC, []);
    var box = $('recordsBody');
    if (!recs.length) {
      box.innerHTML = '<div class="empty">아직 기록이 없어요. 문제지의 <b>답지 보기</b>에서 <b>답지 체크</b>를 누르면 여기에 쌓입니다.</div>';
      return;
    }
    var rows = recs.slice().reverse().slice(0, 30).map(function (r, idx) {
      var rate = Math.round(r.correct / r.total * 100);
      var cls = rate >= 90 ? 'good' : (rate >= 70 ? 'mid' : 'bad');
      return '<tr>' +
        '<td>' + r.date.slice(5).replace('-', '/') + '</td>' +
        '<td class="title">' + Render.esc(r.title) + '</td>' +
        '<td class="num">' + r.correct + '/' + r.total + '</td>' +
        '<td class="num"><span class="rate ' + cls + '">' + rate + '%</span></td>' +
        '<td><button type="button" data-rec="' + (recs.length - 1 - idx) + '">결과보기</button></td>' +
        '</tr>';
    }).join('');
    box.innerHTML = '<table><colgroup><col style="width:52px"><col><col style="width:58px">' +
      '<col style="width:50px"><col style="width:64px"></colgroup>' +
      '<thead><tr><th>날짜</th><th>문제지</th><th>정답</th><th>정답률</th><th></th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>';
    Array.prototype.forEach.call(box.querySelectorAll('button[data-rec]'), function (b) {
      b.addEventListener('click', function () {
        var r = recs[parseInt(b.getAttribute('data-rec'), 10)];
        openAnswer(r.typeId, r.sheetNo, r.total);
      });
    });
  }

  /* ---------------- 설정 저장/복원 ---------------- */
  function saveSettings() {
    save(LS_SET, {
      tab: state.tab, typeId: state.typeId, count: state.count, pages: state.pages,
      base: state.base, diagGrade: state.diagGrade, gradeGrade: state.gradeGrade,
      gradeSelected: state.gradeSelected, gradeUnit: state.gradeUnit,
      areaName: state.areaName, custom: state.custom, customMode: state.customMode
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
    return true;
  }

  function updateSheetVisibility() {
    var show = typeFitsTab();
    $('controls').classList.toggle('hidden', !show);
    $('sheetArea').style.display = show ? '' : 'none';
    $('pickHint').classList.toggle('hidden', show || state.tab === 'qr');
    ['dockPrint', 'dockPrintAns'].forEach(function (id) {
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
  }

  /* ---------------- QR 정답확인 ---------------- */
  function fillQrTypes() {
    var groups = { diag: '진단테스트', grade: '학년별 연산', area: '영역별 연산', geo: '초등도형' };
    var html = '';
    Object.keys(groups).forEach(function (tab) {
      html += '<optgroup label="' + groups[tab] + '">';
      menuOf(tab).forEach(function (m) {
        var gen = MathGen.byId[m.genId || m.id];
        html += '<option value="' + (m.genId || m.id) + '">' +
          Render.esc((m.grade ? '[' + m.grade + '] ' : '') + m.label) + '</option>';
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
    $('dockRecords').onclick = printRecords;
    $('btnRecords').onclick = function () {
      $('recordsBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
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
      var n = def.fixedCount || (def.kind === 'grid10' ? 2 : (def.kind === 'clock' ? 12 : (def.defaultCount || 10)));
      var opts = Array.prototype.map.call($('qrCount').options, function (o) { return o.value; });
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

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () { });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
