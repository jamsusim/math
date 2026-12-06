/**
 * 연산 연습장 ↔ 구글 시트 자동 동기화 (Google Apps Script)
 * ─────────────────────────────────────────────────────────────
 * 무엇을 하나요?
 *   연산 연습장 앱(폰·맥북·아이패드)이 기록을 저장할 때마다 이 스크립트로 보내고,
 *   스크립트가 구글 시트에 사람이 읽을 수 있는 표로 적어 둡니다.
 *   앱을 새로 열거나 기록·그래프를 열면 시트의 기록을 다시 받아 가서,
 *   폰에서 푼 기록이 맥북에도, 맥북에서 푼 기록이 폰에도 그대로 보입니다.
 *
 * 안전장치
 *   - 웹 앱은 '모든 사용자'로 배포해야 앱(브라우저)이 부를 수 있습니다.
 *     그래서 아래 SYNC_PIN 에 '나만 아는 암호'를 꼭 적어 주세요(이미 4788 로 적혀 있습니다).
 *     암호가 맞지 않으면 아무것도 읽거나 쓰지 않습니다.
 *   - 이 파일에는 시트 주소(ID)도, 개인 기록도 들어 있지 않습니다.
 *     스크립트가 붙어 있는 시트를 스스로 찾아 씁니다.
 *   - 시트 공유는 '나만 보기'로 두세요. 링크를 아는 사람에게 열어 둘 필요가 없습니다.
 *
 * 준비 (4단계 · PC에서 26pigu@gmail.com 으로 로그인해서)
 *   1) 새 구글 시트를 하나 만듭니다. 이름은 '연산 연습장 기록' 정도면 됩니다.
 *   2) 그 시트에서 [확장 프로그램] → [Apps Script] 를 누릅니다.
 *      (왼쪽에 코드 칸이 나오면 그 안의 내용을 모두 지우고 이 파일 내용을 전부 붙여 넣고 저장)
 *   3) 오른쪽 위 [배포] → [새 배포]
 *        - 유형: 웹 앱
 *        - 설명: 연산 연습장 동기화
 *        - 다음 사용자로 실행: 나
 *        - 액세스 권한: 모든 사용자
 *      → [배포] → 나오는 주소(.../exec)를 복사합니다.
 *   4) 그 주소를 앱의 [기록·그래프] → 위쪽 [☁️ 기기 동기화] → 설정 칸에 붙여 넣고
 *      암호 4788 을 적은 뒤 [연결하고 지금 동기화]를 누릅니다.
 *
 *   ※ 앱스 스크립트를 새로 만들 때 '독립 실행형'으로 만들었다면, 처음 동기화할 때
 *     이 스크립트가 '연산 연습장 기록' 시트를 스스로 만들어서 씁니다. 정상입니다.
 *
 * 코드를 고쳤을 때
 *   [배포] → [배포 관리] → 연필 → 버전 '새 버전' → [배포] 해야 반영됩니다.
 *   (저장만 하면 앱에는 예전 코드가 계속 돌아갑니다)
 *
 * 시트에 만들어지는 탭
 *   기록        : 사람이 읽는 표 (날짜·문제지·맞은 개수·시간·오답률 …)
 *   _sync_state : 앱이 그대로 되살릴 수 있는 원본 JSON 백업 (지우지 마세요)
 *   → 이 두 탭은 스크립트가 매번 새로 씁니다. 손으로 고친 내용은 다음 동기화 때 덮어써집니다.
 */

var SYNC_PIN = '4788';            // ← 앱의 '동기화 암호'와 똑같이 (필요하면 바꾸세요)
var APP_NAME = 'math-practice-sync';
var REC_TAB = '기록';
var STATE_TAB = '_sync_state';
var MAX_ITEMS = 3000;             // 시트에 보관할 최대 기록 수
var CHUNK = 40000;                // 한 칸에 넣을 수 있는 글자 수(50,000)보다 조금 작게

