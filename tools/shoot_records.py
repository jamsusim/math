#!/usr/bin/env python3
"""기록·그래프 화면을 390px 폰 화면으로 확인한다(localhost 또는 배포 주소).

- v1(예전) 기록만 넣어도 화면이 열리는지(자동 변환) 확인
- 샘플 기록을 넣고 10×10칸 2분 목표 그래프·연산 오답률 화면·답지 체크 입력폼 스크린샷
- 기록표 인쇄 PDF

사용: python3 tools/shoot_records.py [base_url] [out_dir] [파일이름 앞말]
"""
import datetime
import functools
import http.server
import json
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


META = {
    "g10-add": ("초1~2 보충학습", "1) 10×10칸 (한 자리 수의 덧셈)", "grid10", "", ""),
    "g10-sub20": ("초1~2 보충학습", "1) 10×10칸 (20 미만 수의 뺄셈)", "grid10", "", ""),
    "g10-mul": ("초1~2 보충학습", "2) 10×10칸 곱셈", "grid10", "", ""),
    "m51a-mix12": ("초5-1 1. 자연수의 혼합계산", "12) ( ), { }가 있는 식 (여섯 수 이상의 계산)", "list",
                   "5-1", "1. 자연수의 혼합계산"),
    "m42c-dec-add2-v": ("초4-2 3. 소수의 덧셈과 뺄셈", "6) 소수 두 자리 수의 덧셈 · 세로셈", "list",
                        "4-2", "3. 소수의 덧셈과 뺄셈"),
    "m32a-mul-2x2-v": ("초3-2 1. 곱셈", "6) 몇십몇 × 몇십몇 · 세로셈", "list", "3-2", "1. 곱셈"),
    "m31a-add-carry2-h": ("초3-1 1. 덧셈과 뺄셈", "세자리 수 + 세자리 수 (받아올림 2회) · 가로셈", "list",
                          "3-1", "1. 덧셈과 뺄셈"),
    "diag-31-total": ("초3-1 전체 진단테스트", "초등3학년 1학기 전체", "diag", "3-1", ""),
}


def rec(type_id, day, total, correct, time_sec=None, sets=1, sheet=None):
    title, subtitle, kind, grade, unit = META[type_id]
    r = {
        "id": "r%s-%s-%s" % (day.replace("-", ""), type_id, (sheet or "")[-3:] or "000"),
        "date": day,
        "ts": day + "T20:00:00",
        "typeId": type_id,
        "menuId": type_id,
        "title": title,
        "subtitle": subtitle,
        "kind": kind,
        "grade": grade,
        "unit": unit,
        "area": "10×10칸" if kind == "grid10" else "",
        "total": total,
        "correct": correct,
        "wrong": total - correct,
        "timeSec": time_sec,
        "sets": sets,
        "sheetNo": sheet or "",
    }
    return r


