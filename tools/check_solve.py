#!/usr/bin/env python3
"""10×10칸 '화면에서 바로 풀기'를 390px 폰 화면으로 확인한다(로컬 또는 배포 주소).

1) 영역별 연산 → 10×10칸 유형 선택 → '화면에서 바로 풀기' 진입 화면
2) 시작 → 초 단위 스톱워치가 흐르는 화면
3) 커스텀 키패드로 100칸 입력(일부러 3칸 틀리게) → 자동 채점 결과(맞은/틀린 칸)
4) '한 달 기록 보기' → 방금 기록이 반영된 한 달(30일) 그래프
5) localStorage 에 기록이 한 건만 저장됐는지 확인

사용: python3 tools/check_solve.py [base_url] [out_dir] [파일이름 앞말]
      base_url 을 비우면 로컬(127.0.0.1:8765)에서 띄워 확인한다.
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "math-practice"))
PORT = 8765
TYPE_ID = "g10-mul"          # 2) 10×10칸 곱셈
WRONG_CELLS = {3, 47, 88}    # 일부러 틀릴 칸


class ReusableServer(socketserver.TCPServer):
    allow_reuse_address = True


def serve(port):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = ReusableServer(("127.0.0.1", port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    base = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else ""
    out = sys.argv[2] if len(sys.argv) > 2 else OUT
    prefix = sys.argv[3] if len(sys.argv) > 3 else "solve"
    os.makedirs(out, exist_ok=True)
    if not base:
        serve(PORT)
        base = "http://127.0.0.1:%d/" % PORT
    url = base.rstrip("/") + "/"
    print("URL", url)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844},
                                  device_scale_factor=2, is_mobile=True, has_touch=True,
                                  locale="ko-KR")
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
        page.goto(url, wait_until="networkidle")
        page.wait_for_timeout(600)
        page.evaluate("window.print = function(){}")

        def shot(name):
            page.screenshot(path=os.path.join(out, name))
            print("  shot", name)

        # ---------- 영역별 연산 → 10×10칸 곱셈 ----------
        page.get_by_role("button", name="영역별 연산").click()
        page.wait_for_timeout(300)
        page.locator("#areaChips .chip", has_text="10×10칸").first.click()
        page.wait_for_timeout(300)
        page.locator("#areaList .typerow").nth(2).click()   # 2) 10×10칸 곱셈
        page.wait_for_timeout(500)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("%s-01-sheet.png" % prefix)
        meta = page.eval_on_selector("#sheetMeta", "e => e.textContent")
        print("  문제지:", meta)
        btn = page.locator("#btnSolve")
        print("  바로 풀기 버튼 보임:", btn.is_visible(), "/ 하단 바 버튼:", page.locator("#dockSolve").is_visible())
        btn.click()
        page.wait_for_timeout(400)
        shot("%s-02-ready.png" % prefix)
        print("  제목:", page.eval_on_selector("#svTitle", "e => e.textContent"))

        # ---------- 시작 → 타이머 ----------
        page.locator('[data-act="start"]').click()
        page.wait_for_timeout(2300)
        t1 = page.eval_on_selector("#svClock", "e => e.textContent")
        shot("%s-03-timer.png" % prefix)
        page.wait_for_timeout(1200)
        t2 = page.eval_on_selector("#svClock", "e => e.textContent")
        print("  타이머:", t1, "→", t2)

        # ---------- 표 머리글에서 문제·정답 계산 ----------
        grid = page.evaluate("""() => {
          const op = document.querySelector('.sv-grid thead th.op').textContent.trim();
          const cols = [...document.querySelectorAll('.sv-grid thead th[data-hc]')].map(t => +t.textContent);
          const rows = [...document.querySelectorAll('.sv-grid tbody th[data-hr]')].map(t => +t.textContent);
          return {op: op, cols: cols, rows: rows};
        }""")
        print("  표:", grid["op"], grid["cols"], grid["rows"])

        def answer(r, c):
            a, b = grid["cols"][c], grid["rows"][r]
            return a + b if grid["op"] == "+" else (a - b if grid["op"] == "-" else a * b)

        n = len(grid["cols"]) * len(grid["rows"])
        keypad_digit = '[data-key="%s"]'

        # ---------- 키패드로 입력 ----------
        for i in range(n):
            r, c = divmod(i, len(grid["cols"]))
            want = answer(r, c)
            if i in WRONG_CELLS:
                want = want + 1 if want < 99 else want - 1
            page.click('[data-cell="%d"]' % i)
            for d in str(want):
                page.click(keypad_digit % d)
            if i == 11:
                shot("%s-04-keypad.png" % prefix)
        page.wait_for_timeout(1200)   # 100칸이 차면 자동 채점
        shot("%s-05-result.png" % prefix)

        phase = page.evaluate("Solver && Solver.phase ? Solver.phase() : '?'")
        print("  채점 후 상태:", phase)
        hero = page.eval_on_selector(".sv-hero", "e => e.textContent")
        goal = page.eval_on_selector(".sv-goal", "e => e.textContent")
        kpis = page.eval_on_selector_all(".sv-kpi", "els => els.map(e => e.textContent)")
        print("  결과:", hero, "|", goal)
        print("  요약:", kpis)
        page.locator(".sv-review").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("%s-06-result-grid.png" % prefix)

        saved = page.evaluate("""() => {
          const raw = localStorage.getItem('mathPractice.records.v2');
          if (!raw) return null;
          const items = JSON.parse(raw).items.filter(r => r.kind === 'grid10');
          return {count: items.length, last: items[items.length - 1]};
        }""")
        print("  저장된 10×10 기록:", json.dumps(saved, ensure_ascii=False))

        # ---------- 한 달 기록 그래프 ----------
        page.locator('[data-act="records"]').click()
        page.wait_for_timeout(700)
        shot("%s-07-month-graph.png" % prefix)
        period_on = page.eval_on_selector_all("#recBody [data-period].on", "els => els.map(e => e.textContent)")
        note = page.eval_on_selector("#recBody .rec-note", "e => e.textContent") if page.locator("#recBody .rec-note").count() else ""
        heading = page.eval_on_selector_all("#recBody .rec-h", "els => els.map(e => e.textContent)")
        print("  기간(켜짐):", period_on)
        print("  요약문:", note)
        print("  그래프 제목:", heading)

        # 7일로 바꿔도 그대로인지
        page.locator('#recBody [data-period="7"]').click()
        page.wait_for_timeout(400)
        shot("%s-08-week-graph.png" % prefix)

        # ---------- 중간 채점은 기록에 남기지 않는지 ----------
        page.locator("#recClose").click()
        page.wait_for_timeout(300)
        page.locator("#dockSolve").click()
        page.wait_for_timeout(300)
        page.locator('[data-act="start"]').click()
        page.wait_for_timeout(300)
        page.click('[data-cell="0"]')
        page.click('[data-key="5"]')
        page.click('[data-key="grade"]')
        page.wait_for_timeout(400)
        note = page.eval_on_selector(".sv-note", "e => e.textContent")
        count2 = page.evaluate("""() => {
          const raw = localStorage.getItem('mathPractice.records.v2');
          return raw ? JSON.parse(raw).items.filter(r => r.kind === 'grid10').length : 0;
        }""")
        print("  중간 채점 안내:", note)
        print("  중간 채점 뒤 기록 수:", count2)
        shot("%s-09-partial-grade.png" % prefix)

        print("  JS 오류:", errors if errors else "없음")
        browser.close()

    print("저장 위치:", out)


if __name__ == "__main__":
    main()
