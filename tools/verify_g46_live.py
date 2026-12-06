#!/usr/bin/env python3
"""배포된 사이트에서 초4 · 6월(exam-4-6) 시험지를 실제로 열어 확인한다.

- 라이브 응답, 25문항·그림·객관식/단답형, 정답·해설 화면
- 390×844 모바일 스크린샷 (g4-6-live-01 …)
- A4 인쇄 PDF(문제+답)와 인쇄된 QR을 다시 스캔해 같은 시험지가 열리는지
사용: python3 tools/verify_g46_live.py [url] [out_dir]
"""
import json
import os
import sys
import urllib.request

import pymupdf
import zxingcpp
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
DEFAULT_URL = "https://jamsusim.github.io/math/"
OUT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "math-practice", "exam"))


def main():
    url = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_URL
    out = sys.argv[2] if len(sys.argv) > 2 else OUT
    os.makedirs(out, exist_ok=True)

    print("URL", url, "->", urllib.request.urlopen(url, timeout=30).getcode())
    sw = urllib.request.urlopen(url + "sw.js", timeout=30).read().decode("utf-8")
    print("SW:", [ln for ln in sw.splitlines() if "CACHE =" in ln][0].strip())

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))

        def fresh():
            page.goto(url, wait_until="networkidle")
            page.wait_for_timeout(700)
            page.evaluate("window.print = function(){}")
            page.get_by_role("button", name="심화·경시").click()
            page.wait_for_timeout(300)
            page.locator("#examGradeChips .chip", has_text="초4").first.click()
            page.wait_for_timeout(200)
            page.locator("#examMonthChips .chip", has_text="6월").first.click()
            page.wait_for_timeout(900)
            page.locator("#sheetArea").scroll_into_view_if_needed()
            page.wait_for_timeout(400)

        fresh()
        title = page.eval_on_selector(".paper-exam .ph-course", "e => e.textContent")
        note = page.eval_on_selector(".paper-exam .ph-sub", "e => e.textContent")
        meta = page.eval_on_selector("#sheetMeta", "e => e.textContent")
        n = page.eval_on_selector_all(".paper-exam .ex-prob", "els => els.length")
        figs = page.eval_on_selector_all(".paper-exam .ex-figs svg", "els => els.length")
        mc = page.eval_on_selector_all(".paper-exam .ex-choices", "els => els.length")
        short = page.eval_on_selector_all(".paper-exam .ex-line", "els => els.length")
        pts = page.eval_on_selector_all(".paper-exam .ex-pt", "els => els.map(e => e.textContent)")
        sheet_no = page.eval_on_selector(".ph-no b", "e => e.textContent")
        print("제목:", title.strip(), "|", note.strip())
        print(" ", meta.strip())
        print("  문항 %d · 그림 %d · 객관식 %d · 단답형 %d" % (n, figs, mc, short))
        print("  배점:", {}.fromkeys(pts).keys(), "합", sum(int(x.replace("점", "")) for x in pts))
        print("  문제번호:", sheet_no)
        page.screenshot(path=os.path.join(out, "g4-6-live-01.png"))
        page.evaluate("window.scrollBy(0, 900)")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(out, "g4-6-live-02.png"))
        page.evaluate("window.scrollBy(0, 1400)")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(out, "g4-6-live-03.png"))
        page.evaluate("window.scrollBy(0, 1400)")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(out, "g4-6-live-04.png"))
        page.evaluate("window.scrollBy(0, 1400)")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(out, "g4-6-live-05.png"))

        page.evaluate("window.scrollTo(0,0)")
        page.click("#btnAnswer")
        page.wait_for_timeout(700)
        items = page.eval_on_selector_all("#overlay .ex-keyitem", "els => els.length")
        key_title = page.eval_on_selector("#ovTitle", "e => e.textContent")
        print("  정답·해설:", key_title, "| 문항", items)
        page.screenshot(path=os.path.join(out, "g4-6-live-06-key.png"))
        page.evaluate("var b=document.getElementById('ovBody');b.scrollTop=b.scrollTop+900;"
                      "var o=document.getElementById('overlay');o.scrollTop=o.scrollTop+900;")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(out, "g4-6-live-07-key.png"))
        page.click("#ovClose")
        page.wait_for_timeout(300)

        # 인쇄 PDF + QR 되살리기
        page.evaluate("document.getElementById('btnPrintAns').click()")
        page.wait_for_timeout(700)
        pdf_path = os.path.join(out, "g4-6-live-print.pdf")
        page.emulate_media(media="print")
        page.pdf(path=pdf_path, format="A4", print_background=True,
                 margin={"top": "10mm", "bottom": "10mm", "left": "9mm", "right": "9mm"})
        page.emulate_media(media="screen")
        doc = pymupdf.open(pdf_path)
        found = None
        for pno in range(len(doc)):
            pix = doc[pno].get_pixmap(dpi=200)
            img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
            for r in zxingcpp.read_barcodes(img):
                if r.text:
                    found = r.text
                    break
            if found:
                break
        print("  PDF %d페이지 · QR: %s" % (len(doc), found))
        if found:
            page.goto(found, wait_until="networkidle")
            page.wait_for_timeout(1200)
            over = page.eval_on_selector_all("#overlay .ex-keyitem", "els => els.length")
            ttl = page.eval_on_selector("#ovTitle", "e => e.textContent")
            heads = page.eval_on_selector_all("#overlay .ex-kans", "els => els.slice(0,3).map(e => e.textContent)")
            print("  QR 로 연 화면:", ttl.strip(), "| 해설", over, "| 앞 3문항 답", heads)
            page.screenshot(path=os.path.join(out, "g4-6-live-08-qr.png"))
            opened_no = "?"
            try:
                page.click("#ovClose")
                page.wait_for_timeout(400)
                opened_no = page.eval_on_selector(".ph-no b", "e => e.textContent")
            except Exception:
                pass
            print("  QR 로 연 시험지 문제번호:", opened_no, "(인쇄본", sheet_no + ")")

        print("페이지 오류:", errors[:5] if errors else "없음")
        browser.close()


if __name__ == "__main__":
    main()
