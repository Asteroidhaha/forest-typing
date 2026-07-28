/* 由词库装配关卡列表。词库以参数注入，便于测试。 */
(function (factory) {
  'use strict';
  const deps = (typeof module === 'object' && module.exports)
    ? [require('./session.js'), require('./mastery.js')]
    : [window.FT.Session, window.FT.Mastery];
  const api = factory(deps[0], deps[1]);
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (typeof window !== 'undefined') {
    window.FT = window.FT || {};
    window.FT.Levels = api;
  }
})(function (Session, Mastery) {
  'use strict';

  const QUESTIONS_PER_LEVEL = 10;

  const EN_THEME_META = {
    sight1: { title: '常见词 一', icon: '⭐' },
    sight2: { title: '常见词 二', icon: '⭐' },
    sight3: { title: '常见词 三', icon: '⭐' },
    sight4: { title: '常见词 四', icon: '⭐' },
    animals: { title: '动物', icon: '🐘' },
    food: { title: '食物果蔬', icon: '🍜' },
    colors: { title: '颜色形状', icon: '🎨' },
    numbers: { title: '数字时间', icon: '🔢' },
    body: { title: '身体家庭', icon: '👋' },
    home: { title: '家居衣物', icon: '🛋️' },
    school: { title: '学校用品', icon: '🎒' },
    nature: { title: '自然天气', icon: '🌦️' },
    transport: { title: '交通', icon: '🚗' },
    play: { title: '运动玩具', icon: '⚽' },
    verbs: { title: '动作', icon: '🏃' },
    feelings: { title: '感受', icon: '😊' }
  };

  const ZH_THEME_META = {
    body: { title: '身体', icon: '👋' },
    family: { title: '家人', icon: '👨‍👩‍👧' },
    animals: { title: '动物', icon: '🐰' },
    plants: { title: '植物', icon: '🌱' },
    nature: { title: '自然', icon: '⛰️' },
    numbers: { title: '数字', icon: '🔢' },
    position: { title: '方位', icon: '🧭' },
    verbs: { title: '动作', icon: '🏃' },
    colors: { title: '颜色', icon: '🎨' },
    things: { title: '器物', icon: '🏺' },
    time: { title: '时间', icon: '🕐' },
    fruit: { title: '果蔬', icon: '🍎' },
    food: { title: '食物', icon: '🍜' },
    school: { title: '学校', icon: '🎒' }
  };

  const DIFFICULTY_LABEL = { 1: '入门', 2: '进阶', 3: '挑战' };
  const DIFFICULTIES = [1, 2, 3];

  function bucketByThemeAndDifficulty(items, metaTable, track, stage) {
    const buckets = Object.create(null);
    const orphanThemes = new Set();
    items.forEach((item) => {
      if (!metaTable[item.t]) { orphanThemes.add(item.t); return; }
      const key = item.t + '.' + item.d;
      if (!buckets[key]) { buckets[key] = []; }
      buckets[key].push(item);
    });
    if (orphanThemes.size > 0) {
      console.warn(
        '[FT.Levels] ' + track + '.' + stage + ' 词库中出现主题表未声明的主题，已忽略: ' +
        [...orphanThemes].join(', ')
      );
    }
    return buckets;
  }

  function wordLevels(items, track, stage, metaTable) {
    const buckets = bucketByThemeAndDifficulty(items, metaTable, track, stage);
    const levels = [];
    Object.keys(metaTable).forEach((theme) => {
      DIFFICULTIES.forEach((difficulty) => {
        const pool = buckets[theme + '.' + difficulty];
        if (!pool || pool.length === 0) { return; }
        const meta = metaTable[theme];
        levels.push({
          id: track + '.' + stage + '.' + theme + '.' + difficulty,
          track,
          stage,
          title: meta.title + ' · ' + (DIFFICULTY_LABEL[difficulty] || difficulty),
          icon: meta.icon,
          pool: pool.slice()
        });
      });
    });
    return levels;
  }

  function buildEnglish(enKeys, enWords) {
    const keyLevels = enKeys
      .map((drill) => ({
        id: 'en.keys.' + drill.id,
        track: 'en',
        stage: 'keys',
        title: drill.title,
        icon: '⌨️',
        pool: [...drill.chars].map((ch) => ({ s: ch }))
      }))
      .filter((level) => level.pool.length > 0);
    return keyLevels.concat(wordLevels(enWords, 'en', 'words', EN_THEME_META));
  }

  const PINYIN_STAGES = [
    { key: 'shengmu', title: '声母', icon: '🏮' },
    { key: 'yunmu', title: '韵母', icon: '🏮' },
    { key: 'zhengti', title: '整体认读', icon: '🏮' }
  ];

  function buildChinese(zhPinyin, zhChars, zhWords) {
    const pinyinLevels = PINYIN_STAGES
      .map((stage) => ({
        id: 'zh.pinyin.' + stage.key,
        track: 'zh',
        stage: 'pinyin',
        title: stage.title,
        icon: stage.icon,
        pool: zhPinyin.filter((entry) => entry.t === stage.key)
      }))
      .filter((level) => level.pool.length > 0);

    return pinyinLevels
      .concat(wordLevels(zhChars, 'zh', 'chars', ZH_THEME_META))
      .concat(wordLevels(zhWords, 'zh', 'words', ZH_THEME_META));
  }

  function isUnlocked(level, progress) {
    if (!level || !level.prevId) { return true; }
    const prev = progress && progress[level.prevId];
    return Boolean(prev && prev.best >= 1);
  }

  function linkOrder(levels) {
    return levels.map((level, i) => (
      i === 0 ? level : { ...level, prevId: levels[i - 1].id }
    ));
  }

  // 从关卡题池抽出本轮题目：先把原始语料条目转成带 id 的 question，
  // 再交给 Mastery.pick 按掌握度加权抽取。转换必须发生在抽取之前——
  // Mastery.pick 用 question.id 查掌握度表，原始语料条目没有 id，
  // 顺序颠倒会导致权重全部塌缩成均匀分布（见 C2）。
  function pickQuestions(level, masteryMap, count, rng) {
    const pool = (level && level.pool) || [];
    const questions = pool.map(Session.toQuestion).filter(Boolean);
    return Mastery.pick(questions, masteryMap, count, rng);
  }

  return {
    QUESTIONS_PER_LEVEL,
    buildEnglish: (k, w) => linkOrder(buildEnglish(k, w)),
    buildChinese: (p, c, w) => linkOrder(buildChinese(p, c, w)),
    isUnlocked,
    pickQuestions
  };
});
