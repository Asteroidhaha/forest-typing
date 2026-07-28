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
  const all = Levels.buildEnglish(EN_KEYS, EN_WORDS);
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

test('空词库不抛错', () => {
  assert.deepStrictEqual(Levels.buildEnglish([], []), []);
  assert.deepStrictEqual(Levels.buildChinese([], [], []), []);
});
