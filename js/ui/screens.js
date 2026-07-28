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

  function renderTopbar(state) {
    if (!state) { return; }
    const stars = String(state.stars || 0);
    const homeStars = document.getElementById('star-count');
    const playStars = document.getElementById('star-count-play');
    if (homeStars) { homeStars.textContent = stars; }
    if (playStars) { playStars.textContent = stars; }

    const daily = document.getElementById('daily-progress');
    if (daily && state.daily) {
      daily.textContent = '今日 ' + state.daily.done + '/' + state.daily.goal;
    }
  }

  function starText(count) {
    return '⭐'.repeat(count) + '☆'.repeat(Math.max(0, 3 - count));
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
    (levels || []).forEach((level) => list.appendChild(buildLevelCard(level, safeProgress, onPick)));
  }

  function showTrack(track) {
    ['en', 'zh'].forEach((key) => {
      const node = document.getElementById('level-list-' + key);
      if (node) { node.hidden = key !== track; }
    });
  }

  function renderResult(payload) {
    if (!payload) { return; }
    const starsNode = document.getElementById('result-stars');
    if (starsNode) { starsNode.textContent = starText(payload.stars); }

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
      ['今日目标', daily.done + ' / ' + daily.goal + ' 关']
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
    show, renderTopbar, renderLevels, showTrack, renderResult,
    renderStats, toggleStats, setImeWarning
  };
})();