var REC_FIELDS = [
  ['id', '기록ID'], ['date', '날짜'], ['ts', '시각'], ['kind', '종류'], ['op', '연산'],
  ['title', '제목'], ['subtitle', '문제지'], ['sheetNo', '문제번호'], ['sets', '판 수'],
  ['total', '전체'], ['correct', '맞은 개수'], ['wrong', '틀린 개수'],
  ['timeSec', '걸린 초'], ['perSetSec', '판당 초'], ['errorRate', '오답률(%)']
];

/* ── 앱이 부르는 곳 (읽기) ─────────────────────────────
   GET  …/exec?action=ping&pin=암호                  (연결 확인)
   GET  …/exec?action=pull&pin=암호                  (기록 받기)
   GET  …/exec?action=pull&pin=암호&callback=함수이름 (JSONP · 브라우저 CORS 대비)
   GET  …/exec?action=list&pin=암호                  (pull 과 같음)                  */

function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = callbackName_(p.callback);
  var action = String(p.action || 'pull');

  if (!pinReady_()) {
    return out_({ ok: false, code: 'setup', error: '스크립트 맨 위 SYNC_PIN 에 동기화 암호를 먼저 적어 주세요.' }, cb);
  }
  if (!pinOk_(p.pin)) {
    return out_({ ok: false, code: 'pin', error: '동기화 암호가 맞지 않아요.' }, cb);
  }

  try {
    if (action === 'ping') {
      var saved = readState_(ss_());
      return out_({
        ok: true, app: APP_NAME, version: 2, action: 'ping',
        count: saved ? saved.items.length : 0,
        updatedAt: saved ? saved.updatedAt : '', time: now_()
      }, cb);
    }
    if (action !== 'pull' && action !== 'list') {
      return out_({ ok: false, code: 'action', error: '알 수 없는 요청이에요.' }, cb);
    }
    var st = readState_(ss_());
    return out_({
      ok: true,
      app: APP_NAME,
      action: 'pull',
      hasData: !!(st && st.items.length),
      updatedAt: st ? st.updatedAt : '',
      count: st ? st.items.length : 0,
      items: st ? st.items : [],
      deleted: st ? st.deleted : []
    }, cb);
  } catch (err) {
    return out_({
      ok: false, code: 'error',
      error: '시트를 읽는 중 문제가 생겼어요: ' + String((err && err.message) || err).slice(0, 140)
    }, cb);
  }
}

/* ── 앱이 보내는 곳 (쓰기) ─────────────────────────────
   POST …/exec   Content-Type: text/plain;charset=utf-8
   본문: { action:"upsert", pin:"암호", items:[기록…], deleted:[지운 기록 id…] }
   → 시트에 있던 기록과 id 기준으로 합치고(중복 없이), 합친 전체를 돌려줍니다.
   (브라우저의 CORS 사전 요청을 피하려고 text/plain 으로 받습니다)                */

function doPost(e) {
  var body = postBody_(e);
  if (!body) {
    return out_({ ok: false, code: 'body', error: '보낸 내용을 읽지 못했어요.' }, '');
  }
  if (!pinReady_()) {
    return out_({ ok: false, code: 'setup', error: '스크립트 맨 위 SYNC_PIN 에 동기화 암호를 먼저 적어 주세요.' }, '');
  }
  if (!pinOk_(body.pin)) {
    return out_({ ok: false, code: 'pin', error: '동기화 암호가 맞지 않아요.' }, '');
  }
  var action = String(body.action || 'upsert');
  if (action !== 'upsert' && action !== 'replace') {
    return out_({ ok: false, code: 'action', error: '알 수 없는 요청이에요.' }, '');
  }

  try {
    var res = upsert_(ss_(), body);
    return out_({
      ok: true, app: APP_NAME, action: 'upsert',
      updatedAt: res.updatedAt, count: res.items.length,
      items: res.items, deleted: res.deleted
    }, '');
  } catch (err) {
    return out_({
      ok: false, code: 'error',
      error: '시트에 저장하는 중 문제가 생겼어요: ' + String((err && err.message) || err).slice(0, 140)
    }, '');
  }
}

