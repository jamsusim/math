/* records.js — 답지 체크 기록 저장 구조(v2) · 시간/오답률 계산 · 그래프 SVG
   DOM 을 쓰지 않고 값·문자열만 만든다. 화면(app.js)과 자동 테스트(run_tests.py)가 같이 쓴다. */
var Records = (function () {
  'use strict';

  var TARGET_SEC = 120;              // 10×10칸 한 판 목표 2분
  var GRID_OP = { 'g10-add': '+', 'g10-sub20': '-', 'g10-mul': '×' };
  var OP_LABEL = { '+': '덧셈', '-': '뺄셈', '×': '곱셈' };

  /* ---------------- 작은 도우미 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad2(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function num(v, d) {
    if (v === null || v === undefined || v === '') return d;
    var n = Number(v);
    return isFinite(n) ? n : d;
  }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function isoDate(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  /* '2026-12-04' 에서 -29일 → '2026-11-05' (오늘 포함 30일 창의 시작) */
  function isoShift(iso, days) {
    var p = String(iso || '').split('-');
    if (p.length !== 3) return '';
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (isNaN(d.getTime())) return '';
    d.setDate(d.getDate() + (Number(days) || 0));
    return isoDate(d);
  }
  function mdLabel(iso) {
    var p = String(iso || '').split('-');
    if (p.length < 3) return String(iso || '');
    return Number(p[1]) + '/' + Number(p[2]);
  }

  /* ---------------- 시간 ---------------- */
  function toSec(min, sec) {
    min = Math.max(0, Math.floor(num(min, 0)));
    sec = Math.max(0, Math.floor(num(sec, 0)));
    return min * 60 + sec;
  }
  /* '2:05' · '125' · '2분 5초' · '2분' → 초 */
  function parseTime(text) {
    if (text === null || text === undefined) return null;
    var s = String(text).trim();
    if (!s) return null;
    var m = s.match(/^(?:(\d+)\s*분)?\s*(?:(\d+)\s*초)?$/);
    if (m && (m[1] || m[2])) return (Number(m[1]) || 0) * 60 + (Number(m[2]) || 0);
    m = s.match(/^(\d+)\s*:\s*(\d{1,2})$/);
    if (m) return Number(m[1]) * 60 + Number(m[2]);
    m = s.match(/^(\d+)$/);
    if (m) return Number(m[1]);
    return null;
  }
  /* 125 → '2:05' */
  function fmtClock(sec) {
    if (sec === null || sec === undefined || !isFinite(Number(sec))) return '';
    var t = Math.round(Number(sec));
    if (t < 0) t = 0;
    return Math.floor(t / 60) + ':' + pad2(t % 60);
  }
  /* 125 → '2분 5초' */
  function fmtDur(sec) {
    if (sec === null || sec === undefined || !isFinite(Number(sec))) return '';
    var t = Math.round(Number(sec));
    if (t < 60) return t + '초';
    var m = Math.floor(t / 60), s = t % 60;
    return s ? m + '분 ' + s + '초' : m + '분';
  }

  /* ---------------- 오답률 ---------------- */
  function pct(part, whole) {
    if (!whole || whole <= 0) return 0;
    return r1(part / whole * 100);
  }
  function pctText(v) {
    var x = r1(num(v, 0));
    return x + '%';
  }
  function errorRate(correct, total) {
    total = num(total, 0);
    return pct(Math.max(0, total - num(correct, 0)), total);
  }

  /* ---------------- 기록 정리 ---------------- */
  function isGrid(r) { return !!r && (r.kind === 'grid10' || r.kind === 'grid'); }
  function opOf(r) {
    if (!r) return '';
    if (r.op) return r.op;
    return GRID_OP[r.typeId] || '';
  }
  function opLabel(op) { return OP_LABEL[op] || '전체'; }
  function metricSec(r) {
    if (!r) return null;
    if (isGrid(r)) {
      return (r.perSetSec === null || r.perSetSec === undefined) ? null : Number(r.perSetSec);
    }
    return (r.timeSec === null || r.timeSec === undefined) ? null : Number(r.timeSec);
  }
  function targetOf(r) { return isGrid(r) ? TARGET_SEC : null; }
  function labelOf(r) { return (r && (r.subtitle || r.title)) || ''; }

  function normalize(r) {
    r = r || {};
    var total = Math.max(0, Math.round(num(r.total, 0)));
    var correct = num(r.correct, null);
    var wrong = num(r.wrong, null);
    if (correct === null && wrong !== null) correct = total - wrong;
    if (wrong === null && correct !== null) wrong = total - correct;
    if (!total) total = Math.max(0, Math.round(num(correct, 0) + num(wrong, 0)));
    correct = clamp(Math.round(num(correct, total)), 0, total);
    wrong = clamp(Math.round(num(wrong, total - correct)), 0, total);

    var kind = r.kind || (String(r.typeId || '').indexOf('g10-') === 0 ? 'grid10' : 'list');
    var sets = kind === 'grid10' ? Math.max(1, Math.round(num(r.sets, 2))) : 1;
    var raw = num(r.timeSec, null);
    var timeSec = (raw === null || raw <= 0) ? null : Math.round(raw);

    var out = {
      id: String(r.id || ('r' + String(r.date || '').replace(/-/g, '') + '-' + (r.typeId || '') + '-' + (r.sheetNo || ''))),
      date: r.date || '',
      ts: r.ts || '',
      typeId: r.typeId || '',
      menuId: r.menuId || r.typeId || '',
      title: r.title || '',
      subtitle: r.subtitle || '',
      sheetNo: r.sheetNo || '',
      kind: kind,
      total: total,
      correct: correct,
      wrong: wrong,
      timeSec: timeSec,
      sets: sets,
      op: r.op || GRID_OP[r.typeId] || '',
      unit: r.unit || '',
      grade: r.grade || '',
      area: r.area || '',
      targetSec: kind === 'grid10' ? TARGET_SEC : null
    };
    out.perSetSec = (kind === 'grid10' && timeSec !== null) ? Math.round(timeSec / sets) : null;
    out.errorRate = errorRate(correct, total);
    out.label = out.subtitle || out.title || out.typeId;
    return out;
  }

  /* v1(배열: date·title·typeId·sheetNo·correct·total) 과 v2({v:2, items:[]}) 를 모두 받는다 */
  function migrate(raw) {
    var list = [];
    if (!raw) return { v: 2, items: [] };
    if (Object.prototype.toString.call(raw) === '[object Array]') list = raw;
    else if (raw.items && typeof raw.items.length === 'number') list = raw.items;
    else return { v: 2, items: [] };

    var out = [], seen = {};
    for (var i = 0; i < list.length; i++) {
      var src = list[i];
      if (!src || typeof src !== 'object') continue;
      if (src.date === undefined && src.title === undefined && src.total === undefined) continue;
      var rec = normalize(src);
      var base = rec.id, k = 1, id = base;
      while (seen[id]) { k++; id = base + '-' + k; }
      seen[id] = 1;
      rec.id = id;
      out.push(rec);
    }
    return { v: 2, items: out };
  }

  function sortByTime(list) {
    return list.slice().sort(function (a, b) {
      var ka = (a.ts || a.date || ''), kb = (b.ts || b.date || '');
      if (ka < kb) return -1;
      if (ka > kb) return 1;
      return 0;
    });
  }

  /* q = { mode:'grid'|'calc'|'all', op:'+'|'-'|'×'|'all', typeId,
           days:30, today:'2026-12-04' }  — days 가 있으면 오늘 포함 그 일수 안의 기록만 */
  function filter(items, q) {
    q = q || {};
    var mode = q.mode || 'all';
    var op = q.op || 'all';
    var typeId = q.typeId || 'all';
    var today = q.today || isoDate(new Date());
    var from = q.days ? isoShift(today, -(Math.max(1, Math.round(Number(q.days))) - 1)) : '';
    var out = [];
    (items || []).forEach(function (r) {
      if (!r) return;
      if (mode === 'grid' && !isGrid(r)) return;
      if (mode === 'calc' && isGrid(r)) return;
      if (op !== 'all' && opOf(r) !== op) return;
      if (typeId !== 'all' && (r.menuId || r.typeId) !== typeId) return;
      if (from && String(r.date || '') < from) return;
      if (from && String(r.date || '') > today) return;
      out.push(r);
    });
    return sortByTime(out);
  }

  /* 날짜별로 묶은 그래프 점 (같은 날 여러 번이면 시간은 평균, 오답률은 문항 수로 가중) */
  function daySeries(items, opts) {
    opts = opts || {};
    var by = {}, order = [];
    (items || []).forEach(function (r) {
      if (!r || !r.date) return;
      var g = by[r.date];
      if (!g) { g = by[r.date] = { date: r.date, count: 0, correct: 0, total: 0, tSum: 0, tN: 0 }; order.push(r.date); }
      g.count++;
      g.correct += r.correct;
      g.total += r.total;
      var t = metricSec(r);
      if (t !== null) { g.tSum += t; g.tN++; }
    });
    order.sort();
    var out = order.map(function (d) {
      var g = by[d];
      return {
        date: g.date,
        label: mdLabel(g.date),
        count: g.count,
        correct: g.correct,
        total: g.total,
        errorRate: errorRate(g.correct, g.total),
        timeSec: g.tN ? Math.round(g.tSum / g.tN) : null
      };
    });
    if (opts.limit && out.length > opts.limit) out = out.slice(-opts.limit);
    return out;
  }

  /* 푼 판(회차)마다 점 하나 — 하루에 여러 판 풀어도 시간·오답률 변동이 선으로 이어져 보이게 한다.
     같은 날 두 번째 점부터는 label 을 비워 두고(첫 점에만 '12/6'), 그래프가 날짜 라벨을 겹치지 않게 고른다. */
  function roundSeries(items, opts) {
    opts = opts || {};
    var list = sortByTime((items || []).filter(function (r) { return !!r && !!r.date; }));
    if (opts.limit && list.length > opts.limit) list = list.slice(-opts.limit);
    var lastDate = '';
    return list.map(function (r, i) {
      var newDay = r.date !== lastDate;
      lastDate = r.date;
      return {
        id: r.id || '',
        date: r.date,
        ts: r.ts || '',
        index: i,
        newDay: newDay,
        label: newDay ? mdLabel(r.date) : '',
        dateLabel: mdLabel(r.date),
        count: 1,
        correct: num(r.correct, 0),
        total: num(r.total, 0),
        errorRate: (r.errorRate === null || r.errorRate === undefined) ? errorRate(r.correct, r.total) : Number(r.errorRate),
        timeSec: metricSec(r)
      };
    });
  }

  /* 푼 날 수 */
  function dayCount(items) {
    var seen = {}, n = 0;
    (items || []).forEach(function (r) {
      if (!r || !r.date) return;
      if (seen[r.date]) return;
      seen[r.date] = 1; n++;
    });
    return n;
  }

  /* 단원(유형)별 요약 — 약한 단원을 찾는 데 쓴다 */
  function unitStats(items) {
    var by = {}, order = [];
    (items || []).forEach(function (r) {
      if (!r) return;
      var key = r.menuId || r.typeId;
      if (!key) return;
      var g = by[key];
      if (!g) {
        g = by[key] = {
          typeId: key, label: labelOf(r), title: r.title || '', unit: r.unit || '',
          area: r.area || '', grade: r.grade || '', kind: r.kind || 'list',
          count: 0, correct: 0, total: 0, lastDate: '', tSum: 0, tN: 0
        };
        order.push(key);
      }
      g.count++;
      g.correct += r.correct;
      g.total += r.total;
      if ((r.date || '') > g.lastDate) g.lastDate = r.date || '';
      var t = metricSec(r);
      if (t !== null) { g.tSum += t; g.tN++; }
    });
    var out = order.map(function (k) {
      var g = by[k];
      g.errorRate = errorRate(g.correct, g.total);
      g.avgSec = g.tN ? Math.round(g.tSum / g.tN) : null;
      return g;
    });
    out.sort(function (a, b) {
      if (a.lastDate < b.lastDate) return 1;
      if (a.lastDate > b.lastDate) return -1;
      return 0;
    });
    return out;
  }

  /* 오답률이 높은(약한) 단원부터 */
  function weakUnits(items, limit, minTotal) {
    var min = minTotal === undefined || minTotal === null ? 10 : minTotal;
    return unitStats(items)
      .filter(function (u) { return u.total >= min && u.errorRate > 0; })
      .sort(function (a, b) {
        return (b.errorRate - a.errorRate) || (b.count - a.count);
      })
      .slice(0, num(limit, 5) || 5);
  }

  function stats(items) {
    var s = { n: 0, total: 0, correct: 0, errorRate: 0, avgSec: null, bestSec: null, lastDate: '', firstDate: '' };
    var tSum = 0, tN = 0;
    (items || []).forEach(function (r) {
      if (!r) return;
      s.n++;
      s.total += r.total;
      s.correct += r.correct;
      var t = metricSec(r);
      if (t !== null) { tSum += t; tN++; if (s.bestSec === null || t < s.bestSec) s.bestSec = t; }
      if (r.date && (!s.lastDate || r.date > s.lastDate)) s.lastDate = r.date;
      if (r.date && (!s.firstDate || r.date < s.firstDate)) s.firstDate = r.date;
    });
    s.errorRate = errorRate(s.correct, s.total);
    s.avgSec = tN ? Math.round(tSum / tN) : null;
    return s;
  }

  /* 문제지 + 입력값 → 저장할 기록 한 건 */
  function recordFromSheet(sheet, input, extra) {
    sheet = sheet || {};
    input = input || {};
    extra = extra || {};
    var kind = sheet.kind || 'list';
    var sets = kind === 'grid10' ? Math.max(1, Math.round(num(input.sets, sheet.count || 2))) : 1;
    var total;
    if (input.total !== undefined && input.total !== null && input.total !== '') total = Math.round(num(input.total, 0));
    else if (kind === 'grid10') total = 100 * sets;
    else total = (sheet.problems && sheet.problems.length) || num(sheet.count, 0);

    var wrong;
    if (input.wrong !== undefined && input.wrong !== null && input.wrong !== '') wrong = Math.round(num(input.wrong, 0));
    else if (input.correct !== undefined && input.correct !== null && input.correct !== '') wrong = total - Math.round(num(input.correct, 0));
    else wrong = 0;
    wrong = clamp(wrong, 0, total);

    var timeSec = (input.timeSec === undefined || input.timeSec === null || input.timeSec === '') ? null : Math.round(num(input.timeSec, 0));
    if (timeSec === null && (input.min !== undefined && input.min !== null && input.min !== '' || input.sec !== undefined && input.sec !== null && input.sec !== '')) {
      var t = toSec(input.min, input.sec);
      timeSec = t > 0 ? t : null;
    }
    if (timeSec !== null && timeSec <= 0) timeSec = null;

    var now = extra.now ? new Date(extra.now) : new Date();
    if (isNaN(now.getTime())) now = new Date();
    var date = input.date || extra.date || isoDate(now);
    var seq = extra.seq !== undefined ? extra.seq : Math.floor(Math.random() * 1000000);

    return normalize({
      id: 'r' + String(date).replace(/-/g, '') + '-' + String(seq),
      date: date,
      ts: extra.ts || now.toISOString(),
      typeId: sheet.typeId || '',
      menuId: sheet.menuId || sheet.typeId || '',
      title: sheet.title || '',
      subtitle: sheet.subtitle || '',
      sheetNo: sheet.sheetNo || '',
      kind: kind,
      total: total,
      wrong: wrong,
      correct: total - wrong,
      timeSec: timeSec,
      sets: sets,
      op: extra.op || '',
      unit: extra.unit || '',
      grade: extra.grade || '',
      area: extra.area || ''
    });
  }

  /* ---------------- 그래프 ---------------- */
  /* 눈금: 값과 목표선이 모두 들어오도록 0부터 위로 잡는다 */
  function scaleFor(values, kind, target) {
    var top = 0;
    (values || []).forEach(function (v) { if (isFinite(v) && v > top) top = v; });
    if (target !== null && target !== undefined && isFinite(target) && target > top) top = target;
    if (top <= 0) top = 1;
    var cands = kind === 'rate' ? [2, 5, 10, 20, 25, 50, 100] : [15, 30, 60, 120, 180, 300, 600, 1200, 1800];
    var step = cands[cands.length - 1];
    for (var i = 0; i < cands.length; i++) {
      if (top / cands[i] <= 4) { step = cands[i]; break; }
    }
    var max = Math.ceil(top / step) * step;
    if (max <= top) max += step;
    var ticks = [];
    for (var t = 0; t <= max + 0.001; t += step) ticks.push(Math.round(t));
    return { min: 0, max: max, step: step, ticks: ticks };
  }

  function axisText(v, kind, top) {
    if (kind === 'rate') return pctText(v);
    if (top !== undefined && top !== null && top < 120) return Math.round(v) + '초';
    return fmtClock(v);
  }
  function valueText(v, kind) {
    if (kind === 'rate') return pctText(v);
    return fmtClock(v);
  }

  /* cfg = { points:[{label, value}], target, kind:'time'|'rate', color, height, aria, targetLabel } */
  function svgChart(cfg) {
    cfg = cfg || {};
    var kind = cfg.kind === 'rate' ? 'rate' : 'time';
    var pts = (cfg.points || []).map(function (p) {
      var v = p ? p.value : null;
      return {
        label: (p && p.label !== undefined && p.label !== null) ? String(p.label) : '',
        value: (v === undefined || v === null || v === '' || !isFinite(Number(v))) ? null : Number(v)
      };
    });
    var vals = [];
    for (var i = 0; i < pts.length; i++) if (pts[i].value !== null) vals.push(pts[i].value);
    if (!vals.length) return '';

    var W = 340, H = num(cfg.height, 168);
    var padL = 36, padR = 12, padT = 16, padB = 24;
    var iw = W - padL - padR, ih = H - padT - padB;
    var sc = scaleFor(vals, kind, cfg.target);
    var color = cfg.color || (kind === 'rate' ? '#1b5f9e' : '#c62828');

    function X(i) { return pts.length === 1 ? padL + iw / 2 : padL + iw * i / (pts.length - 1); }
    function Y(v) { return padT + ih - (clamp(v, sc.min, sc.max) - sc.min) / (sc.max - sc.min) * ih; }

    var h = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' +
      esc(cfg.aria || '기록 그래프') + '">';

    /* 목표선이 눈금 위에 오도록 눈금을 맞춘다 */
    var ticks = sc.ticks.slice();
    var goal = (cfg.target !== null && cfg.target !== undefined && cfg.target >= sc.min && cfg.target <= sc.max)
      ? Math.round(cfg.target) : null;
    if (goal !== null && ticks.indexOf(goal) < 0) {
      ticks.push(goal);
      ticks.sort(function (a, b) { return a - b; });
    }

    ticks.forEach(function (t) {
      var yy = r1(Y(t));
      var isGoal = goal !== null && Math.abs(t - goal) < 0.5;
      h += '<line class="ch-grid' + (isGoal ? ' goal' : '') + '" x1="' + padL + '" y1="' + yy + '" x2="' + (W - padR) + '" y2="' + yy + '"/>';
      h += '<text class="ch-ytick' + (isGoal ? ' goal' : '') + '" x="' + (padL - 5) + '" y="' + yy +
        '" text-anchor="end" dominant-baseline="middle">' + esc(axisText(t, kind, sc.max)) + '</text>';
    });

    /* 2분 목표선 (눈금의 빨간 숫자와 짝을 이룬다) */
    if (goal !== null) {
      var ty = r1(Y(goal));
      h += '<line class="ch-target" x1="' + padL + '" y1="' + ty + '" x2="' + (W - padR) + '" y2="' + ty + '"/>';
    }

    /* 날이 바뀌는 자리에 옅은 세로선 — 같은 날 여러 판이 한 묶음으로 보인다 */
    if (pts.length <= 60) {
      for (var d = 1; d < pts.length; d++) {
        if (!pts[d].label) continue;
        var dx = r1((X(d - 1) + X(d)) / 2);
        h += '<line class="ch-dayline" x1="' + dx + '" y1="' + padT + '" x2="' + dx + '" y2="' + r1(padT + ih) + '"/>';
      }
    }

    /* 선 + 면 */
    var line = [], area = [];
    for (var j = 0; j < pts.length; j++) {
      if (pts[j].value === null) continue;
      line.push(r1(X(j)) + ',' + r1(Y(pts[j].value)));
    }
    if (line.length > 1) {
      var firstX = line[0].split(',')[0], lastX = line[line.length - 1].split(',')[0];
      area = line.slice();
      area.unshift(firstX + ',' + r1(padT + ih));
      area.push(lastX + ',' + r1(padT + ih));
      h += '<polygon class="ch-area" style="fill:' + color + '" points="' + area.join(' ') + '"/>';
      h += '<polyline class="ch-line" style="stroke:' + color + '" fill="none" points="' + line.join(' ') + '"/>';
    }
    var dotR = pts.length === 1 ? 4 : (pts.length > 80 ? 1.6 : (pts.length > 40 ? 2.2 : (pts.length > 20 ? 2.6 : 3)));
    for (var k = 0; k < pts.length; k++) {
      if (pts[k].value === null) continue;
      h += '<circle class="ch-dot" style="fill:' + color + '" cx="' + r1(X(k)) + '" cy="' + r1(Y(pts[k].value)) + '" r="' +
        dotR + '"/>';
    }

    /* 값 표시: 점이 많으면 처음·마지막만, 양 끝은 축 숫자와 겹치지 않게 안쪽으로 붙인다 */
    var showAll = pts.length <= 8;
    h += '<g class="ch-vals">';
    for (var m = 0; m < pts.length; m++) {
      if (pts[m].value === null) continue;
      if (!showAll && m !== 0 && m !== pts.length - 1) continue;
      var vy = Y(pts[m].value) - 6;
      if (vy < padT + 8) vy = Y(pts[m].value) + 12;
      var anchor = 'middle', vx = X(m);
      if (pts.length > 1 && m === 0) { anchor = 'start'; vx = X(m) + 3; }
      else if (pts.length > 1 && m === pts.length - 1) { anchor = 'end'; vx = X(m) - 3; }
      h += '<text class="ch-val" x="' + r1(vx) + '" y="' + r1(vy) + '" text-anchor="' + anchor + '">' +
        esc(valueText(pts[m].value, kind)) + '</text>';
    }
    h += '</g>';

    /* 날짜 — 이름이 있는 점(그날 첫 판)만 골라 서로 겹치지 않게 띄엄띄엄 그린다 */
    var marks = [];
    for (var n = 0; n < pts.length; n++) if (pts[n].label) marks.push(n);
    if (!marks.length) return h + '</svg>';
    var spacing = pts.length > 1 ? iw / (pts.length - 1) : iw;
    var stride = Math.max(marks.length > 7 ? Math.ceil(marks.length / 6) : 1,
      Math.ceil(28 / Math.max(spacing, 0.5)));
    var picks = [];
    for (var mi = 0; mi < marks.length; mi++) {
      if (mi === 0 || mi === marks.length - 1 || mi % stride === 0) picks.push(mi);
    }
    /* 마지막 날짜 라벨과 붙어 버린 중간 라벨은 뺀다 */
    while (picks.length > 2 && Math.abs(X(marks[picks[picks.length - 1]]) - X(marks[picks[picks.length - 2]])) < 26) {
      picks.splice(picks.length - 2, 1);
    }
    for (var pi = 0; pi < picks.length; pi++) {
      var idx = marks[picks[pi]];
      var isFirst = pi === 0, isLastMark = pi === picks.length - 1;
      var xAnchor = 'middle', xx = X(idx);
      if (picks.length > 1 && isFirst) { xAnchor = 'start'; xx = X(idx) - 2; }
      else if (picks.length > 1 && isLastMark) { xAnchor = 'end'; xx = X(idx) + 2; }
      h += '<text class="ch-xtick" x="' + r1(xx) + '" y="' + (H - 8) + '" text-anchor="' + xAnchor + '">' +
        esc(pts[idx].label) + '</text>';
    }
    return h + '</svg>';
  }

  return {
    TARGET_SEC: TARGET_SEC,
    esc: esc,
    toSec: toSec,
    parseTime: parseTime,
    fmtClock: fmtClock,
    fmtDur: fmtDur,
    pct: pct,
    pctText: pctText,
    errorRate: errorRate,
    isGrid: isGrid,
    opOf: opOf,
    opLabel: opLabel,
    metricSec: metricSec,
    targetOf: targetOf,
    labelOf: labelOf,
    mdLabel: mdLabel,
    isoDate: isoDate,
    isoShift: isoShift,
    normalize: normalize,
    migrate: migrate,
    filter: filter,
    daySeries: daySeries,
    roundSeries: roundSeries,
    dayCount: dayCount,
    unitStats: unitStats,
    weakUnits: weakUnits,
    stats: stats,
    recordFromSheet: recordFromSheet,
    scaleFor: scaleFor,
    axisText: axisText,
    valueText: valueText,
    svgChart: svgChart
  };
})();
if (typeof module !== 'undefined') module.exports = Records;
