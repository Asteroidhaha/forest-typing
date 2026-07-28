# 林间打字（Forest Typing）实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个双击即用、零运行时依赖的网页版儿童打字练习软件，覆盖中文拼音 1500 字词与英文 800 单词，面向 6 岁儿童。

**Architecture:** 纯静态站点，`file://` 协议下直接运行。所有判定逻辑收敛在 `js/core/` 的 UMD 纯函数模块中（同时导出到 `window.FT` 与 `module.exports`），使 CLI 与浏览器共用同一份代码。UI 层通过全局命名空间消费核心层。词库由 Python 脚本从人工 curate 的文本语料生成为静态 `.js` 文件并入库。

**Tech Stack:** 原生 HTML / CSS / JavaScript（ES2020，无框架、无构建）· Web Audio API（合成音效）· Web Speech API（TTS）· localStorage · 开发期：Node `node:test`（测试）、Python `pypinyin` + `hanzipy`（词库生成）

**规格来源:** `docs/superpowers/specs/2026-07-28-kids-typing-practice-design.md`

---

## Global Constraints

以下约束适用于**每一个** Task，不再逐条重复：

- **运行时零依赖**：不得引入任何 npm 包、CDN 链接、外部字体、外部图片、音频文件。Node 与 Python 仅在开发期使用。
- **`file://` 兼容**：禁止 `<script type="module">`、禁止 `import`/`export` 语法、禁止 `fetch()` / `XMLHttpRequest`。只用经典 `<script src>` 与 `<link rel="stylesheet">`。
- **不可变数据**：所有核心层函数必须返回**新对象**，禁止原地修改入参。这是项目最高优先级的编码约束。
- **文件规模**：单文件不超过 400 行。`js/data/*.js` 生成产物豁免。
- **命名**：变量与函数 `camelCase`；布尔量以 `is`/`has`/`should`/`can` 开头；常量 `UPPER_SNAKE_CASE`；命名空间对象 `PascalCase`。
- **UMD 模板**：`js/core/*.js` 一律使用 Task 1 建立的 UMD 包装模板，不得偏离。
- **测试命令**：`node --test`。覆盖率：`node --test --experimental-test-coverage`。`js/core/` 行覆盖目标 ≥ 80%。
- **不惩罚原则**：任何情况下打错都不得前进、不得扣分、不得跳过、不得播放刺耳音效。这条约束优先于其它一切交互设计。
- **降级不中断**：任何能力探测失败（TTS / AudioContext / localStorage）都只能静默降级，禁止弹出技术性错误信息或阻塞练习流程。
- **配色与动效**：一律引用 `css/tokens.css` 中的 CSS 变量，禁止在组件样式里硬编码色值或时长。
- **提交**：每个 Task 至少一次提交，遵循 `<type>: <description>` 约定式提交格式，中文描述。不加 Co-Authored-By（用户全局禁用了署名）。

---

## 文件结构

| 文件 | 职责 | 由谁创建 |
|---|---|---|
| `js/core/fingers.js` | 键位 → 手指映射与配色查表 | Task 1 |
| `js/core/pinyin.js` | 声调剥离、ü↔v 归一化、输入合法性 | Task 2 |
| `js/core/storage.js` | 状态持久化、跨日重置、后端可注入 | Task 3 |
| `js/core/mastery.js` | Leitner 盒转移与加权抽题 | Task 4 |
| `js/core/session.js` | 关卡状态机：按键判定、连击、准确率、星级 | Task 5 |
| `js/core/levels.js` | 由词库装配关卡列表与题池 | Task 6 |
| `tools/gen_data.py` | 语料 → `js/data/*.js` | Task 7 |
| `tools/corpus/en-words.tsv` | 800 英文词源 | Task 7 |
| `tools/corpus/zh-chars.txt` `zh-words.txt` | 1500 中文字词源 | Task 8 |
| `tools/audit.py` | 字频覆盖度校验报告 | Task 9 |
| `js/data/en-keys.js` | 8 个键位关序列 | Task 9 |
| `css/tokens.css` | 设计令牌 | Task 10 |
| `css/base.css` | 纸纹背景、排版、动效基元 | Task 10 |
| `css/components.css` | 卡片 / 键盘 / 狐狸 / 星星 / 横幅 | Task 10 |
| `index.html` | 入口与三屏 DOM 骨架 | Task 10 |
| `js/ui/keyboard.js` | 虚拟键盘渲染、高亮、按下反馈 | Task 11 |
| `js/audio.js` | Web Audio 合成音效 + TTS | Task 12 |
| `js/ui/stage.js` | 题目卡片、字母落位、狐狸表情 | Task 13 |
| `js/ui/screens.js` | 三屏切换、首页、结算屏 | Task 14 |
| `js/app.js` | 装配、键盘事件、输入法检测 | Task 15 |
| `docs/manual-acceptance.md` | 手动验收清单 | Task 16 |

---

## Task 1: 手指映射模块与 UMD/测试基建

本 Task 同时确立整个项目的 UMD 模板与测试范式，后续核心模块一律照此模式。

**Files:**
- Create: `js/core/fingers.js`
- Test: `tests/fingers.test.js`

**Interfaces:**
- Consumes: 无
- Produces:
  - `FT.Fingers.ALL` → 9 元素数组，每项 `{ id, hand, name, label, color, keys }`
  - `FT.Fingers.forKey(ch: string)` → `{ id, hand, name, label, color, keys }` 或 `null`
  - `FT.Fingers.colorOf(fingerId: string)` → 色值字符串或 `null`

- [ ] **Step 1: 写失败测试**

创建 `tests/fingers.test.js`：

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Fingers = require('../js/core/fingers.js');

test('ALL 包含 8 根手指加拇指共 9 项', () => {
  assert.strictEqual(Fingers.ALL.length, 9);
});

test('左手为冷色系、右手为暖色系，色值互不重复', () => {
  const colors = Fingers.ALL.map((f) => f.color);
  assert.strictEqual(new Set(colors).size, 9);
});

test('基准键位映射到正确的手指', () => {
  assert.strictEqual(Fingers.forKey('a').id, 'l-pinky');
  assert.strictEqual(Fingers.forKey('s').id, 'l-ring');
  assert.strictEqual(Fingers.forKey('d').id, 'l-middle');
  assert.strictEqual(Fingers.forKey('f').id, 'l-index');
  assert.strictEqual(Fingers.forKey('j').id, 'r-index');
  assert.strictEqual(Fingers.forKey('k').id, 'r-middle');
  assert.strictEqual(Fingers.forKey('l').id, 'r-ring');
  assert.strictEqual(Fingers.forKey(';').id, 'r-pinky');
});

test('食指负责的双列键位都能映射', () => {
  for (const ch of 'rtfgvb') assert.strictEqual(Fingers.forKey(ch).id, 'l-index');
  for (const ch of 'yuhjnm') assert.strictEqual(Fingers.forKey(ch).id, 'r-index');
});

test('空格映射到拇指', () => {
  assert.strictEqual(Fingers.forKey(' ').id, 'thumb');
});

test('26 个字母全部有手指归属', () => {
  for (const ch of 'abcdefghijklmnopqrstuvwxyz') {
    assert.ok(Fingers.forKey(ch), `字母 ${ch} 缺少手指映射`);
  }
});

test('大写字母按小写查表', () => {
  assert.strictEqual(Fingers.forKey('A').id, 'l-pinky');
});

test('未知字符返回 null', () => {
  assert.strictEqual(Fingers.forKey('§'), null);
  assert.strictEqual(Fingers.forKey(''), null);
  assert.strictEqual(Fingers.forKey(undefined), null);
});

test('label 为中文可读描述', () => {
  assert.strictEqual(Fingers.forKey('f').label, '左手 食指');
  assert.strictEqual(Fingers.forKey('j').label, '右手 食指');
});

