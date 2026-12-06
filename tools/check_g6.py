#!/usr/bin/env python3
"""초6 세트만 골라 여러 문제번호로 만들어 검사하는 도구.

- 인자 없이 실행: 초6 4세트 전부 · 여러 문제번호
- `--keys g63`: 그 접두어로 시작하는 생성기만 직접 여러 시드로 검사
사용: python3 tools/check_g6.py [6-3 6-6 6-9 6-12 | --keys g63]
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


def load():
    ctx = quickjs.Context()
    names = ["qr.js", "generators.js", "renderer.js", "figures.js", "exam-core.js",
             "exam-low.js", "exam-high.js", "exam-g4-think.js", "exam-g4-6.js",
             "exam-g5-think.js", "exam-g6-think.js", "exam-sets.js",
             "records.js", "sync.js", "solve.js"]
    for name in names:
        path = os.path.join(ROOT, "assets", name)
        if not os.path.exists(path):
            print("(없음)", name)
            continue
        src = open(path, encoding="utf-8").read()
        for mod in ("QR", "MathGen", "Render", "Records", "Sync", "Solve", "Fig", "Exam"):
            src = src.replace("if (typeof module !== 'undefined') module.exports = %s;" % mod, "")
        ctx.eval(src)
    return ctx


def check_keys(ctx, prefix):
    keys = json.loads(ctx.eval("JSON.stringify(Object.keys(Exam.GEN).filter(function(k){return k.indexOf(%s)===0;}))"
                               % json.dumps(prefix)))
    print(prefix, "생성기", len(keys), "개")
    rng = random.Random(20261209)
    seeds = ["261209-%05d" % rng.randrange(100000) for _ in range(14)]
    for key in keys:
        for sid in seeds:
            js = "JSON.stringify(Exam.GEN[%s](MathGen.rng(%s),{grade:6,month:'3',tier:'m'}))" % (
                json.dumps(key), json.dumps(sid))
            p = json.loads(ctx.eval(js))
            if p is None:
                print("  ✗", key, sid, "문제가 없음")
                continue
            stems = rt._ex_parts_text(p.get("stem"))
            expl = p.get("expl") or ""
            for bad in ("undefined", "NaN", "[object"):
                if bad in stems or bad in expl:
                    print("  ✗", key, sid, bad, stems[:80])
            if not expl:
                print("  ✗", key, sid, "풀이 없음")
            svgs = [f.get("v", "") for f in (p.get("figs") or [])]
            for sv in svgs:
                if not (sv.startswith("<svg") and sv.count("<svg") == 1 and sv.rstrip().endswith("</svg>") and "viewBox" in sv):
                    print("  ✗", key, sid, "그림 깨짐")
            if p["type"] == "mc":
                texts = [rt._ex_parts_text(c) if not isinstance(c, dict) else "(그림)" for c in p["choices"]]
                if len(set(texts)) != 5:
                    print("  ✗", key, sid, "보기 겹침", texts)
                if len(p["choices"]) != 5:
                    print("  ✗", key, sid, "보기 %d개" % len(p["choices"]))
                right = texts[p["ans"]]
                if rt._ex_answer_value(p) != right:
                    print("  ✗", key, sid, "정답-보기 불일치", rt._ex_answer_value(p), right)
            else:
                if not rt._ex_answer_value(p).strip():
                    print("  ✗", key, sid, "단답 정답 없음")
        # 샘플 하나 출력
        js = "JSON.stringify(Exam.GEN[%s](MathGen.rng('sample-%s'),{grade:6,month:'3',tier:'m'}))" % (
            json.dumps(key), key)
        p = json.loads(ctx.eval(js))
        print("  ·", key.zfill(0), "|", rt._ex_parts_text(p["stem"])[:88].replace("\n", " "), "→",
              rt._ex_answer_value(p), "| 그림", len(p.get("figs") or []))
    print("검사", rt.CHECKS[0], "실패", len(rt.FAILS))


def main():
    args = sys.argv[1:]
    ctx = load()
    if args and args[0] == "--keys":
        check_keys(ctx, args[1])
        return
    months = args or ["6-3", "6-6", "6-9", "6-12"]
    rng = random.Random(20261209)
    seeds = ["261209-%05d" % rng.randrange(100000) for _ in range(6)]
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
