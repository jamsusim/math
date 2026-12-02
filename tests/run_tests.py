#!/usr/bin/env python3
"""문제 생성기 · QR 자동 테스트

- assets/generators.js 를 quickjs 로 실행해 모든 유형을 여러 시드로 생성하고,
  유형별 수학 조건(받아올림 횟수, 나머지 유무, 단위 변환, 시계 각도 …)을 확인한다.
- assets/qr.js 로 만든 QR 을 그림으로 그려 zxing-cpp 로 실제 디코딩되는지 확인한다.

사용: python3 tests/run_tests.py [-v]
"""
import json
import os
import random
import sys

import numpy as np
import quickjs
import zxingcpp
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))

FAILS = []
CHECKS = [0]


def check(cond, msg):
    CHECKS[0] += 1
    if not cond:
        FAILS.append(msg)


def load_ctx():
    ctx = quickjs.Context()
    for name in ("qr.js", "generators.js", "renderer.js"):
        src = open(os.path.join(ROOT, "assets", name), encoding="utf-8").read()
        src = src.replace("if (typeof module !== 'undefined') module.exports = QR;", "")
        src = src.replace("if (typeof module !== 'undefined') module.exports = MathGen;", "")
        src = src.replace("if (typeof module !== 'undefined') module.exports = Render;", "")
        ctx.eval(src)
    return ctx


def gen(ctx, type_id, sheet, count):
    js = "JSON.stringify(MathGen.generate(%s,%s,%d))" % (
        json.dumps(type_id), json.dumps(sheet), count)
    return json.loads(ctx.eval(js))


def menu_ids(ctx):
    return json.loads(ctx.eval("JSON.stringify(MathGen.menu.map(function(m){return m.id}))"))


def carries(a, b):
    da, db = str(a), str(b)
    n = max(len(da), len(db))
    c = cnt = 0
    for i in range(1, n + 1):
        x = (int(da[-i]) if i <= len(da) else 0) + (int(db[-i]) if i <= len(db) else 0) + c
        c = 1 if x >= 10 else 0
        if c:
            cnt += 1
    return cnt


def borrows(a, b):
    da, db = str(a), str(b)
    n = max(len(da), len(db))
    br = cnt = 0
    for i in range(1, n + 1):
        x = (int(da[-i]) if i <= len(da) else 0) - (int(db[-i]) if i <= len(db) else 0) - br
        if x < 0:
            br = 1
            cnt += 1
        else:
            br = 0
    return cnt


def ans_text(problem):
    out = []
    for t in problem["answer"]:
        if t["k"] == "t":
            out.append(t["v"])
        elif t["k"] == "f":
            out.append("%d/%d" % (t["n"], t["d"]))
        elif t["k"] == "mx":
            out.append("%d %d/%d" % (t["w"], t["n"], t["d"]))
        elif t["k"] in ("v", "dv", "tv"):
            out.append("")
    return " ".join(out)


def key_of(p):
    if "cols" in p:
        return json.dumps([p["cols"], p["rows"], p["op"]])
    return json.dumps(p.get("tokens"), ensure_ascii=False)


def problem_text(problem):
    out = []
    toks = problem.get("tokens") or ([{"k": "t", "v": "[%d×10칸]" % len(problem.get("rows", []))}] if "rows" in problem else [])
    for t in toks:
        if t["k"] == "t":
            out.append(t["v"])
        elif t["k"] == "f":
            out.append("%d/%d" % (t["n"], t["d"]))
        elif t["k"] == "mx":
            out.append("%d %d/%d" % (t["w"], t["n"], t["d"]))
        elif t["k"] == "b":
            out.append("_")
    return "".join(out)