/* ── 시트 찾기 ───────────────────────────────────────── */

function ss_() {
  var ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (err) { ss = null; }
  if (ss) return ss;
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (id) {
    try { return SpreadsheetApp.openById(id); } catch (err) { /* 지워졌으면 새로 */ }
  }
  ss = SpreadsheetApp.create('연산 연습장 기록');
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function tab_(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  return sheet;
}

/* ── 암호 ───────────────────────────────────────────── */

// 스크립트 속성(SYNC_PIN)이 있으면 그쪽을 먼저 쓴다 (코드를 안 고치고 암호를 바꿀 수 있게)
function pin_() {
  var fromProps = '';
  try {
    fromProps = PropertiesService.getScriptProperties().getProperty('SYNC_PIN') || '';
  } catch (err) { fromProps = ''; }
  return String(fromProps || SYNC_PIN || '');
}

function pinReady_() {
  var p = pin_();
  return !!p && p.indexOf('여기에') !== 0;
}

function pinOk_(v) {
  return pinReady_() && String(v == null ? '' : v) === pin_();
}

/* ── 쓰기 ───────────────────────────────────────────── */

function upsert_(ss, body) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) {
    throw new Error('다른 곳에서 동시에 저장하고 있어요. 잠시 뒤 다시 시도해 주세요.');
  }
  try {
    var st = readState_(ss) || { items: [], deleted: [] };
    var by = {}, order = [];
    function put(r) {
      if (!r || typeof r !== 'object' || !r.id) return;
      var id = String(r.id);
      if (!by[id]) { by[id] = r; order.push(id); return; }
      var a = by[id].timeSec, b = r.timeSec;
      if ((a === null || a === undefined || a === '') && !(b === null || b === undefined || b === '')) by[id] = r;
    }
    (st.items || []).forEach(put);
    (body.items || []).forEach(put);

    var del = {};
    (st.deleted || []).forEach(function (d) { del[String(d)] = 1; });
    (body.deleted || []).forEach(function (d) { del[String(d)] = 1; });

    var items = [];
    for (var i = 0; i < order.length; i++) {
      if (!del[order[i]]) items.push(by[order[i]]);
    }
    items.sort(function (x, y) {
      var kx = String(x.ts || x.date || ''), ky = String(y.ts || y.date || '');
      return kx < ky ? -1 : (kx > ky ? 1 : 0);
    });
    if (items.length > MAX_ITEMS) items = items.slice(-MAX_ITEMS);
    var deleted = Object.keys(del).slice(-1000);

    var updatedAt = now_();
    writeStateTab_(ss, { items: items, deleted: deleted }, updatedAt);
    writeRecordsTab_(ss, items);
    return { items: items, deleted: deleted, updatedAt: updatedAt };
  } finally {
    lock.releaseLock();
  }
}

// 사람이 읽는 표
function writeRecordsTab_(ss, items) {
  var sheet = tab_(ss, REC_TAB);
  sheet.clearContents();
  var head = REC_FIELDS.map(function (f) { return f[1]; });
  var rows = [head];
  var list = (items || []).slice().reverse();   // 최근 기록이 위로
  for (var i = 0; i < list.length; i++) {
    rows.push(REC_FIELDS.map(function (f) { return cell_(f[0], list[i][f[0]]); }));
  }
  sheet.getRange(1, 1, rows.length, head.length).setValues(rows);
  sheet.setFrozenRows(1);
}

function cell_(key, v) {
  if (key === 'op') return opLabel_(v);
  if (key === 'kind') return v === 'grid10' ? '10×10칸' : (v === 'exam' ? '심화·경시' : (v === 'diag' ? '진단테스트' : '연산'));
  if (v === null || v === undefined) return '';
  return v;
}

