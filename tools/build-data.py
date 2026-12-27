"""Build assets/nt-data.js from the Berean Standard Bible USFX (public domain / CC0 via eBible.org, mirrored in seven1m/open-bibles).

Parser contract: walk <p>-like paragraphs once, in document order; append each text node exactly once
(node.text when entering a node, child.tail exactly once by its parent); skip footnote subtrees entirely.
The previous walk appended ancestors' tails repeatedly, doubling words like "This This" (Matt 1:1). Assertions below guard against regression.

Also writes assets/verse-hashes.json, the US-195 per-verse hash manifest: a JSON sidecar next to
nt-data.js, deliberately not a .js and not loaded by index.html (the app never reads it; the verify
gate hashes the live NT text and compares). Keys are "BOOK ch:v" in canonical order; values are the
full sha256 hex digest of the normalized verse text, UTF-8 encoded. An intentional text change
regenerates it as a reviewable diff: one line per changed verse, plus the manifestHash.
"""
import hashlib
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET

NT_CODES = ["MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH", "PHP",
            "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS", "1PE", "2PE",
            "1JN", "2JN", "3JN", "JUD", "REV"]
PARA_TAGS = {"p", "q", "li", "pm", "pmo", "m"}
SKIP_TAGS = {"f", "fr", "ft"}
SRC_URL = "https://raw.githubusercontent.com/seven1m/open-bibles/master/eng-bsb.usfx.xml"
EXPECTED_VERSES = 7941  # BSB NA28-based count; sanity assert and verse-hashes manifest both fail on any other count


def find_source():
    here = os.path.dirname(os.path.abspath(__file__))
    candidates = [
        os.path.join(here, "cache", "eng-bsb.usfx.xml"),
        os.path.join(os.environ.get("TEMP", ""), "nt-atlas-src", "eng-bsb.usfx.xml"),
    ]
    for path in candidates:
        if path and os.path.exists(path):
            return path
    dest = candidates[0]
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    print("Downloading BSB USFX from", SRC_URL)
    urllib.request.urlretrieve(SRC_URL, dest)
    return dest


def clean(text):
    text = re.sub(r"\s+", " ", text).strip()
    text = re.sub(r"([a-z])([A-Z])", r"\1 \2", text)  # fix "saints.Amen" style joins, once
    return text


class BookParser:
    def __init__(self):
        self.chapters = {}
        self.headings = {}   # ch -> [{"v": firstVerseOfSection, "t": heading}]
        self.paras = {}      # ch -> [verse numbers that start a new paragraph]
        self.pending_headings = []
        self.para_fresh = False
        self.ch = None
        self.verse = None

    def add_text(self, text):
        if self.ch is None or self.verse is None or not text:
            return
        bucket = self.chapters.setdefault(self.ch, {})
        bucket[self.verse] = bucket.get(self.verse, "") + text

    def walk(self, node, in_para):
        tag = node.tag
        if tag == "c":
            self.ch = int(node.get("id"))
            self.verse = None
            self.para_fresh = False
            self.chapters.setdefault(self.ch, {})
            return
        if tag == "v":
            self.verse = int(node.get("id"))
            self.chapters.setdefault(self.ch, {}).setdefault(self.verse, "")
            # A heading seen since the last verse anchors to this verse.
            for title in self.pending_headings:
                self.headings.setdefault(self.ch, []).append({"v": self.verse, "t": title})
            self.pending_headings = []
            # First verse inside a freshly opened paragraph starts a paragraph break.
            if self.para_fresh and self.verse != 1:
                self.paras.setdefault(self.ch, []).append(self.verse)
            self.para_fresh = False
            return
        if tag in SKIP_TAGS:
            return
        if tag == "s" and self.ch is not None:
            heading = clean("".join(node.itertext()))
            if heading:
                self.pending_headings.append(heading)
            return
        para = in_para or tag in PARA_TAGS
        if tag in PARA_TAGS and not in_para:
            self.para_fresh = True
        if para and node.text:
            self.add_text(node.text)
        for child in node:
            self.walk(child, para)
            if para and child.tail:
                self.add_text(child.tail)
        # tail of this node is appended by the parent loop, exactly once


def parse_book(book_el):
    parser = BookParser()
    for child in book_el:
        parser.walk(child, False)
    chapters = {}
    for ch, vs in sorted(parser.chapters.items()):
        cleaned = {str(v): clean(t) for v, t in sorted(vs.items()) if clean(t)}
        if cleaned:
            chapters[str(ch)] = cleaned
    headings = {str(k): v for k, v in sorted(parser.headings.items()) if v}
    paras = {str(k): sorted(set(v)) for k, v in sorted(parser.paras.items()) if v}
    return {"chapters": chapters, "headings": headings, "paras": paras}


def normalize_verse(text):
    # Canonical hashed form: the clean() every verse already went through in parse_book
    # (collapse whitespace runs, trim, un-join [a-z][A-Z] boundaries). Idempotent, so the
    # verify gate can re-clean the live nt-data.js text in JS and get the same digest.
    return clean(text)


