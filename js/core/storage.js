/* 状态持久化。后端可注入；不可用时静默降级为内存态。 */
(function (factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (typeof window !== 'undefined') {
    window.FT = window.FT || {};
    window.FT.Storage = api;
  }
})(function () {
  'use strict';

  const STORAGE_KEY = 'forest-typing-v1';
  const SCHEMA_VERSION = 1;
  const DEFAULT_GOAL = 3;

  const DEFAULT_STATE = Object.freeze({
    version: SCHEMA_VERSION,
    stars: 0,
    muted: false,
    daily: Object.freeze({ date: '', done: 0, goal: DEFAULT_GOAL }),
    progress: Object.freeze({}),
    mastery: Object.freeze({})
  });

  function cloneDefault() {
    return {
      version: SCHEMA_VERSION,
      stars: 0,
      muted: false,
      daily: { date: '', done: 0, goal: DEFAULT_GOAL },
      progress: {},
      mastery: {}
    };
  }

  function deepClone(obj) {
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (err) {
      return cloneDefault();
    }
  }

  function resolveBackend(backend) {
    if (backend) { return backend; }
    if (typeof window !== 'undefined' && window.localStorage) { return window.localStorage; }
    return null;
  }

  function probe(backend) {
    if (!backend) { return false; }
    try {
      backend.getItem(STORAGE_KEY);
    } catch (err) {
      return false;
    }
    if (typeof backend.setItem !== 'function' || typeof backend.removeItem !== 'function') {
      return true;
    }
    const canaryKey = STORAGE_KEY + ':probe';
    try {
      backend.setItem(canaryKey, 'probe');
    } catch (err) {
      return false;
    }
    try {
      backend.removeItem(canaryKey);
    } catch (err) {
    }
    return true;
  }

  function create(backend) {
    const target = resolveBackend(backend);
    const isPersistent = probe(target);
    let memory = null;

    function load() {
      if (!isPersistent) { return deepClone(memory || cloneDefault()); }
      let raw = null;
      try { raw = target.getItem(STORAGE_KEY); } catch (err) { return cloneDefault(); }
      if (!raw) { return cloneDefault(); }
      let parsed = null;
      try { parsed = JSON.parse(raw); } catch (err) { return cloneDefault(); }
      if (!parsed || parsed.version !== SCHEMA_VERSION) { return cloneDefault(); }
      return { ...cloneDefault(), ...parsed };
    }

    function save(state) {
      memory = deepClone(state);
      if (!isPersistent) { return false; }
      try {
        target.setItem(STORAGE_KEY, JSON.stringify(state));
        return true;
      } catch (err) {
        return false;
      }
    }

    return { load, save, isPersistent: () => isPersistent };
  }

  function rollDaily(state, todayStr) {
    if (state.daily && state.daily.date === todayStr) { return state; }
    const goal = (state.daily && typeof state.daily.goal === 'number') ? state.daily.goal : DEFAULT_GOAL;
    return {
      ...state,
      daily: { date: todayStr, done: 0, goal: goal }
    };
  }

  return { STORAGE_KEY, DEFAULT_STATE, create, rollDaily };
});
