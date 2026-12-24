#!/usr/bin/env python3
"""빌드 결과에 렌더링되지 않은 마크다운이 남았는지 본다."""
import html, re, sys
from pathlib import Path

TAG = r"""<(?:"[^"]*"|'[^']*'|[^'">])*>"""
BLOCK = r'''</?(?:p|li|td|th|h\d|div|section|aside|ul|ol|table|tr)\b(?:"[^"]*"|[^">])*>'''
bad = 0
for f in sorted(Path("dist/docs").rglob("index.html")):
    t = f.read_text()
    t = (re.search(r"<main.*</main>", t, re.S) or [""])[0]
    t = re.sub(r' data-code="[^"]*"', "", t)
    t = re.sub(r"<(pre|code|script|style|svg)\b.*?</\1>", "¤", t, flags=re.S)
    for line in re.split(BLOCK, t):
        s = html.unescape(re.sub(TAG, "", line)).strip()
        if re.search(r"\*\*|(?<!\w)__\w|:::|\]\(|\{\{|^#{1,6} |\[!\w+\]|\{#|(?<![\w/])_[^_\s][^_]*_(?=[가-힣])", s):
            bad += 1
            print(f"{str(f.parent)[10:]}: {s[:140]}")
print("남은 마크다운", bad)
sys.exit(bool(bad))
