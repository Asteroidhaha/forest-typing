/* 题目卡片、输入槽位与狐狸表情。 */
(function () {
  'use strict';

  let slotNodes = [];
  let rootNode = null;

  function isEnglish(question) { return question.id.indexOf('en:') === 0; }
  function isChinese(question) { return question.id.indexOf('zh:') === 0; }

  function langOf(question) { return isEnglish(question) ? 'en-US' : 'zh-CN'; }

  function displayTextOf(question) {
    const item = question.item || {};
    if (isEnglish(question)) { return item.w || ''; }
    if (isChinese(question)) { return item.h || ''; }
    return '';
  }

  function buildVisual(question) {
    const item = question.item || {};
    if (item.e) {
      const node = document.createElement('div');
      node.className = 'q-emoji';
      node.textContent = item.e;
      return node;
    }
    const gloss = isEnglish(question) ? item.z : item.h;
    if (!gloss) { return null; }
    const node = document.createElement('div');
    node.className = 'q-fallback';
    node.textContent = gloss.slice(0, 2);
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
    rootNode = rootNode || document.getElementById('stage-slot');
    rootNode.innerHTML = '';
    rootNode.appendChild(buildCard(question));
    rootNode.appendChild(buildSlots(question.keys.length));
    fill('');
  }

  function fill(typed) {
    slotNodes.forEach((slot, i) => {
      const ch = typed[i];
      slot.textContent = ch || '';
      slot.classList.toggle('is-filled', Boolean(ch));
      slot.classList.toggle('is-active', i === typed.length);
    });
  }

  function shakeActive() {
    const active = slotNodes.find((s) => s.classList.contains('is-active'));
    if (!active) { return; }
    active.classList.remove('is-shaking');
    void active.offsetWidth;
    active.classList.add('is-shaking');
    window.setTimeout(() => active.classList.remove('is-shaking'), 300);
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
    window.setTimeout(() => star.remove(), 700);
  }

  window.FT = window.FT || {};
  window.FT.Stage = {
    render, fill, shakeActive, setFox, setFlame, flyStar, displayTextOf, langOf
  };
})();
