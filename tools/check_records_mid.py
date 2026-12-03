import functools, http.server, os, socketserver, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "math-practice", "live"))
os.makedirs(OUT, exist_ok=True)
BASE = "https://jamsusim.github.io/math/"


class S(socketserver.TCPServer):
    allow_reuse_address = True


handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
httpd = S(("127.0.0.1", 0), handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
local = "http://127.0.0.1:%d/" % httpd.server_address[1]
time.sleep(0.3)

for base, tag in ((BASE, "live"), (local, "local")):
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.goto(base + "#ans=261203-40201&type=diag-81-3&count=15", wait_until="networkidle")
        page.wait_for_timeout(800)
        # 답지 체크
        page.locator("#ovGrade").click()
        page.wait_for_timeout(300)
        page.fill("#gfWrong", "3")
        page.fill("#gfMin", "12")
        page.fill("#gfSec", "30")
        page.locator("#gfSave").click()
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT, "rec-01-saved-%s.png" % tag))
        page.locator("#ovClose").click()
        page.wait_for_timeout(200)
        page.locator("#btnRecords").click()
        page.wait_for_timeout(500)
        page.locator("#recBody .seg button", has_text="연산·진단").click()
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT, "rec-02-calc-%s.png" % tag))
        opts = page.eval_on_selector_all("#recTypeSel option", "els=>els.map(e=>e.textContent)")
        print(tag, "record options:", opts[:6], "errors", errs[:3])
        b.close()
httpd.shutdown()