def sample_items():
    items = []
    add_days = ["2026-11-14", "2026-11-16", "2026-11-18", "2026-11-20", "2026-11-22",
                "2026-11-24", "2026-11-26", "2026-11-28", "2026-11-30", "2026-12-02"]
    add_times = [158, 151, 144, 139, 132, 128, 121, 116, 111, 107]
    add_wrong = [6, 5, 5, 4, 3, 3, 2, 2, 1, 1]
    for i, d in enumerate(add_days):
        items.append(rec("g10-add", d, 100, 100 - add_wrong[i], add_times[i], 1, "2611%02d-10%03d" % (i + 14, i)))

    sub_days = ["2026-11-18", "2026-11-20", "2026-11-22", "2026-11-24", "2026-11-26",
                "2026-11-28", "2026-11-30", "2026-12-02"]
    sub_times = [168, 160, 152, 146, 139, 133, 127, 122]
    sub_wrong = [7, 6, 5, 5, 4, 3, 3, 2]
    for i, d in enumerate(sub_days):
        items.append(rec("g10-sub20", d, 100, 100 - sub_wrong[i], sub_times[i], 1, "2611%02d-20%03d" % (i + 18, i)))

    mul_days = ["2026-11-18", "2026-11-20", "2026-11-22", "2026-11-25", "2026-11-27",
                "2026-11-29", "2026-12-01", "2026-12-02"]
    mul_times = [186, 178, 171, 163, 155, 149, 142, 136]
    mul_wrong = [9, 8, 7, 6, 6, 5, 4, 3]
    for i, d in enumerate(mul_days):
        items.append(rec("g10-mul", d, 100, 100 - mul_wrong[i], mul_times[i], 1, "2611%02d-30%03d" % (i + 18, i)))

    items += [
        rec("m51a-mix12", "2026-11-20", 12, 7, 430, 1, "261120-41001"),
        rec("m51a-mix12", "2026-11-27", 12, 8, 410, 1, "261127-41002"),
        rec("m51a-mix12", "2026-12-01", 12, 9, 395, 1, "261201-41003"),
        rec("m42c-dec-add2-v", "2026-11-22", 20, 17, 320, 1, "261122-42001"),
        rec("m42c-dec-add2-v", "2026-11-29", 20, 18, 305, 1, "261129-42002"),
        rec("m32a-mul-2x2-v", "2026-11-19", 20, 16, 340, 1, "261119-43001"),
        rec("m32a-mul-2x2-v", "2026-11-26", 20, 18, 315, 1, "261126-43002"),
        rec("m32a-mul-2x2-v", "2026-12-02", 20, 19, 298, 1, "261202-43003"),
        rec("m31a-add-carry2-h", "2026-11-24", 20, 19, 225, 1, "261124-44001"),
        rec("m31a-add-carry2-h", "2026-12-02", 20, 20, 205, 1, "261202-44002"),
        rec("diag-31-total", "2026-11-25", 32, 26, 1560, 1, "261125-45001"),
        rec("diag-31-total", "2026-12-02", 32, 29, 1410, 1, "261202-45002"),
    ]
    return items


V1_ONLY = [
    {"date": "2026-11-20", "title": "초3-2 1. 곱셈 · 6) 몇십몇 × 몇십몇 · 세로셈",
     "typeId": "m32a-mul-2x2-v", "sheetNo": "261120-00001", "correct": 18, "total": 20},
    {"date": "2026-11-21", "title": "초3-2 1. 곱셈 · 6) 몇십몇 × 몇십몇 · 세로셈",
     "typeId": "m32a-mul-2x2-v", "sheetNo": "261121-00002", "correct": 16, "total": 20},
]