test('colorOf 按 id 返回色值', () => {
  assert.strictEqual(Fingers.colorOf('l-index'), '#A5D6A7');
  assert.strictEqual(Fingers.colorOf('nope'), null);
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/fingers.test.js
```

Expected: FAIL —— `Cannot find module '../js/core/fingers.js'`

- [ ] **Step 3: 写最小实现**

创建 `js/core/fingers.js`：

```js
/* 键位 → 手指映射。左手冷色系、右手暖色系，便于儿童记忆。 */
(function (factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (typeof window !== 'undefined') {
    window.FT = window.FT || {};
    window.FT.Fingers = api;
  }
})(function () {
  'use strict';

  const ALL = [
    { id: 'l-pinky',  hand: 'left',  name: '小指',  label: '左手 小指',  color: '#B39DDB', keys: '1qaz`' },
    { id: 'l-ring',   hand: 'left',  name: '无名指', label: '左手 无名指', color: '#90CAF9', keys: '2wsx' },
    { id: 'l-middle', hand: 'left',  name: '中指',  label: '左手 中指',  color: '#80CBC4', keys: '3edc' },
    { id: 'l-index',  hand: 'left',  name: '食指',  label: '左手 食指',  color: '#A5D6A7', keys: '45rtfgvb' },
    { id: 'r-index',  hand: 'right', name: '食指',  label: '右手 食指',  color: '#FFE082', keys: '67yuhjnm' },
    { id: 'r-middle', hand: 'right', name: '中指',  label: '右手 中指',  color: '#FFCC80', keys: '8ik,' },
    { id: 'r-ring',   hand: 'right', name: '无名指', label: '右手 无名指', color: '#FFAB91', keys: '9ol.' },
    { id: 'r-pinky',  hand: 'right', name: '小指',  label: '右手 小指',  color: '#F48FB1', keys: "0p;/-='[]" },
    { id: 'thumb',    hand: 'both',  name: '拇指',  label: '大拇指',     color: '#A8C296', keys: ' ' }
  ];

  const KEY_INDEX = ALL.reduce((acc, finger) => {
    for (const ch of finger.keys) { acc[ch] = finger; }
    return acc;
  }, Object.create(null));

  const COLOR_INDEX = ALL.reduce((acc, finger) => {
    acc[finger.id] = finger.color;
    return acc;
  }, Object.create(null));

  function forKey(ch) {
    if (typeof ch !== 'string' || ch.length !== 1) { return null; }
    return KEY_INDEX[ch.toLowerCase()] || null;
  }

  function colorOf(fingerId) {
    return COLOR_INDEX[fingerId] || null;
  }

  return { ALL, forKey, colorOf };
});
```

- [ ] **Step 4: 运行测试确认通过**

```bash
node --test tests/fingers.test.js
```

Expected: PASS，11 项测试全绿

- [ ] **Step 5: 提交**

```bash
git add js/core/fingers.js tests/fingers.test.js
git commit -m "feat: 添加键位到手指的映射模块与 UMD 测试基建"
```

---

## Task 2: 拼音处理模块

**Files:**
- Create: `js/core/pinyin.js`
- Test: `tests/pinyin.test.js`

**Interfaces:**
- Consumes: 无
- Produces:
  - `FT.Pinyin.stripTone(s: string)` → 去掉声调符号、**保留 ü** 的字符串
  - `FT.Pinyin.toKeys(s: string)` → 去声调且 **ü → v** 的键盘输入形式
  - `FT.Pinyin.normalize(s: string)` → 小写、去首尾空白、ü→v
  - `FT.Pinyin.isTypableChar(ch: string)` → 该字符是否为可输入的 a–z

- [ ] **Step 1: 写失败测试**

创建 `tests/pinyin.test.js`：

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Pinyin = require('../js/core/pinyin.js');

test('stripTone 去掉声调但保留 ü', () => {
  assert.strictEqual(Pinyin.stripTone('píngguǒ'), 'pingguo');
  assert.strictEqual(Pinyin.stripTone('lǜsè'), 'lüse');
  assert.strictEqual(Pinyin.stripTone('nǚér'), 'nüer');
  assert.strictEqual(Pinyin.stripTone('mā'), 'ma');
});

test('stripTone 覆盖全部四声的六个元音', () => {
  assert.strictEqual(Pinyin.stripTone('āáǎà'), 'aaaa');
  assert.strictEqual(Pinyin.stripTone('ēéěè'), 'eeee');
  assert.strictEqual(Pinyin.stripTone('īíǐì'), 'iiii');
  assert.strictEqual(Pinyin.stripTone('ōóǒò'), 'oooo');
  assert.strictEqual(Pinyin.stripTone('ūúǔù'), 'uuuu');
  assert.strictEqual(Pinyin.stripTone('ǖǘǚǜ'), 'üüüü');
});

test('toKeys 把 ü 换成 v，得到键盘输入形式', () => {
  assert.strictEqual(Pinyin.toKeys('lǜsè'), 'lvse');
  assert.strictEqual(Pinyin.toKeys('nǚér'), 'nver');
  assert.strictEqual(Pinyin.toKeys('píngguǒ'), 'pingguo');
  assert.strictEqual(Pinyin.toKeys('lǘ'), 'lv');
});

test('toKeys 结果只含 a-z', () => {
  const out = Pinyin.toKeys('zhǎngdà yínháng yuèqì');
  assert.match(out.replace(/ /g, ''), /^[a-z]+$/);
});

test('normalize 统一大小写与 ü', () => {
  assert.strictEqual(Pinyin.normalize('  LÜ  '), 'lv');
  assert.strictEqual(Pinyin.normalize('Ping'), 'ping');
});

test('isTypableChar 只认 a-z', () => {
  assert.strictEqual(Pinyin.isTypableChar('a'), true);
  assert.strictEqual(Pinyin.isTypableChar('z'), true);
  assert.strictEqual(Pinyin.isTypableChar('ü'), false);
  assert.strictEqual(Pinyin.isTypableChar('1'), false);
  assert.strictEqual(Pinyin.isTypableChar(''), false);
});

test('空值与非字符串安全返回空串', () => {
  assert.strictEqual(Pinyin.stripTone(''), '');
  assert.strictEqual(Pinyin.stripTone(null), '');
  assert.strictEqual(Pinyin.toKeys(undefined), '');
  assert.strictEqual(Pinyin.normalize(42), '');
});

test('不修改入参', () => {
  const input = 'lǜsè';
  Pinyin.toKeys(input);
  assert.strictEqual(input, 'lǜsè');
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/pinyin.test.js
```

Expected: FAIL —— `Cannot find module '../js/core/pinyin.js'`

- [ ] **Step 3: 写最小实现**

创建 `js/core/pinyin.js`：

```js
/* 拼音处理：声调剥离与 ü↔v 键盘形式转换。 */
(function (factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (typeof window !== 'undefined') {
    window.FT = window.FT || {};
    window.FT.Pinyin = api;
  }
})(function () {
  'use strict';

  const TONE_MAP = {
    'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a',
    'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
    'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
    'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
    'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u',
    'ǖ': 'ü', 'ǘ': 'ü', 'ǚ': 'ü', 'ǜ': 'ü',
    'ń': 'n', 'ň': 'n', 'ǹ': 'n', 'ḿ': 'm'
  };

  function stripTone(source) {
    if (typeof source !== 'string') { return ''; }
    let out = '';
    for (const ch of source) { out += TONE_MAP[ch] || ch; }
    return out;
  }

  function toKeys(source) {
    return stripTone(source).replace(/ü/g, 'v');
  }

  function normalize(source) {
    if (typeof source !== 'string') { return ''; }
    return toKeys(source.trim().toLowerCase());
  }

  function isTypableChar(ch) {
    return typeof ch === 'string' && ch.length === 1 && ch >= 'a' && ch <= 'z';
  }

  return { stripTone, toKeys, normalize, isTypableChar };
});
```

- [ ] **Step 4: 运行测试确认通过**

```bash
node --test tests/pinyin.test.js
```

Expected: PASS，8 项测试全绿

- [ ] **Step 5: 提交**

```bash
git add js/core/pinyin.js tests/pinyin.test.js
git commit -m "feat: 添加拼音声调剥离与 ü/v 转换模块"
```

---

## Task 3: 状态持久化模块

后端可注入，使 Node 测试无需 DOM 即可覆盖降级路径。

**Files:**
- Create: `js/core/storage.js`
- Test: `tests/storage.test.js`

**Interfaces:**
- Consumes: 无
- Produces:
  - `FT.Storage.DEFAULT_STATE` → 冻结的默认状态对象
  - `FT.Storage.create(backend?)` → `{ load, save, isPersistent }` 实例；`backend` 省略时使用 `window.localStorage`
  - `FT.Storage.rollDaily(state, todayStr)` → **新** state，跨日时把 `daily.done` 归零
  - `FT.Storage.STORAGE_KEY` → `'forest-typing-v1'`

state 形状：
```js
{ version: 1, stars: 0, muted: false,
  daily: { date: '2026-07-28', done: 0, goal: 3 },
  progress: {},   // 关卡 id → { best: 1|2|3 }
  mastery: {} }   // 条目 id → mastery record
```

- [ ] **Step 1: 写失败测试**

创建 `tests/storage.test.js`：

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Storage = require('../js/core/storage.js');

function memoryBackend(initial) {
  const box = { ...initial };
  return {
    getItem: (k) => (k in box ? box[k] : null),
    setItem: (k, v) => { box[k] = String(v); },
    _box: box
  };
}

function throwingBackend() {
  return {
    getItem: () => { throw new Error('denied'); },
    setItem: () => { throw new Error('denied'); }
  };
}

test('空后端返回默认状态', () => {
  const s = Storage.create(memoryBackend({}));
  const state = s.load();
  assert.strictEqual(state.version, 1);
  assert.strictEqual(state.stars, 0);
  assert.strictEqual(state.daily.goal, 3);
  assert.deepStrictEqual(state.mastery, {});
});

test('保存后能原样读回', () => {
  const backend = memoryBackend({});
  const s = Storage.create(backend);
  const saved = { ...Storage.DEFAULT_STATE, stars: 42 };
  assert.strictEqual(s.save(saved), true);
  assert.strictEqual(Storage.create(backend).load().stars, 42);
});

test('损坏的 JSON 回退到默认状态而不抛错', () => {
  const s = Storage.create(memoryBackend({ 'forest-typing-v1': '{oops' }));
  assert.strictEqual(s.load().stars, 0);
});

test('版本号不符时丢弃旧数据', () => {
  const stale = JSON.stringify({ version: 0, stars: 999 });
  const s = Storage.create(memoryBackend({ 'forest-typing-v1': stale }));
  assert.strictEqual(s.load().stars, 0);
});

test('后端抛异常时降级为内存态且不崩溃', () => {
  const s = Storage.create(throwingBackend());
  assert.strictEqual(s.isPersistent(), false);
  assert.strictEqual(s.save({ ...Storage.DEFAULT_STATE, stars: 7 }), false);
  assert.strictEqual(s.load().stars, 7, '降级后应从内存读回');
});

test('可用后端报告 isPersistent 为 true', () => {
  assert.strictEqual(Storage.create(memoryBackend({})).isPersistent(), true);
});

test('rollDaily 跨日时把 done 归零并更新日期', () => {
  const before = { ...Storage.DEFAULT_STATE, daily: { date: '2026-07-27', done: 5, goal: 3 } };
  const after = Storage.rollDaily(before, '2026-07-28');
  assert.strictEqual(after.daily.done, 0);
  assert.strictEqual(after.daily.date, '2026-07-28');
  assert.strictEqual(after.daily.goal, 3, '目标值应保留');
});

test('rollDaily 同日时原样返回', () => {
  const before = { ...Storage.DEFAULT_STATE, daily: { date: '2026-07-28', done: 5, goal: 3 } };
  assert.strictEqual(Storage.rollDaily(before, '2026-07-28').daily.done, 5);
});

test('rollDaily 不修改入参', () => {
  const before = { ...Storage.DEFAULT_STATE, daily: { date: '2026-07-27', done: 5, goal: 3 } };
  Storage.rollDaily(before, '2026-07-28');
  assert.strictEqual(before.daily.done, 5);
  assert.strictEqual(before.daily.date, '2026-07-27');
});

test('DEFAULT_STATE 被冻结，防止意外污染', () => {
  assert.strictEqual(Object.isFrozen(Storage.DEFAULT_STATE), true);
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/storage.test.js
```

Expected: FAIL —— `Cannot find module '../js/core/storage.js'`

- [ ] **Step 3: 写最小实现**

创建 `js/core/storage.js`：

```js
/* 状态持久化。后端可注入；不可用时静默降级为内存态。 */
(function (factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (typeof window !== 'undefined') {
    window.FT = window.FT || {};
    window.FT.Storage = api;
  }
})(function () {
  'use strict';

  const STORAGE_KEY = 'forest-typing-v1';
  const SCHEMA_VERSION = 1;
  const DEFAULT_GOAL = 3;

  const DEFAULT_STATE = Object.freeze({
    version: SCHEMA_VERSION,
    stars: 0,
    muted: false,
    daily: Object.freeze({ date: '', done: 0, goal: DEFAULT_GOAL }),
    progress: Object.freeze({}),
    mastery: Object.freeze({})
  });

  function cloneDefault() {
    return {
      version: SCHEMA_VERSION,
      stars: 0,
      muted: false,
      daily: { date: '', done: 0, goal: DEFAULT_GOAL },
      progress: {},
      mastery: {}
    };
  }

  function resolveBackend(backend) {
    if (backend) { return backend; }
    if (typeof window !== 'undefined' && window.localStorage) { return window.localStorage; }
    return null;
  }

  function probe(backend) {
    if (!backend) { return false; }
    try {
      backend.getItem(STORAGE_KEY);
      return true;
    } catch (err) {
      return false;
    }
  }

  function create(backend) {
    const target = resolveBackend(backend);
    const isPersistent = probe(target);
    let memory = null;

    function load() {
      if (!isPersistent) { return memory ? memory : cloneDefault(); }
      let raw = null;
      try { raw = target.getItem(STORAGE_KEY); } catch (err) { return cloneDefault(); }
      if (!raw) { return cloneDefault(); }
      let parsed = null;
      try { parsed = JSON.parse(raw); } catch (err) { return cloneDefault(); }
      if (!parsed || parsed.version !== SCHEMA_VERSION) { return cloneDefault(); }
      return { ...cloneDefault(), ...parsed };
    }

    function save(state) {
      memory = { ...state };
      if (!isPersistent) { return false; }
      try {
        target.setItem(STORAGE_KEY, JSON.stringify(state));
        return true;
      } catch (err) {
        return false;
      }
    }

    return { load, save, isPersistent: () => isPersistent };
  }

  function rollDaily(state, todayStr) {
    if (state.daily && state.daily.date === todayStr) { return state; }
    return {
      ...state,
      daily: { date: todayStr, done: 0, goal: (state.daily && state.daily.goal) || DEFAULT_GOAL }
    };
  }

  return { STORAGE_KEY, DEFAULT_STATE, create, rollDaily };
});
```

- [ ] **Step 4: 运行测试确认通过**

```bash
node --test tests/storage.test.js
```

Expected: PASS，10 项测试全绿

- [ ] **Step 5: 提交**

```bash
git add js/core/storage.js tests/storage.test.js
git commit -m "feat: 添加可注入后端的状态持久化模块"
```

---

## Task 4: 掌握度模型与加权抽题

**Files:**
- Create: `js/core/mastery.js`
- Test: `tests/mastery.test.js`

**Interfaces:**
- Consumes: 无
- Produces:
  - `FT.Mastery.NEW_RECORD` → 冻结的默认记录 `{ b: 0, s: 0, c: 0, k: 0, m: false, t: 0 }`
  - `FT.Mastery.WEIGHTS` → `{ miss: 5, box0: 3, box1: 2, box2: 0.3 }`
  - `FT.Mastery.recordOf(masteryMap, id)` → 已有记录或 `NEW_RECORD` 的副本
  - `FT.Mastery.weightOf(record)` → 数值权重
  - `FT.Mastery.update(record, isCorrect, now)` → **新**记录
  - `FT.Mastery.pick(pool, masteryMap, count, rng)` → 不放回加权抽取的**新**数组；`pool` 元素须带 `id` 字段；`rng` 为返回 `[0,1)` 的函数，省略时用 `Math.random`
  - `FT.Mastery.MASTERY_STREAK` → `3`

记录字段：`b` 盒号(0/1/2)、`s` 见过次数、`c` 答对次数、`k` 当前连对、`m` 上次是否答错、`t` 最后练习时间戳。

- [ ] **Step 1: 写失败测试**

创建 `tests/mastery.test.js`：

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Mastery = require('../js/core/mastery.js');

const POOL = [
  { id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'e' }
];

test('未练过的条目返回全新记录', () => {
  const rec = Mastery.recordOf({}, 'zh:兔');
  assert.deepStrictEqual(rec, { b: 0, s: 0, c: 0, k: 0, m: false, t: 0 });
});

test('recordOf 返回副本，修改它不污染原表', () => {
  const map = { x: { b: 1, s: 2, c: 2, k: 2, m: false, t: 5 } };
  const rec = Mastery.recordOf(map, 'x');
  rec.b = 99;
  assert.strictEqual(map.x.b, 1);
});

test('权重按盒号与错题标记取值', () => {
  assert.strictEqual(Mastery.weightOf({ b: 0, m: false }), 3);
  assert.strictEqual(Mastery.weightOf({ b: 1, m: false }), 2);
  assert.strictEqual(Mastery.weightOf({ b: 2, m: false }), 0.3);
  assert.strictEqual(Mastery.weightOf({ b: 2, m: true }), 5, '错题标记优先于盒号');
});

test('答对累加连对数并升入 box1', () => {
  const next = Mastery.update(Mastery.NEW_RECORD, true, 1000);
  assert.strictEqual(next.b, 1);
  assert.strictEqual(next.s, 1);
  assert.strictEqual(next.c, 1);
  assert.strictEqual(next.k, 1);
  assert.strictEqual(next.m, false);
  assert.strictEqual(next.t, 1000);
});

test('连对满 3 次升入 box2 视为掌握', () => {
  let rec = Mastery.NEW_RECORD;
  for (let i = 0; i < 3; i += 1) { rec = Mastery.update(rec, true, 1000 + i); }
  assert.strictEqual(rec.k, 3);
  assert.strictEqual(rec.b, 2);
});

test('答错退回 box0、清零连对、打上错题标记', () => {
  let rec = Mastery.NEW_RECORD;
  for (let i = 0; i < 3; i += 1) { rec = Mastery.update(rec, true, i); }
  const missed = Mastery.update(rec, false, 9000);
  assert.strictEqual(missed.b, 0);
  assert.strictEqual(missed.k, 0);
  assert.strictEqual(missed.m, true);
  assert.strictEqual(missed.c, 3, '答对次数不应回退');
  assert.strictEqual(missed.s, 4, '见过次数继续累加');
});

test('答错后再答对可清除错题标记', () => {
  const missed = Mastery.update(Mastery.NEW_RECORD, false, 1);
  assert.strictEqual(Mastery.update(missed, true, 2).m, false);
});

test('update 不修改入参', () => {
  const rec = { b: 1, s: 1, c: 1, k: 1, m: false, t: 1 };
  Mastery.update(rec, true, 2);
  assert.deepStrictEqual(rec, { b: 1, s: 1, c: 1, k: 1, m: false, t: 1 });
});

test('题池小于等于抽取数时全部返回', () => {
  const picked = Mastery.pick(POOL, {}, 10, () => 0.5);
  assert.strictEqual(picked.length, 5);
});

test('抽取不重复', () => {
  const picked = Mastery.pick(POOL, {}, 3, () => 0.999);
  assert.strictEqual(new Set(picked.map((x) => x.id)).size, 3);
});

test('错题标记的权重优先于盒号', () => {
  // 五个条目盒号全部相同，只有 e 带错题标记 —— 必须如此才能隔离出
  // 「m 优先于 b」这一个维度。若让 e 同时占据更低的盒号，即使删掉
  // weightOf 里的 m 判断，e 仍会因盒号权重更高而被高频抽中，测试失去判别力。
  const map = {
    a: { b: 2, s: 9, c: 9, k: 9, m: false, t: 0 },
    b: { b: 2, s: 9, c: 9, k: 9, m: false, t: 0 },
    c: { b: 2, s: 9, c: 9, k: 9, m: false, t: 0 },
    d: { b: 2, s: 9, c: 9, k: 9, m: false, t: 0 },
    e: { b: 2, s: 9, c: 9, k: 9, m: true, t: 0 }
  };
  let hitCount = 0;
  for (let seed = 0; seed < 100; seed += 1) {
    const rng = () => (seed + 0.5) / 100;
    if (Mastery.pick(POOL, map, 1, rng)[0].id === 'e') { hitCount += 1; }
  }
  assert.ok(hitCount > 70, `错题应被高频抽中，实际 ${hitCount}/100`);
});

test('pick 不修改原题池', () => {
  const snapshot = POOL.map((x) => x.id).join(',');
  Mastery.pick(POOL, {}, 2, () => 0.3);
  assert.strictEqual(POOL.map((x) => x.id).join(','), snapshot);
});

test('空题池返回空数组', () => {
  assert.deepStrictEqual(Mastery.pick([], {}, 5, () => 0.5), []);
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/mastery.test.js
```

Expected: FAIL —— `Cannot find module '../js/core/mastery.js'`

- [ ] **Step 3: 写最小实现**

创建 `js/core/mastery.js`：

```js
/* Leitner 三盒掌握度模型与加权抽题。 */
(function (factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (typeof window !== 'undefined') {
    window.FT = window.FT || {};
    window.FT.Mastery = api;
  }
})(function () {
  'use strict';

  const MASTERY_STREAK = 3;
  const WEIGHTS = Object.freeze({ miss: 5, box0: 3, box1: 2, box2: 0.3 });
  const BOX_WEIGHTS = [WEIGHTS.box0, WEIGHTS.box1, WEIGHTS.box2];
  const NEW_RECORD = Object.freeze({ b: 0, s: 0, c: 0, k: 0, m: false, t: 0 });

  function recordOf(masteryMap, id) {
    const found = masteryMap && masteryMap[id];
    return found ? { ...found } : { ...NEW_RECORD };
  }

  function weightOf(record) {
    if (!record) { return WEIGHTS.box0; }
    if (record.m) { return WEIGHTS.miss; }
    const weight = BOX_WEIGHTS[record.b];
    return typeof weight === 'number' ? weight : WEIGHTS.box0;
  }

  function update(record, isCorrect, now) {
    const base = record || NEW_RECORD;
    if (!isCorrect) {
      return { b: 0, s: base.s + 1, c: base.c, k: 0, m: true, t: now };
    }
    const streak = base.k + 1;
    return {
      b: streak >= MASTERY_STREAK ? 2 : 1,
      s: base.s + 1,
      c: base.c + 1,
      k: streak,
      m: false,
      t: now
    };
  }

  function pick(pool, masteryMap, count, rng) {
    const roll = rng || Math.random;
    const remaining = pool.slice();
    const chosen = [];
    const target = Math.min(count, remaining.length);

    while (chosen.length < target) {
      const weights = remaining.map((item) => weightOf(masteryMap && masteryMap[item.id]));
      const total = weights.reduce((sum, w) => sum + w, 0);
      let cursor = roll() * total;
      let index = weights.length - 1;
      for (let i = 0; i < weights.length; i += 1) {
        cursor -= weights[i];
        if (cursor < 0) { index = i; break; }
      }
      chosen.push(remaining[index]);
      remaining.splice(index, 1);
    }
    return chosen;
  }

  return { MASTERY_STREAK, WEIGHTS, NEW_RECORD, recordOf, weightOf, update, pick };
});
```

- [ ] **Step 4: 运行测试确认通过**

```bash
node --test tests/mastery.test.js
```

Expected: PASS，18 项测试全绿

- [ ] **Step 5: 提交**

```bash
git add js/core/mastery.js tests/mastery.test.js
git commit -m "feat: 添加 Leitner 掌握度模型与加权抽题"
```

---

## Task 5: 关卡状态机

**Files:**
- Create: `js/core/session.js`
- Test: `tests/session.test.js`

**Interfaces:**
- Consumes: `FT.Pinyin.toKeys`（浏览器全局 / Node `require`）
- Produces:
  - `FT.Session.toQuestion(item)` → `{ id, keys, item }`；按 `item.w`（英文）/ `item.h`（中文）/ `item.s`（拼音音节或键位）三种形状自动识别，未知形状返回 `null`
  - `FT.Session.create(questions, now)` → 初始 state
  - `FT.Session.pressKey(state, ch, now)` → `{ state, event }`，`event ∈ 'hit' | 'miss' | 'word-done' | 'session-done' | 'ignored'`
  - `FT.Session.currentQuestion(state)` → 当前题目或 `null`
  - `FT.Session.expectedKey(state)` → 下一个应敲字符或 `null`
  - `FT.Session.accuracy(state)` → `0..1`；无有效按键时返回 `1`
  - `FT.Session.stars(accuracy)` → `1 | 2 | 3`
  - `FT.Session.STAR_THRESHOLDS` → `{ three: 0.95, two: 0.85 }`
  - `FT.Session.COMBO_THRESHOLD` → `5`

state 形状：
```js
{ questions, index, typed, correctKeys, totalKeys, combo, maxCombo,
  results: [{ id, hadMiss }],      // 每题结束时追加
  missFlags: { [questionIndex]: true },  // 内部用，记录哪几题出过错
  startedAt, finishedAt, isDone }
```
`missFlags` 与 `finishedAt` 由 `pressKey` 惰性写入，`create` 时不存在，读取方需容忍 `undefined`。

- [ ] **Step 1: 写失败测试**

创建 `tests/session.test.js`：

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Session = require('../js/core/session.js');

const Q = [
  { id: 'k:1', keys: 'as', item: {} },
  { id: 'k:2', keys: 'df', item: {} }
];

function typeAll(state, text, startAt) {
  let cur = state;
  let last = null;
  [...text].forEach((ch, i) => {
    last = Session.pressKey(cur, ch, (startAt || 0) + i);
    cur = last.state;
  });
  return { state: cur, event: last && last.event };
}

test('toQuestion 识别英文词条', () => {
  const q = Session.toQuestion({ w: 'cat', z: '猫', e: '🐱', t: 'animals', d: 1 });
  assert.strictEqual(q.id, 'en:cat');
  assert.strictEqual(q.keys, 'cat');
});

test('toQuestion 识别中文词条并用 k 字段作为输入', () => {
  const q = Session.toQuestion({ h: '绿色', p: 'lǜsè', k: 'lvse', e: '', t: 'color', d: 2 });
  assert.strictEqual(q.id, 'zh:绿色');
  assert.strictEqual(q.keys, 'lvse');
});

test('中文词条缺 k 字段时由带声调拼音推导', () => {
  const q = Session.toQuestion({ h: '绿色', p: 'lǜsè', t: 'color', d: 2 });
  assert.strictEqual(q.keys, 'lvse');
});

test('toQuestion 识别音节/键位条目', () => {
  const q = Session.toQuestion({ s: 'asdf' });
  assert.strictEqual(q.id, 'key:asdf');
  assert.strictEqual(q.keys, 'asdf');
});

test('未知形状返回 null', () => {
  assert.strictEqual(Session.toQuestion({ nope: 1 }), null);
});

test('新建 session 指向第一题', () => {
  const s = Session.create(Q, 0);
  assert.strictEqual(Session.currentQuestion(s).id, 'k:1');
  assert.strictEqual(Session.expectedKey(s), 'a');
  assert.strictEqual(s.isDone, false);
});

test('敲对推进一位并累加连击', () => {
  const { state, event } = Session.pressKey(Session.create(Q, 0), 'a', 1);
  assert.strictEqual(event, 'hit');
  assert.strictEqual(state.typed, 'a');
  assert.strictEqual(state.combo, 1);
  assert.strictEqual(state.correctKeys, 1);
  assert.strictEqual(state.totalKeys, 1);
  assert.strictEqual(Session.expectedKey(state), 's');
});

test('敲错不推进、不跳过，仅计入分母并清零连击', () => {
  const first = Session.pressKey(Session.create(Q, 0), 'a', 1).state;
  const { state, event } = Session.pressKey(first, 'x', 2);
  assert.strictEqual(event, 'miss');
  assert.strictEqual(state.typed, 'a', '打错绝不前进');
  assert.strictEqual(state.combo, 0);
  assert.strictEqual(state.correctKeys, 1);
  assert.strictEqual(state.totalKeys, 2);
  assert.strictEqual(Session.expectedKey(state), 's', '仍然停在同一个字符');
});

test('小写题目大小写不敏感', () => {
  assert.strictEqual(Session.pressKey(Session.create(Q, 0), 'A', 1).event, 'hit');
});

test('大写题目要求真的按出大写，小写不算对', () => {
  // keys 必须至少两个字符：单字符题目按对会直接触发 session-done 而非 hit。
  const upper = [{ id: 'key:AB', keys: 'AB', item: {} }];
  assert.strictEqual(Session.pressKey(Session.create(upper, 0), 'a', 1).event, 'miss');
  assert.strictEqual(Session.pressKey(Session.create(upper, 0), 'A', 1).event, 'hit');
});

test('finishedAt 只在整场结束时写入', () => {
  let s = Session.create(Q, 0);
  s = typeAll(s, 'as').state;
  assert.strictEqual(s.finishedAt, undefined, 'word-done 时不应写入 finishedAt');
  s = typeAll(s, 'df', 100).state;
  assert.strictEqual(s.isDone, true);
  assert.strictEqual(s.finishedAt, 101);
});

test('大写题目打错同样不前进', () => {
  const upper = [{ id: 'key:AB', keys: 'AB', item: {} }];
  const after = Session.pressKey(Session.create(upper, 0), 'a', 1).state;
  assert.strictEqual(after.typed, '');
  assert.strictEqual(after.totalKeys, 1);
});

test('标点题目可正常判定', () => {
  const punct = [{ id: 'key:,', keys: ',', item: {} }];
  assert.strictEqual(Session.pressKey(Session.create(punct, 0), ',', 1).event, 'session-done');
});

test('非可输入字符被忽略且不计入分母', () => {
  const { state, event } = Session.pressKey(Session.create(Q, 0), 'Shift', 1);
  assert.strictEqual(event, 'ignored');
  assert.strictEqual(state.totalKeys, 0);
});

test('打完一词触发 word-done 并推进到下一题', () => {
  const { state, event } = typeAll(Session.create(Q, 0), 'as');
  assert.strictEqual(event, 'word-done');
  assert.strictEqual(state.index, 1);
  assert.strictEqual(state.typed, '');
  assert.strictEqual(Session.currentQuestion(state).id, 'k:2');
});

test('打完全部题目触发 session-done', () => {
  const { state, event } = typeAll(Session.create(Q, 0), 'asdf');
  assert.strictEqual(event, 'session-done');
  assert.strictEqual(state.isDone, true);
  assert.strictEqual(Session.currentQuestion(state), null);
  assert.strictEqual(Session.expectedKey(state), null);
});

test('results 记录每题是否出过错', () => {
  let s = Session.create(Q, 0);
  s = typeAll(s, 'a').state;
  s = Session.pressKey(s, 'z', 5).state;
  s = typeAll(s, 'sdf', 6).state;
  assert.deepStrictEqual(s.results, [
    { id: 'k:1', hadMiss: true },
    { id: 'k:2', hadMiss: false }
  ]);
});

test('结束后继续按键不再改变状态', () => {
  const done = typeAll(Session.create(Q, 0), 'asdf').state;
  const after = Session.pressKey(done, 'a', 99);
  assert.strictEqual(after.event, 'ignored');
  assert.strictEqual(after.state, done);
});

test('maxCombo 记录历史最高连击', () => {
  let s = Session.create(Q, 0);
  s = typeAll(s, 'asd').state;
  s = Session.pressKey(s, 'z', 9).state;
  assert.strictEqual(s.combo, 0);
  assert.strictEqual(s.maxCombo, 3);
});

test('准确率为正确按键除以有效按键', () => {
  const { state } = typeAll(Session.create(Q, 0), 'a');
  assert.strictEqual(Session.accuracy(state), 1);
  const missed = Session.pressKey(state, 'z', 5).state;
  assert.strictEqual(Session.accuracy(missed), 0.5);
});

test('尚未按键时准确率为 1', () => {
  assert.strictEqual(Session.accuracy(Session.create(Q, 0)), 1);
});

test('星级三档边界', () => {
  assert.strictEqual(Session.stars(1), 3);
  assert.strictEqual(Session.stars(0.95), 3);
  assert.strictEqual(Session.stars(0.9499), 2);
  assert.strictEqual(Session.stars(0.85), 2);
  assert.strictEqual(Session.stars(0.8499), 1);
  assert.strictEqual(Session.stars(0), 1, '完成即有奖励，绝不给 0 星');
});

test('pressKey 不修改入参 state', () => {
  const s = Session.create(Q, 0);
  Session.pressKey(s, 'a', 1);
  assert.strictEqual(s.typed, '');
  assert.strictEqual(s.totalKeys, 0);
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/session.test.js
```

Expected: FAIL —— `Cannot find module '../js/core/session.js'`

- [ ] **Step 3: 写最小实现**

创建 `js/core/session.js`：

```js
/* 关卡状态机。全部转换返回新 state，绝不原地修改。 */
(function (factory) {
  'use strict';
  const dep = (typeof module === 'object' && module.exports)
    ? require('./pinyin.js')
    : window.FT.Pinyin;
  const api = factory(dep);
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (typeof window !== 'undefined') {
    window.FT = window.FT || {};
    window.FT.Session = api;
  }
})(function (Pinyin) {
  'use strict';

  const STAR_THRESHOLDS = Object.freeze({ three: 0.95, two: 0.85 });
  const COMBO_THRESHOLD = 5;

  function toQuestion(item) {
    if (!item) { return null; }
    if (typeof item.w === 'string') {
      return { id: 'en:' + item.w, keys: item.w.toLowerCase(), item };
    }
    if (typeof item.h === 'string') {
      const keys = item.k || Pinyin.toKeys(item.p || '');
      return { id: 'zh:' + item.h, keys, item };
    }
    if (typeof item.s === 'string') {
      return { id: 'key:' + item.s, keys: Pinyin.toKeys(item.s), item };
    }
    return null;
  }

  function create(questions, now) {
    return {
      questions: questions.slice(),
      index: 0,
      typed: '',
      correctKeys: 0,
      totalKeys: 0,
      combo: 0,
      maxCombo: 0,
      results: [],
      startedAt: now,
      isDone: false
    };
  }

  function currentQuestion(state) {
    if (state.isDone) { return null; }
    return state.questions[state.index] || null;
  }

  function expectedKey(state) {
    const question = currentQuestion(state);
    if (!question) { return null; }
    return question.keys[state.typed.length] || null;
  }

  function hadMissOn(state, index) {
    return state.missFlags ? Boolean(state.missFlags[index]) : false;
  }

  function pressKey(state, ch, now) {
    if (state.isDone) { return { state, event: 'ignored' }; }
    const raw = typeof ch === 'string' && ch.length === 1 ? ch : '';
    if (!raw) { return { state, event: 'ignored' }; }

    const expected = expectedKey(state);
    if (expected === null) { return { state, event: 'ignored' }; }

    // 只有当题目本身要求大写时才区分大小写（大写练习关）
    const isCaseSensitive = expected >= 'A' && expected <= 'Z';
    const key = isCaseSensitive ? raw : raw.toLowerCase();

    const missFlags = { ...(state.missFlags || {}) };

    if (key !== expected) {
      missFlags[state.index] = true;
      return {
        state: {
          ...state,
          typed: state.typed,
          totalKeys: state.totalKeys + 1,
          combo: 0,
          missFlags
        },
        event: 'miss'
      };
    }

    const typed = state.typed + key;
    const combo = state.combo + 1;
    const base = {
      ...state,
      typed,
      correctKeys: state.correctKeys + 1,
      totalKeys: state.totalKeys + 1,
      combo,
      maxCombo: Math.max(state.maxCombo, combo),
      missFlags
    };

    const question = state.questions[state.index];
    if (typed.length < question.keys.length) { return { state: base, event: 'hit' }; }

    const results = base.results.concat({
      id: question.id,
      hadMiss: hadMissOn(base, state.index)
    });
    const nextIndex = state.index + 1;
    const isDone = nextIndex >= state.questions.length;
    const next = { ...base, index: nextIndex, typed: '', results, isDone };
    // finishedAt 只在整场结束时写入。若每题都写，结算屏用它算速度会拿到
    // 「最后一题开始前」的中间态时间戳，算出偏小的耗时、偏高的速度。
    if (isDone) { next.finishedAt = now; }

    return { state: next, event: isDone ? 'session-done' : 'word-done' };
  }

  function accuracy(state) {
    if (state.totalKeys === 0) { return 1; }
    return state.correctKeys / state.totalKeys;
  }

  function stars(acc) {
    if (acc >= STAR_THRESHOLDS.three) { return 3; }
    if (acc >= STAR_THRESHOLDS.two) { return 2; }
    return 1;
  }

  return {
    STAR_THRESHOLDS, COMBO_THRESHOLD,
    toQuestion, create, currentQuestion, expectedKey, pressKey, accuracy, stars
  };
});
```

- [ ] **Step 4: 运行测试确认通过**

```bash
node --test tests/session.test.js
```

Expected: PASS，22 项测试全绿

放宽单字符守卫后，数字与标点也会计入准确率分母 —— 这正符合规格 §8.3 对「有效按键」的定义（字母 / 数字 / 标点），而 `Shift`、方向键等 `key.length !== 1` 的按键仍被忽略。

- [ ] **Step 5: 全量回归并提交**

```bash
node --test
git add js/core/session.js tests/session.test.js
git commit -m "feat: 添加关卡状态机与按键判定"
```

---

## Task 6: 关卡装配模块

把词库切分成可玩的关卡列表。用 fixture 测试，不依赖真实词库。

**Files:**
- Create: `js/core/levels.js`
- Test: `tests/levels.test.js`

**Interfaces:**
- Consumes: 无（词库以参数注入）
- Produces:
  - `FT.Levels.QUESTIONS_PER_LEVEL` → `10`
  - `FT.Levels.buildEnglish(enKeys, enWords)` → 关卡数组
  - `FT.Levels.buildChinese(zhPinyin, zhChars, zhWords)` → 关卡数组
  - `FT.Levels.isUnlocked(level, progress)` → 布尔；首关恒解锁，其余需前一关 `best >= 1`
  - 关卡形状：`{ id, track, stage, title, icon, pool }`，`pool` 为原始词条数组

- [ ] **Step 1: 写失败测试**

创建 `tests/levels.test.js`：

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Levels = require('../js/core/levels.js');

const EN_KEYS = [
  { id: 'home-left', title: '左手基准键', chars: 'asdf' },
  { id: 'home-right', title: '右手基准键', chars: 'jkl;' }
];

const EN_WORDS = [
  { w: 'cat', z: '猫', e: '🐱', t: 'animals', d: 1 },
  { w: 'dog', z: '狗', e: '🐶', t: 'animals', d: 1 },
  { w: 'bird', z: '鸟', e: '🐦', t: 'animals', d: 2 },
  { w: 'red', z: '红', e: '🔴', t: 'colors', d: 1 }
];

const ZH_PINYIN = [
  { s: 'b', t: 'shengmu' }, { s: 'p', t: 'shengmu' },
  { s: 'a', t: 'yunmu' },
  { s: 'zhi', t: 'zhengti' }
];
const ZH_CHARS = [{ h: '山', p: 'shān', k: 'shan', e: '⛰️', t: 'nature', d: 1 }];
const ZH_WORDS = [{ h: '苹果', p: 'píngguǒ', k: 'pingguo', e: '🍎', t: 'fruit', d: 2 }];

test('每关固定 10 题', () => {
  assert.strictEqual(Levels.QUESTIONS_PER_LEVEL, 10);
});

test('英文关卡以键位关打头', () => {
  const levels = Levels.buildEnglish(EN_KEYS, EN_WORDS);
  assert.strictEqual(levels[0].id, 'en.keys.home-left');
  assert.strictEqual(levels[0].stage, 'keys');
  assert.strictEqual(levels[0].track, 'en');
});

test('键位关的题池由字符展开而来', () => {
  const level = Levels.buildEnglish(EN_KEYS, EN_WORDS)[0];
  assert.deepStrictEqual(level.pool.map((x) => x.s), ['a', 's', 'd', 'f']);
});

test('词包按主题与难度切分，空组合不产生关卡', () => {
  const levels = Levels.buildEnglish(EN_KEYS, EN_WORDS);
  const wordLevels = levels.filter((l) => l.stage === 'words');
  const ids = wordLevels.map((l) => l.id);
  assert.ok(ids.includes('en.words.animals.1'));
  assert.ok(ids.includes('en.words.animals.2'));
  assert.ok(ids.includes('en.words.colors.1'));
  assert.ok(!ids.includes('en.words.colors.2'), '空组合不应产生关卡');
});

test('词包关的题池只含该主题该难度的词', () => {
  const levels = Levels.buildEnglish(EN_KEYS, EN_WORDS);
  const level = levels.find((l) => l.id === 'en.words.animals.1');
  assert.deepStrictEqual(level.pool.map((x) => x.w), ['cat', 'dog']);
});

test('中文三阶段依次为拼音基础、单字、词语', () => {
  const levels = Levels.buildChinese(ZH_PINYIN, ZH_CHARS, ZH_WORDS);
  const stages = [...new Set(levels.map((l) => l.stage))];
  assert.deepStrictEqual(stages, ['pinyin', 'chars', 'words']);
  assert.ok(levels.every((l) => l.track === 'zh'));
});

test('拼音基础按声母、韵母、整体认读拆成三关且顺序固定', () => {
  const levels = Levels.buildChinese(ZH_PINYIN, ZH_CHARS, ZH_WORDS);
  const pinyinLevels = levels.filter((l) => l.stage === 'pinyin');
  assert.deepStrictEqual(pinyinLevels.map((l) => l.id), [
    'zh.pinyin.shengmu', 'zh.pinyin.yunmu', 'zh.pinyin.zhengti'
  ]);
  assert.deepStrictEqual(pinyinLevels[0].pool.map((x) => x.s), ['b', 'p']);
});

test('拼音分类缺项时不产生空关卡', () => {
  const onlyShengmu = [{ s: 'b', t: 'shengmu' }];
  const levels = Levels.buildChinese(onlyShengmu, [], []);
  assert.strictEqual(levels.length, 1);
  assert.strictEqual(levels[0].id, 'zh.pinyin.shengmu');
});

test('所有关卡 id 唯一', () => {
  const all = [
    ...Levels.buildEnglish(EN_KEYS, EN_WORDS),
    ...Levels.buildChinese(ZH_PINYIN, ZH_CHARS, ZH_WORDS)
  ];
  assert.strictEqual(new Set(all.map((l) => l.id)).size, all.length);
});

test('所有关卡题池非空', () => {
  const en = Levels.buildEnglish(EN_KEYS, EN_WORDS);
  const zh = Levels.buildChinese(ZH_PINYIN, ZH_CHARS, ZH_WORDS);
  assert.ok(en.every((l) => l.pool.length > 0));
  assert.ok(zh.every((l) => l.pool.length > 0));
});

test('关卡顺序与词库数组顺序无关', () => {
  const forward = Levels.buildEnglish(EN_KEYS, EN_WORDS).map((l) => l.id);
  const reversed = Levels.buildEnglish(EN_KEYS, EN_WORDS.slice().reverse()).map((l) => l.id);
  assert.deepStrictEqual(reversed, forward);
});

test('同一主题内难度按 1→2→3 升序', () => {
  const ids = Levels.buildEnglish(EN_KEYS, EN_WORDS)
    .filter((l) => l.id.indexOf('en.words.animals.') === 0)
    .map((l) => l.id);
  assert.deepStrictEqual(ids, ['en.words.animals.1', 'en.words.animals.2']);
});

test('主题不在元数据表中的词条被跳过，不影响其它关卡', () => {
  const withOrphan = EN_WORDS.concat({ w: 'zzz', z: '?', e: '', t: 'nosuchtheme', d: 1 });
  const ids = Levels.buildEnglish(EN_KEYS, withOrphan).map((l) => l.id);
  assert.ok(!ids.some((id) => id.indexOf('nosuchtheme') >= 0));
  assert.ok(ids.includes('en.words.animals.1'));
});

test('第三关及更后的关卡遵守链式解锁', () => {
  const levels = Levels.buildEnglish(EN_KEYS, EN_WORDS);
  assert.strictEqual(Levels.isUnlocked(levels[2], {}), false);
  const onlyFirst = { [levels[0].id]: { best: 1 } };
  assert.strictEqual(Levels.isUnlocked(levels[2], onlyFirst), false);
  const firstTwo = { ...onlyFirst, [levels[1].id]: { best: 2 } };
  assert.strictEqual(Levels.isUnlocked(levels[2], firstTwo), true);
});

test('首关恒解锁', () => {
  const levels = Levels.buildEnglish(EN_KEYS, EN_WORDS);
  assert.strictEqual(Levels.isUnlocked(levels[0], {}), true);
});

test('后续关卡需前一关拿到至少一星', () => {
  const levels = Levels.buildEnglish(EN_KEYS, EN_WORDS);
  assert.strictEqual(Levels.isUnlocked(levels[1], {}), false);
  const progress = { [levels[0].id]: { best: 1 } };
  assert.strictEqual(Levels.isUnlocked(levels[1], progress), true);
});

test('空词库不抛错', () => {
  assert.deepStrictEqual(Levels.buildEnglish([], []), []);
  assert.deepStrictEqual(Levels.buildChinese([], [], []), []);
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/levels.test.js
```

Expected: FAIL —— `Cannot find module '../js/core/levels.js'`

- [ ] **Step 3: 写最小实现**

创建 `js/core/levels.js`：

```js
/* 由词库装配关卡列表。词库以参数注入，便于测试。 */
(function (factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (typeof window !== 'undefined') {
    window.FT = window.FT || {};
    window.FT.Levels = api;
  }
})(function () {
  'use strict';

  const QUESTIONS_PER_LEVEL = 10;

  const EN_THEME_META = {
    sight1: { title: '常见词 一', icon: '⭐' },
    sight2: { title: '常见词 二', icon: '⭐' },
    sight3: { title: '常见词 三', icon: '⭐' },
    sight4: { title: '常见词 四', icon: '⭐' },
    animals: { title: '动物', icon: '🐘' },
    food: { title: '食物果蔬', icon: '🍜' },
    colors: { title: '颜色形状', icon: '🎨' },
    numbers: { title: '数字时间', icon: '🔢' },
    body: { title: '身体家庭', icon: '👋' },
    home: { title: '家居衣物', icon: '🛋️' },
    school: { title: '学校用品', icon: '🎒' },
    nature: { title: '自然天气', icon: '🌦️' },
    transport: { title: '交通', icon: '🚗' },
    play: { title: '运动玩具', icon: '⚽' },
    verbs: { title: '动作', icon: '🏃' },
    feelings: { title: '感受', icon: '😊' }
  };

  const ZH_THEME_META = {
    body: { title: '身体', icon: '👋' },
    family: { title: '家人', icon: '👨‍👩‍👧' },
    animals: { title: '动物', icon: '🐰' },
    plants: { title: '植物', icon: '🌱' },
    nature: { title: '自然', icon: '⛰️' },
    numbers: { title: '数字', icon: '🔢' },
    position: { title: '方位', icon: '🧭' },
    verbs: { title: '动作', icon: '🏃' },
    colors: { title: '颜色', icon: '🎨' },
    things: { title: '器物', icon: '🏺' },
    time: { title: '时间', icon: '🕐' },
    fruit: { title: '果蔬', icon: '🍎' },
    food: { title: '食物', icon: '🍜' },
    school: { title: '学校', icon: '🎒' }
  };

  const DIFFICULTY_LABEL = { 1: '入门', 2: '进阶', 3: '挑战' };

  function themeMeta(table, theme) {
    return table[theme] || { title: theme, icon: '🌿' };
  }

  const DIFFICULTIES = [1, 2, 3];

  // 关卡顺序必须由代码里的元数据表决定，绝不能来自词库数组的出现顺序 ——
  // 人工撰写的语料无法保证按主题+难度排列，一旦顺序随数据浮动，
  // linkOrder 生成的解锁链就会乱，可能让「挑战」难度先于「入门」解锁。
  function wordLevels(items, track, stage, metaTable) {
    const themes = Object.keys(metaTable);
    const orphans = items
      .map((item) => item.t)
      .filter((theme) => themes.indexOf(theme) < 0);
    if (orphans.length) {
      // 开发期诊断：主题 key 写错会让词条被静默丢弃，这里让它显形。
      console.warn('[levels] 词条主题不在元数据表中，已跳过：', [...new Set(orphans)].join(', '));
    }

    const levels = [];
    themes.forEach((theme) => {
      DIFFICULTIES.forEach((difficulty) => {
        const pool = items.filter((item) => item.t === theme && item.d === difficulty);
        if (!pool.length) { return; }
        const meta = themeMeta(metaTable, theme);
        levels.push({
          id: track + '.' + stage + '.' + theme + '.' + difficulty,
          track,
          stage,
          title: meta.title + ' · ' + (DIFFICULTY_LABEL[difficulty] || difficulty),
          icon: meta.icon,
          pool
        });
      });
    });
    return levels;
  }

  function buildEnglish(enKeys, enWords) {
    const keyLevels = enKeys
      .map((drill) => ({
        id: 'en.keys.' + drill.id,
        track: 'en',
        stage: 'keys',
        title: drill.title,
        icon: '⌨️',
        pool: [...drill.chars].map((ch) => ({ s: ch }))
      }))
      .filter((level) => level.pool.length > 0);
    return keyLevels.concat(wordLevels(enWords, 'en', 'words', EN_THEME_META));
  }

  const PINYIN_STAGES = [
    { key: 'shengmu', title: '声母', icon: '🏮' },
    { key: 'yunmu', title: '韵母', icon: '🏮' },
    { key: 'zhengti', title: '整体认读', icon: '🏮' }
  ];

  function buildChinese(zhPinyin, zhChars, zhWords) {
    const pinyinLevels = PINYIN_STAGES
      .map((stage) => ({
        id: 'zh.pinyin.' + stage.key,
        track: 'zh',
        stage: 'pinyin',
        title: stage.title,
        icon: stage.icon,
        pool: zhPinyin.filter((entry) => entry.t === stage.key)
      }))
      .filter((level) => level.pool.length > 0);

    return pinyinLevels
      .concat(wordLevels(zhChars, 'zh', 'chars', ZH_THEME_META))
      .concat(wordLevels(zhWords, 'zh', 'words', ZH_THEME_META));
  }

  function isUnlocked(level, progress) {
    if (!level || !level.prevId) { return true; }
    const prev = progress && progress[level.prevId];
    return Boolean(prev && prev.best >= 1);
  }

  function linkOrder(levels) {
    return levels.map((level, i) => (
      i === 0 ? level : { ...level, prevId: levels[i - 1].id }
    ));
  }

  return {
    QUESTIONS_PER_LEVEL,
    buildEnglish: (k, w) => linkOrder(buildEnglish(k, w)),
    buildChinese: (p, c, w) => linkOrder(buildChinese(p, c, w)),
    isUnlocked
  };
});
```

- [ ] **Step 4: 运行测试确认通过**

```bash
node --test tests/levels.test.js
```

Expected: PASS，18 项测试全绿

- [ ] **Step 5: 全量回归并提交**

```bash
node --test
git add js/core/levels.js tests/levels.test.js
git commit -m "feat: 添加关卡装配与解锁判定"
```

---

## Task 7: 语料生成管线与英文 800 词

**Files:**
- Create: `tools/requirements.txt`
- Create: `tools/corpus/en-words.tsv`
- Create: `tools/gen_data.py`
- Create: `js/data/en-words.js`（生成产物，入库）

**Interfaces:**
- Consumes: 无
- Produces: 全局 `FT.Data.enWords` → `[{ w, z, e, t, d }]`，共 800 条

**主题配额（必须精确满足，合计 800）：**

| 主题 key | 中文名 | 词数 | 说明 |
|---|---|---|---|
| `sight1` `sight2` `sight3` `sight4` | 常见词一至四 | 50 × 4 = 200 | Dolch Sight Words 220 按 pre-primer / primer / grade-1 / grade-2 分级各取 50 |
| `animals` | 动物 | 50 | |
| `food` | 食物果蔬 | 50 | |
| `colors` | 颜色形状 | 50 | |
| `numbers` | 数字时间 | 50 | |
| `body` | 身体家庭 | 50 | |
| `home` | 家居衣物 | 50 | |
| `school` | 学校用品 | 50 | |
| `nature` | 自然天气 | 50 | |
| `transport` | 交通 | 50 | |
| `play` | 运动玩具 | 50 | |
| `verbs` | 动作 | 50 | |
| `feelings` | 感受 | 50 | |

难度由**词长自动判定**，不写在源文件里：2–3 字母 → 1，4–5 → 2，6+ → 3。

- [ ] **Step 1: 建立生成脚本与依赖清单**

创建 `tools/requirements.txt`：

```
pypinyin>=0.53
hanzipy>=0.4
```

创建 `tools/gen_data.py`：

```python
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
```

- [ ] **Step 2: 运行脚本确认因缺少语料而失败**

```bash
cd /Users/asteroidslymac/Desktop/WorkPlace/DIY/type-practice
python3 -m venv .venv && ./.venv/bin/pip install -q -r tools/requirements.txt
./.venv/bin/python tools/gen_data.py
```

Expected: FAIL —— `FileNotFoundError: tools/corpus/en-words.tsv`

- [ ] **Step 3: 撰写 800 词语料**

创建 `tools/corpus/en-words.tsv`。格式为**制表符分隔的 4 列**：`word ⇥ 中文 ⇥ emoji ⇥ 主题key`。emoji 列可留空（写空字符串），抽象词无需硬凑。

文件头部与前若干行示范（**照此格式补齐至 800 行**，严格满足上表的每主题 50 词配额）：

```tsv
# word	中文	emoji	theme
# 主题 key 见 js/core/levels.js 的 EN_THEME_META
# emoji 可留空，抽象词不必硬凑
a	一个		sight1
and	和		sight1
away	离开		sight1
big	大的		sight1
blue	蓝色	🔵	sight1
can	能够		sight1
come	来		sight1
down	向下	⬇️	sight1
find	找到	🔍	sight1
for	为了		sight1
cat	猫	🐱	animals
dog	狗	🐶	animals
pig	猪	🐷	animals
cow	牛	🐮	animals
fox	狐狸	🦊	animals
bird	鸟	🐦	animals
fish	鱼	🐟	animals
duck	鸭子	🦆	animals
bear	熊	🐻	animals
lion	狮子	🦁	animals
red	红色	🔴	colors
blue	蓝色	🔵	colors
```

**撰写约束：**
- 全部小写，只含 a–z（脚本会校验）
- **全表不得有重复单词**（脚本会报错并指出行号）。上面示范中 `blue` 在 `sight1` 与 `colors` 各出现一次，实际撰写时必须去重，只保留一处。
- 每个主题内**把配 emoji 的具象词排在前面**，无 emoji 的抽象词垫后
- 中文释义用最贴近 6 岁儿童理解的说法
- 保证每个主题内 2–3 字母 / 4–5 字母 / 6+ 字母三档都有词，否则该主题会缺关卡

- [ ] **Step 4: 生成并校验**

```bash
./.venv/bin/python tools/gen_data.py
node -e "
  global.window = {};
  require('./js/data/en-words.js');
  const rows = window.FT.Data.enWords;
  console.log('总数', rows.length);
  const byTheme = rows.reduce((a, r) => { a[r.t] = (a[r.t] || 0) + 1; return a; }, {});
  console.log(byTheme);
  const bad = rows.filter(r => ![1,2,3].includes(r.d));
  console.log('难度异常', bad.length);
  console.log('有 emoji 的比例', rows.filter(r => r.e).length + '/' + rows.length);
"
```

Expected: 总数 800；每个主题恰好 50；难度异常 0

- [ ] **Step 5: 提交**

```bash
git add tools/requirements.txt tools/gen_data.py tools/corpus/en-words.tsv js/data/en-words.js
git commit -m "feat: 添加语料生成管线与 800 条英文词库"
```

---

## Task 8: 中文 1500 字词语料

**Files:**
- Create: `tools/corpus/zh-chars.txt`
- Create: `tools/corpus/zh-words.txt`
- Create: `tools/corpus/zh-pinyin.txt`
- Modify: `tools/gen_data.py`
- Create: `js/data/zh-chars.js` `js/data/zh-words.js` `js/data/zh-pinyin.js`（生成产物，入库）

**Interfaces:**
- Consumes: `pypinyin`
- Produces:
  - `FT.Data.zhChars` → `[{ h, p, k, e, t, d }]`，700 条
  - `FT.Data.zhWords` → `[{ h, p, k, e, t, d }]`，800 条
  - `FT.Data.zhPinyin` → `[{ s }]`，63 条（声母 23 + 韵母 24 + 整体认读 16）

**关键点：`p`（带声调拼音）与 `k`（键盘形式）全部由 pypinyin 生成，绝不手写。**

难度判定：单字按拼音键盘长度（**≤2 → 1，3–4 → 2，5+ → 3**）；词语按汉字数（2 字 → 2，3 字及以上 → 3）。

> **为什么第 3 档门槛是 5 而不是 6：** 拼音键长 6 以上的常用汉字总共只有约 14 个，且全部来自 `zhuang` / `chuang` / `shuang` 音节族（双 窗 床 装 撞 壮 妆 庄 桩 状 闯 创 霜 爽）。若用 6 做门槛，14 个主题各需一个才能凑满三档，必然逼着往主题里塞语义无关的字（fruit 塞「撞」、time 塞「床」）。改用 5 之后每个主题都有语义贴切的候选（things 有窗钟箱船墙、animals 有象熊虫、body 有胸掌、food 有蒸香凉）。
>
> **同时不要求每个主题都凑满三档。** `js/core/levels.js` 会自动跳过空组合，某主题只有两档就只产出两个关卡 —— 这比硬塞凑数字更诚实。

**pypinyin 不是万能的，需要一个受控的覆盖表。** 实测它自身存在不一致：`油炸 → yóuzhá`（正确）但 `炸鸡 → zhàjī`（错误，应为 `zhájī`，`zhà` 是「爆炸」的读音）。原因是短语词典收了「油炸」没收「炸鸡」，后者回退到单字默认读音。因此脚本须提供 `PINYIN_OVERRIDES`，并**自检每条覆盖是否仍然必要**（若某条覆盖的值与 pypinyin 输出相同，说明它已失效或一开始就写错了，应报错 exit）——否则覆盖表会随 pypinyin 升级腐坏成一堆无效条目。

**主题配额：**

| | 主题 key | 单字数 | 词语数 |
|---|---|---|---|
| 身体 | `body` | 50 | 55 |
| 家人 | `family` | 30 | 55 |
| 动物 | `animals` | 72 | 60 |
| 植物 | `plants` | 45 | 55 |
| 自然 | `nature` | 60 | 60 |
| 数字 | `numbers` | 30 | 50 |
| 方位 | `position` | 32 | 50 |
| 动作 | `verbs` | 92 | 70 |
| 颜色 | `colors` | 22 | 45 |
| 器物 | `things` | 82 | 70 |
| 时间 | `time` | 45 | 55 |
| 果蔬 | `fruit` | 45 | 55 |
| 食物 | `food` | 45 | 60 |
| 学校 | `school` | 50 | 60 |
| **合计** | | **700** | **800** |

- [ ] **Step 1: 扩展生成脚本**

在 `tools/gen_data.py` 中，于 `build_english` 之后、`main` 之前插入：

```python
def read_themed_lines(path: pathlib.Path) -> list:
    """读取 `主题key<TAB>条目<TAB>emoji` 三列文本，emoji 列可省略。"""
    rows = []
    with path.open(encoding="utf-8") as fh:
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
# 单字配额按「汉语里儿童适龄单字的实际容量」定，不是平均分配。
# colors 只有 22：孩子认识的颜色字（红黄蓝绿白黑紫灰橙粉青棕 +
# 色彩亮暗深浅淡浓艳斑纹）总共就这么多，配额一旦超过容量就只能塞
# 绑定语素（朱/褐/耀/炫）。family / numbers / position 同理。
# animals / things / verbs 的适龄单字远远富余，多出来的额度放这里。
ZH_CHAR_QUOTA = {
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
        if not keys.isascii() or not keys.isalpha():
            sys.exit(f"{path.name} 第 {lineno} 行拼音含非法字符: {text!r} -> {keys!r}")

        if is_word:
            difficulty = 2 if len(text) <= 2 else 3
        else:
            # 门槛取 2/4 而非 3/5：拼音键长 6+ 的常用汉字只有约 14 个且全部
            # 来自 zhuang/chuang/shuang 音节族，用 6 做第 3 档门槛会逼着每个
            # 主题塞入语义无关的字。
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
    for lineno, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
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
```

把 `main()` 替换为：

```python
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
```

- [ ] **Step 2: 运行确认因缺语料而失败**

```bash
./.venv/bin/python tools/gen_data.py
```

Expected: FAIL —— `FileNotFoundError: tools/corpus/zh-pinyin.txt`

- [ ] **Step 3: 撰写拼音基础语料**

创建 `tools/corpus/zh-pinyin.txt`，格式为 `分类 ⇥ 音节`，共 63 行：

```tsv
# 声母 23
shengmu	b
shengmu	p
shengmu	m
shengmu	f
shengmu	d
shengmu	t
shengmu	n
shengmu	l
shengmu	g
shengmu	k
shengmu	h
shengmu	j
shengmu	q
shengmu	x
shengmu	zh
shengmu	ch
shengmu	sh
shengmu	r
shengmu	z
shengmu	c
shengmu	s
shengmu	y
shengmu	w
# 韵母 24
yunmu	a
yunmu	o
yunmu	e
yunmu	i
yunmu	u
yunmu	v
yunmu	ai
yunmu	ei
yunmu	ui
yunmu	ao
yunmu	ou
yunmu	iu
yunmu	ie
yunmu	ve
yunmu	er
yunmu	an
yunmu	en
yunmu	in
yunmu	un
yunmu	vn
yunmu	ang
yunmu	eng
yunmu	ing
yunmu	ong
# 整体认读音节 16
zhengti	zhi
zhengti	chi
zhengti	shi
zhengti	ri
zhengti	zi
zhengti	ci
zhengti	si
zhengti	yi
zhengti	wu
zhengti	yu
zhengti	ye
zhengti	yue
zhengti	yuan
zhengti	yin
zhengti	yun
zhengti	ying
```

两点注意：
- `ü` 在此文件中一律写作 `v`（键盘形式），因为这些条目直接作为输入目标使用。脚本会拒绝非 ASCII 字母。
- 分类值只能是 `shengmu` / `yunmu` / `zhengti`，它们决定 Task 6 拆出的三个关卡及其顺序。

- [ ] **Step 4: 撰写 700 单字与 800 词语**

创建 `tools/corpus/zh-chars.txt`，格式 `主题key ⇥ 汉字 ⇥ emoji`（emoji 列可省略）：

```tsv
# theme	字	emoji
body	口	👄
body	手	✋
body	耳	👂
body	目	👁️
body	头	🧑
body	心	❤️
body	牙	🦷
body	发
body	眉
body	背
family	人	🧑
family	爸	👨
family	妈	👩
family	哥	👦
family	姐	👧
animals	兔	🐰
animals	羊	🐑
animals	马	🐴
animals	牛	🐮
animals	鸟	🐦
nature	山	⛰️
nature	水	💧
nature	火	🔥
nature	日	☀️
nature	月	🌙
numbers	一	1️⃣
numbers	二	2️⃣
numbers	三	3️⃣
position	上	⬆️
position	下	⬇️
verbs	走	🚶
verbs	跑	🏃
colors	红	🔴
colors	绿	🟢
```

创建 `tools/corpus/zh-words.txt`，同样格式：

```tsv
# theme	词	emoji
fruit	苹果	🍎
fruit	香蕉	🍌
fruit	西瓜	🍉
animals	老虎	🐯
animals	大象	🐘
animals	熊猫	🐼
family	妈妈	👩
family	爷爷	👴
nature	太阳	☀️
nature	月亮	🌙
nature	下雨	🌧️
school	老师	👩‍🏫
school	同学	👫
verbs	写字	✍️
verbs	唱歌	🎤
colors	绿色	🟢
colors	红色	🔴
```

**撰写约束：**
- 严格满足上表每主题配额，`zh-chars.txt` 恰好 700 行、`zh-words.txt` 恰好 800 行（不含注释与空行）
- **全表不得有重复条目**（脚本会报错并指出行号）
- 选字优先考虑 6 岁儿童的认知范围与配图可能性，**不要按字频顺序照抄**（高频前列全是「的一是不了在」这类虚词，既无意义也配不了图）
- 每个主题内把有 emoji 的具象条目排在前面
- 词语以二字词为主，三字词控制在 10% 以内

- [ ] **Step 5: 生成并校验**

```bash
./.venv/bin/python tools/gen_data.py
node -e "
  global.window = {};
  require('./js/data/zh-pinyin.js');
  require('./js/data/zh-chars.js');
  require('./js/data/zh-words.js');
  const d = window.FT.Data;
  console.log('拼音基础', d.zhPinyin.length, '单字', d.zhChars.length, '词语', d.zhWords.length);
  const badKeys = [...d.zhChars, ...d.zhWords].filter(r => !/^[a-z]+\$/.test(r.k));
  console.log('键盘形式异常', badKeys.length, badKeys.slice(0, 5));
  console.log('抽样', d.zhChars.slice(0, 3), d.zhWords.slice(0, 3));
  const lv = d.zhWords.find(r => r.h === '绿色');
  if (lv) console.log('ü 转换检查 绿色 ->', lv.p, lv.k);
"
```

Expected: 拼音基础 63、单字 700、词语 800；键盘形式异常 0；若语料含「绿色」则输出 `lǜsè -> lvse`

- [ ] **Step 6: 提交**

```bash
git add tools/gen_data.py tools/corpus/zh-*.txt js/data/zh-*.js
git commit -m "feat: 添加 1500 条中文字词语料与拼音生成"
```

---

## Task 9: 字频校验脚本与键位关数据

**Files:**
- Create: `tools/audit.py`
- Create: `js/data/en-keys.js`

**Interfaces:**
- Consumes: `hanzipy`
- Produces: `FT.Data.enKeys` → `[{ id, title, chars }]`，8 条

- [ ] **Step 1: 写键位关数据**

创建 `js/data/en-keys.js`（此文件手写维护，不由脚本生成）：

```js
/* 英文键位关序列。手写维护。 */
window.FT = window.FT || {};
window.FT.Data = window.FT.Data || {};
window.FT.Data.enKeys = [
  { id: 'home-left',  title: '左手基准键',  chars: 'asdf' },
  { id: 'home-right', title: '右手基准键',  chars: 'jkl;' },
  { id: 'home-mix',   title: '基准键混合',  chars: 'asdfjkl;' },
  { id: 'top-row',    title: '上排字母',    chars: 'qwertyuiop' },
  { id: 'bottom-row', title: '下排字母',    chars: 'zxcvbnm' },
  { id: 'all-letters', title: '全部字母',   chars: 'abcdefghijklmnopqrstuvwxyz' },
  { id: 'shift-caps', title: '大写字母',    chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  { id: 'punctuation', title: '常用标点',   chars: ",.;'/" }
];
```

两点说明：

- Task 5 的 `pressKey` 只对期望值为 `A–Z` 的题目区分大小写，因此大写关能正确要求按出大写，其余关卡保持大小写不敏感。
- **标点关只收录可直接敲出的字符 `,.;'/`，不收 `?` `!`。** 后两者是 Shift 组合键，虚拟键盘上没有对应键节点，`FT.Fingers.forKey` 也查不到手指归属（`fingers.js` 登记的是物理键面字符，这是正确建模）。结果是孩子打到这类题时屏幕键盘不会有键亮起、指法提示栏为空 —— 而屏幕键盘加指法提示正是给 6 岁儿童的核心脚手架。Shift 组合键对这个年龄段本身也过早。选定的五个字符全部在虚拟键盘上有键位、且都能查到手指（`,`→右手中指，`.`→右手无名指，`;` `'` `/`→右手小指）。

- [ ] **Step 2: 验证键位关能被关卡模块正确装配**

```bash
node -e "
  global.window = {};
  require('./js/data/en-keys.js');
  const Levels = require('./js/core/levels.js');
  const levels = Levels.buildEnglish(window.FT.Data.enKeys, []);
  console.log('键位关数量', levels.length);
  levels.forEach(l => console.log(l.id, l.title, l.pool.length + ' 题'));
"
```

Expected: 键位关数量 8，每关题池非空

- [ ] **Step 3: 写字频校验脚本**

创建 `tools/audit.py`：

```python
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
```

- [ ] **Step 4: 运行校验并按报告补录**

```bash
./.venv/bin/python tools/audit.py
```

Expected: 输出频率分布与漏收清单。**人工筛查漏收清单中的具象字**（如动物、器物、动作类），补进 `tools/corpus/zh-chars.txt`，同时等量删除偏冷条目以维持 700 的配额，然后重跑 `tools/gen_data.py`。

验收标准：语料覆盖的不重复汉字中，**rank ≤ 1500 的占比不低于 60%**（其余为儿童向具象字，频率虽低但教学价值高，属预期）。

- [ ] **Step 5: 提交**

```bash
git add tools/audit.py js/data/en-keys.js tools/corpus/zh-chars.txt js/data/zh-chars.js
git commit -m "feat: 添加字频覆盖校验脚本与英文键位关数据"
```

---

## Task 10: 设计系统与页面骨架

**Files:**
- Create: `css/tokens.css`
- Create: `css/base.css`
- Create: `css/components.css`
- Create: `index.html`

**Interfaces:**
- Consumes: 无
- Produces: DOM 契约，后续 UI 任务依赖以下 id 与 class：
  - `#screen-home` `#screen-play` `#screen-result`（三屏容器，`.screen` + `.is-active`）
  - `#too-small`（窄窗守卫层）
  - `#ime-banner`（输入法提示横幅）
  - `#star-count` `#daily-progress`（顶栏计数）
  - `#stage-slot`（题目卡片挂载点，Task 13 填充）
  - `#keyboard-slot`（虚拟键盘挂载点，Task 11 填充）
  - `#finger-hint`（指法提示文字）
  - `#fox`（狐狸容器，`data-mood` 属性驱动表情）
  - `#level-list-en` `#level-list-zh`（关卡列表挂载点，Task 14 填充）
  - `#result-stars` `#result-detail` `#result-new-items`（结算屏，Task 14 填充）
  - `#btn-mute`（静音开关）

- [ ] **Step 1: 写设计令牌**

创建 `css/tokens.css`：

```css
/* 设计令牌。所有组件样式必须引用这里的变量，禁止硬编码色值与时长。 */
:root {
  /* 纸面 */
  --paper: #FAF6EF;
  --surface: #FFFDF8;
  --border: #E5DDD0;

  /* 主色 苔绿 */
  --moss: #6B8E5A;
  --moss-deep: #4A6B3D;
  --moss-soft: #A8C296;

  /* 强调 柿橙 */
  --persimmon: #E08A4B;
  --persimmon-soft: #F5C99B;

  /* 文字 */
  --ink: #3D3833;
  --ink-soft: #7A736B;

  /* 语义 */
  --correct: #7BA05B;
  --gentle: #D98B7A;   /* 刻意不用正红，避免惩罚感 */
  --star: #F0B429;

  /* 八指配色 左手冷色 右手暖色 */
  --f-l-pinky: #B39DDB;
  --f-l-ring: #90CAF9;
  --f-l-middle: #80CBC4;
  --f-l-index: #A5D6A7;
  --f-r-index: #FFE082;
  --f-r-middle: #FFCC80;
  --f-r-ring: #FFAB91;
  --f-r-pinky: #F48FB1;
  --f-thumb: #A8C296;

  /* 字体。栈首绝不能放 ui-rounded / SF Pro Rounded / Avenir Next Rounded ——
     Chrome 把 ui-rounded 当作合法 generic family 解析到默认字体（该字体覆盖
     中文），匹配在第一项即成功，永远不会 fall through 到 Yuanti SC，整条栈
     被堵死，中文会渲染成常规黑体。实测 Yuanti SC 在 Chrome 生效且圆润清晰。 */
  --font-round: "Yuanti SC", "圆体-简", "Hiragino Maru Gothic ProN",
                "PingFang SC", "Microsoft YaHei", sans-serif;

  /* 间距 */
  --gap-xs: 4px;
  --gap-sm: 8px;
  --gap-md: 16px;
  --gap-lg: 28px;
  --gap-xl: 48px;

  /* 圆角与阴影 */
  --radius-sm: 10px;
  --radius-md: 18px;
  --radius-lg: 28px;
  --shadow-soft: 0 2px 8px rgba(61, 56, 51, 0.06);
  --shadow-lift: 0 6px 20px rgba(61, 56, 51, 0.10);

  /* 动效 */
  --dur-drop: 150ms;
  --dur-shake: 300ms;
  --dur-star: 600ms;
  --dur-screen: 250ms;
  --dur-breathe: 1400ms;
  --ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease-out: cubic-bezier(0.4, 0, 0.2, 1);
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --dur-drop: 0ms;
    --dur-shake: 0ms;
    --dur-star: 0ms;
    --dur-screen: 0ms;
    --dur-breathe: 0ms;
  }
}
```

- [ ] **Step 2: 写基础样式与纸纹背景**

创建 `css/base.css`：

```css
* { box-sizing: border-box; margin: 0; padding: 0; }

html, body { height: 100%; }

body {
  font-family: var(--font-round);
  color: var(--ink);
  background-color: var(--paper);
  /* 纸纹：内联 SVG 噪点，无外部图片依赖 */
  background-image: url("data:image/svg+xml;utf8,\
<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'>\
<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/>\
<feColorMatrix type='saturate' values='0'/></filter>\
<rect width='160' height='160' filter='url(%23n)' opacity='0.035'/></svg>");
  -webkit-font-smoothing: antialiased;
  overflow: hidden;
}

.screen {
  position: absolute;
  inset: 0;
  display: none;
  flex-direction: column;
  align-items: center;
  padding: var(--gap-lg);
}

.screen.is-active {
  display: flex;
  animation: screen-in var(--dur-screen) var(--ease-out);
}

@keyframes screen-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}

@keyframes drop-in {
  from { opacity: 0; transform: translateY(-18px) scale(0.85); }
  to { opacity: 1; transform: none; }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  50% { transform: translateX(4px); }
  75% { transform: translateX(-4px); }
}

@keyframes breathe {
  0%, 100% { box-shadow: 0 0 0 0 var(--moss-soft); }
  50% { box-shadow: 0 0 0 6px rgba(168, 194, 150, 0.35); }
}

/* 窄窗守卫：无物理键盘的设备上引导去电脑打开 */
#too-small {
  position: fixed;
  inset: 0;
  display: none;
  flex-direction: column;
  gap: var(--gap-md);
  align-items: center;
  justify-content: center;
  background: var(--paper);
  text-align: center;
  padding: var(--gap-lg);
  z-index: 100;
}

#too-small .emoji { font-size: 72px; }

@media (max-width: 899px) {
  #too-small { display: flex; }
}
```

- [ ] **Step 3: 写组件样式**

创建 `css/components.css`：

```css
/* ── 顶栏 ───────────────────────────── */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 900px;
  gap: var(--gap-md);
  color: var(--ink-soft);
  font-size: 15px;
}

.topbar .title { color: var(--ink); font-weight: 600; }
.topbar .spacer { flex: 1; }

#star-count { color: var(--star); font-weight: 700; }

.icon-btn {
  border: 1px solid var(--border);
  background: var(--surface);
  border-radius: var(--radius-sm);
  padding: var(--gap-xs) var(--gap-sm);
  cursor: pointer;
  font-family: inherit;
  font-size: 15px;
}

/* ── 输入法横幅 ──────────────────────── */
#ime-banner {
  display: none;
  width: 100%;
  max-width: 900px;
  margin-bottom: var(--gap-sm);
  padding: var(--gap-sm) var(--gap-md);
  border-radius: var(--radius-sm);
  background: var(--persimmon-soft);
  color: var(--ink);
  text-align: center;
}

#ime-banner.is-visible { display: block; }

/* ── 题目卡片 ────────────────────────── */
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-soft);
  padding: var(--gap-lg);
  text-align: center;
}

.q-emoji { font-size: 84px; line-height: 1.1; }

.q-fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 104px;
  height: 104px;
  border-radius: 50%;
  background: var(--moss-soft);
  color: var(--surface);
  font-size: 30px;
  font-weight: 700;
}

.q-main { font-size: 56px; font-weight: 700; letter-spacing: 0.12em; }
.q-pinyin { font-size: 24px; color: var(--ink-soft); letter-spacing: 0.08em; }
.q-gloss { font-size: 20px; color: var(--ink-soft); }

/* ── 输入槽位 ────────────────────────── */
.slots { display: flex; gap: var(--gap-sm); justify-content: center; margin-top: var(--gap-lg); }

.slot {
  width: 40px;
  border-bottom: 3px solid var(--border);
  font-size: 34px;
  line-height: 1.2;
  color: var(--ink);
}

.slot.is-filled { border-bottom-color: var(--correct); animation: drop-in var(--dur-drop) var(--ease-bounce); }
.slot.is-active { border-bottom-color: var(--moss); }
.slot.is-shaking { animation: shake var(--dur-shake) ease-in-out; }

/* ── 虚拟键盘 ────────────────────────── */
/* 三行必须复现真实 ANSI 键盘的逐行右移，键距 = 44px 键宽 + 4px gap = 48px：
   qwertyuiop 起始 1.5u（Tab 后）→ 偏移 0
   asdfghjkl;' 起始 1.75u（Caps 后）→ 偏移 12px（0.25 键距）
   zxcvbnm,./ 起始 2.25u（Shift 后）→ 偏移 36px（0.75 键距）
   若让各行各自居中，home 行因有 11 键反而最靠左、q 与 z 同列，方向与真键盘
   相反 —— 这套屏幕键盘的全部目的是把空间记忆迁移到物理键盘，几何搞反等于
   在教错的位置感，比没有键盘更糟。 */
.keyboard { display: flex; flex-direction: column; gap: var(--gap-xs); align-items: flex-start; }
.kb-row { display: flex; gap: var(--gap-xs); }
.kb-row:nth-child(2) { margin-left: 12px; }
.kb-row:nth-child(3) { margin-left: 36px; }
.kb-row:nth-child(4) { margin-left: 150px; }   /* 空格条落在键盘块中段 */

.kb-key {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  background: var(--surface);
  border: 1px solid var(--border);
  border-bottom-width: 3px;
  font-size: 16px;
  color: var(--ink);
  user-select: none;
  position: relative;
}

.kb-key.kb-space { width: 240px; }
.kb-key.is-next { animation: breathe var(--dur-breathe) ease-in-out infinite; border-color: var(--moss); }
.kb-key.is-down { transform: translateY(2px); border-bottom-width: 1px; }
.kb-key.is-shaking { animation: shake var(--dur-shake) ease-in-out; }

.kb-key .u-hint {
  position: absolute;
  top: -18px;
  font-size: 13px;
  color: var(--moss-deep);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 0 4px;
}

#finger-hint { color: var(--ink-soft); margin-bottom: var(--gap-sm); }

/* ── 狐狸 ───────────────────────────── */
#fox { font-size: 44px; transition: transform var(--dur-drop) var(--ease-bounce); }
#fox[data-mood="cheer"] { transform: scale(1.15) rotate(-6deg); }
#fox[data-mood="tilt"] { transform: rotate(12deg); }
.fox-line { color: var(--ink-soft); }
.fox-flame { color: var(--persimmon); font-weight: 700; }

/* ── 星星与关卡 ──────────────────────── */
.stars { color: var(--star); font-size: 32px; letter-spacing: 0.1em; }

.flying-star {
  position: fixed;
  color: var(--star);
  font-size: 28px;
  pointer-events: none;
  transition: transform var(--dur-star) var(--ease-out), opacity var(--dur-star) var(--ease-out);
}

.level-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: var(--gap-md);
  width: 100%;
  max-width: 900px;
  overflow-y: auto;
}

.level-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: var(--gap-md);
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  font-size: 16px;
  color: var(--ink);
  box-shadow: var(--shadow-soft);
}

.level-card:hover:not(:disabled) { box-shadow: var(--shadow-lift); }
.level-card:disabled { opacity: 0.45; cursor: not-allowed; }
.level-card .lv-icon { font-size: 28px; }
.level-card .lv-stars { color: var(--star); }

/* ── 成绩面板 ────────────────────────── */
.text-link {
  margin-top: auto;
  border: none;
  background: none;
  color: var(--ink-soft);
  font-family: inherit;
  font-size: 14px;
  text-decoration: underline;
  cursor: pointer;
}

#stats-panel { margin-top: var(--gap-md); min-width: 320px; }
.stat-row { display: flex; justify-content: space-between; gap: var(--gap-lg); padding: var(--gap-xs) 0; }
.stat-row .stat-value { color: var(--moss-deep); font-weight: 700; }

/* ── 首页大入口 ──────────────────────── */
.track-picker { display: flex; gap: var(--gap-lg); margin-top: var(--gap-xl); }

.track-card {
  width: 260px;
  padding: var(--gap-xl) var(--gap-lg);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border);
  background: var(--surface);
  box-shadow: var(--shadow-soft);
  cursor: pointer;
  font-family: inherit;
  color: var(--ink);
  text-align: center;
}

.track-card:hover { box-shadow: var(--shadow-lift); }
.track-card .tc-icon { font-size: 64px; }
.track-card .tc-name { font-size: 24px; font-weight: 700; margin-top: var(--gap-sm); }
.track-card .tc-sub { color: var(--ink-soft); margin-top: var(--gap-xs); }
```

- [ ] **Step 4: 写页面骨架**

创建 `index.html`。**脚本顺序即依赖顺序，不可调换**：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>林间打字</title>
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/base.css">
<link rel="stylesheet" href="css/components.css">
</head>
<body>

<div id="too-small">
  <div class="emoji">🦊</div>
  <div>请在电脑上打开，我们需要键盘哦</div>
</div>

<!-- 首页 -->
<section id="screen-home" class="screen is-active">
  <div class="topbar">
    <span class="title">林间打字</span>
    <span class="spacer"></span>
    <span>⭐ <span id="star-count">0</span></span>
    <span id="daily-progress">今日 0/3</span>
    <button id="btn-mute" class="icon-btn" type="button">🔊</button>
  </div>
  <div class="track-picker">
    <button class="track-card" type="button" data-track="zh">
      <div class="tc-icon">🏮</div>
      <div class="tc-name">拼音岛</div>
      <div class="tc-sub">看汉字，打拼音</div>
    </button>
    <button class="track-card" type="button" data-track="en">
      <div class="tc-icon">🌿</div>
      <div class="tc-name">字母林</div>
      <div class="tc-sub">认键位，打单词</div>
    </button>
  </div>
  <div id="level-list-zh" class="level-grid" hidden></div>
  <div id="level-list-en" class="level-grid" hidden></div>
  <button id="btn-stats" class="text-link" type="button">看看我的成绩</button>
  <div id="stats-panel" class="card" hidden></div>
</section>

<!-- 练习屏 -->
<section id="screen-play" class="screen">
  <div class="topbar">
    <span class="title" id="play-title">练习</span>
    <span class="spacer"></span>
    <span>⭐ <span id="star-count-play">0</span></span>
    <button id="btn-back" class="icon-btn" type="button">← 回家</button>
  </div>
  <div id="ime-banner">请按 Shift 切到英文输入法哦 🦊</div>
  <div id="stage-slot"></div>
  <div id="fox" data-mood="idle">🦊</div>
  <div class="fox-line" id="fox-line">一起来打字吧！</div>
  <div id="finger-hint"></div>
  <div id="keyboard-slot"></div>
</section>

<!-- 结算屏 -->
<section id="screen-result" class="screen">
  <div class="stars" id="result-stars"></div>
  <div id="result-detail"></div>
  <div id="result-new-items"></div>
  <button id="btn-again" class="icon-btn" type="button">再来一关</button>
  <button id="btn-home" class="icon-btn" type="button">回家</button>
</section>

<!-- 核心层：顺序不可调换 -->
<script src="js/core/fingers.js"></script>
<script src="js/core/pinyin.js"></script>
<script src="js/core/storage.js"></script>
<script src="js/core/mastery.js"></script>
<script src="js/core/session.js"></script>
<script src="js/core/levels.js"></script>

<!-- 词库 -->
<script src="js/data/en-keys.js"></script>
<script src="js/data/en-words.js"></script>
<script src="js/data/zh-pinyin.js"></script>
<script src="js/data/zh-chars.js"></script>
<script src="js/data/zh-words.js"></script>

<!-- UI 层 -->
<script src="js/audio.js"></script>
<script src="js/ui/keyboard.js"></script>
<script src="js/ui/stage.js"></script>
<script src="js/ui/screens.js"></script>
<script src="js/app.js"></script>
</body>
</html>
```

- [ ] **Step 5: 验证页面能加载核心层且无报错**

在浏览器中双击打开 `index.html`（此时 UI 脚本尚未创建，控制台会报 4 个 404，属预期）。在控制台执行：

```js
Object.keys(FT)            // 应含 Fingers Pinyin Storage Mastery Session Levels Data
FT.Data.enWords.length     // 800
FT.Data.zhChars.length     // 700
FT.Data.zhWords.length     // 800
FT.Fingers.forKey('f')     // { id: 'l-index', ... }
```

把窗口宽度拖到 900px 以下，应出现狐狸引导页。

- [ ] **Step 6: 提交**

```bash
git add css index.html
git commit -m "feat: 添加设计令牌、基础样式与三屏页面骨架"
```

---

## Task 11: 虚拟键盘

**Files:**
- Create: `js/ui/keyboard.js`

**Interfaces:**
- Consumes: `FT.Fingers.forKey`、`FT.Fingers.colorOf`；DOM `#keyboard-slot`、`#finger-hint`
- Produces:
  - `FT.Keyboard.mount(container)` → 渲染键盘 DOM
  - `FT.Keyboard.highlightNext(ch)` → 高亮下一个应敲的键，同时更新 `#finger-hint`；`ch` 为 `null` 时清除高亮
  - `FT.Keyboard.flashDown(ch)` → 按下反馈（键帽下沉）
  - `FT.Keyboard.shake(ch)` → 敲错时目标键抖动
  - `FT.Keyboard.showUHint(isVisible)` → 在 `v` 键上显示/隐藏 `ü` 气泡

- [ ] **Step 1: 实现键盘模块**

创建 `js/ui/keyboard.js`：

```js
/* 虚拟键盘：按手指分色，高亮下一个应敲的键。 */
(function () {
  'use strict';

  // 补全 ' 与 / 两个键位：标点关会用到它们，而屏幕键盘上没有对应键节点时，
  // 高亮与指法提示都会失效 —— 那正是给 6 岁儿童的核心脚手架。
  const ROWS = ['qwertyuiop', "asdfghjkl;'", 'zxcvbnm,./'];
  const SHAKE_MS = 300;
  const DOWN_MS = 120;

  const keyNodes = Object.create(null);
  let hintNode = null;
  let currentNext = null;

  function buildKey(ch) {
    const node = document.createElement('div');
    node.className = 'kb-key';
    node.textContent = ch;
    const finger = FT.Fingers.forKey(ch);
    if (finger) {
      node.style.backgroundColor = finger.color;
      node.title = finger.label;
    }
    keyNodes[ch] = node;
    return node;
  }

  function buildSpace() {
    const node = document.createElement('div');
    node.className = 'kb-key kb-space';
    node.style.backgroundColor = FT.Fingers.colorOf('thumb');
    keyNodes[' '] = node;
    return node;
  }

  function mount(container) {
    const board = document.createElement('div');
    board.className = 'keyboard';

    ROWS.forEach((row) => {
      const rowNode = document.createElement('div');
      rowNode.className = 'kb-row';
      for (const ch of row) { rowNode.appendChild(buildKey(ch)); }
      board.appendChild(rowNode);
    });

    const spaceRow = document.createElement('div');
    spaceRow.className = 'kb-row';
    spaceRow.appendChild(buildSpace());
    board.appendChild(spaceRow);

    container.innerHTML = '';
    container.appendChild(board);
    hintNode = document.getElementById('finger-hint');
  }

  function clearNext() {
    if (currentNext && keyNodes[currentNext]) {
      keyNodes[currentNext].classList.remove('is-next');
    }
    currentNext = null;
  }

  function highlightNext(ch) {
    clearNext();
    if (hintNode) { hintNode.textContent = ''; }
    if (!ch) { return; }
    const key = ch.toLowerCase();
    const node = keyNodes[key];
    if (node) {
      node.classList.add('is-next');
      currentNext = key;
    }
    const finger = FT.Fingers.forKey(key);
    if (finger && hintNode) {
      hintNode.textContent = '用【' + finger.label + '】敲';
    }
  }

  function pulse(ch, className, duration) {
    const node = keyNodes[String(ch).toLowerCase()];
    if (!node) { return; }
    node.classList.remove(className);
    void node.offsetWidth;   // 强制重排以便重复触发动画
    node.classList.add(className);
    window.setTimeout(() => node.classList.remove(className), duration);
  }

  function flashDown(ch) { pulse(ch, 'is-down', DOWN_MS); }
  function shake(ch) { pulse(ch, 'is-shaking', SHAKE_MS); }

  function showUHint(isVisible) {
    const node = keyNodes.v;
    if (!node) { return; }
    const existing = node.querySelector('.u-hint');
    if (isVisible && !existing) {
      const bubble = document.createElement('span');
      bubble.className = 'u-hint';
      bubble.textContent = 'ü';
      node.appendChild(bubble);
    } else if (!isVisible && existing) {
      existing.remove();
    }
  }

  window.FT = window.FT || {};
  window.FT.Keyboard = { mount, highlightNext, flashDown, shake, showUHint };
})();
```

- [ ] **Step 2: 在浏览器中验证**

双击打开 `index.html`，控制台执行：

```js
FT.Keyboard.mount(document.getElementById('keyboard-slot'));
FT.Keyboard.highlightNext('f');   // f 键呼吸发光，提示「用【左手 食指】敲」
FT.Keyboard.shake('f');           // f 键抖动
FT.Keyboard.flashDown('f');       // f 键下沉
FT.Keyboard.showUHint(true);      // v 键上方出现 ü 气泡
FT.Keyboard.highlightNext(null);  // 清除高亮与提示
```

Expected: 键盘按左冷右暖分色渲染；上述每步都有可见反馈

- [ ] **Step 3: 提交**

```bash
git add js/ui/keyboard.js
git commit -m "feat: 添加虚拟键盘与指法分色高亮"
```

---

## Task 12: 音效与语音朗读

**Files:**
- Create: `js/audio.js`

**Interfaces:**
- Consumes: 无
- Produces:
  - `FT.Audio.unlock()` → 首次用户交互时创建 `AudioContext`；失败静默返回
  - `FT.Audio.setMuted(isMuted)` / `FT.Audio.isMuted()`
  - `FT.Audio.hit()` `FT.Audio.miss()` `FT.Audio.combo(level)` `FT.Audio.win()`
  - `FT.Audio.speak(text, lang)` → `lang ∈ 'zh-CN' | 'en-US'`；TTS 不可用时静默返回
  - `FT.Audio.canSpeak()` → 布尔，供 UI 决定是否显示喇叭按钮

- [ ] **Step 1: 实现音频模块**

创建 `js/audio.js`：

```js
/* Web Audio 合成音效与 Web Speech 朗读。任何能力缺失都静默降级。 */
(function () {
  'use strict';

  const SPEAK_RATE = 0.85;
  const COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 1046.50];
  const WIN_ARPEGGIO = [523.25, 659.25, 783.99, 1046.50];

  let ctx = null;
  let master = null;
  let muted = false;
  let hasVoices = false;

  function unlock() {
    if (ctx) { return; }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) { return; }
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.18;
      master.connect(ctx.destination);
    } catch (err) {
      ctx = null;
      master = null;
    }
  }

  function tone(freqFrom, freqTo, durationMs, type, delayMs) {
    if (!ctx || muted) { return; }
    const startAt = ctx.currentTime + (delayMs || 0) / 1000;
    const endAt = startAt + durationMs / 1000;

    const osc = ctx.createOscillator();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freqFrom, startAt);
    if (freqTo && freqTo !== freqFrom) {
      osc.frequency.exponentialRampToValueAtTime(freqTo, endAt);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(1, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

    osc.connect(gain);
    gain.connect(master);
    osc.start(startAt);
    osc.stop(endAt + 0.02);
  }

  function hit() { tone(880, 1046.5, 90, 'triangle', 0); }
  function miss() { tone(220, 220, 140, 'sine', 0); }

  function combo(level) {
    const index = Math.min(Math.max(level, 0), COMBO_SCALE.length - 1);
    tone(COMBO_SCALE[index], COMBO_SCALE[index], 80, 'triangle', 0);
  }

  function win() {
    WIN_ARPEGGIO.forEach((freq, i) => tone(freq, freq, 120, 'triangle', i * 120));
  }

  function refreshVoices() {
    try {
      hasVoices = window.speechSynthesis.getVoices().length > 0;
    } catch (err) {
      hasVoices = false;
    }
  }

  function initSpeech() {
    if (!('speechSynthesis' in window)) { return; }
    refreshVoices();
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
  }

  function canSpeak() { return hasVoices && !muted; }

  function speak(text, lang) {
    if (!canSpeak() || !text) { return; }
    try {
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = lang || 'zh-CN';
      utterance.rate = SPEAK_RATE;
      window.speechSynthesis.speak(utterance);
    } catch (err) { /* 静默降级 */ }
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    if (muted && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (err) { /* 忽略 */ }
    }
  }

  initSpeech();

  window.FT = window.FT || {};
  window.FT.Audio = {
    unlock, setMuted, isMuted: () => muted,
    hit, miss, combo, win, speak, canSpeak
  };
})();
```

- [ ] **Step 2: 在浏览器中验证**

双击打开 `index.html`，**先点击页面任意位置**（浏览器自动播放策略要求先有用户交互），然后在控制台执行：

```js
FT.Audio.unlock();
FT.Audio.hit();      // 清脆上扬短音
FT.Audio.miss();     // 柔和低音，不刺耳
FT.Audio.combo(3);
FT.Audio.win();      // 四音琶音
FT.Audio.canSpeak(); // true 或 false
FT.Audio.speak('苹果', 'zh-CN');
FT.Audio.speak('apple', 'en-US');
FT.Audio.setMuted(true); FT.Audio.hit();   // 应当无声
FT.Audio.setMuted(false);
```

Expected: 各音效可闻且 `miss()` 明显柔和；`canSpeak()` 为 false 时 `speak()` 静默不报错

- [ ] **Step 3: 提交**

```bash
git add js/audio.js
git commit -m "feat: 添加合成音效与语音朗读，含能力探测降级"
```

---

## Task 13: 题目舞台

**Files:**
- Create: `js/ui/stage.js`

**Interfaces:**
- Consumes: DOM `#stage-slot`、`#fox`、`#fox-line`
- Produces:
  - `FT.Stage.render(question)` → 渲染题目卡片与空槽位
  - `FT.Stage.fill(typed)` → 按已输入内容填充槽位并标记当前活动槽
  - `FT.Stage.shakeActive()` → 当前槽位抖动
  - `FT.Stage.setFox(mood, line)` → `mood ∈ 'idle' | 'cheer' | 'tilt'`
  - `FT.Stage.setFlame(comboCount)` → 连击火苗，`0` 时清除
  - `FT.Stage.flyStar(fromEl, toEl)` → 星星飞行动画
  - `FT.Stage.displayTextOf(question)` → 供 TTS 使用的朗读文本
  - `FT.Stage.langOf(question)` → `'zh-CN'` 或 `'en-US'`

- [ ] **Step 1: 实现舞台模块**

创建 `js/ui/stage.js`：

```js
/* 题目卡片、输入槽位与狐狸表情。 */
(function () {
  'use strict';

  let slotNodes = [];
  let rootNode = null;

  function isEnglish(question) { return question.id.indexOf('en:') === 0; }
  function isChinese(question) { return question.id.indexOf('zh:') === 0; }

  function langOf(question) { return isEnglish(question) ? 'en-US' : 'zh-CN'; }

  function displayTextOf(question) {
    const item = question.item || {};
    if (isEnglish(question)) { return item.w || ''; }
    if (isChinese(question)) { return item.h || ''; }
    return '';
  }

  function buildVisual(question) {
    const item = question.item || {};
    if (item.e) {
      const node = document.createElement('div');
      node.className = 'q-emoji';
      node.textContent = item.e;
      return node;
    }
    const gloss = isEnglish(question) ? item.z : item.h;
    if (!gloss) { return null; }
    const node = document.createElement('div');
    node.className = 'q-fallback';
    node.textContent = gloss.slice(0, 2);
    return node;
  }

  function buildCard(question) {
    const item = question.item || {};
    const card = document.createElement('div');
    card.className = 'card';

    const visual = buildVisual(question);
    if (visual) { card.appendChild(visual); }

    const main = document.createElement('div');
    main.className = 'q-main';
    main.textContent = isChinese(question) ? item.h : (item.w || item.s || question.keys);
    card.appendChild(main);

    if (isChinese(question) && item.p) {
      const py = document.createElement('div');
      py.className = 'q-pinyin';
      py.textContent = item.p;
      card.appendChild(py);
    }
    if (isEnglish(question) && item.z) {
      const gloss = document.createElement('div');
      gloss.className = 'q-gloss';
      gloss.textContent = item.z;
      card.appendChild(gloss);
    }
    return card;
  }

  function buildSlots(length) {
    const wrap = document.createElement('div');
    wrap.className = 'slots';
    slotNodes = [];
    for (let i = 0; i < length; i += 1) {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.textContent = '';
      slotNodes.push(slot);
      wrap.appendChild(slot);
    }
    return wrap;
  }

  function render(question) {
    rootNode = rootNode || document.getElementById('stage-slot');
    rootNode.innerHTML = '';
    rootNode.appendChild(buildCard(question));
    rootNode.appendChild(buildSlots(question.keys.length));
    fill('');
  }

  function fill(typed) {
    slotNodes.forEach((slot, i) => {
      const ch = typed[i];
      slot.textContent = ch || '';
      slot.classList.toggle('is-filled', Boolean(ch));
      slot.classList.toggle('is-active', i === typed.length);
    });
  }

  function shakeActive() {
    const active = slotNodes.find((s) => s.classList.contains('is-active'));
    if (!active) { return; }
    active.classList.remove('is-shaking');
    void active.offsetWidth;
    active.classList.add('is-shaking');
    window.setTimeout(() => active.classList.remove('is-shaking'), 300);
  }

  function setFox(mood, line) {
    const fox = document.getElementById('fox');
    const lineNode = document.getElementById('fox-line');
    if (fox) { fox.dataset.mood = mood || 'idle'; }
    if (lineNode && typeof line === 'string') { lineNode.textContent = line; }
  }

  function setFlame(comboCount) {
    const fox = document.getElementById('fox');
    if (!fox) { return; }
    let flame = fox.querySelector('.fox-flame');
    if (comboCount > 0) {
      if (!flame) {
        flame = document.createElement('span');
        flame.className = 'fox-flame';
        fox.appendChild(flame);
      }
      flame.textContent = '🔥' + comboCount;
    } else if (flame) {
      flame.remove();
    }
  }

  function flyStar(fromEl, toEl) {
    if (!fromEl || !toEl) { return; }
    const from = fromEl.getBoundingClientRect();
    const to = toEl.getBoundingClientRect();
    const star = document.createElement('div');
    star.className = 'flying-star';
    star.textContent = '⭐';
    star.style.left = from.left + from.width / 2 + 'px';
    star.style.top = from.top + 'px';
    document.body.appendChild(star);

    window.requestAnimationFrame(() => {
      const dx = to.left - from.left - from.width / 2;
      const dy = to.top - from.top;
      star.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(0.4)';
      star.style.opacity = '0';
    });
    window.setTimeout(() => star.remove(), 700);
  }

  window.FT = window.FT || {};
  window.FT.Stage = {
    render, fill, shakeActive, setFox, setFlame, flyStar, displayTextOf, langOf
  };
})();
```

- [ ] **Step 2: 在浏览器中验证**

双击打开 `index.html`，控制台执行：

```js
document.getElementById('screen-home').classList.remove('is-active');
document.getElementById('screen-play').classList.add('is-active');

const zh = FT.Session.toQuestion(FT.Data.zhWords[0]);
FT.Stage.render(zh);          // 卡片显示 emoji、汉字、带声调拼音，下方空槽
FT.Stage.fill('pi');          // 前两槽落位，第三槽变为活动态
FT.Stage.shakeActive();       // 活动槽抖动
FT.Stage.setFox('cheer', '真棒！');
FT.Stage.setFlame(5);         // 火苗出现
FT.Stage.setFlame(0);         // 火苗消失

const en = FT.Session.toQuestion(FT.Data.enWords.find(w => w.e));
FT.Stage.render(en);          // 卡片显示 emoji、单词、中文释义

const abstract = FT.Session.toQuestion(FT.Data.enWords.find(w => !w.e));
FT.Stage.render(abstract);    // 无 emoji 时显示中文释义圆形底纹
```

Expected: 每步渲染符合预期；无 emoji 的抽象词回退为圆形底纹而非空白

- [ ] **Step 3: 提交**

```bash
git add js/ui/stage.js
git commit -m "feat: 添加题目卡片、输入槽位与狐狸反馈"
```

---

## Task 14: 屏幕切换、首页与结算屏

**Files:**
- Create: `js/ui/screens.js`

**Interfaces:**
- Consumes: `FT.Levels.isUnlocked`、`FT.Stage.flyStar`；DOM 三屏容器与列表挂载点
- Produces:
  - `FT.Screens.show(name)` → `name ∈ 'home' | 'play' | 'result'`
  - `FT.Screens.renderTopbar(state)` → 刷新星星与今日进度
  - `FT.Screens.renderLevels(track, levels, progress, onPick)` → 渲染关卡网格
  - `FT.Screens.showTrack(track)` → 显示某条学习线的关卡列表
  - `FT.Screens.renderResult(payload)` → `payload = { stars, accuracy, newItems, maxCombo, kpm }`；`kpm` 为每分钟正确按键数，仅展示、不参与星级
  - `FT.Screens.renderStats(state, levelsByTrack)` → 填充成绩面板
  - `FT.Screens.toggleStats()` → 展开/收起成绩面板，返回展开后的可见性
  - `FT.Screens.setImeWarning(isVisible)`

- [ ] **Step 1: 实现屏幕模块**

创建 `js/ui/screens.js`：

```js
/* 三屏切换、关卡列表与结算屏。 */
(function () {
  'use strict';

  const SCREEN_IDS = { home: 'screen-home', play: 'screen-play', result: 'screen-result' };

  function show(name) {
    Object.keys(SCREEN_IDS).forEach((key) => {
      const node = document.getElementById(SCREEN_IDS[key]);
      if (node) { node.classList.toggle('is-active', key === name); }
    });
  }

  function renderTopbar(state) {
    const stars = String(state.stars || 0);
    const homeStars = document.getElementById('star-count');
    const playStars = document.getElementById('star-count-play');
    if (homeStars) { homeStars.textContent = stars; }
    if (playStars) { playStars.textContent = stars; }

    const daily = document.getElementById('daily-progress');
    if (daily && state.daily) {
      daily.textContent = '今日 ' + state.daily.done + '/' + state.daily.goal;
    }
  }

  function starText(count) {
    return '⭐'.repeat(count) + '☆'.repeat(Math.max(0, 3 - count));
  }

  function buildLevelCard(level, progress, onPick) {
    const best = (progress[level.id] && progress[level.id].best) || 0;
    const isUnlocked = FT.Levels.isUnlocked(level, progress);

    const card = document.createElement('button');
    card.className = 'level-card';
    card.type = 'button';
    card.disabled = !isUnlocked;

    const icon = document.createElement('div');
    icon.className = 'lv-icon';
    icon.textContent = isUnlocked ? level.icon : '🔒';
    card.appendChild(icon);

    const title = document.createElement('div');
    title.textContent = level.title;
    card.appendChild(title);

    const stars = document.createElement('div');
    stars.className = 'lv-stars';
    stars.textContent = best ? starText(best) : '';
    card.appendChild(stars);

    if (isUnlocked) {
      card.addEventListener('click', () => onPick(level));
    }
    return card;
  }

  function renderLevels(track, levels, progress, onPick) {
    const list = document.getElementById('level-list-' + track);
    if (!list) { return; }
    list.innerHTML = '';
    levels.forEach((level) => list.appendChild(buildLevelCard(level, progress, onPick)));
  }

  function showTrack(track) {
    ['en', 'zh'].forEach((key) => {
      const node = document.getElementById('level-list-' + key);
      if (node) { node.hidden = key !== track; }
    });
  }

  function renderResult(payload) {
    const starsNode = document.getElementById('result-stars');
    if (starsNode) { starsNode.textContent = starText(payload.stars); }

    const detail = document.getElementById('result-detail');
    if (detail) {
      const percent = Math.round(payload.accuracy * 100);
      const parts = ['准确率 ' + percent + '%'];
      if (payload.kpm > 0) { parts.push('每分钟 ' + payload.kpm + ' 键'); }
      if (payload.maxCombo >= 5) { parts.push('最高连击 ' + payload.maxCombo); }
      detail.textContent = parts.join(' · ');
    }

    const list = document.getElementById('result-new-items');
    if (!list) { return; }
    list.innerHTML = '';
    if (!payload.newItems.length) { return; }

    const heading = document.createElement('div');
    heading.textContent = '今天认识了 ' + payload.newItems.length + ' 个新朋友！';
    list.appendChild(heading);

    payload.newItems.forEach((entry) => {
      const row = document.createElement('button');
      row.className = 'icon-btn';
      row.type = 'button';
      row.textContent = (entry.emoji || '') + ' ' + entry.text;
      row.addEventListener('click', () => FT.Audio.speak(entry.text, entry.lang));
      list.appendChild(row);
    });
  }

  function setImeWarning(isVisible) {
    const banner = document.getElementById('ime-banner');
    if (banner) { banner.classList.toggle('is-visible', Boolean(isVisible)); }
  }

  function countMastered(mastery) {
    return Object.keys(mastery).filter((id) => mastery[id].b === 2).length;
  }

  function countCleared(levels, progress) {
    return levels.filter((level) => ((progress[level.id] || {}).best || 0) >= 1).length;
  }

  function statRow(label, value) {
    const row = document.createElement('div');
    row.className = 'stat-row';
    const left = document.createElement('span');
    left.textContent = label;
    const right = document.createElement('span');
    right.className = 'stat-value';
    right.textContent = value;
    row.appendChild(left);
    row.appendChild(right);
    return row;
  }

  function renderStats(state, levelsByTrack) {
    const panel = document.getElementById('stats-panel');
    if (!panel) { return; }
    panel.innerHTML = '';
    const zh = levelsByTrack.zh || [];
    const en = levelsByTrack.en || [];
    const rows = [
      ['累计星星', '⭐ ' + state.stars],
      ['已掌握的字词', countMastered(state.mastery) + ' 个'],
      ['练过的字词', Object.keys(state.mastery).length + ' 个'],
      ['🏮 拼音岛', countCleared(zh, state.progress) + ' / ' + zh.length + ' 关'],
      ['🌿 字母林', countCleared(en, state.progress) + ' / ' + en.length + ' 关'],
      ['今日目标', state.daily.done + ' / ' + state.daily.goal + ' 关']
    ];
    rows.forEach((row) => panel.appendChild(statRow(row[0], row[1])));
  }

  function toggleStats() {
    const panel = document.getElementById('stats-panel');
    if (!panel) { return false; }
    panel.hidden = !panel.hidden;
    return !panel.hidden;
  }

  window.FT = window.FT || {};
  window.FT.Screens = {
    show, renderTopbar, renderLevels, showTrack, renderResult,
    renderStats, toggleStats, setImeWarning
  };
})();
```

- [ ] **Step 2: 在浏览器中验证**

双击打开 `index.html`，控制台执行：

```js
const levels = FT.Levels.buildChinese(FT.Data.zhPinyin, FT.Data.zhChars, FT.Data.zhWords);
console.log('中文关卡数', levels.length);
FT.Screens.renderLevels('zh', levels, { [levels[0].id]: { best: 2 } }, l => console.log('选中', l.id));
FT.Screens.showTrack('zh');
// 首关显示两星；第二关已解锁；第三关应为 🔒 且不可点

FT.Screens.renderTopbar({ stars: 12, daily: { done: 2, goal: 3 } });
FT.Screens.show('result');
FT.Screens.renderResult({
  stars: 3, accuracy: 0.97, maxCombo: 8, kpm: 42,
  newItems: [{ text: '苹果', emoji: '🍎', lang: 'zh-CN' }]
});
FT.Screens.setImeWarning(true);
FT.Screens.show('home');

FT.Screens.renderStats(
  { stars: 12, mastery: { a: { b: 2 }, b: { b: 1 } }, progress: { [levels[0].id]: { best: 2 } },
    daily: { done: 2, goal: 3 } },
  { zh: levels, en: [] }
);
FT.Screens.toggleStats();   // 面板展开，显示 6 行统计
FT.Screens.toggleStats();   // 再次调用收起
```

Expected: 关卡网格正确渲染锁定状态与星级；结算屏显示三星与新词列表，点击新词可朗读；成绩面板显示累计星星 12、已掌握 1 个、练过 2 个、拼音岛 1 关已过

- [ ] **Step 3: 提交**

```bash
git add js/ui/screens.js
git commit -m "feat: 添加三屏切换、关卡列表与结算屏"
```

---

## Task 15: 应用装配与输入法检测

**Files:**
- Create: `js/app.js`

**Interfaces:**
- Consumes: 全部前置模块
- Produces: 完整可玩的应用

- [ ] **Step 1: 实现应用层**

创建 `js/app.js`：

```js
/* 应用装配：事件绑定、会话推进、输入法检测。 */
(function () {
  'use strict';

  const IME_HIDE_MS = 4000;
  const NEXT_QUESTION_MS = 700;
  const MS_PER_MINUTE = 60000;

  const storage = FT.Storage.create();
  let state = FT.Storage.rollDaily(storage.load(), todayString());
  let levelsByTrack = { en: [], zh: [] };
  let currentLevel = null;
  let session = null;
  let imeTimer = 0;

  function todayString() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return now.getFullYear() + '-' + month + '-' + day;
  }

  function persist(next) {
    state = next;
    storage.save(state);
    FT.Screens.renderTopbar(state);
  }

  function buildLevels() {
    const data = FT.Data || {};
    levelsByTrack = {
      en: FT.Levels.buildEnglish(data.enKeys || [], data.enWords || []),
      zh: FT.Levels.buildChinese(data.zhPinyin || [], data.zhChars || [], data.zhWords || [])
    };
  }

  function startLevel(level) {
    currentLevel = level;
    const picked = FT.Mastery.pick(
      level.pool, state.mastery, FT.Levels.QUESTIONS_PER_LEVEL
    );
    const questions = picked.map(FT.Session.toQuestion).filter(Boolean);
    if (!questions.length) { return; }

    session = FT.Session.create(questions, Date.now());
    document.getElementById('play-title').textContent = level.icon + ' ' + level.title;
    FT.Screens.show('play');
    FT.Audio.unlock();
    presentQuestion();
  }

  function presentQuestion() {
    const question = FT.Session.currentQuestion(session);
    if (!question) { return; }
    FT.Stage.render(question);
    FT.Stage.setFox('idle', '看看这个词吧');
    FT.Keyboard.highlightNext(FT.Session.expectedKey(session));
    FT.Keyboard.showUHint(question.keys.indexOf('v') >= 0);
    FT.Audio.speak(FT.Stage.displayTextOf(question), FT.Stage.langOf(question));
  }

  function collectNewItems() {
    return session.results
      .filter((r) => FT.Mastery.recordOf(state.mastery, r.id).s === 0)
      .map((r) => {
        const question = session.questions.find((q) => q.id === r.id);
        const item = question.item || {};
        return {
          text: FT.Stage.displayTextOf(question),
          emoji: item.e || '',
          lang: FT.Stage.langOf(question)
        };
      })
      .filter((entry) => entry.text);
  }

  function keysPerMinute() {
    const elapsed = (session.finishedAt || Date.now()) - session.startedAt;
    if (elapsed <= 0) { return 0; }
    return Math.round(session.correctKeys / (elapsed / MS_PER_MINUTE));
  }

  function finishSession() {
    const accuracy = FT.Session.accuracy(session);
    const stars = FT.Session.stars(accuracy);
    const newItems = collectNewItems();
    const kpm = keysPerMinute();
    const now = Date.now();

    const mastery = { ...state.mastery };
    session.results.forEach((result) => {
      mastery[result.id] = FT.Mastery.update(
        FT.Mastery.recordOf(state.mastery, result.id), !result.hadMiss, now
      );
    });

    const previousBest = (state.progress[currentLevel.id] || {}).best || 0;
    persist({
      ...state,
      stars: state.stars + stars,
      mastery,
      progress: { ...state.progress, [currentLevel.id]: { best: Math.max(previousBest, stars) } },
      daily: { ...state.daily, done: state.daily.done + 1 }
    });

    FT.Audio.win();
    FT.Screens.renderResult({ stars, accuracy, newItems, kpm, maxCombo: session.maxCombo });
    FT.Screens.show('result');
  }

  function handleTypedChar(ch) {
    if (!session || session.isDone) { return; }
    const expected = FT.Session.expectedKey(session);
    const outcome = FT.Session.pressKey(session, ch, Date.now());
    session = outcome.state;

    if (outcome.event === 'ignored') { return; }

    if (outcome.event === 'miss') {
      FT.Audio.miss();
      FT.Keyboard.shake(expected);
      FT.Stage.shakeActive();
      FT.Stage.setFox('tilt', '再试一次，没关系的');
      FT.Stage.setFlame(0);
      return;
    }

    FT.Keyboard.flashDown(ch);
    FT.Stage.fill(session.typed);

    if (session.combo >= FT.Session.COMBO_THRESHOLD) {
      FT.Audio.combo(session.combo - FT.Session.COMBO_THRESHOLD);
      FT.Stage.setFlame(session.combo);
    } else {
      FT.Audio.hit();
    }

    if (outcome.event === 'hit') {
      FT.Keyboard.highlightNext(FT.Session.expectedKey(session));
      return;
    }

    // word-done 或 session-done
    const finished = session.questions[session.index - 1];
    FT.Stage.fill(finished.keys);
    FT.Stage.setFox('cheer', '真棒！');
    FT.Stage.flyStar(
      document.querySelector('#stage-slot .card'),
      document.getElementById('star-count-play')
    );
    FT.Audio.speak(FT.Stage.displayTextOf(finished), FT.Stage.langOf(finished));
    FT.Keyboard.highlightNext(null);

    if (outcome.event === 'session-done') {
      window.setTimeout(finishSession, NEXT_QUESTION_MS);
    } else {
      window.setTimeout(presentQuestion, NEXT_QUESTION_MS);
    }
  }

  function warnIme() {
    FT.Screens.setImeWarning(true);
    window.clearTimeout(imeTimer);
    imeTimer = window.setTimeout(() => FT.Screens.setImeWarning(false), IME_HIDE_MS);
  }

  function onKeyDown(event) {
    if (event.isComposing || event.keyCode === 229) { warnIme(); return; }
    if (event.metaKey || event.ctrlKey || event.altKey) { return; }
    if (event.key.length !== 1) { return; }
    event.preventDefault();
    handleTypedChar(event.key);
  }

  function goHome() {
    session = null;
    FT.Keyboard.highlightNext(null);
    FT.Stage.setFlame(0);
    FT.Screens.show('home');
    refreshLevelLists();
  }

  function refreshLevelLists() {
    ['en', 'zh'].forEach((track) => {
      FT.Screens.renderLevels(track, levelsByTrack[track], state.progress, startLevel);
    });
  }

  function bindEvents() {
    document.querySelectorAll('.track-card').forEach((card) => {
      card.addEventListener('click', () => FT.Screens.showTrack(card.dataset.track));
    });
    document.getElementById('btn-back').addEventListener('click', goHome);
    document.getElementById('btn-home').addEventListener('click', goHome);
    document.getElementById('btn-again').addEventListener('click', () => startLevel(currentLevel));

    document.getElementById('btn-stats').addEventListener('click', () => {
      FT.Screens.renderStats(state, levelsByTrack);
      FT.Screens.toggleStats();
    });

    const muteBtn = document.getElementById('btn-mute');
    muteBtn.addEventListener('click', () => {
      const nextMuted = !FT.Audio.isMuted();
      FT.Audio.setMuted(nextMuted);
      muteBtn.textContent = nextMuted ? '🔇' : '🔊';
      persist({ ...state, muted: nextMuted });
    });

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('compositionstart', warnIme);
    document.addEventListener('click', FT.Audio.unlock, { once: true });
  }

  function init() {
    FT.Audio.setMuted(Boolean(state.muted));
    document.getElementById('btn-mute').textContent = state.muted ? '🔇' : '🔊';
    FT.Keyboard.mount(document.getElementById('keyboard-slot'));
    buildLevels();
    refreshLevelLists();
    FT.Screens.renderTopbar(state);
    bindEvents();
    persist(state);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
```

- [ ] **Step 2: 端到端手动验证**

双击打开 `index.html`，完整走一遍：

1. 首页显示星星 0、今日 0/3，两张大卡片
2. 点「拼音岛」→ 关卡网格出现，首关可点、后续关卡显示 🔒
3. 点首关 → 进入练习屏，卡片显示题目，键盘高亮首字母，指法提示正确
4. **故意打错** → 键抖动 + 槽位抖动 + 柔和低音 + 狐狸歪头 + 提示「再试一次，没关系的」，**槽位不前进**
5. 打对 → 字母落位 + 清脆音 + 键帽下沉 + 下一个键高亮跟进
6. 连对 5 个以上 → 狐狸头顶出现火苗，音效升调
7. 打完一词 → 星星飞向顶栏 + 语音朗读 + 狐狸鼓掌，700ms 后自动出下一题
8. 打完 10 题 → 结算屏显示星级、准确率、新词列表，点击新词可朗读
9. 回首页 → 星星数已累加，今日进度 +1，刚打的关卡显示星级，下一关已解锁
10. **刷新页面** → 进度保留
11. 点静音按钮 → 图标切换，音效静默，刷新后保持
12. 切到中文输入法后按键 → 顶部出现「请按 Shift 切到英文输入法哦」横幅，4 秒后自动消失

- [ ] **Step 3: 修复验证中发现的问题并提交**

```bash
node --test
git add js/app.js
git commit -m "feat: 装配应用主流程与输入法拦截检测"
```

---

## Task 16: 降级路径验证与手动验收清单

**Files:**
- Create: `docs/manual-acceptance.md`
- Modify: 视验证结果修复相关文件

- [ ] **Step 1: 跑覆盖率，补齐不足 80% 的核心模块**

```bash
node --test --experimental-test-coverage
```

Expected: `js/core/` 下各文件行覆盖 ≥ 80%。低于阈值的模块，针对未覆盖分支补测试后重跑。

- [ ] **Step 2: 逐条验证降级路径**

在浏览器控制台分别模拟：

```js
// 1) localStorage 不可用
const s = FT.Storage.create({ getItem(){ throw new Error('x'); }, setItem(){ throw new Error('x'); } });
console.log(s.isPersistent(), s.save({ stars: 1 }), s.load().stars);
// 期望: false false 1（降级为内存态，功能不中断）

// 2) TTS 不可用
console.log(FT.Audio.canSpeak());
FT.Audio.speak('测试', 'zh-CN');   // 不可用时应静默，不抛错

// 3) 词库缺失
console.log(FT.Levels.buildEnglish([], []));   // 期望 []，不抛错
```

另外用 Safari 隐私窗口实际打开一次 `index.html`，确认能正常练习（仅进度不保存）。

- [ ] **Step 3: 写手动验收清单**

创建 `docs/manual-acceptance.md`：

```markdown
# 手动验收清单

每次改动 UI 层后走一遍。核心层由 `node --test` 覆盖。

## 环境
- [ ] Chrome 双击 `index.html` 可用
- [ ] Safari 双击 `index.html` 可用
- [ ] Safari 隐私窗口可用（进度不保存，但不报错、不中断）
- [ ] 断网状态下全部功能正常

## 首页
- [ ] 星星数与今日进度显示正确
- [ ] 两条学习线卡片可点击并切换关卡列表
- [ ] 已完成关卡显示星级，未解锁关卡显示 🔒 且不可点
- [ ] 「看看我的成绩」可展开/收起，六项统计数值正确

## 练习屏
- [ ] 题目卡片显示 emoji / 汉字 / 带声调拼音（中文）或单词 / 中文释义（英文）
- [ ] 无 emoji 的抽象词回退为中文释义圆形底纹，不留白
- [ ] 虚拟键盘左手冷色、右手暖色，下一个键呼吸发光
- [ ] 指法提示文字与高亮键一致
- [ ] 含 ü 的题目在 v 键上显示 ü 气泡

## 反馈（最高优先级）
- [ ] **打错不前进、不扣分、不跳过**
- [ ] 打错时音效柔和不刺耳，狐狸歪头并给出鼓励文案
- [ ] 打对时字母弹性落位，键帽下沉
- [ ] 连对 5 个以上出现火苗，音效逐级升调
- [ ] 完成一词星星飞向顶栏并朗读

## 结算屏
- [ ] 星级符合准确率三档（≥95% 三星 / ≥85% 两星 / 其余一星）
- [ ] 任何情况下都不出现 0 星
- [ ] 显示每分钟正确按键数，且它不影响星级
- [ ] 新词列表可点击朗读

## 持久化
- [ ] 刷新后星星、进度、关卡星级保留
- [ ] 静音设置刷新后保留
- [ ] 跨日后今日进度归零、累计星星保留（可临时改系统日期验证）

## 降级
- [ ] 中文输入法开启时出现提示横幅，4 秒后自动消失
- [ ] 无 TTS 语音包时不报错，喇叭相关交互静默
- [ ] 窗口宽度 < 900px 时显示「请在电脑上打开」引导页

## 无障碍
- [ ] 系统开启「减弱动态效果」后动效关闭但功能正常
```

- [ ] **Step 4: 走完清单，修复发现的问题**

逐条勾选。任何未通过项先修复再继续。

- [ ] **Step 5: 提交**

```bash
node --test
git add docs/manual-acceptance.md
git commit -m "test: 补齐核心层覆盖率并添加手动验收清单"
```

---

## 附：常用命令

```bash
# 跑测试
node --test

# 跑测试带覆盖率
node --test --experimental-test-coverage

# 首次准备生成环境
python3 -m venv .venv && ./.venv/bin/pip install -r tools/requirements.txt

# 重新生成词库（改过 tools/corpus/ 之后）
./.venv/bin/python tools/gen_data.py

# 字频覆盖度校验
./.venv/bin/python tools/audit.py

# 运行应用
open index.html
```
