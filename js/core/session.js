/* 关卡状态机。全部转换返回新 state，绝不原地修改。 */
(function (factory) {
  'use strict';
  const dep = (typeof module === 'object' && module.exports)
    ? require('./pinyin.js')
    : window.FT.Pinyin;
  const api = factory(dep);
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (typeof window !== 'undefined') {
    window.FT = window.FT || {};
    window.FT.Session = api;
  }
})(function (Pinyin) {
  'use strict';

  const STAR_THRESHOLDS = Object.freeze({ three: 0.95, two: 0.85 });
  const COMBO_THRESHOLD = 5;

  function toQuestion(item) {
    if (!item) { return null; }
    if (typeof item.w === 'string') {
      return { id: 'en:' + item.w, keys: item.w.toLowerCase(), item };
    }
    if (typeof item.h === 'string') {
      const keys = item.k || Pinyin.toKeys(item.p || '');
      return { id: 'zh:' + item.h, keys, item };
    }
    if (typeof item.s === 'string') {
      return { id: 'key:' + item.s, keys: Pinyin.toKeys(item.s), item };
    }
    return null;
  }

  function create(questions, now) {
    return {
      questions: questions.slice(),
      index: 0,
      typed: '',
      correctKeys: 0,
      totalKeys: 0,
      combo: 0,
      maxCombo: 0,
      results: [],
      startedAt: now,
      isDone: false
    };
  }

  function currentQuestion(state) {
    if (state.isDone) { return null; }
    return state.questions[state.index] || null;
  }

  function expectedKey(state) {
    const question = currentQuestion(state);
    if (!question) { return null; }
    return question.keys[state.typed.length] || null;
  }

  function hadMissOn(state, index) {
    return state.missFlags ? Boolean(state.missFlags[index]) : false;
  }

  function pressKey(state, ch, now) {
    if (state.isDone) { return { state, event: 'ignored' }; }
    const raw = typeof ch === 'string' && ch.length === 1 ? ch : '';
    if (!raw) { return { state, event: 'ignored' }; }

    const expected = expectedKey(state);
    if (expected === null) { return { state, event: 'ignored' }; }

    // 只有当题目本身要求大写时才区分大小写（大写练习关）
    const isCaseSensitive = expected >= 'A' && expected <= 'Z';
    const key = isCaseSensitive ? raw : raw.toLowerCase();

    const missFlags = { ...(state.missFlags || {}) };

    if (key !== expected) {
      missFlags[state.index] = true;
      return {
        state: {
          ...state,
          typed: state.typed,
          totalKeys: state.totalKeys + 1,
          combo: 0,
          missFlags
        },
        event: 'miss'
      };
    }

    const typed = state.typed + key;
    const combo = state.combo + 1;
    const base = {
      ...state,
      typed,
      correctKeys: state.correctKeys + 1,
      totalKeys: state.totalKeys + 1,
      combo,
      maxCombo: Math.max(state.maxCombo, combo),
      missFlags
    };

    const question = state.questions[state.index];
    if (typed.length < question.keys.length) { return { state: base, event: 'hit' }; }

    const results = base.results.concat({
      id: question.id,
      hadMiss: hadMissOn(base, state.index)
    });
    const nextIndex = state.index + 1;
    const isDone = nextIndex >= state.questions.length;
    const finished = isDone ? { finishedAt: now } : {};

    return {
      state: { ...base, index: nextIndex, typed: '', results, isDone, ...finished },
      event: isDone ? 'session-done' : 'word-done'
    };
  }

  function accuracy(state) {
    if (state.totalKeys === 0) { return 1; }
    return state.correctKeys / state.totalKeys;
  }

  function stars(acc) {
    if (acc >= STAR_THRESHOLDS.three) { return 3; }
    if (acc >= STAR_THRESHOLDS.two) { return 2; }
    return 1;
  }

  return {
    STAR_THRESHOLDS, COMBO_THRESHOLD,
    toQuestion, create, currentQuestion, expectedKey, pressKey, accuracy, stars
  };
});
