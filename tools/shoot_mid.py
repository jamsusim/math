#!/usr/bin/env python3
"""초6~중3 화면 확인 — 390px 스크린샷 + A4 인쇄 PDF.
사용: python3 tools/shoot_mid.py [base_url] [out_dir]
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import time

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "math-practice", "mid"))
os.makedirs(OUT, exist_ok=True)


class ReusableServer(socketserver.TCPServer):
    allow_reuse_address = True


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = ReusableServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else None
    out = sys.argv[2] if len(sys.argv) > 2 else OUT
    os.makedirs(out, exist_ok=True)
    local = None
    if not base:
        local = serve()
        base = "http://127.0.0.1:%d/" % local.server_address[1]
        time.sleep(0.4)

    shots = []
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844},
                                  device_scale_factor=2, is_mobile=True, has_touch=True,
                                  locale="ko-KR")
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base, wait_until="networkidle")
        page.evaluate("window.print = function(){}")
        page.wait_for_timeout(300)

        def shot(name, full=False):
            path = os.path.join(out, name)
            page.screenshot(path=path, full_page=full)
            shots.append(path)
            print("shot", name)

        # 1) 진단테스트 학기 칩
        page.locator("#diagChips").scroll_into_view_if_needed()
        shot("mid-01-diag-chips.png")

        # 2) 학기별 진단테스트 목록 → 문제지
        cases = [
            ("초6 1학기", "diag-61-total", "mid-02-diag-61.png"),
            ("중1 1학기", "diag-71-total", "mid-03-diag-71.png"),
            ("중2 1학기", "diag-81-total", "mid-04-diag-81.png"),
            ("중3 1학기", "diag-91-total", "mid-05-diag-91.png"),
        ]
        for chip, tid, name in cases:
            page.locator("#diagChips .chip", has_text=chip).first.click()
            page.wait_for_timeout(250)
            page.locator("#diagList .typerow", has_text="전체").first.click()
            page.wait_for_timeout(450)
            page.locator("#sheetArea").scroll_into_view_if_needed()
            page.wait_for_timeout(300)
            shot(name)
            cnt = page.eval_on_selector_all("#sheetArea .prob", "els=>els.length")
            print(tid, "problems", cnt, page.eval_on_selector("#sheetMeta", "e=>e.textContent"))

        # 3) 정답지 (QR 주소로 바로 열기)
        for tid, name in [("diag-91-total", "mid-06-ans-91.png"),
                          ("diag-71-2", "mid-07-ans-71-2.png"),
                          ("diag-91-4", "mid-08-ans-91-4.png"),
                          ("diag-81-2", "mid-09-ans-81-2.png")]:
            page.goto(base + "#ans=261203-40201&type=" + tid + "&count=32", wait_until="networkidle")
            page.wait_for_timeout(500)
            shot(name)
            page.goto(base, wait_until="networkidle")
            page.evaluate("window.print = function(){}")

        # 4) 학년별 연산: 초6 · 중1 · 중2 · 중3
        page.get_by_role("button", name="학년별 연산").click()
        page.wait_for_timeout(200)
        for grade, semi, unit, label, name in [
            ("초6", "6-2", "4. 비례식과 비례배분", "1) 비례배분", "mid-10-grade-62.png"),
            ("중1", "m1-1", "1. 소인수분해", "2) 소인수분해", "mid-11-grade-71.png"),
            ("중1", "m1-1", "2. 정수와 유리수", "3) 혼합계산", "mid-12-grade-71-2.png"),
            ("중2", "m2-1", "2. 식의 계산", "6) 다항식의 곱셈(전개)", "mid-13-grade-81.png"),
            ("중3", "m3-1", "3. 다항식의 곱셈과 인수분해", "2) 인수분해", "mid-14-grade-91.png"),
            ("중3", "m3-1", "4. 이차방정식", "1) 이차방정식 풀기", "mid-15-grade-91-4.png"),
        ]:
            page.locator("#gradeChips .chip", has_text=grade).first.click()
            page.wait_for_timeout(250)
            page.select_option("#gradeSemi", semi)
            page.wait_for_timeout(300)
            page.select_option("#gradeUnit", unit)
            page.wait_for_timeout(300)
            page.locator("#gradeList .typerow", has_text=label).first.click()
            page.wait_for_timeout(450)
            page.locator("#sheetArea").scroll_into_view_if_needed()
            page.wait_for_timeout(300)
            shot(name)

        # 5) 인쇄 모양 (A4 PDF) — 중3-1 전체 진단테스트 + 정답
        page.goto(base, wait_until="networkidle")
        page.evaluate("window.print = function(){}")
        page.get_by_role("button", name="진단테스트").click()
        page.wait_for_timeout(250)
        page.locator("#diagChips .chip", has_text="중3 1학기").first.click()
        page.wait_for_timeout(250)
        page.locator("#diagList .typerow", has_text="전체").first.click()
        page.wait_for_timeout(450)
        page.evaluate("document.getElementById('btnPrintAns').click()")
        page.wait_for_timeout(500)
        page.emulate_media(media="print")
        pdf = os.path.join(out, "mid-print-diag-91.pdf")
        page.pdf(path=pdf, format="A4", print_background=True,
                 margin={"top": "10mm", "bottom": "10mm", "left": "9mm", "right": "9mm"})
        page.locator("#printRoot").screenshot(path=os.path.join(out, "mid-16-print-91.png"))
        shots.append(os.path.join(out, "mid-16-print-91.png"))
        page.emulate_media(media="screen")
        pdf2 = os.path.join(out, "mid-print-rad.pdf")
        page.goto(base, wait_until="networkidle")
        page.evaluate("window.print = function(){}")
        page.get_by_role("button", name="학년별 연산").click()
        page.wait_for_timeout(200)
        page.locator("#gradeChips .chip", has_text="중3").first.click()
        page.wait_for_timeout(250)
        page.select_option("#gradeSemi", "m3-1")
        page.wait_for_timeout(300)
        page.select_option("#gradeUnit", "2. 근호를 포함한 식의 계산")
        page.wait_for_timeout(300)
        page.locator("#gradeList .typerow", has_text="1) 근호가 있는 곱셈·나눗셈").first.click()
        page.wait_for_timeout(450)
        page.evaluate("document.getElementById('btnPrintAns').click()")
        page.wait_for_timeout(400)
        page.emulate_media(media="print")
        page.pdf(path=pdf2, format="A4", print_background=True,
                 margin={"top": "10mm", "bottom": "10mm", "left": "9mm", "right": "9mm"})
        page.emulate_media(media="screen")
        print("pdf", pdf, pdf2)

        # 7) QR정답확인 탭 목록에 새 유형이 들어갔는지
        page.goto(base, wait_until="networkidle")
        page.evaluate("window.print = function(){}")
        page.get_by_role("button", name="QR 정답확인").click()
        page.wait_for_timeout(300)
        opts = page.eval_on_selector_all("#qrType option", "els=>els.map(e=>e.textContent)")
        with_mid = [o for o in opts if o.startswith("[m3-1]") or o.startswith("[6-2]")]
        print("qr options with mid:", len(with_mid))
        shot("mid-17-qr-types.png")

        print("errors", errors[:8])
        browser.close()
    if local:
        local.shutdown()
    print("saved to", out)


if __name__ == "__main__":
    main()
