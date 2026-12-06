#!/usr/bin/env python3
"""exam-4-6 의 문항 하나하나를 크게 찍어 그림을 확인한다.

사용: python3 tools/shoot_g46_probs.py [out_dir] [문제번호,문제번호,...]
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
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/g46probs"
NUMS = [int(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 else [7, 8, 9, 10, 12, 15, 24]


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
        ctx = browser.new_context(viewport={"width": 430, "height": 900}, device_scale_factor=3,
                                  is_mobile=True, has_touch=True, locale="ko-KR", service_workers="block")
        page = ctx.new_page()
        page.goto(base, wait_until="networkidle")
        page.evaluate("window.print = function(){}")
        page.get_by_role("button", name="심화·경시").click()
        page.wait_for_timeout(200)
        page.locator("#examGradeChips .chip", has_text="초4").first.click()
        page.wait_for_timeout(150)
        page.locator("#examMonthChips .chip", has_text="6월").first.click()
        page.wait_for_timeout(600)
        for n in NUMS:
            el = page.locator(".paper-exam .ex-prob").nth(n - 1)
            el.scroll_into_view_if_needed()
            page.wait_for_timeout(120)
            el.screenshot(path=os.path.join(OUT, "p%02d.png" % n))
            print("saved p%02d" % n)
        browser.close()
    httpd.shutdown()


if __name__ == "__main__":
    main()
