#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")"
fail=0

# The guard lists live in .verify-terms, which is gitignored: this repository is
# public, and a committed list of banned strings is itself a readable inventory
# of what it exists to keep off the site. Without that file the two content
# guards cannot run, and say so loudly rather than passing by default.
TERMS=".verify-terms"
read_list() { [ -f "$TERMS" ] && sed -n "s/^$1://p" "$TERMS" | sed '/^[[:space:]]*$/d' || true; }

if [ ! -f "$TERMS" ]; then
  echo "SKIP: $TERMS not present — forbidden-URL and excluded-content guards did NOT run."
  echo "      This is expected in a fresh clone; the file is authoring-machine only."
fi

echo "== forbidden URLs =="
FORBIDDEN=()
while IFS= read -r line; do [ -n "$line" ] && FORBIDDEN+=("$line"); done < <(read_list forbidden)
for url in "${FORBIDDEN[@]:-}"; do
  [ -z "$url" ] && continue
  hits=$(grep -rn -F "$url" \
      --include='*.html' --include='*.css' --include='*.js' --include='*.md' \
      --exclude-dir='.superpowers' --exclude-dir='docs' --exclude-dir='.git' . || true)
  if [ -n "$hits" ]; then
    echo "FAIL: forbidden URL '$url' found:"
    echo "$hits"
    fail=1
  fi
done
[ "$fail" -eq 0 ] && [ "${#FORBIDDEN[@]}" -gt 0 ] && echo "PASS: no forbidden URLs (${#FORBIDDEN[@]} guarded)"

echo "== excluded content =="
EXCLUDED=()
while IFS= read -r line; do [ -n "$line" ] && EXCLUDED+=("$line"); done < <(read_list excluded)
for term in "${EXCLUDED[@]:-}"; do
  [ -z "$term" ] && continue
  hits=$(grep -rni -F "$term" --include='*.html' \
      --exclude-dir='.superpowers' --exclude-dir='docs' . || true)
  if [ -n "$hits" ]; then
    echo "FAIL: excluded term '$term' found:"
    echo "$hits"
    fail=1
  fi
done
[ "$fail" -eq 0 ] && [ "${#EXCLUDED[@]}" -gt 0 ] && echo "PASS: no excluded content (${#EXCLUDED[@]} guarded)"

echo "== masthead is real text =="
if [ -f index.html ]; then
  if ! grep -q '<h1[^>]*class="masthead"' index.html; then
    echo "FAIL: index.html has no <h1 class=\"masthead\">"
    fail=1
  else
    echo "PASS: masthead is an h1"
  fi
fi

echo "== theme palettes =="
python3 scripts/check_theme.py || fail=1

echo "== internal links =="
python3 scripts/check_links.py || fail=1

echo
if [ "$fail" -ne 0 ]; then
  echo "VERIFY FAILED"
  exit 1
fi
echo "VERIFY PASSED"
