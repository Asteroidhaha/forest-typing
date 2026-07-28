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

test('词包关排列顺序由主题表决定，与词库数组顺序无关', () => {
  const reversed = [...EN_WORDS].reverse();
  const idsOriginal = Levels.buildEnglish(EN_KEYS, EN_WORDS)
    .filter((l) => l.stage === 'words')
    .map((l) => l.id);
  const idsReversed = Levels.buildEnglish(EN_KEYS, reversed)
    .filter((l) => l.stage === 'words')
    .map((l) => l.id);
  assert.deepStrictEqual(idsReversed, idsOriginal);
});

test('同一主题内难度关卡按 1→2→3 升序排列，与数据出现顺序无关', () => {
  const words = [
    { w: 'bird', t: 'animals', d: 2 },
    { w: 'cat', t: 'animals', d: 1 }
  ];
  const ids = Levels.buildEnglish([], words).map((l) => l.id);
  assert.deepStrictEqual(ids, ['en.words.animals.1', 'en.words.animals.2']);
});

test('词库含主题表未声明的主题时该词条不产出关卡，且不影响其它关卡', () => {
  const words = [
    { w: 'cat', t: 'animals', d: 1 },
    { w: 'xyz', t: 'unknown-theme', d: 1 }
  ];
  const originalWarn = console.warn;
  const warnings = [];
  console.warn = (msg) => warnings.push(msg);
  try {
    const levels = Levels.buildEnglish([], words);
    assert.deepStrictEqual(levels.map((l) => l.id), ['en.words.animals.1']);
    assert.ok(warnings.some((msg) => msg.includes('unknown-theme')), '应通过 console.warn 报出孤儿主题');
  } finally {
    console.warn = originalWarn;
  }
});

test('键位关字符为空时不产生空题池关卡', () => {
  const keysWithEmpty = [
    { id: 'k1', title: 'x', chars: 'as' },
    { id: 'k2', title: 'y', chars: '' }
  ];
  const levels = Levels.buildEnglish(keysWithEmpty, []);
  assert.strictEqual(levels.length, 1);
  assert.strictEqual(levels[0].id, 'en.keys.k1');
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
  const all = [
    ...Levels.buildEnglish(EN_KEYS, EN_WORDS),
    ...Levels.buildChinese(ZH_PINYIN, ZH_CHARS, ZH_WORDS)
  ];
  assert.ok(all.every((l) => l.pool.length > 0));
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

test('第三关及更后需要前面所有关卡依次通关', () => {
  const levels = Levels.buildEnglish(EN_KEYS, EN_WORDS);
  assert.strictEqual(Levels.isUnlocked(levels[2], {}), false, '前两关都没通关时第三关锁着');

  const onlyFirst = { [levels[0].id]: { best: 1 } };
  assert.strictEqual(Levels.isUnlocked(levels[2], onlyFirst), false, '只通关第一关时第三关仍锁着');

  const firstTwo = { [levels[0].id]: { best: 1 }, [levels[1].id]: { best: 1 } };
  assert.strictEqual(Levels.isUnlocked(levels[2], firstTwo), true, '前两关都通关后第三关解锁');
});

test('空词库不抛错', () => {
  assert.deepStrictEqual(Levels.buildEnglish([], []), []);
  assert.deepStrictEqual(Levels.buildChinese([], [], []), []);
});

// 回归 C2 的真正接缝：pickQuestions 把「转 question」与「按掌握度抽取」整体收进核心层，
// 这样 app.js 无法再把顺序写反而不被任何测试发现。用真实语料形状（{w,z,e,t,d} / {h,p,k,e,t,d}）
// 构造题池，而不是 {id:'a'} 这种真实数据永远不会有的形状。
test('pickQuestions 返回的每一项都有非空 id 与 keys', () => {
  const level = {
    pool: [
      { w: 'cat', z: '猫', e: '🐱', t: 'animals', d: 1 },
      { h: '兔子', p: 'tùzi', k: 'tuzi', e: '🐰', t: 'animals', d: 1 }
    ]
  };
  const picked = Levels.pickQuestions(level, {}, 2, () => 0.5);
  assert.strictEqual(picked.length, 2);
  picked.forEach((q) => {
    assert.ok(q.id, 'id 不应为空');
    assert.ok(q.keys, 'keys 不应为空');
  });
});

test('pickQuestions 按掌握度加权抽取，错题被高频抽中（锁住 C2 的转换顺序契约）', () => {
  const level = {
    pool: [
      { w: 'cat', z: '猫', e: '🐱', t: 'animals', d: 1 },
      { w: 'dog', z: '狗', e: '🐶', t: 'animals', d: 1 },
      { w: 'pig', z: '猪', e: '🐷', t: 'animals', d: 1 },
      { h: '兔子', p: 'tùzi', k: 'tuzi', e: '🐰', t: 'animals', d: 1 },
      { h: '熊猫', p: 'xióngmāo', k: 'xiongmao', e: '🐼', t: 'animals', d: 1 }
    ]
  };
  const mastered = { b: 2, s: 9, c: 9, k: 9, m: false, t: 0 };
  const missed = { b: 2, s: 9, c: 9, k: 9, m: true, t: 0 };
  const masteryMap = {
    'en:cat': mastered,
    'en:dog': mastered,
    'en:pig': mastered,
    'zh:兔子': missed,
    'zh:熊猫': mastered
  };

  let hitCount = 0;
  for (let seed = 0; seed < 100; seed += 1) {
    const rng = () => (seed + 0.5) / 100;
    const picked = Levels.pickQuestions(level, masteryMap, 1, rng);
    if (picked[0].id === 'zh:兔子') { hitCount += 1; }
  }
  assert.ok(hitCount > 70, `错题应被高频抽中，实际 ${hitCount}/100`);
});
