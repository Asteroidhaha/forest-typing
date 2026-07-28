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

  ALL.forEach((finger) => Object.freeze(finger));
  Object.freeze(ALL);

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
