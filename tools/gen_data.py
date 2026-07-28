#!/usr/bin/env python3
"""把 tools/corpus/ 下的人工语料生成为 js/data/*.js 静态词库。

用法:
    python3 -m venv .venv && ./.venv/bin/pip install -r tools/requirements.txt
    ./.venv/bin/python tools/gen_data.py
"""
import unicodedata
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CORPUS = ROOT / "tools" / "corpus"
OUT = ROOT / "js" / "data"

BANNER = "/* 由 tools/gen_data.py 生成，请勿手动修改。源文件：tools/corpus/ */"

# 与 js/core/levels.js 的 EN_THEME_META 逐字保持一致的主题白名单，及每主题期望词数。
EN_THEME_QUOTAS = {
    "sight1": 50, "sight2": 50, "sight3": 50, "sight4": 50,
    "animals": 50, "food": 50, "colors": 50, "numbers": 50,
    "body": 50, "home": 50, "school": 50, "nature": 50,
    "transport": 50, "play": 50, "verbs": 50, "feelings": 50,
}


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
    theme_counts: dict = {}
    with path.open(encoding="utf-8-sig") as fh:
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
            if word != word.lower():
                sys.exit(f"en-words.tsv 第 {lineno} 行单词必须全小写: {word!r}")
            if theme not in EN_THEME_QUOTAS:
                sys.exit(f"en-words.tsv 第 {lineno} 行主题不在合法列表中: {theme!r}")
            if word in seen:
                sys.exit(f"en-words.tsv 第 {lineno} 行单词重复: {word!r}")
            seen.add(word)
            theme_counts[theme] = theme_counts.get(theme, 0) + 1
            rows.append({
                "w": word,
                "z": zh,
                "e": emoji,
                "t": theme,
                "d": difficulty_by_length(word),
            })
    for theme, expected in EN_THEME_QUOTAS.items():
        actual = theme_counts.get(theme, 0)
        if actual != expected:
            sys.exit(f"主题 {theme} 应有 {expected} 词，实际 {actual} 词")
    return rows


def read_themed_lines(path: pathlib.Path) -> list:
    """读取 `主题key<TAB>条目<TAB>emoji` 三列文本，emoji 列可省略。"""
    rows = []
    with path.open(encoding="utf-8-sig") as fh:
        for lineno, raw in enumerate(fh, 1):
            line = raw.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            parts = line.split("\t")
            if len(parts) == 2:
                theme, text = parts
                emoji = ""
            elif len(parts) == 3:
                theme, text, emoji = parts
            else:
                sys.exit(f"{path.name} 第 {lineno} 行应有 2 或 3 列，实际 {len(parts)} 列: {line!r}")
            rows.append((theme.strip(), text.strip(), emoji.strip(), lineno))
    return rows


ZH_THEMES = (
    "body", "family", "animals", "plants", "nature", "numbers", "position",
    "verbs", "colors", "things", "time", "fruit", "food", "school",
)

# 每主题精确配额。脚本必须逐主题校验 —— 只校验总数的话，把某行主题名
# 打错、或在两个主题间挪错条目，只要总数不变就会静默通过，而 levels.js
# 的孤儿告警只是软警告不会中断。
ZH_CHAR_QUOTA = {
    # family/numbers/position/colors 下调、animals/verbs/things 上调：这四个
    # 主题在 40/40/40/30 的原配额下，6 岁儿童适龄且能独立成义的单字实际不够，
    # 逼出了绑定语素和语义错位的凑数字；后三个主题的适龄单字反而富余。
    "body": 50, "family": 30, "animals": 72, "plants": 45, "nature": 60,
    "numbers": 30, "position": 32, "verbs": 92, "colors": 22, "things": 82,
    "time": 45, "fruit": 45, "food": 45, "school": 50,
}
ZH_WORD_QUOTA = {
    "body": 55, "family": 55, "animals": 60, "plants": 55, "nature": 60,
    "numbers": 50, "position": 50, "verbs": 70, "colors": 45, "things": 70,
    "time": 55, "fruit": 55, "food": 60, "school": 60,
}


def check_quota(name: str, rows: list, quota: dict) -> None:
    counted = {}
    for row in rows:
        counted[row["t"]] = counted.get(row["t"], 0) + 1
    for theme in quota:
        actual = counted.get(theme, 0)
        if actual != quota[theme]:
            sys.exit(f"{name} 主题 {theme!r} 应为 {quota[theme]} 条，实际 {actual} 条")
    total = sum(quota.values())
    if len(rows) != total:
        sys.exit(f"{name} 合计应为 {total} 条，实际 {len(rows)} 条")


