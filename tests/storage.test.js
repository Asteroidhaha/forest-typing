'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Storage = require('../js/core/storage.js');

function memoryBackend(initial) {
  const box = { ...initial };
  return {
    getItem: (k) => (k in box ? box[k] : null),
    setItem: (k, v) => { box[k] = String(v); },
    removeItem: (k) => { delete box[k]; },
    _box: box
  };
}

function throwingBackend() {
  return {
    getItem: () => { throw new Error('denied'); },
    setItem: () => { throw new Error('denied'); },
    removeItem: () => { throw new Error('denied'); }
  };
}

function partialBackend() {
  return {
    getItem: (k) => null,
    setItem: () => { throw new Error('quota exceeded'); },
    removeItem: () => { throw new Error('quota exceeded'); }
  };
}

function backendWithoutRemoveItem(initial) {
  const box = { ...initial };
  return {
    getItem: (k) => (k in box ? box[k] : null),
    setItem: (k, v) => { box[k] = String(v); },
    _box: box
  };
}

function backendWithFailingRemoveItem(initial) {
  const box = { ...initial };
  return {
    getItem: (k) => (k in box ? box[k] : null),
    setItem: (k, v) => { box[k] = String(v); },
    removeItem: () => { throw new Error('remove failed'); },
    _box: box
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

test('DEFAULT_STATE 嵌套层也被冻结', () => {
  assert.strictEqual(Object.isFrozen(Storage.DEFAULT_STATE.daily), true);
  assert.strictEqual(Object.isFrozen(Storage.DEFAULT_STATE.progress), true);
  assert.strictEqual(Object.isFrozen(Storage.DEFAULT_STATE.mastery), true);
});

test('降级态连续两次 load() 返回不同引用', () => {
  const s = Storage.create(throwingBackend());
  s.save({ ...Storage.DEFAULT_STATE, stars: 5 });
  const first = s.load();
  const second = s.load();
  assert.notStrictEqual(first, second, '应该是不同的对象引用');
  assert.strictEqual(first.stars, 5);
  assert.strictEqual(second.stars, 5);
  first.stars = 99;
  assert.strictEqual(second.stars, 5, '修改第一个不应影响第二个');
});

test('save() 后修改原 state 不影响 load()', () => {
  const backend = memoryBackend({});
  const s = Storage.create(backend);
  const state = { ...Storage.DEFAULT_STATE, progress: { 'level-1': { best: 2 } } };
  s.save(state);
  state.progress['level-1'].best = 3;
  const loaded = s.load();
  assert.strictEqual(loaded.progress['level-1'].best, 2, '应该是保存时的值，不受后续修改影响');
});

test('rollDaily 在 goal 为 0 时保留 0', () => {
  const before = { ...Storage.DEFAULT_STATE, daily: { date: '2026-07-27', done: 5, goal: 0 } };
  const after = Storage.rollDaily(before, '2026-07-28');
  assert.strictEqual(after.daily.goal, 0, '应该保留 0，不应变成 3');
});

test('后端 getItem 可用但 setItem 抛错时，isPersistent() 为 false', () => {
  const s = Storage.create(partialBackend());
  assert.strictEqual(s.isPersistent(), false, '应该检测到 setItem 失败');
});

test('后端缺少 removeItem 属性时，isPersistent() 为 true 且无残留 canary 键', () => {
  const backend = backendWithoutRemoveItem({});
  const s = Storage.create(backend);
  assert.strictEqual(s.isPersistent(), true, '有 getItem 和 setItem 就应报告 true');
  assert.strictEqual(backend._box['forest-typing-v1:probe'], undefined, '不应有残留 canary 键');
});

test('后端 removeItem 抛错时，isPersistent() 仍为 true', () => {
  const backend = backendWithFailingRemoveItem({});
  const s = Storage.create(backend);
  assert.strictEqual(s.isPersistent(), true, 'setItem 成功就应报告 true，removeItem 失败不改判定');
  assert.strictEqual(backend._box['forest-typing-v1:probe'], 'probe', 'removeItem 失败时 canary 键无法被清理');
});
