#!/usr/bin/env python3
"""라이브(https://jamsusim.github.io/math/)에서 회차별 그래프·동기화 UI·기존 탭을 390px로 확인한다.

- sw.js 가 v10 인지, sync.js 가 서빙되는지
- 12/6 세 판 기록을 넣었을 때 그래프에 점 3개가 선으로 이어지는 화면
- ☁️ 기기 동기화 설정 화면
- 기존 기능(초4 12월 심화·경시 25문항, 진단테스트)이 그대로인지

사용: python3 tools/verify_rounds_live.py [base_url] [out_dir]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "math-practice"))
BASE = "https://jamsusim.github.io/math/"


def rec(day, ts, tid, total, correct, sec):
    sub = {"g10-add": "1) 10×10칸 (한 자리 수의 덧셈)", "g10-mul": "2) 10×10칸 곱셈"}[tid]
    return {"id": "r%s-%s" % (day.replace("-", ""), ts[-8:].replace(":", "")),
            "date": day, "ts": ts, "typeId": tid, "menuId": tid, "title": "초1~2 보충학습",
            "subtitle": sub, "kind": "grid10", "grade": "", "unit": "", "area": "10×10칸",
            "total": total, "correct": correct, "wrong": total - correct, "timeSec": sec,
            "sets": 1, "sheetNo": "", "op": {"g10-add": "+", "g10-mul": "×"}[tid]}


def sample():
    items = []
    for d, t, w in (("2026-11-28", 152, 5), ("2026-11-30", 146, 4), ("2026-12-02", 138, 4),
                    ("2026-12-04", 131, 3), ("2026-12-05", 126, 2)):
        items.append(rec(d, d + "T18:30:00", "g10-add", 100, 100 - w, t))
    items.append(rec("2026-12-06", "2026-12-06T18:10:00", "g10-add", 100, 96, 141))
    items.append(rec("2026-12-06", "2026-12-06T18:18:00", "g10-add", 100, 98, 128))
    items.append(rec("2026-12-06", "2026-12-06T18:26:00", "g10-add", 100, 99, 119))
    items.append(rec("2026-12-06", "2026-12-06T18:40:00", "g10-mul", 100, 94, 152))
    return items


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else BASE
    out = sys.argv[2] if len(sys.argv) > 2 else OUT
    os.makedirs(out, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        errors = []
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base, wait_until="networkidle")
        page.wait_for_timeout(800)
        page.evaluate("window.print = function(){}")

        sw = page.evaluate("() => fetch('sw.js', {cache:'no-store'}).then(r => r.text())")
        app_js = page.evaluate("() => fetch('assets/app.js', {cache:'no-store'}).then(r => r.text())")
        print("라이브 sw.js v11:", "math-practice-v11" in sw, "| app.js 새 버전:",
              "autocapitalize" in app_js, "| 동기화 UI:", "syncSettingsHTML" in app_js)
        js = page.evaluate("() => fetch('assets/sync.js', {cache:'no-store'}).then(r => r.text())")
        print("라이브 sync.js 서빙:", "math-practice-sync" in js, "| roundSeries:",
              "roundSeries" in page.evaluate("() => fetch('assets/records.js', {cache:'no-store'}).then(r => r.text())"))

        page.evaluate("v => localStorage.setItem('mathPractice.records.v2', JSON.stringify(v))",
                      {"v": 2, "items": sample()})
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(700)
        page.evaluate("window.print = function(){}")
        page.locator("#recordsBox").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(out, "live-rounds-00-box.png"))

        page.locator("#recOpenBtn").click()
        page.wait_for_timeout(600)
        info = page.evaluate("""() => {
          const s = document.querySelector('#recBody svg');
          return s ? {circles: s.querySelectorAll('circle').length,
                      lines: s.querySelectorAll('polyline').length,
                      xticks: [...s.querySelectorAll('.ch-xtick')].map(t => t.textContent),
                      daylines: s.querySelectorAll('.ch-dayline').length} : null;
        }""")
        print("라이브 그래프:", info)
        page.evaluate("() => { document.getElementById('recOverlay').scrollTop = 300; }")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(out, "live-rounds-01-chart.png"))

        page.evaluate("() => { document.getElementById('recOverlay').scrollTop = 0; }")
        page.locator("#syncBadge").click()
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(out, "live-rounds-02-sync-settings.png"))
        print("동기화 설정 요소:", page.evaluate(
            "() => ['syncUrl','syncPin','syncConnect','syncExport','syncImport'].filter(id => !!document.getElementById(id))"))
        page.locator("#recClose").click()
        page.wait_for_timeout(300)

        # 기존 기능: 초4 12월 심화·경시 25문항
        page.locator(".tab[data-tab='exam']").click()
        page.wait_for_timeout(400)
        page.locator("#examGradeChips .chip", has_text="초4").click()
        page.wait_for_timeout(300)
        page.locator("#examMonthChips .chip", has_text="12월").click()
        page.wait_for_timeout(700)
        exam = page.evaluate("""() => ({
          probs: document.querySelectorAll('#sheetArea .ex-prob').length,
          figures: document.querySelectorAll('#sheetArea svg').length,
          meta: (document.getElementById('sheetMeta')||{}).textContent||'',
          title: (document.querySelector('#sheetArea .paper-head')||{}).textContent||''
        })""")
        print("초4 12월 심화·경시:", exam)
        page.screenshot(path=os.path.join(out, "live-rounds-03-exam.png"))

        # 기존 기능: 진단테스트
        page.locator(".tab[data-tab='diag']").click()
        page.wait_for_timeout(400)
        page.locator("#diagList .typerow").first.click()
        page.wait_for_timeout(600)
        print("진단테스트 문항:", page.evaluate("() => document.querySelectorAll('#sheetArea .prob').length"))

        print("JS 오류:", errors if errors else "없음")
        browser.close()
    print("저장:", out)


if __name__ == "__main__":
    main()
