/* Web Audio 合成音效与 Web Speech 朗读。任何能力缺失都静默降级。 */
(function () {
  'use strict';

  const SPEAK_RATE = 0.85;
  const COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 1046.50];
  const WIN_ARPEGGIO = [523.25, 659.25, 783.99, 1046.50];

  let ctx = null;
  let master = null;
  let muted = false;
  let hasVoices = false;

  function unlock() {
    if (ctx) { return; }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) { return; }
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.18;
      master.connect(ctx.destination);
    } catch (err) {
      ctx = null;
      master = null;
    }
  }

  function tone(freqFrom, freqTo, durationMs, type, delayMs) {
    if (!ctx || muted) { return; }
    if (!Number.isFinite(freqFrom) || !Number.isFinite(durationMs)) { return; }
    const startAt = ctx.currentTime + (delayMs || 0) / 1000;
    const endAt = startAt + durationMs / 1000;

    const osc = ctx.createOscillator();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freqFrom, startAt);
    if (freqTo && freqTo !== freqFrom) {
      osc.frequency.exponentialRampToValueAtTime(freqTo, endAt);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(1, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

    osc.connect(gain);
    gain.connect(master);
    osc.start(startAt);
    osc.stop(endAt + 0.02);
  }

  function hit() { tone(880, 1046.5, 90, 'triangle', 0); }
  function miss() { tone(220, 220, 140, 'sine', 0); }

  function combo(level) {
    const index = Math.min(Math.max(level, 0), COMBO_SCALE.length - 1);
    tone(COMBO_SCALE[index], COMBO_SCALE[index], 80, 'triangle', 0);
  }

  function win() {
    WIN_ARPEGGIO.forEach((freq, i) => tone(freq, freq, 120, 'triangle', i * 120));
  }

  function refreshVoices() {
    try {
      hasVoices = window.speechSynthesis.getVoices().length > 0;
    } catch (err) {
      hasVoices = false;
    }
  }

  function initSpeech() {
    if (!('speechSynthesis' in window) || !window.speechSynthesis) { return; }
    refreshVoices();
    try {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    } catch (err) { /* 静默降级 */ }
  }

  function canSpeak() { return hasVoices && !muted; }

  function speak(text, lang) {
    if (!canSpeak() || !text) { return; }
    try {
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = lang || 'zh-CN';
      utterance.rate = SPEAK_RATE;
      window.speechSynthesis.speak(utterance);
    } catch (err) { /* 静默降级 */ }
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    if (muted && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (err) { /* 忽略 */ }
    }
  }

  initSpeech();

  window.FT = window.FT || {};
  window.FT.Audio = {
    unlock, setMuted, isMuted: () => muted,
    hit, miss, combo, win, speak, canSpeak
  };
})();