# pypinyin 出错时的人工覆盖。每一条都必须注明为什么 pypinyin 是错的。
# 键为语料条目原文，值为 (带声调拼音, 键盘形式)。
PINYIN_OVERRIDES = {
    # pypinyin 短语词典未收「炸鸡」，回退到单字默认 zhà（爆炸义）；
    # 烹饪义应为 zhá，可对照 pypinyin 自己对「油炸」给出的 yóuzhá。
    "炸鸡": ("zhájī", "zhaji"),
}


def build_chinese(path: pathlib.Path, quota: dict, is_word: bool) -> list:
    from pypinyin import pinyin, lazy_pinyin, Style

    rows = []
    seen = set()
    for theme, text, emoji, lineno in read_themed_lines(path):
        if theme not in ZH_THEMES:
            sys.exit(f"{path.name} 第 {lineno} 行主题非法: {theme!r}（合法值见 ZH_THEMES）")
        if text in seen:
            sys.exit(f"{path.name} 第 {lineno} 行条目重复: {text!r}")
        seen.add(text)

        # 强制 NFC 预组合：js/core/pinyin.js 的 TONE_MAP 键是预组合字符，
        # 若拼音以 NFD（基字符 + 组合声调符）形式落盘，声调将无法剥离。
        toned = unicodedata.normalize(
            "NFC", "".join(x[0] for x in pinyin(text, style=Style.TONE))
        )
        keys = "".join(lazy_pinyin(text, v_to_u=False))

        if text in PINYIN_OVERRIDES:
            override_toned, override_keys = PINYIN_OVERRIDES[text]
            if (override_toned, override_keys) == (toned, keys):
                sys.exit(
                    f"{path.name} 第 {lineno} 行: PINYIN_OVERRIDES[{text!r}] 与 pypinyin"
                    f" 当前输出一致（{toned!r}/{keys!r}），这条覆盖已失效，请删除"
                )
            toned, keys = override_toned, override_keys

        if not keys.isascii() or not keys.isalpha():
            sys.exit(f"{path.name} 第 {lineno} 行拼音含非法字符: {text!r} -> {keys!r}")

        if is_word:
            difficulty = 2 if len(text) <= 2 else 3
        else:
            # 6+ 键的常用单字只有约 14 个、且全部来自 zhuang/chuang/shuang
            # 音节族（双字母声母 zh/ch/sh 配上 4 字母韵母 uang 才够 6 键），
            # 用 6 做第 3 档门槛会逼着每个主题塞入语义无关的字凑数。改用
            # 2/4 门槛后，各主题能用语义贴切的常见字撑满第 3 档。
            difficulty = 1 if len(keys) <= 2 else (2 if len(keys) <= 4 else 3)

        rows.append({"h": text, "p": toned, "k": keys, "e": emoji, "t": theme, "d": difficulty})

    check_quota(path.name, rows, quota)
    return rows


PINYIN_CATEGORIES = ("shengmu", "yunmu", "zhengti")


def build_pinyin_basics() -> list:
    """读取 `分类<TAB>音节`，分类须为 shengmu / yunmu / zhengti 之一。"""
    path = CORPUS / "zh-pinyin.txt"
    out = []
    seen = set()
    for lineno, raw in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
        line = raw.rstrip()
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.split("\t")
        if len(parts) != 2:
            sys.exit(f"zh-pinyin.txt 第 {lineno} 行应有 2 列，实际 {len(parts)} 列: {line!r}")
        category, syllable = (p.strip() for p in parts)
        if category not in PINYIN_CATEGORIES:
            sys.exit(f"zh-pinyin.txt 第 {lineno} 行分类非法: {category!r}")
        if not syllable.isascii() or not syllable.isalpha():
            sys.exit(f"zh-pinyin.txt 第 {lineno} 行音节含非法字符: {syllable!r}（ü 请写作 v）")
        if syllable in seen:
            sys.exit(f"zh-pinyin.txt 第 {lineno} 行音节重复: {syllable!r}")
        seen.add(syllable)
        out.append({"s": syllable, "t": category})
    return out


def main() -> None:
    print("生成英文词库…")
    english = build_english()
    if len(english) != 800:
        sys.exit(f"英文词库应为 800 条，实际 {len(english)} 条")
    emit("en-words.js", "enWords", english)

    print("生成拼音基础…")
    emit("zh-pinyin.js", "zhPinyin", build_pinyin_basics())

    print("生成中文单字…")
    emit("zh-chars.js", "zhChars", build_chinese(CORPUS / "zh-chars.txt", ZH_CHAR_QUOTA, is_word=False))

    print("生成中文词语…")
    emit("zh-words.js", "zhWords", build_chinese(CORPUS / "zh-words.txt", ZH_WORD_QUOTA, is_word=True))

    print("完成。")


if __name__ == "__main__":
    main()
