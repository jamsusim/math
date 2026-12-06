#!/usr/bin/env python3
"""초4 · 6월(exam-4-6) 시험지를 눈으로 확인한다.

- 390×844 모바일 화면에서 문제지·정답·해설 화면 스크린샷
- A4 인쇄 PDF (문제+정답)
사용: python3 tools/shoot_g46.py [out_dir]
"""
import functools
import http.server
import os
import socketserver
import sys
import threading
import time

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "..", "..", "downloads", "math-practice", "exam")


class ReusableServer(socketserver.TCPServer):
    allow_reuse_address = True


def main():
    os.makedirs(OUT, exist_ok=True)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = ReusableServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = "http://127.0.0.1:%d/" % httpd.server_address[1]
    time.sleep(0.4)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR", service_workers="block")
        errors = []
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base, wait_until="networkidle")
        page.evaluate("window.print = function(){}")
        page.get_by_role("button", name="심화·경시").click()
        page.wait_for_timeout(200)
        page.locator("#examGradeChips .chip", has_text="초4").first.click()
        page.wait_for_timeout(150)
        page.locator("#examMonthChips .chip", has_text="6월").first.click()
        page.wait_for_timeout(600)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(400)

        meta = page.eval_on_selector("#sheetMeta", "e => e.textContent")
        nprob = page.eval_on_selector_all(".paper-exam .ex-prob", "els => els.length")
        figs = page.eval_on_selector_all(".paper-exam .ex-figs svg", "els => els.length")
        picks = page.eval_on_selector_all(".paper-exam .ex-choices", "els => els.length")
        print("meta:", meta.strip())
        print("문항:", nprob, "그림:", figs, "객관식:", picks)

        page.locator(".paper-exam").screenshot(path=os.path.join(OUT, "g4-6-sheet-full.png"))
        page.screenshot(path=os.path.join(OUT, "g4-6-view-01.png"))
        for i in range(1, 6):
            page.evaluate("window.scrollBy(0, 780)")
            page.wait_for_timeout(220)
            page.screenshot(path=os.path.join(OUT, "g4-6-view-%02d.png" % (i + 1)))

        page.evaluate("window.scrollTo(0,0)")
        page.evaluate("document.getElementById('btnAnswer').click()")
        page.wait_for_timeout(600)
        page.screenshot(path=os.path.join(OUT, "g4-6-key-01.png"))
        for i in range(1, 4):
            page.evaluate("document.getElementById('ovBody').scrollTop += 700")
            page.wait_for_timeout(220)
            page.screenshot(path=os.path.join(OUT, "g4-6-key-%02d.png" % (i + 1)))
        page.evaluate("document.getElementById('ovClose').click()")
        page.wait_for_timeout(200)

        page.evaluate("document.getElementById('btnPrintAns').click()")
        page.wait_for_timeout(500)
        page.emulate_media(media="print")
        page.pdf(path=os.path.join(OUT, "g4-6-print.pdf"), format="A4", print_background=True,
                 margin={"top": "10mm", "bottom": "10mm", "left": "9mm", "right": "9mm"})
        print("pdf:", os.path.join(OUT, "g4-6-print.pdf"))
        if errors:
            print("페이지 오류:", errors[:5])
        browser.close()
    httpd.shutdown()


if __name__ == "__main__":
    main()
