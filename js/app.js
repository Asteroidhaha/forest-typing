/* 应用装配：事件绑定、会话推进、输入法检测。 */
(function () {
  'use strict';

  const IME_HIDE_MS = 4000;
  // 会朗读时的下一题间隔：实测中文最长词（五颜六色）1077ms、英文最长词（disappointed）1020ms，
  // 留出余量确保语音读完再出下一题，避免被截断。
  const NEXT_QUESTION_WITH_SPEECH_MS = 1400;
  // 不会朗读时的下一题间隔（无语音包或已静音）：没有朗读要等，只需留够孩子看清
  // “这题打完了”视觉反馈（星星飞入、狐狸鼓掌）的最小停顿，避免死等造成迟钝感。
  const NEXT_QUESTION_SILENT_MS = 700;
  const MS_PER_MINUTE = 60000;

  const storage = FT.Storage.create();
  let state = FT.Storage.rollDaily(storage.load(), todayString());
  let levelsByTrack = { en: [], zh: [] };
  let currentLevel = null;
  let session = null;
  let imeTimer = 0;
  let pendingTimer = 0;
  // 庆祝间隔（word-done/session-done 到下一题呈现之间）内不接受按键，
  // 避免孩子在动画播放时误按导致记错题或跳题（见 I1）。
  let isBetweenQuestions = false;
  // 最后一题答对后，finishSession() 被 setTimeout 推迟到庆祝动画播完才执行（见 handleTypedChar）。
  // 这段等待期内孩子点「回家」的话，分数不能真的被丢弃——goHome() 需要在这个窗口内把
  // 分数补记上；一旦 finishSession() 已经正常跑过，这个标记会被清掉，避免回家时重复结算（见 C1）。
  let isFinishPending = false;

  function todayString() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return now.getFullYear() + '-' + month + '-' + day;
  }

  function persist(next) {
    state = next;
    storage.save(state);
    FT.Screens.renderTopbar(state);
  }

  function buildLevels() {
    const data = FT.Data || {};
    levelsByTrack = {
      en: FT.Levels.buildEnglish(data.enKeys || [], data.enWords || []),
      zh: FT.Levels.buildChinese(data.zhPinyin || [], data.zhChars || [], data.zhWords || [])
    };
  }

  function startLevel(level) {
    currentLevel = level;
    // 先转成 question 再抽题：question 带 id，Mastery.pick 才能按掌握度正确查表加权
    // （level.pool 是原始语料条目，没有 id，见 C2）。
    const questions = level.pool.map(FT.Session.toQuestion).filter(Boolean);
    const picked = FT.Mastery.pick(questions, state.mastery, FT.Levels.QUESTIONS_PER_LEVEL);
    if (!picked.length) { return; }

    session = FT.Session.create(picked, Date.now());
    document.getElementById('play-title').textContent = level.icon + ' ' + level.title;
    FT.Screens.show('play');
    FT.Audio.unlock();
    presentQuestion();
  }

  function presentQuestion() {
    if (!session) { return; }
    const question = FT.Session.currentQuestion(session);
    if (!question) { return; }
    isBetweenQuestions = false;
    FT.Stage.render(question);
    FT.Stage.setFox('idle', '看看这个词吧');
    FT.Keyboard.highlightNext(FT.Session.expectedKey(session));
    // ü 提示只在中文题且拼音真含 ü 时显示，不能只看是否含字母 v（v 键在英文题里就是普通字母）。
    // 带声调的拼音用的是 ü 的带调变体（如 lǜsè 里的 ǜ = U+01DC），不是无调的 ü（U+00FC），
    // 两者是不同码位，必须都覆盖，否则实际语料里的声调拼音永远匹配不上。
    const hasUPinyin = FT.Stage.langOf(question) === 'zh-CN' &&
      /[üǖǘǚǜ]/.test((question.item && question.item.p) || '');
    FT.Keyboard.showUHint(hasUPinyin);
    FT.Audio.speak(FT.Stage.displayTextOf(question), FT.Stage.langOf(question));
  }

  function collectNewItems() {
    return session.results
      .filter((r) => FT.Mastery.recordOf(state.mastery, r.id).s === 0)
      .map((r) => {
        const question = session.questions.find((q) => q.id === r.id);
        const item = question.item || {};
        return {
          text: FT.Stage.displayTextOf(question),
          emoji: item.e || '',
          lang: FT.Stage.langOf(question)
        };
      })
      .filter((entry) => entry.text);
  }

  function keysPerMinute() {
    const elapsed = (session.finishedAt || Date.now()) - session.startedAt;
    if (elapsed <= 0) { return 0; }
    return Math.round(session.correctKeys / (elapsed / MS_PER_MINUTE));
  }

  function finishSession() {
    if (!session) { return; }
    isFinishPending = false;
    const accuracy = FT.Session.accuracy(session);
    const stars = FT.Session.stars(accuracy);
    const newItems = collectNewItems();
    const kpm = keysPerMinute();
    const now = Date.now();

    const mastery = { ...state.mastery };
    session.results.forEach((result) => {
      mastery[result.id] = FT.Mastery.update(
        FT.Mastery.recordOf(state.mastery, result.id), !result.hadMiss, now
      );
    });

    const previousBest = (state.progress[currentLevel.id] || {}).best || 0;
    persist({
      ...state,
      stars: state.stars + stars,
      mastery,
      progress: { ...state.progress, [currentLevel.id]: { best: Math.max(previousBest, stars) } },
      daily: { ...state.daily, done: state.daily.done + 1 }
    });

    FT.Audio.win();
    FT.Screens.renderResult({
      stars, accuracy, newItems, kpm, maxCombo: session.maxCombo,
      levelTitle: currentLevel.icon + ' ' + currentLevel.title
    });
    FT.Screens.show('result');
  }

  function handleTypedChar(ch) {
    if (!session || session.isDone || isBetweenQuestions) { return; }
    const expected = FT.Session.expectedKey(session);
    const outcome = FT.Session.pressKey(session, ch, Date.now());
    session = outcome.state;

    if (outcome.event === 'ignored') { return; }

    if (outcome.event === 'miss') {
      FT.Audio.miss();
      FT.Keyboard.shake(expected);
      FT.Stage.shakeActive();
      FT.Stage.setFox('tilt', '再试一次，没关系的');
      FT.Stage.setFlame(0);
      return;
    }

    FT.Keyboard.flashDown(ch);
    FT.Stage.fill(session.typed);

    if (session.combo >= FT.Session.COMBO_THRESHOLD) {
      FT.Audio.combo(session.combo - FT.Session.COMBO_THRESHOLD);
      FT.Stage.setFlame(session.combo);
    } else {
      FT.Audio.hit();
    }

    if (outcome.event === 'hit') {
      FT.Keyboard.highlightNext(FT.Session.expectedKey(session));
      return;
    }

    // word-done 或 session-done
    const finished = session.questions[session.index - 1];
    FT.Stage.fill(finished.keys);
    FT.Stage.setFox('cheer', '真棒！');
    FT.Stage.flyStar(
      document.querySelector('#stage-slot .card'),
      document.getElementById('star-count-play')
    );
    FT.Audio.speak(FT.Stage.displayTextOf(finished), FT.Stage.langOf(finished));
    FT.Keyboard.highlightNext(null);

    isBetweenQuestions = true;
    const delay = FT.Audio.canSpeak() ? NEXT_QUESTION_WITH_SPEECH_MS : NEXT_QUESTION_SILENT_MS;
    if (outcome.event === 'session-done') {
      isFinishPending = true;
      pendingTimer = window.setTimeout(finishSession, delay);
    } else {
      pendingTimer = window.setTimeout(presentQuestion, delay);
    }
  }

  function warnIme() {
    FT.Screens.setImeWarning(true);
    window.clearTimeout(imeTimer);
    imeTimer = window.setTimeout(() => FT.Screens.setImeWarning(false), IME_HIDE_MS);
  }

  function onKeyDown(event) {
    if (event.isComposing || event.keyCode === 229) { warnIme(); return; }
    if (event.metaKey || event.ctrlKey || event.altKey) { return; }
    if (event.key.length !== 1) { return; }
    event.preventDefault();
    handleTypedChar(event.key);
  }

  function goHome() {
    window.clearTimeout(pendingTimer);
    isBetweenQuestions = false;
    // 最后一题的庆祝间隔内点回家：分数还没结算（见 isFinishPending 声明处注释），
    // 在丢弃 session 之前补跑一次 finishSession() 把星星/掌握度/进度真正存下来。
    if (isFinishPending) {
      isFinishPending = false;
      finishSession();
    }
    session = null;
    FT.Keyboard.highlightNext(null);
    FT.Stage.setFlame(0);
    FT.Screens.show('home');
    refreshLevelLists();
  }

  function refreshLevelLists() {
    ['en', 'zh'].forEach((track) => {
      FT.Screens.renderLevels(track, levelsByTrack[track], state.progress, startLevel);
    });
  }

  // 词库数据文件缺失（该学习线关卡数为 0）时，首页对应入口置灰并提示，不留白屏（见 I3）。
  function updateTrackAvailability() {
    ['en', 'zh'].forEach((track) => {
      const card = document.querySelector('.track-card[data-track="' + track + '"]');
      if (!card) { return; }
      const sub = card.querySelector('.tc-sub');
      if (sub && !card.dataset.subDefault) { card.dataset.subDefault = sub.textContent; }
      const isMissing = !levelsByTrack[track] || levelsByTrack[track].length === 0;
      card.disabled = isMissing;
      if (sub) { sub.textContent = isMissing ? '词库未加载' : card.dataset.subDefault; }
    });
  }

  function bindEvents() {
    document.querySelectorAll('.track-card').forEach((card) => {
      card.addEventListener('click', () => FT.Screens.showTrack(card.dataset.track));
    });
    document.getElementById('btn-back').addEventListener('click', goHome);
    document.getElementById('btn-home').addEventListener('click', goHome);
    document.getElementById('btn-again').addEventListener('click', () => startLevel(currentLevel));
    document.getElementById('btn-track-back').addEventListener('click', FT.Screens.showTrackPicker);

    document.getElementById('btn-stats').addEventListener('click', () => {
      FT.Screens.renderStats(state, levelsByTrack);
      FT.Screens.toggleStats();
    });

    const muteBtn = document.getElementById('btn-mute');
    muteBtn.addEventListener('click', () => {
      const nextMuted = !FT.Audio.isMuted();
      FT.Audio.setMuted(nextMuted);
      muteBtn.textContent = nextMuted ? '🔇' : '🔊';
      persist({ ...state, muted: nextMuted });
    });

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('compositionstart', warnIme);
    document.addEventListener('click', FT.Audio.unlock, { once: true });
  }

  function init() {
    FT.Audio.setMuted(Boolean(state.muted));
    document.getElementById('btn-mute').textContent = state.muted ? '🔇' : '🔊';
    FT.Keyboard.mount(document.getElementById('keyboard-slot'));
    buildLevels();
    refreshLevelLists();
    updateTrackAvailability();
    FT.Screens.renderTopbar(state);
    bindEvents();
    persist(state);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