def build_verse_hashes(data):
    # {"BOOK ch:v": sha256-hex} in canonical NT_CODES / numeric chapter / numeric verse
    # order (passage order, not lexicographic). manifestHash = sha256 of the canonical
    # lines "BOOK ch:v<space><hash>\n" (UTF-8) in that order; it is stored in the file's
    # meta rather than computed over the file bytes, which would be self-referential.
    verses = {}
    for code in NT_CODES:
        chapters = data[code]["chapters"]
        for ch in sorted(chapters, key=int):
            for v in sorted(chapters[ch], key=int):
                verses[f"{code} {ch}:{v}"] = hashlib.sha256(
                    normalize_verse(chapters[ch][v]).encode("utf-8")
                ).hexdigest()
    assert len(verses) == EXPECTED_VERSES, (
        f"verse-hashes: {len(verses)} verses != {EXPECTED_VERSES} expected (refusing to write manifest)"
    )
    canonical = "".join(f"{k} {h}\n" for k, h in verses.items())
    manifest_hash = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    manifest = {
        "format": "nt-atlas/verse-hashes@1",
        "generatedBy": "python tools/build-data.py",
        "source": SRC_URL,
        "algorithm": "sha256(normalize_verse(text) as UTF-8); normalize_verse = clean(): collapse whitespace runs to one space, trim, insert space at [a-z][A-Z] boundaries in one global pass",
        "verseCount": len(verses),
        "manifestHash": manifest_hash,
        "verses": verses,
    }
    return manifest, manifest_hash


def assert_sanity(data):
    total_ch = sum(len(b["chapters"]) for b in data.values())
    total_v = sum(len(vs) for b in data.values() for vs in b["chapters"].values())
    assert len(data) == 27, f"books={len(data)}"
    assert total_ch == 260, f"chapters={total_ch}"
    assert total_v == EXPECTED_VERSES, f"verses={total_v} (BSB NA28-based count; KJV/TR prints 7957)"
    matt11 = data["MAT"]["chapters"]["1"]["1"]
    assert matt11.startswith("This is the record"), matt11[:80]
    assert "Abraham was the father of Isaac" in data["MAT"]["chapters"]["1"]["2"]
    bad = ["This This", "Abraham Abraham", "Reconcile Reconcile", "  "]
    for code, book in data.items():
        for ch, vs in book["chapters"].items():
            for v, text in vs.items():
                for pat in bad:
                    assert pat not in text, f"{code} {ch}:{v} contains {pat!r}: {text[:100]}"
    words = sum(len(t.split()) for b in data.values() for vs in b["chapters"].values() for t in vs.values())
    assert 160000 < words < 190000, f"words={words}"
    n_head = sum(len(hs) for b in data.values() for hs in b["headings"].values())
    assert n_head > 800, f"headings={n_head}"
    for code, book in data.items():
        for ch, hs in book["headings"].items():
            for h in hs:
                assert isinstance(h["v"], int) and isinstance(h["t"], str) and h["t"], f"{code} {ch} bad heading {h}"
                assert str(h["v"]) in book["chapters"][ch], f"{code} {ch} heading anchor missing verse {h}"
        for ch, starts in book["paras"].items():
            for v in starts:
                assert str(v) in book["chapters"][ch], f"{code} {ch} para anchor missing verse {v}"
    return total_v, words


def main():
    src = find_source()
    root = ET.parse(src).getroot()
    data = {}
    for book_el in root.iter("book"):
        code = book_el.get("id")
        if code in NT_CODES:
            data[code] = parse_book(book_el)
    missing = [c for c in NT_CODES if c not in data]
    assert not missing, f"missing books {missing}"
    verses, words = assert_sanity(data)
    manifest, manifest_hash = build_verse_hashes(data)
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    here = os.path.dirname(os.path.abspath(__file__))
    dest = os.path.join(here, "..", "assets", "nt-data.js")
    header = (
        '"use strict";\n'
        "/* GENERATED FILE - do not edit by hand. Regenerate with: python tools/build-data.py\n"
        "   Source: Berean Standard Bible USFX (eBible.org / seven1m/open-bibles), NT books only.\n"
        "   NA28-based Greek text; 7,941 verses (16 TR/KJV longer readings absent - see the app's \"What am I missing?\" tab). */\n"
        "window.NTApp = window.NTApp || {};\n"
    )
    with open(dest, "w", encoding="utf-8") as fh:
        fh.write(header)
        fh.write("NTApp.NT = " + payload + ";\n")
        fh.write("NTApp.WORDCOUNT = " + str(words) + ";\n")
    hashes_dest = os.path.join(here, "..", "assets", "verse-hashes.json")
    with open(hashes_dest, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    print(f"wrote {dest}: {verses} verses, {words} words, {os.path.getsize(dest)} bytes")
    print(f"wrote assets/verse-hashes.json: {manifest['verseCount']} verse hashes, manifestHash={manifest_hash}, {os.path.getsize(hashes_dest)} bytes")


if __name__ == "__main__":
    main()
