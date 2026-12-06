#!/usr/bin/env python3
"""초6 3·6·9·12월 시험지를 눈으로 확인한다 (로컬 미리보기).

- 390×844 모바일 화면에서 문제지·정답 화면 스크린샷
- A4 인쇄 PDF (문제+정답)
사용: python3 tools/shoot_g5.py [out_dir]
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
        page.locator("#examGradeChips .chip", has_text="초6").first.click()
        page.wait_for_timeout(200)

        for month in ("3", "6", "9", "12"):
            page.locator("#examMonthChips .chip", has_text=month + "월").first.click()
            page.wait_for_timeout(700)
            page.locator("#sheetArea").scroll_into_view_if_needed()
            page.wait_for_timeout(300)
            title = page.eval_on_selector_all(".paper-exam .ph-course", "els => els[0].textContent")
            meta = page.eval_on_selector("#sheetMeta", "e => e.textContent")
            nprob = page.eval_on_selector_all(".paper-exam:not(.paper-key) .ex-prob", "els => els.length")
            figs = page.eval_on_selector_all(".paper-exam:not(.paper-key) .ex-figs svg", "els => els.length")
            picks = page.eval_on_selector_all(".paper-exam:not(.paper-key) .ex-choices", "els => els.length")
            blanks = page.eval_on_selector_all(".paper-exam:not(.paper-key) .ex-line", "els => els.length")
            print("초6", month, "월 |", title.strip(), "|", meta.strip(), "| 문항", nprob,
                  "그림", figs, "객관식", picks, "단답", blanks)
            page.locator(".paper-exam").first.screenshot(path=os.path.join(OUT, "g6-%s-sheet-full.png" % month))
            page.evaluate("window.scrollTo(0,0)")
            for i in range(1, 7):
                page.evaluate("window.scrollBy(0, 780)")
                page.wait_for_timeout(200)
                page.screenshot(path=os.path.join(OUT, "g6-%s-view-%02d.png" % (month, i)))

            page.evaluate("window.scrollTo(0,0)")
            page.evaluate("document.getElementById('btnAnswer').click()")
            page.wait_for_timeout(600)
            page.screenshot(path=os.path.join(OUT, "g6-%s-key-01.png" % month))
            for i in range(1, 7):
                page.evaluate("document.getElementById('ovBody').scrollTop += 760")
                page.wait_for_timeout(180)
                page.screenshot(path=os.path.join(OUT, "g6-%s-key-%02d.png" % (month, i + 1)))
            page.evaluate("document.getElementById('ovClose').click()")
            page.wait_for_timeout(200)

        page.evaluate("document.getElementById('btnPrintAns').click()")
        page.wait_for_timeout(500)
        page.emulate_media(media="print")
        page.pdf(path=os.path.join(OUT, "g6-print.pdf"), format="A4", print_background=True,
                 margin={"top": "10mm", "bottom": "10mm", "left": "9mm", "right": "9mm"})
        print("pdf:", os.path.join(OUT, "g6-print.pdf"))
        if errors:
            print("페이지 오류:", errors[:5])
        browser.close()
    httpd.shutdown()


if __name__ == "__main__":
    main()