# ---------------------------------------------------------------- 유형별 검사
def validate(type_id, sheet, problems):
    m = problems and problems[0].get("meta") or {}
    if not type_id.startswith("geo-angle-clock"):
        texts = [key_of(p) for p in problems]
        check(len(set(texts)) == len(texts), "%s: 문제가 중복됨 (%s)" % (type_id, sheet))
    else:
        times = [(p["meta"]["h"], p["meta"]["m"]) for p in problems]
        check(len(set(times)) >= 10, "%s: 같은 시각이 너무 많음 %s" % (type_id, times))

    for p in problems:
        s = problem_text(p)
        meta = p.get("meta") or {}
        for tok in (p.get("tokens") or []):
            if tok["k"] == "v":
                check(tok.get("ans") in (None, ""), "%s: 문제지에 세로셈 답이 찍힘 %r" % (type_id, s))
            elif tok["k"] == "tv":
                check(tok.get("res") in (None, ""), "%s: 문제지에 시간/들이 답이 찍힘 %r" % (type_id, s))
            elif tok["k"] == "dv":
                check(tok.get("q") in (None, ""), "%s: 문제지에 나눗셈 몫이 찍힘 %r" % (type_id, s))
        if meta:
            check(len(p.get("answer") or []) > 0, "%s: 정답 없음 %r" % (type_id, s))

        if "더하기" in s or True:
            pass

        # 사칙연산
        if meta.get("op") in ("+", "-") and "res" in meta:
            a, b, res = meta.get("a"), meta.get("b"), meta["res"]
            if isinstance(a, int) and isinstance(b, int):
                want = a + b if meta["op"] == "+" else a - b
                check(want == res, "%s: %s 계산이 틀림" % (type_id, s))
                if "carries" in meta and meta["op"] == "+":
                    check(meta["carries"] == carries(a, b), "%s: 받아올림 횟수 불일치 %s" % (type_id, s))
                if "borrows" in meta and meta["op"] == "-":
                    check(meta["borrows"] == borrows(a, b), "%s: 받아내림 횟수 불일치 %s" % (type_id, s))

        if "p" in meta and meta.get("a") is not None:
            a, b = meta["a"], meta["b"]
            check(a * b == meta["p"], "%s: 곱셈 결과 틀림 %s" % (type_id, s))

        if "n" in meta and "b" in meta and "q" in meta:
            n, b, q = meta["n"], meta["b"], meta["q"]
            r = meta.get("r", 0)
            check(b * q + r == n, "%s: 나눗셈 검산 실패 %s" % (type_id, s))
            check(0 <= r < b, "%s: 나머지 범위 오류 %s" % (type_id, s))

    # 유형별 세부 조건
    def all_meta(key):
        return [p["meta"].get(key) for p in problems]

    if type_id.startswith("m31a-add") or type_id.startswith("m31a-sub"):
        want = {"nocarry": 0, "carry1": 1, "carry2": 2, "noborrow": 0, "borrow1": 1, "borrow2": 2}
        key = type_id.split("-")[2]
        if key in want:
            field = "carries" if "add" in type_id else "borrows"
            for v in all_meta(field):
                check(v == want[key], "%s: 기대 %d회, 실제 %s" % (type_id, want[key], v))

    if type_id.startswith("m31d-mul"):
        for p in problems:
            meta = p["meta"]
            ones, tens = meta["a"] % 10, meta["a"] // 10
            b = meta["b"]
            c_ones = ones * b >= 10
            c_tens = tens * b + (ones * b) // 10 >= 10
            mode = type_id.split("-")[2]
            if mode == "none":
                check(not c_ones and not c_tens, "%s: 올림이 없어야 함 %r" % (type_id, problem_text(p)))
            elif mode == "ones":
                check(c_ones and not c_tens, "%s: 일의 자리 올림 조건 위반 %r" % (type_id, problem_text(p)))
            elif mode == "tens":
                check(c_tens and not c_ones, "%s: 십의 자리 올림 조건 위반 %r" % (type_id, problem_text(p)))
            elif mode == "both":
                check(c_ones and c_tens, "%s: 받아올림 조건 위반 %r" % (type_id, problem_text(p)))

    if "mul3x1" in type_id:
        is_carry = "carry-" in type_id and "nocarry" not in type_id
        for p in problems:
            a, b = p["meta"]["a"], p["meta"]["b"]
            ds = [int(c) for c in str(a)]
            c = 0
            has = False
            for i in range(len(ds) - 1, -1, -1):
                x = ds[i] * b + c
                c = x // 10
                if c > 0 and i > 0:
                    has = True
            if c > 0:
                has = True
            check(has == is_carry, "%s: 올림 유무 불일치 %r" % (type_id, problem_text(p)))

    if "div" in type_id and ("-norem" in type_id or "-rem" in type_id or "div-tens" in type_id):
        rem = "-rem" in type_id
        for p in problems:
            r = p["meta"].get("r", 0)
            if "-norem" in type_id or "div-tens" in type_id:
                check(r == 0, "%s: 나머지가 없어야 함 %r" % (type_id, problem_text(p)))
            elif rem:
                check(r > 0, "%s: 나머지가 있어야 함 %r" % (type_id, problem_text(p)))

    if "div2x1" in type_id or "2x1" in type_id:
        if "2x1-norem" in type_id or "2x1-rem" in type_id or "2x1-mix" in type_id:
            for p in problems:
                check(10 <= p["meta"]["n"] <= 99, "%s: 두 자리 수가 아님" % type_id)

    if "3x1" in type_id and "div" in type_id:
        for p in problems:
            check(100 <= p["meta"]["n"] <= 999, "%s: 세 자리 수가 아님 %r" % (type_id, problem_text(p)))

    if type_id.startswith("m31f-") or type_id.startswith("area-"):
        for p in problems:
            kind = p["meta"].get("kind")
            a = ans_text(p)
            if kind == "unitcount":
                check(a.strip() == str(p["meta"]["n"]), "%s: 단위분수 개수 정답 오류" % type_id)
            elif kind == "sameDenom":
                want = "<" if p["meta"]["a"] < p["meta"]["b"] else ">"
                check(a.strip() == want, "%s: 분수 비교 오류 %r" % (type_id, problem_text(p)))
            elif kind == "unitFraction":
                want = "<" if p["meta"]["a"] > p["meta"]["b"] else ">"
                check(a.strip() == want, "%s: 단위분수 비교 오류 %r" % (type_id, problem_text(p)))
            elif kind == "decimal":
                want = "<" if p["meta"]["a"] < p["meta"]["b"] else ">"
                check(a.strip() == want, "%s: 소수 비교 오류 %r" % (type_id, problem_text(p)))
            elif kind == "tenths":
                check(abs(float(a) - p["meta"]["k"] / 10) < 1e-9, "%s: 0.1 개수 정답 오류 %r" % (type_id, problem_text(p)))
            elif kind == "hundredths":
                check(abs(float(a) - p["meta"]["k"] / 100) < 1e-9, "%s: 0.01 개수 정답 오류" % type_id)

    if type_id == "m31e-cm-mm" or type_id == "m31e-m-km" or type_id == "m31e-min-sec":
        for p in problems:
            meta = p["meta"]
            k = meta.get("kind")
            vals = [t["v"] for t in p["answer"] if t["k"] == "t"]
            if k == "mm2cm":
                check(int(vals[0]) == meta["cm"] and int(vals[1]) == meta["mm"], "%s: mm→cm 오류" % type_id)
                check(meta["cm"] * 10 + meta["mm"] == int(problem_text(p).split("mm")[0]), "%s: 문제 값 오류" % type_id)
            elif k == "cm2mm":
                check(int(vals[0]) == meta["cm"] * 10 + meta["mm"], "%s: cm→mm 오류" % type_id)
            elif k == "km2m":
                check(int(vals[0]) == meta["km"] * 1000 + meta["m"], "%s: km→m 오류" % type_id)
            elif k == "m2km":
                check(int(vals[0]) == meta["total"] // 1000 and int(vals[1]) == meta["total"] % 1000, "%s: m→km 오류" % type_id)
            elif k == "sec2min":
                check(int(vals[0]) == meta["sec"] // 60 and int(vals[1]) == meta["sec"] % 60, "%s: 초→분초 오류" % type_id)
            elif k == "min2sec":
                check(int(vals[0]) == meta["min"] * 60 + meta["sec"], "%s: 분초→초 오류" % type_id)

    if "time-add" in type_id or "time-sub" in type_id:
        for p in problems:
            a, b, res = p["meta"]["a"], p["meta"]["b"], p["meta"]["res"]
            ta = a[0] * 3600 + a[1] * 60 + a[2]
            tb = b[0] * 3600 + b[1] * 60 + b[2]
            want = ta + tb if p["meta"]["op"] == "+" else ta - tb
            got = res[0] * 3600 + res[1] * 60 + res[2]
            check(want == got, "%s: 시간 계산 오류 %r" % (type_id, problem_text(p)))
            check(0 <= res[1] < 60 and 0 <= res[2] < 60, "%s: 분·초 범위 오류" % type_id)

    if type_id in ("m32e-vol-sum-h", "m32e-vol-sum-v", "m32e-weight-sum-h", "m32e-weight-sum-v"):
        for p in problems:
            meta = p["meta"]
            a, b = meta["a"], meta["b"]
            ta, tb = a[0] * 1000 + a[1], b[0] * 1000 + b[1]
            want = ta + tb if meta["op"] == "+" else ta - tb
            check(want == meta["total"] and want >= 0, "%s: 들이·무게 계산 오류 %r" % (type_id, problem_text(p)))
            ans = p["answer"][0]
            check(ans.get("res") == [want // 1000, want % 1000], "%s: 정답 행 오류 %r" % (type_id, problem_text(p)))

    if type_id == "m32d-improper":
        for p in problems:
            meta = p["meta"]
            if meta["kind"] == "toImproper":
                check(ans_text(p).strip() == "%d/%d" % (meta["w"] * meta["d"] + meta["n"], meta["d"]), "가분수 변환 오류")
            else:
                check(ans_text(p).strip() == "%d %d/%d" % (meta["w"], meta["n"], meta["d"]), "대분수 변환 오류")

    if type_id == "m32d-frac-of":
        for p in problems:
            check(int(ans_text(p).strip()) == p["meta"]["value"], "분수만큼 알아보기 오류 %r" % problem_text(p))

    if type_id == "m32d-frac-compare":
        for p in problems:
            meta = p["meta"]
            if meta.get("kind") == "sameDenom":
                want = "<" if meta["a"] < meta["b"] else ">"
            else:
                v1 = meta["w1"] + meta["n1"] / meta["d1"]
                v2 = meta["w2"] + meta["n2"] / meta["d2"]
                want = "<" if v1 < v2 else ">"
            check(ans_text(p).strip() == want, "분수 비교 오류 %r" % problem_text(p))

    if type_id == "m32b-div-check":
        for p in problems:
            meta = p["meta"]
            check(meta["b"] * meta["q"] + meta["r"] == meta["n"], "검산 문제 값 오류")
            check(ans_text(p).strip().startswith("%d … %d" % (meta["q"], meta["r"])), "검산 정답 오류")

    if type_id.startswith("geo-angle-clock"):
        classes = [p["meta"]["cls"] for p in problems]
        check(classes.count("예각") == 4, "시계: 예각이 4개가 아님 %s" % classes)
        check(classes.count("직각") == 4, "시계: 직각이 4개가 아님 %s" % classes)
        check(classes.count("둔각") == 4, "시계: 둔각이 4개가 아님 %s" % classes)
        for p in problems:
            meta = p["meta"]
            h, mi = meta["h"], meta["m"]
            hd = (h % 12) * 30 + mi * 0.5
            md = mi * 6
            d = abs(hd - md)
            d = 360 - d if d > 180 else d
            check(abs(d - meta["angle"]) < 1e-6, "시계: 각도 계산 오류 %d시 %d분" % (h, mi))
            if meta["cls"] == "직각":
                check(abs(d - 90) < 0.01, "시계: 직각인데 90도 아님")
            elif meta["cls"] == "예각":
                check(0 < d < 90, "시계: 예각인데 90도 이상")
            else:
                check(90 < d < 180, "시계: 둔각 범위 오류")
            check(mi % 5 == 0, "시계: 분이 5분 단위가 아님")

    if type_id.startswith("g10-"):
        for p in problems:
            grid = p if "cols" in p else p["tokens"][0]
            cols, rows, op = grid["cols"], grid["rows"], grid["op"]
            check(len(cols) == 10 and len(rows) == 10, "%s: 10×10 아님" % type_id)
            check(len(set(cols)) == 10 and len(set(rows)) == 10, "%s: 숫자가 중복됨" % type_id)
            if op == "+":
                check(sorted(cols) == list(range(10)) and sorted(rows) == list(range(10)), "덧셈 격자 숫자 오류")
            elif op == "-":
                check(all(10 <= c <= 19 for c in cols), "뺄셈 격자 열 오류")
            elif op == "×":
                check(sorted(cols) == list(range(10)) and sorted(rows) == list(range(10)), "곱셈 격자 숫자 오류")


# ---------------------------------------------------------------- QR 검사
def decode_qr(matrix, scale=6, quiet=4):
    n = len(matrix)
    img = np.ones(((n + 2 * quiet) * scale,) * 2, np.uint8) * 255
    for r, row in enumerate(matrix):
        for c, v in enumerate(row):
            if v:
                img[(r + quiet) * scale:(r + quiet + 1) * scale,
                    (c + quiet) * scale:(c + quiet + 1) * scale] = 0
    res = zxingcpp.read_barcode(Image.fromarray(img))
    return res.text if res else None


def test_qr(ctx):
    urls = []
    for tid in ["m31a-add-carry2-v", "g10-add", "diag-31-total", "geo-angle-clock",
                "m32e-vol-sum-v", "area-frac-count"]:
        for seq in (1, 12345, 99999):
            urls.append("https://jamsusim.github.io/math-practice/#ans=261202-%05d&type=%s&count=10" % (seq, tid))
    for u in urls:
        m = json.loads(ctx.eval("JSON.stringify(QR.encode(%s))" % json.dumps(u)))["modules"]
        got = decode_qr(m)
        check(got == u, "QR 디코딩 실패: %r -> %r" % (u, got))
    # 긴 URL / 짧은 URL
    for extra in ("a" * 60, "", "한글"):
        u = "https://jamsusim.github.io/math-practice/#ans=261202-00001&type=m31c-div-basic&count=10&x=" + extra
        m = json.loads(ctx.eval("JSON.stringify(QR.encode(%s))" % json.dumps(u)))["modules"]
        check(decode_qr(m) == u, "QR 디코딩 실패(변형): %r" % u)


# ---------------------------------------------------------------- 재현성
def test_determinism(ctx, ids, sheets):
    for tid in ids:
        a = ctx.eval("JSON.stringify(MathGen.generate(%s,'261202-29806',10))" % json.dumps(tid))
        b = ctx.eval("JSON.stringify(MathGen.generate(%s,'261202-29806',10))" % json.dumps(tid))
        check(a == b, "%s: 같은 시드에서 다른 문제가 나옴" % tid)
    # 문제 수가 늘어나도 앞부분은 그대로 (list 유형)
    for tid in ("m31a-add-carry1-h", "m32a-mul-2x2-h", "m31f-frac-count", "geo-angle-clock"):
        small = json.loads(ctx.eval("JSON.stringify(MathGen.generate(%s,'261202-29806',10))" % json.dumps(tid)))
        big = json.loads(ctx.eval("JSON.stringify(MathGen.generate(%s,'261202-29806',20))" % json.dumps(tid)))
        if tid.startswith("geo") or tid.startswith("g10"):
            continue
        check([json.dumps(p["tokens"], ensure_ascii=False) for p in small["problems"]] ==
              [json.dumps(p["tokens"], ensure_ascii=False) for p in big["problems"][:len(small["problems"])]],
              "%s: 문제 수를 늘리면 앞 문제가 바뀜" % tid)
    # 다른 시드는 다른 문제
    a = json.loads(ctx.eval("JSON.stringify(MathGen.generate('m31a-add-carry1-h','261202-29806',10))"))
    b = json.loads(ctx.eval("JSON.stringify(MathGen.generate('m31a-add-carry1-h','261203-29806',10))"))
    check(json.dumps(a["problems"], ensure_ascii=False) != json.dumps(b["problems"], ensure_ascii=False),
          "다른 문제번호인데 같은 문제가 나옴")


def test_render(ctx):
    sheet = json.loads(ctx.eval("JSON.stringify(MathGen.generate('diag-31-total','261202-29905',32))"))
    html = ctx.eval("Render.paperHTML(MathGen.generate('diag-31-total','261202-29905',32))")
    check("261202-29905" in html, "문제지에 문제번호가 없음")
    check("<svg" in html, "문제지에 QR 이 없음")
    check(html.count('class="prob"') == 32, "문제 개수만큼 그려지지 않음 (%d)" % html.count('class="prob"'))
    ans = ctx.eval("Render.paperHTML(MathGen.generate('diag-31-total','261202-29905',32),{answers:true})")
    check("정답지" in ans, "정답지 표시가 없음")
    check(ans.count('class="pans') >= 30, "정답이 그려지지 않음")
    # 세로셈 정답: 문제 + 정답이 한 번만 그려져야 한다
    v = ctx.eval("Render.paperHTML(MathGen.generate('m32a-mul-2x2-v','261202-22222',10),{answers:true})")
    check(v.count('class="vert') == 10, "세로셈 정답지에 같은 식이 두 번 그려짐 (%d)" % v.count('class="vert'))
    check("shift" in v, "부분곱 자리 밀기가 없음")


def main():
    verbose = "-v" in sys.argv
    ctx = load_ctx()
    ids = menu_ids(ctx)
    print("유형 %d개" % len(ids))

    rng = random.Random(20261202)
    seeds = ["261202-%05d" % rng.randrange(100000) for _ in range(30)]

    for tid in ids:
        meta = json.loads(ctx.eval("JSON.stringify((function(){var m=MathGen.byId[%s];return {fixed:m.fixedCount||0, def:m.defaultCount||0, kind:m.kind||'', gen:m.genId||''};})())" % json.dumps(tid)))
        count = meta["fixed"] or meta["def"] or 10
        for sheet in seeds:
            sheet_data = gen(ctx, tid, sheet, count)
            validate(tid, sheet, sheet_data["problems"])
        if verbose:
            print("  ok", tid, count)

    test_determinism(ctx, ids, seeds)
    test_qr(ctx)
    test_render(ctx)

    print("검사 %d개, 실패 %d개" % (CHECKS[0], len(FAILS)))
    if FAILS:
        for f in FAILS[:40]:
            print("  ✗", f)
        sys.exit(1)
    print("모든 검사 통과")


if __name__ == "__main__":
    main()
