/* Leitner 三盒掌握度模型与加权抽题。 */
(function (factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (typeof window !== 'undefined') {
    window.FT = window.FT || {};
    window.FT.Mastery = api;
  }
})(function () {
  'use strict';

  const MASTERY_STREAK = 3;
  const WEIGHTS = Object.freeze({ miss: 5, box0: 3, box1: 2, box2: 0.3 });
  const BOX_WEIGHTS = [WEIGHTS.box0, WEIGHTS.box1, WEIGHTS.box2];
  const NEW_RECORD = Object.freeze({ b: 0, s: 0, c: 0, k: 0, m: false, t: 0 });

  function recordOf(masteryMap, id) {
    const found = masteryMap && masteryMap[id];
    return found ? { ...found } : { ...NEW_RECORD };
  }

  function weightOf(record) {
    if (!record) { return WEIGHTS.box0; }
    if (record.m) { return WEIGHTS.miss; }
    const weight = BOX_WEIGHTS[record.b];
    return typeof weight === 'number' ? weight : WEIGHTS.box0;
  }

  function update(record, isCorrect, now) {
    const base = record || NEW_RECORD;
    if (!isCorrect) {
      return { b: 0, s: base.s + 1, c: base.c, k: 0, m: true, t: now };
    }
    const streak = base.k + 1;
    return {
      b: streak >= MASTERY_STREAK ? 2 : 1,
      s: base.s + 1,
      c: base.c + 1,
      k: streak,
      m: false,
      t: now
    };
  }

  function pick(pool, masteryMap, count, rng) {
    const roll = rng || Math.random;
    const remaining = pool.slice();
    const chosen = [];
    const target = Math.min(count, remaining.length);

    while (chosen.length < target) {
      const weights = remaining.map((item) => weightOf(masteryMap && masteryMap[item.id]));
      const total = weights.reduce((sum, w) => sum + w, 0);
      let cursor = roll() * total;
      let index = weights.length - 1;
      for (let i = 0; i < weights.length; i += 1) {
        cursor -= weights[i];
        if (cursor < 0) { index = i; break; }
      }
      chosen.push(remaining[index]);
      remaining.splice(index, 1);
    }
    return chosen;
  }

  return { MASTERY_STREAK, WEIGHTS, NEW_RECORD, recordOf, weightOf, update, pick };
});