function opLabel_(op) {
  if (op === '+') return '덧셈';
  if (op === '-') return '뺄셈';
  if (op === '×') return '곱셈';
  return '';
}

// 앱이 그대로 되살릴 수 있는 원본 JSON — 긴 글은 여러 줄로 나눠 적는다
function writeStateTab_(ss, state, updatedAt) {
  var sheet = tab_(ss, STATE_TAB);
  var text = JSON.stringify(state);
  var chunks = [];
  for (var i = 0; i < text.length; i += CHUNK) chunks.push([text.slice(i, i + CHUNK)]);
  if (!chunks.length) chunks.push(['']);
  sheet.clearContents();
  sheet.getRange(1, 1, 1, 3).setValues([[APP_NAME, updatedAt, text.length]]);
  sheet.getRange(2, 1, chunks.length, 1).setValues(chunks);
}

/* ── 읽기 ───────────────────────────────────────────── */

function readState_(ss) {
  var sheet = ss.getSheetByName(STATE_TAB);
  if (!sheet) return null;
  var last = sheet.getLastRow();
  if (last < 2) return null;
  var head = sheet.getRange(1, 1, 1, 3).getValues()[0];
  if (String(head[0]) !== APP_NAME) return null;
  var updatedAt = String(head[1] || '');
  var total = Number(head[2]) || 0;
  var parts = sheet.getRange(2, 1, last - 1, 1).getValues();
  var text = parts.map(function (r) { return String(r[0] || ''); }).join('');
  if (total && text.length > total) text = text.slice(0, total);
  try {
    var data = JSON.parse(text);
    if (!data || typeof data !== 'object') return null;
    return {
      updatedAt: updatedAt || String(data.updatedAt || ''),
      items: (data.items && data.items.length !== undefined) ? data.items : [],
      deleted: (data.deleted && data.deleted.length !== undefined) ? data.deleted : []
    };
  } catch (err) {
    return null;
  }
}

/* ── 작은 도우미 ────────────────────────────────────── */

function now_() { return new Date().toISOString(); }

function callbackName_(v) {
  var s = String(v == null ? '' : v).replace(/[^A-Za-z0-9_$.]/g, '');
  return s ? s : '';
}

function postBody_(e) {
  var raw = (e && e.postData && e.postData.contents) || '';
  if (raw) {
    try { return JSON.parse(raw); } catch (err) { return null; }
  }
  var p = (e && e.parameter) || {};
  if (p.data) {
    try { return { action: p.action || 'upsert', pin: p.pin, items: JSON.parse(p.data) }; } catch (err) { return null; }
  }
  return null;
}

function out_(obj, cb) {
  var text = JSON.stringify(obj);
  if (cb) {
    return ContentService.createTextOutput(cb + '(' + text + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(text)
    .setMimeType(ContentService.MimeType.JSON);
}

/* ── 편집기에서 바로 확인하기 ───────────────────────── */

function test() {
  var log = [];
  log.push('암호가 정해졌나요? ' + (pinReady_() ? '예' : '아니요 — SYNC_PIN 을 바꿔 주세요'));
  var ss = ss_();
  log.push('시트: ' + (ss ? ss.getName() : '없음'));
  var st = ss ? readState_(ss) : null;
  if (st) {
    log.push('저장된 기록: ' + st.items.length + '건 (지운 기록 표시 ' + st.deleted.length + '개)');
    log.push('마지막 저장 시각: ' + st.updatedAt);
  } else {
    log.push('아직 동기화된 기록이 없습니다. 앱에서 [연결하고 지금 동기화]를 눌러 보세요.');
  }
  Logger.log(log.join('\n'));
}

// 탭과 머리글만 미리 만들어 두고 싶을 때 한 번 실행
function setup() {
  var ss = ss_();
  writeRecordsTab_(ss, []);
  writeStateTab_(ss, { items: [], deleted: [] }, now_());
  Logger.log('탭과 머리글을 만들었습니다. 이제 배포하고 앱에서 연결해 보세요.');
}
