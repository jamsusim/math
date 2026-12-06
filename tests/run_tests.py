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
import re
import sys
from fractions import Fraction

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
    for name in ("qr.js", "generators.js", "renderer.js", "figures.js", "exam-core.js",
                 "exam-low.js", "exam-high.js", "exam-g4-think.js", "exam-g4-6.js", "exam-g5-think.js", "exam-g6-think.js", "exam-sets.js",
                 "records.js", "sync.js", "solve.js"):
        src = open(os.path.join(ROOT, "assets", name), encoding="utf-8").read()
        for mod in ("QR", "MathGen", "Render", "Records", "Sync", "Solve", "Fig", "Exam"):
            src = src.replace("if (typeof module !== 'undefined') module.exports = %s;" % mod, "")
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
        elif t["k"] == "g":
            out.append("".join(problem_text({"tokens": t["in"]})))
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
            elif tok["k"] == "vd":
                check(tok.get("ans") in (None, ""), "%s: 문제지에 소수 세로셈 답이 찍힘 %r" % (type_id, s))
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

    for p in problems:
        validate_45(type_id, p)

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

    if type_id.startswith("m32b-div-") and ("-norem" in type_id or "-rem" in type_id or "div-tens" in type_id):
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


# ---------------------------------------------------------------- 초4·초5 검사
def _fmt_keep(iv, k):
    s = str(iv)
    while len(s) <= k:
        s = "0" + s
    return s if k <= 0 else s[:-k] + "." + s[-k:]


def _fmt_dec(iv, places):
    s = _fmt_keep(iv, places)
    if places > 0:
        s = s.rstrip("0").rstrip(".")
    return s


def _tok_text(p):
    out = []
    for t in p.get("tokens") or []:
        k = t["k"]
        if k == "t":
            out.append(t["v"])
        elif k == "f":
            out.append("%d/%d" % (t["n"], t["d"]))
        elif k == "mx":
            out.append("%d %d/%d" % (t["w"], t["n"], t["d"]))
        elif k == "b":
            out.append("__")
        elif k in ("v", "vd"):
            out.append("[%s %s %s]" % (t["a"], t["op"], t["b"]))
        elif k == "dv":
            out.append("[%s)%s]" % (t["d"], t["n"]))
        elif k == "br":
            out.append(" / ")
    return "".join(out)


def _ans_text(p):
    out = []
    for t in p.get("answer") or []:
        k = t["k"]
        if k == "t":
            out.append(t["v"])
        elif k == "f":
            out.append("%d/%d" % (t["n"], t["d"]))
        elif k == "mx":
            out.append("%d %d/%d" % (t["w"], t["n"], t["d"]))
        elif k in ("v", "vd") and t.get("ans") is not None:
            out.append(t["ans"])
    return "".join(out).strip()


def _ans_value(p):
    for t in p.get("answer") or []:
        if t["k"] == "f":
            return Fraction(t["n"], t["d"])
        if t["k"] == "mx":
            return Fraction(t["w"]) + Fraction(t["n"], t["d"])
        if t["k"] in ("v", "vd") and t.get("ans") is not None:
            return Fraction(t["ans"])
    s = _ans_text(p)
    if not re.match(r"^-?[\d.]+$", s):
        return None
    return Fraction(s)


def _ans_numden(p):
    for t in p.get("answer") or []:
        if t["k"] == "f":
            return (t["n"], t["d"])
        if t["k"] == "mx":
            return (t["w"] * t["d"] + t["n"], t["d"])
    return None


def _eval_ast(a, path=""):
    if "v" in a:
        return a["v"]
    l = _eval_ast(a["l"], path + "L")
    r = _eval_ast(a["r"], path + "R")
    op = a["op"]
    if op == "+":
        return l + r
    if op == "-":
        check(l >= r, "혼합계산: 중간에 음수가 나옴 (%s)" % path)
        return l - r
    if op == "×":
        return l * r
    check(r != 0 and l % r == 0, "혼합계산: 나누어떨어지지 않음 (%s)" % path)
    return l // r


def _ast_numbers(a):
    if "v" in a:
        return [a["v"]]
    return _ast_numbers(a["l"]) + _ast_numbers(a["r"])


def _int_list(text):
    text = text.strip()
    if not text:
        return []
    return [int(x) for x in re.split(r"\s*,\s*", text)]


