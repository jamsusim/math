#!/usr/bin/env python3
"""배포된 사이트에서 심화·경시 화면을 실제로 열어 확인한다.

- 라이브 응답·탭·학년/월 선택, 25문항 렌더, 그림 SVG, 정답·해설 화면, 페이지 오류
- 390×844 모바일 스크린샷
- A4 인쇄 PDF(문제지·문제+답)와 인쇄된 QR 다시 스캔 → 같은 시험지가 열리는지
사용: python3 tools/verify_exam_live.py [url] [out_dir]
"""
import json
import os
import sys
import urllib.parse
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

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844},
                                  device_scale_factor=2, is_mobile=True, has_touch=True,
                                  locale="ko-KR")
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url, wait_until="networkidle")
        page.wait_for_timeout(600)
        page.evaluate("window.print = function(){}")

        page.get_by_role("button", name="심화·경시").click()
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(out, "live-01-panel.png"))

        def pick(grade, month, tag):
            page.locator("#examGradeChips .chip", has_text=grade).first.click()
            page.wait_for_timeout(200)
            page.locator("#examMonthChips .chip", has_text=month).first.click()
            page.wait_for_timeout(700)
            page.locator("#sheetArea").scroll_into_view_if_needed()
            page.wait_for_timeout(300)
            n = page.eval_on_selector_all(".paper-exam .ex-prob", "els => els.length")
            figs = page.eval_on_selector_all(".paper-exam .ex-figs svg", "els => els.length")
            mc = page.eval_on_selector_all(".paper-exam .ex-choices", "els => els.length")
            short = page.eval_on_selector_all(".paper-exam .ex-line", "els => els.length")
            title = page.eval_on_selector(".paper-exam .ph-course", "e => e.textContent")
            meta = page.eval_on_selector("#sheetMeta", "e => e.textContent")
            print("  %s: %s | 문항 %d | 그림 %d | 객관식 %d | 단답형 %d" % (tag, title, n, figs, mc, short))
            print("     ", meta)
            page.screenshot(path=os.path.join(out, "live-%s.png" % tag))
            return n, figs, mc, short

        pick("초4", "9월", "02-g4-9")
        page.click("#btnAnswer")
        page.wait_for_timeout(600)
        page.screenshot(path=os.path.join(out, "live-03-answers.png"))
        items = page.eval_on_selector_all(".ex-keyitem", "els => els.length")
        print("  정답·해설 문항:", items)
        page.click("#ovClose")
        page.wait_for_timeout(200)

        pick("초1", "3월", "04-g1-3")
        pick("초6", "12월", "05-g6-12")

        # ---- 인쇄 PDF + QR 확인 ----
        def pdf_and_qr(grade, month, name, primary):
            page.locator("#examGradeChips .chip", has_text=grade).first.click()
            page.wait_for_timeout(200)
            page.locator("#examMonthChips .chip", has_text=month).first.click()
            page.wait_for_timeout(600)
            page.evaluate("document.getElementById('%s').click()" % primary)
            page.wait_for_timeout(600)
            path = os.path.join(out, name)
            page.emulate_media(media="print")
            page.pdf(path=path, format="A4", print_background=True,
                     margin={"top": "10mm", "bottom": "10mm", "left": "9mm", "right": "9mm"})
            page.emulate_media(media="screen")
            doc = pymupdf.open(path)
            print("  PDF %s: %d페이지" % (name, len(doc)))
            found = None
            for pno in range(len(doc)):
                pix = doc[pno].get_pixmap(dpi=200)
                img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                res = zxingcpp.read_barcodes(img)
                for r in res:
                    if r.text:
                        found = r.text
                        break
                if found:
                    break
            print("  QR:", found)
            if found:
                page.goto(found, wait_until="networkidle")
                page.wait_for_timeout(800)
                over = page.eval_on_selector_all("#overlay .ex-keyitem", "els => els.length")
                ttl = page.eval_on_selector("#ovTitle", "e => e.textContent")
                print("  QR 로 연 화면:", ttl, "| 해설 문항", over)
                page.screenshot(path=os.path.join(out, "live-06-qr-open.png"))
                page.click("#ovClose")
                page.wait_for_timeout(300)
            return found

        pdf_and_qr("초4", "9월", "live-print-g4-9.pdf", "btnPrintAns")
        pdf_and_qr("초1", "12월", "live-print-g1-12.pdf", "btnPrint")

        if errors:
            print("페이지 오류:", errors[:5])
        else:
            print("페이지 오류 없음")
        browser.close()


if __name__ == "__main__":
    main()
