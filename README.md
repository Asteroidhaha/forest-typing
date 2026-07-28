# 🦊 林间打字

给 6 岁孩子的打字练习 —— 中文拼音 + 英文单词，一个网页，打开就能玩。

**▶️ [在线试玩](https://asteroidhaha.github.io/forest-typing/)** （需要电脑或外接键盘的 iPad）

---

## 这是什么

一个零依赖的静态网页。没有构建、没有 npm、没有服务器、不联网也能用。整个仓库是纯文本，连音效都是用 Web Audio 现场合成的。

想离线用就把仓库下载下来，双击 `index.html`。

```bash
git clone https://github.com/Asteroidhaha/forest-typing.git
cd forest-typing
open index.html          # macOS
```

## 有什么

**两条学习线，128 个关卡**

| | 内容 | 规模 |
|---|---|---|
| 🏮 拼音岛 | 声母 / 韵母 / 整体认读 → 看汉字打拼音 → 看词语打拼音 | 63 音节 + 700 单字 + 800 词语 |
| 🌿 字母林 | 认键位（基准键 → 上下排 → 全字母 → 大写 → 标点）→ 主题单词 | 8 个键位关 + 800 单词 |

中文按 14 个主题（身体 / 家人 / 动物 / 植物 / 自然 / 数字 / 方位 / 动作 / 颜色 / 器物 / 时间 / 果蔬 / 食物 / 学校）组织，英文 16 个主题（含 Dolch Sight Words 四级）。

## 设计上比较在意的几件事

**打错绝不惩罚。** 敲错时不前进、不扣分、不跳过题目 —— 只是键位轻轻抖一下、狐狸歪头说「再试一次，没关系的」，音效是 220Hz 的柔和正弦波而不是刺耳的错误提示。6 岁孩子的最大流失原因是挫败感，这条约束优先于其它一切设计。

**屏幕键盘复现真实键盘的错位。** `asdf` 行比 `qwerty` 行右移 0.25 个键宽、`zxcv` 行右移 0.75 —— 因为这套指法练习的全部目的是把肌肉记忆迁移到物理键盘，几何关系搞反等于在教错的位置感。八根手指分色，左手冷色、右手暖色。

**练过的词不会白练。** Leitner 三盒掌握度模型驱动抽题：答错的词以 5 倍权重重现，连对三次进入「已掌握」后降到 0.3 倍。没有这层，2300 个条目里孩子只会在前 50 个打转。

**声调只看不打。** 卡片显示 `píngguǒ` 帮孩子认声调，输入只需要 `pingguo`。含 ü 的题目会在 `v` 键上浮出小角标。

**能力缺失一律静默降级。** 没有语音包、AudioContext 创建失败、localStorage 不可用（隐私模式）—— 都只是安静地关掉对应功能，绝不弹技术性错误、绝不中断练习。

## 需要电脑

窗口宽度小于 900px 会显示「请在电脑上打开，我们需要键盘哦」。这是刻意的：屏幕上那个键盘只是指路示意图，**不接受点击**，没有物理键盘一个字也打不进去。

iPad 横屏配蓝牙键盘可以正常使用。

## 词库怎么改

词库是从人工维护的文本文件生成的，产物已入库，所以使用者不需要装 Python。

```bash
python3 -m venv .venv && ./.venv/bin/pip install -r tools/requirements.txt
# 编辑 tools/corpus/*.txt 或 *.tsv
./.venv/bin/python tools/gen_data.py      # 重新生成 js/data/*.js
./.venv/bin/python tools/audit.py         # 用字频表校验收录字的常用度
```

拼音由 [pypinyin](https://github.com/mozillazg/python-pinyin) 生成，不手写 —— 多音字和变调（长大 `zhǎngdà`、银行 `yínháng`、一年级 `yìniánjí`）交给它处理更可靠。生成脚本会校验主题白名单、逐主题配额、重复条目，任何一项不满足就报行号退出。

## 开发

```bash
node --test                                  # 94 个单元测试
node --test --experimental-test-coverage     # 行覆盖 95.98%，函数覆盖 100%
```

判定逻辑全部收敛在 `js/core/` 的纯函数里（UMD 包装，Node 与浏览器共用同一份代码），UI 层走 `docs/manual-acceptance.md` 的手动验收清单。

`docs/superpowers/` 下有完整的设计规格与实现计划。

## 许可

MIT