def validate_45(type_id, p):
    """초4·초5 유형의 수학적 정확성 검사 (meta 를 다시 계산해 확인)"""
    meta = p.get("meta") or {}
    kind = meta.get("kind")
    s = _tok_text(p)

    if kind in ("frac", "frac3") and not meta.get("noReduce"):
        # 5학년 문제에 나오는 분수는 기약분수로 적는다 (4학년은 약분을 배우지 않으므로 제외)
        for t in p.get("tokens") or []:
            if t["k"] == "f":
                check(_gcd(t["n"], t["d"]) == 1, "%s: 문제의 분수가 기약분수가 아님 %r" % (type_id, s))
            elif t["k"] == "mx":
                check(_gcd(t["n"], t["d"]) == 1, "%s: 문제의 대분수가 기약분수가 아님 %r" % (type_id, s))

    if kind == "frac":
        a = Fraction(meta["n1"], meta["d1"])
        b = Fraction(meta["n2"], meta["d2"])
        want = a + b if meta["op"] == "+" else (a - b if meta["op"] == "-" else a * b)
        got = _ans_value(p)
        check(got == want, "%s: 분수 계산 정답 오류 %r (%s vs %s)" % (type_id, s, got, want))
        check(want >= 0, "%s: 분수 계산 결과가 음수 %r" % (type_id, s))
        if meta.get("noReduce"):
            nd = _ans_numden(p)
            if nd and want.denominator != 1:
                check(nd[1] == meta["den"], "%s: 약분하지 않아야 하는데 분모가 %d %r" % (type_id, nd[1], s))
        else:
            nd = _ans_numden(p)
            if nd:
                g = 1
                x, y = nd
                while y:
                    g, x = y, x % y
                    y = x % g if g else 0
                check(Fraction(nd[0], nd[1]) == want, "%s: 분수 정답 값 오류 %r" % (type_id, s))
                num, den = nd
                check(_gcd(num, den) == 1, "%s: 기약분수가 아님 %r" % (type_id, s))

    if kind == "frac3":
        want = Fraction(meta["n1"], meta["d1"]) * Fraction(meta["n2"], meta["d2"]) * Fraction(meta["n3"], meta["d3"])
        check(_ans_value(p) == want, "%s: 세 분수 곱 정답 오류 %r (%s vs %s)" % (type_id, s, _ans_value(p), want))
        nd = _ans_numden(p)
        if nd:
            check(_gcd(nd[0], nd[1]) == 1, "%s: 기약분수가 아님 %r" % (type_id, s))

    if kind == "expr":
        want = _eval_ast(meta["ast"])
        check(want == meta["value"], "%s: 식 값과 계산이 다름 %r" % (type_id, s))
        check(_ans_value(p) == want, "%s: 식 정답 오류 %r" % (type_id, s))
        text = s.replace("=", " ").replace("×", "*").replace("÷", "//").replace("{", "(").replace("}", ")")
        try:
            got2 = eval(text, {"__builtins__": {}}, {})
        except Exception:
            got2 = None
        check(got2 == want, "%s: 인쇄된 식과 값이 다름 %r" % (type_id, s))
        nums = sorted(int(x) for x in re.findall(r"\d+", s))
        check(nums == sorted(_ast_numbers(meta["ast"])), "%s: 식의 수가 meta 와 다름 %r" % (type_id, s))
        check(s.count("(") == s.count(")") and s.count("{") == s.count("}"), "%s: 괄호 짝이 안 맞음 %r" % (type_id, s))

    if kind == "round":
        n, place, mode = meta["n"], meta["place"], meta["mode"]
        if mode == "ceil":
            want = -(-n // place) * place
        elif mode == "floor":
            want = (n // place) * place
        else:
            want = ((n + place // 2) // place) * place
        check(want == meta["value"], "%s: 어림한 값이 틀림 %r" % (type_id, s))
        check(_ans_text(p) == "{:,}".format(want), "%s: 어림 정답 표기 오류 %r (%s)" % (type_id, s, _ans_text(p)))

    if kind == "decround":
        iv, pl, k, mode = meta["iv"], meta["p"], meta["k"], meta["mode"]
        factor = 10 ** (pl - k)
        if mode == "ceil":
            q = -(-iv // factor)
        elif mode == "floor":
            q = iv // factor
        else:
            q = (iv + factor // 2) // factor
        check(q == meta["rv"], "%s: 소수 어림 값이 틀림 %r" % (type_id, s))
        check(_ans_text(p) == _fmt_keep(q, k), "%s: 소수 어림 정답 표기 오류 %r (%s)" % (type_id, s, _ans_text(p)))

    if kind == "dec":
        a = Fraction(meta["ai"], 10 ** meta["ap"])
        b = Fraction(meta["bi"], 10 ** meta["bp"])
        want = a + b if meta["op"] == "+" else (a - b if meta["op"] == "-" else a * b)
        check(want >= 0, "%s: 소수 계산 결과가 음수 %r" % (type_id, s))
        check(_ans_value(p) == want, "%s: 소수 계산 정답 오류 %r (%s vs %s)" % (type_id, s, _ans_value(p), want))
        check(_ans_text(p) == _fmt_dec(meta["ri"], meta["rp"]), "%s: 소수 정답 표기 오류 %r" % (type_id, s))
        if meta["op"] == "×":
            check(meta["rp"] <= 3, "%s: 소수 자리가 너무 많음 %r" % (type_id, s))

    if kind == "decshift":
        check(meta["a"] * meta["b"] == meta["p"], "%s: 곱셈 값 오류" % type_id)
        check(_ans_text(p) == _fmt_dec(meta["p"], meta["shift"]), "%s: 소수점 위치 정답 오류 %r" % (type_id, s))

    if kind == "rel":
        want = Fraction(meta["iv"], 10 ** meta["p"]) * Fraction(str(meta["mult"]))
        check(_ans_value(p) == want, "%s: 소수 사이의 관계 정답 오류 %r (%s vs %s)" % (type_id, s, _ans_value(p), want))

    if kind in ("divisors", "multiples", "cdiv", "cmul"):
        nums = _int_list(_ans_text(p))
        check(nums == sorted(nums), "%s: 작은 수부터가 아님 %r" % (type_id, s))
        check(nums, "%s: 답이 비어 있음 %r" % (type_id, s))
        if kind == "divisors":
            n = meta["n"]
            check(nums == [i for i in range(1, n + 1) if n % i == 0], "%s: 약수 목록 오류 %r" % (type_id, s))
        elif kind == "multiples":
            n, k = meta["n"], meta["k"]
            check(nums == [n * i for i in range(1, k + 1)], "%s: 배수 목록 오류 %r" % (type_id, s))
        elif kind == "cdiv":
            n1, n2 = meta["n1"], meta["n2"]
            g = _gcd(n1, n2)
            check(nums == [i for i in range(1, g + 1) if g % i == 0], "%s: 공약수 목록 오류 %r" % (type_id, s))
        else:
            a, b = meta["a"], meta["b"]
            l = a // _gcd(a, b) * b
            check(nums == [l * i for i in range(1, len(nums) + 1)], "%s: 공배수 목록 오류 %r" % (type_id, s))

    if kind == "gcd":
        check(_ans_value(p) == _gcd(meta["n1"], meta["n2"]), "%s: 최대공약수 오류 %r" % (type_id, s))
    if kind == "lcm":
        a, b = meta["a"], meta["b"]
        check(_ans_value(p) == a // _gcd(a, b) * b, "%s: 최소공배수 오류 %r" % (type_id, s))

    if kind == "equiv":
        fr = [Fraction(t["n"], t["d"]) for t in p["answer"] if t["k"] == "f"]
        want = Fraction(meta["n"], meta["d"])
        check(len(fr) == 3, "%s: 크기가 같은 분수가 3개가 아님 %r" % (type_id, s))
        check(all(f == want for f in fr), "%s: 크기가 같은 분수 오류 %r" % (type_id, s))

    if kind == "reduce":
        nd = _ans_numden(p)
        want = Fraction(meta["n"], meta["d"])
        check(_ans_value(p) == want, "%s: 약분 값 오류 %r" % (type_id, s))
        check(nd and _gcd(nd[0], nd[1]) == 1, "%s: 기약분수가 아님 %r" % (type_id, s))
        check(want.denominator != meta["d"], "%s: 약분이 되지 않는 분수 %r" % (type_id, s))

    if kind == "cdenom":
        fr = [Fraction(t["n"], t["d"]) for t in p["answer"] if t["k"] == "f"]
        dns = [t["d"] for t in p["answer"] if t["k"] == "f"]
        check(len(fr) == 2, "%s: 통분 답이 두 개가 아님 %r" % (type_id, s))
        check(fr[0] == Fraction(meta["n1"], meta["d1"]) and fr[1] == Fraction(meta["n2"], meta["d2"]),
              "%s: 통분 값 오류 %r" % (type_id, s))
        check(all(d == meta["L"] for d in dns), "%s: 통분 분모가 최소공배수가 아님 %r" % (type_id, s))

    if kind == "fcmp":
        a = Fraction(meta["n1"], meta["d1"])
        b = Fraction(meta["n2"], meta["d2"])
        want = "<" if a < b else ">"
        check(_ans_text(p) == want, "%s: 분수 크기 비교 오류 %r" % (type_id, s))

    if kind == "dcmp":
        a = Fraction(meta["ai"], 10 ** meta["ap"])
        b = Fraction(meta["bi"], 10 ** meta["bp"])
        want = "<" if a < b else ">"
        check(_ans_text(p) == want, "%s: 소수 크기 비교 오류 %r" % (type_id, s))

    if kind == "fd":
        a = Fraction(meta["n"], meta["d"])
        b = Fraction(meta["di"], 10 ** meta["dp"])
        want = "=" if a == b else ("<" if a < b else ">")
        check(_ans_text(p) == want, "%s: 분수·소수 비교 오류 %r (f=%s d=%s)" % (type_id, s, a, b))

    if kind == "decRead":
        check(_ans_value(p) == Fraction(meta["value"], 100), "%s: 소수 알아보기 오류 %r" % (type_id, s))
    if kind == "decRead2":
        check(_ans_value(p) == meta["value"], "%s: 소수 자리 오류 %r" % (type_id, s))


def _gcd(a, b):
    a, b = abs(a), abs(b)
    while b:
        a, b = b, a % b
    return a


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
                "m32e-vol-sum-v", "area-frac-count", "diag-91-total", "m71c-simplify",
                "m81b-mixed", "diag-61-4"]:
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


# ---------------------------------------------------------------- 심화·경시 (초1~초6 × 3·6·9·12월)

def _frac_from_text(txt):
    txt = (txt or "").strip().split(" ")[0] if " " not in (txt or "").strip() else (txt or "").strip()
    try:
        if " " in txt:
            w, fr = txt.split(" ", 1)
            n, d = fr.split("/")
            return Fraction(int(w) * int(d) + int(n), int(d))
        if "/" in txt:
            n, d = txt.split("/")
            return Fraction(int(n), int(d))
        return Fraction(int(txt))
    except Exception:
        return None


def _ex_tok_text(t):
    if isinstance(t, str):
        return t
    if not t:
        return ""
    k = t.get("k")
    if k == "t":
        return t.get("v", "")
    if k == "f":
        return "%s/%s" % (t.get("n"), t.get("d"))
    if k == "mx":
        return "%s %s/%s" % (t.get("w"), t.get("n"), t.get("d"))
    if k == "b":
        return "_"
    if k == "svg" or t.get("svg"):
        return "(그림)"
    return ""


def _ex_parts_text(parts):
    if parts is None:
        return ""
    if isinstance(parts, str):
        return parts
    if not isinstance(parts, list):
        return "(그림)" if isinstance(parts, dict) and parts.get("svg") else str(parts)
    return "".join(_ex_tok_text(x) for x in parts)


def _ex_frac_str(fr):
    n, d = fr.numerator, fr.denominator
    if d == 1:
        return str(n)
    if n > d:
        return "%d %d/%d" % (n // d, n % d, d)
    return "%d/%d" % (n, d)


def _ex_answer_value(p):
    txt = p.get("ansText", "")
    if txt[:1] in "①②③④⑤":
        parts = txt.split(" ", 1)
        return parts[1] if len(parts) > 1 else txt[1:]
    return txt


def validate_exam(ctx, tid, sheet, data):
    probs = data["problems"]
    check(len(probs) == 25, "%s: 25문항이 아님 (%s, %d)" % (tid, sheet, len(probs)))
    pts = [p.get("points") for p in probs]
    check(pts[:5] == [3] * 5, "%s: 앞 5문항이 3점이 아님" % tid)
    check(pts[5:15] == [4] * 10, "%s: 6~15번이 4점이 아님" % tid)
    check(pts[15:20] == [5] * 5, "%s: 16~20번이 5점이 아님" % tid)
    check(pts[20:] == [6] * 5, "%s: 21~25번이 6점이 아님" % tid)
    check(sum(pts) == 110, "%s: 배점 합이 110이 아님 (%d)" % (tid, sum(pts)))
    check([p["n"] for p in probs] == list(range(1, 26)), "%s: 문항 번호가 1~25가 아님" % tid)

    kind_mc = sum(1 for p in probs if p["type"] == "mc")
    check(5 <= kind_mc <= 22, "%s: 객관식/단답형 비율이 이상함 (객 %d)" % (tid, kind_mc))

    keys = []
    for p in probs:
        stem = _ex_parts_text(p.get("stem"))
        check(stem.strip() != "", "%s %d번: 문제 문장이 없음" % (tid, p["n"]))
        for bad in ("[object", "undefined", "NaN"):
            check(bad not in stem, "%s %d번: 문제에 %s (%s)" % (tid, p["n"], bad, stem))
        check(p.get("expl"), "%s %d번: 풀이가 없음" % (tid, p["n"]))
        for bad in ("[object", "undefined", "NaN"):
            check(bad not in p["expl"], "%s %d번: 풀이에 %s" % (tid, p["n"], bad))
        check(p.get("ansText"), "%s %d번: 정답 표시가 없음" % (tid, p["n"]))

        # 그림(SVG) 검사
        for f in (p.get("figs") or []):
            svg = f.get("v", "")
            check(svg.startswith("<svg") and svg.count("<svg") == 1 and svg.rstrip().endswith("</svg>"),
                  "%s %d번: 그림 SVG 가 깨짐" % (tid, p["n"]))
            check("viewBox" in svg, "%s %d번: 그림에 viewBox 가 없음" % (tid, p["n"]))

        if p["type"] == "mc":
            ch = p.get("choices") or []
            check(len(ch) == 5, "%s %d번: 보기가 5개가 아님 (%d)" % (tid, p["n"], len(ch)))
            texts = [json.dumps(c, ensure_ascii=False, sort_keys=True) if isinstance(c, dict) else _ex_parts_text(c)
                     for c in ch]
            check(len(set(texts)) == 5, "%s %d번: 보기가 겹침 %s" % (tid, p["n"], texts))
            check(isinstance(p.get("ans"), int) and 0 <= p["ans"] < 5,
                  "%s %d번: 정답 번호가 이상함" % (tid, p["n"]))
            right = _ex_parts_text(ch[p["ans"]]) if not isinstance(ch[p["ans"]], dict) else "(그림)"
            check(_ex_answer_value(p) == right, "%s %d번: 정답 표시와 고른 보기가 다름 (%r/%r)"
                  % (tid, p["n"], _ex_answer_value(p), right))
        else:
            check(p.get("answer"), "%s %d번: 단답형 정답이 없음" % (tid, p["n"]))
            check(_ex_answer_value(p).strip() != "", "%s %d번: 단답형 정답 글자가 없음" % (tid, p["n"]))

        keys.append(stem + "|" + json.dumps(p.get("figs"), ensure_ascii=False))
        meta = p.get("meta") or {}

        # 분수 계산 검산
        if meta.get("op") in ("fracAdd", "fracSub", "natFrac") and meta.get("a"):
            a = Fraction(meta["a"][0], meta["a"][1])
            b = Fraction(meta["b"][0], meta["b"][1])
            want = a + b if meta["op"] == "fracAdd" else a - b
            got = _frac_from_text(_ex_answer_value(p))
            check(got is not None and got == want,
                  "%s %d번: 분수 계산이 틀림 (기대 %s, 표시 %s)" % (tid, p["n"], _ex_frac_str(want), _ex_answer_value(p)))

        # 소수 계산 검산
        if meta.get("op") in ("decAdd", "decSub") and meta.get("a") is not None:
            a = Fraction(str(meta["a"]))
            b = Fraction(str(meta["b"]))
            want = a + b if meta["op"] == "decAdd" else a - b
            got = Fraction(_ex_answer_value(p).split(" ")[0])
            check(got == want, "%s %d번: 소수 계산이 틀림 (기대 %s, 표시 %s)" % (tid, p["n"], want, got))

        # 숫자 답 검산 (meta.num)
        if isinstance(meta.get("num"), (int, float)):
            val = meta["num"]
            shown = _ex_answer_value(p).split(" ")[0]
            ok = False
            try:
                ok = Fraction(shown) == Fraction(str(val))
            except Exception:
                ok = str(val) in shown
            check(ok, "%s %d번: 숫자 정답이 meta 와 다름 (%s vs %s)" % (tid, p["n"], shown, val))

    check(len(set(keys)) >= 20, "%s: 같은 문제가 너무 많음 (%d/25)" % (tid, len(set(keys))))

    # 화면 그리기
    html = ctx.eval("Render.paperHTML(MathGen.generate(%s,%s,25))" % (json.dumps(tid), json.dumps(sheet)))
    check(html.count('class="ex-prob ') == 25, "%s: 문제지에 25문항이 그려지지 않음 (%d)" % (tid, html.count('class="ex-prob ')))
    check("시험시간 60분" in html, "%s: 시험시간 표시가 없음" % tid)
    check(html.count("<svg") >= 1, "%s: QR/그림이 없음" % tid)
    check("초" in html and "심화·경시" in html, "%s: 학년·제목 표시가 없음" % tid)
    for bad in ("[object", "undefined", "NaN"):
        check(bad not in html, "%s: 문제지에 %s" % (tid, bad))
    key = ctx.eval("Render.examKeyHTML(MathGen.generate(%s,%s,25))" % (json.dumps(tid), json.dumps(sheet)))
    check(key.count('class="ex-keyitem"') == 25, "%s: 정답·해설지가 25문항이 아님" % tid)
    check("풀이" in key or "ex-kexpl" in key, "%s: 해설이 그려지지 않음" % tid)
    for bad in ("[object", "undefined", "NaN"):
        check(bad not in key, "%s: 정답지에 %s" % (tid, bad))


def test_exam_sets(ctx):
    ids = [i for i in menu_ids(ctx) if i.startswith("exam-")]
    check(len(ids) == 24, "심화·경시 세트가 24개가 아님 (%d)" % len(ids))
    sets = json.loads(ctx.eval("JSON.stringify(MathGen.examSets)"))
    check(len(sets) == 24, "examSets 목록이 24개가 아님")
    for g in range(1, 7):
        for m in ("3", "6", "9", "12"):
            tid = "exam-%d-%s" % (g, m)
            check(tid in ids, "%s 세트가 없음" % tid)
            meta = json.loads(ctx.eval(
                "JSON.stringify((function(){var m=MathGen.byId[%s];return {fixed:m.fixedCount||0,kind:m.kind||'',"
                "minutes:m.minutes||0,grade:m.grade,month:m.month,title:m.title};})())" % json.dumps(tid)))
            check(meta["fixed"] == 25, "%s: 문항 수가 25로 고정되지 않음" % tid)
            check(meta["kind"] == "exam", "%s: kind 가 exam 이 아님" % tid)
            check(meta["minutes"] == 60, "%s: 시험시간이 60분이 아님" % tid)
            check(meta["grade"] == str(g) and meta["month"] == m, "%s: 학년/월이 다름" % tid)
            check(("초%d" % g) in meta["title"] and ("%s월" % m) in meta["title"], "%s: 제목에 학년/월이 없음" % tid)

    rng = random.Random(20261205)
    seeds = ["261205-%05d" % rng.randrange(100000) for _ in range(8)]
    for tid in ids:
        for sid in seeds:
            data = gen(ctx, tid, sid, 25)
            validate_exam(ctx, tid, sid, data)

    # 같은 문제번호 → 같은 시험지, 다른 번호 → 다른 시험지
    a = ctx.eval("JSON.stringify(MathGen.generate('exam-4-9','261205-33333',25))")
    b = ctx.eval("JSON.stringify(MathGen.generate('exam-4-9','261205-33333',25))")
    check(a == b, "exam-4-9: 같은 문제번호에서 다른 시험지가 나옴")
    c = ctx.eval("JSON.stringify(MathGen.generate('exam-4-9','261205-44444',25))")
    check(a != c, "exam-4-9: 문제번호가 다른데 같은 시험지가 나옴")

    # QR 로 되살린 시험지가 같아야 한다
    sheet = json.loads(a)
    url = ctx.eval("Render.answerURL(%s)" % a)
    check("type=exam-4-9" in url and "count=25" in url, "QR 주소에 유형/문항 수가 없음: %r" % url)
    again = json.loads(ctx.eval("JSON.stringify(MathGen.generate('exam-4-9',%s,25))" % json.dumps(sheet["sheetNo"])))
    check(json.dumps(sheet["problems"], ensure_ascii=False) == json.dumps(again["problems"], ensure_ascii=False),
          "QR 로 되살린 시험지가 다름")


# ---------------------------------------------------------------- 초4 6월 사고력 25유형
G46_KEYS = [
    "g46cardBig", "g46angleSumDiff", "g46divRemMax", "g46slideMove", "g46barRead",
    "g46digitalFive", "g46angleAround", "g46squareOverlap", "g46trapezRegular", "g46mulCrypt",
    "g46promiseQuotRem", "g46albumFlip", "g46digitalExpr", "g46barCellUnit", "g46tableRule",
    "g46twoBarChain", "g46seqArray", "g46polygonInterior", "g46digit8Count", "g46intervalTime",
    "g46arrangeCount", "g46seqSum", "g46condCount", "g46foldHole", "g46sumPuzzle",
]
ROT_MAP = {"0": "0", "1": "1", "2": "2", "5": "5", "6": "9", "8": "8", "9": "6"}


def rot180(s):
    out = []
    for ch in reversed(str(s)):
        if ch not in ROT_MAP:
            return None
        out.append(ROT_MAP[ch])
    t = "".join(out)
    return None if t.startswith("0") else int(t)


def _g46_one(ctx, key, seed):
    js = "JSON.stringify(Exam.GEN[%s](MathGen.rng(%s),{grade:4,month:'6',tier:'m'}))" % (
        json.dumps(key), json.dumps(seed))
    return json.loads(ctx.eval(js))


def _g46_num(p):
    shown = _ex_answer_value(p).split(" ")[0]
    return shown


def test_exam_g46(ctx):
    """초4 6월 세트의 25유형을 여러 문제번호로 만들며 답을 meta 로 다시 계산해 확인한다."""
    import itertools
    rng = random.Random(20261207)
    seeds = ["261207-%05d" % rng.randrange(100000) for _ in range(6)]

    def perms_max_diff(digits):
        best = None
        for perm in itertools.permutations(digits):
            if perm[0] == 0:
                continue
            v = int("".join(str(x) for x in perm))
            if best is None or v > best:
                best = v
        return best

    def perms_min(digits):
        best = None
        for perm in itertools.permutations(digits):
            if perm[0] == 0:
                continue
            v = int("".join(str(x) for x in perm))
            if best is None or v < best:
                best = v
        return best

    for key in G46_KEYS:
        for sd in seeds:
            p = _g46_one(ctx, key, sd)
            check(p is not None, "%s: 문제가 만들어지지 않음 (%s)" % (key, sd))
            if not p:
                continue
            m = p.get("meta") or {}
            where = "%s %s" % (key, sd)
            shown = _g46_num(p)

            if key == "g46cardBig":
                cards = m["cards"]
                check(len(set(cards)) == 4, "%s: 카드가 중복됨 %s" % (where, cards))
                big, small = perms_max_diff(cards), perms_min(cards)
                check(m["big"] == big and m["small"] == small, "%s: 가장 큰/작은 수 오류 %s %s" % (where, big, small))
                check(m["num"] == big - small, "%s: 차 계산 오류" % where)
                check(int(shown) == m["num"], "%s: 정답 표시가 다름" % where)

            elif key == "g46angleSumDiff":
                check(m["big"] + m["small"] == m["sum"], "%s: 합 오류" % where)
                check(m["big"] - m["small"] == m["diff"], "%s: 차 오류" % where)
                check(0 < m["small"] < 180 and m["sum"] < 180, "%s: 각도 범위 오류" % where)
                check(int(shown) == m["big"], "%s: 정답 표시가 다름" % where)

            elif key == "g46divRemMax":
                n0 = m["num"]
                check(n0 == m["d"] * m["q"] + (m["d"] - 1), "%s: 나머지 최대값 오류" % where)
                check(n0 // m["d"] == m["q"] and n0 % m["d"] == m["d"] - 1,
                      "%s: 몫·나머지 검산 실패" % where)

            elif key == "g46slideMove":
                cells = [tuple(c) for c in m["cells"]]
                moved = set((r - m["dy"], c + m["dx"]) for r, c in cells)
                want = len(set(cells) & moved)
                check(m["num"] == want, "%s: 겹치는 칸 오류 (%d vs %d)" % (where, m["num"], want))
                check(2 <= want <= 4, "%s: 겹치는 칸 수가 너무 작거나 큼 (%d)" % (where, want))
                check(all(0 <= r < 6 and 0 <= c < 6 for r, c in moved), "%s: 민 도형이 격자 밖" % where)

            elif key == "g46barRead":
                vals = m["vals"]
                check(m["num"] == max(vals) - min(vals), "%s: 차 계산 오류" % where)

            elif key == "g46digitalFive":
                num = m["num"]
                check(len(str(num)) == 5, "%s: 다섯 자리 아님" % where)
                check(len(set(str(num))) == 5, "%s: 카드가 중복됨 (%s)" % (where, num))
                check(all(d in ROT_MAP for d in str(num)), "%s: 돌릴 수 없는 숫자" % where)
                r = rot180(str(num))
                check(r is not None and num - r == m["target"], "%s: 180° 돌린 값 오류 (%s)" % (where, r))
                group = []
                for perm in itertools.product("0125689", repeat=5):
                    if len(set(perm)) < 5 or perm[0] == "0":
                        continue
                    v = int("".join(perm))
                    rv = rot180(str(v))
                    if rv is not None and v - rv == m["target"]:
                        group.append(v)
                check(group, "%s: 조건을 만족하는 수가 없음" % where)
                check(m["num"] == max(group), "%s: 가장 큰 수가 아님 (%s vs %s)" % (where, m["num"], max(group)))

            elif key == "g46angleAround":
                total = m["a"] + m["b"] + m["c"] + m["d"]
                check(total == 180, "%s: 네 각의 합이 180°가 아님 (%d)" % (where, total))
                check(m["x"] == m["a"] + m["b"] and m["y"] == m["b"] + m["c"] + m["d"],
                      "%s: 호의 각 오류" % where)
                check(m["num"] == m["b"] and m["x"] + m["y"] - 180 == m["b"], "%s: 정답 오류" % where)
                check(min(m["a"], m["b"], m["c"], m["d"]) >= 20, "%s: 너무 작은 각" % where)

            elif key == "g46squareOverlap":
                check(m["g1"] != m["g2"], "%s: 두 각이 같음 (%d)" % (where, m["g1"]))
                check(m["num"] == 90 - m["g1"] - m["g2"], "%s: 남은 각 오류" % where)
                check(m["num"] > 10, "%s: 남은 각이 너무 작음" % where)
                check(m["num"] != m["g1"] and m["num"] != m["g2"], "%s: 정답이 주어진 각과 같음" % where)

            elif key == "g46trapezRegular":
                t, n = m["t"], m["n"]
                check(abs(2 * t - (180 - 360 / n)) < 1e-9,
                      "%s: 정다각형 내각과 사다리꼴 각이 맞지 않음 (t=%d, n=%d)" % (where, t, n))
                check(360 / (180 - 2 * t) == n, "%s: 각형 계산 오류" % where)
                check(int(shown.rstrip("각형") or 0) == n, "%s: 정답 표시가 다름" % where)

            elif key == "g46mulCrypt":
                A, B = m["A"], m["B"]
                rows = m["rows"]
                chosen = [tuple(c) for c in m["chosen"]]
                check(rows[0] == str(A) and rows[1] == str(B), "%s: 세로셈 값 오류" % where)
                check(int(rows[2]) == A * (B % 10) and int(rows[3]) == A * (B // 10)
                      and int(rows[4]) == A * B, "%s: 부분곱 오류" % where)
                grid = [list(r) for r in rows]
                for (ri, ci), sym in zip(chosen, ["가", "나", "다"]):
                    grid[ri][ci] = sym
                pat = ["".join(r) for r in grid]
                joined = "".join(pat)
                check(all(joined.count(sym) == 1 for sym in "가나다"),
                      "%s: 기호가 한 번씩 나오지 않음 %s" % (where, pat))
                sols = []
                for x, y, z in itertools.permutations(range(10), 3):
                    mp = {"가": str(x), "나": str(y), "다": str(z)}
                    nums = []
                    ok = True
                    for r in pat:
                        s2 = "".join(mp.get(ch, ch) for ch in r)
                        if len(s2) != len(r) or (len(r) > 1 and s2[0] == "0"):
                            ok = False
                            break
                        nums.append(int(s2))
                    if not ok:
                        continue
                    if len(str(nums[0])) != 3 or len(str(nums[1])) != 2:
                        continue
                    if nums[0] * (nums[1] % 10) != nums[2] or nums[0] * (nums[1] // 10) != nums[3]:
                        continue
                    if nums[0] * nums[1] != nums[4]:
                        continue
                    sols.append((x, y, z))
                check(len(sols) == 1, "%s: 복면산 해가 하나가 아님 (%s)" % (where, sols))
                if sols:
                    check(m["num"] == sum(sols[0]), "%s: 가+나+다 오류" % where)

            elif key == "g46promiseQuotRem":
                A = m["num"]
                x1 = A // 5 + A // 7
                x2 = A % 5 + A % 7
                check(m["x1"] == x1 and m["x2"] == x2, "%s: 약속된 연산 값 오류" % where)
                same = [n for n in range(10, 100) if n // 5 + n // 7 == x1 and n % 5 + n % 7 == x2]
                check(same == [A], "%s: 해가 하나가 아님 (%s)" % (where, same))
                check(m["x2"] <= 9, "%s: 나머지 합이 두 자리" % where)

            elif key == "g46albumFlip":
                states = m["states"]
                check(len(states) == 8, "%s: 사람이 8명이 아님" % where)
                want = sum(1 for r, mm in states if r == 90)
                check(m["num"] == want, "%s: 똑바로 선 사람 수 오류 (%d vs %d)" % (where, m["num"], want))
                check(2 <= want <= 4, "%s: 정답이 너무 크거나 작음" % where)

            elif key == "g46digitalExpr":
                terms = [m["num"] if t == "\u25a1" or t == "□" else t for t in m["terms"]]
                orig = sum(terms)
                rot = 0
                ok = True
                for t in reversed(terms):
                    rv = rot180(str(t))
                    if rv is None:
                        ok = False
                        break
                    rot += rv
                check(ok and orig == rot, "%s: 180° 돌린 식의 값이 다름 (%d vs %d)" % (where, orig, rot))
                pool = []
                for t1 in "125689":
                    for t2 in "0125689":
                        v = int(t1 + t2)
                        if rot180(str(v)) is not None:
                            pool.append(v)
                sols = []
                for cand in pool:
                    tt = [cand if t == "\u25a1" or t == "□" else t for t in m["terms"]]
                    s1 = sum(tt)
                    s2 = 0
                    good = True
                    for t in reversed(tt):
                        rv = rot180(str(t))
                        if rv is None:
                            good = False
                            break
                        s2 += rv
                    if good and s1 == s2:
                        sols.append(cand)
                check(sols == [m["num"]], "%s: 빈 칸의 해가 하나가 아님 (%s)" % (where, sols))

            elif key == "g46barCellUnit":
                counts, unit = m["counts"], m["unit"]
                check(len(counts) == 5 and min(counts) >= 1, "%s: 칸 수 이상" % where)
                check(m["total"] == sum(counts) * unit, "%s: 전체 합계 오류" % where)
                check(m["num"] == counts[m["idx"]] * unit, "%s: 항목 값 오류" % where)
                check(m["total"] % sum(counts) == 0, "%s: 한 칸이 나누어떨어지지 않음" % where)

            elif key == "g46tableRule":
                u, d = m["u"], m["d"]
                check(m["num"] == d / 100, "%s: ③ 값 오류" % where)
                check(shown == "%.2f" % (d / 100), "%s: 소수 두 자리 표기 오류 (%s)" % (where, shown))
                check(u > d, "%s: 규칙에 맞지 않는 값" % where)
                check(2 * u + d < 3000, "%s: 표의 수가 너무 큼" % where)

            elif key == "g46twoBarChain":
                jelly, candy = m["jelly"], m["candy"]
                k = m["k"]
                check(len(jelly) == 5 and len(candy) == 5, "%s: 요일 수 오류" % where)
                check(jelly[3] + candy[3] == k, "%s: 목요일 합 오류" % where)
                rev = [500 * jelly[i] + 400 * candy[i] for i in range(5)]
                check(rev == m["rev"], "%s: 판매 금액 오류" % where)
                check(m["num"] == max(rev) - min(rev), "%s: 최대·최소 차 오류" % where)
                check(m["rev"][3] - 400 * k > 0 and (m["rev"][3] - 400 * k) % 100 == 0,
                      "%s: 목요일 역추론이 정수로 떨어지지 않음" % where)
                check(rev.count(max(rev)) == 1 and rev.count(min(rev)) == 1, "%s: 최대/최소 날이 겹침" % where)

            elif key == "g46seqArray":
                g = m["grid"]
                check(len(g) == 4 and all(len(r) == 4 for r in g), "%s: 표 크기 오류" % where)
                for i in range(4):
                    for j in range(4):
                        if i == 0 and j > 0:
                            check(g[0][j] - g[0][j - 1] == g[0][1] - g[0][0], "%s: 첫 줄 규칙 오류" % where)
                        if j == 0 and i > 1:
                            check(g[i][0] - g[i - 1][0] == g[2][0] - g[1][0], "%s: 첫 열 규칙 오류" % where)
                        if i > 0 and j > 0:
                            check(g[i][j] == g[i - 1][j] + g[i][j - 1], "%s: 배열표 칸 오류" % where)
                check(m["num"] == g[3][3], "%s: 정답 오류" % where)

            elif key == "g46polygonInterior":
                k2, n = m["k"], m["n"]
                check(n == 2 * (k2 + 1), "%s: 각형 계산 오류" % where)
                check(abs(m["inner"] - 180 * k2 / (k2 + 1)) < 1e-9, "%s: 내각 오류" % where)
                check(abs(m["inner"] + m["outer"] - 180) < 1e-9, "%s: 내각+외각 오류" % where)

            elif key == "g46digit8Count":
                N = m["N"]
                want = sum(1 for n in range(1, N + 1) if "8" in str(n))
                check(m["num"] == want, "%s: 8이 들어간 수 세기 오류 (%d vs %d)" % (where, m["num"], want))

            elif key == "g46intervalTime":
                start, iv, end = m["start"], m["interval"], m["end"]
                want = (end - start) // iv + 1
                check(end > start and (end - start) % iv == 0, "%s: 출발 시각 설정 오류" % where)
                check(m["num"] == want, "%s: 버스 수 오류" % where)

            elif key == "g46arrangeCount":
                names = m["names"]
                cnt = 0
                for perm in itertools.permutations(names):
                    idx = {n: i for i, n in enumerate(perm)}
                    if m["mode"] == "adjacent":
                        if abs(idx[names[0]] - idx[names[1]]) == 1:
                            cnt += 1
                    elif m["mode"] == "frontBack":
                        if perm[0] != names[2] and perm[4] == names[3]:
                            cnt += 1
                    else:
                        if idx[names[1]] > 0 and perm[idx[names[1]] - 1] == names[0]:
                            cnt += 1
                check(m["num"] == cnt, "%s: 경우의 수 오류 (%d vs %d)" % (where, m["num"], cnt))

            elif key == "g46seqSum":
                seq = m["seq"]
                check(len(seq) == 10, "%s: 항 수 오류" % where)
                for i in range(2, 10):
                    check(seq[i] == seq[i - 1] + seq[i - 2], "%s: 수열 규칙 오류" % where)
                check(m["num"] == seq[9], "%s: 열 번째 수 오류" % where)

            elif key == "g46condCount":
                N, m1, m2 = m["N"], m["m1"], m["m2"]
                want = sum(1 for n in range(1, N + 1) if n % m1 == 0 and n % m2 != 0)
                check(m["num"] == want, "%s: 개수 오류 (%d vs %d)" % (where, m["num"], want))
                check(m2 % m1 != 0, "%s: 배수 관계가 겹침" % where)

            elif key == "g46foldHole":
                pts = set()
                for x, y in m["holes"]:
                    for sx in (x, -x):
                        for sy in (y, -y):
                            pts.add((sx, sy))
                check(m["num"] == len(pts), "%s: 구멍 수 오류 (%d vs %d)" % (where, m["num"], len(pts)))
                check(2 <= m["num"] <= 8, "%s: 구멍 수가 이상함" % where)

            elif key == "g46sumPuzzle":
                a, b, ssum = m["a"], m["b"], m["sum"]
                digits = list(str(a) + str(b) + str(ssum))
                check(sorted(digits) == list("123456789"), "%s: 1~9를 한 번씩 쓰지 않음" % where)
                check(a + b == ssum, "%s: 덧셈 오류" % where)
                check(m["num"] == 981, "%s: 가장 큰 합이 981 이 아님" % where)

    # 문제번호 QR 로 같은 시험지를 되살릴 수 있어야 한다
    a = json.loads(ctx.eval("JSON.stringify(MathGen.generate('exam-4-6','261207-60606',25))"))
    b = json.loads(ctx.eval("JSON.stringify(MathGen.generate('exam-4-6','261207-60606',25))"))
    check(json.dumps(a["problems"], ensure_ascii=False) == json.dumps(b["problems"], ensure_ascii=False),
          "exam-4-6: 같은 문제번호에서 다른 시험지가 나옴")
    url = ctx.eval("Render.answerURL(%s)" % json.dumps(a))
    check("type=exam-4-6" in url and "count=25" in url, "exam-4-6: QR 주소에 유형/문항 수가 없음 (%r)" % url)
    html = ctx.eval("Render.paperHTML(MathGen.generate('exam-4-6','261207-60606',25))")
    check(html.count('class="ex-prob ') == 25, "exam-4-6: 문제지에 25문항이 그려지지 않음 (%d)" % html.count('class="ex-prob '))
    check(html.count("<svg") >= 18, "exam-4-6: 그림이 18개보다 적음 (%d)" % html.count("<svg"))


# ---------------------------------------------------------------- 재현성
def _g5num(p):
    """정답 표시에서 수만 뽑아 Fraction 으로 (대분수·분수·소수 모두)"""
    t = _ex_answer_value(p).strip()
    m = re.match(r"^(-?\d+(?:\.\d+)?(?: \d+/\d+|/\d+)?)", t)
    if not m:
        return None
    s = m.group(1)
    try:
        if " " in s:
            a, b = s.split(" ")
            n, d = b.split("/")
            return Fraction(int(a) * int(d) + int(n), int(d))
        if "/" in s:
            n, d = s.split("/")
            return Fraction(int(n), int(d))
        return Fraction(s)
    except Exception:
        return None


def _g5divcount(n):
    c = 0
    for d in range(1, int(n ** 0.5) + 1):
        if n % d == 0:
            c += 1 if d * d == n else 2
    return c


def _g5perms3(cards):
    out = 0
    for a, b, c in __import__("itertools").permutations(cards, 3):
        if a == 0:
            continue
        if (a * 100 + b * 10 + c) % 5 == 0:
            out += 1
    return out


def test_exam_g5(ctx):
    """초5 3·6·9·12월 100유형의 답을 meta 값으로 Python에서 다시 계산해 확인한다."""
    import itertools
    import math
    rng = random.Random(20261208)
    seeds = ["261208-%05d" % rng.randrange(100000) for _ in range(4)]
    checked = {}

    for m in ("3", "6", "9", "12"):
        tid = "exam-5-" + m
        for sid in seeds:
            data = gen(ctx, tid, sid, 25)
            for p in data["problems"]:
                g = p.get("genKey")
                meta = p.get("meta") or {}
                ans = _g5num(p)

                def want(expect, tag=""):
                    checked[g] = checked.get(g, 0) + 1
                    if isinstance(expect, float):
                        expect = Fraction(str(round(expect, 6)))
                    check(ans is not None and Fraction(expect) == ans,
                          "%s %d번(%s): 답이 틀림 (기대 %s, 표시 %s)" % (tid, p["n"], g, expect,
                                                                   _ex_answer_value(p)))

                if g == "g53reverseCalc":
                    want(meta["q"] + meta["a"] + meta["b"])
                elif g == "g53promiseStar":
                    want(meta["A"] - meta["B"])
                elif g == "g53divisor3Count":
                    want(sum(1 for n in range(1, meta["N"] + 1) if _g5divcount(n) == 3))
                elif g == "g53cardsFiveMultiple":
                    want(_g5perms3(meta["cards"]))
                elif g == "g53sameRemainder":
                    a, b, c = meta["a"], meta["b"], meta["c"]
                    gg = math.gcd(math.gcd(abs(a - b), abs(b - c)), abs(a - c))
                    want(gg)
                    check(a % gg == b % gg == c % gg, "%s %d번: 나머지가 같지 않음" % (tid, p["n"]))
                elif g == "g53gcdTileSide":
                    want(math.gcd(meta["a"], meta["b"]))
                elif g == "g53quadAngle":
                    want((360 - meta["a"] - meta["b"]) // 2)
                elif g == "g53gridPerimeter":
                    cells = {tuple(x) for x in meta["cells"]}
                    per = 0
                    for (r, c) in cells:
                        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                            if (r + dr, c + dc) not in cells:
                                per += 1
                    want(per)
                elif g == "g53pairProduct":
                    nums = meta["nums"]
                    best = max(nums[0] * nums[1] + nums[2] * nums[3],
                               nums[0] * nums[2] + nums[1] * nums[3],
                               nums[0] * nums[3] + nums[1] * nums[2])
                    want(best)
                elif g == "g53quotRemSum":
                    d, S = meta["d"], meta["S"]
                    want(d * S)
                    check((d * S) // d + 0 == S, "%s %d번: 몫+나머지 확인 실패" % (tid, p["n"]))
                elif g == "g53lcmRemainder":
                    want(meta["L"] - 1)
                elif g == "g53placeCalc":
                    want((meta["T"] - 3000) // 100)
                elif g == "g53commonDivisorCount":
                    want(_g5divcount(meta["g"]))
                elif g == "g53matchstick":
                    want(3 * meta["n"] + 1)
                elif g == "g53commonMultipleSum":
                    L, cnt, first = meta["L"], meta["cnt"], meta["first"]
                    want(cnt * (2 * first + (cnt - 1) * L) // 2)
                elif g == "g53hundredChart":
                    want(sum(meta["start"] + 11 * i for i in range(meta["cnt"])))
                elif g == "g53areaFromPeri":
                    w, h = meta["w"], meta["h"]
                    want(w * h)
                    check(2 * (w + h) == int(re.search(r"둘레가 (\d+) cm", _ex_parts_text(p["stem"])).group(1)),
                          "%s %d번: 둘레 조건이 다름" % (tid, p["n"]))
                elif g == "g53clockAngle":
                    hh, mm = meta["h"], meta["m"]
                    diff = abs((hh % 12) * 30 + mm * 0.5 - mm * 6)
                    if diff > 180:
                        diff = 360 - diff
                    want(int(round(diff)))
                elif g == "g53addCrypt":
                    sol = meta["sol"]
                    mp = {"가": sol[0], "나": sol[1], "다": sol[2]}
                    nums = []
                    for row in meta["rows"]:
                        s = row["t"]
                        if not s:
                            continue
                        for k, v in mp.items():
                            s = s.replace(k, str(v))
                        nums.append(int(s))
                    check(nums[0] + nums[1] == nums[2], "%s %d번: 복면산 계산이 안 맞음" % (tid, p["n"]))
                    want(sum(sol))
                elif g == "g53digitSumMax":
                    S, u = meta["S"], meta["u"]
                    best = max(v for v in range(100, 1000)
                               if v % 10 == u and sum(int(ch) for ch in str(v)) == S)
                    want(best)
                elif g == "g53multipleDigitPuzzle":
                    head, tens = meta["head"], meta["tens"]
                    cands = [int(str(head) + str(x) + str(tens) + str(y))
                             for x in range(10) for y in range(10)]
                    best = max(v for v in cands if v % 36 == 0)
                    want(best)
                elif g == "g53gcdLcmRelation":
                    prod, gg = meta["prod"], meta["g"]
                    P = prod // (gg * gg)
                    sums = [gg * (d + P // d) for d in range(1, P + 1) if P % d == 0 and math.gcd(d, P // d) == 1]
                    want(min(sums))
                elif g == "g53cutArea":
                    want(meta["w"] * meta["h"] - meta["s"] * meta["s"])
                elif g == "g53arrayRule":
                    want(meta["grid"][3][3])

                elif g == "g56fracMax":
                    fr = meta["fr"]
                    best = max(range(3), key=lambda i: fr[i][0] / fr[i][1])
                    check(ans is not None and ans == Fraction(fr[best][0], fr[best][1]),
                          "%s %d번(g56fracMax): 가장 큰 분수가 아님" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g56reduceCond":
                    n, d, k = meta["n"], meta["d"], meta["k"]
                    check(ans is not None and ans == Fraction(n, d), "%s %d번: 약분 값이 다름" % (tid, p["n"]))
                    check(n + d == int(re.search(r"합이 (\d+)", _ex_parts_text(p["stem"])).group(1)),
                          "%s %d번: 분자+분모 합이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g56commonDenom":
                    mm, Lm = meta["m"], meta["L"]
                    stem = _ex_parts_text(p["stem"])
                    lo = re.search(r"분수 중에서 (\d+)/(\d+)보다 크고", stem)
                    hi = re.search(r"크고 (\d+)/(\d+)보다 작은", stem)
                    a1, b1 = int(lo.group(1)) / int(lo.group(2)), int(hi.group(1)) / int(hi.group(2))
                    inside = [n for n in range(1, Lm) if a1 < n / Lm < b1]
                    check(inside == [mm], "%s %d번: 사이에 있는 분수가 하나가 아님 (%s)" % (tid, p["n"], inside))
                    check(ans is not None and ans == Fraction(mm, Lm), "%s %d번: 답이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g56fracSubStory":
                    check(ans is not None and ans == Fraction(meta["sn"], meta["sd"]),
                          "%s %d번: 남은 양이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g56periSame":
                    want(abs(meta["a"] * meta["a"] - meta["b"] * meta["h"]))
                elif g == "g56fracRangeSum":
                    check(ans is not None and ans == Fraction(meta["sn"], meta["sd"]),
                          "%s %d번: 범위 분수 합이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g56rectOverlap":
                    A, B, s2 = meta["A"], meta["B"], meta["s"]
                    want(2 * A * B - s2 * B)
                elif g == "g56cutStrip":
                    want((meta["A2"] - meta["A1"]) // meta["add"])
                elif g == "g56parallelogram":
                    want(meta["base"] * meta["h"])
                elif g == "g56triArea":
                    want(2 * meta["area"] // meta["base"])
                elif g == "g56trapezoid":
                    want((meta["top"] + meta["bot"]) * meta["h"] // 2)
                elif g == "g56seqNth":
                    want(meta["k"] * meta["k"])
                elif g == "g56fracMinMax":
                    check(ans is not None and ans == Fraction(meta["fn"], meta["fd"]),
                          "%s %d번: 분수 차가 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g56periAreaPuzzle":
                    A, P = meta["A"], meta["P"]
                    w = int(ans) if ans is not None else 0
                    check(w > 0 and w * (P // 2 - w) == A and w > P // 2 - w,
                          "%s %d번: 둘레·넓이 조건에 맞지 않음" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g56compoundArea":
                    want(meta["w1"] * meta["h1"] + meta["w2"] * meta["h2"])
                elif g == "g56fracBetween":
                    check(ans is not None and ans == Fraction(meta["n"], meta["d"]),
                          "%s %d번: 사이 분수 합이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g56seqSum":
                    want(meta["k"] * (meta["k"] + 1) // 2)
                elif g == "g56shadedArea":
                    want(meta["base"] * meta["h"] // 2)
                elif g == "g56fenceMax":
                    want(meta["side"] * meta["side"])

                elif g == "g59roundRange":
                    want(meta["hi"])
                elif g == "g59ceilDivide":
                    want(-(-meta["cnt"] // meta["per"]))
                elif g == "g59approxMul":
                    want(meta["ea"] * meta["eb"])
                elif g == "g59fracTimesWhole":
                    check(ans is not None and ans == Fraction(meta["nn"], meta["dd"]),
                          "%s %d번: 분수×자연수가 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g59fracTimesFrac":
                    check(ans is not None and ans == Fraction(meta["nn"], meta["dd"]),
                          "%s %d번: 분수×분수가 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g59mixedMul":
                    check(ans is not None and ans == Fraction(meta["nn"], meta["dd"]),
                          "%s %d번: 대분수 곱이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g59mulCompare":
                    vals = []
                    for c in p["choices"]:
                        s = _ex_parts_text(c) if not isinstance(c, dict) else ""
                        mm2 = re.match(r"(\d+)/(\d+) × (\d+)/(\d+)", s)
                        if mm2:
                            a1, b1, a2, b2 = [int(x) for x in mm2.groups()]
                            vals.append(a1 * a2 / (b1 * b2))
                    right = vals[p["ans"]] if p["ans"] < len(vals) else 0
                    check(right > 1 and all(v <= 1 for i, v in enumerate(vals) if i != p["ans"]),
                          "%s %d번: 1보다 큰 식이 하나가 아님 %s" % (tid, p["n"], vals))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g59fracOfFraction":
                    check(ans is not None and ans == Fraction(meta["nn"], meta["dd"]),
                          "%s %d번: 전체의 몇 분의 몇이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g59fracMulWhole":
                    want(meta["d"])
                elif g == "g59minuteFraction":
                    want(meta["num"])
                elif g == "g59fracMul3":
                    check(ans is not None and ans == Fraction(meta["nn"], meta["dd"]),
                          "%s %d번: 세 분수 곱이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g59congruent":
                    def norm(cells, n=4):
                        forms = []
                        cur = [tuple(x) for x in cells]
                        for _ in range(4):
                            rot = [(c, n - 1 - r) for r, c in cur]
                            forms.append(tuple(sorted(rot)))
                            forms.append(tuple(sorted((r, n - 1 - c) for r, c in rot)))
                            cur = rot
                        return sorted(forms)[0]
                    check(norm(meta["base"]) == norm(meta["variant"]),
                          "%s %d번: 합동인 도형이 아님" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g59congruentAngle":
                    stem = _ex_parts_text(p["stem"])
                    ps = dict(re.findall(r"(ㄱㄴ|ㄴㄷ|ㄷㄱ|ㄹㅁ|ㅁㅂ|ㅂㄹ) = (\d+) cm", stem))
                    pairs = [("ㄱㄴ", "ㄹㅁ"), ("ㄴㄷ", "ㅁㅂ"), ("ㄷㄱ", "ㅂㄹ")]
                    asked = re.search(r"때, (ㄹㅁ|ㅁㅂ|ㅂㄹ)의", stem).group(1)
                    exp = None
                    for a1, a2 in pairs:
                        if a2 == asked:
                            exp = int(ps[a1])
                    want(exp)
                elif g == "g59symAxes":
                    want(meta["n"])
                elif g == "g59symAngle":
                    want(180 - meta["base"])
                elif g == "g59symPerimeter":
                    want(meta["top"] + meta["bot"] + 2 * meta["leg"])
                elif g == "g59symArea":
                    want(2 * meta["half"])
                elif g == "g59regularSym":
                    want(180 * (meta["n"] - 2) // meta["n"])
                elif g == "g59symOverlap":
                    cells = {tuple(x) for x in meta["cells"]}
                    ov = sum(1 for (r, c) in cells if (r, 7 - c) in cells)
                    want(ov)
                elif g == "g59mulInequality":
                    n, d = meta["n"], meta["d"]
                    want(sum(1 for x in range(1, 31) if 1 < n * x / d < 2))
                elif g == "g59findError":
                    bad = 0
                    for c in p["choices"]:
                        s = _ex_parts_text(c) if not isinstance(c, dict) else ""
                        mm2 = re.match(r"(\d+)/(\d+) × (\d+)/(\d+) = (\d+)/(\d+)", s)
                        if not mm2:
                            bad += 1
                            continue
                        a1, b1, a2, b2, rn, rd = [int(x) for x in mm2.groups()]
                        if Fraction(a1 * a2, b1 * b2) != Fraction(rn, rd):
                            bad += 1
                    check(bad == 1, "%s %d번: 틀린 식이 하나가 아님 (%d)" % (tid, p["n"], bad))
                    checked[g] = checked.get(g, 0) + 1

                elif g == "g512decMulDigit":
                    want(meta["num"])
                elif g == "g512decPlace":
                    want(meta["num"])
                elif g == "g512decArea":
                    want(meta["num"])
                elif g == "g512decCrypt":
                    a, k, prod = meta["a"], meta["k"], meta["prod"]
                    check(abs(round(a * k, 2) - prod) < 1e-9, "%s %d번: 소수 곱이 다름" % (tid, p["n"]))
                    check(str(int(ans)) in str(a) + str(prod), "%s %d번: □ 숫자가 식에 없음" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g512decReverse":
                    want(meta["num"])
                elif g == "g512cubeFace":
                    want(meta["a"] * meta["a"])
                elif g == "g512surfaceArea":
                    want(meta["num"])
                elif g == "g512cubeSurface":
                    a = int(round((meta["area"] / 6) ** 0.5))
                    want(a)
                elif g == "g512stackCount":
                    want(sum(meta["cols"]))
                elif g == "g512stackSurface":
                    cols = meta["cols"]
                    s2 = sum(cols)
                    side = cols[0] + cols[-1] + sum(abs(cols[i] - cols[i + 1]) for i in range(len(cols) - 1))
                    want(2 * s2 + 2 * len(cols) + side)
                elif g == "g512meanTable":
                    vals = meta["vals"]
                    want(sum(vals) // len(vals))
                elif g == "g512chanceBag":
                    check(ans is not None and ans == Fraction(meta["nn"], meta["dd"]),
                          "%s %d번: 가능성이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g512diceChance":
                    check(ans is not None and ans == Fraction(meta["nn"], meta["dd"]),
                          "%s %d번: 주사위 가능성이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g512casePath":
                    w, h = meta["w"], meta["h"]
                    want(math.comb(w + h, w))
                elif g == "g512caseOrder":
                    boys = meta["boys"]
                    want(2 * math.factorial(boys + 1))
                elif g == "g512meanMax":
                    want(meta["total"] - 10)

    # 100유형 가운데 답을 다시 계산해 본 유형이 충분히 많은지
    check(len(checked) >= 55, "초5 세트에서 다시 계산해 확인한 유형이 너무 적음 (%d)" % len(checked))
    for key, cnt in checked.items():
        check(cnt >= 4, "%s 유형을 충분히 확인하지 못함 (%d)" % (key, cnt))

# ---------------------------------------------------------------- 초6 3·6·9·12월 (사고력 100유형)
def _g6_surface(grid):
    """쌓기나무 겉면 수 (바닥 포함) — exam-g6-think.js 의 surfaceFaces 와 같은 계산"""
    R, C = len(grid), len(grid[0])
    def h(r, c):
        if r < 0 or r >= R or c < 0 or c >= C:
            return 0
        return grid[r][c]
    cells = side = 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] > 0:
                cells += 1
            side += max(0, grid[r][c] - h(r - 1, c))
            side += max(0, grid[r][c] - h(r + 1, c))
            side += max(0, grid[r][c] - h(r, c - 1))
            side += max(0, grid[r][c] - h(r, c + 1))
    return 2 * cells + side


def _g6_frac(s):
    """'3 1/3', '5/6', '7' → Fraction"""
    s = s.strip()
    if " " in s:
        w, fr = s.split(" ", 1)
        n, d = fr.split("/")
        return Fraction(int(w) * int(d) + int(n), int(d))
    if "/" in s:
        n, d = s.split("/")
        return Fraction(int(n), int(d))
    return Fraction(s)


def _g6_exp(text):
    """'3/4 ÷ 2' '5 ÷ 2/3' '3/4 ÷ 2/5' → Fraction"""
    body = text.split(" ÷ ")
    def one(t):
        t = t.strip()
        if "/" in t:
            return _g6_frac(t)
        return Fraction(t)
    a, b = one(body[0]), one(body[1])
    return a / b


def test_exam_g6(ctx):
    """초6 3·6·9·12월 100유형의 답을 meta 값·문제 문장으로 Python에서 다시 계산해 확인한다."""
    import math
    rng = random.Random(20261210)
    seeds = ["261210-%05d" % rng.randrange(100000) for _ in range(4)]
    checked = {}

    def want_num(expect, g, tid, p, tol=0.011):
        checked[g] = checked.get(g, 0) + 1
        ans = _g5num(p)
        if isinstance(expect, (int, Fraction)):
            check(ans is not None and ans == Fraction(expect),
                  "%s %d번(%s): 답이 틀림 (기대 %s, 표시 %s)" % (tid, p["n"], g, expect, _ex_answer_value(p)))
        else:
            check(ans is not None and abs(float(ans) - round(float(expect), 2)) <= tol,
                  "%s %d번(%s): 답이 틀림 (기대 %s, 표시 %s)" % (tid, p["n"], g, round(float(expect), 2),
                                                              _ex_answer_value(p)))

    for m in ("3", "6", "9", "12"):
        tid = "exam-6-" + m
        for sid in seeds:
            data = gen(ctx, tid, sid, 25)
            figs = sum(len(p.get("figs") or []) for p in data["problems"])
            check(figs >= 12, "%s: 그림이 12개보다 적음 (%d)" % (tid, figs))
            for p in data["problems"]:
                g = p.get("genKey")
                meta = p.get("meta") or {}
                stem = _ex_parts_text(p.get("stem"))
                ans = _g5num(p)

                # ---------- 3월 ----------
                if g == "g63fracDivReverse":
                    mm = re.search(r"□ ÷ (\d+)/(\d+) = (\d+)일 때", stem)
                    want_num(Fraction(int(mm.group(3)) * int(mm.group(1)), int(mm.group(2))), g, tid, p)
                elif g == "g63fracDivStrip":
                    mm = re.search(r"길이가 (\d+) (\d+)/(\d+) m인 철사를 한 도막의 길이가 (\d+)/(\d+) m", stem)
                    tot = _g6_frac("%s %s/%s" % (mm.group(1), mm.group(2), mm.group(3)))
                    piece = Fraction(int(mm.group(4)), int(mm.group(5)))
                    want_num(tot / piece, g, tid, p)
                    check(tot % piece == 0, "%s %d번: 나누어떨어지지 않음" % (tid, p["n"]))
                elif g == "g63prismEdges":
                    mm = re.search(r"모서리는 모두 (\d+)개", stem)
                    e = int(mm.group(1))
                    check(e % 3 == 0, "%s %d번: 모서리가 3의 배수가 아님" % (tid, p["n"]))
                    want_num(e // 3 + 2, g, tid, p)
                elif g == "g63pyramidApex":
                    mm = re.search(r"더하면 (\d+)입니다", stem)
                    s2 = int(mm.group(1))
                    check(s2 % 2 == 0, "%s %d번: 변+옆면이 홀수" % (tid, p["n"]))
                    want_num(s2 // 2 + 1, g, tid, p)
                elif g == "g63fracCompareDiv":
                    vals = []
                    for c in p["choices"]:
                        vals.append(_g6_exp(_ex_parts_text(c)))
                    best = max(vals)
                    check(sum(1 for v in vals if v == best) == 1, "%s %d번: 가장 큰 몫이 하나가 아님" % (tid, p["n"]))
                    check(_g6_exp(_ex_answer_value(p)) == best,
                          "%s %d번: 가장 큰 몫을 고르지 않음" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g63fracDivRemainderStory":
                    mm = re.search(r"우유 (\d+) (\d+)/(\d+) L를 한 병에 (\d+)/(\d+) L씩", stem)
                    tot = _g6_frac("%s %s/%s" % (mm.group(1), mm.group(2), mm.group(3)))
                    piece = Fraction(int(mm.group(4)), int(mm.group(5)))
                    want_num(int(tot / piece), g, tid, p)
                    check(tot % piece == 0, "%s %d번: 나누어떨어지지 않음" % (tid, p["n"]))
                elif g == "g63fracDivChain":
                    mm = re.search(r"어떤 수를 (\d+)/(\d+)로 나누었더니 (\d+)/(\d+)이 되었습니다", stem)
                    x = Fraction(int(mm.group(3)), int(mm.group(4))) / Fraction(int(mm.group(1)), int(mm.group(2)))
                    mm2 = re.search(r"1/(\d+)로 나눈 몫", stem)
                    want_num(x * int(mm2.group(1)), g, tid, p)
                elif g == "g63prismNetCond":
                    mm = re.search(r"옆면의 수는 (\d+)개이며, 옆면 한 개의 넓이는 (\d+) cm², 각기둥의 높이는 (\d+) cm", stem)
                    n, ar, h = int(mm.group(1)), int(mm.group(2)), int(mm.group(3))
                    want_num(n * (ar // h), g, tid, p)
                    check(ar % h == 0, "%s %d번: 옆면 넓이가 높이로 나누어지지 않음" % (tid, p["n"]))
                elif g == "g63prismFaceSum":
                    mm = re.search(r"모서리의 수를 더하면 (\d+)", stem)
                    s2 = int(mm.group(1))
                    n = (s2 - 2) // 4
                    check((s2 - 2) % 4 == 0, "%s %d번: 면+모서리 합이 4n+2 꼴이 아님" % (tid, p["n"]))
                    want_num(2 * n, g, tid, p)
                elif g == "g63pyramidEdgeSum":
                    mm = re.search(r"한 변의 길이가 (\d+) cm인 정사각형인 각뿔.*합이 (\d+) cm", stem)
                    a, total = int(mm.group(1)), int(mm.group(2))
                    want_num((total - 4 * a) // 4, g, tid, p)
                    check((total - 4 * a) % 4 == 0, "%s %d번: 옆 모서리가 나누어지지 않음" % (tid, p["n"]))
                elif g == "g63fracDivMixedCalc":
                    mm = re.search(r"(\d+)/(\d+) ÷ (\d+)/(\d+) \+ (\d+)/(\d+)의", stem)
                    a = Fraction(int(mm.group(1)), int(mm.group(2)))
                    b = Fraction(int(mm.group(3)), int(mm.group(4)))
                    c = Fraction(int(mm.group(5)), int(mm.group(6)))
                    want_num(a / b + c, g, tid, p)
                elif g == "g63fracOfRemainder":
                    mm = re.search(r"사과가 (\d+)개.*전체의 (\d+)/8을.*남은 사과의 (\d+)/5를", stem)
                    N, f1, f2 = int(mm.group(1)), int(mm.group(2)), int(mm.group(3))
                    left = Fraction(N) * (1 - Fraction(f1, 8))
                    want_num(left * (1 - Fraction(f2, 5)), g, tid, p)
                elif g == "g63fracEqPuzzle":
                    mm = re.search(r"□ ÷ (\d+)/(\d+) \+ (\d+)/(\d+) = (\d+)/(\d+)일 때", stem)
                    div = Fraction(int(mm.group(1)), int(mm.group(2)))
                    add = Fraction(int(mm.group(3)), int(mm.group(4)))
                    E = Fraction(int(mm.group(5)), int(mm.group(6)))
                    want_num((E - add) * div, g, tid, p)
                elif g == "g63prismVertexEdgeDiff":
                    mm = re.search(r"면의 수보다 (\d+)개 많습니다", stem)
                    n = int(mm.group(1)) + 2
                    want_num(3 * n, g, tid, p)
                elif g == "g63cutPrism":
                    mm = re.search(r"밑면이 (삼|사|오|육|칠|팔|구|십)각형인 각기둥", stem)
                    n = {"삼": 3, "사": 4, "오": 5, "육": 6, "칠": 7, "팔": 8, "구": 9, "십": 10}[mm.group(1)]
                    want_num(2 * (n + 2), g, tid, p)
                elif g == "g63fracDivMultiStep":
                    mm = re.search(r"주스 (\d+)/(\d+) L를 (\d+)명이.*그중 (\d+)명이", stem)
                    tot = Fraction(int(mm.group(1)), int(mm.group(2)))
                    want_num(tot / int(mm.group(3)) * int(mm.group(4)), g, tid, p)
                elif g == "g63fracDivArea":
                    mm = re.search(r"넓이가 (\d+)/(\d+) m²인.*세로의 길이가 (\d+)/(\d+) m", stem)
                    ar = Fraction(int(mm.group(1)), int(mm.group(2)))
                    h = Fraction(int(mm.group(3)), int(mm.group(4)))
                    want_num(ar / h, g, tid, p)
                elif g == "g63pyramidSideArea":
                    mm = re.search(r"옆면 한 개의 넓이가 (\d+) cm²이고 밑면의 한 변의 길이가 (\d+) cm", stem)
                    want_num(int(mm.group(1)) * 2 // int(mm.group(2)), g, tid, p)
                elif g == "g63pyramidNet":
                    mm = re.search(r"삼각형 (\d+)개로.*밑변의 길이가 (\d+) cm", stem)
                    want_num(int(mm.group(1)) * int(mm.group(2)), g, tid, p)
                elif g == "g63fracDivCompareBox":
                    mm = re.search(r"□ ÷ (\d+)/(\d+)의 몫이 (\d+)보다 작게", stem)
                    n, d, k = int(mm.group(1)), int(mm.group(2)), int(mm.group(3))
                    want_num(sum(1 for x in range(1, 61) if Fraction(x * d, n) < k), g, tid, p)
                elif g == "g63fracDivWordReverse":
                    mm = re.search(r"어떤 수를 (\d+)/(\d+)로 나누어야.*잘못하여 (\d+)/(\d+)을 곱했더니 ([0-9 /]+?)이 되었습니다", stem)
                    a = Fraction(int(mm.group(1)), int(mm.group(2)))
                    wrong = _g6_frac(mm.group(5))
                    x = wrong / a
                    want_num(x / a, g, tid, p)
                elif g == "g63prismMaxMin":
                    mm = re.search(r"모서리의 수가 (\d+)개보다 적은", stem)
                    E = int(mm.group(1))
                    want_num(2 * ((E - 1) // 3), g, tid, p)
                elif g == "g63fracDivTwice":
                    mm = re.search(r"주스 (\d+) (\d+)/(\d+) L를 한 통에 (\d+)/(\d+) L씩", stem)
                    tot = _g6_frac("%s %s/%s" % (mm.group(1), mm.group(2), mm.group(3)))
                    piece = Fraction(int(mm.group(4)), int(mm.group(5)))
                    want_num(int(tot / piece) // 2, g, tid, p)
                elif g == "g63fracTelescope":
                    mm = re.search(r"1/\((\d+)×(\d+)\)의 값을", stem)
                    n = int(mm.group(1))
                    want_num(Fraction(n, n + 1), g, tid, p)
                elif g == "g63prismEdgeLengthSum":
                    mm = re.search(r"합이 (\d+) cm입니다.*한 변이 (\d+) cm이고 높이가 (\d+) cm", stem)
                    T, a, h = int(mm.group(1)), int(mm.group(2)), int(mm.group(3))
                    want_num(T // (2 * a + h), g, tid, p)
                    check(T % (2 * a + h) == 0, "%s %d번: 모서리 합이 나누어지지 않음" % (tid, p["n"]))

                # ---------- 6월 ----------
                elif g == "g66decDivQuotRem":
                    mm = re.search(r"([\d.]+) ÷ ([\d.]+)의 몫을", stem)
                    a, b = Fraction(mm.group(1)), Fraction(mm.group(2))
                    q = int(a / b)
                    want_num(a - b * q, g, tid, p)
                    check(b * q <= a, "%s %d번: 몫이 너무 큼" % (tid, p["n"]))
                elif g == "g66decDivReverse":
                    mm = re.search(r"□ × ([\d.]+) = ([\d.]+)일 때", stem)
                    want_num(Fraction(mm.group(2)) / Fraction(mm.group(1)), g, tid, p)
                elif g == "g66percentBar":
                    want_num(100 - sum(meta["three"]), g, tid, p)
                elif g == "g66ratioSimplify":
                    a, b = meta["a"], meta["b"]
                    check(_ex_answer_value(p).replace(" ", "") == "%d:%d" % (a, b),
                          "%s %d번: 비가 틀림 (%s)" % (tid, p["n"], _ex_answer_value(p)))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g66decDivWordReverse":
                    mm = re.search(r"나누었더니 몫이 (\d+)이고 나머지가 ([\d.]+)이었습니다", stem)
                    mm2 = re.search(r"어떤 수를 ([\d.]+)로", stem)
                    want_num(Fraction(mm2.group(1)) * int(mm.group(1)) + Fraction(mm.group(2)), g, tid, p)
                elif g == "g66percentOf":
                    mm = re.search(r"정가가 ([\d,]+)원인 물건을 (\d+)% 할인", stem)
                    want_num(int(mm.group(1).replace(",", "")) * int(mm.group(2)) // 100, g, tid, p)
                elif g == "g66discountRate":
                    mm = re.search(r"정가의 (\d+)%를 할인하여 ([\d,]+)원에", stem)
                    sale = int(mm.group(2).replace(",", ""))
                    rate = int(mm.group(1))
                    want_num(Fraction(sale * 100, 100 - rate), g, tid, p)
                elif g == "g66saltMix":
                    want_num(Fraction(100 * meta["s"], meta["T"]), g, tid, p)
                elif g == "g66pieReverse":
                    want_num(Fraction(meta["amt"] * 100, meta["pct"]), g, tid, p)
                elif g == "g66ratioThree":
                    a, b, c, d = meta["a"], meta["b"], meta["c"], meta["d"]
                    x, y, z = a * c, b * c, b * d
                    g0 = math.gcd(math.gcd(x, y), z)
                    check(_ex_answer_value(p).replace(" ", "") == "%d:%d:%d" % (x // g0, y // g0, z // g0),
                          "%s %d번: 세 수의 비가 틀림 (%s)" % (tid, p["n"], _ex_answer_value(p)))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g66boxVolume":
                    want_num(Fraction(meta["V"], meta["A"]), g, tid, p)
                elif g == "g66surfaceArea":
                    w, d, h = meta["w"], meta["d"], meta["h"]
                    want_num(2 * (w * d + w * h + d * h), g, tid, p)
                elif g == "g66cutBox":
                    w, d, h, s2 = meta["w"], meta["d"], meta["h"], meta["s"]
                    want_num(w * d * h - s2 ** 3, g, tid, p)
                elif g == "g66decDivCompare":
                    vals = []
                    for c in p["choices"]:
                        t = _ex_parts_text(c)
                        a, b = t.split(" ÷ ")
                        vals.append(Fraction(a) / Fraction(b))
                    check(_g6_exp(_ex_answer_value(p)) == max(vals),
                          "%s %d번: 몫이 가장 큰 식이 아님" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g66percentTable":
                    want_num(Fraction(100 * meta["a"], meta["tot"]), g, tid, p)
                elif g == "g66saltAdd":
                    T, pct, add = meta["T"], meta["pct"], meta["add"]
                    want_num(Fraction(100 * (T * pct // 100 + add), T + add), g, tid, p)
                elif g == "g66mixedConcentration":
                    T1, p1, T2, p2 = meta["T1"], meta["p1"], meta["T2"], meta["p2"]
                    want_num(Fraction(100 * (T1 * p1 + T2 * p2), 100 * (T1 + T2)), g, tid, p)
                elif g == "g66percentCompare":
                    a, b = meta["a"], meta["b"]
                    g0 = math.gcd(a, b)
                    check(_ex_answer_value(p).replace(" ", "") == "%d:%d" % (b // g0, a // g0),
                          "%s %d번: 두 수의 비가 틀림 (%s)" % (tid, p["n"], _ex_answer_value(p)))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g66boxChange":
                    want_num(Fraction(meta["a"] * meta["b"], meta["c"]), g, tid, p)
                elif g == "g66cubePaint":
                    want_num(6 * meta["a"] ** 2 * meta["cost"], g, tid, p)
                elif g == "g66percentChange":
                    want_num(Fraction((100 - meta["p"]) * (100 - meta["q"]), 100), g, tid, p)
                elif g == "g66concentrationReverse":
                    want_num(Fraction(meta["w"] * meta["p"], 100 - meta["p"]), g, tid, p)
                elif g == "g66twoClassRate":
                    n1, n2, p1, p2 = meta["n1"], meta["n2"], meta["p1"], meta["p2"]
                    want_num(Fraction(n1 * p1 + n2 * p2, n1 + n2), g, tid, p)
                elif g == "g66cutSurface":
                    check(_ex_answer_value(p) == "변하지 않는다", "%s %d번: 겉넓이 결론이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g66ratioPercentMix":
                    pct = Fraction(meta["p"] * meta["q"], 100)
                    want_num(Fraction(meta["c"] * 100 * 100, meta["p"] * meta["q"]), g, tid, p)
                    check(Fraction(meta["c"]) / (pct / 100) == Fraction(meta["c"] * 100 * 100, meta["p"] * meta["q"]),
                          "%s %d번: 백분율 계산이 맞지 않음" % (tid, p["n"]))

                # ---------- 9월 ----------
                elif g == "g69mixDivCond":
                    mm = re.search(r"(\d+)/(\d+) ÷ ([\d.]+)의 몫을", stem)
                    want_num(Fraction(int(mm.group(1)), int(mm.group(2))) / Fraction(mm.group(3)), g, tid, p)
                elif g == "g69stackTotal":
                    want_num(sum(sum(r) for r in meta["grid"]), g, tid, p)
                elif g == "g69stackTopNum":
                    total = meta["total"]
                    rest = sum(sum(r) for r in meta["grid"])
                    want_num(total - (rest - ans), g, tid, p)
                elif g == "g69proportionBasic":
                    mm = re.search(r"(\d+) : (\d+) = (\d+) : □", stem)
                    a, b, x = int(mm.group(1)), int(mm.group(2)), int(mm.group(3))
                    want_num(Fraction(b * x, a), g, tid, p)
                elif g == "g69ratioShare":
                    want_num(meta["b"] * meta["unit"], g, tid, p)
                elif g == "g69mixDivReverse":
                    mm = re.search(r"□ ÷ ([\d.]+) = (\d+)/(\d+)일 때", stem)
                    want_num(Fraction(int(mm.group(2)), int(mm.group(3))) * Fraction(mm.group(1)), g, tid, p)
                elif g == "g69stackFrontMax":
                    f, s2 = meta["front"], meta["side"]
                    want_num(sum(min(x, y) for y in s2 for x in f), g, tid, p)
                elif g == "g69stackViewCount":
                    want_num(sum(meta["front"]), g, tid, p)
                elif g == "g69proportionStory":
                    mm = re.search(r"(\d+)시간 동안 (\d+) km를 달렸습니다.*?이 빠르기로 (\d+)시간", stem)
                    want_num(Fraction(int(mm.group(2)) * int(mm.group(3)), int(mm.group(1))), g, tid, p)
                elif g == "g69shareThree":
                    want_num(max(meta["p"]) * meta["unit"], g, tid, p)
                elif g == "g69gearTeeth":
                    want_num(Fraction(meta["turns"] * meta["t1"], meta["t2"]), g, tid, p)
                elif g == "g69similarPeri":
                    want_num(Fraction(meta["p1"] * meta["b"], meta["a"]), g, tid, p)
                elif g == "g69similarArea":
                    want_num(Fraction(meta["ar1"] * meta["b"] ** 2, meta["a"] ** 2), g, tid, p)
                elif g == "g69stackSurface":
                    want_num(_g6_surface(meta["grid"]), g, tid, p)
                elif g == "g69ratioDouble":
                    a, b, c, d = meta["a"], meta["b"], meta["c"], meta["d"]
                    want_num(Fraction(c * b - d * a, d - c), g, tid, p)
                elif g == "g69mixDivChain":
                    mm = re.search(r"(\d+)/(\d+) ÷ ([\d.]+) ÷ (\d+)/(\d+)의", stem)
                    v = Fraction(int(mm.group(1)), int(mm.group(2))) / Fraction(mm.group(3))
                    want_num(v / Fraction(int(mm.group(4)), int(mm.group(5))), g, tid, p)
                elif g == "g69stackCube":
                    want_num(6 * meta["n"] ** 2, g, tid, p)
                    check(meta["total"] == meta["n"] ** 3, "%s %d번: 정육면체 개수가 맞지 않음" % (tid, p["n"]))
                elif g == "g69gearChain":
                    want_num(Fraction(meta["turns"] * meta["t1"], meta["t3"]), g, tid, p)
                elif g == "g69proportionScale":
                    want_num(Fraction(meta["cm"] * meta["scale"], 100000), g, tid, p)
                elif g == "g69shareDifference":
                    want_num((meta["a"] + meta["b"]) * meta["unit"], g, tid, p)
                elif g == "g69mixDivInequality":
                    want_num(sum(1 for x in range(1, 61) if x * meta["dd"] < meta["k"] * meta["dn"]), g, tid, p)
                elif g == "g69stackCompare":
                    f1, f2 = meta["f1"], meta["f2"]
                    check(_ex_answer_value(p) == ("가" if f1 > f2 else "나"),
                          "%s %d번: 겉면이 더 많은 모양이 아님 (%s/%s)" % (tid, p["n"], f1, f2))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g69similarSum":
                    a, b = meta["a"], meta["b"]
                    want_num(Fraction(meta["sum"] * b ** 2, a ** 2 + b ** 2), g, tid, p)
                elif g == "g69gearTime":
                    want_num(meta["L"] // meta["t1"], g, tid, p)
                    check(meta["L"] == meta["t1"] * meta["t2"] // math.gcd(meta["t1"], meta["t2"]),
                          "%s %d번: 최소공배수가 틀림" % (tid, p["n"]))
                elif g == "g69shareMix":
                    want_num(sum(meta["p"]) * meta["unit"], g, tid, p)

                # ---------- 12월 ----------
                elif g == "g612circlePeri":
                    want_num(3.14 * meta["d"], g, tid, p)
                elif g == "g612circleArea":
                    want_num(3.14 * meta["r"] ** 2, g, tid, p)
                elif g == "g612sectorPeri":
                    want_num(2 * meta["r"] + 2 * 3.14 * meta["r"] * meta["deg"] / 360, g, tid, p)
                elif g == "g612cylinderLateral":
                    want_num(2 * 3.14 * meta["r"] * meta["h"], g, tid, p)
                elif g == "g612casePath":
                    want_num(math.comb(meta["w"] + meta["h"], meta["w"]), g, tid, p)
                elif g == "g612shadedRing":
                    R, r = meta["R"], meta["r"]
                    want_num(3.14 * (R * R - r * r), g, tid, p)
                elif g == "g612sectorAngle":
                    have = 3.14 * meta["r"] ** 2 * meta["deg"] / 360
                    check(abs(have - meta["area"]) < 0.011, "%s %d번: 부채꼴 넓이가 틀림" % (tid, p["n"]))
                    want_num(meta["deg"], g, tid, p)
                elif g == "g612cylSurface":
                    r, h = meta["r"], meta["h"]
                    want_num(2 * 3.14 * r * r + 2 * 3.14 * r * h, g, tid, p)
                elif g == "g612cylVolume":
                    want_num(3.14 * meta["r"] ** 2 * meta["h"], g, tid, p)
                elif g == "g612coneVolume":
                    want_num(3.14 * meta["r"] ** 2 * meta["h"] / 3, g, tid, p)
                elif g == "g612rotation":
                    want_num(3.14 * meta["w"] ** 2 * meta["h"], g, tid, p)
                elif g == "g612speed":
                    want_num(meta["speed"] * meta["min"] / 60, g, tid, p)
                elif g == "g612work":
                    a, b = meta["a"], meta["b"]
                    want_num(1 / (1 / a + 1 / b), g, tid, p)
                elif g == "g612caseSelect":
                    want_num(meta["boys"] * meta["girls"], g, tid, p)
                elif g == "g612logicOrder":
                    check(_ex_answer_value(p) == "가, 다, 나", "%s %d번: 순서가 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g612squareQuarter":
                    s2 = meta["s"]
                    want_num(2 * 3.14 * s2 * s2 / 4 - s2 * s2, g, tid, p)
                elif g == "g612arcLength":
                    want_num(2 * 3.14 * meta["r"] * meta["deg"] / 360, g, tid, p)
                elif g == "g612cylToCone":
                    want_num(3.14 * meta["r"] ** 2 * meta["h"] / 3, g, tid, p)
                elif g == "g612speedReverse":
                    a, b = meta["a"], meta["b"]
                    want_num(2 * a * b / (a + b), g, tid, p)
                elif g == "g612caseGrid":
                    want_num(math.comb(meta["w"] + meta["h"], meta["h"]), g, tid, p)
                elif g == "g612squareFour":
                    s2 = meta["s"]
                    want_num(s2 * s2 - 3.14 * (s2 / 2) ** 2, g, tid, p)
                elif g == "g612cylCut":
                    want_num(2 * meta["r"] * meta["h"], g, tid, p)
                elif g == "g612workMix":
                    a, b, x = meta["a"], meta["b"], meta["x"]
                    want_num((1 - Fraction(x, a)) * b, g, tid, p)
                elif g == "g612logicTruth":
                    check(_ex_answer_value(p) == "가", "%s %d번: 범인이 다름" % (tid, p["n"]))
                    checked[g] = checked.get(g, 0) + 1
                elif g == "g612finalPuzzle":
                    want_num(3.14 * meta["r"] ** 2 * meta["pct"] / 100, g, tid, p)

    # 100유형을 모두 다시 계산해 보았는지
    check(len(checked) >= 95, "초6 세트에서 다시 계산해 확인한 유형이 너무 적음 (%d)" % len(checked))
    for key, cnt in checked.items():
        check(cnt >= 4, "%s 유형을 충분히 확인하지 못함 (%d)" % (key, cnt))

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
    # 소수 세로셈: 문제지에는 답이 없고, 정답지에는 답이 그려져야 한다
    dq = json.loads(ctx.eval("JSON.stringify(MathGen.generate('m42c-dec-add2-v','261202-31313',10))"))
    q = ctx.eval("Render.paperHTML(MathGen.generate('m42c-dec-add2-v','261202-31313',10))")
    da = ctx.eval("Render.paperHTML(MathGen.generate('m42c-dec-add2-v','261202-31313',10),{answers:true})")
    check(q.count('class="dvert"') == 10, "소수 세로셈이 10개 그려지지 않음 (%d)" % q.count('class="dvert"'))
    check('class="dvert"' in da, "정답지에 소수 세로셈이 없음")
    first_ans = dq["problems"][0]["answer"][0]["ans"]
    check(('class="dg dans">' + first_ans[0]) in da, "소수 세로셈 정답 숫자가 그려지지 않음")
    # 혼합계산 문제지
    mx = ctx.eval("Render.paperHTML(MathGen.generate('m51a-mix12','261202-31314',20))")
    check(mx.count('class="prob"') == 20, "혼합계산 문제가 20개가 아님 (%d)" % mx.count('class="prob"'))
    # 모든 진단테스트 문제지·정답지가 그려지는지 (구역 번호가 sections 범위를 넘지 않는지)
    for tid in menu_ids(ctx):
        if not tid.startswith("diag-"):
            continue
        fixed = json.loads(ctx.eval("JSON.stringify(MathGen.byId[%s].fixedCount||0)" % json.dumps(tid)))
        html_q = ctx.eval("Render.paperHTML(MathGen.generate(%s,'261202-31315',10))" % json.dumps(tid))
        html_a = ctx.eval("Render.paperHTML(MathGen.generate(%s,'261202-31315',10),{answers:true})" % json.dumps(tid))
        check(html_q.count('class="prob"') == fixed, "%s: 진단테스트 문항이 %d개가 아님 (%d)" % (tid, fixed, html_q.count('class="prob"')))
        check(html_a.count('class="pans') >= fixed - 2, "%s: 진단테스트 정답이 그려지지 않음" % tid)


# ---------------------------------------------------------------- 기록 · 오답률 · 그래프
def _j(ctx, expr):
    return json.loads(ctx.eval("JSON.stringify(" + expr + ")"))


def _grid_sheet():
    return {"typeId": "g10-add", "menuId": "g10-add", "kind": "grid10", "count": 2,
            "sheetNo": "261202-20202",
            "title": "초1~2 보충학습", "subtitle": "1) 10×10칸 (한 자리 수의 덧셈)",
            "problems": [{}, {}]}


def _list_sheet(n=10):
    return {"typeId": "m31a-add-carry1-h", "menuId": "m31a-add-carry1-h", "kind": "list",
            "count": n, "title": "초3-1 1. 덧셈과 뺄셈",
            "subtitle": "세자리 수 + 세자리 수 (받아올림 1회) · 가로셈",
            "problems": [{} for _ in range(n)]}


def _migrate(ctx, raw):
    return _j(ctx, "Records.migrate(%s)" % json.dumps(raw, ensure_ascii=False))


def test_records(ctx):
    # ---------- 시간 ----------
    check(_j(ctx, "Records.toSec(2,5)") == 125, "toSec(2,5) 가 125가 아님")
    check(_j(ctx, "Records.toSec('', '')") == 0, "toSec 빈 값이 0이 아님")
    check(_j(ctx, "Records.toSec('2', '75')") == 195, "toSec 문자열 처리 오류")
    check(_j(ctx, "Records.fmtClock(125)") == "2:05", "fmtClock(125) 오류")
    check(_j(ctx, "Records.fmtClock(59)") == "0:59", "fmtClock(59) 오류")
    check(_j(ctx, "Records.fmtClock(600)") == "10:00", "fmtClock(600) 오류")
    check(_j(ctx, "Records.fmtDur(125)") == "2분 5초", "fmtDur(125) 오류")
    check(_j(ctx, "Records.fmtDur(120)") == "2분", "fmtDur(120) 오류")
    check(_j(ctx, "Records.fmtDur(45)") == "45초", "fmtDur(45) 오류")
    check(_j(ctx, "Records.parseTime('2:05')") == 125, "parseTime 2:05 오류")
    check(_j(ctx, "Records.parseTime('1분 45초')") == 105, "parseTime 한글 오류")
    check(_j(ctx, "Records.parseTime('3분')") == 180, "parseTime 분만 오류")
    check(_j(ctx, "Records.parseTime('95')") == 95, "parseTime 초만 오류")
    check(_j(ctx, "Records.parseTime('')") is None, "parseTime 빈 값")

    # ---------- 오답률 ----------
    check(abs(_j(ctx, "Records.errorRate(18,20)") - 10) < 1e-9, "errorRate(18,20) 오류")
    check(abs(_j(ctx, "Records.errorRate(199,200)") - 0.5) < 1e-9, "errorRate 소수점 오류")
    check(abs(_j(ctx, "Records.errorRate(20,20)")) < 1e-9, "errorRate 만점 오류")
    check(abs(_j(ctx, "Records.errorRate(0,20)") - 100) < 1e-9, "errorRate 전부 오답 오류")
    check(abs(_j(ctx, "Records.errorRate(0,0)")) < 1e-9, "errorRate 0문항 오류")
    check(_j(ctx, "Records.pctText(0.5)") == "0.5%", "pctText 오류")
    check(_j(ctx, "Records.pctText(12)") == "12%", "pctText 정수 오류")

    # ---------- normalize ----------
    g = _j(ctx, "Records.normalize({typeId:'g10-mul', total:200, correct:196, timeSec:210, sets:2})")
    check(g["kind"] == "grid10", "10×10 기록 종류 판별 오류")
    check(g["op"] == "×", "10×10 곱셈 op 오류")
    check(g["wrong"] == 4, "틀린 개수 계산 오류")
    check(g["perSetSec"] == 105, "판당 시간 계산 오류 (%s)" % g["perSetSec"])
    check(g["targetSec"] == 120, "10×10 목표가 120초가 아님")
    check(abs(g["errorRate"] - 2.0) < 1e-9, "10×10 오답률 오류")
    check(g["sets"] == 2, "판 수 오류")
    g2 = _j(ctx, "Records.normalize({typeId:'g10-sub20', total:100, wrong:2})")
    check(g2["op"] == "-" and g2["correct"] == 98, "틀린 개수로 맞은 개수 계산 오류")
    list_rec = _j(ctx, "Records.normalize({typeId:'m32a-mul-2x2-v', total:20, correct:17})")
    check(list_rec["kind"] == "list", "일반 연산 종류 판별 오류")
    check(list_rec["wrong"] == 3, "일반 연산 틀린 개수 오류")
    check(list_rec["timeSec"] is None and list_rec["perSetSec"] is None, "시간 없음이 null 이 아님")
    check(list_rec["targetSec"] is None, "일반 연산에 목표선이 붙음")

    # ---------- v1 → v2 변환 ----------
    v1 = [
        {"date": "2026-11-20", "title": "초3-2 1. 곱셈 · 6) 몇십몇 × 몇십몇 · 세로셈",
         "typeId": "m32a-mul-2x2-v", "sheetNo": "261120-00001", "correct": 18, "total": 20},
        {"date": "2026-11-20", "title": "초3-2 1. 곱셈 · 6) 몇십몇 × 몇십몇 · 세로셈",
         "typeId": "m32a-mul-2x2-v", "sheetNo": "261120-00001", "correct": 18, "total": 20},
    ]
    mig = _migrate(ctx, v1)
    check(mig["v"] == 2, "migrate 결과 버전이 2가 아님")
    check(len(mig["items"]) == 2, "migrate 건수 오류")
    it = mig["items"][0]
    check(it["wrong"] == 2 and it["timeSec"] is None, "v1 기록 변환 값 오류")
    check(it["kind"] == "list", "v1 기록 종류 오류")
    check(it["sheetNo"] == "261120-00001", "기록에 문제번호가 사라짐")
    check(it["menuId"] == "m32a-mul-2x2-v", "v1 기록 menuId 오류")
    check(mig["items"][0]["id"] != mig["items"][1]["id"], "기록 id 가 중복됨")
    check(_migrate(ctx, None)["items"] == [], "migrate(null) 오류")
    check(_migrate(ctx, {})["items"] == [], "migrate({}) 오류")
    check(len(_migrate(ctx, {"v": 2, "items": v1})["items"]) == 2, "v2 다시 읽기 실패")

    # ---------- 문제지 → 기록 ----------
    rec = _j(ctx, "Records.recordFromSheet(%s,{min:3,sec:30,wrong:3,sets:2},{date:'2026-12-02',seq:1})" %
             json.dumps(_grid_sheet(), ensure_ascii=False))
    check(rec["total"] == 200 and rec["correct"] == 197, "10×10 기록 문항수 오류")
    check(rec["timeSec"] == 210, "10×10 기록 시간 오류")
    check(rec["perSetSec"] == 105, "10×10 기록 판당 오류")
    check(rec["targetSec"] == 120 and rec["sets"] == 2, "10×10 기록 목표/판수 오류")
    check(rec["date"] == "2026-12-02", "기록 날짜 오류")
    check(rec["sheetNo"] == "261202-20202", "기록에 문제번호가 붙지 않음")
    check(rec["op"] == "+" and rec["kind"] == "grid10", "기록의 종류/연산 오류")
    rec2 = _j(ctx, "Records.recordFromSheet(%s,{min:2,sec:0,wrong:1},{date:'2026-12-01',seq:2})" %
              json.dumps(_list_sheet(10), ensure_ascii=False))
    check(rec2["total"] == 10 and rec2["timeSec"] == 120, "일반 연산 기록 오류")
    check(rec2["perSetSec"] is None and rec2["targetSec"] is None, "일반 연산에 판당/목표가 붙음")
    rec3 = _j(ctx, "Records.recordFromSheet(%s,{wrong:0},{date:'2026-12-01',seq:3})" %
              json.dumps(_list_sheet(10), ensure_ascii=False))
    check(rec3["timeSec"] is None, "시간을 비웠는데 값이 들어감")
    rec4 = _j(ctx, "Records.recordFromSheet(%s,{min:0,sec:0,wrong:0,sets:1},{date:'2026-12-01',seq:4})" %
              json.dumps(_grid_sheet(), ensure_ascii=False))
    check(rec4["total"] == 100 and rec4["perSetSec"] is None, "1판·시간없음 처리 오류")

    # ---------- 날짜별 묶기 ----------
    raw = [
        {"date": "2026-12-01", "typeId": "m31a-add-carry1-h", "title": "초3-1", "subtitle": "받아올림 1회",
         "total": 20, "correct": 10, "timeSec": 100},
        {"date": "2026-12-01", "typeId": "m31a-add-carry1-h", "title": "초3-1", "subtitle": "받아올림 1회",
         "total": 20, "correct": 18, "timeSec": 140},
        {"date": "2026-12-02", "typeId": "m31a-add-carry1-h", "title": "초3-1", "subtitle": "받아올림 1회",
         "total": 20, "correct": 20, "timeSec": 90},
        {"date": "2026-12-02", "typeId": "g10-add", "kind": "grid10", "sets": 2, "total": 200,
         "correct": 198, "timeSec": 220},
    ]
    items = _migrate(ctx, raw)["items"]
    calc = _j(ctx, "Records.filter(%s,{mode:'calc'})" % json.dumps(items, ensure_ascii=False))
    grid = _j(ctx, "Records.filter(%s,{mode:'grid'})" % json.dumps(items, ensure_ascii=False))
    check(len(calc) == 3 and len(grid) == 1, "종류별 나누기 오류 (%d/%d)" % (len(calc), len(grid)))
    series = _j(ctx, "Records.daySeries(%s,{})" % json.dumps(calc, ensure_ascii=False))
    check([p["date"] for p in series] == ["2026-12-01", "2026-12-02"], "날짜 오름차순 오류")
    check(series[0]["timeSec"] == 120, "같은 날 시간 평균 오류 (%s)" % series[0]["timeSec"])
    check(abs(series[0]["errorRate"] - 30) < 1e-9, "같은 날 오답률 가중 오류 (%s)" % series[0]["errorRate"])
    check(series[0]["count"] == 2 and series[0]["label"] == "12/1", "날짜 라벨/건수 오류")
    check(series[1]["timeSec"] == 90 and abs(series[1]["errorRate"]) < 1e-9, "둘째 날 값 오류")
    gs = _j(ctx, "Records.daySeries(%s,{limit:1})" % json.dumps(grid, ensure_ascii=False))
    check(len(gs) == 1 and gs[0]["timeSec"] == 110, "10×10 판당(220÷2) 계산 오류 (%s)" % gs[0]["timeSec"])
    check(abs(gs[0]["errorRate"] - 1) < 1e-9, "10×10 오답률 계산 오류")
    st = _j(ctx, "Records.stats(%s)" % json.dumps(grid, ensure_ascii=False))
    check(st["avgSec"] == 110 and st["bestSec"] == 110 and st["n"] == 1, "통계 요약 오류")

    # ---------- 약한 단원 ----------
    raw2 = [
        {"date": "2026-12-01", "typeId": "t-a", "menuId": "t-a", "title": "A", "total": 20, "correct": 12},
        {"date": "2026-12-02", "typeId": "t-b", "menuId": "t-b", "title": "B", "total": 20, "correct": 18},
        {"date": "2026-12-02", "typeId": "t-c", "menuId": "t-c", "title": "C", "total": 20, "correct": 20},
        {"date": "2026-12-02", "typeId": "t-d", "menuId": "t-d", "title": "D", "total": 4, "correct": 0},
    ]
    items2 = _migrate(ctx, raw2)["items"]
    weak = _j(ctx, "Records.weakUnits(%s,5)" % json.dumps(items2, ensure_ascii=False))
    check([w["typeId"] for w in weak] == ["t-a", "t-b"], "약한 단원 정렬 오류 %s" % [w["typeId"] for w in weak])
    check(abs(weak[0]["errorRate"] - 40) < 1e-9, "약한 단원 오답률 오류")
    check(len(_j(ctx, "Records.unitStats(%s)" % json.dumps(items2, ensure_ascii=False))) == 4, "단원 묶기 오류")
    byop = _j(ctx, "Records.filter(%s,{mode:'grid',op:'+'}).length" % json.dumps(items, ensure_ascii=False))
    check(byop == 1, "10×10 덧셈 필터 오류")
    check(_j(ctx, "Records.filter(%s,{mode:'grid',op:'×'}).length" % json.dumps(items, ensure_ascii=False)) == 0,
          "빈 필터 결과 오류")

    # ---------- 눈금/그래프 ----------
    sc = _j(ctx, "Records.scaleFor([155,90],'time',120)")
    check(sc["min"] == 0 and sc["max"] >= 155, "시간 눈금 최대값 오류")
    check(120 in sc["ticks"], "시간 눈금에 목표선(120)이 없음 %s" % sc["ticks"])
    sc2 = _j(ctx, "Records.scaleFor([3],'rate',null)")
    check(sc2["max"] > 3 and sc2["ticks"][0] == 0, "오답률 눈금 오류")
    sc3 = _j(ctx, "Records.scaleFor([60],'time',120)")
    check(sc3["max"] >= 120 and 120 in sc3["ticks"], "목표선만 있는 눈금 오류 %s" % sc3)

    svg = ctx.eval("Records.svgChart({points:[{label:'12/1',value:155},{label:'12/2',value:118},"
                   "{label:'12/3',value:105}],target:120,kind:'time'})")
    check("<svg" in svg and "viewBox=\"0 0 340" in svg, "그래프 svg 생성 실패")
    check("ch-target" in svg, "그래프에 2분 목표 점선이 없음")
    check("ch-ytick goal" in svg, "목표 눈금(2:00)이 표시되지 않음")
    check("2:00" in svg, "목표 시간이 그래프에 없음")
    check(svg.count("<circle") == 3, "점 개수 오류 (%d)" % svg.count("<circle"))
    check("<polyline" in svg and "ch-line" in svg, "꺾은선이 없음")
    check("2:35" in svg and "1:45" in svg, "값 라벨(시간) 오류")
    check("NaN" not in svg and "undefined" not in svg, "그래프에 NaN/undefined")
    check(svg.count("12/" ) >= 3, "날짜 라벨이 부족함")

    rate_svg = ctx.eval("Records.svgChart({points:[{label:'12/1',value:5},{label:'12/2',value:2.5}],kind:'rate'})")
    check("ch-target" not in rate_svg, "오답률 그래프에 목표선이 들어감")
    check("2.5%" in rate_svg and "5%" in rate_svg, "오답률 라벨 오류")
    check("NaN" not in rate_svg, "오답률 그래프에 NaN")

    one = ctx.eval("Records.svgChart({points:[{label:'12/2',value:110}],target:120,kind:'time'})")
    check(one.count("<circle") == 1 and "NaN" not in one, "점 하나 그래프 오류")
    many = ctx.eval("Records.svgChart({points:%s,target:120,kind:'time'})" %
                    json.dumps([{"label": "12/%d" % (i + 1), "value": 150 - i * 3} for i in range(20)]))
    check("NaN" not in many and many.count("<text") < 60, "점이 많을 때 라벨이 겹침")
    none = ctx.eval("Records.svgChart({points:[{label:'12/1',value:null}],target:120,kind:'time'})")
    check(none == "", "값이 없는데 그래프를 그렸음")


# ---------------------------------------------------------------- 회차별 그래프 · 기기 간 동기화
def test_round_sync(ctx):
    # ---------- 같은 날 여러 판 → 판마다 점 ----------
    raw = [
        {"date": "2026-12-06", "ts": "2026-12-06T09:00:00", "typeId": "g10-add", "kind": "grid10",
         "sets": 1, "total": 100, "correct": 92, "timeSec": 140},
        {"date": "2026-12-06", "ts": "2026-12-06T09:05:00", "typeId": "g10-add", "kind": "grid10",
         "sets": 1, "total": 100, "correct": 96, "timeSec": 128},
        {"date": "2026-12-06", "ts": "2026-12-06T09:10:00", "typeId": "g10-add", "kind": "grid10",
         "sets": 1, "total": 100, "correct": 100, "timeSec": 115},
        {"date": "2026-12-07", "ts": "2026-12-07T09:00:00", "typeId": "g10-mul", "kind": "grid10",
         "sets": 1, "total": 100, "correct": 90, "timeSec": 150},
        {"date": "2026-12-07", "ts": "2026-12-07T09:08:00", "typeId": "g10-mul", "kind": "grid10",
         "sets": 1, "total": 100, "correct": 95, "timeSec": 133},
    ]
    items = _migrate(ctx, raw)["items"]
    grid = _j(ctx, "Records.filter(%s,{mode:'grid'})" % json.dumps(items, ensure_ascii=False))
    rs = _j(ctx, "Records.roundSeries(%s,{})" % json.dumps(grid, ensure_ascii=False))
    check(len(rs) == 5, "회차별 점이 5개가 아님 (%d)" % len(rs))
    check([p["timeSec"] for p in rs] == [140, 128, 115, 150, 133], "회차별 시간 순서 오류 %s" % [p["timeSec"] for p in rs])
    check([p["label"] for p in rs] == ["12/6", "", "", "12/7", ""], "회차별 날짜 라벨 오류 %s" % [p["label"] for p in rs])
    check([p["newDay"] for p in rs] == [True, False, False, True, False], "난이도 구분 오류")
    check(abs(rs[0]["errorRate"] - 8) < 1e-9 and abs(rs[2]["errorRate"]) < 1e-9, "회차별 오답률 오류")
    check(_j(ctx, "Records.dayCount(%s)" % json.dumps(grid, ensure_ascii=False)) == 2, "푼 날 수 오류")

    # 필터가 회차 그래프에도 그대로 적용되는지
    plus = _j(ctx, "Records.filter(%s,{mode:'grid',op:'+'})" % json.dumps(items, ensure_ascii=False))
    plus_rs = _j(ctx, "Records.roundSeries(%s,{})" % json.dumps(plus, ensure_ascii=False))
    check(len(plus_rs) == 3 and all(p["label"] != "" for p in plus_rs[:1]), "덧셈만 보기 회차 오류 (%d)" % len(plus_rs))
    recent = _j(ctx, "Records.filter(%s,{mode:'grid',op:'all',days:1,today:'2026-12-07'})" % json.dumps(items, ensure_ascii=False))
    recent_rs = _j(ctx, "Records.roundSeries(%s,{})" % json.dumps(recent, ensure_ascii=False))
    check(len(recent_rs) == 2 and recent_rs[0]["label"] == "12/7", "기간(7일·30일) 필터 회차 오류")
    lim = _j(ctx, "Records.roundSeries(%s,{limit:2})" % json.dumps(grid, ensure_ascii=False))
    check(len(lim) == 2 and lim[0]["timeSec"] == 150 and lim[0]["label"] == "12/7", "회차 개수 제한·라벨 오류")

    # ---------- 그래프: 같은 날 점 3개가 선으로 이어지고 날짜는 한 번만 ----------
    svg = ctx.eval("Records.svgChart({points:%s,target:120,kind:'time'})" %
                   json.dumps([{"label": p["label"], "value": p["timeSec"]} for p in rs]))
    check(svg.count("<circle") == 5, "회차 그래프 점 개수 오류 (%d)" % svg.count("<circle"))
    check("<polyline" in svg and "ch-line" in svg, "회차 그래프에 꺾은선이 없음")
    check(svg.count("12/6") == 1 and svg.count("12/7") == 1, "날짜 라벨이 겹쳐 여러 번 나옴")
    check("2:20" in svg and "2:08" in svg and "2:30" in svg and "2:13" in svg, "회차 값 라벨 오류")
    check(svg.count("ch-dayline") == 1, "날이 바뀌는 세로선 오류 (%d)" % svg.count("ch-dayline"))
    check("NaN" not in svg and "undefined" not in svg, "회차 그래프에 NaN/undefined")

    # 점이 아주 많아도 라벨이 터지지 않는지 (30일 × 3판)
    many = []
    for d in range(1, 25):
        for k in range(3):
            many.append({"label": ("12/%d" % d) if k == 0 else "", "value": 150 - d * 2 - k})
    many_svg = ctx.eval("Records.svgChart({points:%s,target:120,kind:'time'})" % json.dumps(many))
    check(many_svg.count("<circle") == 72, "많은 회차 점 개수 오류 (%d)" % many_svg.count("<circle"))
    check(many_svg.count("ch-xtick") <= 7, "많을 때 날짜 라벨이 너무 많음 (%d)" % many_svg.count("ch-xtick"))
    check(many_svg.count("<text") < 60, "많을 때 글자가 너무 많음")
    check("NaN" not in many_svg, "많은 회차 그래프에 NaN")

    # ---------- 기록 합치기 (id 기준 중복 제거 · 지운 기록 반영) ----------
    local = [
        {"id": "a", "date": "2026-12-06", "ts": "2026-12-06T09:00:00", "timeSec": 140},
        {"id": "b", "date": "2026-12-06", "ts": "2026-12-06T09:05:00", "timeSec": None},
    ]
    remote = [
        {"id": "b", "date": "2026-12-06", "ts": "2026-12-06T09:05:00", "timeSec": 128},
        {"id": "c", "date": "2026-12-07", "ts": "2026-12-07T09:00:00", "timeSec": 115},
    ]
    merged = _j(ctx, "Sync.mergeRecords(%s,%s,[])" % (json.dumps(local), json.dumps(remote)))
    check([r["id"] for r in merged] == ["a", "b", "c"], "기록 병합·중복 제거 오류 %s" % [r["id"] for r in merged])
    check(merged[1]["timeSec"] == 128, "같은 판의 빈 시간을 채우지 않음")
    again = _j(ctx, "Sync.mergeRecords(%s,%s,[])" % (json.dumps(merged), json.dumps(remote)))
    check(len(again) == 3, "두 번 합쳐도 늘어나지 않아야 함 (%d)" % len(again))
    withdel = _j(ctx, "Sync.mergeRecords(%s,%s,['b'])" % (json.dumps(merged), json.dumps(remote)))
    check([r["id"] for r in withdel] == ["a", "c"], "지운 기록이 되살아남 %s" % [r["id"] for r in withdel])
    check(_j(ctx, "Sync.mergeRecords([],%s,[]).length" % json.dumps(remote)) == 2, "빈 기기에서 불러오기 오류")
    check(_j(ctx, "Sync.mergeRecords(%s,[],[]).length" % json.dumps(local)) == 2, "빈 시트에서 기기 기록 유지 오류")

    # ---------- 주소·암호·요청 만들기 ----------
    u1 = _j(ctx, "Sync.normalizeUrl('  https://script.google.com/macros/s/AKfy/exec  ')")
    check(u1 == "https://script.google.com/macros/s/AKfy/exec", "주소 정리 오류: %s" % u1)
    u2 = _j(ctx, "Sync.normalizeUrl('https://script.google.com/macros/s/AKfy/dev')")
    check(u2.endswith("/exec"), "dev 주소를 exec 로 바꾸지 못함: %s" % u2)
    u3 = _j(ctx, "Sync.normalizeUrl('https://script.google.com/macros/s/AKfy/exec?x=1')")
    check(u3 == "https://script.google.com/macros/s/AKfy/exec", "주소 뒤 물음표를 떼지 못함: %s" % u3)
    p1 = _j(ctx, "Sync.parseSyncParams('?sync=https%3A%2F%2Fscript.google.com%2Fmacros%2Fs%2FAKfy%2Fexec&pin=4788','')")
    check(p1 and p1["url"] == "https://script.google.com/macros/s/AKfy/exec" and p1["pin"] == "4788", "원클릭 링크 해석 오류")
    p2 = _j(ctx, "Sync.parseSyncParams('','#sync=https%3A%2F%2Fscript.google.com%2Fmacros%2Fs%2FAKfy%2Fexec&pin=4788')")
    check(p2 and p2["pin"] == "4788", "해시 원클릭 링크 해석 오류")
    check(_j(ctx, "Sync.parseSyncParams('?pin=4788','')") is None, "암호만 있으면 연결 링크로 보면 안 됨")
    check(_j(ctx, "Sync.parseSyncParams('','')") is None, "빈 주소에서 링크가 생김")
    check(_j(ctx, "Sync.parseSyncParams('?tab=exam','') ") is None, "관계없는 파라미터를 연결로 봄")
    body = json.loads(ctx.eval("Sync.buildUpsertBody('4788',%s,['x'],'2026-12-06T10:00:00.000Z')" %
                              json.dumps(remote)))
    check(body["action"] == "upsert" and body["pin"] == "4788", "올리기 요청 형식 오류")
    check(len(body["items"]) == 2 and body["deleted"] == ["x"], "올리기 요청 내용 오류")
    check(body["updatedAt"] == "2026-12-06T10:00:00.000Z", "올리기 시각 오류")
    pull_url = ctx.eval("Sync.buildPullUrl('https://script.google.com/macros/s/AKfy/exec','4788')")
    check("action=pull" in pull_url and "pin=4788" in pull_url, "받기 주소 오류: %s" % pull_url)
    ok_js = json.dumps("{\"ok\": true}")
    check(json.loads(ctx.eval("JSON.stringify(Sync.parseJson(%s))" % ok_js))["ok"] is True, "JSON 읽기 오류")
    check(ctx.eval("Sync.parseJson('<html>로그인</html>')") is None, "HTML 을 JSON 으로 읽음")
    check("동기화 암호" in ctx.eval("Sync.errorText('pin','')"), "암호 오류 안내 문구 없음")


# ---------------------------------------------------------------- 회차별 그래프 · 기기 간 동기화 끝


# ---------------------------------------------------------------- 10×10 바로 풀기
def test_solver(ctx):
    def j(expr):
        return _j(ctx, expr)

    # ---------- 표 → 칸 (덧셈·뺄셈·곱셈 모두) ----------
    for tid, fn in (("g10-add", lambda a, b: a + b),
                    ("g10-sub20", lambda a, b: a - b),
                    ("g10-mul", lambda a, b: a * b)):
        sheet = gen(ctx, tid, "261204-31337", 2)
        sjs = json.dumps(sheet, ensure_ascii=False)
        check(j("Solve.setCountOf(%s)" % sjs) == 2, "%s 판 수 오류" % tid)
        for si in range(2):
            gjs = json.dumps(sheet["problems"][si], ensure_ascii=False)
            check(j("Solve.gridOf(%s,%d).op" % (sjs, si)) == sheet["problems"][si]["op"],
                  "%s %d판 연산 기호 오류" % (tid, si + 1))
            cells = j("Solve.cellsOf(%s)" % gjs)
            check(len(cells) == 100, "%s %d판 칸 수가 100이 아님 (%d)" % (tid, si + 1, len(cells)))
            grid = sheet["problems"][si]
            bad = 0
            for k, c in enumerate(cells):
                r, col = divmod(k, 10)
                if c["answer"] != fn(grid["cols"][col], grid["rows"][r]):
                    bad += 1
                if c["row"] != r or c["col"] != col:
                    bad += 1
                if c["a"] != grid["cols"][col] or c["b"] != grid["rows"][r]:
                    bad += 1
            check(bad == 0, "%s %d판 칸 정답·위치 오류 %d개" % (tid, si + 1, bad))
    check(j("Solve.gridOf(null,0)") is None, "문제지가 없는데 표가 나옴")
    check(j("Solve.cellsOf(null)") == [], "표가 없는데 칸이 나옴")
    check(j("Solve.answerOf('+',7,8)") == 15 and j("Solve.answerOf('×',7,8)") == 56,
          "Solve.answerOf 오류")
    check(j("Solve.answerOf('-',12,3)") == 9, "Solve.answerOf 뺄셈 오류")
    check(j("Solve.labelOf({a:7,op:'×',b:8})") == "7 × 8", "상태바 문제 표시 오류")
    check(j("Solve.labelOf(null)") == "", "빈 칸 문제 표시 오류")

    # ---------- 숫자 입력 ----------
    check(j("Solve.digitsOf('12a34')") == "123", "숫자만 남기기 오류")
    check(j("Solve.digitsOf('12345')") == "123", "세 자리 제한 오류")
    check(j("Solve.digitsOf(null)") == "", "빈 입력 오류")
    check(j("Solve.digitsOf('007')") == "007", "앞자리 0 처리 오류")

    # ---------- 채점 ----------
    cells = [{"i": i, "row": i // 10, "col": i % 10, "a": i, "b": 1, "op": "+", "answer": i + 1}
             for i in range(100)]
    inputs = [str(i + 1) for i in range(100)]
    inputs[0] = "99"     # 틀린 칸
    inputs[1] = ""       # 안 쓴 칸
    inputs[2] = "003"    # 앞자리 0 을 붙여도 맞음
    res = j("Solve.grade(%s,%s)" % (json.dumps(cells), json.dumps(inputs)))
    check(res["total"] == 100, "채점 총 칸 수 오류")
    check(res["correct"] == 98, "맞은 칸 수 오류 (%d)" % res["correct"])
    check(res["wrong"] == 1, "틀린 칸 수 오류 (%d)" % res["wrong"])
    check(res["blank"] == 1, "안 쓴 칸 수 오류 (%d)" % res["blank"])
    check(res["filled"] == 99, "쓴 칸 수 오류")
    check(abs(res["errorRate"] - 2.0) < 1e-9, "채점 오답률 오류 (%s)" % res["errorRate"])
    check(res["marks"][0]["status"] == "no" and res["marks"][0]["given"] == "99" and
          res["marks"][0]["answer"] == 1, "틀린 칸 표시 오류")
    check(res["marks"][1]["status"] == "blank" and res["marks"][1]["answer"] == 2, "안 쓴 칸 표시 오류")
    check(res["marks"][2]["status"] == "ok", "앞자리 0 정답 처리 오류")
    check(res["marks"][99]["status"] == "ok", "마지막 칸 채점 오류")
    empty = j("Solve.grade(%s,[])" % json.dumps(cells))
    check(empty["correct"] == 0 and empty["blank"] == 100 and abs(empty["errorRate"] - 100) < 1e-9,
          "빈 답 채점 오류")
    # 기록은 100칸을 다 채운 판만 남긴다
    full = j("Solve.grade(%s,%s)" % (json.dumps(cells), json.dumps([str(i + 1) for i in range(100)])))
    check(full["blank"] == 0 and j("Solve.shouldSave(%s)" % json.dumps(full)) is True,
          "다 채운 판을 기록하지 않음")
    check(j("Solve.shouldSave(%s)" % json.dumps(res)) is False, "안 쓴 칸이 있는데 기록하려 함")
    check(j("Solve.shouldSave(%s)" % json.dumps(empty)) is False, "빈 답을 기록하려 함")
    partial = j("Solve.grade(%s,%s)" % (json.dumps(cells),
                                        json.dumps([str(i + 1) for i in range(10)] + [""] * 90)))
    check(partial["blank"] == 90 and j("Solve.shouldSave(%s)" % json.dumps(partial)) is False,
          "중간 채점이 기록 대상이 됨 (%d칸 비었음)" % partial["blank"])
    check(j("Solve.shouldSave(null)") is False, "빈 결과가 기록 대상이 됨")

    # ---------- 자동 넘김: 정답 자리수만큼 치면 채점 ----------
    c56 = {"a": 7, "op": "×", "b": 8, "answer": 56}
    c7 = {"a": 7, "op": "×", "b": 1, "answer": 7}
    c100 = {"a": 10, "op": "×", "b": 10, "answer": 100}
    check(j("Solve.isComplete(%s,'5')" % json.dumps(c56)) is False, "'5' 인데 다 쳤다고 봄")
    check(j("Solve.isComplete(%s,'56')" % json.dumps(c56)) is True, "'56' 인데 다 안 쳤다고 봄")
    check(j("Solve.isComplete(%s,'7')" % json.dumps(c7)) is True, "한 자리 정답인데 다 안 쳤다고 봄")
    check(j("Solve.isComplete(%s,'')" % json.dumps(c56)) is False, "빈 입력인데 다 쳤다고 봄")
    check(j("Solve.judgeCell(%s,'5')" % json.dumps(c56)) == "wait", "중간 입력에 채점함")
    check(j("Solve.judgeCell(%s,'56')" % json.dumps(c56)) == "ok", "정답인데 ok 가 아님")
    check(j("Solve.judgeCell(%s,'15')" % json.dumps(c56)) == "no", "오답인데 no 가 아님")
    check(j("Solve.judgeCell(%s,'7')" % json.dumps(c7)) == "ok", "한 자리 정답 판정 오류")
    check(j("Solve.judgeCell(%s,'10')" % json.dumps(c100)) == "wait", "세 자리 정답 중간에 채점함")
    check(j("Solve.judgeCell(%s,'100')" % json.dumps(c100)) == "ok", "100 판정 오류")
    check(j("Solve.judgeCell(%s,'')" % json.dumps(c56)) == "wait", "빈 답에 채점함")
    check(j("Solve.judgeCell(null,'56')") == "wait", "없는 칸에 채점함")

    # ---------- 자동 넘김: 다음 칸 고르기 ----------
    cells100 = [{"i": i, "row": i // 10, "col": i % 10, "answer": i} for i in range(100)]
    blanks = [""] * 100
    check(j("Solve.advanceIndex(%s,%s,0)" % (json.dumps(cells100), json.dumps(blanks))) == 1,
          "다음 칸 이동 오류")
    nearly = ["9"] * 100
    nearly[37] = ""
    check(j("Solve.advanceIndex(%s,%s,12)" % (json.dumps(cells100), json.dumps(nearly))) == 37,
          "안 쓴 칸으로 건너뛰지 못함")
    full_inputs = ["9"] * 100
    check(j("Solve.advanceIndex(%s,%s,99)" % (json.dumps(cells100), json.dumps(full_inputs))) == 0,
          "마지막 칸 다음이 처음으로 안 감")
    check(j("Solve.advanceIndex([],[],0)") == 0, "빈 표에서 다음 칸 오류")

    # ---------- ⌫ 로 방금 칸 되돌아가기 ----------
    check(j("Solve.prevFilled(%s,5)" % json.dumps(["", "", "", "", "", "", ""])) == -1,
          "안 쓴 칸만 있는데 되돌아갈 칸이 있음")
    check(j("Solve.prevFilled(%s,5)" % json.dumps(["a", "", "", "b", "", "", ""])) == 3,
          "가장 가까운 앞 칸으로 안 감")
    check(j("Solve.prevFilled(%s,0)" % json.dumps(["a", "b"])) == -1, "첫 칸에서 앞으로 감김")

    # ---------- 미리보기 문제 글자 ----------
    peek_cells = [{"a": 7, "op": "×", "b": 8}, {"a": 6, "op": "×", "b": 9}, {"a": 5, "op": "×", "b": 4}]
    check(j("Solve.peekLabel(%s,0,1)" % json.dumps(peek_cells)) == "6 × 9", "다음 문제 미리보기 오류")
    check(j("Solve.peekLabel(%s,0,2)" % json.dumps(peek_cells)) == "5 × 4", "다다음 문제 미리보기 오류")
    check(j("Solve.peekLabel(%s,2,1)" % json.dumps(peek_cells)) == "7 × 8", "끝에서 처음으로 안 감")
    check(j("Solve.peekLabel([],0,1)") == "", "빈 표 미리보기 오류")

    # ---------- 시간 표시 · 목표 ----------
    check(j("Solve.fmtSec(42)") == "42초", "초 표시 오류")
    check(j("Solve.fmtSec(0)") == "0초", "0초 표시 오류")
    check(j("Solve.fmtSec(125)") == "125초", "두 자리 분 초 표시 오류")
    check(j("Solve.fmtClock(75)") == "01:15", "분:초 표시 오류")
    check(j("Solve.fmtClock(0)") == "00:00", "0:00 표시 오류")
    check(j("Solve.fmtClock(605)") == "10:05", "10분 표시 오류")
    g_ok = j("Solve.goal(75,120)")
    check(g_ok["achieved"] is True and g_ok["diffSec"] == 45 and "달성" in g_ok["text"],
          "2분 목표 달성 판정 오류")
    g_no = j("Solve.goal(135,120)")
    check(g_no["achieved"] is False and g_no["diffSec"] == 15 and "느려요" in g_no["text"],
          "2분 목표 미달 판정 오류")
    check(j("Solve.goal(120,120).achieved") is True, "딱 2분은 달성")

    # ---------- 채점 결과 → 기록 ----------
    inp = j("Solve.recordInput(%s,75)" % json.dumps(res))
    check(inp["total"] == 100 and inp["wrong"] == 2 and inp["sets"] == 1 and inp["timeSec"] == 75,
          "기록 입력값 오류 %s" % inp)
    rec = j("Records.recordFromSheet(%s,%s,{date:'2026-12-04',seq:11})" %
            (json.dumps(_grid_sheet(), ensure_ascii=False), json.dumps(inp)))
    check(rec["total"] == 100 and rec["correct"] == 98 and rec["wrong"] == 2, "바로 풀기 기록 값 오류")
    check(rec["timeSec"] == 75 and rec["perSetSec"] == 75, "바로 풀기 기록 시간 오류 (%s)" % rec["perSetSec"])
    check(rec["targetSec"] == 120 and rec["sets"] == 1, "바로 풀기 기록 목표/판수 오류")
    check(rec["kind"] == "grid10" and rec["op"] == "+", "바로 풀기 기록 종류 오류")
    check(rec["sheetNo"] == "261202-20202", "바로 풀기 기록 문제번호 오류")

    # ---------- 한 달(30일) 창 ----------
    check(j("Solve.windowStart('2026-12-04',30)") == "2026-11-05", "30일 창 시작 오류")
    check(j("Solve.windowStart('2026-03-01',7)") == "2026-02-23", "7일 창 시작 오류")
    check(j("Solve.windowStart('2026-12-04',1)") == "2026-12-04", "1일 창 시작 오류")
    check(j("Records.isoShift('2026-12-04',-29)") == "2026-11-05", "isoShift 오류")
    check(j("Records.isoShift('2026-01-02',-2)") == "2025-12-31", "isoShift 해 넘김 오류")

    raw = [
        {"date": "2026-12-04", "typeId": "g10-add", "kind": "grid10", "sets": 1, "total": 100, "correct": 96, "timeSec": 95},
        {"date": "2026-12-01", "typeId": "g10-mul", "kind": "grid10", "sets": 1, "total": 100, "correct": 90, "timeSec": 150},
        {"date": "2026-11-10", "typeId": "g10-add", "kind": "grid10", "sets": 1, "total": 100, "correct": 88, "timeSec": 160},
        {"date": "2026-10-20", "typeId": "g10-add", "kind": "grid10", "sets": 1, "total": 100, "correct": 80, "timeSec": 200},
    ]
    items = _migrate(ctx, raw)["items"]
    ijs = json.dumps(items, ensure_ascii=False)
    check(j("Records.filter(%s,{mode:'grid',days:7,today:'2026-12-04'}).length" % ijs) == 2,
          "최근 7일 필터 오류")
    check(j("Records.filter(%s,{mode:'grid',days:30,today:'2026-12-04'}).length" % ijs) == 3,
          "한 달(30일) 필터 오류")
    check(j("Records.filter(%s,{mode:'grid'}).length" % ijs) == 4, "전체 필터 오류")
    window = j("Records.filter(%s,{mode:'grid',days:30,today:'2026-12-04'})" % ijs)
    check(window[0]["date"] == "2026-11-10" and window[-1]["date"] == "2026-12-04",
          "한 달 창 정렬 오류 %s" % [w["date"] for w in window])
    series = j("Records.daySeries(%s,{limit:30})" % json.dumps(window, ensure_ascii=False))
    check(len(series) == 3, "한 달 날짜별 묶기 오류 (%d)" % len(series))
    check(series[-1]["timeSec"] == 95 and abs(series[-1]["errorRate"] - 4) < 1e-9, "한 달 그래프 값 오류")
    check(series[0]["label"] == "11/10", "한 달 날짜 라벨 오류")

    month_svg = ctx.eval("Records.svgChart({points:%s,target:120,kind:'time'})" %
                         json.dumps([{"label": "11/%02d" % ((i % 28) + 1), "value": 95 + i * 3} for i in range(30)]))
    check("<svg" in month_svg and "NaN" not in month_svg and "undefined" not in month_svg,
          "30일 그래프 생성 오류")
    check("ch-target" in month_svg and "2:00" in month_svg, "30일 그래프에 2분 목표선이 없음")
    check(month_svg.count("<circle") == 30, "30일 그래프 점 개수 오류")
    check(month_svg.count("<text") < 80, "30일 그래프 라벨이 너무 많음")


# ---------------------------------------------------------------- 화면 연결

def test_wiring():
    html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    sw = open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read()
    app = open(os.path.join(ROOT, "assets", "app.js"), encoding="utf-8").read()
    check("assets/records.js" in html, "index.html 에 records.js 가 없음")
    check(html.find("records.js") < html.find("assets/app.js"), "records.js 가 app.js 보다 뒤에 있음")
    check("'./assets/records.js'" in sw, "sw.js 캐시 목록에 records.js 가 없음")
    check("'./assets/sync.js'" in sw, "sw.js 캐시 목록에 sync.js 가 없음")
    check("math-practice-v14" in sw, "sw.js 캐시 버전이 v14 가 아님")
    check('id="recOverlay"' in html and 'id="recBody"' in html, "기록 화면 요소가 없음")
    for name in re.findall(r'assets/[a-z.]+\.(?:js|css)', html):
        check(os.path.exists(os.path.join(ROOT, name)), "%s 파일이 없음" % name)
    for key in ("mathPractice.records.v2", "openRecords", "weakUnits", "svgChart", "recTypeSel"):
        check(key in app, "app.js 에 %s 가 없음" % key)
    check("newSheet" in app and "buildSheets" in app, "기존 기능이 사라짐")

    # ---------- 회차별 그래프·기기 동기화 연결 ----------
    check("assets/sync.js" in html, "index.html 에 sync.js 가 없음")
    check(html.find("assets/sync.js") < html.find("assets/app.js"), "sync.js 가 app.js 보다 뒤에 있음")
    for key in ("roundSeries", "syncBarHTML", "syncSettingsHTML", "runSync", "scheduleSync",
                "maybePull", "connectSync", "importBackup"):
        check(key in app, "app.js 에 %s 가 없음" % key)
    check("Records.daySeries" not in app, "app.js 가 아직 날짜 평균(daySeries) 그래프를 씀")
    check("data-op" in app and "data-period" in app, "회차 그래프에 연산·기간 필터가 없음")
    check('id="syncBadge"' in app or "syncBadge" in app, "동기화 상태 배지가 없음")

    # ---------- 심화·경시 탭 연결 ----------
    for name in ("assets/figures.js", "assets/exam-core.js", "assets/exam-low.js",
                 "assets/exam-high.js", "assets/exam-g4-think.js", "assets/exam-g4-6.js",
                 "assets/exam-g5-think.js", "assets/exam-g6-think.js", "assets/exam-sets.js"):
        check(name in html, "index.html 에 %s 가 없음" % name)
        check(("'./%s'" % name) in sw, "sw.js 캐시 목록에 %s 가 없음" % name)
        check(html.find(name) < html.find("assets/app.js"), "%s 가 app.js 보다 뒤에 있음" % name)
    check('data-tab="exam"' in html and 'id="panel-exam"' in html, "심화·경시 탭이 없음")
    check('id="examGradeChips"' in html and 'id="examMonthChips"' in html, "학년·월 선택 요소가 없음")
    check("renderExam" in app and "examTypeId" in app, "app.js 에 심화·경시 연결이 없음")

    # ---------- 10×10 바로 풀기 화면 연결 ----------
    check("assets/solve.js" in html, "index.html 에 solve.js 가 없음")
    check("assets/solver.js" in html, "index.html 에 solver.js 가 없음")
    check(html.find("solve.js") < html.find("assets/app.js"), "solve.js 가 app.js 보다 뒤에 있음")
    check(html.find("solver.js") < html.find("assets/app.js"), "solver.js 가 app.js 보다 뒤에 있음")
    check("'./assets/solve.js'" in sw and "'./assets/solver.js'" in sw, "sw.js 캐시 목록에 새 파일이 없음")
    check('id="btnSolve"' in html and "화면에서 바로 풀기" in html, "바로 풀기 버튼이 없음")
    check('id="solveOverlay"' in html and 'id="svBody"' in html, "바로 풀기 화면 요소가 없음")
    check("openSolver" in app and "Solver.open" in app, "app.js 에 바로 풀기 연결이 없음")
    check("recView.period" in app and "data-period" in app, "기간(한 달) 전환이 없음")
    for key in ("svClock", "sv-pad", "채점하기", "다음 칸", "svNext", "sv-peek"):
        check(key in html or key in open(os.path.join(ROOT, "assets", "solver.js"), encoding="utf-8").read(),
              "solver 화면에 %s 가 없음" % key)
    check("btnSolve" in app, "app.js 가 바로 풀기 버튼을 쓰지 않음")


# ---------------------------------------------------------------- 앱스 스크립트(시트 동기화 코드) 시험
GS_MOCK = r"""
var __props = {};
var __store = { sheets: [], seq: 0 };
function __makeSheet(name) {
  var sh = { name: name, rows: [], frozen: 0 };
  sh.clearContents = function () { sh.rows = []; };
  sh.getLastRow = function () { var n = 0; for (var i = 0; i < sh.rows.length; i++) { if (sh.rows[i] && sh.rows[i].length) n = i + 1; } return n; };
  sh.setFrozenRows = function (n) { sh.frozen = n; };
  sh.getRange = function (r, c, nr, nc) {
    return {
      setValues: function (vals) {
        for (var i = 0; i < vals.length; i++) {
          var ri = r - 1 + i;
          if (!sh.rows[ri]) sh.rows[ri] = [];
          for (var j = 0; j < vals[i].length; j++) sh.rows[ri][c - 1 + j] = vals[i][j];
        }
      },
      getValues: function () {
        var out = [];
        for (var i = 0; i < nr; i++) {
          var row = sh.rows[r - 1 + i] || [];
          var line = [];
          for (var j = 0; j < nc; j++) line.push(row[c - 1 + j] === undefined ? '' : row[c - 1 + j]);
          out.push(line);
        }
        return out;
      }
    };
  };
  __store.sheets.push(sh);
  return sh;
}
function __ssObj(name) {
  var ss = { name: name, getId: function () { return 'MOCK-ID'; } };
  ss.getSheetByName = function (n) {
    for (var i = 0; i < __store.sheets.length; i++) if (__store.sheets[i].name === n) return __store.sheets[i];
    return null;
  };
  ss.insertSheet = function (n) { return __makeSheet(n); };
  return ss;
}
var __ss = __ssObj('연산 연습장 기록');
var SpreadsheetApp = {
  getActiveSpreadsheet: function () { return __ss; },
  create: function (n) { __ss = __ssObj(n); return __ss; },
  openById: function () { return __ss; }
};
var ContentService = {
  MimeType: { JSON: 'json', JAVASCRIPT: 'js' },
  createTextOutput: function (text) {
    return { text: text, mime: '', setMimeType: function (m) { this.mime = m; return this; } };
  }
};
var LockService = { getScriptLock: function () { return { tryLock: function () { return true; }, releaseLock: function () { } }; } };
var PropertiesService = {
  getScriptProperties: function () {
    return { getProperty: function (k) { return __props[k] === undefined ? null : __props[k]; },
             setProperty: function (k, v) { __props[k] = v; } };
  }
};
var Logger = { log: function () { } };
"""


def test_apps_script():
    """도연 님이 시트에 붙여 넣을 apps-script/math-sync.gs 를 가짜 구글 환경에서 그대로 돌려 본다."""
    gs_path = os.path.join(ROOT, "apps-script", "math-sync.gs")
    check(os.path.exists(gs_path), "apps-script/math-sync.gs 가 없음")
    if not os.path.exists(gs_path):
        return
    src = open(gs_path, encoding="utf-8").read()
    check("SYNC_PIN = '4788'" in src, "앱스 스크립트 기본 암호가 4788 이 아님")
    check("function doGet" in src and "function doPost" in src, "doGet/doPost 가 없음")

    ctx = quickjs.Context()
    ctx.eval(GS_MOCK)
    ctx.eval(src)

    def call(body):
        return json.loads(ctx.eval("JSON.stringify((function(){" + body + "})())"))

    # 연결 확인 · 암호 틀림 · 풀기
    ping = call("var o=doGet({parameter:{action:'ping',pin:'4788'}}); return JSON.parse(o.text);")
    check(ping["ok"] is True and ping["app"] == "math-practice-sync" and ping["count"] == 0, "ping 응답 오류")
    bad = call("var o=doGet({parameter:{action:'ping',pin:'0000'}}); return JSON.parse(o.text);")
    check(bad["ok"] is False and bad["code"] == "pin", "암호가 틀렸는데 막지 않음")
    empty = call("var o=doGet({parameter:{action:'pull',pin:'4788'}}); return JSON.parse(o.text);")
    check(empty["ok"] is True and empty["hasData"] is False and empty["items"] == [], "빈 시트 받기 오류")

    items1 = [
        {"id": "a", "date": "2026-12-06", "ts": "2026-12-06T09:00:00", "kind": "grid10", "op": "+",
         "title": "초1~2 보충학습", "subtitle": "1) 10×10칸", "sheetNo": "261206-00001", "sets": 1,
         "total": 100, "correct": 96, "wrong": 4, "timeSec": 141, "perSetSec": 141, "errorRate": 4},
        {"id": "b", "date": "2026-12-06", "ts": "2026-12-06T09:10:00", "kind": "grid10", "op": "+",
         "title": "초1~2 보충학습", "subtitle": "1) 10×10칸", "sheetNo": "261206-00002", "sets": 1,
         "total": 100, "correct": 99, "wrong": 1, "timeSec": 128, "perSetSec": 128, "errorRate": 1}
    ]
    up = call("var b={action:'upsert',pin:'4788',items:%s}; return JSON.parse(doPost({postData:{contents:JSON.stringify(b)}}).text);"
              % json.dumps(items1, ensure_ascii=False))
    check(up["ok"] is True and up["count"] == 2, "올리기 응답 오류 (%s)" % up.get("count"))
    check([r["id"] for r in up["items"]] == ["a", "b"], "올린 기록이 그대로 돌아오지 않음")

    # 다른 기기에서 한 건 더 + 한 건 지우기 → 합쳐져야 함
    items2 = [{"id": "c", "date": "2026-12-07", "ts": "2026-12-07T09:00:00", "kind": "grid10", "op": "×",
               "title": "초1~2 보충학습", "subtitle": "2) 10×10칸 곱셈", "sheetNo": "261207-00003", "sets": 1,
               "total": 100, "correct": 90, "wrong": 10, "timeSec": 155, "perSetSec": 155, "errorRate": 10}]
    up2 = call("var b={action:'upsert',pin:'4788',items:%s,deleted:['a']}; return JSON.parse(doPost({postData:{contents:JSON.stringify(b)}}).text);"
               % json.dumps(items2, ensure_ascii=False))
    check(up2["count"] == 2, "합친 결과가 2건이 아님 (%s)" % up2["count"])
    check([r["id"] for r in up2["items"]] == ["b", "c"], "지운 기록이 사라지지 않음 %s" % [r["id"] for r in up2["items"]])

    # 다시 받기 · JSONP 응답
    pull = call("var o=doGet({parameter:{action:'pull',pin:'4788'}}); return JSON.parse(o.text);")
    check(pull["ok"] is True and pull["hasData"] is True and pull["count"] == 2, "올린 뒤 받기 오류")
    check(pull["deleted"] == ["a"], "지운 기록 표시가 저장되지 않음 %s" % pull["deleted"])
    check(pull["items"][0]["timeSec"] == 128, "시트에 저장된 값 오류")
    js = ctx.eval("doGet({parameter:{action:'pull',pin:'4788',callback:'__cb1'}}).text")
    check(js.startswith("__cb1(") and js.rstrip().endswith(");"), "JSONP 응답 형식 오류")
    check(json.loads(js[len("__cb1("):-2])["count"] == 2, "JSONP 내용 오류")

    # 사람이 읽는 표와 원본 백업 탭
    rows = json.loads(ctx.eval("JSON.stringify(__ss.getSheetByName('기록').rows)"))
    check(rows and rows[0][0] == "기록ID", "'기록' 탭 머리글이 없음")
    check(len(rows) == 3, "'기록' 탭 줄 수 오류 (%d)" % len(rows))
    check("덧셈" in rows[2] and "곱셈" in rows[1], "연산 이름이 한글로 들어가지 않음")
    state_rows = json.loads(ctx.eval("JSON.stringify(__ss.getSheetByName('_sync_state').rows)"))
    check(state_rows[0][0] == "math-practice-sync" and len(state_rows) >= 2, "_sync_state 탭 오류")
    check(str(state_rows[0][2]).isdigit(), "_sync_state 길이 칸 오류")

    # 잘못된 요청은 조용히 막는다
    nob = call("var o=doPost({postData:{contents:'not json'}}); return JSON.parse(o.text);")
    check(nob["ok"] is False and nob["code"] == "body", "깨진 본문을 받아들임")
    wrong = call("var b={action:'upsert',pin:'1111',items:[]}; return JSON.parse(doPost({postData:{contents:JSON.stringify(b)}}).text);")
    check(wrong["ok"] is False and wrong["code"] == "pin", "암호 없이 쓰기를 허용함")


# ---------------------------------------------------------------- 앱스 스크립트 끝


# ---------------------------------------------------------------- 초6 ~ 중3 검사
NEW_PREFIX = ("m61", "m62", "m71", "m81", "m91",
              "diag-61", "diag-62", "diag-71", "diag-81", "diag-91")


def _fr(q):
    return Fraction(int(q[0]), int(q[1]))


def exact_expr(expr):
    return eval(re.sub(r"\d+\.\d+|\d+", lambda mm: "Fraction('%s')" % mm.group(0), expr),
                {"Fraction": Fraction})


def is_square(v):
    if v < 0:
        return False
    n, d = v.numerator, v.denominator
    rn, rd = int(n ** 0.5), int(d ** 0.5)
    return rn * rn == n and rd * rd == d


def _num_text(s):
    t = str(s).replace("−", "-").replace(" ", "")
    if t.endswith("%"):
        t = t[:-1]
    return Fraction(t)


def _round_half(v, places):
    s = 10 ** places
    x = v * s
    fl = x.numerator // x.denominator
    rem = x - fl
    if rem * 2 >= 1:
        fl += 1
    return Fraction(fl, s)


def _pdict(terms):
    out = {}
    for t in terms:
        c = Fraction(t["c"][0], t["c"][1])
        key = tuple(sorted((k, v) for k, v in t["e"].items() if v))
        out[key] = out.get(key, Fraction(0)) + c
    return {k: v for k, v in out.items() if v != 0}


def _pmul(a, b):
    out = {}
    for ka, va in a.items():
        for kb, vb in b.items():
            e = dict(ka)
            for k, v in kb:
                e[k] = e.get(k, 0) + v
            key = tuple(sorted((k, v) for k, v in e.items() if v))
            out[key] = out.get(key, Fraction(0)) + va * vb
    return {k: v for k, v in out.items() if v != 0}


def _radsplit(n):
    c, m, p = 1, n, 2
    while p * p <= m:
        while m % (p * p) == 0:
            c *= p
            m //= p * p
        p += 1
    return c, m


def _radmul(a, b):
    c, r = _radsplit(a[1] * b[1])
    return (a[0] * b[0] * c, r)


def _raddiv(a, b):
    c, r = _radsplit(a[1] * b[1])
    return (a[0] / b[0] * c / b[1], r)


def _rad_terms(lst):
    return [(Fraction(t["c"][0], t["c"][1]), t["r"]) for t in lst]


def _radeval(node):
    if node["t"] == "mul":
        a = _radeval(node["a"])
        b = _radeval(node["b"])
        return _radmul(a, b)
    if node["t"] == "div":
        return _raddiv(_radeval(node["a"]), _radeval(node["b"]))
    if node["t"] == "add":
        sub = node["b"]
        extra = _radeval(sub) if sub.get("t") else None
        a = _radeval(node["a"])
        if extra is None:
            # b 가 항 목록
            out = [(a[0], a[1])]
            return None
        return _radmul(a, (Fraction(1), 1)) if False else _radadd(a, extra)
    raise ValueError(node["t"])


def _radterm_value(node):
    """radop 노드는 항이 하나(=a*b 등)이거나 add 로 두 항을 더한 경우만 쓴다."""
    if node["t"] in ("mul", "div"):
        return _radeval(node)
    if node["t"] == "add":
        a = _radterm_value(node["a"])
        b = node["b"]
        bv = _radterm_value(b) if b.get("t") else _radsingle(b)
        return _radadd(a, bv)
    raise ValueError(node["t"])


def _radsingle(lst):
    terms = _rad_terms(lst)
    if len(terms) != 1:
        return None
    return terms[0]


def _radadd(a, b):
    if a[1] == b[1]:
        return (a[0] + b[0], a[1])
    return None


def _norm_radsum(lst):
    out = {}
    for c, r in _rad_terms(lst):
        out[r] = out.get(r, Fraction(0)) + c
    return {r: c for r, c in out.items() if c != 0}


def _long_division(n, d):
    intp = n // d
    rem = n % d
    seen = {}
    digits = []
    while rem and len(digits) < 40:
        if rem in seen:
            return intp, "".join(digits[:seen[rem]]), "".join(digits[seen[rem]:])
        seen[rem] = len(digits)
        rem *= 10
        digits.append(str(rem // d))
        rem %= d
    return intp, "".join(digits), ""


def _poly_canon(terms):
    parts = []
    for key, c in sorted(_pdict(terms).items()):
        parts.append((key, c))
    return parts


def _lin_eval(node):
    if node["t"] == "lin":
        r = {"x": Fraction(0), "y": Fraction(0), "k": Fraction(0)}
        for c, v in node.get("c", []):
            r[v if v else "k"] = Fraction(c[0], c[1])
        return r
    a = _lin_eval(node["a"])
    if node["t"] == "mul":
        k = Fraction(node["b"][0], node["b"][1])
        return {key: a[key] * k for key in a}
    if node["t"] == "div":
        k = Fraction(node["b"][0], node["b"][1])
        return {key: a[key] / k for key in a}
    b = _lin_eval(node["b"])
    if node["t"] == "add":
        return {key: a[key] + b[key] for key in a}
    if node["t"] == "sub":
        return {key: a[key] - b[key] for key in a}
    raise ValueError(node["t"])


def _lin_terms(terms):
    out = {"x": Fraction(0), "y": Fraction(0), "k": Fraction(0)}
    for c, v in terms:
        out[v if v else "k"] = Fraction(c[0], c[1])
    return out


def test_new_types(ctx):
    ids = [i for i in menu_ids(ctx) if i.startswith(NEW_PREFIX)]
    check(len(ids) >= 80, "새 유형이 80개보다 적음 (%d)" % len(ids))
    rng = random.Random(20261203)
    seeds = ["261203-%05d" % rng.randrange(100000) for _ in range(30)]

    for tid in ids:
        meta = json.loads(ctx.eval(
            "JSON.stringify((function(){var m=MathGen.byId[%s];"
            "return {fixed:m.fixedCount||0, def:m.defaultCount||0, kind:m.kind||''};})())" % json.dumps(tid)))
        count = meta["fixed"] or meta["def"] or 10
        fixed_n = meta["fixed"]
        for sid in seeds:
            data = gen(ctx, tid, sid, count)
            problems = data["problems"]
            if fixed_n:
                check(len(problems) == fixed_n, "%s: 문항이 %d개가 아님 (%d)" % (tid, fixed_n, len(problems)))
            # 문제 중복 없음
            keys = [json.dumps(p.get("tokens"), ensure_ascii=False) for p in problems]
            check(len(set(keys)) == len(keys), "%s: 같은 문제지에 같은 문제가 두 번 (%s)" % (tid, sid))
            html_q = ctx.eval("Render.paperHTML(MathGen.generate(%s,%s,%d))" % (json.dumps(tid), json.dumps(sid), count))
            html_a = ctx.eval("Render.paperHTML(MathGen.generate(%s,%s,%d),{answers:true})" % (json.dumps(tid), json.dumps(sid), count))
            for bad in ("undefined", "NaN", "[object"):
                check(bad not in html_q, "%s: 문제지에 %s (%s)" % (tid, bad, sid))
                check(bad not in html_a, "%s: 정답지에 %s (%s)" % (tid, bad, sid))
            check(html_q.count('class="prob"') == len(problems),
                  "%s: 그려진 문제 수가 다름 (%d/%d)" % (tid, html_q.count('class="prob"'), len(problems)))
            check(html_a.count('class="pans') >= len(problems) - 2, "%s: 정답이 그려지지 않음" % tid)
            for p in problems:
                _validate_new_item(tid, sid, p)


def _validate_new_item(tid, sid, p):
    m = p.get("meta") or {}
    fam = m.get("f")
    s = problem_text(p)
    where = "%s %s" % (tid, sid)
    check(bool(p.get("answer")), "%s: 정답 없음 %r" % (where, s))
    check(not (p.get("tokens") is None), "%s: 문제 토큰 없음" % where)

    if fam == "fdiv":
        a, b = _fr(m["a"]), _fr(m["b"])
        check(_fr(m["av"][0]) == a / b, "%s: 분수 나눗셈 오류 %r (%s÷%s)" % (where, s, a, b))
    elif fam == "ddiv":
        a = Fraction(m["a"][0], m["a"][1])
        b = Fraction(m["b"][0], m["b"][1])
        check(_fr(m["av"][0]) == a / b, "%s: 소수 나눗셈 오류 %r (%s÷%s)" % (where, s, a, b))
    elif fam == "drem":
        a = Fraction(m["a"][0], m["a"][1])
        b = Fraction(m["b"][0], m["b"][1])
        r = Fraction(m["r"][0], m["r"][1])
        check(m["q"] * b + r == a, "%s: 몫과 나머지 검산 실패 %r (%s=%s·%s+%s)" % (where, s, a, m["q"], b, r))
        check(0 < r < b, "%s: 나머지 범위 오류 %r" % (where, s))
    elif fam == "dround2":
        a = Fraction(m["a"][0], m["a"][1])
        b = Fraction(m["b"][0], m["b"][1])
        check(_round_half(a / b, 2) == _fr(m["av"][0]), "%s: 반올림 오류 %r" % (where, s))
    elif fam == "dround2ans":
        a = Fraction(m["a"][0], m["a"][1])
        b = Fraction(m["b"][0], m["b"][1])
        check(_round_half(a / b, 1) == _fr(m["av"][0]), "%s: 첫째 자리 반올림 오류 %r" % (where, s))
        check(_round_half(a / b, 2) == _fr(m["av"][1]), "%s: 둘째 자리 반올림 오류 %r" % (where, s))
    elif fam == "ratioWrite":
        check(m["canon"] == "%d:%d" % (m["cmp"], m["base"]), "%s: 비 표기 오류 %r" % (where, s))
        check(str(m["cmp"]) in s and str(m["base"]) in s, "%s: 비 문제에 수가 없음 %r" % (where, s))
    elif fam == "ratioParts":
        cmp_, base = m["cmp"], m["base"]
        ratio = Fraction(cmp_, base)
        check(_fr(m["av"][0]) == cmp_ and _fr(m["av"][1]) == base, "%s: 비교하는 양/기준량 오류 %r" % (where, s))
        check(_fr(m["av"][2]) == ratio and m["av"][2][1] == ratio.denominator,
              "%s: 비율 분수 오류 %r" % (where, s))
        check(_fr(m["av"][3]) == ratio, "%s: 비율 소수 오류 %r" % (where, s))
    elif fam == "pctOfFrac":
        check(_fr(m["av"][0]) == Fraction(m["n"], m["d"]) * 100, "%s: 백분율 오류 %r" % (where, s))
    elif fam == "pctToFracDec":
        check(m["av"][0] == m["av"][1], "%s: 분수·소수 값 불일치 %r" % (where, s))
    elif fam == "decToPct":
        pass
    elif fam == "share":
        left, right = _fr(m["av"][0]), _fr(m["av"][1])
        check(left + right == m["total"], "%s: 비례배분 합 오류 %r" % (where, s))
        check(left * m["b"] == right * m["a"], "%s: 비례배분 비율 오류 %r" % (where, s))
    elif fam == "simpRatio":
        p1, q1 = _fr(m["av"][0]), _fr(m["av"][1])
        check(_gcd(int(p1), int(q1)) == 1, "%s: 간단한 비가 아님 %r" % (where, s))
        check(_fr(m["given"][0]) * q1 == _fr(m["given"][1]) * p1, "%s: 비의 값 불일치 %r" % (where, s))
    elif fam == "propBlank":
        n = m["nums"]
        check(n[0] * n[3] == n[1] * n[2], "%s: 비례식이 성립하지 않음 %r" % (where, s))
        check(_fr(m["av"][0]) == n[m["blank"]], "%s: 빈 칸 값 오류 %r" % (where, s))
    elif fam == "power":
        prod = 1
        for v in m["fac"]:
            prod *= v
        want = 1
        for part in m["canon"].split("*"):
            if "^" in part:
                b, e = part.split("^")
                want *= int(b) ** int(e)
            else:
                want *= int(part)
        check(prod == want, "%s: 거듭제곱 표기 오류 %r (%s)" % (where, s, m["canon"]))
    elif fam == "fact":
        want = 1
        for part in m["canon"].split("*"):
            if "^" in part:
                b, e = part.split("^")
                want *= int(b) ** int(e)
            else:
                want *= int(part)
        check(want == m["n"], "%s: 소인수분해 오류 %r (%s)" % (where, s, m["canon"]))
        # 소수가 맞는지
        for part in m["canon"].split("*"):
            pr = int(part.split("^")[0])
            check(all(pr % d for d in range(2, int(pr ** 0.5) + 1)), "%s: 소수가 아닌 인수 %r" % (where, s))
    elif fam == "divisors":
        n = m["n"]
        check(m["divs"] == [i for i in range(1, n + 1) if n % i == 0], "%s: 약수 목록 오류 %r" % (where, s))
    elif fam == "gcd":
        g = 0
        for v in m["nums"]:
            g = _gcd(g, v)
        check(_fr(m["av"][0]) == g, "%s: 최대공약수 오류 %r" % (where, s))
    elif fam == "lcm":
        l = 1
        for v in m["nums"]:
            l = l // _gcd(l, v) * v
        check(_fr(m["av"][0]) == l, "%s: 최소공배수 오류 %r" % (where, s))
    elif fam == "ex":
        check(exact_expr(m["ex"]) == _fr(m["av"][0]), "%s: 계산 오류 %r (%s)" % (where, s, m["ex"]))
    elif fam == "lin":
        r = _lin_eval(m["op"])
        t = _lin_terms(m["terms"])
        check(all(r[k] == t[k] for k in r), "%s: 일차식 계산 오류 %r (%s vs %s)" % (where, s, r, t))
    elif fam == "omit":
        check(len(p.get("answer") or []) > 0, "%s: 생략 표기 정답 없음 %r" % (where, s))
    elif fam == "eq1":
        a, b = _fr(m["L"][0]), _fr(m["L"][1])
        c, d = _fr(m["R"][0]), _fr(m["R"][1])
        if a == c:
            check(False, "%s: 일차방정식이 아님 %r" % (where, s))
        else:
            check((d - b) / (a - c) == _fr(m["av"][0]), "%s: 일차방정식 해 오류 %r" % (where, s))
            check((d - b) / (a - c) * a + b == (d - b) / (a - c) * c + d, "%s: 해 검산 실패 %r" % (where, s))
    elif fam == "recOf":
        intp, non, rep = _long_division(m["n"], m["d"])
        check(non == m["non"] and rep == m["rep"], "%s: 순환소수 전개 오류 %r" % (where, s))
    elif fam == "recToFrac":
        intp, non, rep = _long_division(m["n"], m["d"])
        check(non == m["non"] and rep == m["rep"], "%s: 순환소수 표기 오류 %r" % (where, s))
        check(_fr(m["av"][0]) == Fraction(m["n"], m["d"]), "%s: 순환소수→분수 오류 %r" % (where, s))
    elif fam == "polyop":
        want = _peval(m["op"])
        got = _pdict(m["ans"])
        check(want == got, "%s: 식의 계산 오류 %r (%s vs %s)" % (where, s, want, got))
    elif fam == "powlaw":
        check(m["ansExp"] == sum(m["exps"]), "%s: 지수법칙 오류 %r" % (where, s))
    elif fam == "powlawVar":
        check(m["ansExp"] == sum(m["exps"]), "%s: 지수법칙(문자) 오류 %r" % (where, s))
        check(m["ansExp"] > 0, "%s: 지수가 0 이하 %r" % (where, s))
    elif fam == "dioph":
        A, B, C = m["A"], m["B"], m["C"]
        sols = [tuple(v) for v in m["sols"]]
        want = []
        for x in range(1, C // A + 1):
            rest = C - A * x
            if rest > 0 and rest % B == 0:
                want.append((x, rest // B))
        check(sols == want, "%s: 양의 정수해 오류 %r" % (where, s))
    elif fam == "sys":
        (a1, b1, c1), (a2, b2, c2) = [tuple(_fr(v) for v in row) for row in m["eqs"]]
        x, y = _fr(m["av"][0]), _fr(m["av"][1])
        check(a1 * x + b1 * y == c1 and a2 * x + b2 * y == c2, "%s: 연립방정식 해 검산 실패 %r" % (where, s))
        check(a1 * b2 - a2 * b1 != 0, "%s: 연립방정식 해가 하나가 아님 %r" % (where, s))
    elif fam == "line":
        t = m["t"]
        mm, bb = _fr(m["m"]), _fr(m["b"])
        for pt in m["pts"]:
            x, y = Fraction(pt[0]), Fraction(pt[1])
            if t == "x":
                check(x == mm, "%s: 수직선 x=%s 위의 점이 아님 %r" % (where, mm, s))
            else:
                check(y == mm * x + bb, "%s: 직선 위의 점이 아님 %r (점 %s, y=%sx+%s)" % (where, s, pt, mm, bb))
        if m.get("m0") is not None:
            check(mm == _fr(m["m0"]), "%s: 기울기 조건 위반 %r" % (where, s))
    elif fam == "sqcalc":
        a = _fr(m["a"])
        if m["t"] == "sqpow" or m["t"] == "negsqpow2":
            check(_fr(m["av"][0]) == a, "%s: 제곱근 계산 오류 %r" % (where, s))
        elif m["t"] == "negsqpow":
            check(_fr(m["av"][0]) == -a, "%s: 제곱근 계산 오류 %r" % (where, s))
        elif m["t"] == "sqofsquare":
            check(_fr(m["av"][0]) == a and a > 0, "%s: 제곱근 계산 오류 %r" % (where, s))
    elif fam == "sqroot":
        check(_fr(m["r"]) ** 2 == _fr(m["given"]), "%s: 제곱근 오류 %r" % (where, s))
    elif fam == "sqradical":
        a = _fr(m["a"])
        check(a > 0, "%s: 제곱근 대상이 양수가 아님 %r" % (where, s))
        check(not is_square(a), "%s: 근호가 필요 없는 수 %r" % (where, s))
    elif fam == "sqsimp":
        check(_fr(m["av"][0]) ** 2 == _fr(m["given"]), "%s: 근호 벗기기 오류 %r" % (where, s))
    elif fam == "sqcmp":
        a, b = _fr(m["a"]), _fr(m["b"])
        other = b if m.get("mode") == 2 else b * b
        want = ">" if a > other else "<"
        check(ans_plain(p) == want, "%s: 제곱근 크기 비교 오류 %r (%s vs %s)" % (where, s, a, other))
    elif fam == "radop":
        want = _rad_result(m)
        got = _norm_radsum(m["ans"])
        check(want == got, "%s: 근호 계산 오류 %r (%s vs %s)" % (where, s, want, got))
    elif fam == "radsimp":
        c, r = _fr(m["ans"][0]["c"]), m["ans"][0]["r"]
        check(c * c * r == m["n"], "%s: a√b 꼴 오류 %r" % (where, s))
        check(all(r % (d * d) for d in range(2, int(r ** 0.5) + 1)), "%s: 근호 안에 제곱인수 %r" % (where, s))
    elif fam == "radratz":
        c, r = _fr(m["ans"][0]["c"]), m["ans"][0]["r"]
        check(c * c * r == Fraction(m["n"] * m["n"], m["d"]), "%s: 유리화 오류 %r" % (where, s))
    elif fam == "radratz2":
        a, b = m["a"], m["b"]
        x, y = Fraction(0), Fraction(0)
        for t in m["ans"]:
            if t["r"] == 1:
                x = _fr(t["c"])
            elif t["r"] == 2:
                y = _fr(t["c"])
        check(a * x - 2 * b * y == 1 and a * y - b * x == 0, "%s: 분모 유리화(켤레) 오류 %r" % (where, s))
    elif fam == "radratz3":
        c, r = _fr(m["ans"][0]["c"]), m["ans"][0]["r"]
        check(c * c * r == Fraction(m["m"], m["d"]), "%s: 유리화 오류 %r" % (where, s))
    elif fam == "expand":
        want = _pmul(_pdict(m["fac"][0]), _pdict(m["fac"][1]))
        check(want == _pdict(m["ans"]), "%s: 전개 오류 %r" % (where, s))
    elif fam == "factor":
        want = _pmul(_pdict(m["fac"][0]), _pdict(m["fac"][1]))
        check(want == _pdict(m["problem"]), "%s: 인수분해 오류 %r" % (where, s))
    elif fam == "quad":
        A, B, C = _fr(m["A"]), _fr(m["B"]), _fr(m["C"])
        roots = m["roots"]
        if len(roots) == 1:
            pcur = _fr(roots[0]["p"])
            qcur = _fr(roots[0]["q"])
            rcur = roots[0]["r"]
            check(2 * pcur == -B / A, "%s: 두 근의 합 오류 %r" % (where, s))
            check(pcur * pcur - qcur * qcur * rcur == C / A, "%s: 두 근의 곱 오류 %r" % (where, s))
        else:
            r1, r2 = _fr(roots[0]["p"]), _fr(roots[1]["p"])
            check(r1 + r2 == -B / A and r1 * r2 == C / A, "%s: 근과 계수 관계 오류 %r" % (where, s))
    elif fam == "cmp":
        a, b = _fr(m["a"]), _fr(m["b"])
        check(ans_plain(p) == (">" if a > b else "<"), "%s: 크기 비교 오류 %r" % (where, s))
    elif fam == "recip":
        check(_fr(m["a"]) * _fr(m["av"][0]) == 1, "%s: 역수 오류 %r" % (where, s))
    elif fam == "abs":
        check(_fr(m["av"][0]) == abs(_fr(m["a"])), "%s: 절댓값 오류 %r" % (where, s))


def _peval(node):
    if node["t"] == "p":
        return _pdict(node["terms"])
    if node["t"] == "mul":
        return _pmul(_peval(node["a"]), _peval(node["b"]))
    a = _peval(node["a"])
    if node["t"] == "add":
        b = _peval(node["b"])
        out = dict(a)
        for k, v in b.items():
            out[k] = out.get(k, 0) + v
        return {k: v for k, v in out.items() if v != 0}
    if node["t"] == "sub":
        b = _peval(node["b"])
        out = dict(a)
        for k, v in b.items():
            out[k] = out.get(k, 0) - v
        return {k: v for k, v in out.items() if v != 0}
    if node["t"] == "scale":
        k = Fraction(node["k"][0], node["k"][1])
        return {key: v * k for key, v in a.items()}
    if node["t"] == "div":
        m = node["b"]["terms"][0]
        c = Fraction(m["c"][0], m["c"][1])
        e = {k: v for k, v in m["e"].items()}
        out = {}
        for key, v in a.items():
            exps = dict(key)
            ok = True
            for k, pv in e.items():
                exps[k] = exps.get(k, 0) - pv
                if exps[k] < 0:
                    ok = False
            out[tuple(sorted((k, pv) for k, pv in exps.items() if pv))] = v / c
        return {k: v for k, v in out.items() if v != 0}
    raise ValueError(node["t"])


def _rad_collect(node):
    if isinstance(node, list):
        return _rad_terms(node)
    if node.get("t") == "add":
        return _rad_collect(node["a"]) + _rad_collect(node["b"])
    if node.get("t") in ("mul", "div"):
        a = _radsingle(node["a"])
        b = _radsingle(node["b"])
        v = _radmul(a, b) if node["t"] == "mul" else _raddiv(a, b)
        return [(v[0], v[1])]
    raise ValueError(str(node)[:60])


def _rad_result(m):
    node = m.get("node")
    if not node:
        return _norm_radsum(m["ans"])
    out = {}
    for c, r in _rad_collect(node):
        out[r] = out.get(r, 0) + c
    return {r: c for r, c in out.items() if c != 0}


def ans_plain(p):
    out = []

    def walk(toks):
        for t in toks:
            if t["k"] == "t":
                out.append(t["v"])
            elif t["k"] == "g":
                walk(t["in"])
            elif t["k"] == "f":
                out.append("%d/%d" % (t["n"], t["d"]))
            elif t["k"] == "mx":
                out.append("%d %d/%d" % (t["w"], t["n"], t["d"]))
    walk(p.get("answer") or [])
    return "".join(out).strip()


def test_new_render(ctx):
    # 거듭제곱·근호·순환소수·연립방정식이 HTML 로 그려지는지
    h = ctx.eval("Render.tokensHTML([{k:'pw',b:'x',e:'2'},{k:'sq',in:[{k:'t',v:'3'}]},"
                 "{k:'rec',pre:'0.',rep:'27'},{k:'fx',n:[{k:'t',v:'a + 1'}],d:[{k:'t',v:'2'}]}])")
    check('<sup>2</sup>' in h, "거듭제곱 위첨자가 그려지지 않음")
    check('class="sq"' in h and '√' in h, "근호가 그려지지 않음")
    check('class="rec-rep"' in h and '27' in h, "순환마디가 그려지지 않음")
    check('class="fr-n"' in h and 'a + 1' in h, "식 분수가 그려지지 않음")
    sys_html = ctx.eval("Render.tokensHTML([{k:'sys',rows:[[{k:'t',v:'x + y = 3'}],[{k:'t',v:'x - y = 1'}]]}])")
    check('class="sys"' in sys_html and sys_html.count('class="sys-row"') == 2, "연립방정식 괄호가 그려지지 않음")


def main():
    verbose = "-v" in sys.argv
    ctx = load_ctx()
    ids = menu_ids(ctx)
    print("유형 %d개" % len(ids))

    rng = random.Random(20261202)
    seeds = ["261202-%05d" % rng.randrange(100000) for _ in range(30)]

    for tid in ids:
        if tid.startswith("exam-"):
            continue
        meta = json.loads(ctx.eval("JSON.stringify((function(){var m=MathGen.byId[%s];return {fixed:m.fixedCount||0, def:m.defaultCount||0, kind:m.kind||'', gen:m.genId||''};})())" % json.dumps(tid)))
        count = meta["fixed"] or meta["def"] or 10
        for sheet in seeds:
            sheet_data = gen(ctx, tid, sheet, count)
            validate(tid, sheet, sheet_data["problems"])
        if verbose:
            print("  ok", tid, count)

    test_exam_sets(ctx)
    test_exam_g46(ctx)
    test_exam_g5(ctx)
    test_exam_g6(ctx)
    test_determinism(ctx, ids, seeds)
    test_qr(ctx)
    test_render(ctx)
    test_records(ctx)
    test_round_sync(ctx)
    test_apps_script()
    test_solver(ctx)
    test_new_types(ctx)
    test_new_render(ctx)
    test_wiring()

    print("검사 %d개, 실패 %d개" % (CHECKS[0], len(FAILS)))
    if FAILS:
        for f in FAILS[:40]:
            print("  ✗", f)
        sys.exit(1)
    print("모든 검사 통과")


if __name__ == "__main__":
    main()
