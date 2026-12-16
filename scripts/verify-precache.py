#!/usr/bin/env python3
"""Guarda de completude do pre-cache do Reino OIDC.

Percorre as paginas HTML em docs/ (inclusive a wiki), canoniza cada referencia
local (src/href) para o caminho relativo a docs/, ignora refs externas e a
navegacao entre paginas .html, e compara com o array SHELL_ASSETS do service
worker (docs/sw.js). Reporta os ativos locais referenciados que faltam no
pre-cache, para que a casca offline nao deixe buraco.

Uso:
    python scripts/verify-precache.py [caminho-do-sw.js]

Sem argumento usa docs/sw.js. Sai 0 quando nao falta nada e 1 quando falta,
para servir de portao em CI.
"""
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
SW_DEFAULT = DOCS / "sw.js"

EXTERNAL = ("http://", "https://", "//", "data:", "mailto:", "tel:", "javascript:")

REF_RE = re.compile(r'(?:src|href)\s*=\s*"([^"]+)"', re.IGNORECASE)
ASSET_RE = re.compile(r"'(\./[^']+)")
SHELL_BLOCK_RE = re.compile(r"SHELL_ASSETS\s*=\s*\[(.*?)\]", re.DOTALL)


def shell_assets(sw_path):
    text = Path(sw_path).read_text(encoding="utf-8")
    match = SHELL_BLOCK_RE.search(text)
    if not match:
        raise SystemExit("SHELL_ASSETS nao encontrado em %s" % sw_path)
    assets = set()
    for raw in ASSET_RE.findall(match.group(1)):
        cleaned = raw[2:]  # remove o prefixo './'
        if cleaned:
            assets.add(cleaned.replace(os.sep, "/"))
    return assets


def referenced_assets():
    refs = set()
    for html in DOCS.rglob("*.html"):
        text = html.read_text(encoding="utf-8")
        parent = str(html.parent)
        for ref in REF_RE.findall(text):
            ref = ref.strip()
            for sep in ("?", "#"):
                if sep in ref:
                    ref = ref.split(sep, 1)[0]
            if not ref or ref.startswith(EXTERNAL):
                continue
            if ref.lower().endswith(".html"):
                continue
            absolute = os.path.normpath(os.path.join(parent, ref))
            rel = os.path.relpath(absolute, str(DOCS)).replace(os.sep, "/")
            if rel.startswith(".."):
                continue
            refs.add(rel)
    return refs


def main(argv):
    sw_path = Path(argv[1]) if len(argv) > 1 else SW_DEFAULT
    precache = shell_assets(sw_path)
    referenced = referenced_assets()
    missing = sorted(referenced - precache)
    print("Paginas HTML em:         %s" % DOCS)
    print("Service worker lido de:  %s" % sw_path)
    print("Ativos no pre-cache:     %d" % len(precache))
    print("Ativos referenciados:    %d (sem .html)" % len(referenced))
    print("")
    if missing:
        print("FALTANDO no pre-cache (%d):" % len(missing))
        for asset in missing:
            print("  - %s" % asset)
        return 1
    print("OK: todo ativo local referenciado pelas paginas esta no pre-cache.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
