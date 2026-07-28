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
