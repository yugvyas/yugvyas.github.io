#!/usr/bin/env python3
"""The evening palette is declared twice in main.css — once for the system
preference, once for an explicit choice — because a rule inside @media cannot be
merged with one outside it. Nothing in CSS keeps the two in sync, so this does."""
import pathlib
import re
import sys

CSS = pathlib.Path(__file__).resolve().parent.parent / "assets/css/main.css"
text = CSS.read_text(encoding="utf-8")

BLOCKS = {
    "system dark": r':root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}',
    "explicit dark": r':root\[data-theme="dark"\]\s*\{([^}]*)\}',
}

def tokens(body):
    return dict(re.findall(r'(--[\w-]+|color-scheme)\s*:\s*([^;]+);', body))

found = {}
for name, pattern in BLOCKS.items():
    m = re.search(pattern, text)
    if not m:
        print(f"FAIL: no '{name}' palette block in {CSS.name}")
        sys.exit(1)
    found[name] = {k: v.strip() for k, v in tokens(m.group(1)).items()}

a, b = found["system dark"], found["explicit dark"]
problems = []
for key in sorted(set(a) | set(b)):
    if key not in a:
        problems.append(f"  {key}: missing from the system-dark block")
    elif key not in b:
        problems.append(f"  {key}: missing from the explicit-dark block")
    elif a[key] != b[key]:
        problems.append(f"  {key}: system-dark={a[key]!r} but explicit-dark={b[key]!r}")

if problems:
    print("FAIL: the two evening palettes have drifted apart")
    print("\n".join(problems))
    sys.exit(1)

print(f"PASS: evening palettes match ({len(a)} tokens)")
