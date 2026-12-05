#!/usr/bin/env python3
"""심화·경시(초1~초6 × 3·6·9·12월) 화면을 로컬에서 확인한다.

- 390×844 모바일 스크린샷 (학년·월 선택, 시험지, 정답·해설 화면)
- A4 인쇄 PDF (문제지 / 문제+정답)
사용: python3 tools/shoot_exam.py [base_url] [out_dir]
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
OUT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "math-practice"))


class ReusableServer(socketserver.TCPServer):
    allow_reuse_address = True


def serve(port):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = ReusableServer(("127.0.0.1", port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else None
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(OUT, "exam")
    os.makedirs(out, exist_ok=True)
    local = None
    if not base:
        local = serve(0)
        base = "http://127.0.0.1:%d/" % local.server_address[1]
        time.sleep(0.4)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844},
                                  device_scale_factor=2, is_mobile=True, has_touch=True,
                                  locale="ko-KR")
        errors = []

        def new_page():
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.goto(base, wait_until="networkidle")
            pg.evaluate("window.print = function(){}")
            pg.evaluate("window.scrollTo(0,0)")
            return pg

        def pick(pg, grade, month):
            pg.get_by_role("button", name="심화·경시").click()
            pg.wait_for_timeout(200)
            pg.locator("#examGradeChips .chip", has_text=grade).first.click()
            pg.wait_for_timeout(150)
            pg.locator("#examMonthChips .chip", has_text=month).first.click()
            pg.wait_for_timeout(500)

        page = new_page()
        page.get_by_role("button", name="심화·경시").click()
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(out, "exam-01-panel.png"))
        pick(page, "초4", "9월")
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(out, "exam-02-g4-9.png"))
        page.evaluate("window.scrollTo(0, 1200)")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(out, "exam-03-g4-9-scroll.png"))

        meta = page.eval_on_selector("#sheetMeta", "e => e.textContent")
        nprob = page.eval_on_selector_all(".paper-exam .ex-prob", "els => els.length")
        figs = page.eval_on_selector_all(".paper-exam .ex-figs svg", "els => els.length")
        choices = page.eval_on_selector_all(".paper-exam .ex-choices", "els => els.length")
        print("meta:", meta)
        print("문항:", nprob, "그림:", figs, "객관식:", choices)

        page.click("#btnAnswer")
        page.wait_for_timeout(500)
        page.screenshot(path=os.path.join(out, "exam-04-g4-9-answers.png"))
        page.evaluate("document.getElementById('overlay').scrollTop = 600")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(out, "exam-05-g4-9-answers-scroll.png"))
        page.click("#ovClose")
        page.wait_for_timeout(200)

        pick(page, "초1", "12월")
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(out, "exam-06-g1-12.png"))
        pick(page, "초6", "12월")
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(out, "exam-07-g6-12.png"))
        page.close()

        def make_pdf(name, grade, month, primary="btnPrintAns"):
            pg = new_page()
            pick(pg, grade, month)
            pg.wait_for_timeout(300)
            pg.evaluate("document.getElementById('%s').click()" % primary)
            pg.wait_for_timeout(500)
            pg.emulate_media(media="print")
            pg.pdf(path=os.path.join(out, name), format="A4", print_background=True,
                   margin={"top": "10mm", "bottom": "10mm", "left": "9mm", "right": "9mm"})
            pg.close()
            print("pdf", name)

        make_pdf("exam-print-g4-9.pdf", "초4", "9월")
        make_pdf("exam-print-g1-12.pdf", "초1", "12월", "btnPrint")
        make_pdf("exam-print-g6-12.pdf", "초6", "12월", "btnPrint")
        make_pdf("exam-print-g5-3.pdf", "초5", "3월")

        if errors:
            print("페이지 오류:", errors[:5])
        browser.close()
    if local:
        local.shutdown()


if __name__ == "__main__":
    main()
