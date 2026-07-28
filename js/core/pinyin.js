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
