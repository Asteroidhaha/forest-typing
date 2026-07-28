/* 三屏切换、关卡列表与结算屏。 */
(function () {
  'use strict';

  const SCREEN_IDS = { home: 'screen-home', play: 'screen-play', result: 'screen-result' };

  function show(name) {
    Object.keys(SCREEN_IDS).forEach((key) => {
      const node = document.getElementById(SCREEN_IDS[key]);
      if (node) { node.classList.toggle('is-active', key === name); }
    });
  }

  // 每日目标是否已达成。done 可能因为跨关卡继续练习而超过 goal，
  // 但这只是内部计数（用于成绩统计），显示层不应把超出部分展示成分子大于分母的假分数。
  function isDailyGoalDone(daily) {
    const goal = (daily && daily.goal) || 0;
    const done = (daily && daily.done) || 0;
    return done >= goal;
  }

  // 封顶后的「完成/目标」分数文案：达成目标后分子固定为 goal，不再随 done 继续增长。
  function dailyFractionText(daily, separator) {
    const goal = (daily && daily.goal) || 0;
    const done = (daily && daily.done) || 0;
    const shown = isDailyGoalDone(daily) ? goal : done;
    return shown + separator + goal;
  }

  function renderTopbar(state) {
    if (!state) { return; }
    const stars = String(state.stars || 0);
    const homeStars = document.getElementById('star-count');
    const playStars = document.getElementById('star-count-play');
    if (homeStars) { homeStars.textContent = stars; }
    if (playStars) { playStars.textContent = stars; }

    const daily = document.getElementById('daily-progress');
    if (daily && state.daily) {
      const suffix = isDailyGoalDone(state.daily) ? ' ✓' : '';
      daily.textContent = '今日 ' + dailyFractionText(state.daily, '/') + suffix;
    }
  }

  function starText(count) {
    return '⭐'.repeat(count) + '☆'.repeat(Math.max(0, 3 - count));
  }

  // 关卡分组标题文案。同一 track 下按 level.stage 分段展示，把长网格拆成可理解的小节。
  // words 在中英文两条线含义不同，映射时要按 track 区分。
  const STAGE_LABELS = {
    zh: { pinyin: '拼音基础', chars: '看汉字打拼音', words: '看词语打拼音' },
    en: { keys: '认键位', words: '主题单词' }
  };

  function stageLabel(track, stage) {
    return (STAGE_LABELS[track] && STAGE_LABELS[track][stage]) || '';
  }

  function buildStageHeading(label) {
    const heading = document.createElement('div');
    heading.className = 'level-group-heading';
    heading.textContent = label;
    return heading;
  }

  function buildLevelCard(level, progress, onPick) {
    const best = (progress[level.id] && progress[level.id].best) || 0;
    const isUnlocked = FT.Levels.isUnlocked(level, progress);

    const card = document.createElement('button');
    card.className = 'level-card';
    card.type = 'button';
    card.disabled = !isUnlocked;

    const icon = document.createElement('div');
    icon.className = 'lv-icon';
    icon.textContent = isUnlocked ? level.icon : '🔒';
    card.appendChild(icon);

    const title = document.createElement('div');
    title.textContent = level.title;
    card.appendChild(title);

    const stars = document.createElement('div');
    stars.className = 'lv-stars';
    stars.textContent = best ? starText(best) : '';
    card.appendChild(stars);

    if (isUnlocked) {
      card.addEventListener('click', () => onPick(level));
    }
    return card;
  }

  function renderLevels(track, levels, progress, onPick) {
    const list = document.getElementById('level-list-' + track);
    if (!list) { return; }
    list.innerHTML = '';
    const safeProgress = progress || {};
    let lastStage = null;
    (levels || []).forEach((level) => {
      if (!level) { return; }
      if (level.stage !== lastStage) {
        lastStage = level.stage;
        const label = stageLabel(track, level.stage);
        if (label) { list.appendChild(buildStageHeading(label)); }
      }
      list.appendChild(buildLevelCard(level, safeProgress, onPick));
    });
  }

  // 进入某条学习线的关卡列表：隐藏首页的学习线选择视图，显示对应 track 的关卡网格。
  // 与 showTrackPicker() 相对，一去一回。
  function showTrack(track) {
    const pickerView = document.getElementById('track-picker-view');
    const levelView = document.getElementById('level-view');
    if (pickerView) { pickerView.hidden = true; }
    if (levelView) { levelView.hidden = false; }
    ['en', 'zh'].forEach((key) => {
      const node = document.getElementById('level-list-' + key);
      if (node) { node.hidden = key !== track; }
    });
  }

  // 从关卡列表退回首页的学习线选择视图（狐狸问候 + 拼音岛/字母林 两张卡片）。
  // 供"← 换一条路"入口绑定。
  function showTrackPicker() {
    const pickerView = document.getElementById('track-picker-view');
    const levelView = document.getElementById('level-view');
    if (pickerView) { pickerView.hidden = false; }
    if (levelView) { levelView.hidden = true; }
  }

  // 星级对应的鼓励语。绝不出现 0 星（由 FT.Session.stars() 保证最低返回 1），
  // 这里同样兜底到 1 星文案，避免非法 stars 值导致空白。
  const STAR_PRAISE = { 3: '太棒了！', 2: '真不错！', 1: '你做到了！' };

  function praiseFor(stars) {
    return STAR_PRAISE[stars] || STAR_PRAISE[1];
  }

  // payload = { stars, accuracy, newItems, maxCombo, kpm, levelTitle }
  // levelTitle：本关标题（如"常见词 一 · 入门"），用于结算屏顶部展示"刚打完哪一关"；
  // 缺省时该行留空不显示。kpm 每分钟正确按键数，仅展示、不参与星级计算。
  function renderResult(payload) {
    if (!payload) { return; }
    const starsNode = document.getElementById('result-stars');
    if (starsNode) { starsNode.textContent = starText(payload.stars); }

    const praiseNode = document.getElementById('result-praise');
    if (praiseNode) { praiseNode.textContent = praiseFor(payload.stars); }

    const levelNode = document.getElementById('result-level');
    if (levelNode) { levelNode.textContent = payload.levelTitle || ''; }

    const detail = document.getElementById('result-detail');
    if (detail) {
      const percent = Math.round((payload.accuracy || 0) * 100);
      const parts = ['准确率 ' + percent + '%'];
      if (payload.kpm > 0) { parts.push('每分钟 ' + payload.kpm + ' 键'); }
      if (payload.maxCombo >= 5) { parts.push('最高连击 ' + payload.maxCombo); }
      detail.textContent = parts.join(' · ');
    }

    const list = document.getElementById('result-new-items');
    if (!list) { return; }
    list.innerHTML = '';
    const newItems = payload.newItems || [];
    if (!newItems.length) { return; }

    const heading = document.createElement('div');
    heading.className = 'result-new-heading';
    heading.textContent = '今天认识了 ' + newItems.length + ' 个新朋友！';
    list.appendChild(heading);

    newItems.forEach((entry) => {
      const row = document.createElement('button');
      row.className = 'icon-btn';
      row.type = 'button';
      row.textContent = (entry.emoji || '') + ' ' + entry.text;
      row.addEventListener('click', () => FT.Audio.speak(entry.text, entry.lang));
      list.appendChild(row);
    });
  }

  function setImeWarning(isVisible) {
    const banner = document.getElementById('ime-banner');
    if (banner) { banner.classList.toggle('is-visible', Boolean(isVisible)); }
  }

  function countMastered(mastery) {
    return Object.keys(mastery || {}).filter((id) => mastery[id].b === 2).length;
  }

  function countCleared(levels, progress) {
    const safeProgress = progress || {};
    return (levels || []).filter((level) => ((safeProgress[level.id] || {}).best || 0) >= 1).length;
  }

  function statRow(label, value) {
    const row = document.createElement('div');
    row.className = 'stat-row';
    const left = document.createElement('span');
    left.textContent = label;
    const right = document.createElement('span');
    right.className = 'stat-value';
    right.textContent = value;
    row.appendChild(left);
    row.appendChild(right);
    return row;
  }

  function renderStats(state, levelsByTrack) {
    const panel = document.getElementById('stats-panel');
    if (!panel || !state) { return; }
    panel.innerHTML = '';
    const tracks = levelsByTrack || {};
    const zh = tracks.zh || [];
    const en = tracks.en || [];
    const mastery = state.mastery || {};
    const progress = state.progress || {};
    const daily = state.daily || { done: 0, goal: 0 };
    const rows = [
      ['累计星星', '⭐ ' + (state.stars || 0)],
      ['已掌握的字词', countMastered(mastery) + ' 个'],
      ['练过的字词', Object.keys(mastery).length + ' 个'],
      ['🏮 拼音岛', countCleared(zh, progress) + ' / ' + zh.length + ' 关'],
      ['🌿 字母林', countCleared(en, progress) + ' / ' + en.length + ' 关'],
      ['今日目标', dailyFractionText(daily, ' / ') + (isDailyGoalDone(daily) ? ' 关 ✓' : ' 关')]
    ];
    rows.forEach((row) => panel.appendChild(statRow(row[0], row[1])));
  }

  function toggleStats() {
    const panel = document.getElementById('stats-panel');
    if (!panel) { return false; }
    panel.hidden = !panel.hidden;
    return !panel.hidden;
  }

  window.FT = window.FT || {};
  window.FT.Screens = {
    show, renderTopbar, renderLevels, showTrack, showTrackPicker, renderResult,
    renderStats, toggleStats, setImeWarning
  };
})();
