#!/usr/bin/env python3
"""Vypíše návštěvy webu, čtení původních textů a kliknutí na odkazy. Trvá asi minutu (služba omezuje počet dotazů)."""
import json, pathlib, re, threading, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE = "https://abacus.jasoncameron.dev/get/eeesc-web/"
ROOT = pathlib.Path(__file__).resolve().parent.parent / "content" / "texty"

lock = threading.Lock()


def get(key):
    """Služba dovolí 30 dotazů za 10 sekund; klíč, na který nikdo neklikl, neexistuje (404)."""
    for _ in range(5):
        with lock:  # rozestup mezi dotazy, samotné čekání na odpověď běží souběžně
            time.sleep(0.36)
        try:
            req = urllib.request.Request(BASE + key, headers={"User-Agent": "navstevy/1.0"})
            with urllib.request.urlopen(req, timeout=15) as r:
                return json.load(r)["value"]
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return 0
            if e.code != 429:
                raise
            time.sleep(10)
    raise SystemExit("Služba neodpovídá, zkuste to za chvíli.")


def texts():
    for p in sorted(ROOT.iterdir()):
        if p.name.startswith(("_", ".")):
            continue
        name = p.name if p.is_dir() else re.sub(r"(\.en)?\.md$", "", p.name)
        f = next((x for x in ([p / "index.md", p / "index.en.md"] if p.is_dir() else [p]) if x.exists()), None)
        if not f or f.name.endswith(".en.md") and not p.is_dir():
            continue
        head = f.read_text(encoding="utf-8").split("---", 2)[1]
        if re.search(r"^draft: true", head, re.M):
            continue
        title = re.search(r"^title: *(.+)$", head, re.M)[1].strip("\"'")
        yield name[:56], title, bool(re.search(r"^externalUrl:", head, re.M))


def show(heading, rows):
    print(f"\n{heading}")
    rows = sorted((r for r in rows if r[0]), reverse=True)
    for n, title in rows:
        print(f"{n:6}  {title}")
    if not rows:
        print("     –  zatím nic")


all_texts = list(texts())
projects = [("playlist", "Bangery 2026"), ("zvuk.nfa.cz", "Databáze českého filmového zvuku, NFA")]
keys = ["navstevy", "klik-odber"] + ["klik-" + k for k, _ in projects] + [("klik-" if ext else "cteni-") + k for k, _, ext in all_texts]
with ThreadPoolExecutor(8) as pool:
    n = dict(zip(keys, pool.map(get, keys)))

print(f"Návštěvy webu: {n['navstevy']}")
print(f"Kliknutí na odběr (RSS): {n['klik-odber']}")
show("Čtení původních textů", [(n["cteni-" + k], t) for k, t, ext in all_texts if not ext])
show("Kliknutí na projekty", [(n["klik-" + k], t) for k, t in projects])
show("Kliknutí na texty odjinud", [(n["klik-" + k], t) for k, t, ext in all_texts if ext])
