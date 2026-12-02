#!/usr/bin/env python3
"""앱 아이콘 PNG/SVG 생성 (외부 도구 없이 Pillow 로)"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ICONS = os.path.join(HERE, "..", "icons")
os.makedirs(ICONS, exist_ok=True)

BG = (198, 40, 40)      # 연산 연습장 빨강
FG = (255, 255, 255)


def draw_icon(size, maskable=False):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pad = int(size * 0.0) if not maskable else 0
    # 배경 (모서리 둥근 사각형)
    r = int(size * 0.22)
    d.rounded_rectangle([pad, pad, size - 1 - pad, size - 1 - pad], radius=r, fill=BG)

    # 계산기 몸통
    m = size * (0.30 if maskable else 0.22)  # maskable 은 안전영역 안쪽
    body = [size * 0.5 - size * 0.26, size * 0.5 - size * 0.30,
            size * 0.5 + size * 0.26, size * 0.5 + size * 0.30]
    d.rounded_rectangle(body, radius=int(size * 0.06), fill=FG)
    # 화면
    scr = [body[0] + size * 0.055, body[1] + size * 0.05,
           body[2] - size * 0.055, body[1] + size * 0.16]
    d.rounded_rectangle(scr, radius=int(size * 0.02), fill=(43, 45, 51))
    # 버튼 3x3
    bx0, by0 = body[0] + size * 0.075, body[1] + size * 0.22
    bw = (body[2] - body[0] - size * 0.15 - size * 0.06) / 3
    gap = size * 0.03
    for ry in range(3):
        for cx in range(3):
            x = bx0 + cx * (bw + gap)
            y = by0 + ry * (bw * 0.75 + gap)
            d.rounded_rectangle([x, y, x + bw, y + bw * 0.75], radius=int(size * 0.02), fill=BG)
    # +, × 표시 (가운데 위)
    lw = max(2, int(size * 0.012))
    cx0, cy0 = size * 0.5, size * 0.5 + size * 0.02
    d.line([cx0 - size * 0.045, cy0, cx0 + size * 0.045, cy0], fill=FG, width=lw)
    d.line([cx0, cy0 - size * 0.045, cx0, cy0 + size * 0.045], fill=FG, width=lw)
    return img


for size, name in [(192, "icon-192.png"), (512, "icon-512.png"),
                   (512, "icon-maskable-512.png"), (180, "apple-touch-icon.png")]:
    icon = draw_icon(size, maskable="maskable" in name)
    icon.save(os.path.join(ICONS, name))

svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="14" fill="#c62828"/>
<rect x="15" y="13" width="34" height="38" rx="4" fill="#fff"/>
<rect x="20" y="18" width="24" height="8" rx="2" fill="#2b2d33"/>
<rect x="20" y="30" width="6" height="5" rx="1.5" fill="#c62828"/>
<rect x="29" y="30" width="6" height="5" rx="1.5" fill="#c62828"/>
<rect x="38" y="30" width="6" height="5" rx="1.5" fill="#c62828"/>
<rect x="20" y="39" width="6" height="5" rx="1.5" fill="#c62828"/>
<rect x="29" y="39" width="6" height="5" rx="1.5" fill="#c62828"/>
<rect x="38" y="39" width="6" height="5" rx="1.5" fill="#c62828"/>
</svg>
'''
open(os.path.join(ICONS, "favicon.svg"), "w").write(svg)
print("icons written:", os.listdir(ICONS))
