#!/usr/bin/env python3
"""화면 동작 점검: 유형 선택 → 문제 수/매수 바꾸기 → 답지 보기 → 답지 체크 저장 →
   기록 표시 → QR 탭 직접 입력 → 새로고침 후 기록 유지. 스크린샷도 남긴다."""
import functools
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "math-practice"))


class Server(socketserver.TCPServer):
    allow_reuse_address = True


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else None
    srv = None
    if not base:
        srv = Server(("127.0.0.1", 0),
                     functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        base = "http://127.0.0.1:%d/" % srv.server_address[1]

    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append("console " + m.text) if m.type == "error" else None)
        page.goto(base, wait_until="networkidle")
        page.evaluate("window.print = function(){}")

        # 1) 학년별 → 문제 수 20 으로 바꾸기
        page.get_by_role("button", name="학년별 연산").click()
        page.wait_for_timeout(200)
        page.locator("#gradeList .typerow").first.click()
        page.wait_for_timeout(300)
        page.select_option("#selCount", "20")
        page.wait_for_timeout(300)
        cnt = page.eval_on_selector_all("#sheetArea .prob", "els=>els.length")
        print("문제 수 20 →", cnt, "개", "OK" if cnt == 20 else "FAIL")
        page.select_option("#selPages", "2")
        page.wait_for_timeout(300)
        papers = page.eval_on_selector_all("#sheetArea .paper", "els=>els.length")
        nos = page.eval_on_selector_all("#sheetArea .ph-no b", "els=>els.map(e=>e.textContent)")
        print("인쇄 매수 2 →", papers, "장", nos)
        page.screenshot(path=os.path.join(OUT, "07-two-pages.png"))
        page.select_option("#selPages", "1")
        page.wait_for_timeout(200)

        # 2) 답지 보기 → 답지 체크 저장
        page.get_by_role("button", name="답지 보기").click()
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT, "08-answer-overlay.png"))
        page.locator("#ovGrade").click()
        page.wait_for_timeout(200)
        page.fill("#gfWrong", "3")
        page.fill("#gfMin", "2")
        page.fill("#gfSec", "15")
        page.screenshot(path=os.path.join(OUT, "09-grading.png"))
        page.locator("#gfSave").click()
        page.wait_for_timeout(400)
        page.locator("#ovClose").click()
        page.wait_for_timeout(300)

        # 3) 기록 표시 (맞은 17/20, 2분 15초로 저장되어야 한다)
        saved = page.evaluate("() => JSON.parse(localStorage.getItem('mathPractice.records.v2')).items.slice(-1)[0]")
        print("저장된 기록:", {k: saved[k] for k in ("total", "correct", "wrong", "timeSec", "date")})
        rec = page.eval_on_selector("#recordsBody", "e=>e.innerText")
        print("기록:", rec.replace("\n", " | ")[:140])
        page.evaluate("document.getElementById('recordsBox').scrollIntoView()")
        page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(OUT, "10-records.png"))

        # 4) '풀었음' 체크
        page.get_by_role("button", name="학년별 연산").click()
        page.wait_for_timeout(200)
        page.locator("#gradeList .typerow .chk").first.click()
        page.wait_for_timeout(300)
        solved = page.eval_on_selector_all(".solved-tag", "els=>els.length")
        print("풀었음 표시:", solved, "개")

        # 5) QR 탭 직접 입력
        page.get_by_role("button", name="QR 정답확인").click()
        page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(OUT, "11-qr-tab.png"))
        page.fill("#qrNo", "261202-29924")
        page.select_option("#qrType", "geo-angle-clock")
        page.select_option("#qrCount", "12")
        page.get_by_role("button", name="정답 보기").click()
        page.wait_for_timeout(500)
        title = page.eval_on_selector("#ovTitle", "e=>e.textContent")
        print("QR 직접 입력 →", title)
        page.screenshot(path=os.path.join(OUT, "12-qr-answer.png"))
        page.locator("#ovClose").click()

        # 6) 새로 고침 후 기록 유지
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(500)
        rec2 = page.eval_on_selector("#recordsBody", "e=>e.innerText")
        print("새로고침 후 기록 유지:", "OK" if saved["correct"] == 17 and "15%" in rec2 else "FAIL", rec2.replace("\n", " | ")[:100])

        # 7) 잘못된 문제번호
        page.get_by_role("button", name="QR 정답확인").click()
        page.fill("#qrNo", "123")
        page.get_by_role("button", name="정답 보기").click()
        page.wait_for_timeout(300)
        toast = page.eval_on_selector("#toast", "e=>e.textContent")
        print("잘못된 번호 안내:", toast)
        b.close()
    if srv:
        srv.shutdown()
    print("JS 오류:", errors[:5] if errors else "없음")


if __name__ == "__main__":
    main()
