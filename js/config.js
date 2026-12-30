(function () {
  "use strict";

  const ns = (window.Impulskarten = window.Impulskarten || {});

  const CONFIG = {
    STORAGE_KEY: "impulskarten_state_v1",
    THEME_KEY: "impulskarten_theme",
    PREFS_KEY: "impulskarten_prefs_v1",
    INTRO_SESSION_KEY: "impulskarten_intro_played_v1",
    GIST_CONFIG_KEY: "impulskarten_gist_sync_v1",
    GIST_FILENAME: "impulskarten-state.json",
    GIST_DESCRIPTION: "Impulskarten – Persoenlicher Sync-Stand",
    GIST_SYNC_DEBOUNCE_MS: 2000,
    DEFER_DAYS_MS: 3 * 24 * 60 * 60 * 1000,
    DEFER_MIN_CARDS: 3,
    DEFER_MAX_CARDS: 5,
    MAX_DAILY_RHYTHM_SKIPS: 1,
    SYNC_HASH_PREFIX: "#sync=",
    MAX_SYNC_URL_LENGTH: 8000,
    MAX_IMPORT_BYTES: 2 * 1024 * 1024, // 2 MB guard
    MAX_HISTORY_ITEMS: 300,
    SWIPE_THRESHOLD_MIN: 54,
    SWIPE_THRESHOLD_MAX: 76,
    SWIPE_THRESHOLD_RATIO: 0.22,
    AXIS_LOCK_PX: 5,
    DIAGONAL_RATIO: 0.6,
    VERTICAL_ABORT_PX: 28,
    VERTICAL_ABORT_RATIO: 2.2,
    VELOCITY_WINDOW_MS: 100,
    FLICK_MIN_DISTANCE: 28,
    FLICK_MIN_VELOCITY: 0.32,
    FLICK_MAX_AGE_MS: 120,
    STAMP_HOLD_MS: 165,
    FLY_OUT_MS: 240,
    DEFAULT_CARD_WIDTH: 340,
    UNDO_TIMEOUT_MS: 5000,
    NOTE_SAVE_DEBOUNCE_MS: 250,
    NOTICE_TIMEOUT_MS: 5000,
    DELETE_CONFIRM_TIMEOUT_MS: 4000,
    DEFAULT_TIMESTAMP: "1970-01-01T00:00:00.000Z"
  };

  const THEME_COLORS = {
    light: "#1c2b24",
    dark: "#0f1713"
  };

  const CATEGORY_LABELS = {
    challenge: "Alltags-Challenge",
    reflection: "Abend-Reflexion"
  };

  const DIFFICULTY_LABELS = {
    leicht: "Leicht",
    angemessen: "Angemessen",
    fordernd: "Fordernd"
  };

  const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  function toTimestamp(iso) {
    if (typeof iso !== "string") return 0;
    const ms = Date.parse(iso);
    return Number.isNaN(ms) ? 0 : ms;
  }

  function normalizeDifficulty(value) {
    if (value === "mittel") return "angemessen";
    return value && hasOwn(DIFFICULTY_LABELS, value) ? value : null;
  }

  function cloneDeep(obj) {
    if (typeof structuredClone === "function") {
      return structuredClone(obj);
    }
    return JSON.parse(JSON.stringify(obj));
  }

  function shuffleArray(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function formatDate(iso) {
    const ms = toTimestamp(iso);
    if (!ms) return "";
    try {
      return new Intl.DateTimeFormat("de-DE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      }).format(new Date(ms));
    } catch {
      return iso.slice(0, 10);
    }
  }

  function formatSyncTime(iso) {
    const ms = toTimestamp(iso);
    if (!ms) return "";
    try {
      return new Intl.DateTimeFormat("de-DE", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date(ms));
    } catch {
      return "";
    }
  }

  function getLocalDateKey(input) {
    const d = input instanceof Date ? input : new Date(toTimestamp(input));
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function truncateText(text, maxLen) {
    const clean = String(text || "").trim();
    if (clean.length <= maxLen) return clean;
    return clean.slice(0, maxLen - 1).trimEnd() + "…";
  }

  function createEl(tag, className, textContent) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (textContent !== undefined) el.textContent = textContent;
    return el;
  }

  function prefersReducedMotion() {
    return Boolean(
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function triggerHaptic(ms) {
    if (navigator && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore unsupported environments
      }
    }
  }

  ns.CONFIG = CONFIG;
  ns.THEME_COLORS = THEME_COLORS;
  ns.CATEGORY_LABELS = CATEGORY_LABELS;
  ns.DIFFICULTY_LABELS = DIFFICULTY_LABELS;
  ns.utils = {
    hasOwn,
    toTimestamp,
    normalizeDifficulty,
    cloneDeep,
    shuffleArray,
    formatDate,
    formatSyncTime,
    getLocalDateKey,
    truncateText,
    createEl,
    prefersReducedMotion,
    triggerHaptic
  };
})();
