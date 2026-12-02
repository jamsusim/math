#!/usr/bin/env python3
"""배포된 사이트를 실제로 열어 확인한다.

- 라이브 URL 응답 확인
- 390px 모바일 화면 스크린샷 (진단 목록, 초4 곱셈·나눗셈, 초4-2 소수 세로셈, 초5 혼합계산,
  초5-2 소수 곱셈, 어림하기, QR 정답 화면)
- A4 인쇄 PDF (문제지/정답지) + 인쇄된 QR 다시 스캔

사용: python3 tools/verify_live.py [url] [out_dir]
      기본값 url=https://jamsusim.github.io/math/  out=downloads/math-practice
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
OUT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "math-practice"))


def main():
    url = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_URL
    out = sys.argv[2] if len(sys.argv) > 2 else OUT
    os.makedirs(out, exist_ok=True)

    code = urllib.request.urlopen(url, timeout=30).getcode()
    print("URL", url, "->", code)
    if code != 200:
        sys.exit("라이브 페이지가 열리지 않습니다")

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

        def shot(name):
            page.screenshot(path=os.path.join(out, name))
            print("  shot", name)

        def sheet_info(tag):
            no = page.eval_on_selector("#sheetArea .ph-no b", "e => e.textContent")
            n = page.eval_on_selector_all("#sheetArea .prob", "els => els.length")
            meta = page.eval_on_selector("#sheetMeta", "e => e.textContent")
            print("  %s: %s | 문항 %d | %s" % (tag, no, n, meta))
            return no, n

        # ---------- 진단테스트 목록 ----------
        shot("live-01-diag.png")
        chips = page.eval_on_selector_all("#diagChips .chip", "els => els.map(e => e.textContent)")
        print("  진단 칩:", chips)

        # ---------- 초4-1 세자리 수 × 두자리 수 (세로셈) ----------
        page.get_by_role("button", name="학년별 연산").click()
        page.wait_for_timeout(250)
        page.locator("#gradeChips .chip", has_text="초4").first.click()
        page.wait_for_timeout(350)
        page.locator("#gradeList .typerow", has_text="2) 세자리 수 × 두자리 수").first.click()
        page.wait_for_timeout(500)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("live-02-grade41-mul2x2-vert.png")
        sheet_info("초4-1 곱셈")

        # ---------- 초4-1 나눗셈 (몫이 두자리) ----------
        page.locator("#gradeList .typerow", has_text="6) 세자리 수 ÷ 두자리 수").first.click()
        page.wait_for_timeout(500)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("live-03-grade41-div-vert.png")
        sheet_info("초4-1 나눗셈")

        # ---------- 초4-2 소수 두 자리 수의 덧셈 (세로셈) ----------
        page.select_option("#gradeSemi", "4-2")
        page.wait_for_timeout(400)
        page.select_option("#gradeUnit", "3. 소수의 덧셈과 뺄셈")
        page.wait_for_timeout(400)
        page.locator("#gradeList .typerow", has_text="6) 소수 두 자리 수의 덧셈").first.click()
        page.wait_for_timeout(500)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("live-04-grade42-dec-add-vert.png")
        dec_no, dec_cnt = sheet_info("초4-2 소수 덧셈")

        # ---------- 초5-1 혼합계산 ----------
        page.locator("#gradeChips .chip", has_text="초5").first.click()
        page.wait_for_timeout(350)
        page.select_option("#gradeSemi", "5-1")
        page.wait_for_timeout(350)
        page.select_option("#gradeUnit", "1. 자연수의 혼합계산")
        page.wait_for_timeout(350)
        page.locator("#gradeList .typerow", has_text="11)").first.click()
        page.wait_for_timeout(500)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("live-05-grade51-mix.png")
        sheet_info("초5-1 혼합계산")

        # ---------- 초5-2 소수 곱셈 ----------
        page.select_option("#gradeSemi", "5-2")
        page.wait_for_timeout(350)
        page.select_option("#gradeUnit", "4. 소수의 곱셈")
        page.wait_for_timeout(350)
        page.locator("#gradeList .typerow", has_text="7) (1 이상의 소수) × (1 이상의 소수)").first.click()
        page.wait_for_timeout(500)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("live-06-grade52-decmul-vert.png")
        sheet_info("초5-2 소수 곱셈")

        # ---------- 영역별 어림하기 ----------
        page.get_by_role("button", name="영역별 연산").click()
        page.wait_for_timeout(300)
        page.locator("#areaChips .chip", has_text="어림하기").first.click()
        page.wait_for_timeout(300)
        page.locator("#areaList .typerow").first.click()
        page.wait_for_timeout(500)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("live-07-area-round.png")
        sheet_info("영역별 어림하기")

        # ---------- 진단테스트 초5-1 전체 ----------
        page.get_by_role("button", name="진단테스트").click()
        page.wait_for_timeout(300)
        page.locator("#diagChips .chip", has_text="초5 1학기").first.click()
        page.wait_for_timeout(400)
        page.locator("#diagList .typerow", has_text="초5 1학기 전체").first.click()
        page.wait_for_timeout(600)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("live-08-diag51.png")
        diag_no, diag_cnt = sheet_info("초5-1 진단")

        # ---------- A4 인쇄 PDF + 인쇄물 QR ----------
        page.evaluate("document.getElementById('btnPrintAns').click()")
        page.wait_for_timeout(600)
        pdf_path = os.path.join(out, "live-print-diag51.pdf")
        page.emulate_media(media="print")
        page.pdf(path=pdf_path, format="A4", print_background=True,
                 margin={"top": "10mm", "bottom": "10mm", "left": "9mm", "right": "9mm"})
        page.emulate_media(media=None)

        doc = pymupdf.open(pdf_path)
        print("  PDF 쪽수:", doc.page_count)
        qr_text = None
        for i, pg in enumerate(doc):
            pix = pg.get_pixmap(dpi=250)
            res = zxingcpp.read_barcode(Image.frombytes("RGB", (pix.width, pix.height), pix.samples))
            print("  %d쪽 QR: %s" % (i + 1, res.text if res else "없음"))
            if res and i == 0:
                qr_text = res.text
        fragment = ""
        if qr_text:
            base = qr_text.split("#")[0].rstrip("/") + "/"
            print("  QR 주소가 배포 주소와 같은가:", base == url.rstrip("/") + "/")
            fragment = qr_text.split("#", 1)[1]

        # ---------- QR 정답 화면 ----------
        if fragment:
            page.goto(url + "#" + fragment, wait_until="networkidle")
            page.wait_for_timeout(800)
            shot("live-09-answer-from-qr.png")
            title = page.eval_on_selector("#ovTitle", "e => e.textContent")
            print("  QR 정답 화면:", title)

        # ---------- 초4-2 소수 덧셈 QR 정답 화면 ----------
        page.goto(url + "#ans=%s&type=m42c-dec-add2-v&count=10" % dec_no, wait_until="networkidle")
        page.wait_for_timeout(800)
        shot("live-10-answer-dec-add.png")

        print("  JS 오류:", errors if errors else "없음")
        browser.close()

    print("저장 위치:", out)


if __name__ == "__main__":
    main()
