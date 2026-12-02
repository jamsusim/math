#!/usr/bin/env python3
"""Chromium(Playwright) 실행에 필요한 Debian 라이브러리를 root 없이 받아 풀어 둔다.

root 권한이 없는 작업 환경에서 chrome-headless-shell 을 띄우기 위한 보조 스크립트.
dists/<suite>/main/binary-amd64/Packages.gz 를 받아 의존성을 따라가며 .deb 를 풀고,
LD_LIBRARY_PATH 로 쓸 디렉터리를 출력한다.
"""
import gzip
import io
import os
import subprocess
import sys
import urllib.request

SUITE = os.environ.get("DEB_SUITE", "trixie")
MIRROR = "https://deb.debian.org/debian"
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".chromium-root")
POOL = os.path.join(ROOT, "debs")

ROOTS = [
    "libnss3", "libnspr4", "libatk1.0-0t64", "libatk-bridge2.0-0t64", "libcups2t64",
    "libdrm2", "libxkbcommon0", "libxcomposite1", "libxdamage1", "libxfixes3",
    "libxrandr2", "libgbm1", "libasound2t64", "libatspi2.0-0t64", "libx11-6",
    "libxcb1", "libxext6", "libglib2.0-0t64", "libdbus-1-3", "libexpat1",
    "libpango-1.0-0", "libcairo2", "libxcb-shm0", "libxkbcommon-x11-0", "libxrender1",
    "libxi6", "libxtst6", "fonts-liberation", "fontconfig", "libfontconfig1",
    "libfreetype6", "libpng16-16t64", "libharfbuzz0b", "libpixman-1-0",
    "libxcb-render0", "libgraphite2-3", "libthai0", "libdatrie1", "libfribidi0",
    "libbsd0", "libmd0", "libselinux1", "libpcre2-8-0", "zlib1g", "liblzma5",
    "libuuid1", "libmount1", "libblkid1", "libsystemd0", "libcap2", "libgcrypt20",
    "libgpg-error0", "liblz4-1", "libzstd1", "libxau6", "libxdmcp6", "libbsd0",
]


def fetch(url, dest=None):
    with urllib.request.urlopen(url, timeout=120) as r:
        data = r.read()
    if dest:
        with open(dest, "wb") as f:
            f.write(data)
    return data


def load_index():
    cache = os.path.join(ROOT, "Packages.gz")
    if not os.path.exists(cache):
        os.makedirs(ROOT, exist_ok=True)
        url = f"{MIRROR}/dists/{SUITE}/main/binary-amd64/Packages.gz"
        print("index:", url, file=sys.stderr)
        fetch(url, cache)
    raw = gzip.decompress(open(cache, "rb").read()).decode("utf-8", "replace")
    pkgs = {}
    for block in raw.split("\n\n"):
        if not block.strip():
            continue
        info, cur = {}, None
        for line in block.splitlines():
            if line.startswith(" ") and cur:
                info[cur] += " " + line.strip()
                continue
            if ": " in line:
                k, v = line.split(": ", 1)
                info[k] = v
                cur = k
        if "Package" in info and "Filename" in info:
            pkgs[info["Package"]] = info
    return pkgs


def main():
    pkgs = load_index()
    # virtual/transitional 이름은 실제 제공 패키지로 바꾼다
    have, todo = set(), [p for p in ROOTS if p in pkgs]
    missing = [p for p in ROOTS if p not in pkgs]
    if missing:
        print("index에 없는 이름(건너뜀):", ", ".join(missing), file=sys.stderr)
    while todo:
        name = todo.pop()
        if name in have:
            continue
        info = pkgs.get(name)
        if not info:
            continue
        have.add(name)
        for dep in (info.get("Depends", "") + "," + info.get("Pre-Depends", "")).split(","):
            dep = dep.strip()
            if not dep:
                continue
            alt = [a.strip() for a in dep.split("|")]
            pick = None
            for a in alt:
                bare = a.split("(")[0].strip()
                if bare in pkgs:
                    pick = bare
                    break
            if pick and pick not in have:
                todo.append(pick)

    os.makedirs(POOL, exist_ok=True)
    ex = os.path.join(ROOT, "extract")
    os.makedirs(ex, exist_ok=True)
    total = 0
    for i, name in enumerate(sorted(have), 1):
        info = pkgs[name]
        fn = info["Filename"]
        dest = os.path.join(POOL, os.path.basename(fn))
        if not os.path.exists(dest):
            data = fetch(f"{MIRROR}/{fn}")
            open(dest, "wb").write(data)
            total += len(data)
        subprocess.run(["dpkg-deb", "-x", dest, ex], check=True)
        print(f"[{i}/{len(have)}] {name}", file=sys.stderr)

    env = os.path.join(ROOT, "env.sh")
    libdirs = []
    for base in ("usr/lib/x86_64-linux-gnu", "lib/x86_64-linux-gnu", "usr/lib", "lib"):
        p = os.path.join(ex, base)
        if os.path.isdir(p):
            libdirs.append(p)
    with open(env, "w") as f:
        f.write("export LD_LIBRARY_PATH=%s\n" % ":".join(libdirs))
        f.write("export FONTCONFIG_FILE=/etc/fonts/fonts.conf\n")
    print("downloaded %.1f MB" % (total / 1e6), file=sys.stderr)
    print(env)


if __name__ == "__main__":
    main()
