/* 题目卡片、输入槽位与狐狸表情。 */
(function () {
  'use strict';

  const SHAKE_MS = 300; // 对齐 css/tokens.css 的 --dur-shake
  const STAR_MS = 700;  // --dur-star(600ms) + 100ms 清理缓冲，需大于等于 CSS 过渡时长，否则星星会在动画播完前被摘除

  let slotNodes = [];
  let rootNode = null;
  let shakeTimer = null;

  // 兜底放在这两个共享 helper 里：buildCard/buildVisual/displayTextOf/langOf
  // 以及任何未来新增的读 question.id 的代码，都会经过它们，一次挡住非法入参。
  function isEnglish(question) {
    return Boolean(question) && typeof question.id === 'string' && question.id.indexOf('en:') === 0;
  }
  function isChinese(question) {
    return Boolean(question) && typeof question.id === 'string' && question.id.indexOf('zh:') === 0;
  }

  function langOf(question) { return isEnglish(question) ? 'en-US' : 'zh-CN'; }

  function displayTextOf(question) {
    const item = (question && question.item) || {};
    if (isEnglish(question)) { return item.w || ''; }
    if (isChinese(question)) { return item.h || ''; }
    return '';
  }

  function buildVisual(question) {
    const item = question.item || {};
    if (!item.e) { return null; }
    // 无 emoji 时不再另建徽章：徽章能显示的内容（中文 item.h、英文 item.z）
    // 恒等于卡片上已有的主字或 .q-gloss，必然重复，不提供新信息。
    // 版面直接留给主字（+ 拼音/释义），不渲染徽章。
    const node = document.createElement('div');
    node.className = 'q-emoji';
    node.textContent = item.e;
    return node;
  }

  function buildCard(question) {
    const item = question.item || {};
    const card = document.createElement('div');
    card.className = 'card';

    const visual = buildVisual(question);
    if (visual) { card.appendChild(visual); }

    const main = document.createElement('div');
    main.className = 'q-main';
    main.textContent = isChinese(question) ? item.h : (item.w || item.s || question.keys);
    card.appendChild(main);

    if (isChinese(question) && item.p) {
      const py = document.createElement('div');
      py.className = 'q-pinyin';
      py.textContent = item.p;
      card.appendChild(py);
    }
    if (isEnglish(question) && item.z) {
      const gloss = document.createElement('div');
      gloss.className = 'q-gloss';
      gloss.textContent = item.z;
      card.appendChild(gloss);
    }
    return card;
  }

  function buildSlots(length) {
    const wrap = document.createElement('div');
    wrap.className = 'slots';
    slotNodes = [];
    for (let i = 0; i < length; i += 1) {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.textContent = '';
      slotNodes.push(slot);
      wrap.appendChild(slot);
    }
    return wrap;
  }

  function render(question) {
    if (!question || typeof question.id !== 'string' || typeof question.keys !== 'string') { return; }
    rootNode = rootNode || document.getElementById('stage-slot');
    if (!rootNode) { return; }
    rootNode.innerHTML = '';
    rootNode.appendChild(buildCard(question));
    rootNode.appendChild(buildSlots(question.keys.length));
    fill('');
  }

  function fill(typed) {
    const value = typeof typed === 'string' ? typed : '';
    slotNodes.forEach((slot, i) => {
      const ch = value[i];
      slot.textContent = ch || '';
      slot.classList.toggle('is-filled', Boolean(ch));
      slot.classList.toggle('is-active', i === value.length);
    });
  }

  function shakeActive() {
    const active = slotNodes.find((s) => s.classList.contains('is-active'));
    if (!active) { return; }
    if (shakeTimer) { window.clearTimeout(shakeTimer); }
    active.classList.remove('is-shaking');
    void active.offsetWidth;
    active.classList.add('is-shaking');
    shakeTimer = window.setTimeout(() => {
      active.classList.remove('is-shaking');
      shakeTimer = null;
    }, SHAKE_MS);
  }

  function setFox(mood, line) {
    const fox = document.getElementById('fox');
    const lineNode = document.getElementById('fox-line');
    if (fox) { fox.dataset.mood = mood || 'idle'; }
    if (lineNode && typeof line === 'string') { lineNode.textContent = line; }
  }

  function setFlame(comboCount) {
    const fox = document.getElementById('fox');
    if (!fox) { return; }
    let flame = fox.querySelector('.fox-flame');
    if (comboCount > 0) {
      if (!flame) {
        flame = document.createElement('span');
        flame.className = 'fox-flame';
        fox.appendChild(flame);
      }
      flame.textContent = '🔥' + comboCount;
    } else if (flame) {
      flame.remove();
    }
  }

  function flyStar(fromEl, toEl) {
    if (!fromEl || !toEl) { return; }
    const from = fromEl.getBoundingClientRect();
    const to = toEl.getBoundingClientRect();
    const star = document.createElement('div');
    star.className = 'flying-star';
    star.textContent = '⭐';
    star.style.left = from.left + from.width / 2 + 'px';
    star.style.top = from.top + 'px';
    document.body.appendChild(star);

    window.requestAnimationFrame(() => {
      const dx = to.left - from.left - from.width / 2;
      const dy = to.top - from.top;
      star.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(0.4)';
      star.style.opacity = '0';
    });
    window.setTimeout(() => star.remove(), STAR_MS);
  }

  window.FT = window.FT || {};
  window.FT.Stage = {
    render, fill, shakeActive, setFox, setFlame, flyStar, displayTextOf, langOf
  };
})();
