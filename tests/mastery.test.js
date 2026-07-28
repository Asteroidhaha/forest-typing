'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Mastery = require('../js/core/mastery.js');
const Session = require('../js/core/session.js');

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

test('错题标记的权重显著高于同盒号的非错题', () => {
  const masterRecord = { b: 2, s: 9, c: 9, k: 9, m: false, t: 0 };
  const missedRecord = { b: 2, s: 9, c: 9, k: 9, m: true, t: 0 };
  const masterWeight = Mastery.weightOf(masterRecord);
  const missedWeight = Mastery.weightOf(missedRecord);
  assert.strictEqual(masterWeight, 0.3);
  assert.strictEqual(missedWeight, 5);
  assert.ok(missedWeight > masterWeight, '错题权重应远高于掌握题');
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

test('错题标记的权重优先于同盒号的非错题条目', () => {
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

// 回归覆盖 C2：真实语料条目（{w,z,e,t,d} / {h,p,k,e,t,d}，没有天然 id 字段）
// 必须先经 Session.toQuestion() 转换出带 id 的 question，pick() 才能按掌握度正确加权。
// 之前 app.js 把顺序写反（先 pick 原始条目再转换），masteryMap[item.id] 恒为 undefined，
// 权重退化成均匀随机——这条测试用真实形状走完整链路，能捕捉住这类回归。
test('真实语料条目经 toQuestion 转换后，pick 按掌握度正确加权（回归 C2）', () => {
  const rawPool = [
    { w: 'cat', z: '猫', e: '🐱', t: 'animals', d: 1 },
    { w: 'dog', z: '狗', e: '🐶', t: 'animals', d: 1 },
    { w: 'pig', z: '猪', e: '🐷', t: 'animals', d: 1 },
    { h: '兔子', p: 'tùzi', k: 'tuzi', e: '🐰', t: 'animals', d: 1 },
    { h: '熊猫', p: 'xióngmāo', k: 'xiongmao', e: '🐼', t: 'animals', d: 1 }
  ];
  const questions = rawPool.map(Session.toQuestion);

  // 断言转换确实产出了真实的 id 形状（en:xxx / zh:xxx），否则下面的权重断言没有意义
  assert.deepStrictEqual(
    questions.map((q) => q.id),
    ['en:cat', 'en:dog', 'en:pig', 'zh:兔子', 'zh:熊猫']
  );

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
    if (Mastery.pick(questions, masteryMap, 1, rng)[0].id === 'zh:兔子') { hitCount += 1; }
  }
  assert.ok(hitCount > 70, `错题应被高频抽中，实际 ${hitCount}/100`);
});
