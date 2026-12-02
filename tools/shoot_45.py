#!/usr/bin/env python3
"""로컬에서 초4·초5 화면을 390px 로 찍어 확인한다 (인쇄 대화상자는 띄우지 않음).
사용: python3 tools/shoot_45.py   (결과: downloads/math-practice/new-*.png)
"""
import functools, http.server, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "math-practice"))
os.makedirs(OUT, exist_ok=True)

class S(socketserver.TCPServer):
    allow_reuse_address = True

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
httpd = S(("127.0.0.1", 0), handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
base = "http://127.0.0.1:%d/" % httpd.server_address[1]
time.sleep(0.3)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale="ko-KR")
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(base, wait_until="networkidle")
    page.evaluate("window.print=function(){}")
    page.screenshot(path=os.path.join(OUT, "new-01-diag-chips.png"))

    page.get_by_role("button", name="학년별 연산").click()
    page.wait_for_timeout(200)
    page.locator("#gradeChips .chip", has_text="초4").first.click()
    page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(OUT, "new-02-grade4-list.png"))
    page.locator("#gradeList .typerow", has_text="세자리 수 ÷ 두자리 수 (몫이 두자리)").first.click()
    page.wait_for_timeout(500)
    page.locator("#sheetArea").scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(OUT, "new-03-grade4-div-vert.png"))

    page.select_option("#gradeSemi", "4-2")
    page.wait_for_timeout(400)
    page.select_option("#gradeUnit", "3. 소수의 덧셈과 뺄셈")
    page.wait_for_timeout(400)
    page.locator("#gradeList .typerow", has_text="소수 두 자리 수의 덧셈").first.click()
    page.wait_for_timeout(500)
    page.locator("#sheetArea").scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(OUT, "new-04-dec-add-vert.png"))
    page.locator("#btnAnswer").click()
    page.wait_for_timeout(600)
    page.screenshot(path=os.path.join(OUT, "new-05-dec-add-answer.png"))
    page.locator("#ovClose").click()
    page.wait_for_timeout(300)

    page.locator("#gradeChips .chip", has_text="초5").first.click()
    page.wait_for_timeout(300)
    page.select_option("#gradeSemi", "5-1")
    page.wait_for_timeout(300)
    page.select_option("#gradeUnit", "1. 자연수의 혼합계산")
    page.wait_for_timeout(300)
    page.locator("#gradeList .typerow", has_text="11)").first.click()
    page.wait_for_timeout(500)
    page.locator("#sheetArea").scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(OUT, "new-06-mix.png"))

    page.select_option("#gradeSemi", "5-2")
    page.wait_for_timeout(300)
    page.select_option("#gradeUnit", "4. 소수의 곱셈")
    page.wait_for_timeout(300)
    page.locator("#gradeList .typerow", has_text="(1 이상의 소수) × (1 이상의 소수)").first.click()
    page.wait_for_timeout(500)
    page.locator("#sheetArea").scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(OUT, "new-07-dec-mul-vert.png"))

    page.get_by_role("button", name="영역별 연산").click()
    page.wait_for_timeout(300)
    page.locator("#areaChips .chip", has_text="어림하기").first.click()
    page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(OUT, "new-08-area-round.png"))
    page.locator("#areaList .typerow").first.click()
    page.wait_for_timeout(500)
    page.locator("#sheetArea").scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(OUT, "new-09-area-round-sheet.png"))

    page.get_by_role("button", name="진단테스트").click()
    page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(OUT, "new-10-diag-chips.png"))
    page.locator("#diagChips .chip", has_text="초5 1학기").first.click()
    page.wait_for_timeout(400)
    page.locator("#diagList .typerow", has_text="초5 1학기 전체").first.click()
    page.wait_for_timeout(600)
    page.locator("#sheetArea").scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(OUT, "new-11-diag51.png"))
    no = page.eval_on_selector("#sheetArea .ph-no b", "e=>e.textContent")
    print("sheet no", no)
    cnt = page.eval_on_selector_all("#sheetArea .prob", "els=>els.length")
    print("problems", cnt)

    page.goto(base + "#ans=" + no + "&type=diag-51-total&count=32", wait_until="networkidle")
    page.wait_for_timeout(800)
    page.screenshot(path=os.path.join(OUT, "new-12-answer-diag51.png"))
    title = page.eval_on_selector("#ovTitle", "e=>e.textContent")
    print("title", title)

    # 초4-2 분수 덧셈 정답 확인용 QR 재현
    page.goto(base + "#ans=261202-29806&type=m42a-mixed-add&count=10", wait_until="networkidle")
    page.wait_for_timeout(700)
    page.screenshot(path=os.path.join(OUT, "new-13-answer-frac42.png"))

    print("errors", errs[:10])
    b.close()
httpd.shutdown()
