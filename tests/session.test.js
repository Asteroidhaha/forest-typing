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
  const upper = [{ id: 'key:AB', keys: 'AB', item: {} }];
  assert.strictEqual(Session.pressKey(Session.create(upper, 0), 'a', 1).event, 'miss');
  assert.strictEqual(Session.pressKey(Session.create(upper, 0), 'A', 1).event, 'hit');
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

test('word-done 时 finishedAt 仍未写入，session-done 时才写入', () => {
  const afterFirstWord = typeAll(Session.create(Q, 0), 'as', 1).state;
  assert.strictEqual(afterFirstWord.finishedAt, undefined);
  const afterAll = typeAll(afterFirstWord, 'df', 3).state;
  assert.strictEqual(afterAll.finishedAt, 4);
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
