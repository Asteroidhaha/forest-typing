#!/usr/bin/env python3
"""用字频表校验中文语料的常用度覆盖，输出人工补录参考。

用法: ./.venv/bin/python tools/audit.py
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CORPUS = ROOT / "tools" / "corpus"
TOP_N = 1500
BUCKETS = [(1, 500), (501, 1000), (1001, 1500), (1501, 3000), (3001, 10**9)]


def collect_chars() -> set:
    chars = set()
    for name in ("zh-chars.txt", "zh-words.txt"):
        path = CORPUS / name
        if not path.exists():
            sys.exit(f"缺少语料文件: {path}")
        for raw in path.read_text(encoding="utf-8").splitlines():
            if not raw.strip() or raw.startswith("#"):
                continue
            parts = raw.split("\t")
            if len(parts) >= 2:
                chars.update(re.findall(r"[一-鿿]", parts[1]))
    return chars


def main() -> None:
    from hanzipy.dictionary import HanziDictionary

    dictionary = HanziDictionary()
    covered = collect_chars()
    print(f"语料覆盖不重复汉字: {len(covered)} 个\n")

    ranks = []
    unranked = []
    for ch in covered:
        info = dictionary.get_character_frequency(ch)
        number = info.get("number") if isinstance(info, dict) else None
        if number:
            ranks.append(int(number))
        else:
            unranked.append(ch)

    print("收录字的频率分布:")
    for low, high in BUCKETS:
        count = sum(1 for r in ranks if low <= r <= high)
        label = f"{low}-{high}" if high < 10**9 else f"{low}+"
        print(f"  rank {label:>10}: {count:>4} 字")
    if unranked:
        print(f"  频率表外: {len(unranked)} 字 {''.join(unranked[:20])}")

    missing = []
    for position in range(1, TOP_N + 1):
        entry = dictionary.get_character_in_frequency_list_by_position(position)
        ch = entry.get("character") if isinstance(entry, dict) else None
        if ch and ch not in covered:
            missing.append((position, ch))

    print(f"\n高频 top-{TOP_N} 中未收录: {len(missing)} 字")
    print("（虚词与抽象字未收录属正常，仅供人工筛查具象漏字）")
    for position, ch in missing[:80]:
        print(f"  #{position:<5} {ch}")
    if len(missing) > 80:
        print(f"  … 其余 {len(missing) - 80} 字略")


if __name__ == "__main__":
    main()
