#!/usr/bin/env python3
"""초5 세트만 골라 여러 문제번호로 만들어 검사하는 임시 도구.
사용: python3 tools/check_g5.py 5-3 5-6 ... (인자 없으면 네 세트 모두)
"""
import json
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
sys.path.insert(0, os.path.join(ROOT, "tests"))

import quickjs
import run_tests as rt


def load(g5=True):
    ctx = quickjs.Context()
    names = ["qr.js", "generators.js", "renderer.js", "figures.js", "exam-core.js",
             "exam-low.js", "exam-high.js", "exam-g4-think.js", "exam-g4-6.js"]
    if g5:
        names.append("exam-g5-think.js")
    names += ["exam-sets.js", "records.js", "sync.js", "solve.js"]
    for name in names:
        src = open(os.path.join(ROOT, "assets", name), encoding="utf-8").read()
        for mod in ("QR", "MathGen", "Render", "Records", "Sync", "Solve", "Fig", "Exam"):
            src = src.replace("if (typeof module !== 'undefined') module.exports = %s;" % mod, "")
        ctx.eval(src)
    return ctx


def main():
    months = sys.argv[1:] or ["5-3", "5-6", "5-9", "5-12"]
    ctx = load()
    rng = random.Random(20261207)
    seeds = ["261207-%05d" % rng.randrange(100000) for _ in range(6)]
    for m in months:
        tid = "exam-" + m
        for sid in seeds:
            data = rt.gen(ctx, tid, sid, 25)
            rt.validate_exam(ctx, tid, sid, data)
    print("검사 %d개, 실패 %d개" % (rt.CHECKS[0], len(rt.FAILS)))
    for f in rt.FAILS[:60]:
        print("  ✗", f)
    if rt.FAILS:
        sys.exit(1)


if __name__ == "__main__":
    main()
