#!/usr/bin/env python3
"""로컬에서 앱을 띄워 390px 모바일 화면 스크린샷과 A4 인쇄 PDF 를 만든다.
사용: python3 tools/shoot.py [base_url] [out_dir]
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
    out = sys.argv[2] if len(sys.argv) > 2 else OUT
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

        def new_page():
            pg = ctx.new_page()
            pg.goto(base, wait_until="networkidle")
            pg.evaluate("window.print = function(){}")  # 인쇄 대화상자 없이 PDF 로만 확인
            return pg

        def to_top(pg):
            pg.evaluate("window.scrollTo(0,0)")
            pg.wait_for_timeout(150)

        # ---------- 모바일 화면 ----------
        page = new_page()
        page.screenshot(path=os.path.join(out, "01-diag.png"))
        print("shot 01")

        page.get_by_role("button", name="학년별 연산").click()
        page.select_option("#gradeSemi", "3-2")
        page.wait_for_timeout(250)
        page.locator(".typerow", has_text="6) 몇십몇 × 몇십몇").first.click()
        page.wait_for_timeout(400)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.screenshot(path=os.path.join(out, "02-grade-mul-vert.png"))
        to_top(page)
        page.screenshot(path=os.path.join(out, "02b-grade-top.png"))
        print("shot 02")

        page.get_by_role("button", name="영역별 연산").click()
        page.locator("#areaChips .chip", has_text="10×10칸").first.click()
        page.wait_for_timeout(200)
        page.locator(".typerow", has_text="한 자리 수의 덧셈").first.click()
        page.wait_for_timeout(400)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(out, "03-grid10.png"))
        print("shot 03")

        page.get_by_role("button", name="초등도형").click()
        page.locator(".typerow", has_text="각도의 크기에 따라").first.click()
        page.wait_for_timeout(400)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(out, "04-clock.png"))
        print("shot 04")

        page.goto(base + "#ans=261202-29924&type=geo-angle-clock&count=12", wait_until="networkidle")
        page.wait_for_timeout(600)
        page.screenshot(path=os.path.join(out, "05-answer-clock.png"), full_page=False)
        print("shot 05")

        page.goto(base + "#ans=261202-29905&type=diag-31-total&count=32", wait_until="networkidle")
        page.wait_for_timeout(600)
        page.screenshot(path=os.path.join(out, "06-answer-diag.png"), full_page=False)
        page.close()

        # ---------- A4 인쇄 PDF (새 페이지마다) ----------
        def make_pdf(name, steps, primary="btnPrintAns"):
            pg = new_page()
            steps(pg)
            pg.evaluate("document.getElementById('%s').click()" % primary)
            pg.wait_for_timeout(400)
            pg.emulate_media(media="print")
            pg.pdf(path=os.path.join(out, name), format="A4", print_background=True,
                   margin={"top": "10mm", "bottom": "10mm", "left": "9mm", "right": "9mm"})
            pg.close()
            print("pdf", name)

        def pick_grade(pg, label):
            pg.get_by_role("button", name="학년별 연산").click()
            pg.select_option("#gradeSemi", "3-2")
            pg.wait_for_timeout(250)
            pg.locator(".typerow", has_text=label).first.click()
            pg.wait_for_timeout(350)

        def pick_area(pg, label):
            pg.get_by_role("button", name="영역별 연산").click()
            pg.locator("#areaChips .chip", has_text="10×10칸").first.click()
            pg.wait_for_timeout(200)
            pg.locator(".typerow", has_text=label).first.click()
            pg.wait_for_timeout(350)

        def pick_clock(pg):
            pg.get_by_role("button", name="초등도형").click()
            pg.locator(".typerow", has_text="각도의 크기에 따라").first.click()
            pg.wait_for_timeout(350)

        def pick_diag(pg):
            pg.get_by_role("button", name="진단테스트").click()
            pg.wait_for_timeout(200)
            pg.locator(".typerow", has_text="초3 1학기 전체").first.click()
            pg.wait_for_timeout(350)

        make_pdf("print-01-mul-vert.pdf", lambda pg: pick_grade(pg, "6) 몇십몇 × 몇십몇"), "btnPrint")
        make_pdf("print-02-mul-vert-answers.pdf", lambda pg: pick_grade(pg, "6) 몇십몇 × 몇십몇"))
        make_pdf("print-03-grid10.pdf", lambda pg: pick_area(pg, "한 자리 수의 덧셈"))
        make_pdf("print-04-clock.pdf", pick_clock)
        make_pdf("print-05-diag31.pdf", pick_diag)
        def pick_add(pg):
            pg.get_by_role("button", name="학년별 연산").click()
            pg.select_option("#gradeSemi", "3-1")
            pg.wait_for_timeout(250)
            pg.locator(".typerow", has_text="받아올림 2회").first.click()
            pg.wait_for_timeout(350)
        make_pdf("print-06-add-carry2.pdf", pick_add)

        browser.close()
    if local:
        local.shutdown()


if __name__ == "__main__":
    main()