def inject(page, key, payload):
    page.evaluate(
        "([k, v]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(v)); }",
        [key, payload])
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(500)


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else None
    out = sys.argv[2] if len(sys.argv) > 2 else OUT
    pre = sys.argv[3] if len(sys.argv) > 3 else ""

    def shot(name):
        page.screenshot(path=os.path.join(out, pre + name))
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
            pg.wait_for_timeout(400)
            pg.evaluate("window.print = function(){}")
            return pg

        # ---------- 1) v1 기록만 있어도 열리는가 ----------
        page = new_page()
        inject(page, "mathPractice.records.v1", V1_ONLY)
        page.locator("#recordsBox").scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        shot("rec-00-v1-migrated.png")
        v2 = page.evaluate("() => localStorage.getItem('mathPractice.records.v2')")
        items = json.loads(v2)["items"] if v2 else []
        print("v1 변환:", len(items), "건", items[0]["wrong"] if items else "-")
        page.close()

        # ---------- 2) 샘플 기록 넣고 화면 확인 ----------
        page = new_page()
        inject(page, "mathPractice.records.v2", {"v": 2, "items": sample_items()})
        page.locator("#recordsBox").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("rec-01-box.png")

        # 그래프(10×10칸)
        page.locator("#recOpenBtn").click()
        page.wait_for_timeout(500)
        shot("rec-02-grid-top.png")
        page.evaluate("() => { const b = document.getElementById('recOverlay'); b.scrollTop = 330; }")
        page.wait_for_timeout(300)
        shot("rec-03-grid-chart.png")
        page.evaluate("() => { const b = document.getElementById('recOverlay'); b.scrollTop = 760; }")
        page.wait_for_timeout(300)
        shot("rec-04-grid-table.png")

        # 곱셈만 보기
        page.locator("#recBody [data-op='×']").click()
        page.wait_for_timeout(300)
        page.evaluate("() => { const b = document.getElementById('recOverlay'); b.scrollTop = 0; }")
        page.wait_for_timeout(200)
        shot("rec-05-grid-mul.png")
        page.locator("#recBody [data-op='all']").click()
        page.wait_for_timeout(200)

        # 연산·진단
        page.locator("#recBody [data-seg='calc']").click()
        page.wait_for_timeout(400)
        shot("rec-06-calc-top.png")
        page.evaluate("() => { const b = document.getElementById('recOverlay'); b.scrollTop = 620; }")
        page.wait_for_timeout(300)
        shot("rec-07-calc-weak.png")

        # 단원 하나 고르기
        page.evaluate("() => { const b = document.getElementById('recOverlay'); b.scrollTop = 0; }")
        opts = page.eval_on_selector("#recTypeSel", "e => [...e.options].map(o => o.value)")
        sel = "m51a-mix12" if "m51a-mix12" in opts else (opts[1] if len(opts) > 1 else "all")
        page.select_option("#recTypeSel", sel)
        page.wait_for_timeout(400)
        shot("rec-08-calc-one.png")
        print("단원 옵션:", opts)

        # 다시 뽑기 → 그 유형 문제지가 나오는지
        page.evaluate("() => { const b = document.getElementById('recOverlay'); b.scrollTop = 620; }")
        page.wait_for_timeout(200)
        page.locator("#recBody [data-repick]").first.click()
        page.wait_for_timeout(700)
        open_after = page.eval_on_selector("#recOverlay", "e => e.classList.contains('on')")
        meta = page.eval_on_selector("#sheetMeta", "e => e.textContent")
        print("다시 뽑기 후:", meta, "| 기록창 열림:", open_after)
        shot("rec-09-repick.png")

        # ---------- 3) 10×10칸 답지 체크 입력폼 ----------
        page.get_by_role("button", name="영역별 연산").click()
        page.wait_for_timeout(200)
        page.locator("#areaChips .chip", has_text="10×10칸").first.click()
        page.wait_for_timeout(200)
        page.locator(".typerow", has_text="한 자리 수의 덧셈").first.click()
        page.wait_for_timeout(400)
        page.evaluate("() => { window.print = function(){}; }")
        page.locator("#btnAnswer").click()
        page.wait_for_timeout(400)
        page.locator("#ovGrade").click()
        page.wait_for_timeout(300)
        page.fill("#gfWrong", "2")
        page.fill("#gfMin", "1")
        page.fill("#gfSec", "48")
        page.wait_for_timeout(200)
        shot("rec-10-grade-form.png")
        page.locator("#gfSave").click()
        page.wait_for_timeout(500)
        shot("rec-11-grade-saved.png")
        page.locator("#ovClose").click()
        page.wait_for_timeout(300)
        page.locator("#recordsBox").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("rec-12-box-after.png")
        last = page.evaluate("() => JSON.parse(localStorage.getItem('mathPractice.records.v2')).items.slice(-1)[0]")
        print("방금 저장:", {k: last[k] for k in ("date", "kind", "total", "correct", "timeSec", "sets", "targetSec")})

        # ---------- 3-1) 기록에서 그 문제지 정답 다시 열기 ----------
        page.locator("#recordsBody [data-rec-answer]").first.click()
        page.wait_for_timeout(600)
        print("기록에서 정답 열기:", page.eval_on_selector("#ovTitle", "e => e.textContent"))
        page.screenshot(path=os.path.join(out, pre + "rec-13-record-answer.png"))
        page.locator("#ovClose").click()
        page.wait_for_timeout(300)

        # ---------- 4) 기록표 인쇄 PDF ----------
        page.locator("#recPrintBtn").click()
        page.wait_for_timeout(500)
        page.emulate_media(media="print")
        page.pdf(path=os.path.join(out, pre + "rec-print-records.pdf"), format="A4", print_background=True,
                 margin={"top": "10mm", "bottom": "10mm", "left": "9mm", "right": "9mm"})
        page.emulate_media(media=None)

        print("JS 오류:", errors if errors else "없음")
        browser.close()
    if local:
        local.shutdown()
    print("저장:", out)


if __name__ == "__main__":
    main()
