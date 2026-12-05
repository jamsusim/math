#!/usr/bin/env python3
"""10×10칸 '바로 풀기' 새 입력 방식(자동 넘김·⌫ 되돌아가기·미리보기 바)을 390px 폰 화면으로 확인한다.

1) 큰 칸(가로 5~6칸) 표와 상단·좌측 붙박이 머릿줄
2) 정답이면 바로(0초), 틀리면 0.4초 빨간 표시 후 다음 칸으로 자동 이동
3) ⌫ : 지금 칸이 비었을 때 방금 칸으로 돌아가 지우고 다시 입력
4) 키패드 바로 위 '지금 / 다음' 미리보기 바
5) 마지막 줄에서도 표·미리보기가 키패드에 가리지 않는지

사용: python3 tools/check_solve_peek.py [base_url] [out_dir] [파일이름 앞말]
      base_url 을 비우면 로컬(127.0.0.1:8766)에서 띄워 확인한다.
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "math-practice"))
PORT = 8766

LOG = []


def note(*a):
    line = " ".join(str(x) for x in a)
    LOG.append(line)
    print(line)


class ReusableServer(socketserver.TCPServer):
    allow_reuse_address = True


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(port):
    handler = functools.partial(QuietHandler, directory=ROOT)
    httpd = ReusableServer(("127.0.0.1", port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def run():
    main()
    with open(os.path.join(OUT, "%s-report.txt" % (sys.argv[3] if len(sys.argv) > 3 else "peek")),
              "w", encoding="utf-8") as f:
        f.write("\n".join(LOG) + "\n")


def main():
    base = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else ""
    out = sys.argv[2] if len(sys.argv) > 2 else OUT
    prefix = sys.argv[3] if len(sys.argv) > 3 else "peek"
    os.makedirs(out, exist_ok=True)
    if not base:
        serve(PORT)
        base = "http://127.0.0.1:%d/" % PORT
    url = base.rstrip("/") + "/"
    note("URL", url)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844},
                                  device_scale_factor=2, is_mobile=True, has_touch=True,
                                  locale="ko-KR")
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)

        def shot(name):
            page.screenshot(path=os.path.join(out, name))
            note("  shot", name)

        page.goto(url, wait_until="networkidle")
        page.wait_for_timeout(700)
        page.evaluate("window.print = function(){}")

        # ---------- 10×10칸 곱셈 → 바로 풀기 ----------
        page.get_by_role("button", name="영역별 연산").click()
        page.wait_for_timeout(300)
        page.locator("#areaChips .chip", has_text="10×10칸").first.click()
        page.wait_for_timeout(300)
        page.locator("#areaList .typerow").nth(2).click()
        page.wait_for_timeout(500)
        page.locator("#btnSolve").click()
        page.wait_for_timeout(400)
        shot("%s-01-ready.png" % prefix)
        page.locator('[data-act="start"]').click()
        page.wait_for_timeout(500)

        # ---------- 칸 크기·보이는 개수 ----------
        geo = page.evaluate("""() => {
          const wrap = document.querySelector('.sv-gridwrap');
          const td = wrap.querySelector('td[data-cell="0"]');
          const op = wrap.querySelector('th.op');
          const r = td.getBoundingClientRect(), w = wrap.getBoundingClientRect();
          const head = wrap.querySelector('thead');
          return {cell_w: r.width, cell_h: r.height, wrap_w: w.width, wrap_h: w.height,
                  head_h: head.getBoundingClientRect().height, op_w: op.getBoundingClientRect().width,
                  visible_cols: Math.round((w.width - op.getBoundingClientRect().width) / r.width * 100) / 100,
                  visible_rows: Math.round((w.height - head.getBoundingClientRect().height) / r.height * 100) / 100,
                  font: getComputedStyle(td).fontSize};
        }""")
        note("칸 크기:", json.dumps(geo, ensure_ascii=False))
        shot("%s-02-big-cells.png" % prefix)

        # 정답/다음 문제를 표 머리글에서 계산
        grid = page.evaluate("""() => {
          const g = document.querySelector('.sv-gridwrap .sv-grid');
          const op = g.querySelector('thead th.op').textContent.trim();
          const cols = [...g.querySelectorAll('thead th[data-hc]')].map(t => +t.textContent);
          const rows = [...g.querySelectorAll('tbody th[data-hr]')].map(t => +t.textContent);
          return {op, cols, rows};
        }""")
        note("표:", grid["op"], grid["cols"], grid["rows"])

        def answer(i):
            r, c = divmod(i, 10)
            a, b = grid["cols"][c], grid["rows"][r]
            return a + b if grid["op"] == "+" else (a - b if grid["op"] == "-" else a * b)

        def sel():
            return page.evaluate("document.querySelector('td.sel') ? +document.querySelector('td.sel').getAttribute('data-cell') : -1")

        def peek():
            return page.evaluate("""() => ({
              now: document.getElementById('svQ').textContent,
              typed: document.getElementById('svType').textContent,
              next: document.getElementById('svNext').textContent,
              next2: document.getElementById('svNext2').textContent})""")

        # ---------- 정답이면 0초에 자동 넘김 ----------
        note("미리보기(칸0):", json.dumps(peek(), ensure_ascii=False))
        page.click('[data-key="%s"]' % str(answer(0))[0])
        if len(str(answer(0))) > 1:
            page.click('[data-key="%s"]' % str(answer(0))[1])
        page.wait_for_timeout(450)
        note("정답 입력 뒤 선택 칸:", sel(), "(기대 1)")
        note("미리보기(칸1):", json.dumps(peek(), ensure_ascii=False))

        # 몇 칸 더 연속 입력 (칸을 누르지 않고 키패드만)
        for i in range(1, 9):
            for d in str(answer(i)):
                page.click('[data-key="%s"]' % d)
            page.wait_for_timeout(60)
        page.wait_for_timeout(500)
        note("8칸 연속 입력 뒤 선택 칸:", sel(), "(기대 9)")
        shot("%s-03-auto-advance.png" % prefix)

        # ---------- 틀리면 0.4초 빨갛게 → 넘어감 ----------
        i = sel()
        wrong = answer(i) + 1 if answer(i) < 98 else answer(i) - 1
        for d in str(wrong):
            page.click('[data-key="%s"]' % d)
        page.wait_for_timeout(120)
        red = page.evaluate("!!document.querySelector('td.flash-no')")
        note("오답 직후 red class:", red, "/ 선택 칸:", sel(), "(기대 그대로", i, ")")
        shot("%s-04-wrong-flash.png" % prefix)
        page.wait_for_timeout(900)
        note("0.9초 뒤 선택 칸:", sel(), "(기대", i + 1, ")", "/ red 남음:",
             page.evaluate("!!document.querySelector('td.flash-no')"))

        # ---------- ⌫ : 지금 칸이 비면 방금 칸으로 돌아가 지우기 ----------
        before = sel()
        page.click('[data-key="del"]')
        page.wait_for_timeout(700)
        note("빈 칸에서 ⌫ → 선택 칸:", sel(), "(기대", before - 1, ") / 그 칸 값:",
             repr(page.evaluate("document.querySelector('td.sel').textContent")))
        shot("%s-05-backspace-back.png" % prefix)
        # 지운 칸에 다시 정답 입력
        for d in str(answer(before - 1)):
            page.click('[data-key="%s"]' % d)
        page.wait_for_timeout(600)
        note("다시 입력 뒤 선택 칸:", sel(), "(기대", before, ")")

        # ---------- 머릿줄 붙박이: 아래·오른쪽으로 스크롤 ----------
        page.evaluate("""() => {
          const w = document.querySelector('.sv-gridwrap');
          w.scrollTop = w.scrollHeight; w.scrollLeft = w.scrollWidth;
        }""")
        page.wait_for_timeout(500)
        sticky = page.evaluate("""() => {
          const wrapEl = document.querySelector('.sv-gridwrap');
          const w = wrapEl.getBoundingClientRect();
          const th = wrapEl.querySelector('thead th[data-hc="3"]').getBoundingClientRect();
          const rh = wrapEl.querySelector('tbody th[data-hr="9"]').getBoundingClientRect();
          const op = wrapEl.querySelector('th.op').getBoundingClientRect();
          return {head_top_gap: Math.round(th.top - w.top), head_visible: th.bottom > w.top && th.top < w.bottom,
                  rowhead_left_gap: Math.round(rh.left - w.left), op_in_corner: Math.round(op.top - w.top) + '/' + Math.round(op.left - w.left)};
        }""")
        note("붙박이 머릿줄:", json.dumps(sticky, ensure_ascii=False))
        shot("%s-06-sticky.png" % prefix)

        # ---------- 마지막 줄(99번) 확인 ----------
        page.click('[data-cell="99"]')
        page.wait_for_timeout(600)
        last = page.evaluate("""() => {
          const td = document.querySelector('td[data-cell="99"]').getBoundingClientRect();
          const w = document.querySelector('.sv-gridwrap').getBoundingClientRect();
          const peek = document.querySelector('.sv-peek').getBoundingClientRect();
          const pad = document.querySelector('.sv-pad').getBoundingClientRect();
          return {cell_in_view: td.top >= w.top - 1 && td.bottom <= w.bottom + 1,
                  cell_bottom_to_peek: Math.round(peek.top - td.bottom),
                  peek_bottom: Math.round(peek.bottom), pad_top: Math.round(pad.top),
                  pad_bottom: Math.round(pad.bottom), vh: window.innerHeight};
        }""")
        note("마지막 칸 위치:", json.dumps(last, ensure_ascii=False))
        note("미리보기(마지막 칸):", json.dumps(peek(), ensure_ascii=False))
        shot("%s-07-last-row.png" % prefix)

        # ---------- 남은 칸을 채워 자동 채점까지 ----------
        for _ in range(120):
            state = page.evaluate("""() => {
              const cells = [...document.querySelectorAll('td[data-cell]')];
              return {phase: Solver.phase(),
                      empties: cells.filter(t => !t.textContent).map(t => +t.getAttribute('data-cell'))};
            }""")
            if state["phase"] != "run" or not state["empties"]:
                break
            i = state["empties"][0]
            page.click('[data-cell="%d"]' % i)
            page.wait_for_timeout(40)
            for d in str(answer(i)):
                page.click('[data-key="%s"]' % d)
            page.wait_for_timeout(60)
        page.wait_for_timeout(1200)
        note("다 채운 뒤 단계:", page.evaluate("Solver.phase()"))
        shot("%s-08-result.png" % prefix)
        page.locator(".sv-reviewwrap").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        shot("%s-09-result-grid.png" % prefix)
        res = page.evaluate("""() => {
          const raw = localStorage.getItem('mathPractice.records.v2');
          const items = raw ? JSON.parse(raw).items.filter(r => r.kind === 'grid10') : [];
          return {count: items.length, last: items[items.length - 1] || null};
        }""")
        note("저장된 10×10 기록:", json.dumps(res, ensure_ascii=False))

        note("JS 오류:", errors if errors else "없음")

        # ---------- 작은 화면(360×640)에서도 깨지지 않는지 ----------
        small = browser.new_context(viewport={"width": 360, "height": 640},
                                    device_scale_factor=2, is_mobile=True, has_touch=True,
                                    locale="ko-KR")
        sp = small.new_page()
        sp.goto(url, wait_until="networkidle")
        sp.wait_for_timeout(600)
        sp.evaluate("window.print = function(){}")
        sp.get_by_role("button", name="영역별 연산").click()
        sp.wait_for_timeout(300)
        sp.locator("#areaChips .chip", has_text="10×10칸").first.click()
        sp.wait_for_timeout(300)
        sp.locator("#areaList .typerow").nth(0).click()
        sp.wait_for_timeout(500)
        sp.locator("#btnSolve").click()
        sp.wait_for_timeout(300)
        sp.locator('[data-act="start"]').click()
        sp.wait_for_timeout(800)
        sg = sp.evaluate("""() => {
          const wrap = document.querySelector('.sv-gridwrap').getBoundingClientRect();
          const peek = document.querySelector('.sv-peek').getBoundingClientRect();
          const pad = document.querySelector('.sv-pad').getBoundingClientRect();
          const td = document.querySelector('.sv-gridwrap td').getBoundingClientRect();
          return {wrap_h: Math.round(wrap.height), cell_w: td.width,
                  peek_bottom: Math.round(peek.bottom), pad_bottom: Math.round(pad.bottom),
                  vh: window.innerHeight, cols: Math.round((wrap.width - 38) / td.width * 100) / 100};
        }""")
        note("작은 화면(360×640):", json.dumps(sg, ensure_ascii=False))
        sp.screenshot(path=os.path.join(out, "%s-10-small-360x640.png" % prefix))
        note("  shot", "%s-10-small-360x640.png" % prefix)
        small.close()

        browser.close()

    note("저장 위치:", out)
    with open(os.path.join(out, "%s-report.txt" % prefix), "w", encoding="utf-8") as f:
        f.write("\n".join(LOG) + "\n")


if __name__ == "__main__":
    run()
