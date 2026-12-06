#!/usr/bin/env python3
"""Bündelt den Quellordner zu einer einzigen HTML-Datei."""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
def read(*p):
    with open(os.path.join(HERE, *p), encoding="utf-8") as fh: return fh.read()
def build():
    html = read("index.html").replace('<link rel="stylesheet" href="css/app.css">',
        "<style>\n" + read("css", "app.css").strip() + "\n</style>", 1)
    def inline(m):
        src = m.group(1)
        if src.startswith("http"): return m.group(0)
        return "<script>\n" + read(*src.split("/")).strip() + "\n</script>"
    html, n = re.subn(r'<script src="([^"]+)"></script>', inline, html)
    if n < 2: raise SystemExit("keine lokalen Skripte gefunden")
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "dist", "sebas-all-in-one.html")
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    open(out, "w", encoding="utf-8").write(html)
    print("%d Skripte gebündelt -> %s (%.2f MB)" % (n, out, os.path.getsize(out)/1024/1024))
build()
