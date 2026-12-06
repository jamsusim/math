#!/usr/bin/env python3
"""회차별 그래프 + 기기 간 구글 시트 동기화를 390px 폰 화면으로 확인한다.

- 가짜 앱스 스크립트 서버(/_exec)를 띄워 실제 동기화 흐름(올리기 → 받기 → 병합)을 두 기기로 시험
- 스크린샷: 같은 날 3판이 점 3개로 이어지는 그래프, 동기화 설정·연결 화면, 두 번째 기기에서 합쳐진 기록

사용: python3 tools/shoot_rounds_sync.py [base_url] [out_dir] [파일이름 앞말]
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import time
from urllib.parse import urlparse, parse_qs

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "math-practice"))

PIN = "4788"
STATE = {"items": [], "deleted": [], "updatedAt": ""}


def merge_items(old, new):
    by, order = {}, []
    for r in list(old) + list(new):
        if not r or not r.get("id"):
            continue
        i = str(r["id"])
        if i not in by:
            by[i] = r
            order.append(i)
        elif by[i].get("timeSec") in (None, "") and r.get("timeSec") not in (None, ""):
            by[i] = r
    items = [by[i] for i in order]
    items.sort(key=lambda r: str(r.get("ts") or r.get("date") or ""))
    return items


class SyncHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _json(self, obj, js=False):
        body = json.dumps(obj, ensure_ascii=False)
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Type", "application/javascript; charset=utf-8" if js else "application/json; charset=utf-8")
        self.end_headers()
        self.wfile.write(body.encode("utf-8"))

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        u = urlparse(self.path)
        q = parse_qs(u.query)
        cb = (q.get("callback") or [""])[0]
        if (q.get("pin") or [""])[0] != PIN:
            return self._json({"ok": False, "code": "pin", "error": "동기화 암호가 맞지 않아요."}, bool(cb))
        action = (q.get("action") or ["pull"])[0]
        if action == "ping":
            return self._json({"ok": True, "app": "math-practice-sync", "version": 2, "count": len(STATE["items"])}, bool(cb))
        self._json({"ok": True, "app": "math-practice-sync", "action": "pull",
                    "hasData": bool(STATE["items"]), "updatedAt": STATE["updatedAt"],
                    "count": len(STATE["items"]), "items": STATE["items"], "deleted": STATE["deleted"]}, bool(cb))

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        try:
            body = json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return self._json({"ok": False, "code": "body", "error": "보낸 내용을 읽지 못했어요."})
        if str(body.get("pin")) != PIN:
            return self._json({"ok": False, "code": "pin", "error": "동기화 암호가 맞지 않아요."})
        del_ids = {str(x) for x in STATE["deleted"]} | {str(x) for x in (body.get("deleted") or [])}
        items = [r for r in merge_items(STATE["items"], body.get("items") or []) if str(r["id"]) not in del_ids]
        STATE["items"] = items
        STATE["deleted"] = list(del_ids)[-1000:]
        STATE["updatedAt"] = body.get("updatedAt") or ""
        self._json({"ok": True, "app": "math-practice-sync", "action": "upsert",
                    "updatedAt": STATE["updatedAt"], "count": len(items),
                    "items": items, "deleted": STATE["deleted"]})


class Reusable(socketserver.TCPServer):
    allow_reuse_address = True


def serve(port, handler):
    srv = Reusable(("127.0.0.1", port), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def rec(day, ts, tid, total, correct, sec, sets=1):
    title = {"g10-add": "초1~2 보충학습", "g10-mul": "초1~2 보충학습", "g10-sub20": "초1~2 보충학습"}[tid]
    sub = {"g10-add": "1) 10×10칸 (한 자리 수의 덧셈)", "g10-mul": "2) 10×10칸 곱셈",
           "g10-sub20": "1) 10×10칸 (20 미만 수의 뺄셈)"}[tid]
    return {"id": "r%s-%s" % (day.replace("-", ""), ts[-8:].replace(":", "")),
            "date": day, "ts": ts, "typeId": tid, "menuId": tid, "title": title, "subtitle": sub,
            "kind": "grid10", "grade": "", "unit": "", "area": "10×10칸",
            "total": total, "correct": correct, "wrong": total - correct,
            "timeSec": sec, "sets": sets, "sheetNo": "", "op": {"g10-add": "+", "g10-mul": "×", "g10-sub20": "-"}[tid]}


def sample():
    items = []
    # 며칠 전 기록 (꾸준히 빨라지는 흐름)
    for d, t, w in (("2026-11-24", 168, 6), ("2026-11-26", 158, 5), ("2026-11-28", 149, 4),
                    ("2026-11-30", 141, 3), ("2026-12-02", 133, 3), ("2026-12-04", 126, 2),
                    ("2026-12-05", 122, 2)):
        items.append(rec(d, d + "T18:30:00", "g10-add", 100, 100 - w, t))
    # 오늘(12/6) 세 판 — 점 3개로 이어져야 한다
    items.append(rec("2026-12-06", "2026-12-06T18:10:00", "g10-add", 100, 96, 141))
    items.append(rec("2026-12-06", "2026-12-06T18:18:00", "g10-add", 100, 98, 128))
    items.append(rec("2026-12-06", "2026-12-06T18:26:00", "g10-add", 100, 99, 119))
    # 곱셈(12/6 한 판) — '곱셈' 필터 확인용
    items.append(rec("2026-12-06", "2026-12-06T18:40:00", "g10-mul", 100, 94, 152))
    # 답지 체크(연산) 기록 — 연산·진단 탭도 회차별로 보이는지
    items += [
        {"id": "c1", "date": "2026-12-04", "ts": "2026-12-04T19:10:00", "typeId": "m51a-mix12",
         "menuId": "m51a-mix12", "title": "초5-1 1. 자연수의 혼합계산", "subtitle": "12) ( ), { }가 있는 식",
         "kind": "list", "grade": "5-1", "unit": "1. 자연수의 혼합계산", "total": 12, "correct": 7,
         "wrong": 5, "timeSec": 430, "sets": 1},
        {"id": "c2", "date": "2026-12-06", "ts": "2026-12-06T19:20:00", "typeId": "m51a-mix12",
         "menuId": "m51a-mix12", "title": "초5-1 1. 자연수의 혼합계산", "subtitle": "12) ( ), { }가 있는 식",
         "kind": "list", "grade": "5-1", "unit": "1. 자연수의 혼합계산", "total": 12, "correct": 10,
         "wrong": 2, "timeSec": 395, "sets": 1},
        {"id": "c3", "date": "2026-12-06", "ts": "2026-12-06T19:34:00", "typeId": "m51a-mix12",
         "menuId": "m51a-mix12", "title": "초5-1 1. 자연수의 혼합계산", "subtitle": "12) ( ), { }가 있는 식",
         "kind": "list", "grade": "5-1", "unit": "1. 자연수의 혼합계산", "total": 12, "correct": 11,
         "wrong": 1, "timeSec": 372, "sets": 1},
    ]
    return items


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else None
    out = sys.argv[2] if len(sys.argv) > 2 else OUT
    pre = sys.argv[3] if len(sys.argv) > 3 else ""
    os.makedirs(out, exist_ok=True)

    def shot(pg, name):
        pg.screenshot(path=os.path.join(out, pre + name))

    static = None
    if not base:
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
        static = serve(0, handler)
        base = "http://127.0.0.1:%d/" % static.server_address[1]
        time.sleep(0.3)
    sync_srv = serve(0, SyncHandler)
    sync_url = "http://127.0.0.1:%d/exec" % sync_srv.server_address[1]
    print("정적:", base, "| 가짜 앱스 스크립트:", sync_url)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        errors = []

        def new_ctx():
            c = browser.new_context(viewport={"width": 390, "height": 844},
                                    device_scale_factor=2, is_mobile=True, has_touch=True,
                                    locale="ko-KR")
            return c

        def open_page(ctx, url=None, items=None):
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.goto(url or base, wait_until="networkidle")
            if items is not None:
                pg.evaluate("v => { localStorage.setItem('mathPractice.records.v2', JSON.stringify(v)); }",
                            {"v": 2, "items": items})
                pg.reload(wait_until="networkidle")
            pg.wait_for_timeout(500)
            pg.evaluate("window.print = function(){}")
            return pg

        # ═══════════ 기기 1 (폰) ═══════════
        ctx1 = new_ctx()
        page = open_page(ctx1, items=sample() if True else None)
        page.locator("#recordsBox").scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        shot(page, "sync-01-box.png")

        page.locator("#recOpenBtn").click()
        page.wait_for_timeout(600)
        shot(page, "sync-02-records-top.png")

        # 12/6 세 판이 점 3개인지
        info = page.evaluate("""() => {
          const svgs = [...document.querySelectorAll('#recBody svg')];
          const first = svgs[0];
          return {
            svgs: svgs.length,
            circles: first ? first.querySelectorAll('circle').length : 0,
            lines: first ? first.querySelectorAll('polyline').length : 0,
            xticks: first ? [...first.querySelectorAll('.ch-xtick')].map(t => t.textContent) : [],
            note: (document.querySelector('.rec-note') || {}).textContent || ''
          };
        }""")
        print("그래프:", info)
        page.evaluate("() => { document.getElementById('recOverlay').scrollTop = 300; }")
        page.wait_for_timeout(300)
        shot(page, "sync-03-rounds-chart.png")

        # 동기화 설정 열기
        page.evaluate("() => { document.getElementById('recOverlay').scrollTop = 0; }")
        page.locator("#syncBadge").click()
        page.wait_for_timeout(400)
        shot(page, "sync-04-settings.png")

        # 폼으로 연결
        page.fill("#syncUrl", sync_url)
        page.fill("#syncPin", PIN)
        page.locator("#syncConnect").click()
        page.wait_for_timeout(2500)
        shot(page, "sync-05-connected.png")
        cfg = page.evaluate("() => localStorage.getItem('mathPractice.sync.v1')")
        print("연결 설정:", cfg)
        print("서버에 올라간 기록:", len(STATE["items"]))

        # 새 기록 저장 → 자동 업로드
        page.locator("#recAddToggle").click()
        page.wait_for_timeout(300)
        page.locator("#recAddSave").click()
        page.wait_for_timeout(3500)
        print("자동 업로드 뒤 서버 기록:", len(STATE["items"]))
        shot(page, "sync-06-after-save.png")
        page.locator("#recClose").click()
        page.wait_for_timeout(300)
        ctx1.close()

        # ═══════════ 기기 2 (맥북) — 원클릭 링크 ═══════════
        ctx2 = new_ctx()
        link = base + "?sync=" + __import__("urllib.parse", fromlist=["quote"]).quote(sync_url, safe="") + "&pin=" + PIN
        print("원클릭 링크:", link)
        page2 = open_page(ctx2, url=link)
        page2.wait_for_timeout(3000)
        shot(page2, "sync-07-second-device.png")
        print("기기2 주소:", page2.url)
        stored = page2.evaluate("() => { const v = JSON.parse(localStorage.getItem('mathPractice.records.v2')||'{\"items\":[]}'); return v.items.length; }")
        print("기기2로 받은 기록 수:", stored)
        page2.locator("#recOpenBtn").click()
        page2.wait_for_timeout(800)
        shot(page2, "sync-08-second-records.png")
        page2.evaluate("() => { document.getElementById('recOverlay').scrollTop = 300; }")
        page2.wait_for_timeout(300)
        shot(page2, "sync-09-second-chart.png")

        # 곱셈 필터 확인
        page2.evaluate("() => { document.getElementById('recOverlay').scrollTop = 0; }")
        page2.locator("#recBody [data-op='×']").click()
        page2.wait_for_timeout(400)
        shot(page2, "sync-10-filter-mul.png")
        mul = page2.evaluate("() => { const s = document.querySelector('#recBody svg'); return s ? s.querySelectorAll('circle').length : 0; }")
        print("곱셈 필터 점 개수:", mul)

        # 연산·진단 탭도 회차별로
        page2.locator("#recBody [data-seg='calc']").click()
        page2.wait_for_timeout(500)
        shot(page2, "sync-11-calc-tab.png")
        print("연산·진단 탭 점 개수:", page2.evaluate("() => document.querySelectorAll('#recBody svg circle').length"))

        # JSON 백업 내보내기 → 기록을 비우고 → 가져오기
        page2.evaluate("() => { document.getElementById('recOverlay').scrollTop = 0; }")
        page2.locator("#syncBadge").click()
        page2.wait_for_timeout(300)
        with page2.expect_download() as dl:
            page2.locator("#syncExport").click()
        fname = dl.value.suggested_filename
        backup_path = os.path.join(out, "backup-check.json")
        dl.value.save_as(backup_path)
        with open(backup_path, encoding="utf-8") as f:
            saved = json.load(f)
        print("JSON 내보내기:", fname, "| 기록", len(saved.get("items", [])), "건")
        page2.evaluate("() => localStorage.removeItem('mathPractice.records.v2')")
        page2.reload(wait_until="networkidle")
        page2.wait_for_timeout(1500)
        page2.evaluate("window.print = function(){}")
        page2.locator("#recOpenBtn").click()
        page2.wait_for_timeout(400)
        page2.locator("#syncBadge").click()
        page2.wait_for_timeout(300)
        page2.set_input_files("#syncFile", backup_path)
        page2.wait_for_timeout(1500)
        restored = page2.evaluate("() => JSON.parse(localStorage.getItem('mathPractice.records.v2')||'{\"items\":[]}').items.length")
        print("JSON 가져오기 뒤 기록 수(내보낸 수와 같아야 함):", restored)
        shot(page2, "sync-13-imported.png")
        ctx2.close()

        # ═══════════ 기기 3 — 이미 기록이 있는 기기에 원클릭 링크 ═══════════
        ctx3 = new_ctx()
        own = [rec("2026-12-03", "2026-12-03T19:00:00", "g10-sub20", 100, 97, 131)]
        own[0]["id"] = "r-local-only"
        page3 = open_page(ctx3, items=own)
        page3.goto(link, wait_until="networkidle")
        page3.wait_for_timeout(3000)
        n3 = page3.evaluate("() => JSON.parse(localStorage.getItem('mathPractice.records.v2')||'{\"items\":[]}').items.length")
        print("기기3 병합 뒤 기록 수(이 기기 1 + 서버 12 = 13 기대):", n3, "| 서버:", len(STATE["items"]))
        page3.locator("#recOpenBtn").click()
        page3.wait_for_timeout(700)
        shot(page3, "sync-12-third-merged.png")
        ctx3.close()

        print("JS 오류:", errors if errors else "없음")
        browser.close()

    sync_srv.shutdown()
    if static:
        static.shutdown()
    print("저장:", out)


if __name__ == "__main__":
    main()
