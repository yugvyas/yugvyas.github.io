#!/usr/bin/env python3
"""Validate that every internal link in the site resolves to a real file."""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
HREF = re.compile(r'(?:href|src)="([^"]+)"')
failures = []

for html in ROOT.rglob("*.html"):
    if ".superpowers" in html.parts:
        continue
    for target in HREF.findall(html.read_text(encoding="utf-8")):
        if target.startswith(("http://", "https://", "mailto:", "#", "data:")):
            continue
        path = target.split("#", 1)[0].split("?", 1)[0]
        if not path:
            continue
        resolved = (html.parent / path).resolve()
        if not resolved.exists():
            failures.append(f"{html.relative_to(ROOT)} -> {target}")

if failures:
    print("FAIL: unresolved internal links")
    for f in failures:
        print(f"  {f}")
    sys.exit(1)

print("PASS: all internal links resolve")
