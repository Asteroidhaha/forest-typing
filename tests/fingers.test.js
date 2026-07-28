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
