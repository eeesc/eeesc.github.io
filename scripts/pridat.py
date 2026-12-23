#!/usr/bin/env python3
"""Založí koncept odkazu na článek vydaný jinde.

    python3 scripts/pridat.py https://www.voxpot.cz/clanky/...

Doplní titulek, datum, médium a přístup. Témata dopíšete sami,
pak smažete řádek "draft: true".
"""
import datetime, html, json, pathlib, re, subprocess, sys, unicodedata
from urllib.parse import urlsplit

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUTLETS = {"seznamzpravy.cz": "Seznam Zprávy", "voxpot.cz": "Voxpot", "advojka.cz": "A2",
           "hisvoice.cz": "HIS Voice", "fullmoonzine.cz": "Full Moon",
           "wave.rozhlas.cz": "Radio Wave"}


def slugify(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return "-".join(re.findall(r"[a-z0-9]+", text)[:7])


def main():
    if len(sys.argv) != 2 or not sys.argv[1].startswith(("https://", "http://")):
        sys.exit(__doc__)
    parts = urlsplit(sys.argv[1])
    url = f"{parts.scheme}://{parts.netloc}{parts.path}"  # bez sledovacích parametrů
    host = parts.netloc.removeprefix("www.")
    page = subprocess.run(["curl", "-fsSL", "--compressed", "--max-time", "30", "--", url],
                          capture_output=True, check=True).stdout.decode("utf-8", "replace")
    if url in "".join(p.read_text() for p in ROOT.glob("content/texty/*/index.md")):
        sys.exit("Tenhle článek už na webu je.")

    title = (re.search(r'property="og:title" content="([^"]+)"', page)
             or re.search(r"<title>([^<]*)</title>", page))
    if not title:
        sys.exit("Na stránce jsem nenašel titulek; článek přidejte ručně.")
    title = re.sub(r" [-–] (Seznam Zprávy|A2|HISvoice|FullMoon|Radio Wave)$", "", html.unescape(title[1]).replace("\xa0", " "))
    # Seznam má datum v metadatech, Voxpot v prvním <time> s časem.
    stamp = (re.search(r'"datePublished"\s*:\s*"([^"]+)"', page)
             or re.search(r'<time datetime="([^"]+)"[^>]*data-time-style', page)
             or re.search(r'published_time" content="([^"]+)"', page))
    issue = re.search(r"#[\d-]+/\d{4}\D{1,40}?(\d{1,2})\. (\d{1,2})\. (\d{4})",  # A2: číslo / datum
                      html.unescape(re.sub(r"<[^>]+>", " ", page)).replace("\xa0", " "))
    if host == "advojka.cz" and issue:
        date = datetime.date(int(issue[3]), int(issue[2]), int(issue[1]))
    elif stamp:
        date = datetime.datetime.fromisoformat(stamp[1].replace("Z", "+00:00")).astimezone().date()
    else:
        date = datetime.date.today()
        print("POZOR: datum vydání jsem nenašel, je tam dnešní.")
    members = any(s in html.unescape(page) for s in
                  ("jen členové Voxpot Klubu", "Článek je přístupný předplatitel",
                   "článek je jen pro předplatitele"))

    folder = ROOT / "content/texty" / slugify(title)
    folder.mkdir(parents=True)
    q = lambda s: json.dumps(s, ensure_ascii=False)
    (folder / "index.md").write_text(f"""---
title: {q(title)}
date: {date}
slug: {folder.name}
media: [{q(OUTLETS.get(host, host))}]
temata: []
podtemata: []
pristup: {"clenove" if members else "volne"}
externalUrl: {q(url)}
showReadingTime: false
draft: true
---
""")
    print(f"Založeno: {folder.relative_to(ROOT)}/index.md")


main()
