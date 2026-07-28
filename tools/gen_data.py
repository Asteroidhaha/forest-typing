#!/usr/bin/env python3
"""把 tools/corpus/ 下的人工语料生成为 js/data/*.js 静态词库。

用法:
    python3 -m venv .venv && ./.venv/bin/pip install -r tools/requirements.txt
    ./.venv/bin/python tools/gen_data.py
"""
import csv
import unicodedata
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CORPUS = ROOT / "tools" / "corpus"
OUT = ROOT / "js" / "data"

BANNER = "/* 由 tools/gen_data.py 生成，请勿手动修改。源文件：tools/corpus/ */"


def difficulty_by_length(word: str) -> int:
    length = len(word)
    if length <= 3:
        return 1
    if length <= 5:
        return 2
    return 3


def emit(filename: str, global_name: str, rows: list) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    body = ",\n".join("  " + json.dumps(r, ensure_ascii=False) for r in rows)
    text = (
        f"{BANNER}\n"
        f"window.FT = window.FT || {{}};\n"
        f"window.FT.Data = window.FT.Data || {{}};\n"
        f"window.FT.Data.{global_name} = [\n{body}\n];\n"
    )
    (OUT / filename).write_text(text, encoding="utf-8")
    print(f"  {filename}: {len(rows)} 条")


def build_english() -> list:
    path = CORPUS / "en-words.tsv"
    rows = []
    seen = set()
    with path.open(encoding="utf-8") as fh:
        for lineno, raw in enumerate(fh, 1):
            line = raw.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            parts = line.split("\t")
            if len(parts) != 4:
                sys.exit(f"en-words.tsv 第 {lineno} 行应有 4 列，实际 {len(parts)} 列: {line!r}")
            word, zh, emoji, theme = (p.strip() for p in parts)
            if not word.isascii() or not word.isalpha():
                sys.exit(f"en-words.tsv 第 {lineno} 行单词含非字母字符: {word!r}")
            key = word.lower()
            if key in seen:
                sys.exit(f"en-words.tsv 第 {lineno} 行单词重复: {word!r}")
            seen.add(key)
            rows.append({
                "w": key,
                "z": zh,
                "e": emoji,
                "t": theme,
                "d": difficulty_by_length(key),
            })
    return rows


def main() -> None:
    print("生成英文词库…")
    english = build_english()
    if len(english) != 800:
        sys.exit(f"英文词库应为 800 条，实际 {len(english)} 条")
    emit("en-words.js", "enWords", english)
    print("完成。")


if __name__ == "__main__":
    main()
