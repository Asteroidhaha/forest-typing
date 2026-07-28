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
