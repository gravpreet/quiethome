#!/usr/bin/env bash
# QuietHome-specific checks, called by lint.sh.
#   1. ESLint: src/js must stay ES5 (the TV's browser is Chromium 56) and never inject raw HTML
#   2. src/config.xml is well-formed
#   3. the network allowlist in config.xml matches the Content-Security-Policy in index.html
#   4. known vulnerabilities in the lint tools (warning only)
set -euo pipefail

npm ci --ignore-scripts --no-audit --no-fund --silent
npm run --silent lint
npm audit --audit-level=high || echo "warn: npm audit found issues in the lint tools (they never ship to the TV)"

python3 - <<'PY'
import re
import xml.etree.ElementTree as ET

root = ET.parse("src/config.xml").getroot()
manifest = {e.get("origin") for e in root.iter("{http://www.w3.org/ns/widgets}access")}
csp = re.search(r"connect-src ([^;\"]+)", open("src/index.html", encoding="utf-8").read())
page = set(csp.group(1).split()) if csp else set()
if manifest != page:
    raise SystemExit(f"network allowlists differ: config.xml {sorted(manifest)} vs index.html CSP {sorted(page)}")
print("network allowlists match:", ", ".join(sorted(page)))
PY
