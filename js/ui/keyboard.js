/* 虚拟键盘：按手指分色，高亮下一个应敲的键。 */
(function () {
  'use strict';

  // 补全 ' 与 / 两个键位：标点关会用到它们，而屏幕键盘上没有对应键节点时，
  // 高亮与指法提示都会失效 —— 那正是给 6 岁儿童的核心脚手架。
  const ROWS = ['qwertyuiop', "asdfghjkl;'", 'zxcvbnm,./'];
  const SHAKE_MS = 300;
  const DOWN_MS = 150; // 对齐 --dur-drop

  const keyNodes = Object.create(null);
  const pulseTimers = Object.create(null);
  let hintNode = null;
  let currentNext = null;

  function buildKey(ch) {
    const node = document.createElement('div');
    node.className = 'kb-key';
    node.textContent = ch;
    const finger = FT.Fingers.forKey(ch);
    if (finger) {
      node.style.backgroundColor = finger.color;
      node.title = finger.label;
    }
    keyNodes[ch] = node;
    return node;
  }

  function buildSpace() {
    const node = document.createElement('div');
    node.className = 'kb-key kb-space';
    node.style.backgroundColor = FT.Fingers.colorOf('thumb');
    keyNodes[' '] = node;
    return node;
  }

  function mount(container) {
    currentNext = null;
    const board = document.createElement('div');
    board.className = 'keyboard';

    ROWS.forEach((row) => {
      const rowNode = document.createElement('div');
      rowNode.className = 'kb-row';
      for (const ch of row) { rowNode.appendChild(buildKey(ch)); }
      board.appendChild(rowNode);
    });

    const spaceRow = document.createElement('div');
    spaceRow.className = 'kb-row';
    spaceRow.appendChild(buildSpace());
    board.appendChild(spaceRow);

    container.innerHTML = '';
    container.appendChild(board);
    hintNode = document.getElementById('finger-hint');
  }

  function clearNext() {
    if (currentNext && keyNodes[currentNext]) {
      keyNodes[currentNext].classList.remove('is-next');
    }
    currentNext = null;
  }

  function highlightNext(ch) {
    clearNext();
    if (hintNode) { hintNode.textContent = ''; }
    if (!ch) { return; }
    const key = String(ch).toLowerCase();
    const node = keyNodes[key];
    if (node) {
      node.classList.add('is-next');
      currentNext = key;
    }
    const finger = FT.Fingers.forKey(key);
    if (finger && hintNode) {
      hintNode.textContent = '用【' + finger.label + '】敲';
    }
  }

  function pulse(ch, className, duration) {
    const key = String(ch).toLowerCase();
    const node = keyNodes[key];
    if (!node) { return; }
    const timerKey = key + ':' + className;
    if (pulseTimers[timerKey]) { window.clearTimeout(pulseTimers[timerKey]); }
    node.classList.remove(className);
    void node.offsetWidth;   // 强制重排以便重复触发动画
    node.classList.add(className);
    pulseTimers[timerKey] = window.setTimeout(() => {
      node.classList.remove(className);
      pulseTimers[timerKey] = null;
    }, duration);
  }

  function flashDown(ch) { pulse(ch, 'is-down', DOWN_MS); }
  function shake(ch) { pulse(ch, 'is-shaking', SHAKE_MS); }

  function showUHint(isVisible) {
    const node = keyNodes.v;
    if (!node) { return; }
    const existing = node.querySelector('.u-hint');
    if (isVisible && !existing) {
      const bubble = document.createElement('span');
      bubble.className = 'u-hint';
      bubble.textContent = 'ü';
      node.appendChild(bubble);
    } else if (!isVisible && existing) {
      existing.remove();
    }
  }

  window.FT = window.FT || {};
  window.FT.Keyboard = { mount, highlightNext, flashDown, shake, showUHint };
})();
