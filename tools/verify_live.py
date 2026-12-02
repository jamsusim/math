#!/usr/bin/env python3
"""배포된 사이트를 실제로 열어 확인한다.

- 라이브 URL 응답 확인
- 390px 모바일 화면 스크린샷 (연산 목록, 10×10칸, 시계, QR 정답 화면, 기록)
- A4 인쇄 PDF (문제지/정답지)
- 인쇄된 QR 을 다시 스캔해 주소가 라이브 주소인지 확인

사용: python3 tools/verify_live.py [url] [out_dir]
      기본값 url=https://jamsusim.github.io/math/  out=downloads/math-practice
"""
import os
import sys
import urllib.request

import numpy as np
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

    problems = 0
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

        def shot(name, full=False):
            path = os.path.join(out, name)
            page.screenshot(path=path, full_page=full)
            print("  shot", name)

        shot("live-01-diag.png")
        sheet_no = page.eval_on_selector("#sheetArea .ph-no b", "e => e.textContent")
        print("  문제번호:", sheet_no)
        problems = page.eval_on_selector_all("#sheetArea .prob", "els => els.length")
        print("  진단테스트 문항:", problems)

        # 학년별 연산 (세로셈) → 10×10칸 → 시계
        page.get_by_role("button", name="학년별 연산").click()
        page.select_option("#gradeSemi", "3-2")
        page.wait_for_timeout(300)
        page.locator("#gradeList .typerow").nth(2).click()
        page.wait_for_timeout(500)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("live-02-grade-vert.png")

        page.get_by_role("button", name="영역별 연산").click()
        page.wait_for_timeout(250)
        page.locator("#areaChips .chip", has_text="10×10칸").first.click()
        page.wait_for_timeout(250)
        page.locator("#areaList .typerow").first.click()
        page.wait_for_timeout(500)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("live-03-grid10.png")

        page.get_by_role("button", name="초등도형").click()
        page.wait_for_timeout(250)
        page.locator("#geoList .typerow").first.click()
        page.wait_for_timeout(500)
        page.locator("#sheetArea").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("live-04-clock.png")

        # 인쇄용 PDF (문제 + 답)
        page.evaluate("window.print = function(){}")
        page.evaluate("document.getElementById('btnPrintAns').click()")
        page.wait_for_timeout(500)
        pdf_path = os.path.join(out, "live-print-clock.pdf")
        page.emulate_media(media="print")
        page.pdf(path=pdf_path, format="A4", print_background=True,
                 margin={"top": "10mm", "bottom": "10mm", "left": "9mm", "right": "9mm"})
        page.emulate_media(media=None)

        # 인쇄물 QR 확인
        doc = pymupdf.open(pdf_path)
        print("  PDF 쪽수:", doc.page_count)
        for i, pg in enumerate(doc):
            pix = pg.get_pixmap(dpi=250)
            res = zxingcpp.read_barcode(Image.frombytes("RGB", (pix.width, pix.height), pix.samples))
            print("  %d쪽 QR: %s" % (i + 1, res.text if res else "없음"))
            if res and i == 0:
                qr_url = res.text
                base = qr_url.split("#")[0].rstrip("/") + "/"
                print("  QR 주소:", qr_url)
                print("  QR 주소가 배포 주소와 같은가:", base == url.rstrip("/") + "/")
                fragment = qr_url.split("#", 1)[1]

        # QR 정답 화면 (인쇄물 QR 이 가리키는 그 주소로 접속)
        page.goto(url + "#" + fragment, wait_until="networkidle")
        page.wait_for_timeout(700)
        shot("live-05-answer.png")
        title = page.eval_on_selector("#ovTitle", "e => e.textContent")
        print("  정답 화면:", title)

        # 답지 체크 화면 (진단테스트 정답지에서만 보이는 버튼)
        try:
            if page.is_visible("#ovGrade"):
                page.locator("#ovGrade").click()
                page.wait_for_timeout(300)
                shot("live-06-grading.png")
            page.locator("#ovClose").click(timeout=5000)
        except Exception as e:
            print("  (정답 화면 닫기 생략:", str(e)[:80], ")")
        page.wait_for_timeout(300)
        print("  JS 오류:", errors if errors else "없음")
        browser.close()

    print("저장 위치:", out)


if __name__ == "__main__":
    main()
