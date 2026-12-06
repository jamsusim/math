#!/usr/bin/env python3
"""배포된 사이트에서 초6 3·6·9·12월 시험지를 실제로 열어 확인한다.

- 라이브 응답, sw 버전, 25문항·그림 수·객관식/단답형, 배점 합 110
- 390×844 모바일 스크린샷 (g6-live-01 … g6-live-12)
- 정답·해설 화면, A4 인쇄 PDF와 QR 되살리기(한 세트)
사용: python3 tools/verify_g6_live.py [url] [out_dir]
"""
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
    js = urllib.request.urlopen(url + "assets/exam-g6-think.js", timeout=60).read().decode("utf-8")
    print("exam-g6-think.js:", len(js), "바이트 ·", "g63fracDivReverse" in js and "g612finalPuzzle" in js)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))

        def fresh(month):
            page.goto(url, wait_until="networkidle")
            page.wait_for_timeout(900)
            page.evaluate("window.print = function(){}")
            page.get_by_role("button", name="심화·경시").click()
            page.wait_for_timeout(300)
            page.locator("#examGradeChips .chip", has_text="초6").first.click()
            page.wait_for_timeout(250)
            page.locator("#examMonthChips .chip", has_text=month + "월").first.click()
            page.wait_for_timeout(1000)
            page.locator("#sheetArea").scroll_into_view_if_needed()
            page.wait_for_timeout(400)

        shot = 1
        for month in ("3", "6", "9", "12"):
            fresh(month)
            title = page.eval_on_selector(".paper-exam .ph-course", "e => e.textContent")
            note = page.eval_on_selector(".paper-exam .ph-sub", "e => e.textContent")
            meta = page.eval_on_selector("#sheetMeta", "e => e.textContent")
            n = page.eval_on_selector_all(".paper-exam:not(.paper-key) .ex-prob", "els => els.length")
            figs = page.eval_on_selector_all(".paper-exam:not(.paper-key) .ex-figs svg", "els => els.length")
            mc = page.eval_on_selector_all(".paper-exam:not(.paper-key) .ex-choices", "els => els.length")
            short = page.eval_on_selector_all(".paper-exam:not(.paper-key) .ex-line", "els => els.length")
            pts = page.eval_on_selector_all(".paper-exam:not(.paper-key) .ex-pt",
                                            "els => els.map(e => e.textContent)")
            total = sum(int(x.replace("점", "")) for x in pts)
            sheet_no = page.eval_on_selector(".ph-no b", "e => e.textContent")
            print("초6", month, "월:", title.strip(), "|", note.strip())
            print("  ", meta.strip())
            print("   문항 %d · 그림 %d · 객관식 %d · 단답형 %d · 배점합 %d · 문제번호 %s"
                  % (n, figs, mc, short, total, sheet_no))
            page.screenshot(path=os.path.join(out, "g6-live-%02d.png" % shot))
            shot += 1
            page.evaluate("window.scrollBy(0, 1500)")
            page.wait_for_timeout(250)
            page.screenshot(path=os.path.join(out, "g6-live-%02d.png" % shot))
            shot += 1

            page.evaluate("window.scrollTo(0,0)")
            page.click("#btnAnswer")
            page.wait_for_timeout(800)
            items = page.eval_on_selector_all("#overlay .ex-keyitem", "els => els.length")
            key_title = page.eval_on_selector("#ovTitle", "e => e.textContent")
            print("   정답·해설:", key_title.strip(), "| 문항", items)
            page.screenshot(path=os.path.join(out, "g6-live-%02d.png" % shot))
            shot += 1
            page.click("#ovClose")
            page.wait_for_timeout(250)

            if month == "12":
                page.evaluate("document.getElementById('btnPrintAns').click()")
                page.wait_for_timeout(800)
                pdf_path = os.path.join(out, "g6-live-print.pdf")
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
                print("   PDF %d페이지 · QR %s" % (len(doc), "찾음" if found else "없음"))
                if found:
                    page.goto(found, wait_until="networkidle")
                    page.wait_for_timeout(1500)
                    over = page.eval_on_selector_all("#overlay .ex-keyitem", "els => els.length")
                    ttl = page.eval_on_selector("#ovTitle", "e => e.textContent")
                    print("   QR 로 연 화면:", ttl.strip(), "| 해설 문항", over)
                    page.screenshot(path=os.path.join(out, "g6-live-%02d.png" % shot))
                    shot += 1

        print("페이지 오류:", errors[:5] if errors else "없음")
        browser.close()


if __name__ == "__main__":
    main()
